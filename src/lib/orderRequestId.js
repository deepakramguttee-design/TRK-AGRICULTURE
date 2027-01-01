const STORAGE_KEY = 'trk_order_request'

function readStored() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) } catch { return null }
}

// crypto.randomUUID manque sur les navigateurs un peu anciens.
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
    (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16))
}

/**
 * Identifiant stable tant que la commande ne change pas : renvoyer la même
 * commande après une coupure ne crée pas de doublon côté serveur.
 */
export function orderRequestId(payload) {
  const content = JSON.stringify(payload)
  const stored = readStored()
  if (stored?.content === content) return stored.id
  const id = newId()
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ id, content })) } catch { /* stockage refusé */ }
  return id
}

export function clearOrderRequestId() {
  try { sessionStorage.removeItem(STORAGE_KEY) } catch { /* stockage refusé */ }
}
