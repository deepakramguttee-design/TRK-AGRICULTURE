// Auto-généré : SKUs disposant de variantes photo optimisées (WebP + JPG,
// 800/400) partagées avec le site vitrine Kailash Farming. Sert de source
// d'images optimisées dans ProductCard (fallback : image_url Supabase).
export const OPTIMIZED_SKUS = new Set([
  'BRE-001', 'BRE-002', 'BRE-003', 'BRE-004',
  'EPI-001', 'EPI-002', 'EPI-003', 'EPI-004',
  'LEG-001', 'LEG-002', 'LEG-003', 'LEG-004', 'LEG-005', 'LEG-006',
  'LEG-007', 'LEG-008', 'LEG-009', 'LEG-010',
  'LEG-011', 'LEG-013', 'LEG-015', 'LEG-016', 'LEG-017', 'LEG-018', 'LEG-019',
  'LEG-020', 'LEG-022', 'LEG-023', 'LEG-026', 'LEG-027', 'LEG-028',
  'LEG-029', 'LEG-030',
  'SAL-001', 'SAL-002', 'SAL-003', 'SAL-004',
])

// Dernier envoi admin déjà couvert par les variantes ci-dessus. Une photo
// envoyée plus tard (horodatage dans le nom du fichier) les remplace.
const VARIANTS_COVER_UPLOADS_UNTIL = 1782486907294

function isNewerUpload(imageUrl) {
  const sentAt = imageUrl?.match(/\/product-images\/[^/]*-(\d{13})\.\w+$/)?.[1]
  return Number(sentAt ?? 0) > VARIANTS_COVER_UPLOADS_UNTIL
}

/** Variantes du produit, ou null s'il n'en a pas, ou si l'admin a changé ou supprimé la photo. */
export function optimizedSources({ sku, image_url: imageUrl }) {
  if (!OPTIMIZED_SKUS.has(sku) || imageUrl === null || isNewerUpload(imageUrl)) return null
  const b = `/produits/${sku}`
  return {
    webp: `${b}-400.webp 400w, ${b}-800.webp 800w`,
    jpg: `${b}-400.jpg 400w, ${b}-800.jpg 800w`,
    fallback: `${b}-800.jpg`,
  }
}

/** Vrai si la photo vient de la pépinière : variante préparée ou nouvel envoi admin. */
export function hasOwnPhoto(product) {
  return Boolean(optimizedSources(product)) || (OPTIMIZED_SKUS.has(product.sku) && isNewerUpload(product.image_url))
}
