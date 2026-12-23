import { useMemo, useState } from 'react';
import { Play, Copy, Check, Terminal, AlertCircle } from 'lucide-react';
import type { ArtifactData, CountryData, SparqlQueryItem } from '../types';
import { formatCategory, formatContinent } from '../utils/format';

interface SparqlViewProps {
  queries: SparqlQueryItem[];
  artifacts: ArtifactData[];
  countries: CountryData[];
  countriesByIso: Record<string, CountryData>;
}

interface QueryResult {
  columns: string[];
  rows: (string | number)[][];
  note?: string;
}

export function SparqlView({
  queries,
  artifacts,
  countries,
  countriesByIso,
}: SparqlViewProps) {
  const [selectedId, setSelectedId] = useState(queries[0]?.id ?? '');
  const [copied, setCopied] = useState(false);
  const [paramCountry, setParamCountry] = useState('Japan');
  const [paramContinent, setParamContinent] = useState('asia');
  const [result, setResult] = useState<QueryResult | null>(null);

  const selected = useMemo(
    () => queries.find((q) => q.id === selectedId) ?? queries[0],
    [queries, selectedId]
  );

  const handleCopy = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(selected.sparql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const runQuery = (q: SparqlQueryItem) => {
    const code = q.id.split('_')[0];
    if (code === 'CQ01') {
      const target = countries.find((c) => c.name === paramCountry);
      const rows = target
        ? artifacts
            .filter((a) => a.countries.includes(target.iso))
            .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
            .slice(0, 50)
            .map((a) => [formatCategory(a.category), a.name])
        : [];
      setResult({ columns: ['category', 'artifact'], rows, note: 'Limited to 50 rows (per CQ01).' });
    } else if (code === 'CQ02') {
      const rows = artifacts
        .filter((a) => a.category === 'cuisine')
        .flatMap((a) =>
          a.countries.map((iso) => [countriesByIso[iso]?.name ?? iso, a.name, a.nativeName ?? ''])
        )
        .slice(0, 100);
      setResult({
        columns: ['country', 'dish', 'nativeName'],
        rows,
        note: 'Limited to 100 rows (per CQ02).',
      });
    } else if (code === 'CQ03') {
      const target = countries.find((c) => c.name === paramCountry);
      const rows = target
        ? artifacts
            .filter((a) => a.category === 'holidays_and_festivals' && a.countries.includes(target.iso))
            .map((a) => [a.name, a.nativeName ?? ''])
        : [];
      setResult({
        columns: ['event', 'nativeName'],
        rows,
        note: `${rows.length} festivals/holidays found for ${paramCountry}.`,
      });
    } else if (code === 'CQ04') {
      const rows = countries.map((c) => [
        c.name,
        Object.keys(c.categoryCounts).length,
      ]);
      setResult({ columns: ['country', 'numCategories'], rows });
    } else if (code === 'CQ05') {
      const rows: (string | number)[][] = [];
      for (const c of countries) {
        for (const [cat, count] of Object.entries(c.categoryCounts)) {
          rows.push([c.name, formatCategory(cat), count]);
        }
      }
      rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[1]).localeCompare(String(b[1])));
      setResult({
        columns: ['country', 'category', 'count'],
        rows,
        note: `${rows.length} rows, totaling ${artifacts.reduce((s, a) => s + a.countries.length, 0).toLocaleString()} associations.`,
      });
    } else if (code === 'CQ06') {
      const rows = countries.map((c) => [
        c.name,
        c.categoryCounts['cuisine'] ?? 0,
        c.categoryCounts['sports_teams'] ?? 0,
      ]);
      setResult({ columns: ['country', 'cuisineCount', 'teamCount'], rows });
    } else if (code === 'CQ07') {
      const rows = artifacts
        .filter((a) => a.countries.length > 1)
        .sort((a, b) => b.countries.length - a.countries.length || a.name.localeCompare(b.name))
        .map((a) => [
          a.name,
          a.countries.length,
          a.countries.map((iso) => countriesByIso[iso]?.name ?? iso).join(', '),
        ]);
      setResult({
        columns: ['artifact', 'numCountries', 'countries'],
        rows,
        note: `${rows.length} multi-country artifacts.`,
      });
    } else if (code === 'CQ08') {
      const target = countries.find((c) => c.name === paramCountry);
      const rows = target
        ? artifacts
            .filter(
              (a) =>
                (a.category === 'sports_people' || a.category === 'sports_teams') &&
                a.countries.includes(target.iso)
            )
            .slice(0, 50)
            .map((a) => [a.rdfClass, a.name])
        : [];
      setResult({
        columns: ['type', 'name'],
        rows,
        note: `Limited to 50 rows for ${paramCountry}.`,
      });
    } else if (code === 'CQ09') {
      const rows = countries
        .filter((c) => c.continent === paramContinent)
        .map((c) => [c.name, c.artifactCount])
        .sort((a, b) => Number(b[1]) - Number(a[1]));
      setResult({
        columns: ['country', 'artifactCount'],
        rows,
        note: `${rows.length} countries in ${formatContinent(paramContinent)}.`,
      });
    } else if (code === 'CQ12') {
      const sports = artifacts.filter(
        (a) => a.rdfClass === 'Sportsperson' || a.rdfClass === 'SportsTeam'
      ).length;
      const nonSports = artifacts.length - sports;
      setResult({
        columns: ['group', 'count'],
        rows: [
          ['Sports (Sportsperson / SportsTeam)', sports],
          ['Non-Sports', nonSports],
        ],
      });
    } else if (code === 'CQ10') {
      setResult({
        columns: ['status', 'recorded_observation'],
        rows: [
          [
            'Federated Wikidata SERVICE',
            'Verified in GraphDB 11.5.3 & direct endpoint: returned 31 rows covering 29 distinct countries (South Africa appeared in 3 rows). Requires live network + Wikidata User-Agent.',
          ],
        ],
        note: 'See testing.md for full public endpoint execution record.',
      });
    } else if (code === 'CQ11') {
      setResult({
        columns: ['status', 'recorded_observation'],
        rows: [
          [
            'Federated DBpedia SERVICE',
            'Executed against DBpedia endpoint and GraphDB 11.5.3; returned 0 rows (DBpedia returned no abstract/comment for tested resources).',
          ],
        ],
        note: 'See testing.md for full public endpoint execution record.',
      });
    }
  };

  if (!selected) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl text-stone-50">
          SPARQL Competency Queries
        </h1>
        <p className="text-sm text-stone-400">
          Inspect all 12 competency queries from <code className="text-amber-300">sparql/sparql/</code> and run local queries directly against the exported knowledge graph.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Query List */}
        <div className="space-y-2 lg:col-span-4">
          {queries.map((q) => {
            const active = q.id === selected.id;
            return (
              <button
                key={q.id}
                onClick={() => {
                  setSelectedId(q.id);
                  setResult(null);
                }}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-amber-500/60 bg-amber-500/10'
                    : 'border-stone-800 bg-stone-900/50 hover:border-stone-700 hover:bg-stone-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-xs font-semibold text-amber-300">
                    {q.code}
                  </span>
                  {q.federated && (
                    <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                      SERVICE
                    </span>
                  )}
                  {q.directEndpoint && (
                    <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                      Direct
                    </span>
                  )}
                </div>
                <div className="mt-1 line-clamp-2 text-xs text-stone-200">{q.title}</div>
                <div className="font-mono-code mt-1 text-[10px] text-stone-500">{q.file}</div>
              </button>
            );
          })}
        </div>

        {/* Query Editor & Results */}
        <div className="space-y-4 lg:col-span-8">
          <div className="rounded-2xl border border-stone-800 bg-stone-900/60 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono-code text-xs text-amber-300">{selected.file}</span>
                <h2 className="mt-0.5 text-base font-semibold text-stone-100">
                  {selected.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-950 px-3 py-1.5 text-xs font-medium text-stone-200 hover:border-stone-600"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  onClick={() => runQuery(selected)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-400"
                >
                  <Play className="h-3.5 w-3.5" />
                  Run Query
                </button>
              </div>
            </div>

            {/* Parameter controls for parameterized CQs */}
            {['CQ01', 'CQ03', 'CQ08'].includes(selected.id.split('_')[0]) && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-stone-800 bg-stone-950/70 px-3 py-2 text-xs text-stone-300">
                <span>Country parameter:</span>
                <select
                  value={paramCountry}
                  onChange={(e) => setParamCountry(e.target.value)}
                  className="rounded border border-stone-700 bg-stone-900 px-2 py-1 text-xs text-stone-100"
                >
                  {countries.map((c) => (
                    <option key={c.iso} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selected.id.split('_')[0] === 'CQ09' && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-stone-800 bg-stone-950/70 px-3 py-2 text-xs text-stone-300">
                <span>Continent parameter:</span>
                <select
                  value={paramContinent}
                  onChange={(e) => setParamContinent(e.target.value)}
                  className="rounded border border-stone-700 bg-stone-900 px-2 py-1 text-xs text-stone-100"
                >
                  {['asia', 'europe', 'africa', 'north_america', 'south_america', 'oceania'].map(
                    (cont) => (
                      <option key={cont} value={cont}>
                        {formatContinent(cont)}
                      </option>
                    )
                  )}
                </select>
              </div>
            )}

            <pre className="font-mono-code overflow-x-auto rounded-xl border border-stone-800 bg-stone-950 p-4 text-xs leading-relaxed text-stone-300">
              {selected.sparql}
            </pre>
          </div>

          {/* Results */}
          {result && (
            <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-100">
                  <Terminal className="h-4 w-4 text-amber-400" />
                  Query Results ({result.rows.length} rows)
                </div>
                {result.note && (
                  <span className="inline-flex items-center gap-1 text-xs text-stone-400">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-400" />
                    {result.note}
                  </span>
                )}
              </div>
              <div className="max-h-96 overflow-auto rounded-xl border border-stone-800">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-stone-900 text-stone-400 uppercase">
                    <tr className="border-b border-stone-800">
                      {result.columns.map((col) => (
                        <th key={col} className="px-3.5 py-2.5 font-mono-code font-medium">
                          ?{col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800/70 bg-stone-950/60">
                    {result.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-stone-900/50">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3.5 py-2 text-stone-200">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
