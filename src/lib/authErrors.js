const KEY_BY_CODE = {
  invalid_credentials: 'login.badCredentials',
  email_not_confirmed: 'authErrors.notConfirmed',
  user_already_exists: 'authErrors.exists',
  email_exists: 'authErrors.exists',
  weak_password: 'authErrors.weakPassword',
  same_password: 'authErrors.samePassword',
  email_address_invalid: 'authErrors.badEmail',
  validation_failed: 'authErrors.badEmail',
  over_email_send_rate_limit: 'authErrors.tooMany',
  over_request_rate_limit: 'authErrors.tooMany',
}

/** Clé de traduction d'une erreur Supabase Auth (ses messages sont en anglais). */
export function authErrorKey(error) {
  if (error?.name === 'AuthRetryableFetchError') return 'common.offline'
  return KEY_BY_CODE[error?.code] ?? 'authErrors.generic'
}
