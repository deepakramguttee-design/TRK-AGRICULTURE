import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useCart } from '@/contexts/CartContext'

/** Relit prix, photo et disponibilité à l'ouverture ; renvoie les écarts à annoncer au client. */
export function useCartSync() {
  const { items, applyCatalogue } = useCart()
  const [changes, setChanges] = useState({ repriced: [], removed: [] })
  useEffect(() => {
    if (items.length === 0) return
    let isMounted = true
    supabase.from('products').select('id, price_mur, unit, image_url').eq('is_active', true).in('id', items.map(i => i.id))
      .then(({ data, error }) => {
        // Réponse absente ou vide : on ne vide jamais le panier sur un doute.
        if (!isMounted || error || !data?.length) return
        const fresh = new Map(data.map(p => [p.id, p]))
        setChanges({
          repriced: items.filter(i => fresh.has(i.id) && Number(fresh.get(i.id).price_mur) !== Number(i.price_mur)).map(i => i.name_fr),
          removed: items.filter(i => !fresh.has(i.id)).map(i => i.name_fr),
        })
        applyCatalogue(fresh, items.map(i => i.id))
      })
    return () => { isMounted = false }
    // Une seule lecture par ouverture de page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return changes
}
