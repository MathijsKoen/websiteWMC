/**
 * Contentful-migratie: herbruikbare terugblikpagina's voor evenementen (/evenementen/<slug>).
 *
 * Vervangt het eenmalige type "Highlights Beurs" (beursHighlights). Elk evenement
 * (beurs, modelbouwweekend, ...) wordt een eigen "Terugblik evenement"-item en
 * verschijnt vanzelf in het menu onder "Evenementen". Evenementen met dezelfde
 * menugroep (bijv. "WMC beurzen") komen daar onder één kopje.
 *
 * Maakt aan:
 *  - terugblikSectie — een extra onderdeel op de pagina (bijv. winnaar booknook-wedstrijd)
 *  - terugblik       — de pagina zelf
 *
 * Past aan (alleen naam en uitleg, geen velden):
 *  - beursLayout → "Gastbaan", zodat het type ook bij andere evenementen past
 *  - beursLink   → uitleg verwijst naar terugblikpagina's
 *
 * Gebruik (eenmalig), daarna scripts/migrate-beurs-naar-terugblik.mjs:
 *   npx contentful-cli space migration \
 *     --space-id <SPACE_ID> --environment-id master \
 *     --management-token <MANAGEMENT_TOKEN> \
 *     scripts/migrations/terugblik.js
 */

const RICH_TEXT_VALIDATIONS = [
  {
    enabledMarks: ['bold', 'italic', 'underline'],
    message: 'Alleen vet, cursief en onderstreept zijn mogelijk.',
  },
  {
    enabledNodeTypes: [
      'heading-2',
      'heading-3',
      'unordered-list',
      'ordered-list',
      'blockquote',
      'hr',
      'embedded-asset-block',
      'hyperlink',
    ],
    message: 'Dit onderdeel wordt niet ondersteund op deze pagina.',
  },
]

const FOTO_ITEMS = {
  type: 'Link',
  linkType: 'Asset',
  validations: [{ linkMimetypeGroup: ['image'], message: "Hier kunnen alleen foto's worden toegevoegd." }],
}

const FOTO_HELP =
  "Voeg foto's toe met \"Add media\". Sleep foto's om de volgorde te wijzigen. Vul bij elke foto het veld Description in: die tekst wordt voorgelezen aan slechtzienden en verschijnt onder de vergrote foto."

