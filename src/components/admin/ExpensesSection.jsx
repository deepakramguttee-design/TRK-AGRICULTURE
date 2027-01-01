import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, Pencil, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { shopDay } from '@/lib/dates'
import { EXPENSE_CATEGORIES, EXPENSE_METHODS, parseAmount } from '@/lib/accounting'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/ui/form-field'

const SELECT = 'w-full border px-3'
const FIRST_DAY = '2020-01-01'
const emptyForm = today => ({ spent_on: today, category: 'seeds', description: '', amount: '', payment_method: 'cash' })

/** Saisie et liste des dépenses de l'année ; `onChanged(jour)` recharge le tableau. */
export default function ExpensesSection({ expenses, year, number, onChanged }) {
  const { t, i18n } = useTranslation()
  const [today] = useState(() => shopDay(Date.now()))
  const [form, setForm] = useState(() => emptyForm(today))
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }))
  const dayLabel = day => new Date(`${day}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short' })

  function reset() {
    setForm(emptyForm(today))
    setEditingId(null)
    setErrors({})
  }

  function edit(expense) {
    setEditingId(expense.id)
    setErrors({})
    setForm({ ...expense, amount: String(expense.amount_mur) })
    document.getElementById('expenses-title')?.scrollIntoView({ block: 'start' })
  }

  // .select('id') : sans droit, la base ne modifie rien et ne signale aucune erreur.
  async function run(query, message) {
    setBusy(true)
    const { data, error } = await query.select('id')
    setBusy(false)
    if (error || !data?.length) {
      toast({ title: t('accounting.expenses.error'), description: error?.message, variant: 'destructive' })
      return false
    }
    toast({ title: message })
    return true
  }

  async function save(e) {
    e.preventDefault()
    const amount = parseAmount(form.amount)
    const isDateValid = form.spent_on >= FIRST_DAY && form.spent_on <= shopDay(Date.now())
    const found = {
      ...(!isDateValid && { spent_on: t('accounting.expenses.badDate') }),
      ...(!form.description.trim() && { description: t('accounting.expenses.required') }),
      ...(!amount && { amount: t('accounting.expenses.badAmount') }),
    }
    setErrors(found)
    if (Object.keys(found).length) return
    const row = {
      spent_on: form.spent_on, category: form.category, description: form.description.trim(),
      amount_mur: amount, payment_method: form.payment_method,
    }
    const table = supabase.from('expenses')
    const done = await run(editingId ? table.update(row).eq('id', editingId) : table.insert(row), t('accounting.expenses.saved'))
    if (!done) return
    reset()
    onChanged(row.spent_on)
  }

  async function remove(expense) {
    const label = `${expense.description} (Rs ${number.format(expense.amount_mur)})`
    if (!window.confirm(t('accounting.expenses.confirmDelete', { label }))) return
    if (!await run(supabase.from('expenses').delete().eq('id', expense.id), t('accounting.expenses.deleted'))) return
    if (editingId === expense.id) reset()
    onChanged()
  }

  return (
    <section aria-labelledby="expenses-title" className="mt-12 pb-28">
      <h2 id="expenses-title" className="scroll-mt-24 font-display text-2xl font-semibold text-forest-800">{t('accounting.expenses.title')}</h2>

      <form onSubmit={save} noValidate className="my-5 grid gap-4 rounded-2xl border border-forest-800/15 bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField label={t('accounting.expenses.date')} error={errors.spent_on} required>
          {p => <Input {...p} type="date" min={FIRST_DAY} max={today} value={form.spent_on} onChange={set('spent_on')} />}
        </FormField>
        <FormField label={t('accounting.expenses.category')}>
          {({ className, ...p }) => (
            <select {...p} className={`${className} ${SELECT}`} value={form.category} onChange={set('category')}>
              {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{t(`accounting.expenses.categories.${c}`)}</option>)}
            </select>
          )}
        </FormField>
        <FormField label={t('accounting.expenses.amount')} error={errors.amount} required>
          {p => <Input {...p} inputMode="decimal" autoComplete="off" value={form.amount} onChange={set('amount')} />}
        </FormField>
        <FormField label={t('accounting.expenses.method')}>
          {({ className, ...p }) => (
            <select {...p} className={`${className} ${SELECT}`} value={form.payment_method} onChange={set('payment_method')}>
              {EXPENSE_METHODS.map(m => <option key={m} value={m}>{t(`accounting.expenses.methods.${m}`)}</option>)}
            </select>
          )}
        </FormField>
        <div className="sm:col-span-2 lg:col-span-4">
          <FormField label={t('accounting.expenses.description')} hint={t('accounting.expenses.descriptionHint')} error={errors.description} required>
            {p => <Input {...p} maxLength={200} value={form.description} onChange={set('description')} />}
          </FormField>
        </div>
        <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-4">
          <Button type="submit" className="h-11 gap-2" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {t(editingId ? 'accounting.expenses.update' : 'accounting.expenses.add')}
          </Button>
          {editingId && <Button type="button" variant="outline" className="h-11" onClick={reset}>{t('accounting.expenses.cancel')}</Button>}
        </div>
      </form>

      {expenses.length === 0 ? (
        <p className="text-muted-foreground">{t('accounting.expenses.empty', { year })}</p>
      ) : (
        <ul className="divide-y divide-forest-800/10 rounded-2xl border border-forest-800/15 bg-card">
          {expenses.map(x => (
            <li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
              <span className="w-16 text-sm text-muted-foreground">{dayLabel(x.spent_on)}</span>
              <span className="min-w-0 flex-1 basis-40">
                <span className="block break-words font-medium text-forest-800">{x.description}</span>
                <span className="block text-sm text-muted-foreground">{t(`accounting.expenses.categories.${x.category}`)} · {t(`accounting.expenses.methods.${x.payment_method}`)}</span>
              </span>
              <span className="font-semibold tabular-nums text-forest-800">Rs {number.format(x.amount_mur)}</span>
              <span className="flex">
                <Button variant="ghost" size="icon" className="h-11 w-11" disabled={busy} onClick={() => edit(x)} aria-label={t('accounting.expenses.editLabel', { label: x.description })}><Pencil className="h-4 w-4" aria-hidden /></Button>
                <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive" disabled={busy} onClick={() => remove(x)} aria-label={t('accounting.expenses.deleteLabel', { label: x.description })}><Trash2 className="h-4 w-4" aria-hidden /></Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
