import { authErrorKey } from '@/lib/authErrors'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { FormField, PasswordInput } from '@/components/ui/form-field'
import { passwordErrorKey } from '@/lib/password'

const EMPTY = { password: '', confirm: '' }

/** Choix d'un nouveau mot de passe (compte client et lien « mot de passe oublié »). */
export default function PasswordForm({ onSuccess }) {
  const { t } = useTranslation()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }))
    setErrors(e => ({ ...e, [field]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const ruleKey = passwordErrorKey(form.password)
    if (ruleKey) { setErrors({ password: t(ruleKey) }); return }
    if (form.password !== form.confirm) { setErrors({ confirm: t('account.password.mismatch') }); return }
    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password: form.password })
    setSaving(false)
    if (error) {
      toast({ title: t('account.error'), description: t(authErrorKey(error)), variant: 'destructive' })
      return
    }
    setForm(EMPTY)
    toast({ title: t('account.password.success') })
    onSuccess?.()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormField label={t('account.password.new')} required error={errors.password} hint={t('login.passwordRules')}>
        {props => <PasswordInput {...props} autoComplete="new-password" value={form.password} onChange={e => set('password', e.target.value)} />}
      </FormField>
      <FormField label={t('account.password.confirm')} required error={errors.confirm}>
        {props => <PasswordInput {...props} autoComplete="new-password" value={form.confirm} onChange={e => set('confirm', e.target.value)} />}
      </FormField>
      <Button type="submit" className="h-11" disabled={saving}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}{t('account.password.save')}
      </Button>
    </form>
  )
}
