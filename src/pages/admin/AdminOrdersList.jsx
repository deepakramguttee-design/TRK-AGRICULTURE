import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { supabase } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { DISTRICTS } from '@/lib/delivery'
import { Loader2, Smartphone, Banknote, Trash2, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useOrderStatusLabels, STATUS_ORDER } from '@/hooks/useOrderStatusLabels'

const STATUS_COLORS = {
  pending:   'bg-orange-100 text-orange-700 border-orange-200',
  confirmed: 'bg-blue-100 text-blue-700 border-blue-200',
  preparing: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  prepared:  'bg-purple-100 text-purple-700 border-purple-200',
  shipped:   'bg-cyan-100 text-cyan-700 border-cyan-200',
  delivered: 'bg-green-100 text-green-700 border-green-200',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
}

function parseNotes(notes) {
  const lines = (notes || '').split('\n')
  const get = prefix => {
    const line = lines.find(l => l.startsWith(prefix + ':'))
    return line ? line.slice(prefix.length + 1).trim() : ''
  }
  return { name: get('Nom'), district: get('District') }
}

function formatDate(d, lang) {
  const dt = new Date(d)
  const locale = lang === 'en' ? 'en-GB' : 'fr-FR'
  return (
    dt.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' +
    dt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  )
}

function formatPrice(n) {
  const parts = Number(n).toFixed(2).split('.')
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return 'Rs ' + parts[0] + '.' + parts[1]
}

