const RELOAD_KEY = 'trk_chunk_reload'
const RELOAD_COOLDOWN_MS = 60_000
let isUpdateReady = false

export const hasPendingUpdate = () => isUpdateReady

/** Une nouvelle version est installée en arrière-plan : on la note, sans couper le client. */
export function watchForUpdates() {
  // Fichier d'une ancienne version disparu après une publication : un seul rechargement.
  window.addEventListener('vite:preloadError', event => {
    try {
      if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) || 0) < RELOAD_COOLDOWN_MS) return
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
    } catch { return }
    event.preventDefault()
    window.location.reload()
  })

  const worker = navigator.serviceWorker
  if (!worker) return
  const wasControlled = Boolean(worker.controller) // première visite : rien à mettre à jour
  worker.addEventListener('controllerchange', () => { if (wasControlled) isUpdateReady = true })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    worker.getRegistration().then(registration => registration?.update()).catch(() => { /* hors ligne */ })
  })
}
