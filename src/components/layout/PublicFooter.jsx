import { useLocation } from 'react-router-dom'
import Footer from './Footer'

/** Le pied de page commercial n'a pas sa place sous les écrans de gestion. */
export default function PublicFooter() {
  const { pathname } = useLocation()
  return pathname.startsWith('/admin') ? null : <Footer />
}
