import React, { useMemo, useState } from 'react';
import { Filter, Image as ImageIcon, PlusCircle, Search, SlidersHorizontal } from 'lucide-react';
import {
  CAMPUS_ZONES,
  CampusItem,
  CampusZoneId,
  ItemCategory,
  MatchResult,
  MatchingConfig,
} from '../types/reclaim';
import { ItemThumbnail } from './ItemThumbnail';
import { ScrollReveal } from './ScrollReveal';
import { TiltCard3D } from './TiltCard3D';
import { motion } from 'motion/react';

interface SearchMatchesViewProps {
  items: CampusItem[];
  matches: MatchResult[];
  categories: ItemCategory[];
  matchingConfig: MatchingConfig;
  initialZoneFilter: CampusZoneId | 'all';
  onClearZoneFilter: () => void;
  onSelectMatchForClaim: (match: MatchResult) => void;
  onSelectItemForClaim: (item: CampusItem) => void;
  onReportLost: () => void;
  onReportFound: () => void;
}

export const SearchMatchesView: React.FC<SearchMatchesViewProps> = ({
  items,
  matches,
  categories,
  matchingConfig,
  initialZoneFilter,
  onClearZoneFilter,
  onSelectMatchForClaim,
  onSelectItemForClaim,
  onReportLost,
  onReportFound,
}) => {
  const [activeTab, setActiveTab] = useState<'matches' | 'reports'>('matches');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState<CampusZoneId | 'all'>(initialZoneFilter);
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | 'high' | 'possible' | 'low'>('all');

  React.useEffect(() => {
    setZoneFilter(initialZoneFilter);
    if (initialZoneFilter !== 'all') {
      setActiveTab('reports');
    }
  }, [initialZoneFilter]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (tierFilter !== 'all' && m.tier !== tierFilter) return false;
      if (
        categoryFilter !== 'all' &&
        m.lostItem.category !== categoryFilter &&
        m.foundItem.category !== categoryFilter
      ) {
        return false;
      }
      if (
        zoneFilter !== 'all' &&
        m.lostItem.campusZone !== zoneFilter &&
        m.foundItem.campusZone !== zoneFilter
      ) {
        return false;
      }
      if (
        dateFilter &&
        m.lostItem.dateOccurred !== dateFilter &&
        m.foundItem.dateOccurred !== dateFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        m.lostItem.itemName,
        m.lostItem.description,
        m.lostItem.location,
        m.foundItem.itemName,
        m.foundItem.description,
        m.foundItem.location,
        m.breakdown.matchedKeywords.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [matches, searchQuery, categoryFilter, zoneFilter, dateFilter, tierFilter]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((i) => {
      if (i.status === 'archived') return false;
      if (typeFilter !== 'all' && i.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && i.category !== categoryFilter) return false;
      if (zoneFilter !== 'all' && i.campusZone !== zoneFilter) return false;
      if (dateFilter && i.dateOccurred !== dateFilter) return false;
      if (!q) return true;
      const hay = `${i.itemName} ${i.description} ${i.location} ${i.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, searchQuery, typeFilter, categoryFilter, zoneFilter, dateFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setZoneFilter('all');
    setTypeFilter('all');
    setDateFilter('');
    setTierFilter('all');
    onClearZoneFilter();
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Page Title & Mode Switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#CBD7CE] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#13221A]">
            Search &amp; Intelligent Match Results
          </h1>
          <p className="mt-1 text-sm text-[#4A5D52]">
            Weighted text engine: Description {matchingConfig.descriptionWeight}% · Name{' '}
            {matchingConfig.nameWeight}% · Category {matchingConfig.categoryWeight}% · Location{' '}
            {matchingConfig.locationWeight}% · Date {matchingConfig.dateWeight}%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-[#D5E0D7] bg-[#E3EAE4] p-1"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'matches'}
              onClick={() => setActiveTab('matches')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'matches'
                  ? 'bg-white text-[#13221A] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#13221A]'
              }`}
            >
              Intelligent Matches ({filteredMatches.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reports'}
              onClick={() => setActiveTab('reports')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'reports'
                  ? 'bg-white text-[#13221A] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#13221A]'
              }`}
            >
              All Reports ({filteredItems.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onReportLost}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#D97706]/20 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#B45309]"
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Report Lost</span>
          </button>
          <button
            type="button"
            onClick={onReportFound}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#15803D]/20 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#166534]"
          >
            <span>Report Found</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <section
        aria-label="Filter lost and found reports"
        className="rounded-xl border border-[#D5E0D7] bg-[#E3EAE4] p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label htmlFor="reclaim-search" className="block text-xs font-semibold text-[#13221A]">
              Keyword or Description
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#4A5D52]"
                aria-hidden="true"
              />
              <input
                id="reclaim-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g., leather wallet, football sticker, cracked…"
                className="w-full rounded-lg border border-[#CBD7CE] bg-white py-2 pl-9 pr-3 text-sm text-[#13221A] placeholder:text-[#4A5D52]/70 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold text-[#13221A]">
              Category
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-sm text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            >
              <option value="all">All categories</option>
              {categories
                .filter((c) => c.active)
                .map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-location" className="block text-xs font-semibold text-[#13221A]">
              Campus Building
            </label>
            <select
              id="filter-location"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as CampusZoneId | 'all')}
              className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-sm text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            >
              <option value="all">All locations</option>
              {CAMPUS_ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-date" className="block text-xs font-semibold text-[#13221A]">
              Date
            </label>
            <input
              id="filter-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-sm text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            />
          </div>

          {activeTab === 'matches' ? (
            <div>
              <label htmlFor="filter-tier" className="block text-xs font-semibold text-[#13221A]">
                Match Tier
              </label>
              <select
                id="filter-tier"
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value as typeof tierFilter)}
                className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-sm text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              >
                <option value="all">All tiers</option>
                <option value="high">High potential (≥{matchingConfig.highThreshold}%)</option>
                <option value="possible">Possible (≥{matchingConfig.possibleThreshold}%)</option>
                <option value="low">Low similarity</option>
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="filter-type" className="block text-xs font-semibold text-[#13221A]">
                Report Type
              </label>
              <select
                id="filter-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-sm text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              >
                <option value="all">Lost &amp; Found</option>
                <option value="lost">Lost items only</option>
                <option value="found">Found items only</option>
              </select>
            </div>
          )}
        </div>

        {(searchQuery ||
          categoryFilter !== 'all' ||
          zoneFilter !== 'all' ||
          dateFilter ||
          tierFilter !== 'all' ||
          typeFilter !== 'all') && (
          <div className="mt-3 flex items-center justify-between border-t border-[#CBD7CE] pt-2.5 text-xs text-[#4A5D52]">
            <span className="inline-flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
              Active filters applied
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#0369A1] hover:text-[#15803D] transition-colors"
            >
              Reset all filters
            </button>
          </div>
        )}
      </section>

      {/* Tab 1: Intelligent Text Matching Suggestions */}
      {activeTab === 'matches' && (
        <section aria-label="Intelligent match suggestions" className="space-y-4">
          {filteredMatches.length === 0 ? (
            <div className="rounded-xl border border-[#D5E0D7] bg-white p-10 text-center shadow-sm">
              <SlidersHorizontal className="mx-auto h-8 w-8 text-[#4A5D52]" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-[#13221A]">No matches for this filter</h2>
              <p className="mt-1 text-sm text-[#4A5D52]">
                Try clearing filters or submitting a detailed lost/found description to run new
                comparisons.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2 text-sm font-medium text-[#13221A] hover:bg-[#EAF0EB]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            filteredMatches.map((match, idx) => {
              const tierBadge =
                match.tier === 'high'
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : match.tier === 'possible'
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'bg-[#FFE4E6] text-[#881337]';

              const finalScoreTone =
                match.tier === 'high'
                  ? 'text-[#15803D]'
                  : match.tier === 'possible'
                  ? 'text-[#B45309]'
                  : 'text-[#BE123C]';

              return (
                <ScrollReveal key={match.id} delay={Math.min(idx * 0.05, 0.25)}>
                  <article className="rounded-xl border border-[#D5E0D7] bg-white p-5 shadow-sm transition-all duration-200 hover:border-[#15803D]/55 hover:shadow-md">
                    {/* Match Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3EAE4] pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`rounded px-2 py-0.5 font-bold ${tierBadge}`}>
                            {match.tierLabel}
                          </span>
                          <span className="text-[#CBD7CE]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#4A5D52]">
                            Primary Text Score:{' '}
                            <strong className="font-mono tabular-nums text-[#13221A]">
                              {match.textScore}%
                            </strong>
                          </span>
                          <span className="text-[#CBD7CE]" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#4A5D52]">
                            <ImageIcon className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                            {match.breakdown.visualSimilarityScore !== null
                              ? `Supporting Visual Similarity: ${match.breakdown.visualSimilarityScore}% (+${match.breakdown.visualBonusApplied} pts)`
                              : 'No photo pair (text-only matching)'}
                          </span>
                        </div>
                        <h2 className="mt-1.5 text-lg font-extrabold text-[#13221A]">
                          {match.lostItem.itemName} ↔ {match.foundItem.itemName}
                        </h2>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-[11px] font-medium text-[#4A5D52]">Final Score</p>
                          <p
                            className={`font-mono text-2xl font-extrabold tabular-nums ${finalScoreTone}`}
                          >
                            {match.finalScore}%
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectMatchForClaim(match)}
                          className="whitespace-nowrap shrink-0 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#15803D]/20 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#166534]"
                        >
                          Submit Ownership Claim
                        </button>
                      </div>
                    </div>

                    {/* Side-by-Side Lost vs Found Comparison */}
                    <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-[#B45309]">
                          Lost Report · {match.lostItem.location} · {match.lostItem.dateOccurred}
                        </p>
                        <p className="text-sm font-bold text-[#13221A]">
                          {match.lostItem.itemName}
                        </p>
                        <p className="text-sm leading-relaxed text-[#4A5D52]">
                          {match.lostItem.description}
                        </p>
                        <p className="text-xs text-[#4A5D52]">
                          Category: {match.lostItem.category} · Reported by{' '}
                          {match.lostItem.reporterName}
                        </p>
                      </div>

                      <div className="space-y-1.5 lg:border-l lg:border-[#E3EAE4] lg:pl-5">
                        <p className="text-xs font-bold text-[#15803D]">
                          Found Report · {match.foundItem.location} · {match.foundItem.dateOccurred}
                        </p>
                        <p className="text-sm font-bold text-[#13221A]">
                          {match.foundItem.itemName}
                        </p>
                        <p className="text-sm leading-relaxed text-[#4A5D52]">
                          {match.foundItem.description}
                        </p>
                        <p className="text-xs text-[#4A5D52]">
                          Category: {match.foundItem.category} · Logged by{' '}
                          {match.foundItem.reporterName}
                        </p>
                      </div>
                    </div>

                    {/* Weighted Breakdown Table */}
                    <div className="mt-4 border-t border-[#E3EAE4] pt-3.5">
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                        {[
                          {
                            label: 'Description',
                            score: match.breakdown.descriptionScore,
                            weight: matchingConfig.descriptionWeight,
                          },
                          {
                            label: 'Item Name',
                            score: match.breakdown.nameScore,
                            weight: matchingConfig.nameWeight,
                          },
                          {
                            label: 'Category',
                            score: match.breakdown.categoryScore,
                            weight: matchingConfig.categoryWeight,
                          },
                          {
                            label: 'Location',
                            score: match.breakdown.locationScore,
                            weight: matchingConfig.locationWeight,
                          },
                          {
                            label: 'Date',
                            score: match.breakdown.dateScore,
                            weight: matchingConfig.dateWeight,
                          },
                        ].map((metric) => {
                          const barFill =
                            metric.score >= 70
                              ? 'bg-[#15803D]'
                              : metric.score >= 45
                              ? 'bg-[#0369A1]'
                              : 'bg-[#D97706]';
                          return (
                            <div key={metric.label}>
                              <div className="flex items-baseline justify-between text-xs">
                                <span className="text-[#4A5D52]">
                                  {metric.label} ({metric.weight}%)
                                </span>
                                <span className="font-mono font-bold tabular-nums text-[#13221A]">
                                  {metric.score}%
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE5DE]">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                                  style={{
                                    width: `${metric.score}%`,
                                    transformOrigin: '0% 50%',
                                  }}
                                  className={`h-full rounded-full ${barFill}`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5D52]">
                        <span>
                          TF-IDF Cosine:{' '}
                          <strong className="font-mono tabular-nums text-[#13221A]">
                            {match.breakdown.tfidfCosineScore}%
                          </strong>{' '}
                          · Jaccard:{' '}
                          <strong className="font-mono tabular-nums text-[#13221A]">
                            {match.breakdown.jaccardScore}%
                          </strong>
                        </span>
                        {match.breakdown.matchedKeywords.length > 0 && (
                          <span>
                            Matched concepts:{' '}
                            <span className="font-mono font-semibold text-[#0369A1]">
                              {match.breakdown.matchedKeywords.join(', ')}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })
          )}
        </section>
      )}

      {/* Tab 2: All Campus Reports Grid */}
      {activeTab === 'reports' && (
        <section aria-label="All campus lost and found items">
          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-[#D5E0D7] bg-white p-10 text-center shadow-sm">
              <h2 className="text-base font-bold text-[#13221A]">
                No campus reports match your search
              </h2>
              <p className="mt-1 text-sm text-[#4A5D52]">
                Try broadening your keywords or resetting location and category filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2 text-sm font-medium text-[#13221A] hover:bg-[#EAF0EB]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item, idx) => {
                const topMatch = matches.find(
                  (m) => m.lostItem.id === item.id || m.foundItem.id === item.id
                );
                return (
                  <ScrollReveal key={item.id} delay={(idx % 3) * 0.06} className="flex">
                    <TiltCard3D
                      maxTilt={4.5}
                      glareTone={item.type === 'lost' ? 'coral' : 'emerald'}
                      className="group flex flex-1 flex-col rounded-xl border border-[#D5E0D7] bg-white p-4 shadow-sm hover:border-[#15803D]/55 hover:shadow-md"
                    >
                      <ItemThumbnail
                        src={item.photoUrl}
                        alt={`${item.itemName} at ${item.location}`}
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
                            {item.type === 'lost' ? 'Lost' : 'Found'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.status}</span>
                        </div>

                        <h2 className="mt-1.5 text-base font-bold text-[#13221A] group-hover:text-[#15803D] transition-colors">
                          {item.itemName}
                        </h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D52]">
                          {item.description}
                        </p>

                        <div className="mt-auto pt-4 border-t border-[#E3EAE4] flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#4A5D52] truncate">
                            {item.location} · {item.dateOccurred}
                          </span>
                          {topMatch && topMatch.tier !== 'low' ? (
                            <button
                              type="button"
                              onClick={() => onSelectMatchForClaim(topMatch)}
                              className="font-mono font-bold tabular-nums text-[#15803D] hover:text-[#0369A1] whitespace-nowrap shrink-0"
                            >
                              {topMatch.finalScore}% match
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectItemForClaim(item)}
                              className="font-semibold text-[#0369A1] hover:text-[#15803D] whitespace-nowrap shrink-0"
                            >
                              Claim / Verify
                            </button>
                          )}
                        </div>
                      </div>
                    </TiltCard3D>
                  </ScrollReveal>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
};
