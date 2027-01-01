const MIN_LENGTH = 8

/** Renvoie la clé de traduction de la première règle non respectée, ou null. */
export function passwordErrorKey(password) {
  if (password.length < MIN_LENGTH) return 'login.passwordMin'
  if (!/[A-Z]/.test(password)) return 'login.passwordUppercase'
  if (!/[0-9]/.test(password)) return 'login.passwordDigit'
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) return 'login.passwordSpecial'
  return null
}
