import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Search,
  Share2,
  TerminalSquare,
  BookOpen,
  PlayCircle,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import type {
  ArtifactData,
  CountryData,
  OntologyData,
  SparqlQueryItem,
  SummaryData,
  TabId,
} from './types';
import { OverviewView } from './components/OverviewView';
import { ExplorerView, type ExplorerFilters } from './components/ExplorerView';
import { GraphView } from './components/GraphView';
import { SparqlView } from './components/SparqlView';
import { OntologyView } from './components/OntologyView';
import { ExplainerVideoView } from './components/ExplainerVideoView';
import { ArtifactDrawer } from './components/ArtifactDrawer';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'explainer', label: 'Video Explainer', icon: PlayCircle },
  { id: 'explorer', label: 'Explorer', icon: Search },
  { id: 'graph', label: 'Graph', icon: Share2 },
  { id: 'sparql', label: 'SPARQL', icon: TerminalSquare },
  { id: 'ontology', label: 'Ontology', icon: BookOpen },
];

export default function App() {
  const [tab, setTab] = useState<TabId>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [countries, setCountries] = useState<CountryData[]>([]);
  const [artifacts, setArtifacts] = useState<ArtifactData[]>([]);
  const [ontology, setOntology] = useState<OntologyData | null>(null);
  const [queries, setQueries] = useState<SparqlQueryItem[]>([]);

  const [selectedArtifact, setSelectedArtifact] = useState<ArtifactData | null>(null);
  const [graphCountryIso, setGraphCountryIso] = useState<string>('JP');
  const [filters, setFilters] = useState<ExplorerFilters>({
    search: '',
    continent: '',
    country: '',
    category: '',
    sharedOnly: false,
    linkedOnly: false,
  });

  useEffect(() => {
    async function loadData() {
      try {
        const [sumRes, cntRes, artRes, ontRes, qryRes] = await Promise.all([
          fetch('/data/summary.json'),
          fetch('/data/countries.json'),
          fetch('/data/artifacts.json'),
          fetch('/data/ontology.json'),
          fetch('/data/queries.json'),
        ]);
        if (!sumRes.ok || !cntRes.ok || !artRes.ok || !ontRes.ok || !qryRes.ok) {
          throw new Error('Failed to load exported knowledge graph JSON files.');
        }
        const [sumData, cntData, artData, ontData, qryData] = await Promise.all([
          sumRes.json(),
          cntRes.json(),
          artRes.json(),
          ontRes.json(),
          qryRes.json(),
        ]);
        setSummary(sumData);
        setCountries(cntData);
        setArtifacts(artData);
        setOntology(ontData);
        setQueries(qryData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error loading data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const countriesByIso = useMemo(() => {
    const map: Record<string, CountryData> = {};
    for (const c of countries) map[c.iso] = c;
    return map;
  }, [countries]);

  const navigateToExplorer = (patch: Partial<ExplorerFilters>) => {
    setFilters({
      search: '',
      continent: '',
      country: '',
      category: '',
      sharedOnly: false,
      linkedOnly: false,
      ...patch,
    });
    setTab('explorer');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-stone-950 text-stone-300">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        <p className="text-sm">Loading Cultural Heritage Knowledge Graph (190,240 triples)...</p>
      </div>
    );
  }

  if (error || !summary || !ontology) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-stone-950 p-6 text-center text-stone-300">
        <AlertTriangle className="h-8 w-8 text-rose-400" />
        <h1 className="font-serif-display text-2xl text-stone-100">Unable to load graph data</h1>
        <p className="max-w-md text-sm text-stone-400">{error}</p>
        <p className="font-mono-code text-xs text-stone-500">
          Run: python3 python/export_frontend_data.py
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-800/80 bg-stone-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            onClick={() => setTab('overview')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300">
              <Share2 className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-stone-100">
                Cultural Heritage KG
              </div>
              <div className="font-mono-code text-[10px] text-stone-400">
                {summary.artifactCount.toLocaleString()} artifacts · {summary.countryCount} countries
              </div>
            </div>
          </button>

          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-800 bg-stone-900/70 p-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-amber-500 text-stone-950 shadow-xs'
                      : 'text-stone-300 hover:bg-stone-800/80 hover:text-stone-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {tab === 'overview' && (
          <OverviewView
            summary={summary}
            countries={countries}
            onExploreCountry={(iso) => navigateToExplorer({ country: iso })}
            onExploreCategory={(category) => navigateToExplorer({ category })}
            onExploreShared={() => navigateToExplorer({ sharedOnly: true })}
            onExploreLinked={() => navigateToExplorer({ linkedOnly: true })}
            onOpenGraph={(iso) => {
              if (iso) setGraphCountryIso(iso);
              setTab('graph');
            }}
          />
        )}

        {tab === 'explorer' && (
          <ExplorerView
            artifacts={artifacts}
            countries={countries}
            countriesByIso={countriesByIso}
            filters={filters}
            onFiltersChange={setFilters}
            onSelectArtifact={setSelectedArtifact}
          />
        )}

        {tab === 'graph' && (
          <GraphView
            artifacts={artifacts}
            countries={countries}
            countriesByIso={countriesByIso}
            selectedCountryIso={graphCountryIso}
            onSelectCountryIso={setGraphCountryIso}
            onSelectArtifact={setSelectedArtifact}
          />
        )}

        {tab === 'sparql' && (
          <SparqlView
            queries={queries}
            artifacts={artifacts}
            countries={countries}
            countriesByIso={countriesByIso}
          />
        )}

        {tab === 'ontology' && <OntologyView ontology={ontology} />}

        {tab === 'explainer' && <ExplainerVideoView />}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-stone-800/80 py-6 text-center text-xs text-stone-500">
        Global Cultural Heritage Knowledge Graph · AI311 Knowledge Representation and Problem Solving · Data source: Google Research SCALE (Apache-2.0)
      </footer>

      {/* Artifact Detail Drawer */}
      <ArtifactDrawer
        artifact={selectedArtifact}
        countriesByIso={countriesByIso}
        onClose={() => setSelectedArtifact(null)}
        onSelectCountry={(iso) => navigateToExplorer({ country: iso })}
      />
    </div>
  );
}
