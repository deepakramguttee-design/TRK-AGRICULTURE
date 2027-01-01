import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const TTL_MS = 60_000
let known = null      // null = inconnu (pas encore lu, ou lecture en échec)
let pending = null
let readAt = 0

function read() {
  if (pending && Date.now() - readAt < TTL_MS) return pending
  readAt = Date.now()
  pending = supabase.from('app_settings').select('value').eq('key', 'delivery_enabled').single()
    .then(({ data }) => {
      if (data) known = data.value === true
      else pending = null
      return known
    })
  return pending
}

/** true / false selon le réglage de la boutique, null tant qu'il est inconnu. */
export function useDeliveryEnabled() {
  const [isEnabled, setIsEnabled] = useState(known)
  useEffect(() => {
    let isMounted = true
    read().then(value => { if (isMounted) setIsEnabled(value) })
    return () => { isMounted = false }
  }, [])
  return isEnabled
}
