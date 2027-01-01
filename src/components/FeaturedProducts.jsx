import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { useProducts } from '@/hooks/useProducts'
import ProductCard from '@/components/ProductCard'
import { optimizedSources } from '@/lib/optimizedImages'

const FEATURED_COUNT = 4
const FETCH_LIMIT = 60

/** Un produit par catégorie d'abord, avec photo, pour montrer l'étendue du catalogue. */
function pickFeatured(products) {
  const withPhoto = products.filter(p => optimizedSources(p.sku))
  const firstOfCategory = withPhoto.filter((p, i) => withPhoto.findIndex(o => o.category === p.category) === i)
  const others = withPhoto.filter(p => !firstOfCategory.includes(p))
  return [...firstOfCategory, ...others].slice(0, FEATURED_COUNT)
}

export default function FeaturedProducts() {
  const { t } = useTranslation()
  const { products, loading } = useProducts({ onlyAvailable: true, limit: FETCH_LIMIT })
  const featured = pickFeatured(products)
  if (!loading && featured.length === 0) return null

  return (
    <section className="py-16 md:py-20">
      <div className="container mx-auto px-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-forest-800">{t('featured.title')}</h2>
          <Link to="/catalogue" className="inline-flex items-center gap-2 py-1 font-semibold text-forest-800 underline underline-offset-4 decoration-forest-800/40 hover:decoration-forest-800">
            {t('featured.viewAllMobile')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {loading
            ? Array.from({ length: FEATURED_COUNT }, (_, i) => <div key={i} className="aspect-[3/5] rounded-2xl bg-cream-200 animate-pulse" />)
            : featured.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </section>
  )
}
