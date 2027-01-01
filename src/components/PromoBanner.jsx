import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MapPin, Truck, X } from 'lucide-react'
import { useDeliveryEnabled } from '@/hooks/useDeliveryEnabled'

export default function PromoBanner() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(() => !!sessionStorage.getItem('trk_promo_v2'))

  const isDelivery = useDeliveryEnabled()
  // Rien tant que le réglage est inconnu : ne pas promettre à tort.
  if (isDelivery === null || dismissed || pathname.startsWith('/admin')) return null

  function dismiss() {
    sessionStorage.setItem('trk_promo_v2', '1')
    setDismissed(true)
  }

  const Icon = isDelivery ? Truck : MapPin
  return (
    <div className="relative bg-forest-800 text-cream-50 z-30">
      <div className="container mx-auto flex items-center justify-center gap-2.5 px-10 py-2">
        <Icon className="h-3.5 w-3.5 shrink-0 text-mango" aria-hidden />
        <p className="text-xs font-medium">
          <strong className="font-bold">{t(isDelivery ? 'promo.freeDelivery' : 'promo.pickup')}</strong>
          <span className="text-cream-100/80">{t(isDelivery ? 'promo.freeDeliveryDesc' : 'promo.pickupDesc')}</span>
          {' — '}
          <Link
            to="/catalogue"
            className="font-semibold underline underline-offset-2 hover:no-underline"
          >
            {t('promo.orderNow')}
          </Link>
        </p>
      </div>
      <button
        onClick={dismiss}
        aria-label={t('promo.close')}
        className="absolute right-0 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center text-cream-100/85 hover:text-cream-50 transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
