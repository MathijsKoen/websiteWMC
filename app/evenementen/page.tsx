import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { CalendarDays, ChevronRight, MapPin, Train } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal'
import { TiltCard } from '@/components/ui/TiltCard'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { getAllTerugblikken } from '@/lib/contentful/queries'
import type { TerugblikSamenvatting } from '@/lib/contentful/types'
import { formatPeriode, groepeerTerugblikken, terugblikHref } from '@/lib/terugblik'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Evenementen',
  description:
    'Terugblikken op beurzen, modelbouwweekenden en andere evenementen waar De WMC aan meedeed: foto’s, verhalen en de banen die te zien waren.',
  alternates: { canonical: 'https://dewmc.nl/evenementen' },
}

function TerugblikCard({ terugblik }: { terugblik: TerugblikSamenvatting }) {
  const periode = formatPeriode(terugblik.datum, terugblik.einddatum)
  const imageUrl = terugblik.coverfoto
    ? `https:${terugblik.coverfoto.fields.file.url}?w=800&h=500&fit=fill&f=center&fm=webp&q=80`
    : null

  return (
    <Link
      href={terugblikHref(terugblik.slug)}
      className="bg-white group flex flex-col overflow-hidden border border-[#e2e2e2] hover:border-[#cc0000] transition-colors duration-200 h-full"
    >
      <div className="relative w-full aspect-[16/10] bg-[#f3f3f3] overflow-hidden">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Train size={40} className="text-[#e2e2e2]" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 p-6 flex-1">
        <h3 className="font-black text-xl tracking-tight text-[#1a1c1c] group-hover:text-[#cc0000] transition-colors leading-tight">
          {terugblik.titel}
        </h3>
        <div className="flex flex-col gap-1 text-xs text-[#926e69] font-bold">
          {periode && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={12} className="shrink-0" />
              {periode}
            </span>
          )}
          {terugblik.locatie && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={12} className="shrink-0" />
              {terugblik.locatie}
            </span>
          )}
        </div>
        {terugblik.intro && (
          <p className="text-sm text-[#4d4c4c] leading-relaxed line-clamp-3">{terugblik.intro}</p>
        )}
        <div className="mt-auto pt-3 border-t border-[#e8e8e8]">
          <span className="text-xs font-bold uppercase tracking-widest text-[#cc0000] inline-flex items-center gap-1 group-hover:gap-2 transition-all">
            Bekijk de terugblik
            <ChevronRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  )
}

export default async function EvenementenPage() {
  const terugblikken = await getAllTerugblikken()

  // Zelfde indeling als in het menu, maar losse evenementen staan hier samen
  // onderaan onder "Overige evenementen" in plaats van elk apart.
  const indeling = groepeerTerugblikken(terugblikken)
  const blokken: Array<{ naam?: string; items: TerugblikSamenvatting[] }> = indeling
    .filter((blok) => blok.type === 'groep')
    .map((blok) => ({ naam: blok.naam, items: blok.items }))
  const los = indeling.flatMap((blok) => (blok.type === 'los' ? [blok.item] : []))
  if (los.length) blokken.push({ naam: blokken.length ? 'Overige evenementen' : undefined, items: los })

  return (
    <>
      <PageHero
        eyebrow="Terugblik"
        title="Evenementen"
        lead="Beurzen, modelbouwweekenden en andere evenementen waar we met de club (mee) bezig zijn geweest. Bekijk de foto's, lees het verhaal en zie welke banen er stonden."
      />

      <section className="bg-[#f3f3f3] py-20">
        <div className="max-w-7xl mx-auto px-6 md:px-8 flex flex-col gap-16">
          {blokken.length === 0 ? (
            <div className="bg-white border-l-4 border-[#e2e2e2] p-12 text-center">
              <p className="text-[#926e69] text-sm font-bold uppercase tracking-widest">
                Nog geen evenementen
              </p>
            </div>
          ) : (
            blokken.map((blok) => (
              <div key={blok.naam ?? 'alle'}>
                {blok.naam && (
                  <Eyebrow className="mb-6">{blok.naam}</Eyebrow>
                )}
                <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {blok.items.map((terugblik) => (
                    <StaggerItem key={terugblik.id}>
                      <TiltCard className="h-full" intensity={3}>
                        <TerugblikCard terugblik={terugblik} />
                      </TiltCard>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  )
}
