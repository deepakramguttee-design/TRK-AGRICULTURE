import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import PasswordForm from '@/components/PasswordForm'

/** Arrivée du lien reçu par e-mail : Supabase ouvre la session depuis l'URL. */
export default function ResetPassword() {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="container mx-auto max-w-lg px-4 py-10 sm:py-16">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-forest-800 sm:text-4xl">{t('login.resetPassword')}</h1>
      <div className="mt-6 rounded-2xl border border-forest-800/15 bg-card p-5 sm:p-8">
        {loading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" aria-hidden />}
        {!loading && user && <PasswordForm onSuccess={() => navigate('/compte', { replace: true })} />}
        {!loading && !user && (
          <>
            <p className="mb-5">{t('login.resetInvalid')}</p>
            <Button asChild className="h-11"><Link to="/login">{t('login.backToLogin')}</Link></Button>
          </>
        )}
      </div>
    </div>
  )
}
