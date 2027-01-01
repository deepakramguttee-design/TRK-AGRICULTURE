import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, CreditCard, Banknote, Smartphone } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/ui/form-field'
import ChoiceCard from '@/components/checkout/ChoiceCard'
import DeliveryFields from '@/components/checkout/DeliveryFields'
import JuicePayment from '@/components/checkout/JuicePayment'
import OrderSummary from '@/components/checkout/OrderSummary'
import { getDeliveryFee, isValidMauritiusPhone } from '@/lib/delivery'
import { getProvider, MipsProvider } from '@/lib/payments'

function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-forest-800/15 bg-card p-5 sm:p-6">
      <h2 className="mb-5 font-display text-xl font-semibold text-forest-800">{title}</h2>
      {children}
    </section>
  )
}

/** Amène le client sur le premier champ à corriger (après le rendu des erreurs). */
function focusFirstError() {
  requestAnimationFrame(() => document.querySelector('form [aria-invalid="true"]')?.focus())
}

export default function Checkout() {
  const { t } = useTranslation()
  const { items, cartTotal, clearCart } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ name: '', phone: '', email: '', district: '', address: '', slot: 'any', notes: '' })
  const [deliveryMode, setDeliveryMode] = useState('delivery')
  const [deliveryEnabled, setDeliveryEnabled] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [juicePhase, setJuicePhase] = useState(null)  // { orderId, orderNumber, total }
  const [juiceTxnRef, setJuiceTxnRef] = useState('')
  const [juiceTxnError, setJuiceTxnError] = useState(false)
  const [saving, setSaving] = useState(false)
  const [discountPct, setDiscountPct] = useState(0)

  useEffect(() => {
    if (!user) return
    supabase.from('customers')
      .select('discount_pct, full_name, phone, address, district')
      .eq('user_id', user.id).single()
      .then(({ data }) => {
        if (!data) return
        if (data.discount_pct) setDiscountPct(data.discount_pct)
        setForm(f => ({
          ...f,
          name:     data.full_name || f.name,
          phone:    data.phone     || f.phone,
          address:  data.address   || f.address,
          district: data.district  || f.district,
        }))
      })
  }, [user])

  // Flag global : la livraison peut être suspendue (retrait uniquement)
  useEffect(() => {
    supabase.from('app_settings').select('value').eq('key', 'delivery_enabled').single()
      .then(({ data }) => {
        const on = data?.value === true
        setDeliveryEnabled(on)
        if (!on) setDeliveryMode('pickup')   // force le retrait
      })
  }, [])

  const deliveryFee = deliveryMode === 'pickup' ? 0 : getDeliveryFee(form.district, cartTotal)
  const discountMur = discountPct > 0 ? Math.round(cartTotal * discountPct) / 100 : 0
  const total = cartTotal + deliveryFee - discountMur
  const juiceProvider = getProvider('juice')
  const mipsProvider  = MipsProvider

  if (items.length === 0 && !juicePhase) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <p className="text-muted-foreground mb-4">{t('cart.empty')}</p>
        <Button asChild><Link to="/catalogue">{t('cart.discover')}</Link></Button>
      </div>
    )
  }

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }))
    setErrors(e => ({ ...e, [field]: undefined }))
  }

  function validate() {
    const e = {}
    const req = t('checkout.required')
    if (!form.name.trim()) e.name = req
    if (!form.phone.trim() || !isValidMauritiusPhone(form.phone)) e.phone = t('checkout.phoneError')
    if (deliveryMode === 'delivery') {
      if (!form.district) e.district = req
      if (!form.address.trim()) e.address = req
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = req
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); focusFirstError(); return }

    setSubmitting(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const headers = {
        'Content-Type': 'application/json',
        'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
      }
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`
      }

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/place-order`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            items: items.map(i => ({ id: i.id, quantity: i.quantity })),
            form,
            deliveryMode,
            paymentMethod,
          }),
        },
      )

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('checkout.orderError'))

      clearCart()

      if (paymentMethod === 'juice') {
        setJuicePhase({ orderId: data.order_id, orderNumber: data.order_number, total: data.total_mur })
        return
      }

      if (paymentMethod === 'mips') {
        mipsProvider.redirectToGateway(data.order_number, data.total_mur)
        return
      }

      navigate(`/commande/confirmee/${data.order_number}`, {
        replace: true,
        state: { name: form.name, total: data.total_mur, district: deliveryMode === 'pickup' ? null : form.district, deliveryFee: data.delivery_fee_mur },
      })
    } catch (err) {
      toast({ title: t('checkout.errorTitle'), description: err.message, variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  function goToJuiceConfirmation() {
    navigate(`/commande/confirmee/${juicePhase.orderNumber}`, {
      replace: true,
      state: { name: form.name, total: juicePhase.total, district: deliveryMode === 'pickup' ? null : form.district, deliveryFee, paymentMethod: 'juice' },
    })
  }

  async function handleJuiceConfirm() {
    // Sans compte, la base n'autorise pas d'ajouter la référence après coup :
    // le numéro de commande mis en libellé du paiement sert d'identifiant.
    if (!user) { goToJuiceConfirmation(); return }
    if (!juiceTxnRef.trim()) { setJuiceTxnError(true); return }
    setSaving(true)
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ provider_txn_id: juiceTxnRef.trim() })
        .eq('id', juicePhase.orderId)
        .select('id')
      if (error) throw error
      // Une ligne refusée par la base ne lève pas d'erreur : elle manque au retour.
      if (!data?.length) throw new Error(t('checkout.juiceRefNotSaved'))
      goToJuiceConfirmation()
    } catch (err) {
      toast({ title: t('checkout.errorTitle'), description: err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  // ── Phase 2 : écran de paiement Juice ──────────────────────
  if (juicePhase) {
    return (
      <JuicePayment
        orderNumber={juicePhase.orderNumber}
        total={juicePhase.total}
        provider={juiceProvider}
        txnRef={juiceTxnRef}
        setTxnRef={v => { setJuiceTxnRef(v); setJuiceTxnError(false) }}
        hasError={juiceTxnError}
        canSaveReference={Boolean(user)}
        onConfirm={handleJuiceConfirm}
        saving={saving}
      />
    )
  }

  // ── Phase 1 : formulaire ────────────────────────────────────
  const deliveryLabel = deliveryMode === 'pickup'
    ? t('checkout.pickupFee')
    : !form.district ? '—' : deliveryFee === 0 ? t('cart.free') : `Rs ${deliveryFee.toFixed(2)}`

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <Link to="/panier" className="inline-flex min-h-11 items-center gap-1 font-medium text-forest-700 underline-offset-4 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden /> {t('checkout.backToCart')}
      </Link>
      <h1 className="mb-8 mt-1 font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{t('checkout.title')}</h1>

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <div className="space-y-6">
          <Section title={t('checkout.contact')}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormField label={t('checkout.name')} required error={errors.name}>
                  {props => <Input {...props} autoComplete="name" placeholder={t('checkout.namePlaceholder')} value={form.name} onChange={e => set('name', e.target.value)} />}
                </FormField>
              </div>
              <FormField label={t('checkout.phone')} required error={errors.phone}>
                {props => <Input {...props} type="tel" autoComplete="tel" placeholder={t('checkout.phonePlaceholder')} value={form.phone} onChange={e => set('phone', e.target.value)} />}
              </FormField>
              <FormField label={t('checkout.email')} error={errors.email}>
                {props => <Input {...props} type="email" autoComplete="email" placeholder={t('checkout.emailPlaceholder')} value={form.email} onChange={e => set('email', e.target.value)} />}
              </FormField>
            </div>
          </Section>

          <Section title={t('checkout.delivery')}>
            <DeliveryFields form={form} errors={errors} set={set} mode={deliveryMode} setMode={setDeliveryMode}
              deliveryEnabled={deliveryEnabled} cartTotal={cartTotal} />
          </Section>

          <Section title={t('checkout.payment')}>
            <div role="radiogroup" aria-label={t('checkout.payment')} className="grid gap-3">
              <ChoiceCard name="payment" icon={Banknote} label={t('checkout.cod')}
                checked={paymentMethod === 'cod'} onSelect={() => setPaymentMethod('cod')} />
              <ChoiceCard name="payment" icon={Smartphone} label={t('checkout.juice')}
                description={paymentMethod === 'juice' ? t('checkout.juiceInfo.notice') : undefined}
                checked={paymentMethod === 'juice'} onSelect={() => setPaymentMethod('juice')} />
              <ChoiceCard name="payment" icon={CreditCard} label={t('checkout.mips')}
                description={paymentMethod === 'mips' ? t('checkout.mipsInfo.notice') : undefined}
                badge={mipsProvider.isAvailable ? undefined : t('checkout.mipsSoon')} disabled={!mipsProvider.isAvailable}
                checked={paymentMethod === 'mips'} onSelect={() => setPaymentMethod('mips')} />
            </div>
          </Section>
          <p className="text-sm text-muted-foreground">* {t('checkout.requiredFields')}</p>
        </div>

        <OrderSummary items={items} cartTotal={cartTotal} deliveryLabel={deliveryLabel} discountPct={discountPct}
          discountMur={discountMur} total={total} paymentMethod={paymentMethod} submitting={submitting} />
      </form>
    </div>
  )
}
