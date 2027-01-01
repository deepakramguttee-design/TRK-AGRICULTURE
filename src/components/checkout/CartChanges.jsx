import { useTranslation } from 'react-i18next'

export default function CartChanges({ changes }) {
  const { t } = useTranslation()
  const { repriced, removed } = changes
  if (!repriced.length && !removed.length) return null
  return (
    <div role="status" className="mb-6 space-y-1 rounded-2xl bg-mango/25 p-4 text-forest-900">
      {repriced.length > 0 && <p>{t('cart.repriced', { names: repriced.join(', ') })}</p>}
      {removed.length > 0 && <p>{t('cart.unavailable', { names: removed.join(', ') })}</p>}
    </div>
  )
}
