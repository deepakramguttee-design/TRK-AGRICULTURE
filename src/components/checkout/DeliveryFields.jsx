import { useTranslation } from 'react-i18next'
import { MapPin, Truck } from 'lucide-react'
import { FormField, Textarea } from '@/components/ui/form-field'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import ChoiceCard from '@/components/checkout/ChoiceCard'
import { DISTRICTS, FREE_DELIVERY_THRESHOLD } from '@/lib/delivery'

const SLOT_LABELS = { morning: 'checkout.slotMorning', afternoon: 'checkout.slotAfternoon', any: 'checkout.slotAny' }
const PICKUP = { lat: -20.322619, lng: 57.465368 }

function PickupInfo() {
  const { t } = useTranslation()
  return (
    <div className="rounded-xl bg-forest-800/5 p-4">
      <p className="font-semibold text-forest-800">{t('checkout.pickupAddress')}</p>
      <p className="text-forest-700">{t('checkout.pickupAddressDetail')}</p>
      <p className="mt-2 text-sm text-muted-foreground">{t('checkout.pickupNote')}</p>
      <a href={`https://www.google.com/maps/search/?api=1&query=${PICKUP.lat},${PICKUP.lng}`} target="_blank" rel="noopener noreferrer"
        className="mt-2 inline-flex min-h-11 items-center gap-2 font-medium text-forest-800 underline underline-offset-4 hover:text-forest-600">
        <MapPin className="h-4 w-4" aria-hidden /> {t('checkout.pickupGps')}
      </a>
    </div>
  )
}

export default function DeliveryFields({ form, errors, set, mode, setMode, deliveryEnabled, cartTotal }) {
  const { t } = useTranslation()
  const isFree = cartTotal >= FREE_DELIVERY_THRESHOLD
  return (
    <div className="space-y-5">
      {!deliveryEnabled && (
        <p className="flex items-start gap-3 rounded-xl bg-mango/25 p-4 text-forest-900">
          <Truck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {t('checkout.deliveryPaused')}
        </p>
      )}
      <div role="radiogroup" aria-label={t('checkout.delivery')} className="grid gap-3 sm:grid-cols-2">
        <ChoiceCard name="delivery-mode" icon={Truck} label={t('checkout.deliveryMode')} description={t('checkout.deliveryModeDesc')}
          checked={mode === 'delivery'} disabled={!deliveryEnabled} onSelect={() => setMode('delivery')} />
        <ChoiceCard name="delivery-mode" icon={MapPin} label={t('checkout.pickupMode')} description={t('checkout.pickupModeDesc')}
          checked={mode === 'pickup'} onSelect={() => setMode('pickup')} />
      </div>
      {mode === 'pickup' ? <PickupInfo /> : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label={t('checkout.district')} required error={errors.district}>
              {props => (
                <Select value={form.district} onValueChange={v => set('district', v)}>
                  <SelectTrigger {...props}><SelectValue placeholder={t('checkout.selectDistrict')} /></SelectTrigger>
                  <SelectContent>
                    {DISTRICTS.map(d => (
                      <SelectItem key={d.name} value={d.name}>{d.name} — {isFree ? t('cart.free') : `Rs ${d.fee}`}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </FormField>
            <FormField label={t('checkout.slot')}>
              {props => (
                <Select value={form.slot} onValueChange={v => set('slot', v)}>
                  <SelectTrigger {...props}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(SLOT_LABELS).map(([slot, key]) => <SelectItem key={slot} value={slot}>{t(key)}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            </FormField>
          </div>
          <FormField label={t('checkout.address')} required error={errors.address}>
            {props => <Textarea {...props} rows={3} autoComplete="street-address" placeholder={t('checkout.addressPlaceholder')} value={form.address} onChange={e => set('address', e.target.value)} />}
          </FormField>
        </>
      )}
      <FormField label={t('checkout.notes')}>
        {props => <Textarea {...props} rows={2} placeholder={t('checkout.notesPlaceholder')} value={form.notes} onChange={e => set('notes', e.target.value)} />}
      </FormField>
    </div>
  )
}