module.exports = function (migration) {
  // ── Extra onderdeel ──────────────────────────────────────────────────────
  const sectie = migration
    .createContentType('terugblikSectie')
    .name('Terugblik: extra onderdeel')
    .description('Een eigen blok op een terugblikpagina, bijvoorbeeld "Winnaar booknook-wedstrijd" of "Demonstraties". Maak je aan vanuit het veld "Extra onderdelen" van een terugblik.')
    .displayField('kop')

  sectie
    .createField('kop')
    .name('Kop')
    .type('Symbol')
    .required(true)
    .validations([{ size: { max: 80 } }])

  sectie
    .createField('label')
    .name('Klein label boven de kop')
    .type('Symbol')
    .validations([{ size: { max: 40 } }])

  sectie.createField('tekst').name('Tekst').type('RichText').validations(RICH_TEXT_VALIDATIONS)

  sectie
    .createField('fotos')
    .name("Foto's")
    .type('Array')
    .items(FOTO_ITEMS)
    .validations([{ size: { max: 50 } }])

  sectie.changeFieldControl('kop', 'builtin', 'singleLine', {
    helpText: 'De grote kop van dit blok, bijvoorbeeld "De winnaar".',
  })
  sectie.changeFieldControl('label', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven. Klein rood woord boven de kop, bijvoorbeeld "Booknook-wedstrijd".',
  })
  sectie.changeFieldControl('tekst', 'builtin', 'richTextEditor', {
    helpText: 'Mag leeg blijven als er foto\'s zijn. Het blok verschijnt zodra er tekst of foto\'s in staan.',
  })
  sectie.changeFieldControl('fotos', 'builtin', 'assetLinksEditor', {
    helpText: FOTO_HELP,
    showLinkEntityAction: true,
    showCreateEntityAction: true,
  })

  // ── Terugblik evenement ──────────────────────────────────────────────────
  const terugblik = migration
    .createContentType('terugblik')
    .name('Terugblik evenement')
    .description('Een terugblikpagina voor een beurs, modelbouwweekend of ander evenement. Verschijnt vanzelf in het menu onder "Evenementen". Lege onderdelen worden niet getoond.')
    .displayField('titel')

  terugblik
    .createField('titel')
    .name('Titel')
    .type('Symbol')
    .required(true)
    .validations([{ size: { max: 80 } }])

  terugblik
    .createField('slug')
    .name('Webadres (slug)')
    .type('Symbol')
    .required(true)
    .validations([
      { unique: true },
      {
        regexp: { pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' },
        message: 'Alleen kleine letters, cijfers en streepjes, bijvoorbeeld modelbouwweekend-lutjebroek-2025.',
      },
    ])

  terugblik
    .createField('menuGroep')
    .name('Menu: groep')
    .type('Symbol')
    .validations([{ size: { max: 40 } }])

  terugblik
    .createField('menuLabel')
    .name('Menu: naam')
    .type('Symbol')
    .validations([{ size: { max: 40 } }])

  terugblik.createField('datum').name('Datum (eerste dag)').type('Date').required(true)
  terugblik.createField('einddatum').name('Laatste dag').type('Date')

  terugblik
    .createField('locatie')
    .name('Locatie')
    .type('Symbol')
    .validations([{ size: { max: 80 } }])

  terugblik
    .createField('intro')
    .name('Korte inleiding')
    .type('Text')
    .validations([{ size: { max: 400 } }])

  terugblik
    .createField('coverfoto')
    .name('Omslagfoto')
    .type('Link')
    .linkType('Asset')
    .validations([{ linkMimetypeGroup: ['image'], message: 'Hier kan alleen een foto worden toegevoegd.' }])

  terugblik.createField('verhaal').name('Terugblik (verhaal)').type('RichText').validations(RICH_TEXT_VALIDATIONS)

  terugblik
    .createField('fotos')
    .name("Foto's")
    .type('Array')
    .items(FOTO_ITEMS)
    .validations([{ size: { max: 200 } }])

  terugblik
    .createField('secties')
    .name('Extra onderdelen')
    .type('Array')
    .items({ type: 'Link', linkType: 'Entry', validations: [{ linkContentType: ['terugblikSectie'] }] })
    .validations([{ size: { max: 20 } }])

  terugblik
    .createField('linksKop')
    .name('Kop boven de links')
    .type('Symbol')
    .validations([{ size: { max: 60 } }])

  terugblik
    .createField('links')
    .name('Links')
    .type('Array')
    .items({ type: 'Link', linkType: 'Entry', validations: [{ linkContentType: ['beursLink'] }] })
    .validations([{ size: { max: 50 } }])

  terugblik
    .createField('banenKop')
    .name('Kop boven de banen')
    .type('Symbol')
    .validations([{ size: { max: 60 } }])

  terugblik
    .createField('eigenBanen')
    .name('Banen van de WMC')
    .type('Array')
    .items({ type: 'Link', linkType: 'Entry', validations: [{ linkContentType: ['track'] }] })
    .validations([{ size: { max: 20 } }])

  terugblik
    .createField('gastBanen')
    .name('Gastbanen (andere verenigingen)')
    .type('Array')
    .items({ type: 'Link', linkType: 'Entry', validations: [{ linkContentType: ['beursLayout'] }] })
    .validations([{ size: { max: 60 } }])

  terugblik.createField('toonSponsoren').name('Sponsoren tonen').type('Boolean')

  terugblik
    .createField('ctaTekst')
    .name('Tekst onderaan de pagina')
    .type('Symbol')
    .validations([{ size: { max: 100 } }])

  terugblik
    .createField('seoOmschrijving')
    .name('Omschrijving voor Google')
    .type('Symbol')
    .validations([{ size: { max: 160 } }])

  terugblik.changeFieldControl('titel', 'builtin', 'singleLine', {
    helpText: 'De grote kop bovenaan de pagina, bijvoorbeeld "Modelbouwweekend Lutjebroek 2025".',
  })
  terugblik.changeFieldControl('slug', 'builtin', 'slugEditor', {
    helpText: 'Wordt automatisch ingevuld vanuit de titel. De pagina komt op dewmc.nl/evenementen/<slug>. Pas dit na publiceren liever niet meer aan: oude links werken dan niet meer.',
  })
  terugblik.changeFieldControl('menuGroep', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven: het evenement staat dan los in het menu. Vul je een groep in, bijvoorbeeld "WMC beurzen", dan komen alle evenementen met diezelfde groep onder één kopje. Schrijf de groep overal precies hetzelfde.',
  })
  terugblik.changeFieldControl('menuLabel', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven, dan staat de titel in het menu. Handig binnen een groep: bij groep "WMC beurzen" vul je hier bijvoorbeeld "2026" in.',
  })
  terugblik.changeFieldControl('datum', 'builtin', 'datePicker', {
    helpText: 'Bepaalt de volgorde: het nieuwste evenement staat bovenaan in het menu.',
    format: 'dateonly',
  })
  terugblik.changeFieldControl('einddatum', 'builtin', 'datePicker', {
    helpText: 'Alleen invullen bij een evenement van meerdere dagen. Bijvoorbeeld 17 en 18 oktober wordt "17 & 18 oktober 2026".',
    format: 'dateonly',
  })
  terugblik.changeFieldControl('locatie', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven. Bijvoorbeeld "Lutjebroek" of "Sporthal De Waardergolf, Heerhugowaard".',
  })
  terugblik.changeFieldControl('intro', 'builtin', 'multipleLine', {
    helpText: 'Eén of twee zinnen die bovenaan in de grote kop staan en op de overzichtspagina. Het uitgebreide verhaal schrijf je bij "Terugblik (verhaal)".',
  })
  terugblik.changeFieldControl('coverfoto', 'builtin', 'assetLinkEditor', {
    helpText: 'Mag leeg blijven. Staat achter de grote kop en op de overzichtspagina. Leeg = de eerste foto uit "Foto\'s" wordt gebruikt op de overzichtspagina, en de kop blijft donker.',
    showLinkEntityAction: true,
    showCreateEntityAction: true,
  })
  terugblik.changeFieldControl('verhaal', 'builtin', 'richTextEditor', {
    helpText: 'Mag leeg blijven. Het verhaal van het evenement, net zoals bij een nieuwsbericht. Een losse foto tussen de tekst voeg je toe met "+ Embed" → "Asset".',
  })
  terugblik.changeFieldControl('fotos', 'builtin', 'assetLinksEditor', {
    helpText: `Mag leeg blijven. ${FOTO_HELP}`,
    showLinkEntityAction: true,
    showCreateEntityAction: true,
  })
  terugblik.changeFieldControl('secties', 'builtin', 'entryLinksEditor', {
    helpText: 'Mag leeg blijven. Eigen blokken onder de fotogalerij, bijvoorbeeld de winnaar van een wedstrijd. Klik op "Add content" → "Terugblik: extra onderdeel". Sleep om de volgorde te wijzigen.',
    bulkEditing: false,
    showLinkEntityAction: true,
    showCreateEntityAction: true,
  })
  terugblik.changeFieldControl('linksKop', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven, dan staat er "Meer zien". Bijvoorbeeld: "Foto\'s en video\'s van anderen".',
  })
  terugblik.changeFieldControl('links', 'builtin', 'entryLinksEditor', {
    helpText: 'Mag leeg blijven. Klik op "Add content" en kies "Link" om een nieuwe link te maken, of kies een bestaande link. Sleep om de volgorde te wijzigen.',
    bulkEditing: false,
    showLinkEntityAction: true,
    showCreateEntityAction: true,
  })
  terugblik.changeFieldControl('banenKop', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven, dan staat er "Deze banen waren te zien".',
  })
  terugblik.changeFieldControl('eigenBanen', 'builtin', 'entryLinksEditor', {
    helpText: 'Mag leeg blijven. Kies welke banen van de WMC er stonden ("Add content" → "Add existing content"). Ze linken naar de pagina van de baan.',
    bulkEditing: false,
    showLinkEntityAction: true,
    showCreateEntityAction: false,
  })
  terugblik.changeFieldControl('gastBanen', 'builtin', 'entryLinksEditor', {
    helpText: 'Mag leeg blijven. Banen van andere verenigingen. Kies een bestaande gastbaan of maak een nieuwe aan.',
    bulkEditing: false,
    showLinkEntityAction: true,
    showCreateEntityAction: true,
  })
  terugblik.changeFieldControl('toonSponsoren', 'builtin', 'boolean', {
    helpText: 'Zet op "Ja" om onderaan de logo\'s van onze sponsoren te tonen.',
    trueLabel: 'Ja',
    falseLabel: 'Nee',
  })
  terugblik.changeFieldControl('ctaTekst', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven, dan staat er "Zelf ook meebouwen aan het volgende evenement?" naast de knop "Word lid van de WMC".',
  })
  terugblik.changeFieldControl('seoOmschrijving', 'builtin', 'singleLine', {
    helpText: 'Mag leeg blijven. Korte tekst (max. 160 tekens) die Google en WhatsApp tonen bij een link naar deze pagina.',
  })

  // ── Bestaande types: naam en uitleg algemener maken ──────────────────────
  migration
    .editContentType('beursLayout')
    .name('Gastbaan')
    .description('Een baan van een andere vereniging. Koppel hem aan een terugblik via het veld "Gastbanen".')

  migration
    .editContentType('beursLink')
    .description('Een link naar een andere website, getoond op een terugblikpagina.')
}
