const MAX_WIDTH = 1200
const QUALITY = 0.85

/** Nom horodaté : optimizedImages.js s'en sert pour repérer une photo plus récente. */
export const uploadName = (sku, ext) => `${sku}-${Date.now()}.${ext}`

/**
 * Réduit une photo trop large avant envoi ; rejette si elle est illisible.
 * createImageBitmap et non <img src="blob:…"> : la CSP du site bloque blob:.
 */
export async function resizeToMax(file, maxWidth = MAX_WIDTH) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  if (bitmap.width <= maxWidth) { bitmap.close(); return file }
  const canvas = document.createElement('canvas')
  canvas.width = maxWidth
  canvas.height = Math.round(bitmap.height * maxWidth / bitmap.width)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise(resolve => canvas.toBlob(resolve, file.type, QUALITY))
  if (!blob) throw new Error('image illisible')
  return new File([blob], file.name, { type: file.type })
}
