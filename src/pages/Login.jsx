import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { authErrorKey } from '@/lib/authErrors'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField, PasswordInput } from '@/components/ui/form-field'
import { isValidMauritiusPhone } from '@/lib/delivery'
import { passwordErrorKey } from '@/lib/password'

const MODES = [{ id: 'login', labelKey: 'login.signin' }, { id: 'register', labelKey: 'login.register' }]
const LINK = 'inline-flex min-h-11 items-center font-medium text-forest-700 underline-offset-4 hover:underline'

function SubmitButton({ loading, children }) {
  return (
    <Button type="submit" className="h-12 w-full text-base" disabled={loading}>
      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}{children}
    </Button>
  )
}

export default function Login() {
  const { t } = useTranslation()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [sub, setSub] = useState(params.get('mode') === 'register' ? 'register' : 'login')

  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [loginLoading, setLoginLoading] = useState(false)
  const [forgotLoading, setForgotLoading] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [regForm, setRegForm] = useState({ full_name: '', phone: '', email: '', password: '', confirm: '' })
  const [regErrors, setRegErrors] = useState({})
  const [regLoading, setRegLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setLoginLoading(true)
    const { data, error } = await signIn(loginForm.email, loginForm.password)
    if (error) {
      toast({ title: t('login.signInError'), description: t(authErrorKey(error)), variant: 'destructive' })
      setLoginLoading(false)
      return
    }
    const uid = data?.user?.id
    if (uid) {
      const { data: prof } = await supabase.from('profiles').select('role').eq('id', uid).single()
      if (prof?.role === 'admin' || prof?.role === 'operator' || prof?.role === 'employe') {
        navigate('/admin', { replace: true })
        return
      }
    }
    navigate('/compte', { replace: true })
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    if (!forgotEmail.trim()) return
    setForgotLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setForgotLoading(false)
    if (error) {
      toast({ title: t('login.errorTitle'), description: t(authErrorKey(error)), variant: 'destructive' })
    } else {
      toast({ title: t('login.emailSent'), description: t('login.checkEmail') })
      setShowForgot(false)
    }
  }

  function validateReg() {
    const e = {}
    if (!regForm.full_name.trim()) e.full_name = t('login.fullNameRequired')
    if (!regForm.phone.trim() || !isValidMauritiusPhone(regForm.phone)) e.phone = t('login.phoneInvalid')
    if (!regForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email)) e.email = t('login.emailInvalid')
    const pwdErr = passwordErrorKey(regForm.password)
    if (pwdErr) e.password = t(pwdErr)
    if (regForm.password !== regForm.confirm) e.confirm = t('login.passwordMismatch')
    return e
  }

  async function handleRegister(e) {
    e.preventDefault()
    const errs = validateReg()
    if (Object.keys(errs).length) { setRegErrors(errs); return }
    setRegLoading(true)
    const email = regForm.email.trim()
    const fullName = regForm.full_name.trim().replace(/\s+/g, ' ')
    const [firstName, ...rest] = fullName.split(' ')
    const lastName = rest.join(' ')
    const phone = regForm.phone.trim().replace(/[\s\-().]/g, '')
    // La fiche customer est créée/rattachée par le trigger handle_new_customer
    // à partir de ces métadonnées (first_name, last_name, phone). On ne fait
    // aucun insert manuel : customers.id n'est plus l'id auth (lien via user_id).
    const { data, error } = await supabase.auth.signUp({
      email,
      password: regForm.password,
      options: {
        data: {
          full_name: fullName,
          first_name: firstName,
          last_name: lastName || null,
          phone,
        },
      },
    })
    if (error) {
      toast({ title: t('login.errorTitle'), description: t(authErrorKey(error)), variant: 'destructive' })
      setRegLoading(false)
      return
    }
    if (!data.session) {
      const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password: regForm.password })
      if (signInErr) {
        toast({ title: t('login.verifyEmail'), description: t('login.verifyEmailDesc') })
        setSub('login')
        setRegLoading(false)
        return
      }
    }
    toast({ title: t('login.accountCreated'), description: t('login.welcome') })
    navigate('/compte', { replace: true })
  }

  function setReg(field, value) {
    setRegForm(f => ({ ...f, [field]: value }))
    setRegErrors(e => ({ ...e, [field]: undefined }))
  }

  const isForgot = sub === 'login' && showForgot

  return (
    <div className="container mx-auto max-w-lg px-4 py-10 sm:py-16">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{t(isForgot ? 'login.resetPassword' : 'login.title')}</h1>
      <div className="mt-6 rounded-2xl border border-forest-800/15 bg-card p-5 sm:p-8">
        {!isForgot && (
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-forest-800/10 p-1">
            {MODES.map(({ id, labelKey }) => (
              <button key={id} type="button" aria-pressed={sub === id} onClick={() => { setSub(id); setRegErrors({}) }}
                className={`min-h-11 rounded-lg px-3 font-medium transition-colors ${sub === id ? 'bg-card text-forest-800 shadow-sm' : 'text-forest-700 hover:text-forest-900'}`}>
                {t(labelKey)}
              </button>
            ))}
          </div>
        )}

        {isForgot && (
          <form onSubmit={handleForgotPassword} className="space-y-5">
            <p className="text-muted-foreground">{t('login.resetHint')}</p>
            <FormField label={t('login.emailField')} required>
              {props => <Input {...props} type="email" required autoComplete="email" placeholder={t('login.emailPlaceholder')} value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} />}
            </FormField>
            <SubmitButton loading={forgotLoading}>{t('login.sendLink')}</SubmitButton>
            <button type="button" onClick={() => setShowForgot(false)} className={LINK}>{t('login.backToLogin')}</button>
          </form>
        )}

        {sub === 'login' && !showForgot && (
          <form onSubmit={handleLogin} className="space-y-5">
            <FormField label={t('login.emailField')} required>
              {props => <Input {...props} type="email" required autoComplete="email" placeholder={t('login.emailPlaceholder')} value={loginForm.email} onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))} />}
            </FormField>
            <div>
              <FormField label={t('login.password')} required>
                {props => <PasswordInput {...props} required autoComplete="current-password" value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))} />}
              </FormField>
              <button type="button" onClick={() => { setShowForgot(true); setForgotEmail(loginForm.email) }} className={LINK}>{t('login.forgotPassword')}</button>
            </div>
            <SubmitButton loading={loginLoading}>{t('login.signin')}</SubmitButton>
          </form>
        )}

        {sub === 'register' && (
          <form onSubmit={handleRegister} noValidate className="space-y-5">
            <FormField label={t('login.fullName')} required error={regErrors.full_name}>
              {props => <Input {...props} autoComplete="name" placeholder={t('login.fullNamePlaceholder')} value={regForm.full_name} onChange={e => setReg('full_name', e.target.value)} />}
            </FormField>
            <FormField label={t('login.phone')} required error={regErrors.phone}>
              {props => <Input {...props} type="tel" autoComplete="tel" placeholder={t('login.phonePlaceholder')} value={regForm.phone} onChange={e => setReg('phone', e.target.value)} />}
            </FormField>
            <FormField label={t('login.emailField')} required error={regErrors.email}>
              {props => <Input {...props} type="email" autoComplete="email" placeholder={t('login.emailPlaceholder')} value={regForm.email} onChange={e => setReg('email', e.target.value)} />}
            </FormField>
            <FormField label={t('login.passwordField')} required error={regErrors.password} hint={t('login.passwordRules')}>
              {props => <PasswordInput {...props} autoComplete="new-password" value={regForm.password} onChange={e => setReg('password', e.target.value)} />}
            </FormField>
            <FormField label={t('login.confirm')} required error={regErrors.confirm}>
              {props => <PasswordInput {...props} autoComplete="new-password" value={regForm.confirm} onChange={e => setReg('confirm', e.target.value)} />}
            </FormField>
            <SubmitButton loading={regLoading}>{t('login.createAccount')}</SubmitButton>
          </form>
        )}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        {t('login.teamSpace')} <Link to="/admin/login" className={LINK}>{t('login.teamLink')}</Link>
      </p>
    </div>
  )
}
