import React from 'react';
import { ArrowRight, Compass, FileSearch, PlusCircle, Search, ShieldCheck } from 'lucide-react';
import { CampusItem, MatchResult } from '../types/reclaim';
import { ItemThumbnail } from './ItemThumbnail';
import { ScrollReveal } from './ScrollReveal';
import { TiltCard3D } from './TiltCard3D';

interface HomeViewProps {
  items: CampusItem[];
  matches: MatchResult[];
  onReportLost: () => void;
  onReportFound: () => void;
  onOpenSearch: () => void;
  onOpen3DMap: () => void;
  onSelectMatchForClaim: (match: MatchResult) => void;
  onSelectItemForClaim: (item: CampusItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  items,
  matches,
  onReportLost,
  onReportFound,
  onOpenSearch,
  onOpen3DMap,
  onSelectMatchForClaim,
  onSelectItemForClaim,
}) => {
  const lostCount = items.filter((i) => i.type === 'lost' && i.status !== 'archived').length;
  const foundCount = items.filter((i) => i.type === 'found' && i.status !== 'archived').length;
  const returnedCount = items.filter((i) => i.status === 'returned').length;
  const highMatches = matches.filter((m) => m.tier === 'high');

  const recentItems = [...items]
    .filter((i) => i.status !== 'archived')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      {/* Hero Section */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <ScrollReveal immediate className="lg:col-span-7 flex">
          <TiltCard3D
            maxTilt={3.5}
            glareTone="emerald"
            className="flex flex-1 flex-col justify-between rounded-2xl border border-[#D5E0D7] bg-gradient-to-br from-white via-[#F7FAF7] to-[#E9F1EA] p-8 text-[#13221A] shadow-sm"
          >
            {/* Soft botanical atmospheric light wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#15803D]/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#D97706]/10 blur-3xl"
            />

            <div className="relative z-10">
              <p className="text-xs font-semibold tracking-wide text-[#0369A1]">
                Centralized Campus Lost &amp; Found Management
              </p>
              <h1 className="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-[#13221A] sm:text-4xl leading-[1.15] [text-wrap:balance]">
                Reunite lost campus belongings through{' '}
                <span className="text-[#15803D]">intelligent text matching</span>.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4A5D52]">
                ReClaim compares detailed textual descriptions, synonyms, campus locations, and
                dates using TF-IDF and Jaccard similarity to surface high-confidence lost-and-found
                matches — even when no photographs are uploaded.
              </p>
            </div>

            <div className="relative z-10 mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onReportLost}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D97706]/25 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#B45309] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Report Lost Item</span>
              </button>
              <button
                type="button"
                onClick={onReportFound}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#15803D]/25 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#166534] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Report Found Item</span>
              </button>
              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#CBD7CE] bg-white px-4 py-2.5 text-sm font-semibold text-[#13221A] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#EAF0EB] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
              >
                <Search className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
                <span>Search Items</span>
              </button>
            </div>
          </TiltCard3D>
        </ScrollReveal>

        {/* Right Highlight: Top Intelligent Text Match Preview */}
        <ScrollReveal immediate delay={0.08} className="lg:col-span-5 flex">
          <TiltCard3D
            maxTilt={3.5}
            glareTone="emerald"
            className="flex flex-1 flex-col justify-between rounded-2xl border border-[#D5E0D7] bg-white p-6 shadow-sm"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2 border-b border-[#D5E0D7] pb-3">
                <h2 className="text-sm font-bold text-[#13221A]">Top Suggested Text Matches</h2>
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="text-xs font-semibold text-[#0369A1] hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
                >
                  View all matches
                </button>
              </div>

              {highMatches.length === 0 ? (
                <p className="mt-4 text-sm text-[#4A5D52]">
                  No high-potential matches detected yet. Submit a lost or found report to run live
                  text matching.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E3EAE4]">
                  {highMatches.slice(0, 3).map((match) => (
                    <li key={match.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-bold text-[#13221A] truncate">
                          {match.lostItem.itemName} ↔ {match.foundItem.itemName}
                        </p>
                        <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums text-[#14532D] shrink-0">
                          {match.finalScore}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE5DE]">
                        <div
                          className="h-full rounded-full bg-[#15803D]"
                          style={{ width: `${match.finalScore}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-[#4A5D52]">
                        {match.tierLabel} · {match.foundItem.location}
                        {match.breakdown.visualSimilarityScore !== null
                          ? ` · Visual support ${match.breakdown.visualSimilarityScore}%`
                          : ' · Text-only match'}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#4A5D52] truncate">
                          Shared terms: {match.breakdown.matchedKeywords.slice(0, 4).join(', ')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectMatchForClaim(match)}
                          className="text-xs font-semibold text-[#0369A1] hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
                        >
                          Claim item →
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="relative z-10 mt-5 border-t border-[#D5E0D7] pt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-[#4A5D52]">
                Explore live 3D hotspots across 6 buildings
              </span>
              <button
                type="button"
                onClick={onOpen3DMap}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#13221A] hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
              >
                <Compass className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                <span>Open 3D Campus Map</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </TiltCard3D>
        </ScrollReveal>
      </section>

      {/* Full-Width 4-Column Live Statistics Strip */}
      <section aria-label="Campus recovery statistics">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: 'Active Lost Reports',
              value: lostCount,
              note: 'Indexed by text description',
              valueClass: 'text-[#D97706]',
              barClass: 'bg-[#D97706]',
              glare: 'coral' as const,
            },
            {
              label: 'Found Reports Logged',
              value: foundCount,
              note: 'Secured across campus desks',
              valueClass: 'text-[#15803D]',
              barClass: 'bg-[#15803D]',
              glare: 'emerald' as const,
            },
            {
              label: 'High Potential Matches',
              value: highMatches.length,
              note: 'TF-IDF & Jaccard ranked',
              valueClass: 'text-[#0369A1]',
              barClass: 'bg-[#0369A1]',
              glare: 'cobalt' as const,
            },
            {
              label: 'Successfully Returned',
              value: returnedCount,
              note: 'Admin-verified handovers',
              valueClass: 'text-[#14532D]',
              barClass: 'bg-[#15803D]',
              glare: 'emerald' as const,
            },
          ].map((stat, idx) => (
            <ScrollReveal key={stat.label} delay={idx * 0.06}>
              <TiltCard3D
                maxTilt={5.5}
                glareTone={stat.glare}
                className="rounded-xl border border-[#D5E0D7] bg-white shadow-sm hover:border-[#15803D]/50 hover:shadow-md"
              >
                <div className={`h-1 w-full ${stat.barClass}`} />
                <div className="px-5 py-4">
                  <p className="text-xs font-semibold text-[#4A5D52]">{stat.label}</p>
                  <p
                    className={`mt-1 font-mono text-3xl font-extrabold tabular-nums ${stat.valueClass}`}
                  >
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-[#4A5D52]">{stat.note}</p>
                </div>
              </TiltCard3D>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Recently Reported Items */}
      <section aria-labelledby="recent-reports-heading">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#CBD7CE] pb-4">
            <div>
              <h2 id="recent-reports-heading" className="text-xl font-extrabold text-[#13221A]">
                Recently Reported Campus Items
              </h2>
              <p className="mt-1 text-sm text-[#4A5D52]">
                Public summaries exclude private identifying marks to protect rightful owners.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0369A1] hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Browse all {items.length} reports</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </ScrollReveal>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recentItems.map((item, idx) => {
            const bestMatch = matches.find(
              (m) => m.lostItem.id === item.id || m.foundItem.id === item.id
            );
            return (
              <ScrollReveal key={item.id} delay={(idx % 3) * 0.07} className="flex">
                <TiltCard3D
                  maxTilt={4.5}
                  glareTone={item.type === 'lost' ? 'coral' : 'emerald'}
                  className="group flex flex-1 flex-col rounded-xl border border-[#D5E0D7] bg-white p-4 shadow-sm hover:border-[#15803D]/55 hover:shadow-md"
                >
                  <ItemThumbnail
                    src={item.photoUrl}
                    alt={`${item.itemName} reported at ${item.location}`}
                    category={item.category}
                  />

                  <div className="relative z-10 mt-4 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-[#4A5D52]">
                      <span
                        className={`rounded px-1.5 py-0.5 font-bold ${
                          item.type === 'lost'
                            ? 'bg-[#FEF3C7] text-[#78350F]'
                            : 'bg-[#DCFCE7] text-[#14532D]'
                        }`}
                      >
                        {item.type === 'lost' ? 'Lost Item' : 'Found Item'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{item.status}</span>
                    </div>

                    <h3 className="mt-1.5 text-base font-bold text-[#13221A] transition-colors group-hover:text-[#15803D]">
                      {item.itemName}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D52] line-clamp-2">
                      {item.description}
                    </p>

                    <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#E3EAE4] text-xs text-[#4A5D52]">
                      <span className="truncate">
                        {item.location} · {item.dateOccurred}
                      </span>
                      {bestMatch && bestMatch.tier !== 'low' ? (
                        <button
                          type="button"
                          onClick={() => onSelectMatchForClaim(bestMatch)}
                          className="font-mono font-bold tabular-nums text-[#15803D] hover:text-[#0369A1] transition-colors whitespace-nowrap shrink-0"
                        >
                          {bestMatch.finalScore}% match
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectItemForClaim(item)}
                          className="font-semibold text-[#0369A1] hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
                        >
                          Submit claim
                        </button>
                      )}
                    </div>
                  </div>
                </TiltCard3D>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* How ReClaim Works */}
      <ScrollReveal>
        <section
          aria-labelledby="how-it-works-heading"
          className="rounded-2xl border border-[#D5E0D7] bg-white p-8 shadow-sm"
        >
          <div className="max-w-2xl">
            <h2 id="how-it-works-heading" className="text-xl font-extrabold text-[#13221A]">
              How ReClaim Matches &amp; Verifies Items
            </h2>
            <p className="mt-1.5 text-sm text-[#4A5D52]">
              Designed for campus reliability: rich text comparison drives matching, optional photos
              provide supporting evidence, and administrators verify every handover.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="border-t-2 border-[#D97706] pt-4">
              <p className="font-mono text-xs font-bold text-[#B45309]">01</p>
              <h3 className="mt-1.5 text-base font-bold text-[#13221A]">
                Detailed Textual Reporting
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D52]">
                Students describe lost or found items in natural language. Private identifying marks
                (like receipts inside a wallet or engraved initials) are stored separately and never
                shown publicly.
              </p>
            </div>
            <div className="border-t-2 border-[#0369A1] pt-4">
              <p className="font-mono text-xs font-bold text-[#0369A1]">02</p>
              <h3 className="mt-1.5 text-base font-bold text-[#13221A]">
                Weighted Text Matching Engine
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D52]">
                ReClaim tokenizes, normalizes synonyms, and scores Description (35%), Item Name
                (25%), Category (15%), Campus Location (15%), and Date Proximity (10%) via TF-IDF
                and Jaccard similarity.
              </p>
            </div>
            <div className="border-t-2 border-[#15803D] pt-4">
              <p className="font-mono text-xs font-bold text-[#15803D]">03</p>
              <h3 className="mt-1.5 text-base font-bold text-[#13221A]">
                Admin-Verified Ownership Handover
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D52]">
                Matching scores only suggest candidates — never auto-confirm ownership. Claimants
                answer private verification questions reviewed by campus administrators before
                release.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-[#E3EAE4] pt-4 text-xs text-[#4A5D52]">
            <FileSearch className="h-4 w-4 text-[#0369A1] shrink-0" aria-hidden="true" />
            <span>
              Optional photograph uploads extract local visual histograms as secondary support,
              never overriding the primary text matching score.
            </span>
          </div>
        </section>
      </ScrollReveal>
    </main>
  );
};
