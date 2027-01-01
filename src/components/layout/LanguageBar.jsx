import { useTranslation } from 'react-i18next'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

const LANGS = [
  { code: 'fr',  label: 'FR', ariaLabel: 'Passer en français' },
  { code: 'en',  label: 'EN', ariaLabel: 'Switch to English' },
  { code: 'mfe', label: 'KR', ariaLabel: 'Vire ar Kreol' },
]

// Codes i18n ('mfe') ↔ colonne customers.preferred_lang ('kr')
const I18N_TO_DB = { fr: 'fr', en: 'en', mfe: 'kr' }

export default function LanguageBar() {
  const { i18n } = useTranslation()
  const { user } = useAuth()
  const active = i18n.language

  function switchLang(lang) {
    i18n.changeLanguage(lang)
    localStorage.setItem('trk-lang', lang)
    document.documentElement.lang = lang
    // Persiste le choix sur la fiche client (best-effort, non bloquant)
    if (user) {
      supabase.from('customers')
        .update({ preferred_lang: I18N_TO_DB[lang] ?? 'fr' })
        .eq('user_id', user.id)
        .then(() => {})
    }
  }

  return (
    <div
      role="navigation"
      aria-label="Language switcher"
      className="sticky top-0 z-50 h-9 bg-forest-900 border-b border-forest-800"
    >
      <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-end gap-0">
        {LANGS.map((lng, idx) => (
          <div key={lng.code} className="flex items-center">
            {idx > 0 && (
              <span className="h-3.5 w-px bg-cream-50/20" aria-hidden />
            )}
            <button
              type="button"
              lang={lng.code}
              aria-label={lng.ariaLabel}
              aria-current={active === lng.code ? 'true' : undefined}
              onClick={() => switchLang(lng.code)}
              className={`
                relative h-9 min-w-11 px-2 text-sm font-medium transition-colors duration-150
                ${active === lng.code
                  ? 'font-semibold text-mango after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-mango'
                  : 'text-cream-100/85 hover:text-cream-50 cursor-pointer'
                }
              `}
            >
              {lng.label}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
