import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

/** Panne de chargement : à ne jamais confondre avec « rien à afficher ». */
export default function LoadError({ onRetry }) {
  const { t } = useTranslation()
  return (
    <div role="alert" className="container mx-auto max-w-lg px-4 py-20 text-center">
      <p className="mb-5 text-lg text-forest-800">{t('common.offline')}</p>
      <Button className="h-12 px-6" onClick={onRetry}>{t('common.retry')}</Button>
    </div>
  )
}
