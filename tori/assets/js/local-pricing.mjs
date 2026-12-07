import { countryFromRegion, formatProPrice, proPrice } from './pro-pricing.mjs'

const prices = document.querySelectorAll('[data-tori-price]')

function showPrice(country) {
  const price = formatProPrice(proPrice(country))
  for (const element of prices) element.textContent = price
}

showPrice(countryFromRegion(navigator.language, Intl.DateTimeFormat().resolvedOptions().timeZone))

// On Cloudflare-hosted deployments, the same-origin endpoint supplies the edge country.
if (location.protocol === 'https:') {
  fetch('/cdn-cgi/trace', { credentials: 'omit', signal: AbortSignal.timeout(2000) })
    .then((response) => response.ok ? response.text() : '')
    .then((text) => {
      const country = /^loc=([A-Z]{2})$/m.exec(text)?.[1]
      if (country && country !== 'XX') showPrice(country)
    })
    .catch(() => {})
}