export default function AdminOrdersList() {
  const { isAdmin } = useAuth()
  const { t, i18n } = useTranslation()
  const { getLabel } = useOrderStatusLabels()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterDistrict, setFilterDistrict] = useState('all')
  const [filterPayment, setFilterPayment] = useState('all')
  const [deleteOrder, setDeleteOrder] = useState(null) // commande ciblée par la suppression
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    supabase
      .from('orders')
      .select('id, order_number, created_at, customer_name, guest_phone, customer_notes, status, fulfillment_type, subtotal_mur, delivery_fee_mur, discount_pct, discount_mur, total_mur, payment_method, payment_status, order_items(quantity)')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) toast({ title: t('adminOrders.list.loadError'), description: error.message, variant: 'destructive' })
        else setOrders(data ?? [])
        setLoading(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = orders.filter(o => {
    const parsed = parseNotes(o.customer_notes)
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      (o.order_number || '').toLowerCase().includes(q) ||
      parsed.name.toLowerCase().includes(q)
    const matchStatus  = filterStatus === 'all' || o.status === filterStatus
    const matchDistrict = filterDistrict === 'all' || parsed.district === filterDistrict
    const matchPayment  = filterPayment === 'all' || o.payment_method === filterPayment
    return matchSearch && matchStatus && matchDistrict && matchPayment
  })

  async function confirmDelete() {
    if (!deleteOrder) return
    setDeleting(true)
    // .select() force le retour des lignes supprimées : si la RLS bloque
    // (compte non admin), DELETE "réussit" avec 0 ligne — on doit le détecter.
    const { data, error } = await supabase
      .from('orders')
      .delete()
      .eq('id', deleteOrder.id)
      .select('id')
    setDeleting(false)
    if (error) {
      toast({ title: t('orderDelete.error'), description: error.message, variant: 'destructive' })
      return
    }
    if (!data || data.length === 0) {
      toast({ title: t('orderDelete.notAllowed'), description: t('orderDelete.notAllowedDesc'), variant: 'destructive' })
      return
    }
    setOrders(prev => prev.filter(o => o.id !== deleteOrder.id))
    toast({ title: t('orderDelete.deleted'), description: deleteOrder.order_number })
    setDeleteOrder(null)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{t('adminOrders.list.title')}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {t('adminOrders.list.summary', {
            count: orders.length,
            juice: orders.filter(o => o.payment_method === 'juice' && o.payment_status === 'pending').length,
          })}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <Input
          placeholder={t('adminOrders.list.searchPlaceholder')}
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-56"
        />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder={t('adminOrders.list.statusPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('adminOrders.list.allStatuses')}</SelectItem>
            {[...STATUS_ORDER, 'cancelled'].map(s => (
              <SelectItem key={s} value={s}>{getLabel(s, 'delivery', i18n.language)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterDistrict} onValueChange={setFilterDistrict}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder={t('adminOrders.list.districtPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('adminOrders.list.allDistricts')}</SelectItem>
            {DISTRICTS.map(d => (
              <SelectItem key={d.name} value={d.name}>{d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterPayment} onValueChange={setFilterPayment}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder={t('adminOrders.list.paymentPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('adminOrders.list.allPayments')}</SelectItem>
            <SelectItem value="cod">{t('labels.payment.codShort')}</SelectItem>
            <SelectItem value="juice">{t('labels.payment.juice')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">#</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">{t('adminOrders.list.colDate')}</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">{t('adminOrders.list.colCustomer')}</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">{t('adminOrders.list.colPhone')}</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">{t('adminOrders.list.colDistrict')}</th>
              <th className="px-4 py-3 text-center font-semibold text-muted-foreground whitespace-nowrap">{t('adminOrders.list.colTrays')}</th>
              {isAdmin && (
                <>
                  <th className="px-4 py-3 text-right font-semibold text-muted-foreground whitespace-nowrap">{t('adminOrders.list.colTotal')}</th>
                  <th className="px-4 py-3 text-center font-semibold text-muted-foreground">{t('adminOrders.list.colPayment')}</th>
                </>
              )}
              <th className="px-4 py-3 text-center font-semibold text-muted-foreground">{t('adminOrders.list.colStatus')}</th>
              <th className="px-4 py-3 text-right font-semibold text-muted-foreground">{t('adminOrders.list.colActions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(order => {
              const parsed = parseNotes(order.customer_notes)
              const totalQty = (order.order_items ?? []).reduce((s, i) => s + (i.quantity ?? 0), 0)
              return (
                <tr key={order.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono whitespace-nowrap">
                      {order.order_number}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {formatDate(order.created_at, i18n.language)}
                  </td>
                  <td className="px-4 py-3 font-medium">{parsed.name || '—'}</td>
                  <td className="px-4 py-3">{order.guest_phone || '—'}</td>
                  <td className="px-4 py-3">{parsed.district || '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs">
                      {totalQty}
                    </span>
                  </td>
                  {isAdmin && (
                    <>
                      <td className="px-4 py-3 text-right">
                        <span className="font-semibold">{formatPrice(order.total_mur)}</span>
                        {Number(order.discount_pct) > 0 && (
                          <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-100 text-green-700 border border-green-200 whitespace-nowrap">
                            −{order.discount_pct}%
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {order.payment_method === 'juice' ? (
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            order.payment_status === 'pending'
                              ? 'bg-amber-100 text-amber-700 border-amber-200'
                              : 'bg-green-100 text-green-700 border-green-200'
                          }`}>
                            <Smartphone className="h-3 w-3" />
                            {t('labels.payment.juice')} {order.payment_status === 'paid' ? '✓' : '⏳'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-muted text-muted-foreground border-border">
                            <Banknote className="h-3 w-3" />
                            {t('labels.payment.codShort')}
                          </span>
                        )}
                      </td>
                    </>
                  )}
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        STATUS_COLORS[order.status] ?? 'bg-muted text-muted-foreground border-border'
                      }`}
                    >
                      {getLabel(order.status, order.fulfillment_type, i18n.language)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/admin/commandes/${order.order_number}`}>{t('adminOrders.list.viewDetails')}</Link>
                      </Button>
                      {isAdmin && (
                        <Button size="sm" variant="destructive" onClick={() => setDeleteOrder(order)}>
                          <Trash2 className="h-4 w-4 mr-1.5" />
                          {t('orderDelete.button')}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground py-8 text-sm">{t('adminOrders.list.empty')}</p>
        )}
      </div>

      {isAdmin && (
        <Dialog open={!!deleteOrder} onOpenChange={open => { if (!open) setDeleteOrder(null) }}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                {t('orderDelete.confirmTitle')}
              </DialogTitle>
              <DialogDescription>{t('orderDelete.warning')}</DialogDescription>
            </DialogHeader>
            {deleteOrder && (
              <div className="rounded-lg bg-muted/50 border px-4 py-3 space-y-1">
                <p className="font-mono text-sm font-semibold">{deleteOrder.order_number}</p>
                <p className="text-sm">{deleteOrder.customer_name || parseNotes(deleteOrder.customer_notes).name || '—'}</p>
                <p className="text-sm font-bold">{formatPrice(deleteOrder.total_mur)}</p>
              </div>
            )}
            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => setDeleteOrder(null)} disabled={deleting}>
                {t('orderDelete.cancel')}
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
                {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Trash2 className="h-4 w-4 mr-1.5" />
                {t('orderDelete.confirm')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
