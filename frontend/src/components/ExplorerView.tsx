import { useMemo, useState } from 'react';
import {
  Search,
  Filter,
  GitBranch,
  Link2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import type { ArtifactData, CountryData } from '../types';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  CONTINENT_LABELS,
  formatCategory,
  formatNumber,
} from '../utils/format';

export interface ExplorerFilters {
  search: string;
  continent: string;
  country: string;
  category: string;
  sharedOnly: boolean;
  linkedOnly: boolean;
}

interface ExplorerViewProps {
  artifacts: ArtifactData[];
  countries: CountryData[];
  countriesByIso: Record<string, CountryData>;
  filters: ExplorerFilters;
  onFiltersChange: (next: ExplorerFilters) => void;
  onSelectArtifact: (artifact: ArtifactData) => void;
}

const PAGE_SIZE = 50;

export function ExplorerView({
  artifacts,
  countries,
  countriesByIso,
  filters,
  onFiltersChange,
  onSelectArtifact,
}: ExplorerViewProps) {
  const [page, setPage] = useState(1);

  const updateFilters = (patch: Partial<ExplorerFilters>) => {
    setPage(1);
    onFiltersChange({ ...filters, ...patch });
  };

  const resetFilters = () => {
    setPage(1);
    onFiltersChange({
      search: '',
      continent: '',
      country: '',
      category: '',
      sharedOnly: false,
      linkedOnly: false,
    });
  };

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return artifacts.filter((a) => {
      if (filters.category && a.category !== filters.category) return false;
      if (filters.country && !a.countries.includes(filters.country)) return false;
      if (filters.continent) {
        const matchesCont = a.countries.some(
          (iso) => countriesByIso[iso]?.continent === filters.continent
        );
        if (!matchesCont) return false;
      }
      if (filters.sharedOnly && a.countries.length < 2) return false;
      if (filters.linkedOnly && !a.wikidataId && !(a.sameAs && a.sameAs.length > 0)) {
        return false;
      }
      if (q) {
        const inName = a.name.toLowerCase().includes(q);
        const inNative = a.nativeName?.toLowerCase().includes(q) ?? false;
        const inId = a.id.toLowerCase().includes(q);
        const inWikidata = a.wikidataId?.toLowerCase().includes(q) ?? false;
        if (!inName && !inNative && !inId && !inWikidata) return false;
      }
      return true;
    });
  }, [artifacts, filters, countriesByIso]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const hasActiveFilters =
    filters.search ||
    filters.continent ||
    filters.country ||
    filters.category ||
    filters.sharedOnly ||
    filters.linkedOnly;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl text-stone-50">Artifact Explorer</h1>
          <p className="text-sm text-stone-400">
            Search and filter across {formatNumber(artifacts.length)} cultural artifacts. Click any row to inspect its RDF triples and provenance.
          </p>
        </div>
        <div className="font-mono-code text-xs text-stone-400">
          Showing <span className="text-amber-300">{formatNumber(filtered.length)}</span> of{' '}
          {formatNumber(artifacts.length)}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-900/60 p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-500" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilters({ search: e.target.value })}
              placeholder="Search English name, native name, ID, or Wikidata Q-ID..."
              className="w-full rounded-xl border border-stone-800 bg-stone-950 py-2.5 pr-4 pl-10 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-500/60 focus:outline-none"
            />
          </div>

          <select
            value={filters.country}
            onChange={(e) => updateFilters({ country: e.target.value })}
            className="rounded-xl border border-stone-800 bg-stone-950 px-3 py-2.5 text-sm text-stone-200 focus:border-amber-500/60 focus:outline-none"
          >
            <option value="">All Countries ({countries.length})</option>
            {countries.map((c) => (
              <option key={c.iso} value={c.iso}>
                {c.name} ({c.iso})
              </option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(e) => updateFilters({ category: e.target.value })}
            className="rounded-xl border border-stone-800 bg-stone-950 px-3 py-2.5 text-sm text-stone-200 focus:border-amber-500/60 focus:outline-none"
          >
            <option value="">All Categories (7)</option>
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
              <Filter className="h-3.5 w-3.5" />
              Quick filters:
            </span>
            <select
              value={filters.continent}
              onChange={(e) => updateFilters({ continent: e.target.value })}
              className="rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-1.5 text-xs text-stone-300 focus:border-amber-500/60 focus:outline-none"
            >
              <option value="">All Continents</option>
              {Object.entries(CONTINENT_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            <button
              onClick={() => updateFilters({ sharedOnly: !filters.sharedOnly })}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                filters.sharedOnly
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-stone-800 bg-stone-950 text-stone-300 hover:border-stone-700'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Shared (2+ countries)
            </button>

            <button
              onClick={() => updateFilters({ linkedOnly: !filters.linkedOnly })}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                filters.linkedOnly
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-stone-800 bg-stone-950 text-stone-300 hover:border-stone-700'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Has Wikidata / DBpedia
            </button>
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-hidden rounded-2xl border border-stone-800 bg-stone-900/40">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-800 bg-stone-900/80 text-xs font-semibold tracking-wider text-stone-400 uppercase">
                <th className="px-4 py-3">Artifact</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">OWL Class</th>
                <th className="px-4 py-3">Countries</th>
                <th className="px-4 py-3">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/70">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-stone-400">
                    No artifacts match your current filters.
                  </td>
                </tr>
              ) : (
                pageItems.map((a) => {
                  const badgeClass =
                    CATEGORY_COLORS[a.category] ??
                    'bg-stone-800 text-stone-300 border-stone-700';
                  return (
                    <tr
                      key={a.id}
                      onClick={() => onSelectArtifact(a)}
                      className="cursor-pointer transition hover:bg-stone-800/50"
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-stone-100 capitalize">{a.name}</div>
                        {a.nativeName && (
                          <div className="text-xs text-stone-400">{a.nativeName}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
                        >
                          {formatCategory(a.category)}
                        </span>
                      </td>
                      <td className="font-mono-code px-4 py-3 text-xs text-stone-300">
                        {a.rdfClass}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {a.countries.map((iso) => (
                            <span
                              key={iso}
                              className="font-mono-code rounded bg-stone-800 px-1.5 py-0.5 text-xs text-stone-200"
                              title={countriesByIso[iso]?.name ?? iso}
                            >
                              {iso}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {a.wikidataId ? (
                          <span className="font-mono-code inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300">
                            <Link2 className="h-3 w-3" />
                            {a.wikidataId}
                          </span>
                        ) : (
                          <span className="font-mono-code text-xs text-stone-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-stone-800 bg-stone-900/60 px-4 py-3 text-xs text-stone-400">
          <span>
            Page <strong className="text-stone-200">{safePage}</strong> of{' '}
            <strong className="text-stone-200">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-1.5 text-stone-300 transition hover:border-stone-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-1.5 text-stone-300 transition hover:border-stone-700 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
