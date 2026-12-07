const EURO_COUNTRIES = new Set('AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' '))
const EURO_ZONES = new Set('Amsterdam Athens Berlin Bratislava Brussels Dublin Helsinki Lisbon Ljubljana Luxembourg Madrid Malta Nicosia Paris Riga Rome Sofia Tallinn Vilnius Vienna Zagreb'.split(' '))
const US_ZONES = new Set(['New_York', 'Chicago', 'Denver', 'Los_Angeles', 'Phoenix', 'Anchorage', 'Detroit', 'Indiana/Indianapolis'])

export function countryFromRegion(locale, timeZone) {
  if (timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta') return 'IN'
  if (timeZone === 'Asia/Nicosia' || timeZone?.startsWith('Europe/') && EURO_ZONES.has(timeZone.slice(7))) return 'DE'
  if ((timeZone?.startsWith('America/') && US_ZONES.has(timeZone.slice(8))) || timeZone === 'Pacific/Honolulu') return 'US'
  try { return new Intl.Locale(locale).region || 'IN' } catch { return 'IN' }
}

export function proPrice(country = 'IN') {
  const region = country.toUpperCase()
  if (region === 'IN') return { price: 59900, currency: 'INR' }
  if (EURO_COUNTRIES.has(region)) return { price: 900, currency: 'EUR' }
  return { price: 900, currency: 'USD' }
}

export function formatProPrice({ price, currency }, locale) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(price / 100)
}
