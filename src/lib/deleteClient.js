import { supabase } from '@/lib/supabase'

export const CLIENT_IS_STAFF = 'CLIENT_IS_STAFF'

async function isStaffAccount(userId) {
  const { data, error } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle()
  if (error) throw error
  return ['admin', 'operator'].includes(data?.role)
}

async function deleteAccount(userId) {
  const { data, error } = await supabase.functions.invoke('delete-user', { body: { user_id: userId } })
  if (!error && !data?.error) return
  const details = await error?.context?.json?.().catch(() => null)
  throw new Error(data?.error ?? details?.error ?? error.message)
}

/**
 * Supprime la fiche d'un client et son compte de connexion s'il en a un.
 * Ses commandes restent (nom et téléphone y sont recopiés), sans lien avec la fiche.
 * Le compte part en premier : si la suite échoue, relancer termine le travail.
 */
export async function deleteClient(id) {
  const { data: client, error } = await supabase.from('customers').select('id, user_id').eq('id', id).single()
  if (error) throw error
  if (client.user_id) {
    if (await isStaffAccount(client.user_id)) throw new Error(CLIENT_IS_STAFF)
    await deleteAccount(client.user_id)
  }
  const { error: ordersErr } = await supabase.from('orders')
    .update({ customer_id: null, delivery_address_id: null }).eq('customer_id', id)
  if (ordersErr) throw ordersErr
  const { data: removed, error: deleteErr } = await supabase.from('customers').delete().eq('id', id).select('id')
  if (deleteErr) throw deleteErr
  if (!removed?.length) throw new Error('Suppression refusée')
}
