import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Copy, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/ui/form-field'
import { toast } from '@/hooks/use-toast'

const COPIED_FEEDBACK_MS = 2000

function CopyRow({ label, value, note }) {
  const { t } = useTranslation()
  const [isCopied, setIsCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS)
    } catch {
      toast({ title: t('checkout.copyFailed'), variant: 'destructive' })
    }
  }
  const Icon = isCopied ? Check : Copy
  return (
    <div className="flex items-center justify-between gap-4 p-4 sm:px-6">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="break-all text-lg font-semibold tabular-nums text-forest-800">{value}</p>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <Button type="button" variant="outline" onClick={copy} className="h-11 shrink-0 gap-2">
        <Icon className="h-4 w-4" aria-hidden /> {t(isCopied ? 'checkout.juiceStep.copied' : 'checkout.juiceStep.copy')}
      </Button>
    </div>
  )
}

/** Deuxième étape d'une commande Juice : payer dans l'app, puis donner la référence. */
export default function JuicePayment({ orderNumber, total, provider, txnRef, setTxnRef, hasError, canSaveReference, onConfirm, onSkip, saving }) {
  const { t } = useTranslation()
  const amount = `Rs ${Number(total).toFixed(2)}`
  const steps = [
    t('checkout.juiceStep.step1'),
    t('checkout.juiceStep.step2', { amount, number: provider.beneficiaryNumber }),
    t('checkout.juiceStep.step3', { ref: orderNumber }),
    t('checkout.juiceStep.step4'),
    canSaveReference && t('checkout.juiceStep.step5'),
  ].filter(Boolean)
  return (
    <div className="container mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{t('checkout.juiceStep.title')}</h1>
      <p className="mt-2 text-muted-foreground">{t('checkout.juiceStep.subtitle')}</p>

      <section className="mt-8 overflow-hidden rounded-2xl border border-forest-800/15 bg-card">
        <div className="bg-forest-800 p-5 text-cream-50 sm:px-6">
          <p className="text-cream-100/85">{t('checkout.juiceStep.amount')}</p>
          <p className="text-4xl font-bold tabular-nums">{amount}</p>
          <p className="mt-1 text-sm text-cream-100/85">MCB Juice, {provider.beneficiaryName}</p>
        </div>
        <div className="divide-y divide-forest-800/10">
          <CopyRow label={t('checkout.juiceStep.juiceNumber')} value={provider.beneficiaryNumber} />
          <CopyRow label={t('checkout.juiceStep.refLabel')} value={orderNumber} note={t('checkout.juiceStep.refNote')} />
        </div>
      </section>

      <h2 className="mt-8 text-lg font-semibold text-forest-800">{t('checkout.juiceStep.steps')}</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 marker:font-semibold marker:text-forest-700">
        {steps.map(step => <li key={step} className="pl-1">{step}</li>)}
      </ol>

      <form className="mt-8 space-y-4" noValidate onSubmit={e => { e.preventDefault(); onConfirm() }}>
        {canSaveReference && (
          <FormField label={t('checkout.juiceStep.txnLabel')} required hint={t('checkout.juiceStep.txnHint')}
            error={hasError ? t('checkout.juiceStep.txnError') : undefined}>
            {props => <Input {...props} placeholder={t('checkout.juiceStep.txnPlaceholder')} value={txnRef} onChange={e => setTxnRef(e.target.value)} />}
          </FormField>
        )}
        <Button type="submit" className="h-12 w-full text-base" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
          {t(saving ? 'checkout.juiceStep.confirming' : 'checkout.juiceStep.confirm')}
        </Button>
        {onSkip && (
          <div role="alert" className="rounded-xl bg-mango/25 p-4 text-forest-900">
            <p>{t('checkout.juiceRefNotSaved')}</p>
            <button type="button" onClick={onSkip} className="mt-1 min-h-11 font-semibold underline underline-offset-4">{t('checkout.juiceSkip')}</button>
          </div>
        )}
        <p className="text-sm text-muted-foreground">{t('checkout.juiceStep.notice')}</p>
      </form>
    </div>
  )
}
