import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Document } from '@contentful/rich-text-types'
import { ArrowLeft, ArrowRight, ChevronRight, Images, MapPin, Train } from 'lucide-react'
import { getAllTerugblikken, getSponsors, getTerugblikBySlug } from '@/lib/contentful/queries'
import type { ContentfulRichText, TerugblikBaan } from '@/lib/contentful/types'
import { Button } from '@/components/ui/Button'
import { LinkCard } from '@/components/ui/LinkCard'
import { PageHero } from '@/components/ui/PageHero'
import { PhotoGallery } from '@/components/ui/PhotoGallery'
import { RichText } from '@/components/ui/RichText'
import { ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal'
import { TiltCard } from '@/components/ui/TiltCard'
import { LayoutCard } from '@/components/ui/LayoutCard'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { getLinkPreview } from '@/lib/linkPreview'
import { formatPeriode, terugblikHref } from '@/lib/terugblik'
import { sbField, sbObject } from '@/lib/stackbit'

export const revalidate = 300

interface Props {
  params: Promise<{ slug: string }>
}

/** Een rich-text-veld dat alleen uit lege alinea's bestaat, telt als leeg. */
function hasContent(doc?: ContentfulRichText): doc is ContentfulRichText {
  const hasText = (node: unknown): boolean => {
    const n = node as { nodeType?: string; value?: string; content?: unknown[] }
    if (n.nodeType === 'text') return Boolean(n.value?.trim())
    if (n.nodeType && n.nodeType !== 'paragraph' && n.nodeType !== 'document') return true
    return (n.content ?? []).some(hasText)
  }
  return Boolean(doc && hasText(doc))
}

export async function generateStaticParams() {
  const terugblikken = await getAllTerugblikken()
  return terugblikken.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const terugblik = await getTerugblikBySlug(slug)
  if (!terugblik) return { title: 'Evenement niet gevonden' }

  const periode = formatPeriode(terugblik.datum, terugblik.einddatum)
  const description =
    terugblik.seoOmschrijving ||
    terugblik.intro?.slice(0, 160) ||
    `Terugblik op ${terugblik.titel}${periode ? ` (${periode})` : ''}: foto's en verhalen van De WMC.`
  const url = `https://dewmc.nl${terugblikHref(slug)}`
  const cover = terugblik.coverfoto

  return {
    title: terugblik.titel,
    description,
    alternates: { canonical: url },
    // openGraph uit de root layout wordt hier volledig vervangen, niet samengevoegd
    openGraph: {
      type: 'website',
      locale: 'nl_NL',
      siteName: 'De WMC',
      title: `${terugblik.titel} | De WMC`,
      description,
      url,
      images: [
        cover
          ? {
              url: `https:${cover.fields.file.url}?w=1200&h=630&fit=fill&fm=jpg&q=80`,
              width: 1200,
              height: 630,
              alt: cover.fields.description || cover.fields.title || terugblik.titel,
            }
          : { url: '/og-image.jpg', width: 1200, height: 630, alt: 'De WMC — Westfriese Modelspoor Club' },
      ],
    },
  }
}

function EigenBaanCard({ baan }: { baan: TerugblikBaan }) {
  const imageUrl = baan.coverImage
    ? `https:${baan.coverImage.fields.file.url}?w=800&h=500&fit=fill&f=center`
    : null

  return (
    <Link
      href={`/onze-banen/${baan.slug}`}
      className="bg-white group flex flex-col overflow-hidden border border-[#e2e2e2] hover:border-[#cc0000] transition-colors duration-200 h-full"
    >
      <div className="relative w-full aspect-[16/9] bg-[#f3f3f3] overflow-hidden">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={baan.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Train size={40} className="text-[#e2e2e2]" />
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-1">
          <span className="bg-[#1a1c1c] text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1">
            WMC
          </span>
          {baan.scale && (
            <span className="bg-[#cc0000] text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1">
              {baan.scale}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 p-6 flex-1">
        <div>
          <h3 className="font-black text-xl tracking-tight text-[#1a1c1c] group-hover:text-[#cc0000] transition-colors leading-tight">
            {baan.name}
          </h3>
          {baan.groupName && <p className="text-sm text-[#926e69] mt-0.5 font-bold">{baan.groupName}</p>}
        </div>
        {baan.shortDescription && (
          <p className="text-sm text-[#4d4c4c] leading-relaxed mt-1 line-clamp-3">{baan.shortDescription}</p>
        )}
        <div className="mt-auto pt-3 border-t border-[#e8e8e8]">
          <span className="text-xs font-bold text-[#cc0000] inline-flex items-center gap-1">
            Bekijk de baan
            <ChevronRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  )
}

export default async function TerugblikPage({ params }: Props) {
  const { slug } = await params
  const terugblik = await getTerugblikBySlug(slug)
  if (!terugblik) notFound()

  const sponsors = terugblik.toonSponsoren ? await getSponsors() : []
  const sponsorsWithLogo = sponsors.filter((sponsor) => sponsor.logo?.fields?.file?.url)
  const links = await Promise.all(
    terugblik.links.map(async (link) => ({ link, preview: await getLinkPreview(link.url) }))
  )

  const periode = formatPeriode(terugblik.datum, terugblik.einddatum)
  const hasStory = hasContent(terugblik.verhaal)
  const hasPhotos = terugblik.fotos.length > 0
  const secties = terugblik.secties.filter((s) => hasContent(s.tekst) || s.fotos.length > 0)
  const hasBanen = terugblik.eigenBanen.length > 0 || terugblik.gastBanen.length > 0

  return (
    <>
      {/* Back link */}
      <div className="bg-[#f9f9f9] border-b border-[#e2e2e2]">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-4">
          <Link
            href="/evenementen"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#926e69] hover:text-[#cc0000] transition-colors"
          >
            <ArrowLeft size={14} />
            Alle evenementen
          </Link>
        </div>
      </div>

      <PageHero
        eyebrow={periode ? `Terugblik · ${periode}` : 'Terugblik'}
        title={terugblik.titel}
        lead={terugblik.intro}
        contentProps={sbObject(terugblik.id)}
        titleProps={sbField(terugblik.id, 'titel')}
        image={
          terugblik.coverfoto
            ? {
                src: `https:${terugblik.coverfoto.fields.file.url}?w=1600&h=700&fit=fill&f=center`,
                alt: terugblik.titel,
              }
            : undefined
        }
      >
        {(terugblik.locatie || hasPhotos) && (
          <div className="flex flex-wrap items-center gap-6">
            {hasPhotos && (
              <Button href="#fotos" size="lg" skewed>
                <span>Bekijk de foto&apos;s</span>
                <ArrowRight size={18} />
              </Button>
            )}
            {terugblik.locatie && (
              <p className="inline-flex items-center gap-2 text-sm font-bold text-white/70">
                <MapPin size={16} className="text-[#cc0000]" />
                {terugblik.locatie}
              </p>
            )}
          </div>
        )}
      </PageHero>

      {/* ===== TERUGBLIK ===== */}
      {hasStory && (
        <section className="bg-white py-16 md:py-20 border-b border-[#e2e2e2]">
          <div className="max-w-3xl mx-auto px-6 md:px-8">
            <Eyebrow className="mb-6">Terugblik</Eyebrow>
            <div className="text-base md:text-lg" {...sbField(terugblik.id, 'verhaal')}>
              <RichText document={terugblik.verhaal as unknown as Document} />
            </div>
          </div>
        </section>
      )}

      {/* ===== FOTOGALERIJ ===== */}
      {hasPhotos && (
        <section id="fotos" className="bg-[#f3f3f3] py-20 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <div className="flex items-center gap-3 mb-8">
              <Images size={18} className="text-[#cc0000]" />
              <h2 className="font-black text-2xl md:text-3xl tracking-tight text-[#1a1c1c]">
                Fotogalerij
              </h2>
              <span className="text-sm text-[#926e69] font-bold ml-1">
                {terugblik.fotos.length} foto&apos;s
              </span>
            </div>
            <PhotoGallery photos={terugblik.fotos} fallbackAlt={terugblik.titel} />
          </div>
        </section>
      )}

      {/* ===== EXTRA ONDERDELEN (bijv. winnaar van een wedstrijd) ===== */}
      {secties.map((sectie) => {
        const hasText = hasContent(sectie.tekst)
        const hasSectiePhotos = sectie.fotos.length > 0
        return (
          <section
            key={sectie.id}
            className="bg-white py-20 border-t border-[#e2e2e2]"
            {...sbObject(sectie.id)}
          >
            <div className="max-w-7xl mx-auto px-6 md:px-8">
              <ScrollReveal className="mb-10">
                {sectie.label && <Eyebrow className="mb-4">{sectie.label}</Eyebrow>}
                <h2 className="font-black text-4xl md:text-5xl tracking-tighter text-[#1a1c1c]">
                  {sectie.kop}
                </h2>
              </ScrollReveal>

              <div className={hasText && hasSectiePhotos ? 'grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start' : undefined}>
                {hasText && (
                  <div className="max-w-3xl text-base md:text-lg">
                    <RichText document={sectie.tekst as unknown as Document} />
                  </div>
                )}
                {hasSectiePhotos && (
                  <PhotoGallery
                    photos={sectie.fotos}
                    fallbackAlt={sectie.kop}
                    layout={hasText ? 'compact' : 'grid'}
                  />
                )}
              </div>
            </div>
          </section>
        )
      })}

      {/* ===== LINKS ===== */}
      {links.length > 0 && (
        <section className="bg-white py-20 border-t border-[#e2e2e2]">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <ScrollReveal className="mb-10">
              <Eyebrow className="mb-4">Links</Eyebrow>
              <h2 className="font-black text-4xl md:text-5xl tracking-tighter text-[#1a1c1c]">
                {terugblik.linksKop || 'Meer zien'}
              </h2>
            </ScrollReveal>

            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {links.map(({ link, preview }) => (
                <li key={link.id}>
                  <LinkCard
                    url={link.url}
                    label={link.label}
                    description={link.omschrijving || preview.description}
                    siteName={preview.siteName}
                    image={
                      link.afbeelding
                        ? { src: `https:${link.afbeelding.fields.file.url}?w=800&h=420&fit=fill&f=center&fm=webp&q=80`, external: false }
                        : preview.image
                          ? { src: preview.image, external: true }
                          : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ===== DEZE BANEN WAREN TE ZIEN ===== */}
      {hasBanen && (
        <section className="bg-[#f3f3f3] py-20 border-t border-[#e2e2e2]">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <ScrollReveal className="mb-12">
              <Eyebrow className="mb-4">Banen</Eyebrow>
              <h2 className="font-black text-4xl md:text-5xl tracking-tighter text-[#1a1c1c]">
                {terugblik.banenKop || 'Deze banen waren te zien'}
              </h2>
            </ScrollReveal>

            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {terugblik.eigenBanen.map((baan) => (
                <StaggerItem key={baan.id}>
                  <TiltCard className="h-full" intensity={3}>
                    <EigenBaanCard baan={baan} />
                  </TiltCard>
                </StaggerItem>
              ))}
              {terugblik.gastBanen.map((layout) => (
                <StaggerItem key={layout.id}>
                  <TiltCard className="h-full" intensity={3}>
                    <LayoutCard layout={layout} />
                  </TiltCard>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}

      {/* ===== SPONSOREN ===== */}
      {sponsorsWithLogo.length > 0 && (
        <section className="bg-white py-20 border-t border-[#e2e2e2]">
          <div className="max-w-7xl mx-auto px-6 md:px-8">
            <ScrollReveal className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div>
                <Eyebrow className="mb-4">Sponsoren</Eyebrow>
                <h2 className="font-black text-4xl md:text-5xl tracking-tighter text-[#1a1c1c]">
                  Met dank aan onze sponsoren
                </h2>
              </div>
              <Button href="/sponsoren" variant="outline" size="sm">
                Alle sponsoren
                <ArrowRight size={14} />
              </Button>
            </ScrollReveal>

            <ul className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-px bg-[#e2e2e2] border border-[#e2e2e2]">
              {sponsorsWithLogo.map((sponsor) => (
                <li key={sponsor.id} className="relative h-28 bg-white">
                  <Image
                    src={`https:${sponsor.logo.fields.file.url}?w=400&fit=fill&f=center&fm=webp`}
                    alt={sponsor.name}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 25vw, 16vw"
                    className="object-contain p-5"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ===== CTA ===== */}
      <section className="bg-[#1a1c1c] py-16">
        <div className="max-w-7xl mx-auto px-6 md:px-8 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
          <p className="font-headline font-black text-2xl text-white tracking-tight">
            {terugblik.ctaTekst || 'Zelf ook meebouwen aan het volgende evenement?'}
          </p>
          <Button href="/contact" skewed>
            <span>Word lid van de WMC</span>
            <ArrowRight size={16} />
          </Button>
        </div>
      </section>
    </>
  )
}
