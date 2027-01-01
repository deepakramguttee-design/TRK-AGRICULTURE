// Mots que les clients tapent (créole, anglais, français courant) → nom du catalogue.
const SYNONYMS = {
  tomate: 'pomme d amour', tomato: 'pomme d amour', pomdamour: 'pomme d amour',
  brinjal: 'bringelle', brinzel: 'bringelle', eggplant: 'bringelle', aubergine: 'bringelle', bringelle: 'aubergine',
  onion: 'oignon', zonyon: 'oignon', piman: 'piment', chilli: 'piment', chili: 'piment',
  leti: 'laitue', lettuce: 'laitue', thyme: 'thym', parsley: 'persil', celery: 'celeri', leek: 'poireau',
  cabbage: 'chou', cauliflower: 'chou fleur', okra: 'lalo', gombo: 'lalo', watermelon: 'pasteque',
  pumpkin: 'giraumon', cucumber: 'concombre', beetroot: 'betterave', basil: 'basilic', pepper: 'poivron',
  bred: 'brede', herbe: 'epices', herb: 'epices',
}

export const normalize = text => (text ?? '').toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim()

const singular = word => word.length > 3 ? word.replace(/[sx]$/, '') : word
const words = text => normalize(text).split(' ').map(singular).filter(Boolean)

/** Vrai si chaque mot cherché (ou son synonyme) figure dans le nom ou la catégorie. */
export function matchesSearch(query, ...fields) {
  const haystack = ' ' + words(fields.join(' ')).join(' ')
  const has = text => words(text).every(w => haystack.includes(' ' + w))
  return words(query).every(w => has(w) || (SYNONYMS[w] && has(SYNONYMS[w])))
}
