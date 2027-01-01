import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ALLOWED_ORIGINS = [
  'https://trk-agriculture.netlify.app',
  'http://localhost:5174',
  'http://localhost:4173',
]

function corsHeaders(req: Request) {
  const origin = req.headers.get('Origin') ?? ''
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

const MAX_ITEM_QUANTITY = 500

const MAX_LINES = 100
const MAX_TEXT = { name: 120, phone: 30, email: 200, district: 60, address: 300, notes: 1000 }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const UNIQUE_VIOLATION = '23505'

let json = (body: unknown, status = 200, _req?: Request) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Access-Control-Allow-Origin': ALLOWED_ORIGINS[0], 'Content-Type': 'application/json' },
})

/** Empreinte de l'adresse IP : suffit pour compter, sans conserver l'adresse. */
async function hashIp(req: Request): Promise<string> {
  const ip = req.headers.get('cf-connecting-ip')
    ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim()
    ?? 'inconnue'
  const data = new TextEncoder().encode(`${ip}|${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

// Mirror of src/lib/delivery.js — kept in sync manually
const DISTRICTS: Record<string, number> = {
  'Port Louis': 150,
  'Pamplemousses': 150,
  'Rivière du Rempart': 200,
  'Flacq': 200,
  'Grand Port': 200,
  'Savanne': 250,
  'Plaines Wilhems': 150,
  'Moka': 150,
  'Black River': 250,
}
const FREE_DELIVERY_THRESHOLD = 0

function getDeliveryFee(district: string, subtotal: number): number {
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0
  return DISTRICTS[district] ?? 0
}

const SLOT_LABELS: Record<string, string> = {
  morning: 'Matin',
  afternoon: 'Après-midi',
  any: 'Indifférent',
}

Deno.serve(async (req) => {
  // CORS reflétant TOUJOURS l'origine de la requête (localhost en dev, Netlify
  // en prod). Sans ça, une réponse renvoyée sans `req` retombait sur l'origine
  // Netlify et le navigateur bloquait l'appel local (« Failed to fetch »).
  const cors = corsHeaders(req)
  json = (body: unknown, status = 200, _req?: Request) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, 'Content-Type': 'application/json' },
  })

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405, req)

  // Admin client (service role) — bypasses RLS for trusted inserts
  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  // Identify caller (may be anon guest)
  let userId: string | null = null
  let customerId: string | null = null      // customers.id réel (≠ auth uid depuis la migration CRM)
  let userDiscountPct = 0

  const authHeader = req.headers.get('Authorization')
  if (authHeader) {
    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    )
    const { data: { user } } = await supabaseUser.auth.getUser()
    if (user) {
      userId = user.id
      // Le lien compte ↔ fiche client passe par customers.user_id
      const { data: customer } = await supabaseAdmin
        .from('customers')
        .select('id, discount_pct')
        .eq('user_id', userId)
        .single()
      customerId = customer?.id ?? null
      userDiscountPct = customer?.discount_pct ?? 0
    }
  }

  let body: {
    items?: { id: string; quantity: number }[]
    form?: {
      name: string; phone: string; email?: string
      district?: string; address?: string; slot?: string; notes?: string
    }
    deliveryMode?: 'delivery' | 'pickup'
    paymentMethod?: 'cod' | 'juice' | 'mips'
    requestId?: string
  }
  try { body = await req.json() }
  catch { return json({ error: 'Body JSON invalide' }, 400) }

  const { items, form, deliveryMode = 'delivery', paymentMethod = 'cod', requestId } = body

  if (requestId !== undefined && !UUID.test(String(requestId))) return json({ error: 'Demande invalide' }, 400)
  if (!Array.isArray(items) || !items.length) return json({ error: 'Panier vide' }, 400)
  if (!form?.name?.trim()) return json({ error: 'Nom requis' }, 400)
  if (!form?.phone?.trim()) return json({ error: 'Téléphone requis' }, 400)
  if (items.length > MAX_LINES) return json({ error: 'Trop de produits dans le panier' }, 400)
  if (!['delivery', 'pickup'].includes(deliveryMode) || !['cod', 'juice', 'mips'].includes(paymentMethod)) {
    return json({ error: 'Demande invalide' }, 400)
  }
  for (const [field, max] of Object.entries(MAX_TEXT)) {
    const value = form[field as keyof typeof form]
    if (value != null && (typeof value !== 'string' || value.length > max)) return json({ error: 'Texte trop long' }, 400)
  }
  const phoneKey = form.phone.replace(/\D/g, '').slice(-8)
  if (phoneKey.length < 7) return json({ error: 'Téléphone invalide' }, 400)

  // Même demande déjà enregistrée (réponse perdue, double clic) : on la renvoie.
  const findExisting = async () => {
    if (!requestId) return null
    const { data } = await supabaseAdmin
      .from('orders').select('id, order_number, total_mur, delivery_fee_mur')
      .eq('client_request_id', requestId).maybeSingle()
    return data && {
      order_id: data.id, order_number: data.order_number,
      total_mur: Number(data.total_mur), delivery_fee_mur: Number(data.delivery_fee_mur),
    }
  }
  const existing = await findExisting()
  if (existing) return json(existing)

  // Livraison suspendue globalement (flag app_settings) → rejet serveur, non contournable côté client
  if (deliveryMode === 'delivery') {
    const { data: cfg } = await supabaseAdmin
      .from('app_settings').select('value').eq('key', 'delivery_enabled').single()
    if (cfg?.value !== true) {
      return json({ error: 'Livraison temporairement suspendue — retrait uniquement' }, 403, req)
    }
  }

  if (deliveryMode === 'delivery' && !form?.district) return json({ error: 'District requis' }, 400)
  if (deliveryMode === 'delivery' && !form?.address?.trim()) return json({ error: 'Adresse requise' }, 400)

  // Fetch current prices from DB — this is the trusted source
  const productIds = items.map((i) => i.id)
  const { data: products, error: productsErr } = await supabaseAdmin
    .from('products')
    .select('id, sku, name_fr, price_mur, is_active')
    .in('id', productIds)

  if (productsErr) return json({ error: 'Erreur chargement produits' }, 500)

  // Validate all products exist and are purchasable
  for (const item of items) {
    const product = products?.find((p) => p.id === item.id)
    if (!product) return json({ error: `Produit introuvable: ${item.id}` }, 400)
    if (!product.is_active) return json({ error: `Produit indisponible: ${product.name_fr}` }, 400)
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_ITEM_QUANTITY) return json({ error: `Quantité invalide pour ${product.name_fr} (max ${MAX_ITEM_QUANTITY})` }, 400, req)
  }

  // Compute totals from trusted DB prices — client-submitted prices are ignored
  let subtotalMur = 0
  const orderItems = []
  for (const item of items) {
    const product = products!.find((p) => p.id === item.id)!
    const lineTotal = Number((product.price_mur * item.quantity).toFixed(2))
    subtotalMur += lineTotal
    orderItems.push({
      product_id: product.id,
      product_sku: product.sku,
      product_name: product.name_fr,
      unit_price_mur: product.price_mur,
      quantity: item.quantity,
      line_total_mur: lineTotal,
    })
  }
  subtotalMur = Number(subtotalMur.toFixed(2))

  const deliveryFee = deliveryMode === 'pickup' ? 0 : getDeliveryFee(form!.district ?? '', subtotalMur)
  const discountMur = userDiscountPct > 0 ? Math.round(subtotalMur * userDiscountPct) / 100 : 0
  const totalMur = Number((subtotalMur + deliveryFee - discountMur).toFixed(2))

  // Build customer_notes (admin-readable summary)
  const slotLabel = SLOT_LABELS[form?.slot ?? 'any'] ?? 'Indifférent'
  const notes = deliveryMode === 'pickup'
    ? [`Nom: ${form!.name}`, `Tél: ${form!.phone}`, `Mode: Retrait sur place`, form?.notes ? `Notes: ${form.notes}` : ''].filter(Boolean).join('\n')
    : [`Nom: ${form!.name}`, `Tél: ${form!.phone}`, `District: ${form!.district}`, `Adresse: ${form!.address}`, `Créneau: ${slotLabel}`, form?.notes ? `Notes: ${form.notes}` : ''].filter(Boolean).join('\n')

  // Payment payload
  const paymentPayload =
    paymentMethod === 'juice'
      ? { payment_method: 'juice', payment_provider: 'manual', payment_status: 'pending' }
      : paymentMethod === 'mips'
      ? { payment_method: 'mips', payment_provider: 'mips', payment_status: 'pending' }
      : { payment_method: 'cod', payment_status: 'pending' }

  const { data: allowed, error: limitErr } = await supabaseAdmin
    .rpc('register_order_attempt', { p_ip_hash: await hashIp(req), p_phone_key: phoneKey })
  if (limitErr) {
    console.error('register_order_attempt', limitErr.message)
    return json({ error: 'Erreur lors de la commande' }, 500)
  }
  if (!allowed) return json({ error: 'Trop de commandes envoyées. Réessayez dans une heure.' }, 429)

  // Insert order
  const { data: order, error: orderErr } = await supabaseAdmin
    .from('orders')
    .insert({
      // Client connecté : id réel de la fiche. Invité : null → le trigger
      // link_or_create_order_customer rattache/crée la fiche par téléphone/email.
      customer_id: customerId,
      customer_name: form!.name,
      customer_phone: form!.phone,
      guest_phone: form!.phone,
      guest_email: form?.email || null,
      status: 'pending',
      fulfillment_type: deliveryMode,
      ...paymentPayload,
      subtotal_mur: subtotalMur,
      delivery_fee_mur: deliveryFee,
      discount_pct: userDiscountPct,
      discount_mur: discountMur,
      total_mur: totalMur,
      customer_notes: notes,
      client_request_id: requestId ?? null,
    })
    .select('id, order_number')
    .single()

  if (orderErr) {
    // Deux envois simultanés de la même demande : le second récupère la première commande.
    const duplicate = orderErr.code === UNIQUE_VIOLATION ? await findExisting() : null
    return duplicate ? json(duplicate) : json({ error: orderErr.message }, 500)
  }

  // Insert order_items
  const { error: itemsErr } = await supabaseAdmin
    .from('order_items')
    .insert(orderItems.map((item) => ({ ...item, order_id: order.id })))

  if (itemsErr) {
    // Best-effort rollback
    await supabaseAdmin.from('orders').delete().eq('id', order.id)
    return json({ error: itemsErr.message }, 500)
  }

  // Mémorise la dernière adresse utilisée pour les clients connectés.
  // La fiche existe déjà (créée au signup par handle_new_customer) ; on met à
  // jour par user_id. Aucun insert manuel : id ≠ auth uid depuis la migration.
  if (userId) {
    // En retrait, aucune adresse n'est saisie : on garde celle déjà enregistrée.
    const coords = {
      full_name: form!.name.trim(),
      phone: form!.phone.trim(),
      ...(deliveryMode === 'delivery' && { address: form!.address!.trim(), district: form!.district }),
    }
    await supabaseAdmin.from('customers').update(coords).eq('user_id', userId)
  }

  return json({
    order_id: order.id,
    order_number: order.order_number,
    total_mur: totalMur,
    delivery_fee_mur: deliveryFee,
  })
})
