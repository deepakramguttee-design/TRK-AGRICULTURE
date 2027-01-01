import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '@/hooks/use-toast'
import { deleteClient, CLIENT_IS_STAFF } from '@/lib/deleteClient'

/** Demande confirmation, supprime, annonce le résultat. `remove` renvoie true si c'est fait. */
export function useDeleteClient() {
  const { t } = useTranslation()
  const [deletingId, setDeletingId] = useState(null)

  async function remove(id, label) {
    if (!window.confirm(t('adminClients.remove.confirm', { label }))) return false
    setDeletingId(id)
    try {
      await deleteClient(id)
      toast({ title: t('adminClients.remove.done'), description: label })
      return true
    } catch (e) {
      const description = e.message === CLIENT_IS_STAFF ? t('adminClients.remove.isStaff') : e.message
      toast({ title: t('adminClients.common.error'), description, variant: 'destructive' })
      return false
    } finally {
      setDeletingId(null)
    }
  }

  return { remove, deletingId }
}
