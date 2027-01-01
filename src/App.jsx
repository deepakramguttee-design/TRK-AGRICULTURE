import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ScrollToTop from './components/ScrollToTop'
import RouteEffects from './components/RouteEffects'
import { AuthProvider } from './contexts/AuthContext'
import { CartProvider } from './contexts/CartContext'
import Header from './components/layout/Header'
import PublicFooter from './components/layout/PublicFooter'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Account from './pages/Account'
import Login from './pages/Login'
import ResetPassword from './pages/ResetPassword'
import Logout from './pages/Logout'
import OrderConfirmation from './pages/OrderConfirmation'
import Unsubscribe from './pages/Unsubscribe'
import RequireAdmin from './components/RequireAdmin'
import ProtectedAdminRoute from './components/ProtectedAdminRoute'
import Confidentialite from './pages/Confidentialite'
import Privacy from './pages/Privacy'
import MentionsLegales from './pages/MentionsLegales'
import APropos from './pages/APropos'
import NotFound from './pages/NotFound'
import Contact from './pages/Contact'
import NosProcess from './pages/NosProcess'
import Calendrier from './pages/Calendrier'
import Nursery from './pages/Nursery'
import { Toaster } from './components/ui/toaster'
import LanguageBar from './components/layout/LanguageBar'
import PromoBanner from './components/PromoBanner'

// L'administration n'est téléchargée que par l'équipe.
const AdminProducts = lazy(() => import('./pages/AdminProducts'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminProductsList = lazy(() => import('./pages/admin/AdminProductsList'))
const AdminProductCreate = lazy(() => import('./pages/admin/AdminProductCreate'))
const AdminProductEdit = lazy(() => import('./pages/admin/AdminProductEdit'))
const AdminProductDetail = lazy(() => import('./pages/admin/AdminProductDetail'))
const AdminClientDetail = lazy(() => import('./pages/admin/AdminClientDetail'))
const AdminClientsList = lazy(() => import('./pages/admin/AdminClientsList'))
const AdminClientProfile = lazy(() => import('./pages/admin/AdminClientProfile'))
const AdminCampaignsList = lazy(() => import('./pages/admin/AdminCampaignsList'))
const AdminCampaignDetail = lazy(() => import('./pages/admin/AdminCampaignDetail'))
const AdminOrdersList = lazy(() => import('./pages/admin/AdminOrdersList'))
const AdminAccounting = lazy(() => import('./pages/admin/AdminAccounting'))
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'))
const AdminOrderDetail = lazy(() => import('./pages/admin/AdminOrderDetail'))
const AdminB2BList = lazy(() => import('./pages/admin/AdminB2BList'))
const AdminB2BDetail = lazy(() => import('./pages/admin/AdminB2BDetail'))
const AdminSowingList = lazy(() => import('./pages/admin/AdminSowingList'))
const AdminUsersList = lazy(() => import('./pages/admin/AdminUsersList'))
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'))

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <div className="min-h-screen flex flex-col">
            <ScrollToTop />
            <RouteEffects />
            <LanguageBar />
            <Header />
            <PromoBanner />
            <main className="flex-1">
              <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/catalogue" element={<Catalog />} />
                <Route path="/produit/:sku" element={<ProductDetail />} />
                <Route path="/panier" element={<Cart />} />
                <Route path="/commande" element={<Checkout />} />
                <Route path="/commande/confirmee/:orderNumber" element={<OrderConfirmation />} />
                <Route path="/commande/retour-mips" element={<Navigate to="/" replace />} />
                <Route path="/b2b" element={<Navigate to="/catalogue" replace />} />
                <Route path="/compte" element={<Account />} />
                <Route path="/login" element={<Login />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/logout" element={<Logout />} />
                <Route path="/confidentialite" element={<Confidentialite />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/mentions-legales" element={<MentionsLegales />} />
                <Route path="/a-propos" element={<APropos />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/notre-process" element={<NosProcess />} />
                <Route path="/calendrier" element={<Calendrier />} />
                <Route path="/pepiniere" element={<Nursery />} />
                <Route path="/unsubscribe" element={<Unsubscribe />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin/products" element={<RequireAdmin><AdminProducts /></RequireAdmin>} />
                <Route path="/admin" element={<ProtectedAdminRoute><AdminLayout /></ProtectedAdminRoute>}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="produits" element={<RequireAdmin><AdminProductsList /></RequireAdmin>} />
                  <Route path="produits/nouveau" element={<RequireAdmin><AdminProductCreate /></RequireAdmin>} />
                  <Route path="produits/:sku" element={<RequireAdmin><AdminProductDetail /></RequireAdmin>} />
                  <Route path="produits/:sku/editer" element={<RequireAdmin><AdminProductEdit /></RequireAdmin>} />
                  <Route path="commandes" element={<AdminOrdersList />} />
                  <Route path="commandes/:order_number" element={<AdminOrderDetail />} />
                  <Route path="clients" element={<AdminClientsList />} />
                  <Route path="clients/:id" element={<AdminClientProfile />} />
                  <Route path="campagnes" element={<RequireAdmin><AdminCampaignsList /></RequireAdmin>} />
                  <Route path="campagnes/:id" element={<RequireAdmin><AdminCampaignDetail /></RequireAdmin>} />
                  <Route path="comptabilite" element={<RequireAdmin><AdminAccounting /></RequireAdmin>} />
                  <Route path="encaissements" element={<AdminPayments />} />
                  <Route path="b2b" element={<AdminB2BList />} />
                  <Route path="b2b/:id" element={<AdminB2BDetail />} />
                  <Route path="semis" element={<AdminSowingList />} />
                  <Route path="utilisateurs" element={<RequireAdmin><AdminUsersList /></RequireAdmin>} />
                  <Route path="utilisateurs/clients/:id" element={<RequireAdmin><AdminClientDetail /></RequireAdmin>} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
            </main>
            <PublicFooter />
          </div>
          <Toaster />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
