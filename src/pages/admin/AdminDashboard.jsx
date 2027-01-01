import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { Smartphone, AlertCircle, MapPin, Plus, Banknote, ArrowRight } from 'lucide-react'

import { useOrderStatusLabels } from '@/hooks/useOrderStatusLabels'

const STATUS_ORDER_COLORS = {
  pending:   'bg-orange-100 text-orange-700 border-orange-200',
  confirmed: 'bg-blue-100 text-blue-700 border-blue-200',
  preparing: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  prepared:  'bg-purple-100 text-purple-700 border-purple-200',
  shipped:   'bg-cyan-100 text-cyan-700 border-cyan-200',
  delivered: 'bg-green-100 text-green-700 border-green-200',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
}

function parseNotesName(notes) {
  const line = (notes || '').split('\n').find(l => l.startsWith('Nom:'))
  return line ? line.slice(4).trim() : '—'
}
function isPickup(notes) {
  return (notes || '').includes('Retrait sur place')
}
function formatDate(d, locale) {
  return new Date(d).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
}
function formatPrice(n) {
  const parts = Number(n).toFixed(2).split('.')
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return 'Rs ' + parts[0] + '.' + parts[1]
}

const PANEL = 'rounded-2xl border border-forest-800/15 bg-card overflow-hidden'

