import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ShoppingCart, Check, Minus, Plus } from 'lucide-react'
import { useCart } from '@/contexts/CartContext'
import { Button } from '@/components/ui/button'
import ProductImage from '@/components/ProductImage'

export const CATEGORY_EMOJI = {
  epices:  '🌿',
  salades: '🥬',
  bredes:  '🍃',
  legumes: '🥕',
  melons:  '🍈',
}

const ADDED_FEEDBACK_MS = 1500
const STEP_BUTTON = 'h-10 w-10 shrink-0 flex items-center justify-center text-forest-800 hover:bg-cream-200 transition-colors focus-visible:-outline-offset-2'

// Un statut n'est signalé que s'il sort de l'ordinaire : « Disponible » partout
// n'apprend rien au client.
const STATUS_STYLES = {
  in_production: 'bg-mango text-forest-900',
  coming_soon:   'bg-cream-50 text-forest-800',
}

const formatPrice = price => {
  const value = Number(price)
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

export default function ProductCard({ product, className = '' }) {
  const { t } = useTranslation()
  const { addToCart } = useCart()
  const [justAdded, setJustAdded] = useState(false)
  const [qty, setQty] = useState(1)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  // Nom de variété toujours en français, quelle que soit la langue d'interface.
  const name = product.name_fr
  const href = `/produit/${product.sku}`
  const statusStyle = STATUS_STYLES[product.status]

  function handleAddToCart() {
    addToCart({ ...product, quantity: qty || 1 })
    setJustAdded(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setJustAdded(false), ADDED_FEEDBACK_MS)
  }

  function handleQtyInput(e) {
    const value = parseInt(e.target.value, 10)
    if (value >= 1) setQty(value)
    else if (e.target.value === '') setQty('')
  }

  return (
    <article className={`group flex flex-col h-full overflow-hidden rounded-2xl bg-card border border-forest-800/10 transition-[box-shadow,border-color] duration-200 hover:shadow-leafy hover:border-forest-800/25 ${className}`}>
      <Link to={href} tabIndex={-1} aria-hidden className="relative m-2 mb-0 block aspect-square overflow-hidden rounded-xl">
        <ProductImage product={product} alt="" sizes="(max-width:640px) 42vw, 220px" className="transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
        {statusStyle && (
          <span className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle}`}>
            {t(`catalog.status.${product.status}`)}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="font-semibold leading-snug text-forest-800">
          <Link to={href} className="hover:underline underline-offset-4">{name}</Link>
        </h3>
        <p className="mt-0.5 mb-3 text-base font-bold tabular-nums text-forest-800">
          Rs {formatPrice(product.price_mur)}
          <span className="ml-1 text-sm font-normal text-muted-foreground">/ {product.unit}</span>
        </p>

        <div className="mt-auto space-y-2">
          <div className="flex items-center overflow-hidden rounded-lg border border-forest-800/20">
            <button type="button" onClick={() => setQty(q => Math.max(1, (q || 1) - 1))} aria-label={t('cart.decrease', { name })} className={STEP_BUTTON}>
              <Minus className="h-4 w-4" aria-hidden />
            </button>
            <input
              type="number"
              min="1"
              inputMode="numeric"
              value={qty}
              onChange={handleQtyInput}
              onBlur={() => setQty(q => q || 1)}
              aria-label={t('catalog.quantity', { name })}
              className="min-w-0 flex-1 h-10 bg-transparent text-center font-semibold tabular-nums focus-visible:-outline-offset-2 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button type="button" onClick={() => setQty(q => (q || 1) + 1)} aria-label={t('cart.increase', { name })} className={STEP_BUTTON}>
              <Plus className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <Button onClick={handleAddToCart} aria-live="polite" className={`w-full h-10 px-2 gap-2 ${justAdded ? 'bg-forest-600 hover:bg-forest-600' : ''}`}>
            {justAdded ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : <ShoppingCart className="h-4 w-4 shrink-0 hidden sm:block" aria-hidden />}
            {justAdded ? t('catalog.added') : t('catalog.addToCart')}
          </Button>
        </div>
      </div>
    </article>
  )
}
