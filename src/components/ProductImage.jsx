import { useState } from 'react'
import { Leaf } from 'lucide-react'
import { optimizedSources } from '@/lib/optimizedImages'

/**
 * Photo produit : variantes optimisées si elles existent, sinon image_url,
 * sinon (absente ou cassée) un aplat discret au lieu de l'icône du navigateur.
 */
export default function ProductImage({ product, alt, sizes = '220px', eager = false, className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const optimized = optimizedSources(product.sku)
  const src = optimized?.fallback ?? product.image_url

  if (!src || failedUrl === src) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-cream-200" role="img" aria-label={alt}>
        <Leaf className="h-1/4 w-1/4 max-h-20 text-forest-600/40" strokeWidth={1.25} aria-hidden />
      </div>
    )
  }

  return (
    <picture>
      {optimized && <source type="image/webp" srcSet={optimized.webp} sizes={sizes} />}
      {optimized && <source type="image/jpeg" srcSet={optimized.jpg} sizes={sizes} />}
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        width="800"
        height="800"
        onError={() => setFailedUrl(src)}
        className={`w-full h-full object-cover ${className}`}
      />
    </picture>
  )
}