/** Une file de travail : le nombre ressort seulement s'il y a quelque chose à faire. */
function TodoItem({ label, count, to, loading }) {
  const isActive = !loading && count > 0
  return (
    <Link to={to} className={`group flex items-center gap-4 p-5 transition-colors focus-visible:-outline-offset-4 ${isActive ? 'bg-mango/25 hover:bg-mango/40' : 'hover:bg-muted/60'}`}>
      <span className={`min-w-10 text-4xl font-bold tabular-nums ${isActive ? 'text-forest-900' : 'text-muted-foreground'}`}>{loading ? '—' : count}</span>
      <span className={`flex-1 leading-snug ${isActive ? 'font-semibold text-forest-900' : 'text-muted-foreground'}`}>{label}</span>
      <ArrowRight className="h-4 w-4 shrink-0 text-forest-700 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  )
}

function RevenueItem({ label, value, sub }) {
  return (
    <div className="p-5">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-forest-800">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
    </div>
  )
}

function CountLink({ label, value, to }) {
  const content = <><strong className="font-semibold tabular-nums text-forest-800">{value}</strong> {label}</>
  return to
    ? <Link to={to} className="py-1 hover:underline underline-offset-4">{content}</Link>
    : <span className="py-1">{content}</span>
}

/** Une requête en échec ne doit jamais s'afficher comme un zéro. */
function assertNoError(results) {
  const failed = results.find(r => r.error)
  if (failed) throw failed.error
}

export default function AdminDashboard() {
  const { t, i18n } = useTranslation()
  const { isAdmin } = useAuth()
  const { getLabel } = useOrderStatusLabels()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const dateLocale = i18n.language === 'en' ? 'en-GB' : 'fr-FR'

  useEffect(() => {
    async function load() {
      const now = new Date()
      const startOfDay   = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

      const results = await Promise.all([
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('orders').select('id', { count: 'exact', head: true }),
        supabase.from('customers').select('id', { count: 'exact', head: true }),
        supabase.from('b2b_inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        supabase.from('orders')
          .select('id, order_number, created_at, customer_notes, total_mur, status, fulfillment_type, payment_method, payment_status')
          .order('created_at', { ascending: false }).limit(6),
        supabase.from('b2b_inquiries')
          .select('id, created_at, business_name, contact_name, status')
          .order('created_at', { ascending: false }).limit(5),
        supabase.from('orders')
          .select('total_mur, status')
          .gte('created_at', startOfMonth)
          .neq('status', 'cancelled'),
        supabase.from('orders')
          .select('total_mur, status')
          .gte('created_at', startOfDay)
          .neq('status', 'cancelled'),
        supabase.from('orders')
          .select('total_mur')
          .neq('status', 'cancelled'),
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('orders').select('id', { count: 'exact', head: true })
          .eq('payment_method', 'juice').eq('payment_status', 'pending').neq('status', 'cancelled'),
      ])
      assertNoError(results)
      const [
        { count: activeProducts }, { count: totalOrders }, { count: totalClients }, { count: newB2B },
        { data: recentOrders }, { data: recentB2B },
        { data: monthOrders }, { data: todayOrders }, { data: allOrdersRevenue },
        { count: pendingOrders }, { count: juicePending },
      ] = results

      const revenueTotal = (allOrdersRevenue ?? []).reduce((s, o) => s + Number(o.total_mur), 0)
      const revenueMonth = (monthOrders ?? []).reduce((s, o) => s + Number(o.total_mur), 0)
      const revenueToday = (todayOrders ?? []).reduce((s, o) => s + Number(o.total_mur), 0)

      setData({
        activeProducts: activeProducts ?? 0,
        totalOrders: totalOrders ?? 0,
        totalClients: totalClients ?? 0,
        newB2B: newB2B ?? 0,
        pendingOrders: pendingOrders ?? 0,
        juicePending: juicePending ?? 0,
        revenueTotal, revenueMonth, revenueToday,
        recentOrders: recentOrders ?? [],
        recentB2B: recentB2B ?? [],
      })
    }
    load()
      .catch(e => {
        console.error('Tableau de bord :', e.message)
        setHasError(true)
      })
      .finally(() => setLoading(false))
  }, [])

  const d = data ?? {}

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-forest-800">{t('adminCore.dashboard.title')}</h1>
          <p className="mt-1 text-muted-foreground first-letter:uppercase">
            {new Date().toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild><Link to="/admin/semis">{t('adminCore.dashboard.seedlingsAction')}</Link></Button>
          {isAdmin && (
            <Button asChild className="gap-2">
              <Link to="/admin/produits/nouveau"><Plus className="h-4 w-4" aria-hidden /> {t('adminCore.dashboard.newProduct')}</Link>
            </Button>
          )}
        </div>
      </div>

      {hasError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-destructive">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />
          <p className="flex-1">{t('adminCore.dashboard.loadError')}</p>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>{t('adminCore.dashboard.retry')}</Button>
        </div>
      )}

      {!hasError && <>
      <section aria-labelledby="todo-title">
        <h2 id="todo-title" className="mb-3 text-lg font-semibold text-forest-800">{t('adminCore.dashboard.todoTitle')}</h2>
        <div className={`${PANEL} grid divide-y divide-forest-800/15 md:grid-flow-col md:auto-cols-fr md:divide-x md:divide-y-0`}>
          <TodoItem loading={loading} count={d.pendingOrders} label={t('adminCore.dashboard.todoOrders')} to="/admin/commandes?status=pending" />
          {isAdmin && <TodoItem loading={loading} count={d.juicePending} label={t('adminCore.dashboard.todoJuice')} to="/admin/commandes" />}
          <TodoItem loading={loading} count={d.newB2B} label={t('adminCore.dashboard.todoB2B')} to="/admin/b2b" />
        </div>
      </section>

      {isAdmin && (
        <section aria-labelledby="revenue-title">
          <h2 id="revenue-title" className="mb-3 text-lg font-semibold text-forest-800">{t('adminCore.dashboard.revenueTitle')}</h2>
          <div className={`${PANEL} grid divide-y divide-forest-800/15 md:grid-cols-3 md:divide-x md:divide-y-0`}>
            <RevenueItem label={t('adminCore.dashboard.revenueToday')} value={loading ? '—' : formatPrice(d.revenueToday)} sub={t('adminCore.dashboard.revenueTodaySub')} />
            <RevenueItem label={t('adminCore.dashboard.revenueMonth')} value={loading ? '—' : formatPrice(d.revenueMonth)} sub={new Date().toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' })} />
            <RevenueItem label={t('adminCore.dashboard.revenueTotal')} value={loading ? '—' : formatPrice(d.revenueTotal)} sub={t('adminCore.dashboard.revenueTotalSub')} />
          </div>
          <p className="mt-3 flex flex-wrap gap-x-6 text-sm text-muted-foreground">
            <CountLink label={t('adminCore.dashboard.kpiTotalOrders').toLowerCase()} value={loading ? '—' : d.totalOrders} to="/admin/commandes" />
            <CountLink label={t('adminCore.dashboard.kpiTotalClients').toLowerCase()} value={loading ? '—' : d.totalClients} to="/admin/clients" />
            <CountLink label={t('adminCore.dashboard.kpiActiveProducts').toLowerCase()} value={loading ? '—' : d.activeProducts} to="/admin/produits" />
          </p>
        </section>
      )}

      {/* Tables */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Dernières commandes */}
        <div className={PANEL}>
          <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/20">
            <h2 className="font-semibold text-forest-800">{t('adminCore.dashboard.recentOrders')}</h2>
            <Button variant="ghost" size="sm" asChild className="h-9">
              <Link to="/admin/commandes">{t('adminCore.dashboard.viewAll')}</Link>
            </Button>
          </div>
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody>
              {!loading && d.recentOrders?.length === 0 && (
                <tr><td className="px-4 py-10 text-center text-muted-foreground">{t('adminCore.dashboard.noOrders')}</td></tr>
              )}
              {(d.recentOrders ?? []).map(o => (
                <tr key={o.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <Link to={`/admin/commandes/${o.order_number}`} className="font-semibold text-sm tabular-nums text-primary hover:underline block">
                      {o.order_number}
                    </Link>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-xs text-muted-foreground">{parseNotesName(o.customer_notes)}</span>
                      {isPickup(o.customer_notes) && <MapPin className="h-3 w-3 text-green-500" title={t('adminCore.dashboard.pickupTitle')} />}
                      {o.payment_method === 'juice' && <Smartphone className="h-3 w-3 text-blue-500" title={t('labels.payment.juice')} />}
                      {o.payment_method === 'cod' && <Banknote className="h-3 w-3 text-muted-foreground" title={t('adminCore.dashboard.codTitle')} />}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{formatDate(o.created_at, dateLocale)}</td>
                  <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap">{formatPrice(o.total_mur)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                      STATUS_ORDER_COLORS[o.status] ?? 'bg-muted text-muted-foreground border-border'
                    }`}>
                      {getLabel(o.status, o.fulfillment_type, i18n.language)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        {/* Colonne droite */}
        <div className="space-y-4">
          {/* Devis B2B */}
          <div className={PANEL}>
            <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/20">
              <h2 className="font-semibold text-forest-800">{t('adminCore.dashboard.recentB2B')}</h2>
              <Button variant="ghost" size="sm" asChild className="h-9">
                <Link to="/admin/b2b">{t('adminCore.dashboard.viewAll')}</Link>
              </Button>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {!loading && d.recentB2B?.length === 0 && (
                  <tr><td className="px-4 py-10 text-center text-muted-foreground">{t('adminCore.dashboard.noB2B')}</td></tr>
                )}
                {(d.recentB2B ?? []).map(b => (
                  <tr key={b.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/admin/b2b/${b.id}`} className="font-semibold text-sm text-primary hover:underline block">
                        {b.business_name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{b.contact_name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{formatDate(b.created_at, dateLocale)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                        b.status === 'new' ? 'bg-orange-100 text-orange-700 border-orange-200'
                        : b.status === 'won' ? 'bg-green-100 text-green-700 border-green-200'
                        : 'bg-muted text-muted-foreground border-border'
                      }`}>
                        {['new', 'contacted', 'quote_sent', 'won'].includes(b.status)
                          ? t(`adminCore.b2bStatus.${b.status}`) : b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      </div>
      </>}
    </div>
  )
}
