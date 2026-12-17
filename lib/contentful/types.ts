// =============================================
// CONTENTFUL DATA MODELS — De WMC
// =============================================

export interface ContentfulImage {
  fields: {
    title: string
    description?: string
    file: {
      url: string
      details: {
        size: number
        image?: {
          width: number
          height: number
        }
      }
      fileName: string
      contentType: string
    }
  }
}

export interface ContentfulRichText {
  nodeType: string
  content: unknown[]
}

// =============================================
// NEWS / NIEUWSBERICHTEN
// =============================================

export interface NewsArticle {
  id: string
  title: string
  slug: string
  summary: string
  body: ContentfulRichText
  coverImage?: ContentfulImage
  publishedAt: string
  category?: string
}

export interface ContentfulNewsEntry {
  sys: { id: string; createdAt: string; updatedAt: string }
  fields: {
    title: string
    slug: string
    summary: string
    body: ContentfulRichText
    coverImage?: ContentfulImage
    publishedAt?: string
    category?: string
  }
}

// =============================================
// AGENDA / EVENTS
// =============================================

export type EventCategory = 'beurs' | 'opendag' | 'clubavond' | 'overig' | 'evenement'

export type RecurrenceInterval = 'weekly' | 'biweekly' | 'monthly'

export interface AgendaEvent {
  id: string
  title: string
  slug: string
  date: string
  endDate?: string
  startTime: string
  endTime?: string
  location: string
  description?: string
  category: EventCategory
  price?: string
  isPublic: boolean
  isRecurring?: boolean
  recurrenceInterval?: RecurrenceInterval
}

export interface ContentfulEventEntry {
  sys: { id: string; createdAt: string }
  fields: {
    title: string
    slug: string
    date: string
    endDate?: string
    startTime: string
    endTime?: string
    location: string
    description?: string
    category: EventCategory
    price?: number
    isPublic: boolean
  }
}

// =============================================
// BANEN / TRACKS
// =============================================

export type TrackScale = 'N (1:160)' | 'H0 (1:87)' | '0 (1:43,5)' | 'overig'
export type TrackSystem = 'Digitaal' | 'Analoog' | 'Gemengd'

export interface TrackInfo {
  id: string
  name: string
  slug: string
  groupName: string
  scale: TrackScale
  system: TrackSystem
  description: ContentfulRichText
  shortDescription: string
  coverImage?: ContentfulImage
  images?: ContentfulImage[]
  status?: string
  foundedYear?: number
  moduleCount?: number
  railLengte?: string
  tijdperk?: string
  merk?: string
  landcontinent?: string
  aantalLeden?: number
}

export interface ContentfulTrackEntry {
  sys: { id: string }
  fields: {
    name: string
    slug: string
    groupName: string
    scale: TrackScale
    system: TrackSystem
    description: ContentfulRichText
    shortDescription: string
    coverImage?: ContentfulImage
    images?: ContentfulImage[]
    status?: string
    foundedYear?: number
    moduleCount?: number
  }
}

// =============================================
// GASTBANEN (banen van andere verenigingen)
// =============================================

export interface BeursLayout {
  id: string
  name: string
  slug: string
  club: string
  city: string
  scale?: string
  description?: string
  coverImage?: ContentfulImage
  images?: ContentfulImage[]
  website?: string
}

// =============================================
// EVENEMENTEN — TERUGBLIKKEN
// =============================================

export interface BeursLink {
  id: string
  label: string
  url: string
  omschrijving?: string
  /** Eigen voorbeeldafbeelding; gaat voor op de automatisch opgehaalde. */
  afbeelding?: ContentfulImage
}

/** Een extra onderdeel op een terugblikpagina, bijvoorbeeld de winnaar van een wedstrijd. */
export interface TerugblikSectie {
  id: string
  label?: string
  kop: string
  tekst?: ContentfulRichText
  fotos: ContentfulImage[]
}

/** Een eigen WMC-baan die op het evenement stond; linkt naar /onze-banen/[slug]. */
export interface TerugblikBaan {
  id: string
  name: string
  slug: string
  groupName?: string
  scale?: string
  shortDescription?: string
  coverImage?: ContentfulImage
}

/** Wat het menu en de overzichtspagina nodig hebben. */
export interface TerugblikSamenvatting {
  id: string
  titel: string
  slug: string
  /** Kopje in het menu, bijvoorbeeld "WMC beurzen". Leeg = los menu-item. */
  menuGroep?: string
  /** Tekst in het menu, bijvoorbeeld "2026". Leeg = de titel. */
  menuLabel?: string
  /** ISO-datum (JJJJ-MM-DD) van de eerste dag. */
  datum: string
  einddatum?: string
  locatie?: string
  intro?: string
  coverfoto?: ContentfulImage
}

export interface Terugblik extends TerugblikSamenvatting {
  verhaal?: ContentfulRichText
  fotos: ContentfulImage[]
  secties: TerugblikSectie[]
  linksKop?: string
  links: BeursLink[]
  banenKop?: string
  eigenBanen: TerugblikBaan[]
  gastBanen: BeursLayout[]
  toonSponsoren: boolean
  ctaTekst?: string
  seoOmschrijving?: string
}

// =============================================
// SITE SETTINGS
// =============================================

export interface TimelineItem {
  year: string
  event: string
}

export interface SiteSettings {
  id: string
  email: string
  adres: string
  postcode: string
  stad: string
  provincie: string
  openingsDag: string
  openingsTijd: string
  contributie: number
  contributieJaar: number
  lidWordenStappen: string[]
  overOnsIntro: string
  geschiedenisAlineas: string[]
  doelstellingen: string[]
  tijdlijn: TimelineItem[]
}

// =============================================
// SPONSOR
// =============================================

export interface Sponsor {
  id: string
  name: string
  logo: ContentfulImage
  website?: string
  tier?: 'gold' | 'silver' | 'bronze'
}

// =============================================
// LEDENPORTAAL — MEDEDELINGEN
// =============================================

export type AnnouncementPriority = 'hoog' | 'normaal' | 'laag'

export interface MemberAnnouncement {
  id: string
  title: string
  content: string
  publishedAt: string
  priority?: AnnouncementPriority
  isActive: boolean
}

// =============================================
// LEDENPORTAAL — DOCUMENTEN
// =============================================

export type DocumentCategory = 'jaarverslag' | 'notulen' | 'financieel' | 'overig'

export interface MemberDocument {
  id: string
  title: string
  description?: string
  file: ContentfulImage
  category: DocumentCategory
  uploadedAt: string
  isActive: boolean
}

