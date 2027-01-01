import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const CONTROL = 'h-11 rounded-lg border-forest-800/25 bg-white/70 text-base md:text-base'
const CONTROL_ERROR = 'border-destructive ring-1 ring-destructive'

/**
 * Champ de formulaire : relie le libellé, l'aide et l'erreur au contrôle.
 * `children` est une fonction qui reçoit les props à poser sur le contrôle.
 */
export function FormField({ label, error, hint, required, children }) {
  const id = useId()
  const note = error || hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-forest-800">
        {label}{required && <span aria-hidden> *</span>}
      </label>
      {children({
        id,
        className: cn(CONTROL, error && CONTROL_ERROR),
        'aria-invalid': error ? true : undefined,
        'aria-required': required || undefined,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={cn('mt-1.5 text-sm', error ? 'text-destructive' : 'text-muted-foreground')}>{note}</p>
      )}
    </div>
  )
}

export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn('w-full resize-none border px-3 shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring', className, 'h-auto py-2.5')}
      {...props}
    />
  )
}

export function PasswordInput({ className, ...props }) {
  const { t } = useTranslation()
  const [isVisible, setIsVisible] = useState(false)
  const Icon = isVisible ? EyeOff : Eye
  return (
    <div className="relative">
      <Input type={isVisible ? 'text' : 'password'} className={cn(className, 'pr-12')} {...props} />
      <button
        type="button"
        onClick={() => setIsVisible(v => !v)}
        aria-label={t(isVisible ? 'login.hidePassword' : 'login.showPassword')}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-muted-foreground hover:text-forest-800"
      >
        <Icon className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}
