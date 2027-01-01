import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Copy, Loader2, MessageCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const NAME_TAG = '{prenom}'
const CATALOGUE_URL = 'https://trk-agriculture.netlify.app/catalogue'

const storageKey = batchId => `trk_announced_${batchId}`
function readOpened(batchId) {
  try { return JSON.parse(localStorage.getItem(storageKey(batchId)) ?? '[]') } catch { return [] }
}

const personalize = (message, firstName) =>
  message.replaceAll(NAME_TAG, firstName?.trim() ?? '').replace(/ +([,!.])/g, '$1')

const whatsappUrl = (client, message) =>
  `https://wa.me/230${client.phone_norm}?text=${encodeURIComponent(personalize(message, client.first_name))}`

// Messenger n'accepte ni numéro ni texte prérempli : partage du téléphone, sinon copie.
const MESSENGER_URL = 'https://www.facebook.com/messages/'
const canShare = () => Boolean(navigator.share) && window.matchMedia('(pointer: coarse)').matches

/** Clients joignables et d'accord, ceux qui suivent ce produit en premier. */
async function fetchRecipients(productId) {
  const [clients, interests] = await Promise.all([
    supabase.from('customers').select('id, full_name, first_name, phone_norm')
      .eq('is_active', true).eq('sms_opt_in', true).is('unsubscribed_at', null)
      .not('phone_norm', 'is', null).order('full_name'),
    productId
      ? supabase.from('customer_product_interest').select('customer_id').eq('product_id', productId).eq('notify', true)
      : { data: [], error: null },
  ])
  if (clients.error || interests.error) throw clients.error ?? interests.error
  const interested = new Set(interests.data.map(i => i.customer_id))
  return clients.data
    .filter(c => /^\d{8}$/.test(c.phone_norm))
    .map(c => ({ ...c, isInterested: interested.has(c.id) }))
    .sort((a, b) => b.isInterested - a.isInterested)
}

/** Prépare l'annonce « plants prêts » : un message WhatsApp par client, envoyé à la main. */
export default function AnnounceBatchDialog({ batch, onClose }) {
  const { t } = useTranslation()
  const [message, setMessage] = useState(() => t('adminSowing.announce.message', { variety: batch.variety_name, url: CATALOGUE_URL, interpolation: { escapeValue: false } }))
  const [recipients, setRecipients] = useState(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [opened, setOpened] = useState(() => readOpened(batch.id))

  useEffect(() => {
    let isMounted = true
    fetchRecipients(batch.product_id)
      .then(list => { if (isMounted) setRecipients(list) })
      .catch(() => { if (isMounted) setHasFailed(true) })
    return () => { isMounted = false }
  }, [batch.product_id])

  function markOpened(id) {
    const next = [...new Set([...opened, id])]
    setOpened(next)
    try { localStorage.setItem(storageKey(batch.id), JSON.stringify(next)) } catch { /* repère facultatif */ }
  }

  function openMessenger(e) {
    const text = personalize(message)
    if (canShare()) {
      e.preventDefault()
      navigator.share({ text }).catch(() => { /* partage annulé */ })
      return
    }
    navigator.clipboard.writeText(text)
      .then(() => toast({ title: t('adminSowing.announce.copied') }))
      .catch(() => toast({ title: t('adminSowing.announce.copyFailed'), variant: 'destructive' }))
  }

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('adminSowing.announce.title', { name: batch.variety_name, interpolation: { escapeValue: false } })}</DialogTitle>
          <DialogDescription>{t('adminSowing.announce.help')}</DialogDescription>
        </DialogHeader>
        <label className="block text-sm font-medium">
          {t('adminSowing.announce.messageLabel')}
          <textarea rows={6} value={message} onChange={e => setMessage(e.target.value)}
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal" />
        </label>
        <div>
          <Button size="sm" variant="outline" asChild className="gap-1.5">
            <a href={MESSENGER_URL} target="_blank" rel="noopener noreferrer" onClick={openMessenger}>
              <Copy className="h-4 w-4" aria-hidden />Messenger
            </a>
          </Button>
          <p className="mt-1 text-xs text-muted-foreground">{t('adminSowing.announce.messengerHelp')}</p>
        </div>
        {hasFailed && <p role="alert" className="text-sm text-destructive">{t('adminSowing.announce.failed')}</p>}
        {!hasFailed && !recipients && <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />}
        {recipients?.length === 0 && <p className="text-sm text-muted-foreground">{t('adminSowing.announce.nobody')}</p>}
        <ul className="divide-y">
          {recipients?.map(c => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0 text-sm">
                <p className="truncate font-medium">{c.full_name || c.phone_norm}</p>
                <p className="text-xs text-muted-foreground">
                  {c.phone_norm}{c.isInterested && ` · ${t('adminSowing.announce.interested')}`}
                </p>
              </div>
              <Button size="sm" variant={opened.includes(c.id) ? 'outline' : 'default'} asChild className="shrink-0 gap-1.5">
                <a href={whatsappUrl(c, message)} target="_blank" rel="noopener noreferrer" onClick={() => markOpened(c.id)}>
                  {opened.includes(c.id) ? <Check className="h-4 w-4" aria-hidden /> : <MessageCircle className="h-4 w-4" aria-hidden />}
                  {opened.includes(c.id) ? t('adminSowing.announce.opened') : 'WhatsApp'}
                </a>
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
