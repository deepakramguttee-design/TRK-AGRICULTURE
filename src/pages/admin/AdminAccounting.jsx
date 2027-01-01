import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { shopDay } from '@/lib/dates'
import { buildYear, downloadCsv } from '@/lib/accounting'
import { Button } from '@/components/ui/button'
import ExpensesSection from '@/components/admin/ExpensesSection'
import LoadError from '@/components/LoadError'

const PAGE_SIZE = 1000 // limite de lignes par lecture côté base
const COLUMNS = ['orders', 'sales', 'cash', 'juice', 'other', 'collected', 'due', 'expenses', 'balance']
const STRONG_COLUMNS = ['collected', 'balance']

async function fetchAll(table, columns, dateColumn) {
  const all = []
  for (;;) {
    const { data, error } = await supabase.from(table)
      .select(columns)
      .order(dateColumn).order('id').range(all.length, all.length + PAGE_SIZE - 1)
    if (error) throw error
    all.push(...data)
    if (data.length < PAGE_SIZE) return all
  }
}

const fetchBooks = () => Promise.all([
  fetchAll('orders', 'id, order_number, created_at, paid_at, customer_name, total_mur, payment_method, payment_status, status', 'created_at'),
  fetchAll('expenses', 'id, spent_on, category, description, amount_mur, payment_method', 'spent_on'),
])

export default function AdminAccounting() {
  const { t, i18n } = useTranslation()
  const thisYear = Number(shopDay(Date.now()).slice(0, 4))
  const [orders, setOrders] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [hasError, setHasError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [year, setYear] = useState(thisYear)

  useEffect(() => {
    let isMounted = true
    fetchBooks()
      .then(([orderRows, expenseRows]) => { if (isMounted) { setOrders(orderRows); setExpenses(expenseRows); setHasError(false) } })
      .catch(() => { if (isMounted) setHasError(true) })
    return () => { isMounted = false }
  }, [attempt])

  const report = useMemo(() => buildYear(orders ?? [], expenses, year), [orders, expenses, year])

  if (hasError) return <LoadError onRetry={() => setAttempt(n => n + 1)} />
  if (!orders) return <div className="flex justify-center py-16"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>

  const locale = i18n.language === 'en' ? 'en-GB' : 'fr-FR'
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const monthName = i => new Date(2000, i, 1).toLocaleDateString(locale, { month: 'long' })
  const firstYear = Math.min(
    thisYear,
    orders.length ? Number(shopDay(orders[0].created_at).slice(0, 4)) : thisYear,
    expenses.length ? Number(expenses[0].spent_on.slice(0, 4)) : thisYear,
  )
  const yearExpenses = expenses.filter(x => x.spent_on.startsWith(`${year}-`)).reverse()
  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, i) => thisYear - i)
  const headers = COLUMNS.map(c => t(`accounting.cols.${c}`))

  function exportMonths() {
    downloadCsv(`comptabilite-${year}.csv`, [
      [t('accounting.month'), ...headers],
      ...report.months.map((row, i) => [monthName(i), ...COLUMNS.map(c => row[c])]),
      [t('accounting.total'), ...COLUMNS.map(c => report.total[c])],
    ])
  }

  function exportOrders() {
    const inYear = date => date && shopDay(date).startsWith(`${year}-`)
    downloadCsv(`commandes-${year}.csv`, [
      ['order', 'date', 'customer', 'amount', 'method', 'payment', 'paidOn', 'status'].map(k => t(`accounting.detail.${k}`)),
      ...orders.filter(o => inYear(o.created_at) || inYear(o.paid_at)).map(o => [
        o.order_number, shopDay(o.created_at), o.customer_name, Number(o.total_mur || 0), t(`payments.methods.${o.payment_method}`),
        t(`payments.status.${o.payment_status}`), o.paid_at ? shopDay(o.paid_at) : '', o.status,
      ]),
    ])
  }

  function exportExpenses() {
    downloadCsv(`depenses-${year}.csv`, [
      ['date', 'category', 'description', 'amount', 'method'].map(k => t(`accounting.expenses.${k}`)),
      ...yearExpenses.map(x => [
        x.spent_on, t(`accounting.expenses.categories.${x.category}`), x.description, Number(x.amount_mur),
        t(`accounting.expenses.methods.${x.payment_method}`),
      ]),
    ])
  }

  function handleExpensesChanged(day) {
    if (day) setYear(Number(day.slice(0, 4)))
    setAttempt(n => n + 1)
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-forest-800">{t('accounting.title')}</h1>
      <p className="mt-1 max-w-2xl text-muted-foreground">{t('accounting.subtitle')}</p>

      <div className="my-6 flex flex-wrap items-center gap-3">
        <select aria-label={t('accounting.year')} value={year} onChange={e => setYear(Number(e.target.value))}
          className="h-11 rounded-md border border-forest-800/25 bg-card px-3 text-base font-semibold text-forest-800">
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <Button className="h-11 gap-2" onClick={exportMonths}><Download className="h-4 w-4" aria-hidden />{t('accounting.exportMonths')}</Button>
        <Button variant="outline" className="h-11 gap-2" onClick={exportOrders}><Download className="h-4 w-4" aria-hidden />{t('accounting.exportOrders')}</Button>
        <Button variant="outline" className="h-11 gap-2" onClick={exportExpenses}><Download className="h-4 w-4" aria-hidden />{t('accounting.exportExpenses')}</Button>
      </div>

      {report.cancelledPaid > 0 && (
        <p role="status" className="mb-4 rounded-xl bg-mango/25 p-4 text-forest-900">{t('accounting.cancelledPaid', { amount: number.format(report.cancelledPaid) })}</p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-forest-800/15 bg-card" tabIndex={0} role="region" aria-label={t('accounting.title')}>
        <table className="w-full min-w-[960px] tabular-nums">
          <thead className="bg-forest-800 text-left text-sm text-cream-50">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">{t('accounting.month')}</th>
              {headers.map(h => <th key={h} scope="col" className="px-4 py-3 text-right font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-forest-800/10">
            {report.months.map((row, i) => (
              <tr key={i} className={row.orders || row.collected || row.expenses ? '' : 'text-muted-foreground'}>
                <th scope="row" className="px-4 py-3 text-left font-medium capitalize">{monthName(i)}</th>
                {COLUMNS.map(c => <td key={c} className={`px-4 py-3 text-right ${STRONG_COLUMNS.includes(c) ? 'font-semibold' : ''} ${c === 'balance' && row.balance < 0 ? 'text-destructive' : ''}`}>{number.format(row[c])}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-forest-800/30 font-bold text-forest-800">
              <th scope="row" className="px-4 py-3 text-left">{t('accounting.total')}</th>
              {COLUMNS.map(c => <td key={c} className="px-4 py-3 text-right">{number.format(report.total[c])}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">{t('accounting.note')}</p>

      <ExpensesSection expenses={yearExpenses} year={year} number={number} onChanged={handleExpensesChanged} />
    </div>
  )
}
