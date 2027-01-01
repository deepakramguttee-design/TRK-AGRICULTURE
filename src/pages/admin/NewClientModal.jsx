import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { toast } from '@/hooks/use-toast'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { isValidMauritiusPhone, DISTRICTS } from '@/lib/delivery'

export default function NewClientModal({ onClose, onCreated }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    first_name: '', last_name: '', phone: '', email: '',
    account_type: 'b2c', company_name: '', district: '',
  })
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!form.first_name.trim()) { toast({ title: t('adminClients.newModal.firstNameRequired'), variant: 'destructive' }); return }
    if (!form.phone.trim() || !isValidMauritiusPhone(form.phone)) {
      toast({ title: t('adminClients.newModal.phoneInvalid'), variant: 'destructive' }); return
    }
    setSaving(true)
    const phone = form.phone.trim().replace(/[\s\-().]/g, '')
    const { data, error } = await supabase.from('customers').insert({
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim() || null,
      phone,
      email: form.email.trim().toLowerCase() || null,
      account_type: form.account_type,
      company_name: form.account_type === 'b2b' ? (form.company_name.trim() || null) : null,
      district: form.district || null,
      source: 'comptoir',
    }).select('id').single()
    setSaving(false)
    if (error) {
      const msg = /duplicate|unique/i.test(error.message)
        ? t('adminClients.newModal.duplicatePhone')
        : error.message
      toast({ title: t('adminClients.common.error'), description: msg, variant: 'destructive' })
      return
    }
    toast({ title: t('adminClients.newModal.created'), description: `${form.first_name} ${form.last_name}`.trim() })
    onCreated(data.id)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-base">{t('adminClients.newModal.title')}</h2>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-500 uppercase">{t('adminClients.newModal.firstName')}</label>
              <Input className="mt-1" value={form.first_name} onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-500 uppercase">{t('adminClients.newModal.lastName')}</label>
              <Input className="mt-1" value={form.last_name} onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase">{t('adminClients.newModal.phone')}</label>
            <Input className="mt-1" type="tel" placeholder="52 345 678" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} required />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase">{t('adminClients.newModal.email')}</label>
            <Input className="mt-1" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-500 uppercase">{t('adminClients.newModal.type')}</label>
              <select value={form.account_type} onChange={e => setForm(p => ({ ...p, account_type: e.target.value }))}
                className="mt-1 w-full h-10 rounded-md border border-input bg-white px-3 text-sm">
                <option value="b2c">{t('adminClients.common.particulier')}</option>
                <option value="b2b">{t('adminClients.common.professionnel')}</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-500 uppercase">{t('adminClients.newModal.district')}</label>
              <select value={form.district} onChange={e => setForm(p => ({ ...p, district: e.target.value }))}
                className="mt-1 w-full h-10 rounded-md border border-input bg-white px-3 text-sm">
                <option value="">—</option>
                {DISTRICTS.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
            </div>
          </div>
          {form.account_type === 'b2b' && (
            <div>
              <label className="text-xs font-semibold text-zinc-500 uppercase">{t('adminClients.newModal.company')}</label>
              <Input className="mt-1" value={form.company_name} onChange={e => setForm(p => ({ ...p, company_name: e.target.value }))} />
            </div>
          )}
          <div className="flex gap-2 mt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>{t('adminClients.common.cancel')}</Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t('adminClients.newModal.create')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
