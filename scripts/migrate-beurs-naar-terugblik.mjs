/**
 * Eenmalig: zet het bestaande "Highlights Beurs"-item (beursHighlights) om naar
 * een "Terugblik evenement"-item (terugblik) op /evenementen/beurs-2026.
 *
 *  - De booknook-velden worden een "Terugblik: extra onderdeel".
 *  - Stond "Uitgenodigde banen tonen" aan, dan worden alle gepubliceerde
 *    gastbanen (beursLayout) gekoppeld.
 *  - Het oude item blijft staan; verwijder het (en het type) zelf zodra de
 *    nieuwe pagina goed is.
 *
 * Draai eerst scripts/migrations/terugblik.js. Daarna:
 *   node --env-file=.env.local scripts/migrate-beurs-naar-terugblik.mjs --dry-run
 *   node --env-file=.env.local scripts/migrate-beurs-naar-terugblik.mjs
 *
 * Nodig: CONTENTFUL_SPACE_ID en CONTENTFUL_MANAGEMENT_TOKEN.
 */
import { createClient } from 'contentful-management'

const SPACE_ID = process.env.CONTENTFUL_SPACE_ID
const MANAGEMENT_TOKEN = process.env.CONTENTFUL_MANAGEMENT_TOKEN
const ENVIRONMENT = process.env.CONTENTFUL_ENVIRONMENT ?? 'master'
const DRY_RUN = process.argv.includes('--dry-run')

// Gegevens die niet in het oude item stonden (stonden vast in de code)
const SLUG = 'beurs-2026'
const VASTE_VELDEN = {
  menuGroep: 'WMC beurzen',
  menuLabel: '2026',
  datum: '2026-10-17',
  einddatum: '2026-10-18',
  locatie: 'Heerhugowaard',
}

if (!SPACE_ID || !MANAGEMENT_TOKEN) {
  console.error('Zet CONTENTFUL_SPACE_ID en CONTENTFUL_MANAGEMENT_TOKEN in je omgeving.')
  process.exit(1)
}

const client = createClient(
  { accessToken: MANAGEMENT_TOKEN },
  { type: 'plain', defaults: { spaceId: SPACE_ID, environmentId: ENVIRONMENT } }
)

const entryLink = (id) => ({ sys: { type: 'Link', linkType: 'Entry', id } })

/** Rich text met alleen lege alinea's telt als leeg. */
function heeftTekst(node) {
  if (!node) return false
  if (node.nodeType === 'text') return Boolean(node.value?.trim())
  if (node.nodeType && node.nodeType !== 'paragraph' && node.nodeType !== 'document') return true
  return (node.content ?? []).some(heeftTekst)
}

async function maakEnPubliceer(contentTypeId, fields) {
  if (DRY_RUN) {
    console.log(`   [dry-run] zou ${contentTypeId} aanmaken met velden: ${Object.keys(fields).join(', ')}`)
    return { sys: { id: `dry-run-${contentTypeId}` } }
  }
  const entry = await client.entry.create({ contentTypeId }, { fields })
  const gepubliceerd = await client.entry.publish({ entryId: entry.sys.id }, entry)
  console.log(`   ✅ ${contentTypeId} ${gepubliceerd.sys.id} aangemaakt en gepubliceerd`)
  return gepubliceerd
}

async function main() {
  const locales = await client.locale.getMany({})
  const locale = locales.items.find((l) => l.default)?.code
  if (!locale) throw new Error('Geen standaardtaal gevonden in Contentful.')
  const L = (value) => ({ [locale]: value })
  console.log(`🌐 Standaardtaal: ${locale}${DRY_RUN ? ' (dry-run: er wordt niets opgeslagen)' : ''}`)

  // Bestaat de nieuwe pagina al? Dan niets doen.
  const bestaand = await client.entry.getMany({
    query: { content_type: 'terugblik', 'fields.slug': SLUG, limit: 1 },
  })
  if (bestaand.items.length) {
    console.log(`Er bestaat al een terugblik met slug "${SLUG}" (${bestaand.items[0].sys.id}). Niets gedaan.`)
    return
  }

  const bron = await client.entry.getMany({ query: { content_type: 'beursHighlights', limit: 1 } })
  if (!bron.items.length) {
    console.log('Geen "Highlights Beurs"-item gevonden. Niets om om te zetten.')
    return
  }
  const oud = bron.items[0]
  const veld = (id) => oud.fields[id]?.[locale]
  console.log(`📄 Bron: "${veld('titel')}" (${oud.sys.id})`)

  // ── Booknook → extra onderdeel ─────────────────────────────────────────
  const secties = []
  const booknookFotos = veld('booknookFotos') ?? []
  if (veld('booknookKop') || heeftTekst(veld('booknookTekst')) || booknookFotos.length) {
    console.log('🏆 Booknook-wedstrijd omzetten naar een extra onderdeel...')
    const sectie = await maakEnPubliceer('terugblikSectie', {
      label: L('Booknook-wedstrijd'),
      kop: L(veld('booknookKop') || 'De winnaar'),
      ...(heeftTekst(veld('booknookTekst')) ? { tekst: L(veld('booknookTekst')) } : {}),
      ...(booknookFotos.length ? { fotos: L(booknookFotos) } : {}),
    })
    secties.push(entryLink(sectie.sys.id))
  }

  // ── Gastbanen ──────────────────────────────────────────────────────────
  let gastBanen = []
  if (veld('toonBanen')) {
    const banen = await client.entry.getMany({
      query: { content_type: 'beursLayout', order: `fields.name.${locale}`, limit: 1000 },
    })
    gastBanen = banen.items
      .filter((baan) => baan.sys.publishedVersion)
      .map((baan) => entryLink(baan.sys.id))
    console.log(`🚂 ${gastBanen.length} gepubliceerde gastbanen koppelen`)
  }

  // ── Terugblik ──────────────────────────────────────────────────────────
  const optioneel = (id, waarde = veld(id)) =>
    waarde === undefined || waarde === null || (Array.isArray(waarde) && !waarde.length) ? {} : { [id]: L(waarde) }

  console.log('📝 Terugblik aanmaken...')
  const nieuw = await maakEnPubliceer('terugblik', {
    titel: L(veld('titel') || 'WMC Beurs 2026'),
    slug: L(SLUG),
    ...Object.fromEntries(Object.entries(VASTE_VELDEN).map(([id, waarde]) => [id, L(waarde)])),
    ...optioneel('intro'),
    ...(heeftTekst(veld('verhaal')) ? { verhaal: L(veld('verhaal')) } : {}),
    ...optioneel('fotos'),
    ...optioneel('secties', secties),
    ...optioneel('linksKop'),
    ...optioneel('links'),
    ...optioneel('gastBanen', gastBanen),
    toonSponsoren: L(Boolean(veld('toonSponsoren'))),
    ...optioneel('seoOmschrijving'),
  })

  console.log(`\n🎉 Klaar. Nieuwe terugblik: ${nieuw.sys.id} → https://dewmc.nl/evenementen/${SLUG}`)
  console.log('   Het oude "Highlights Beurs"-item staat er nog; verwijder het zelf als alles klopt.')
}

main().catch((err) => {
  console.error('❌ Fout:', err.message ?? err)
  process.exit(1)
})
