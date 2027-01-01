import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Package, ShoppingCart, Users, LogOut, Leaf, UserCheck, HandCoins, Contact, Megaphone, Calculator } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/contexts/AuthContext'
import ProtectedAdminRoute from '@/components/ProtectedAdminRoute'
import { toast } from '@/hooks/use-toast'

const NAV_ADMIN = [
  { to: '/admin', labelKey: 'adminCore.nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/produits', labelKey: 'adminCore.nav.products', icon: Package },
  { to: '/admin/commandes', labelKey: 'adminCore.nav.orders', icon: ShoppingCart },
  { to: '/admin/encaissements', labelKey: 'adminCore.nav.payments', icon: HandCoins },
  { to: '/admin/comptabilite', labelKey: 'accounting.title', icon: Calculator },
  { to: '/admin/clients', labelKey: 'adminCore.nav.clients', icon: Contact },
  { to: '/admin/campagnes', labelKey: 'adminCore.nav.campaigns', icon: Megaphone },
  { to: '/admin/b2b', labelKey: 'adminCore.nav.b2b', icon: Users },
  { to: '/admin/semis', labelKey: 'adminCore.nav.seedlings', icon: Leaf },
  { to: '/admin/utilisateurs', labelKey: 'adminCore.nav.users', icon: UserCheck },
]

const NAV_OPERATOR = [
  { to: '/admin', labelKey: 'adminCore.nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/commandes', labelKey: 'adminCore.nav.orders', icon: ShoppingCart },
  { to: '/admin/encaissements', labelKey: 'adminCore.nav.payments', icon: HandCoins },
  { to: '/admin/clients', labelKey: 'adminCore.nav.clients', icon: Contact },
  { to: '/admin/b2b', labelKey: 'adminCore.nav.b2b', icon: Users },
  { to: '/admin/semis', labelKey: 'adminCore.nav.seedlings', icon: Leaf },
]

export default function AdminLayout() {
  const { t } = useTranslation()
  const { user, signOut, isAdmin } = useAuth()
  const navigate = useNavigate()
  const NAV = isAdmin ? NAV_ADMIN : NAV_OPERATOR

  async function handleSignOut() {
    await signOut()
    toast({ title: t('adminCore.signedOut') })
    navigate('/', { replace: true })
  }

  return (
    <ProtectedAdminRoute>
      <div className="flex flex-col md:flex-row" style={{ minHeight: 'calc(100vh - 100px)' }}>
        {/* Nav mobile — barre horizontale scrollable */}
        <nav className="md:hidden border-b bg-muted/30 overflow-x-auto">
          <div className="flex items-center gap-1 px-2 py-2 min-w-max">
            {NAV.map(({ to, labelKey, icon: Icon, end, disabled }) =>
              disabled ? (
                <span
                  key={labelKey}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md text-muted-foreground/40 whitespace-nowrap"
                >
                  <Icon className="h-4 w-4" />
                  {t(labelKey)}
                </span>
              ) : (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'hover:bg-muted text-foreground'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {t(labelKey)}
                </NavLink>
              )
            )}
            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md hover:bg-muted text-muted-foreground whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              {t('adminCore.signOut')}
            </button>
          </div>
        </nav>

        {/* Sidebar desktop */}
        <aside className="hidden md:flex w-56 border-r bg-muted/30 flex-col shrink-0">
          <div className="flex flex-col gap-1 p-3 flex-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 py-2">
              {t('adminCore.sectionTitle')}
            </p>
            {NAV.map(({ to, labelKey, icon: Icon, end, disabled }) =>
              disabled ? (
                <span
                  key={labelKey}
                  className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-md text-muted-foreground/40 cursor-not-allowed"
                >
                  <Icon className="h-4 w-4" />
                  {t(labelKey)}
                  <span className="ml-auto text-[10px] bg-muted rounded px-1.5 py-0.5 text-muted-foreground">
                    {t('adminCore.comingSoon')}
                  </span>
                </span>
              ) : (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors ${
                      isActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'hover:bg-muted text-foreground'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {t(labelKey)}
                </NavLink>
              )
            )}
          </div>

          <div className="border-t p-3">
            <p className="text-xs text-muted-foreground truncate px-3 pb-2">{user?.email}</p>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-muted w-full text-muted-foreground hover:text-foreground transition-colors"
            >
              <LogOut className="h-4 w-4" />
              {t('adminCore.signOut')}
            </button>
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </div>
      </div>
    </ProtectedAdminRoute>
  )
}
