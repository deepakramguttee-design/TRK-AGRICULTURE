import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Loader2, Leaf, ShieldCheck, Eye, EyeOff } from 'lucide-react'

export default function AdminLoginPage() {
  const { t } = useTranslation()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    const { error } = await signIn(email, password)
    if (error) {
      toast({ title: t('adminLogin.connectionError'), description: error.message, variant: 'destructive' })
      setLoading(false)
      return
    }

    // Check if this user is admin/operator before opening the staff area
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data: prof } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    const isStaff = prof?.role === 'admin' || prof?.role === 'operator'

    if (!isStaff) {
      // Not staff — redirect customer to their account
      navigate('/compte', { replace: true })
      return
    }

    navigate('/admin', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Link to="/" className="flex flex-col items-center rounded-2xl">
            <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-4 shadow-lg shadow-green-200">
              <Leaf className="h-7 w-7 text-white" />
            </div>
            <h1 className="font-display text-2xl font-bold text-zinc-900">Kailash Farming</h1>
          </Link>
          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            {t('adminLogin.title')}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-8">
          <h2 className="text-base font-semibold text-zinc-800 mb-5">{t('adminLogin.signin')}</h2>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wide">Email</label>
              <Input type="email" placeholder="prenom@trk-agriculture.mu" value={email}
                onChange={e => setEmail(e.target.value)} required autoComplete="email" className="h-10" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wide">{t('adminLogin.password')}</label>
              <div className="relative">
                <Input type={showPassword ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} required autoComplete="current-password" className="h-10 pr-10" />
                <button type="button" onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600" tabIndex={-1}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full h-10 mt-1 font-semibold" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('adminLogin.continue')}
            </Button>
          </form>
        </div>
        <p className="text-center text-xs text-zinc-400 mt-6">
          {t('adminLogin.customerLink')} <Link to="/compte" className="text-primary hover:underline">{t('adminLogin.customerAccount')}</Link>
        </p>
      </div>
    </div>
  )
}
