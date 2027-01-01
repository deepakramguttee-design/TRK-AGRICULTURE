import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ProductImage from '@/components/ProductImage'

const SUBMIT_LABELS = { juice: 'checkout.juiceSubmit', mips: 'checkout.mipsSubmit', cod: 'checkout.submit' }

function Row({ label, value, className = '' }) {
  return (
    <div className={`flex justify-between gap-4 ${className}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

export default function OrderSummary({ items, cartTotal, deliveryLabel, discountPct, discountMur, total, paymentMethod, submitting, error }) {
  const { t } = useTranslation()
  return (
    <aside className="rounded-2xl border border-forest-800/15 bg-card p-5 sm:p-6 lg:sticky lg:top-32 lg:self-start">
      <h2 className="font-display text-xl font-semibold text-forest-800">{t('checkout.summary')}</h2>
      <ul className="mt-4 max-h-72 divide-y divide-forest-800/10 overflow-y-auto">
        {items.map(item => (
          <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-cream-200">
              <ProductImage product={item} alt="" sizes="56px" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-snug text-forest-800">{item.name_fr}</p>
              <p className="text-sm tabular-nums text-muted-foreground">{item.quantity} × Rs {Number(item.price_mur).toFixed(2)}</p>
            </div>
            <p className="shrink-0 font-semibold tabular-nums">Rs {(item.price_mur * item.quantity).toFixed(2)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-2 border-t border-forest-800/15 pt-4">
        <Row label={t('cart.subtotal')} value={`Rs ${cartTotal.toFixed(2)}`} className="text-muted-foreground" />
        <Row label={t('cart.delivery')} value={deliveryLabel} className="text-muted-foreground" />
        {discountPct > 0 && (
          <Row label={t('checkout.discountLabel', { pct: discountPct })} value={`− Rs ${discountMur.toFixed(2)}`} className="font-medium text-forest-600" />
        )}
        <div className="flex items-baseline justify-between gap-4 border-t border-forest-800/15 pt-4">
          <dt className="font-semibold text-forest-800">{t('cart.total')}</dt>
          <dd className="text-2xl font-bold tabular-nums text-forest-800">Rs {total.toFixed(2)}</dd>
        </div>
      </dl>
      {error && (
        <div role="alert" className="mt-5 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive">
          <p>{error.message}</p>
          {error.mayBeSaved && (
            <a href="https://wa.me/23057745306" target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">WhatsApp : 5774 5306</a>
          )}
        </div>
      )}
      <Button type="submit" className="mt-5 h-12 w-full text-base" disabled={submitting}>
        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
        {t(submitting ? 'checkout.submitting' : SUBMIT_LABELS[paymentMethod])}
      </Button>
    </aside>
  )
}
