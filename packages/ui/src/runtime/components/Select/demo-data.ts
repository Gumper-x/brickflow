export interface DemoCountry {
  [key: string]: unknown
  code: string
  flag: string
  title: string
  value: string
}

export interface DemoCurrency {
  [key: string]: unknown
  disabled?: boolean
  symbol: string
  title: string
  value: string
}

export const demoCurrencies: DemoCurrency[] = [
  { symbol: '$', title: 'US Dollar', value: 'USD' },
  { symbol: '€', title: 'Euro', value: 'EUR' },
  { symbol: '₴', title: 'Ukrainian Hryvnia', value: 'UAH' },
  { symbol: '£', title: 'British Pound', value: 'GBP' },
  { symbol: '¥', title: 'Japanese Yen', value: 'JPY' },
  { disabled: true, symbol: '₿', title: 'Bitcoin (unavailable)', value: 'BTC' },
  { symbol: 'zł', title: 'Polish Zloty', value: 'PLN' },
  { symbol: 'Fr', title: 'Swiss Franc', value: 'CHF' },
]

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** About 250 regions from `Intl.DisplayNames`, for long-list demos. */
export function createDemoCountries(): DemoCountry[] {
  const names = new Intl.DisplayNames(['en'], { fallback: 'none', type: 'region' })
  const countries: DemoCountry[] = []

  for (const first of LETTERS) {
    for (const second of LETTERS) {
      const code = `${first}${second}`
      const title = names.of(code)
      if (title && title !== code && !/unknown/i.test(title)) {
        countries.push({ code, flag: toFlag(code), title, value: code })
      }
    }
  }

  return countries.sort((a, b) => a.title.localeCompare(b.title))
}

function toFlag(code: string): string {
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + LETTERS.indexOf(letter)))
}
