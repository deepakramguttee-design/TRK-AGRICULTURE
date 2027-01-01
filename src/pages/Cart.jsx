import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Trash2, Minus, Plus, Leaf, ShoppingBag } from 'lucide-react'
import { useCart } from '@/contexts/CartContext'
import { Button } from '@/components/ui/button'
import ProductImage from '@/components/ProductImage'
import CartChanges from '@/components/checkout/CartChanges'
import { useCartSync } from '@/hooks/useCartSync'
import { useDeliveryEnabled } from '@/hooks/useDeliveryEnabled'
import { FREE_DELIVERY_THRESHOLD } from '@/lib/delivery'

export default function Cart() {
  const { t } = useTranslation()
  const { items, cartTotal, removeFromCart, updateQuantity, clearCart } = useCart()
  const changes = useCartSync()
  const isPickupOnly = useDeliveryEnabled() === false

  const isFreeDelivery = cartTotal >= FREE_DELIVERY_THRESHOLD
  const amountUntilFree = (FREE_DELIVERY_THRESHOLD - cartTotal).toFixed(2)

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <Leaf className="h-16 w-16 mx-auto mb-4 opacity-20" />
        <h1 className="mb-2 font-display text-3xl font-semibold text-forest-800">{t('cart.empty')}</h1>
        <p className="text-muted-foreground mb-6">{t('cart.emptyDesc')}</p>
        <Button asChild>
          <Link to="/catalogue">
            <ShoppingBag className="h-4 w-4 mr-2" />
            {t('cart.discover')}
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <h1 className="mb-8 font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{t('cart.title')}</h1>
      <CartChanges changes={changes} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        {/* ── Colonne gauche : items ── */}
        <div>
          <div className="divide-y divide-forest-800/10 rounded-2xl border border-forest-800/15 bg-card px-4 sm:px-6">
            {items.map(item => {
              // Nom de variété toujours en français, quelle que soit la langue d'interface.
              const name = item.name_fr
              const lineTotal = item.price_mur * item.quantity
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-start gap-4 py-5"
                >
                  {/* Miniature */}
                  <div className="h-20 w-20 flex-shrink-0 sm:h-24 sm:w-24 rounded-lg overflow-hidden bg-cream-200 flex items-center justify-center">
                    <ProductImage product={item} alt="" sizes="96px" />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold leading-snug text-forest-800">{name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Rs {Number(item.price_mur).toFixed(2)} / {item.unit}
                    </p>

                    {/* Sélecteur quantité */}
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        aria-label={t('cart.decreaseOf', { name })}
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="h-11 w-11 rounded-lg border border-forest-800/25 flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={t('cart.increaseOf', { name })}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="h-11 w-11 rounded-lg border border-forest-800/25 flex items-center justify-center hover:bg-muted transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Prix ligne + supprimer */}
                  <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-col sm:items-end">
                    <p className="whitespace-nowrap font-semibold tabular-nums text-forest-800">
                      Rs {lineTotal.toFixed(2)}
                    </p>
                    <button
                      type="button"
                      aria-label={t('cart.removeOf', { name })}
                      onClick={() => removeFromCart(item.id)}
                      className="-mr-3 flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="mt-2 min-h-11 text-sm text-muted-foreground hover:text-destructive transition-colors underline-offset-2 hover:underline"
          >
            {t('cart.clear')}
          </button>
        </div>

        {/* ── Colonne droite : récap sticky ── */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          <div className="space-y-3 rounded-2xl border border-forest-800/15 bg-card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-forest-800">{t('cart.summary')}</h2>

            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('cart.subtotal')}</span>
              <span className="font-medium">Rs {cartTotal.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('cart.delivery')}</span>
              <span className="font-medium">
                {isPickupOnly ? t('cart.pickupOnly') : isFreeDelivery ? t('cart.free') : '—'}
              </span>
            </div>

            {/* Livraison gratuite banner */}
            {isPickupOnly ? null : isFreeDelivery ? (
              <div className="flex items-center gap-2 rounded-lg bg-forest-800/5 px-3 py-2 text-sm font-medium text-forest-700">
                {t('cart.freeDeliveryReached')}
              </div>
            ) : (
              <div className="rounded-lg bg-mango/25 px-3 py-2 text-sm text-forest-900">
                {t('cart.freeDeliveryProgress', { amount: amountUntilFree })}
              </div>
            )}

            <div className="border-t pt-3 flex justify-between items-center">
              <span className="font-semibold">{t('cart.total')}</span>
              <span className="text-2xl font-bold text-primary">Rs {cartTotal.toFixed(2)}</span>
            </div>

            <Button className="h-12 w-full text-base" asChild>
              <Link to="/commande">{t('cart.checkout')}</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
