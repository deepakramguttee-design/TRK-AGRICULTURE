const MAX_WIDTH = 1200
const QUALITY = 0.85
const WATERMARK_URL = '/filigrane.png'
// Mêmes proportions que les photos déjà préparées dans public/produits.
const WATERMARK_WIDTH = 0.4
const WATERMARK_RIGHT = 0.975
const WATERMARK_BOTTOM = 0.985
const WATERMARK_OPACITY = 0.9

/** Nom horodaté : optimizedImages.js s'en sert pour repérer une photo plus récente. */
export const uploadName = (sku, ext) => `${sku}-${Date.now()}.${ext}`

async function loadWatermark() {
  const response = await fetch(WATERMARK_URL)
  if (!response.ok) throw new Error('filigrane introuvable')
  return createImageBitmap(await response.blob())
}

/** En bas à droite du carré central, seule partie visible en boutique. */
function drawWatermark(context, watermark, { width, height }) {
  const side = Math.min(width, height)
  const markWidth = side * WATERMARK_WIDTH
  const markHeight = markWidth * watermark.height / watermark.width
  context.globalAlpha = WATERMARK_OPACITY
  const x = (width - side) / 2 + side * WATERMARK_RIGHT - markWidth
  const y = (height - side) / 2 + side * WATERMARK_BOTTOM - markHeight
  context.drawImage(watermark, x, y, markWidth, markHeight)
}

/**
 * Réduit la photo et y pose le filigrane ; rejette si l'un des deux est illisible,
 * pour ne jamais publier une photo sans filigrane.
 * createImageBitmap et non <img src="blob:…"> : la CSP du site bloque blob:.
 */
export async function preparePhoto(file) {
  const [photo, watermark] = await Promise.all([
    createImageBitmap(file, { imageOrientation: 'from-image' }),
    loadWatermark(),
  ])
  const scale = Math.min(1, MAX_WIDTH / photo.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(photo.width * scale)
  canvas.height = Math.round(photo.height * scale)
  const context = canvas.getContext('2d')
  context.imageSmoothingQuality = 'high'
  context.drawImage(photo, 0, 0, canvas.width, canvas.height)
  drawWatermark(context, watermark, canvas)
  photo.close()
  watermark.close()
  const blob = await new Promise(resolve => canvas.toBlob(resolve, file.type, QUALITY))
  if (!blob) throw new Error('image illisible')
  return new File([blob], file.name, { type: file.type })
}
