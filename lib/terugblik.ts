import type { TerugblikSamenvatting } from '@/lib/contentful/types'

const MAANDEN = [
  'januari', 'februari', 'maart', 'april', 'mei', 'juni',
  'juli', 'augustus', 'september', 'oktober', 'november', 'december',
]

function parse(iso: string) {
  const [jaar, maand, dag] = iso.split('-').map(Number)
  return { jaar, maand, dag }
}

/**
 * "17 oktober 2026", "17 & 18 oktober 2026", "17 – 19 oktober 2026",
 * "30 september – 1 oktober 2026" of "31 december 2025 – 1 januari 2026".
 * Rekent zonder Date-objecten, zodat een tijdzone nooit een dag verschuift.
 */
export function formatPeriode(datum: string, einddatum?: string): string {
  if (!datum) return ''
  const start = parse(datum)
  const startTekst = `${start.dag} ${MAANDEN[start.maand - 1]} ${start.jaar}`
  if (!einddatum || einddatum <= datum) return startTekst

  const eind = parse(einddatum)
  const eindTekst = `${eind.dag} ${MAANDEN[eind.maand - 1]} ${eind.jaar}`

  if (start.jaar !== eind.jaar) return `${startTekst} – ${eindTekst}`
  if (start.maand !== eind.maand) return `${start.dag} ${MAANDEN[start.maand - 1]} – ${eindTekst}`
  const scheiding = eind.dag - start.dag === 1 ? ' & ' : ' – '
  return `${start.dag}${scheiding}${eindTekst}`
}

export function terugblikHref(slug: string) {
  return `/evenementen/${slug}`
}

export type TerugblikBlok<T> =
  | { type: 'groep'; naam: string; items: T[] }
  | { type: 'los'; item: T }

/**
 * Evenementen met dezelfde menugroep (bijv. "WMC beurzen") komen in één blok,
 * de rest staat los. De volgorde volgt de invoer (nieuwste eerst); een groep
 * staat op de plek van zijn nieuwste evenement. Hoofdletters en dubbele spaties
 * in de groepsnaam tellen niet mee, zodat "WMC beurzen" en "WMC Beurzen" één
 * groep vormen.
 */
export function groepeerTerugblikken<T extends Pick<TerugblikSamenvatting, 'menuGroep'>>(
  items: T[]
): TerugblikBlok<T>[] {
  const blokken: TerugblikBlok<T>[] = []
  const groepen = new Map<string, Extract<TerugblikBlok<T>, { type: 'groep' }>>()

  for (const item of items) {
    if (!item.menuGroep) {
      blokken.push({ type: 'los', item })
      continue
    }
    const sleutel = item.menuGroep.toLocaleLowerCase('nl-NL').replace(/\s+/g, ' ')
    let groep = groepen.get(sleutel)
    if (!groep) {
      groep = { type: 'groep', naam: item.menuGroep, items: [] }
      groepen.set(sleutel, groep)
      blokken.push(groep)
    }
    groep.items.push(item)
  }

  return blokken
}

/** Wat de (client-side) Header per evenement nodig heeft. */
export type TerugblikMenuItem = { slug: string; label: string; menuGroep?: string }

export function toMenuItems(items: TerugblikSamenvatting[]): TerugblikMenuItem[] {
  return items.map((t) => ({ slug: t.slug, label: t.menuLabel || t.titel, menuGroep: t.menuGroep }))
}
