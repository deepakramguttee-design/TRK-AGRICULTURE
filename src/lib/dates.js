const MS_PER_DAY = 86_400_000
const SHOP_TIME_ZONE = 'Indian/Mauritius'

/** Jour « AAAA-MM-JJ » à Maurice, quel que soit le fuseau de l'appareil. */
export const shopDay = date => new Date(date).toLocaleDateString('en-CA', { timeZone: SHOP_TIME_ZONE })

/** Jours écoulés depuis une date sans heure (semis) : 0 le jour même. */
export function daysSince(day) {
  return Math.round((Date.parse(shopDay(Date.now())) - Date.parse(String(day).slice(0, 10))) / MS_PER_DAY)
}
