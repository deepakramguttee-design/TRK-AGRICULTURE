import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <div className="container mx-auto max-w-xl px-4 py-16 sm:py-24">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{t('notFound.title')}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{t('notFound.desc')}</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button className="h-12 px-6 text-base" asChild><Link to="/catalogue">{t('home.hero.cta')}</Link></Button>
        <Button variant="outline" className="h-12 px-6 text-base" asChild><Link to="/contact">{t('nav.contact')}</Link></Button>
      </div>
    </div>
  )
}
