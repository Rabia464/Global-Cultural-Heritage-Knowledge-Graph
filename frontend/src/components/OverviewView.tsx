import {
  Globe,
  Layers,
  Link2,
  GitBranch,
  Database,
  ArrowRight,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import type { CountryData, SummaryData } from '../types';
import {
  CATEGORY_HEX,
  formatCategory,
  formatContinent,
  formatNumber,
} from '../utils/format';

interface OverviewViewProps {
  summary: SummaryData;
  countries: CountryData[];
  onExploreCountry: (iso: string) => void;
  onExploreCategory: (category: string) => void;
  onExploreShared: () => void;
  onExploreLinked: () => void;
  onOpenGraph: (iso?: string) => void;
}

export function OverviewView({
  summary,
  countries,
  onExploreCountry,
  onExploreCategory,
  onExploreShared,
  onExploreLinked,
  onOpenGraph,
}: OverviewViewProps) {
  const maxCatCount = Math.max(...Object.values(summary.categoryCounts));
  const totalSports = summary.sportsVsNonSports.sports + summary.sportsVsNonSports.nonSports;
  const sportsPct = ((summary.sportsVsNonSports.sports / totalSports) * 100).toFixed(1);
  const nonSportsPct = ((summary.sportsVsNonSports.nonSports / totalSports) * 100).toFixed(1);

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-800 bg-gradient-to-br from-stone-900 via-stone-950 to-stone-900 p-8 md:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            OWL 2 Knowledge Graph · SCALE Cultural Data
          </div>
          <h1 className="font-serif-display text-4xl tracking-tight text-stone-50 md:text-5xl">
            Global Cultural Heritage Knowledge Graph
          </h1>
          <p className="mt-3 text-base leading-relaxed text-stone-300">
            Explore {formatNumber(summary.artifactCount)} cultural artifacts across{' '}
            {summary.countryCount} countries and {summary.categoryCount} cultural aspects,
            modeled with {formatNumber(summary.tripleCount)} RDF triples and linked to Wikidata,
            DBpedia, and GeoNames.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => onOpenGraph()}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-amber-400"
            >
              Launch Graph Explorer
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onExploreShared}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-700 bg-stone-900 px-4 py-2.5 text-sm font-medium text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              <GitBranch className="h-4 w-4 text-amber-400" />
              View {summary.sharedArtifactCount} Shared Artifacts
            </button>
            <button
              onClick={onExploreLinked}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-700 bg-stone-900 px-4 py-2.5 text-sm font-medium text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              <Link2 className="h-4 w-4 text-amber-400" />
              View {summary.linkedArtifactCount} Linked Artifacts
            </button>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard
          icon={<Database className="h-4 w-4 text-amber-400" />}
          label="RDF Triples"
          value={formatNumber(summary.tripleCount)}
          sub="cultural_data.ttl"
        />
        <StatCard
          icon={<Layers className="h-4 w-4 text-amber-400" />}
          label="Artifacts"
          value={formatNumber(summary.artifactCount)}
          sub={`${formatNumber(summary.nativeNameCount)} native names`}
        />
        <StatCard
          icon={<Globe className="h-4 w-4 text-amber-400" />}
          label="Countries"
          value={String(summary.countryCount)}
          sub={`${summary.continentCount} continents`}
        />
        <StatCard
          icon={<GitBranch className="h-4 w-4 text-amber-400" />}
          label="Shared Artifacts"
          value={String(summary.sharedArtifactCount)}
          sub="2+ countries"
          onClick={onExploreShared}
        />
        <StatCard
          icon={<Link2 className="h-4 w-4 text-amber-400" />}
          label="External Links"
          value={`${summary.linkedCountryCount} / ${summary.linkedArtifactCount}`}
          sub="countries / artifacts"
          onClick={onExploreLinked}
        />
        <StatCard
          icon={<Sparkles className="h-4 w-4 text-amber-400" />}
          label="Associations"
          value={formatNumber(summary.associationCount)}
          sub="artifact–country links"
        />
      </section>

      {/* Category & Continent Breakdown */}
      <section className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-6 lg:col-span-3">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-serif-display text-2xl text-stone-100">
                Cultural Categories
              </h2>
              <p className="text-xs text-stone-400">
                Click any category bar to filter the Artifact Explorer
              </p>
            </div>
            <span className="font-mono-code text-xs text-stone-400">
              7 CulturalCategory individuals
            </span>
          </div>
          <div className="space-y-3.5">
            {Object.entries(summary.categoryCounts)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, count]) => {
                const pct = Math.round((count / maxCatCount) * 100);
                return (
                  <button
                    key={cat}
                    onClick={() => onExploreCategory(cat)}
                    className="group block w-full text-left"
                  >
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-stone-200 transition group-hover:text-amber-300">
                        {formatCategory(cat)}
                      </span>
                      <span className="font-mono-code text-xs text-stone-400">
                        {formatNumber(count)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-800">
                      <div
                        className="h-full rounded-full transition-all duration-300 group-hover:brightness-110"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: CATEGORY_HEX[cat] ?? '#f59e0b',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 lg:col-span-2">
          {/* Continents */}
          <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-6">
            <h2 className="font-serif-display text-2xl text-stone-100">
              Geographic Coverage
            </h2>
            <p className="mb-4 text-xs text-stone-400">UN geoscheme continent mapping</p>
            <div className="grid grid-cols-2 gap-2.5">
              {Object.entries(summary.continentCounts)
                .sort((a, b) => b[1].artifacts - a[1].artifacts)
                .map(([cont, data]) => (
                  <div
                    key={cont}
                    className="rounded-xl border border-stone-800 bg-stone-950/70 p-3"
                  >
                    <div className="text-xs font-medium text-stone-200">
                      {formatContinent(cont)}
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-mono-code text-sm font-semibold text-amber-300">
                        {formatNumber(data.artifacts)}
                      </span>
                      <span className="text-[11px] text-stone-500">
                        {data.countries} {data.countries === 1 ? 'country' : 'countries'}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Sports vs Non-Sports (CQ12) */}
          <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl text-stone-100">
                Sports vs Non-Sports
              </h2>
              <span className="font-mono-code text-xs text-stone-400">CQ12</span>
            </div>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-stone-800">
              <div
                className="bg-orange-500"
                style={{ width: `${sportsPct}%` }}
                title={`Sports: ${formatNumber(summary.sportsVsNonSports.sports)}`}
              />
              <div
                className="bg-emerald-500"
                style={{ width: `${nonSportsPct}%` }}
                title={`Non-Sports: ${formatNumber(summary.sportsVsNonSports.nonSports)}`}
              />
            </div>
            <div className="mt-3 flex justify-between text-xs text-stone-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                Sports: <strong className="font-mono-code">{formatNumber(summary.sportsVsNonSports.sports)}</strong> ({sportsPct}%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Non-Sports: <strong className="font-mono-code">{formatNumber(summary.sportsVsNonSports.nonSports)}</strong> ({nonSportsPct}%)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Country Directory */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-3xl text-stone-100">
              Country Directory
            </h2>
            <p className="text-sm text-stone-400">
              All {countries.length} countries in the knowledge graph with Wikidata links
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {countries.map((c) => (
            <div
              key={c.iso}
              className="group flex flex-col justify-between rounded-xl border border-stone-800 bg-stone-900/50 p-4 transition hover:border-amber-500/40 hover:bg-stone-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code rounded-md bg-stone-800 px-2 py-0.5 text-xs font-semibold text-amber-300">
                    {c.iso}
                  </span>
                  <span className="text-xs text-stone-400">
                    {formatContinent(c.continent)}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-stone-100">
                  {c.name}
                </h3>
                <p className="font-mono-code mt-0.5 text-xs text-stone-400">
                  {formatNumber(c.artifactCount)} artifacts
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-stone-800/80 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onExploreCountry(c.iso)}
                    className="text-xs font-medium text-amber-300 hover:text-amber-200"
                  >
                    Browse items
                  </button>
                  <span className="text-stone-700">·</span>
                  <button
                    onClick={() => onOpenGraph(c.iso)}
                    className="text-xs font-medium text-stone-300 hover:text-stone-100"
                  >
                    Graph
                  </button>
                </div>
                {c.wikidataId && (
                  <a
                    href={`https://www.wikidata.org/wiki/${c.wikidataId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-code inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-amber-300"
                    title="Open Wikidata entity"
                  >
                    {c.wikidataId}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  onClick?: () => void;
}) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={`rounded-xl border border-stone-800 bg-stone-900/60 p-4 text-left ${
        onClick ? 'transition hover:border-amber-500/40 hover:bg-stone-900' : ''
      }`}
    >
      <div className="flex items-center gap-2 text-xs text-stone-400">
        {icon}
        <span>{label}</span>
      </div>
      <div className="font-mono-code mt-2 text-xl font-semibold text-stone-50">
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-stone-500">{sub}</div>
    </Wrapper>
  );
}
