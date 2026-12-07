export interface ProPrice { price: number; currency: string }
export function countryFromRegion(locale?: string, timeZone?: string): string
export function proPrice(country?: string): ProPrice
export function formatProPrice(price: ProPrice, locale?: string): string
