import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import i18n from '@/lib/i18n'

const AuthContext = createContext(null)
const SLOW_SESSION_MS = 8000

// Supabase réémet la session à chaque retour sur l'onglet : on garde le même
// objet, sinon les formulaires se rechargent et écrasent la saisie.
const sameUser = next => prev =>
  prev?.id === next?.id && prev?.updated_at === next?.updated_at ? prev : next

function forgetLocalSession() {
  try {
    Object.keys(localStorage).filter(k => /^sb-.*-auth-token/.test(k)).forEach(k => localStorage.removeItem(k))
  } catch { /* stockage indisponible */ }
}

// customers.preferred_lang ('kr') ↔ codes i18n ('mfe')
const DB_TO_I18N = { fr: 'fr', en: 'en', kr: 'mfe' }

// À la connexion, on applique la langue préférée enregistrée sur la fiche
// client (persistance du choix de langue après reconnexion).
async function applyPreferredLang(userId) {
  const { data } = await supabase
    .from('customers')
    .select('preferred_lang')
    .eq('user_id', userId)
    .single()
  const lang = DB_TO_I18N[data?.preferred_lang]
  if (lang && lang !== i18n.language) {
    i18n.changeLanguage(lang)
    try { localStorage.setItem('trk-lang', lang) } catch { /* stockage indisponible */ }
    document.documentElement.lang = lang
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isSessionUnreachable, setIsSessionUnreachable] = useState(false)

  async function fetchProfile(userId) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(data ?? null)
  }

  useEffect(() => {
    const slowTimer = setTimeout(() => setIsSessionUnreachable(true), SLOW_SESSION_MS)
    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      clearTimeout(slowTimer)
      setIsSessionUnreachable(error?.name === 'AuthRetryableFetchError')
      const u = session?.user ?? null
      setUser(sameUser(u))
      if (u) await fetchProfile(u.id)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user ?? null
      setUser(sameUser(u))
      if (u) {
        setIsSessionUnreachable(false)
        fetchProfile(u.id)
        if (event === 'SIGNED_IN') applyPreferredLang(u.id)
      } else {
        setProfile(null)
      }
    })

    return () => { clearTimeout(slowTimer); subscription.unsubscribe() }
  }, [])

  function signIn(email, password) {
    return supabase.auth.signInWithPassword({ email, password })
  }

  async function signOut() {
    setProfile(null)
    try { sessionStorage.removeItem('trk_juice') } catch { /* stockage indisponible */ }
    const { error } = await supabase.auth.signOut()
    // Réseau coupé : la session ne doit pas rester ouverte sur un téléphone partagé.
    if (error) { forgetLocalSession(); setUser(null) }
  }

  const isAdmin    = profile?.role === 'admin'
  const isEmployee = profile?.role === 'operator' || profile?.role === 'employe'
  const role       = profile?.role ?? null

  return (
    <AuthContext.Provider value={{ user, profile, role, isAdmin, isEmployee, signIn, signOut, loading, isSessionUnreachable }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
