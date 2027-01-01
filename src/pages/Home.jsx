import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import FeaturedProducts from '@/components/FeaturedProducts'
import { supabase } from '@/lib/supabase'

const WHY_COUNT = 4
const MS_PER_DAY = 86400000
const MAX_READY_BATCHES = 3
// Maurice a deux saisons : été (novembre-avril) et hiver (mai-octobre).
const SEASON_KEYS = ['summer', 'winter']
const WINTER_MONTHS = { first: 4, last: 9 } // index JS : mai = 4, octobre = 9

function currentSeason(month) {
  return month >= WINTER_MONTHS.first && month <= WINTER_MONTHS.last ? 'winter' : 'summer'
}

const isReady = (batch, now) =>
  batch.estimated_days - Math.floor((now - new Date(batch.sown_date)) / MS_PER_DAY) <= 0

function Hero({ t }) {
  return (
    <section className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] bg-forest-800 text-cream-50">
      <div className="flex flex-col justify-center px-4 py-12 lg:py-20 lg:pr-12 lg:pl-4 xl:pl-[calc((100vw-1280px)/2+1rem)] 2xl:pl-[calc((100vw-1536px)/2+1rem)]">
        <h1 className="font-display font-semibold text-balance text-[2.75rem] leading-[1.04] sm:text-6xl xl:text-7xl tracking-[-0.02em]">
          {t('home.hero.title')}
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-cream-100/85">
          {t('home.hero.subtitle')}
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Button size="lg" asChild className="rounded-full px-7 h-12 text-base bg-mango text-forest-900 hover:bg-cream-50 gap-2">
            <Link to="/catalogue">
              {t('home.hero.cta')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild className="rounded-full px-7 h-12 text-base border-cream-50/40 bg-transparent text-cream-50 hover:bg-cream-50 hover:text-forest-900">
            <Link to="/b2b">{t('nav.b2b')}</Link>
          </Button>
        </div>
      </div>
      <img
        src="/accueil/serre-1400.jpg"
        srcSet="/accueil/serre-800.jpg 800w, /accueil/serre-1400.jpg 1400w"
        sizes="(min-width: 1024px) 58vw, 100vw"
        alt={t('home.hero.photoAlt')}
        width="1400"
        height="1050"
        fetchPriority="high"
        className="w-full h-full max-h-[60vh] lg:max-h-none lg:h-[min(78vh,760px)] object-cover object-[45%_60%]"
      />
    </section>
  )
}

function Why({ t }) {
  return (
    <section className="bg-cream-50 py-16 md:py-24">
      <div className="container mx-auto px-4 grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
        <h2 className="font-display text-4xl md:text-5xl font-semibold text-forest-800 text-balance leading-[1.08]">
          {t('home.why.title')}
        </h2>
        <dl className="grid gap-x-12 sm:grid-cols-2">
          {Array.from({ length: WHY_COUNT }, (_, i) => (
            <div key={i} className="border-t border-forest-800/20 py-6">
              <dt className="text-lg font-semibold text-forest-800">{t(`home.why.items.${i}.title`)}</dt>
              <dd className="mt-2 leading-relaxed text-forest-700">{t(`home.why.items.${i}.desc`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function ReadyNow({ t, batches }) {
  if (batches.length === 0) return null
  return (
    <section className="bg-lime/25 py-12 md:py-14">
      <div className="container mx-auto px-4 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-forest-800">{t('nursery.homeSection.title')}</h2>
          <p className="mt-2 text-forest-700">{t('nursery.homeSection.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <ul className="flex flex-wrap gap-2">
            {batches.map(b => (
              <li key={b.id} className="rounded-full bg-cream-50 px-4 py-2 font-semibold text-forest-800">{b.variety_name}</li>
            ))}
          </ul>
          <Link to="/pepiniere" className="inline-flex items-center gap-2 py-2 font-semibold text-forest-800 underline underline-offset-4 decoration-forest-800/40 hover:decoration-forest-800">
            {t('nursery.homeSection.cta')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  )
}

function Seasons({ t }) {
  const current = currentSeason(new Date().getMonth())
  return (
    <section className="paper py-16 md:py-24">
      <div className="container mx-auto px-4">
        <h2 className="font-display text-3xl md:text-4xl font-semibold text-forest-800 text-balance">{t('home.seasons.title')}</h2>
        <ol className="mt-10 grid md:grid-cols-2 overflow-hidden rounded-2xl border border-forest-800/20 divide-y md:divide-y-0 md:divide-x divide-forest-800/20">
          {SEASON_KEYS.map(key => {
            const isCurrent = key === current
            const items = t(`home.seasons.${key}.items`, { returnObjects: true })
            return (
              <li key={key} aria-current={isCurrent ? 'date' : undefined} className={`p-6 md:p-8 ${isCurrent ? 'bg-forest-800 text-cream-50' : 'bg-cream-50 text-forest-800'}`}>
                <p className="font-display text-2xl font-semibold">{t(`home.seasons.${key}.tag`)}</p>
                <p className={`text-sm ${isCurrent ? 'text-cream-100/85' : 'text-forest-700'}`}>{t(`home.seasons.${key}.label`)}</p>
                <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1.5">
                  {items.map(item => <li key={item}>{item}</li>)}
                </ul>
                {key === 'summer' && (
                  <p className={`mt-5 border-t pt-4 text-sm ${isCurrent ? 'border-cream-50/25 text-cream-100/85' : 'border-forest-800/15 text-forest-700'}`}>
                    {t('home.seasons.summer.cyclone')}
                  </p>
                )}
              </li>
            )
          })}
        </ol>
        <p className="mt-4 text-sm text-forest-700">{t('home.seasons.note')}</p>
      </div>
    </section>
  )
}

function FinalCta({ t }) {
  return (
    <section className="bg-forest-800 py-16 md:py-20 text-cream-50">
      <div className="container mx-auto px-4 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl md:text-5xl font-semibold text-balance leading-[1.08]">{t('home.cta.title')}</h2>
          <p className="mt-4 leading-relaxed text-cream-100/85">{t('home.cta.desc')}</p>
        </div>
        <Button size="lg" asChild className="self-start md:self-auto rounded-full px-8 h-12 text-base font-semibold bg-mango text-forest-900 hover:bg-cream-50 gap-2">
          <Link to="/catalogue">
            {t('home.hero.cta')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  )
}

export default function Home() {
  const { t } = useTranslation()
  const { isAdmin, isEmployee, loading: authLoading } = useAuth()
  const [readyBatches, setReadyBatches] = useState([])

  useEffect(() => {
    supabase.from('sowing_batches').select('*').then(({ data, error }) => {
      if (error) console.error('Lots de pépinière indisponibles :', error.message)
      if (!data) return
      const now = Date.now()
      setReadyBatches(data.filter(b => isReady(b, now)).slice(0, MAX_READY_BATCHES))
    })
  }, [])

  // Staff (admin/operator) déjà connecté qui ouvre l'accueil → espace staff.
  // L'admin en session AAL1 sera renvoyé par ProtectedAdminRoute vers
  // /admin/login pour finir son TOTP.
  if (!authLoading && (isAdmin || isEmployee)) {
    return <Navigate to="/admin" replace />
  }

  return (
    <div className="flex flex-col">
      <Hero t={t} />
      <FeaturedProducts />
      <ReadyNow t={t} batches={readyBatches} />
      <Why t={t} />
      <Seasons t={t} />
      <FinalCta t={t} />
    </div>
  )
}
