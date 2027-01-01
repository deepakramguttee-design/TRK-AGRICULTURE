import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from '@/hooks/use-toast'
import { useDeleteClient } from '@/hooks/useDeleteClient'
import NewClientModal from './NewClientModal'
import {
  UserCheck, Search, Building2, User, Users, ShieldCheck,
  BriefcaseBusiness, Plus, X, Loader2, ChevronDown, Trash2,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'

// ── helpers ──────────────────────────────────────────────────────────────────
const ACCOUNT_STYLES = {
  retail: { labelKey: 'adminClients.common.particulier',    cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  b2b:    { labelKey: 'adminClients.common.professionnel',  cls: 'bg-violet-50 text-violet-700 border-violet-200' },
}
const ROLE_STYLES = {
  admin:    { labelKey: 'adminClients.users.roles.admin',    cls: 'bg-red-50 text-red-700 border-red-200',       icon: ShieldCheck },
  operator: { labelKey: 'adminClients.users.roles.operator', cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: BriefcaseBusiness },
  client:   { labelKey: 'adminClients.users.roles.client',   cls: 'bg-blue-50 text-blue-700 border-blue-200',    icon: User },
}
function fmtDate(d, lang) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// ── Invite modal ──────────────────────────────────────────────────────────────
function InviteModal({ onClose, onCreated }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'operator' })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (form.password.length < 8) {
      toast({ title: t('adminClients.users.invite.passwordTooShort'), description: t('adminClients.users.invite.passwordTooShortDesc'), variant: 'destructive' })
      return
    }
    setSaving(true)

    const { data, error } = await supabase.functions.invoke('create-team-member', {
      body: {
        email:     form.email.trim(),
        password:  form.password,
        full_name: form.full_name.trim(),
        role:      form.role,
      },
    })

    // functions.invoke renvoie l'erreur HTTP dans error, le message métier dans data.error
    const errMsg = data?.error ?? error?.message
    if (errMsg) {
      toast({ title: t('adminClients.common.error'), description: errMsg, variant: 'destructive' })
      setSaving(false)
      return
    }

    toast({ title: t('adminClients.users.invite.memberAdded'), description: t('adminClients.users.invite.memberAddedDesc', { email: form.email, role: form.role }) })
    setSaving(false)
    onCreated()
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-base">{t('adminClients.users.invite.title')}</h2>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-muted transition-colors"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{t('adminClients.users.invite.fullName')}</label>
            <Input className="mt-1" placeholder={t('adminClients.users.invite.fullNamePlaceholder')} value={form.full_name} onChange={e => setForm(p=>({...p,full_name:e.target.value}))} required />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{t('adminClients.users.invite.email')}</label>
            <Input className="mt-1" type="email" placeholder={t('adminClients.users.invite.emailPlaceholder')} value={form.email} onChange={e => setForm(p=>({...p,email:e.target.value}))} required />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{t('adminClients.users.invite.tempPassword')}</label>
            <Input className="mt-1" type="password" placeholder={t('adminClients.users.invite.tempPasswordPlaceholder')} value={form.password} onChange={e => setForm(p=>({...p,password:e.target.value}))} required />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{t('adminClients.users.invite.role')}</label>
            <div className="relative mt-1">
              <select
                value={form.role}
                onChange={e => setForm(p=>({...p,role:e.target.value}))}
                className="w-full h-10 rounded-md border border-input bg-white px-3 py-2 text-sm appearance-none pr-8 focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="operator">{t('adminClients.users.roles.operator')}</option>
                <option value="admin">{t('adminClients.users.roles.admin')}</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div className="flex gap-2 mt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>{t('adminClients.common.cancel')}</Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('adminClients.users.invite.createAccount')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function AdminUsersList() {
  const { t, i18n } = useTranslation()
  const { user, isAdmin } = useAuth()
  const { remove, deletingId } = useDeleteClient()
  const [tab, setTab]           = useState('clients')
  const [customers, setCustomers] = useState([])
  const [team, setTeam]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [showInvite, setShowInvite] = useState(false)
  const [showNewClient, setShowNewClient] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)

  async function loadCustomers() {
    const { data, error } = await supabase
      .from('customers')
      .select('id, user_id, full_name, phone, account_type, company_name, preferred_lang, discount_pct, created_at')
      .order('created_at', { ascending: false })
    if (error) { toast({ title: t('adminClients.common.error'), description: t('common.offline'), variant: 'destructive' }); return }
    setCustomers(data ?? [])
  }

  async function loadTeam() {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, email, full_name, created_at')
      .in('role', ['admin', 'operator'])
      .order('created_at', { ascending: false })
    if (error) { toast({ title: t('adminClients.common.error'), description: t('common.offline'), variant: 'destructive' }); return }
    setTeam(data ?? [])
  }

  useEffect(() => {
    Promise.all([loadCustomers(), loadTeam()]).finally(() => setLoading(false))
  }, [])

  async function changeRole(id, newRole, label) {
    if (!window.confirm(t('adminClients.users.roleConfirm', { label, role: t(`adminClients.users.roles.${newRole}`) }))) return
    setUpdatingId(id)
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', id)
    if (error) {
      toast({ title: t('adminClients.common.error'), description: error.message, variant: 'destructive' })
    } else {
      toast({ title: t('adminClients.users.roleUpdated') })
      await loadTeam()
    }
    setUpdatingId(null)
  }

  async function deleteUser(id, label) {
    if (!window.confirm(t('adminClients.users.deleteConfirm', { label }))) return
    setUpdatingId(id)
    const { data, error } = await supabase.functions.invoke('delete-user', { body: { user_id: id } })
    const errMsg = data?.error ?? error?.message
    if (errMsg) {
      toast({ title: t('adminClients.common.error'), description: errMsg, variant: 'destructive' })
    } else {
      toast({ title: t('adminClients.users.accountDeleted'), description: label })
      await Promise.all([loadCustomers(), loadTeam()])
    }
    setUpdatingId(null)
  }

  async function removeClient(c) {
    if (await remove(c.id, c.full_name || c.phone || t('adminClients.common.noName'))) await loadCustomers()
  }

  async function changeDiscount(id, pct) {
    setUpdatingId(id)
    const { error } = await supabase.from('customers').update({ discount_pct: pct }).eq('id', id)
    if (error) {
      toast({ title: t('adminClients.common.error'), description: error.message, variant: 'destructive' })
    } else {
      toast({ title: t('adminClients.users.discountApplied', { pct }) })
      setCustomers(prev => prev.map(c => c.id === id ? { ...c, discount_pct: pct } : c))
    }
    setUpdatingId(null)
  }

  const filteredClients = customers.filter(c => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (c.full_name??'').toLowerCase().includes(q) || (c.phone??'').includes(q) || (c.company_name??'').toLowerCase().includes(q)
  })

  const filteredTeam = team.filter(m => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (m.full_name??'').toLowerCase().includes(q) || (m.email??'').toLowerCase().includes(q)
  })

  const TABS = [
    { id: 'clients', label: t('adminClients.users.tabs.clients'), icon: Users,     count: customers.length },
    { id: 'equipe',  label: t('adminClients.users.tabs.team'),    icon: ShieldCheck, count: team.length },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t('adminClients.users.title')}</h1>
        {isAdmin && tab === 'clients' && (
          <Button size="sm" onClick={() => setShowNewClient(true)} className="gap-1.5">
            <Plus className="h-4 w-4" /> {t('adminClients.list.newClient')}
          </Button>
        )}
        {isAdmin && tab === 'equipe' && (
          <Button size="sm" onClick={() => setShowInvite(true)} className="gap-1.5">
            <Plus className="h-4 w-4" /> {t('adminClients.users.addMember')}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/40 rounded-lg p-1 w-fit mb-5 border">
        {TABS.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            onClick={() => { setTab(id); setSearch('') }}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              tab === id
                ? 'bg-white shadow-sm text-zinc-900'
                : 'text-muted-foreground hover:text-zinc-700'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            <span className={`text-xs rounded-full px-1.5 py-0.5 font-semibold ${
              tab === id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>{count}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={tab === 'clients' ? t('adminClients.users.searchClients') : t('adminClients.users.searchTeam')}
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm gap-2">
          <Loader2 className="h-4 w-4 animate-spin" /> {t('adminClients.common.loading')}
        </div>
      ) : tab === 'clients' ? (
        /* ── CLIENTS ── */
        filteredClients.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            {search ? t('adminClients.users.noResults') : t('adminClients.users.noClients')}
          </div>
        ) : (
          <div className="rounded-lg border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 border-b">
                  {[
                    t('adminClients.users.clientCols.user'), t('adminClients.users.clientCols.phone'),
                    t('adminClients.users.clientCols.type'), t('adminClients.users.clientCols.discount'),
                    t('adminClients.users.clientCols.registeredOn'),
                    ...(isAdmin ? [t('adminClients.users.clientCols.action')] : []),
                  ].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredClients.map(c => {
                  const typeStyle = ACCOUNT_STYLES[c.account_type]
                  const typeLabel = typeStyle ? t(typeStyle.labelKey) : (c.account_type ?? '—')
                  const typeCls = typeStyle ? typeStyle.cls : 'bg-muted text-muted-foreground'
                  return (
                    <tr key={c.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            {c.account_type === 'b2b' ? <Building2 className="h-4 w-4 text-primary" /> : <User className="h-4 w-4 text-primary" />}
                          </div>
                          <div>
                            <Link
                              to={`/admin/utilisateurs/clients/${c.id}`}
                              className="font-medium text-zinc-900 hover:text-primary hover:underline underline-offset-2 transition-colors"
                            >
                              {c.full_name || <span className="italic text-muted-foreground">{t('adminClients.common.noName')}</span>}
                            </Link>
                            {c.company_name && <p className="text-xs text-muted-foreground">{c.company_name}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{c.phone||'—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${typeCls}`}>{typeLabel}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {[0, 5, 10].map(pct => (
                            <button
                              key={pct}
                              type="button"
                              disabled={updatingId === c.id}
                              onClick={() => changeDiscount(c.id, pct)}
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors disabled:opacity-40 ${
                                (c.discount_pct ?? 0) === pct
                                  ? pct === 0
                                    ? 'bg-zinc-100 border-zinc-300 text-zinc-600'
                                    : 'bg-green-100 border-green-400 text-green-700'
                                  : 'bg-white border-zinc-200 text-zinc-400 hover:border-zinc-400 hover:text-zinc-600'
                              }`}
                            >
                              {pct === 0 ? '—' : `${pct}%`}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{fmtDate(c.created_at, i18n.language)}</td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={deletingId === c.id}
                            onClick={() => removeClient(c)}
                            title={t('adminClients.remove.button')}
                            aria-label={t('adminClients.remove.button')}
                            className="rounded-md p-1.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40"
                          >
                            {deletingId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* ── ÉQUIPE ── */
        filteredTeam.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            {search ? t('adminClients.users.noResults') : t('adminClients.users.noTeam')}
          </div>
        ) : (
          <div className="rounded-lg border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 border-b">
                  {[
                    t('adminClients.users.teamCols.member'), t('adminClients.users.teamCols.email'),
                    t('adminClients.users.teamCols.role'), t('adminClients.users.teamCols.memberSince'),
                    isAdmin ? t('adminClients.users.teamCols.action') : '',
                  ].filter(Boolean).map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredTeam.map(m => {
                  const rs = ROLE_STYLES[m.role] ?? { labelKey: null, cls: 'bg-muted text-muted-foreground', icon: User }
                  const RoleIcon = rs.icon
                  const roleLabel = rs.labelKey ? t(rs.labelKey) : m.role
                  return (
                    <tr key={m.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.role==='admin'?'bg-red-50':'bg-amber-50'}`}>
                            <RoleIcon className={`h-4 w-4 ${m.role==='admin'?'text-red-500':'text-amber-500'}`} />
                          </div>
                          <p className="font-medium text-zinc-900">{m.full_name || <span className="italic text-muted-foreground">—</span>}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{m.email||'—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${rs.cls}`}>
                          <RoleIcon className="h-3 w-3" />{roleLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{fmtDate(m.created_at, i18n.language)}</td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <select
                                value={m.role}
                                disabled={updatingId === m.id || m.id === user?.id}
                                onChange={e => changeRole(m.id, e.target.value, m.full_name || m.email)}
                                className="text-xs border rounded-md px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-ring pr-6 appearance-none disabled:opacity-50"
                              >
                                <option value="operator">{t('adminClients.users.roles.operator')}</option>
                                <option value="admin">{t('adminClients.users.roles.admin')}</option>
                              </select>
                              <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
                            </div>
                            {m.id !== user?.id && (
                              <button
                                type="button"
                                disabled={updatingId === m.id}
                                onClick={() => deleteUser(m.id, m.full_name || m.email)}
                                title={m.role === 'admin' ? t('adminClients.users.demoteBeforeDelete') : t('adminClients.users.deleteAccount')}
                                className="rounded-md p-1.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40"
                              >
                                {updatingId === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {showNewClient && <NewClientModal onClose={() => setShowNewClient(false)} onCreated={() => loadCustomers()} />}

      {showInvite && (
        <InviteModal
          onClose={() => setShowInvite(false)}
          onCreated={() => loadTeam()}
        />
      )}
    </div>
  )
}
