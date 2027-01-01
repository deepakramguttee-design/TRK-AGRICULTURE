import { useParams, useLocation, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

export default function OrderConfirmation() {
  const { orderNumber } = useParams()
  const { state } = useLocation()
  const { t } = useTranslation()
  const { user } = useAuth()

  const isJuice = state?.paymentMethod === 'juice'
  const messageKey = !state?.mode ? 'neutral' : state.mode === 'pickup' ? 'pickup' : 'delivery'

  const rows = [
    [t('confirmation.name'), state?.name],
    [t('confirmation.district'), state?.district],
    [t('confirmation.total'), state?.total != null ? `Rs ${Number(state.total).toFixed(2)}` : null],
  ].filter(([, value]) => value)

  return (
    <div className="container mx-auto max-w-2xl px-4 py-10 sm:py-16">
      <CheckCircle2 className="mb-5 h-14 w-14 text-forest-600" strokeWidth={1.5} aria-hidden />
      <h1 className="font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{t(isJuice || !state ? 'confirmation.received' : 'confirmation.title')}</h1>
      <p className="mt-2 text-lg text-muted-foreground">{t('confirmation.subtitle')}</p>

      <div className="mt-8 overflow-hidden rounded-2xl border border-forest-800/15 bg-card">
        <div className="bg-forest-800 p-5 text-cream-50 sm:px-6">
          <p className="text-cream-100/85">{t('confirmation.orderNumber')}</p>
          <p className="break-all text-2xl font-bold tabular-nums">{orderNumber}</p>
        </div>
        {rows.length > 0 && (
          <dl className="divide-y divide-forest-800/10 px-5 sm:px-6">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {isJuice && <p className="mt-5">{t('confirmation.juicePending')}</p>}
      <p className="mt-5">{t(`confirmation.next.${messageKey}`)}</p>
      {messageKey === 'pickup' && <p className="mt-1 font-medium text-forest-800">{t('checkout.pickupAddress')}, {t('checkout.pickupAddressDetail')}</p>}

      {!user && (
        <div className="mt-8 border-t border-forest-800/15 pt-6">
          <p className="font-semibold text-forest-800">{t('confirmation.trackOrders')}</p>
          <p className="mt-1 text-muted-foreground">{t('confirmation.createAccountDesc')}</p>
        </div>
      )}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Button className="h-12 px-6 text-base" asChild>
          <Link to={user ? '/compte' : '/login?mode=register'}>{t(user ? 'confirmation.viewOrders' : 'confirmation.createAccount')}</Link>
        </Button>
        <Button variant="outline" className="h-12 px-6 text-base" asChild><Link to="/">{t('confirmation.backHome')}</Link></Button>
      </div>
    </div>
  )
}
