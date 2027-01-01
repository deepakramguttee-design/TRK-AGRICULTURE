import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { hasPendingUpdate } from '@/lib/appUpdate'

const SITE = 'Kailash Farming'
const TITLE_KEYS = {
  '/catalogue': 'catalog.title', '/panier': 'cart.title', '/commande': 'checkout.title', '/compte': 'account.title',
  '/login': 'nav.signin', '/a-propos': 'nav.about', '/contact': 'nav.contact', '/notre-process': 'nav.process',
  '/calendrier': 'calendrier.title', '/pepiniere': 'nav.nursery',
}
// Pages sans saisie en cours : on peut y recharger sans rien faire perdre.
const SAFE_TO_RELOAD = ['/', '/catalogue']

export default function RouteEffects() {
  const { pathname } = useLocation()
  const { t } = useTranslation()

  useEffect(() => {
    if (hasPendingUpdate() && SAFE_TO_RELOAD.includes(pathname)) window.location.reload()
  }, [pathname])

  useEffect(() => {
    if (pathname.startsWith('/produit/')) return // la fiche pose le nom du plant
    const key = pathname.startsWith('/admin') ? null : TITLE_KEYS[pathname]
    if (pathname.startsWith('/admin')) document.title = `Admin | ${SITE}`
    else document.title = key ? `${t(key)} | ${SITE}` : `${SITE} | ${t('home.hero.title')}`
  }, [pathname, t])

  return null
}
