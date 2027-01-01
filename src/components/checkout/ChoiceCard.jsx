import { cn } from '@/lib/utils'

/** Choix exclusif (livraison, paiement) : un vrai bouton radio, utilisable au clavier. */
export default function ChoiceCard({ name, icon: Icon, label, description, badge, checked, disabled, onSelect }) {
  return (
    <label className={cn(
      'flex min-h-[3.5rem] items-start gap-3 rounded-xl border p-4 transition-colors',
      checked ? 'border-forest-800 bg-forest-800/5 ring-1 ring-forest-800' : 'border-forest-800/20',
      disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-forest-800/60',
    )}>
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect}
        className="mt-0.5 h-5 w-5 shrink-0 accent-forest-800" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-6 text-forest-800">{label}</span>
        {description && <span className="block text-sm text-muted-foreground">{description}</span>}
        {badge && <span className="block text-sm text-muted-foreground">{badge}</span>}
      </span>
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-forest-700" aria-hidden />
    </label>
  )
}
