import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import { LogOut, Loader2, ChevronDown } from 'lucide-react'
import { FormField } from '@/components/ui/form-field'
import PasswordForm from '@/components/PasswordForm'
import { DISTRICTS } from '@/lib/delivery'
import OrderTracking from '@/components/OrderTracking'
import { useOrderStatusLabels } from '@/hooks/useOrderStatusLabels'

// Affichage de la langue préférée. La colonne DB accepte 'fr' | 'en' | 'kr'.
const LANG_LABELS = {
  fr: 'Français',
  en: 'English',
  kr: 'Kreol Morisien',
}

const NO_ROW = 'PGRST116' // aucune fiche client : cas normal pour un compte d'équipe

const STATUS_COLORS = {
  pending: 'bg-mango/30 text-forest-900',
  delivered: 'bg-forest-800 text-cream-50',
  cancelled: 'bg-destructive/10 text-destructive',
}

export default function Account() {
  const { t, i18n } = useTranslation()
  const { user, isAdmin, loading, signOut, isSessionUnreachable } = useAuth()
  const { getLabel } = useOrderStatusLabels()

  const isOtpUser = user?.app_metadata?.provider === 'phone'

  const [profile, setProfile] = useState(null)
  const [customerId, setCustomerId] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({ full_name: '', phone: '', address: '', district: '', preferred_lang: 'fr' })
  const [saving, setSaving] = useState(false)

  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [expandedOrder, setExpandedOrder] = useState(null)

  const [hasLoadError, setHasLoadError] = useState(false)

  useEffect(() => {
    if (!user) return
    fetchProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // Suivi live : dès qu'on connaît l'id client, on récupère ses commandes
  // et on s'abonne aux mises à jour temps réel (statut, paiement).
  useEffect(() => {
    if (!customerId) return
    fetchOrders(customerId)

    const channel = supabase
      .channel(`account-orders-${customerId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `customer_id=eq.${customerId}` },
        payload => {
          setOrders(prev =>
            prev.map(o => (o.id === payload.new.id ? { ...o, ...payload.new } : o)),
          )
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders', filter: `customer_id=eq.${customerId}` },
        () => fetchOrders(customerId),
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId])

  async function fetchProfile() {
    const { data, error } = await supabase
      .from('customers')
      .select('id, full_name, phone, address, district, account_type, company_name, preferred_lang')
      .eq('user_id', user.id)
      .single()
    if (data) {
      setProfile(data)
      setCustomerId(data.id)
      setEditForm({
        full_name: data.full_name ?? '',
        phone: data.phone ?? '',
        address: data.address ?? '',
        district: data.district ?? '',
        preferred_lang: data.preferred_lang ?? 'fr',
      })
    } else {
      if (error && error.code !== NO_ROW) setHasLoadError(true)
      setOrdersLoading(false)
    }
  }

  async function fetchOrders(cid) {
    setOrdersLoading(true)
    const { data, error } = await supabase
      .from('orders')
      .select('id, order_number, status, fulfillment_type, total_mur, created_at')
      .eq('customer_id', cid)
      .order('created_at', { ascending: false })
      .limit(20)
    setHasLoadError(Boolean(error))
    if (data) setOrders(data)
    setOrdersLoading(false)
  }

  async function saveProfile() {
    setSaving(true)
    const { error } = await supabase
      .from('customers')
      .update({
        full_name: editForm.full_name.trim() || null,
        phone: editForm.phone.trim() || null,
        address: editForm.address.trim() || null,
        district: editForm.district.trim() || null,
        preferred_lang: editForm.preferred_lang,
      })
      .eq('user_id', user.id)
    setSaving(false)
    if (error) {
      toast({ title: t('account.error'), description: error.message, variant: 'destructive' })
    } else {
      setProfile(p => ({ ...p, ...editForm }))
      setEditing(false)
      toast({ title: t('account.profile.saved') })
    }
  }

  if (!user && isSessionUnreachable) {
    return (
      <div role="alert" className="container mx-auto max-w-lg px-4 py-20 text-center">
        <p className="mb-5 text-lg text-forest-800">{t('common.offline')}</p>
        <Button className="h-12 px-6" onClick={() => window.location.reload()}>{t('common.retry')}</Button>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-6.25rem)] flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  const displayId = user.email || (user.phone ? `+${user.phone}` : '—')
  const dateLocale = i18n.language === 'en' ? 'en-GB' : 'fr-FR'
  const setField = (field, value) => setEditForm(f => ({ ...f, [field]: value }))

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{profile?.full_name || t('account.title')}</h1>
          <p className="mt-1 break-all text-muted-foreground">{displayId}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && <Button className="h-11" asChild><Link to="/admin">{t('account.admin.link')}</Link></Button>}
          <Button variant="outline" className="h-11 gap-2" onClick={() => signOut()}>
            <LogOut className="h-4 w-4" aria-hidden /> {t('account.signout')}
          </Button>
        </div>
      </div>

      {hasLoadError && <p role="alert" className="mb-6 rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-destructive">{t('account.loadError')}</p>}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title={t('account.orders.title')}>
          {ordersLoading && <Loader2 className="mx-auto my-6 h-5 w-5 animate-spin text-muted-foreground" aria-hidden />}
          {!ordersLoading && !hasLoadError && orders.length === 0 && (
            <div className="py-4">
              <p className="mb-4 text-muted-foreground">{t('account.orders.empty')}</p>
              <Button className="h-11" asChild><Link to="/catalogue">{t('account.orders.discover')}</Link></Button>
            </div>
          )}
          <ul className="divide-y divide-forest-800/10">
            {orders.map(o => {
              const isExpanded = expandedOrder === o.id
              return (
                <li key={o.id}>
                  <button type="button" aria-expanded={isExpanded} onClick={() => setExpandedOrder(isExpanded ? null : o.id)}
                    className="flex w-full items-center gap-3 py-4 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold tabular-nums text-forest-800">{o.order_number}</span>
                      <span className="block text-sm text-muted-foreground">
                        {new Date(o.created_at).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' })}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1 sm:flex-row-reverse sm:items-center sm:gap-4">
                      <span className="font-semibold tabular-nums">Rs {Number(o.total_mur).toFixed(2)}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${STATUS_COLORS[o.status] ?? 'bg-forest-800/10 text-forest-800'}`}>
                        {getLabel(o.status, o.fulfillment_type, i18n.language)}
                      </span>
                    </span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-forest-700 transition-transform ${isExpanded ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                  {isExpanded && <div className="pb-5"><OrderTracking order={o} /></div>}
                </li>
              )
            })}
          </ul>
        </Panel>

        <div className="space-y-6">
          {profile && (
            <Panel title={t('account.profile.title')}>
              {editing ? (
                <form className="space-y-5" onSubmit={e => { e.preventDefault(); saveProfile() }}>
                  <FormField label={t('account.profile.name')}>
                    {props => <Input {...props} autoComplete="name" placeholder={t('account.profile.namePlaceholder')} value={editForm.full_name} onChange={e => setField('full_name', e.target.value)} />}
                  </FormField>
                  <FormField label={t('account.profile.phone')}>
                    {props => <Input {...props} type="tel" autoComplete="tel" placeholder={t('checkout.phonePlaceholder')} value={editForm.phone} onChange={e => setField('phone', e.target.value)} />}
                  </FormField>
                  <FormField label={t('account.profile.address')}>
                    {props => <Input {...props} autoComplete="street-address" placeholder={t('account.profile.addressPlaceholder')} value={editForm.address} onChange={e => setField('address', e.target.value)} />}
                  </FormField>
                  <FormField label={t('account.profile.district')}>
                    {props => <Choice {...props} value={editForm.district} onChange={v => setField('district', v)} placeholder={t('checkout.selectDistrict')} options={DISTRICTS.map(d => [d.name, d.name])} />}
                  </FormField>
                  <FormField label={t('account.profile.lang')}>
                    {props => <Choice {...props} value={editForm.preferred_lang} onChange={v => setField('preferred_lang', v)} options={Object.entries(LANG_LABELS)} />}
                  </FormField>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" className="h-11" disabled={saving}>
                      {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}{t('account.profile.save')}
                    </Button>
                    <Button type="button" variant="outline" className="h-11" onClick={() => setEditing(false)}>{t('account.cancel')}</Button>
                  </div>
                </form>
              ) : (
                <>
                  <dl className="space-y-3">
                    <InfoRow label={t('account.profile.name')} value={profile.full_name || '—'} />
                    <InfoRow label={t('account.profile.phone')} value={profile.phone || '—'} />
                    {profile.address && <InfoRow label={t('account.profile.address')} value={profile.address} />}
                    {profile.district && <InfoRow label={t('account.profile.district')} value={profile.district} />}
                    <InfoRow label={t('account.profile.lang')} value={LANG_LABELS[profile.preferred_lang] || LANG_LABELS.fr} />
                    {profile.company_name && <InfoRow label={t('account.profile.company')} value={profile.company_name} />}
                  </dl>
                  <Button variant="outline" className="mt-5 h-11" onClick={() => setEditing(true)}>{t('account.profile.edit')}</Button>
                </>
              )}
            </Panel>
          )}
          {!isOtpUser && <Panel title={t('account.password.title')}><PasswordForm /></Panel>}
        </div>
      </div>
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-forest-800/15 bg-card p-5 sm:p-6">
      <h2 className="mb-4 font-display text-xl font-semibold text-forest-800">{title}</h2>
      {children}
    </section>
  )
}

function Choice({ value, onChange, options, placeholder, ...props }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger {...props}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{options.map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}</SelectContent>
    </Select>
  )
}

function InfoRow({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium">{value}</dd>
    </div>
  )
}
