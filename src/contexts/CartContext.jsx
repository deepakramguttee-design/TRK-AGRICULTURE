import { createContext, useContext, useState, useEffect } from 'react'

const CartContext = createContext(null)
const CART_KEY = 'trk_cart'
const MAX_QUANTITY = 500 // même plafond que le serveur
const clampQty = q => Math.min(MAX_QUANTITY, q)

function loadCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY) ?? '[]') } catch { return [] }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart)

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)) } catch {}
  }, [items])

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)

  const addToCart = (product) => {
    const qtyToAdd = product.quantity || 1
    setItems(prev => {
      const existing = prev.find(i => i.id === product.id)
      if (existing) {
        return prev.map(i => i.id === product.id ? { ...i, price_mur: product.price_mur, unit: product.unit, quantity: clampQty(i.quantity + qtyToAdd) } : i)
      }
      return [...prev, { ...product, quantity: clampQty(qtyToAdd) }]
    })
  }

  const removeFromCart = (productId) => {
    setItems(prev => prev.filter(i => i.id !== productId))
  }

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) return removeFromCart(productId)
    setItems(prev => prev.map(i => i.id === productId ? { ...i, quantity: clampQty(quantity) } : i))
  }

  // Met à jour prix et unité ; retire les articles vérifiés qui ne sont plus en vente.
  const applyCatalogue = (fresh, checkedIds) => {
    setItems(prev => prev
      .filter(i => fresh.has(i.id) || !checkedIds.includes(i.id))
      .map(i => fresh.has(i.id) ? { ...i, ...fresh.get(i.id) } : i))
  }

  const clearCart = () => setItems([])

  const cartTotal = items.reduce((sum, item) => sum + item.price_mur * item.quantity, 0)

  return (
    <CartContext.Provider value={{ items, cartCount, cartTotal, addToCart, removeFromCart, updateQuantity, applyCatalogue, clearCart }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
