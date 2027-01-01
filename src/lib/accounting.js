import { shopDay } from '@/lib/dates'

const amount = order => Number(order.total_mur || 0)
const METHOD_COLUMN = { cod: 'cash', juice: 'juice' }
const emptyRow = () => ({ orders: 0, sales: 0, cash: 0, juice: 0, other: 0, collected: 0, due: 0, expenses: 0, balance: 0 })

// Mêmes valeurs que les contraintes de la table `expenses`.
export const EXPENSE_CATEGORIES = ['seeds', 'substrate', 'trays', 'fertilizer', 'utilities', 'transport', 'labour', 'equipment', 'other']
export const EXPENSE_METHODS = ['cash', 'juice', 'bank_transfer', 'card']
const MAX_AMOUNT = 100_000_000

/** « 1 250,50 » → 1250.5 ; null si ce n'est pas un montant positif à deux décimales au plus. */
export function parseAmount(text) {
  const clean = String(text).replace(/\s/g, '').replace(',', '.')
  const value = /^\d+(\.\d{1,2})?$/.test(clean) ? Number(clean) : 0
  return value > 0 && value < MAX_AMOUNT ? value : null
}

/**
 * Tableau annuel. Ventes et reste dû : mois de la commande. Encaissé : mois du paiement.
 * Dépenses : mois de la dépense. Solde : encaissé moins dépenses.
 * Les commandes annulées sont exclues ; celles déjà payées sont signalées à part.
 */
export function buildYear(orders, expenses, year) {
  const months = Array.from({ length: 12 }, emptyRow)
  let cancelledPaid = 0
  const monthOf = date => { const day = shopDay(date); return day.startsWith(`${year}-`) ? Number(day.slice(5, 7)) - 1 : -1 }
  for (const order of orders) {
    const isPaid = order.payment_status === 'paid'
    const sold = monthOf(order.created_at)
    const paid = isPaid ? monthOf(order.paid_at ?? order.created_at) : -1
    if (order.status === 'cancelled') { if (paid >= 0) cancelledPaid += amount(order); continue }
    if (sold >= 0) {
      months[sold].orders += 1
      months[sold].sales += amount(order)
      if (!isPaid) months[sold].due += amount(order)
    }
    if (paid >= 0) {
      months[paid][METHOD_COLUMN[order.payment_method] ?? 'other'] += amount(order)
      months[paid].collected += amount(order)
    }
  }
  for (const expense of expenses) {
    if (expense.spent_on.startsWith(`${year}-`)) months[Number(expense.spent_on.slice(5, 7)) - 1].expenses += Number(expense.amount_mur)
  }
  for (const row of months) row.balance = row.collected - row.expenses
  const total = months.reduce((sum, row) => Object.fromEntries(Object.keys(sum).map(k => [k, sum[k] + row[k]])), emptyRow())
  return { months, total, cancelledPaid }
}

// Une cellule commençant par = + - @ serait exécutée comme formule par Excel.
function cell(value) {
  if (typeof value === 'number') return value.toFixed(2).replace('.', ',').replace(/,00$/, '')
  const text = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

/** Fichier lisible par Excel en français : point-virgule, virgule décimale, accents. */
export function downloadCsv(filename, rows) {
  const blob = new Blob(['\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
