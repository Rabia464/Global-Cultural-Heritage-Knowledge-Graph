import { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, GitBranch, Globe } from 'lucide-react';
import type { ArtifactData, CountryData } from '../types';
import { CATEGORY_HEX, formatCategory, formatContinent } from '../utils/format';

interface GraphViewProps {
  artifacts: ArtifactData[];
  countries: CountryData[];
  countriesByIso: Record<string, CountryData>;
  selectedCountryIso: string;
  onSelectCountryIso: (iso: string) => void;
  onSelectArtifact: (artifact: ArtifactData) => void;
}

interface GraphNode {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  kind: 'country' | 'continent' | 'category' | 'artifact' | 'external';
  artifact?: ArtifactData;
}

interface GraphEdge {
  from: string;
  to: string;
  label: string;
  color?: string;
}

export function GraphView({
  artifacts,
  countries,
  countriesByIso,
  selectedCountryIso,
  onSelectCountryIso,
  onSelectArtifact,
}: GraphViewProps) {
  const [mode, setMode] = useState<'country' | 'shared'>('country');
  const [itemsPerCat, setItemsPerCat] = useState(3);
  const [zoom, setZoom] = useState(1);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    const cx = 480;
    const cy = 340;
    const nodeList: GraphNode[] = [];
    const edgeList: GraphEdge[] = [];

    if (mode === 'country') {
      const country = countriesByIso[selectedCountryIso] ?? countries[0];
      if (!country) return { nodes: [], edges: [] };

      nodeList.push({
        id: `c_${country.iso}`,
        label: country.name,
        sublabel: `ch:country_${country.iso}`,
        x: cx,
        y: cy,
        radius: 34,
        color: '#f59e0b',
        kind: 'country',
      });

      // Continent node at top
      nodeList.push({
        id: `cont_${country.continent}`,
        label: formatContinent(country.continent),
        sublabel: `ch:continent_${country.continent}`,
        x: cx,
        y: cy - 230,
        radius: 22,
        color: '#38bdf8',
        kind: 'continent',
      });
      edgeList.push({
        from: `c_${country.iso}`,
        to: `cont_${country.continent}`,
        label: 'partOfContinent',
      });

      // Wikidata node if available
      if (country.wikidataId) {
        nodeList.push({
          id: `wd_${country.iso}`,
          label: `Wikidata ${country.wikidataId}`,
          sublabel: 'owl:sameAs',
          x: cx + 220,
          y: cy - 210,
          radius: 18,
          color: '#a855f7',
          kind: 'external',
        });
        edgeList.push({
          from: `c_${country.iso}`,
          to: `wd_${country.iso}`,
          label: 'owl:sameAs',
        });
      }

      const cats = Object.keys(country.categoryCounts);
      const catRadius = 145;
      const artRadius = 285;

      cats.forEach((cat, idx) => {
        const angle = (idx / cats.length) * Math.PI * 2 + Math.PI / 7;
        const catX = cx + Math.cos(angle) * catRadius;
        const catY = cy + Math.sin(angle) * catRadius;
        const catId = `cat_${cat}`;
        const color = CATEGORY_HEX[cat] ?? '#f59e0b';

        nodeList.push({
          id: catId,
          label: formatCategory(cat),
          sublabel: `${country.categoryCounts[cat]} items`,
          x: catX,
          y: catY,
          radius: 22,
          color,
          kind: 'category',
        });
        edgeList.push({
          from: catId,
          to: `c_${country.iso}`,
          label: 'category',
          color,
        });

        // Pick sample artifacts (prioritize ones with wikidataId)
        const matching = artifacts
          .filter((a) => a.category === cat && a.countries.includes(country.iso))
          .sort((a, b) => (b.wikidataId ? 1 : 0) - (a.wikidataId ? 1 : 0))
          .slice(0, itemsPerCat);

        const spread = 0.28;
        matching.forEach((art, aIdx) => {
          const offset =
            matching.length === 1
              ? 0
              : (aIdx - (matching.length - 1) / 2) * (spread / Math.max(1, matching.length - 1)) * 2;
          const aAngle = angle + offset;
          const ax = cx + Math.cos(aAngle) * artRadius;
          const ay = cy + Math.sin(aAngle) * artRadius;
          const aid = `art_${art.id}`;

          nodeList.push({
            id: aid,
            label: art.name.length > 22 ? art.name.slice(0, 20) + '…' : art.name,
            sublabel: art.wikidataId ? `ch:${art.rdfClass} · ${art.wikidataId}` : `ch:${art.rdfClass}`,
            x: ax,
            y: ay,
            radius: 13,
            color,
            kind: 'artifact',
            artifact: art,
          });
          edgeList.push({
            from: aid,
            to: catId,
            label: art.subprop ?? 'associatedWithCountry',
            color,
          });
        });
      });
    } else {
      // Shared Multi-Country Artifacts view (top 12 shared artifacts + their countries)
      const shared = artifacts.filter((a) => a.countries.length > 1).slice(0, 12);
      const involvedIsos = Array.from(new Set(shared.flatMap((a) => a.countries)));

      involvedIsos.forEach((iso, idx) => {
        const angle = (idx / involvedIsos.length) * Math.PI * 2;
        const r = 275;
        nodeList.push({
          id: `c_${iso}`,
          label: countriesByIso[iso]?.name ?? iso,
          sublabel: `ch:country_${iso}`,
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r,
          radius: 22,
          color: '#f59e0b',
          kind: 'country',
        });
      });

      shared.forEach((art, idx) => {
        const angle = (idx / shared.length) * Math.PI * 2 + 0.15;
        const r = 125;
        const aid = `art_${art.id}`;
        const color = CATEGORY_HEX[art.category] ?? '#10b981';
        nodeList.push({
          id: aid,
          label: art.name,
          sublabel: `SharedArtifact (${art.countries.length} countries)`,
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r,
          radius: 16,
          color,
          kind: 'artifact',
          artifact: art,
        });
        art.countries.forEach((iso) => {
          edgeList.push({
            from: aid,
            to: `c_${iso}`,
            label: 'associatedWithCountry',
            color,
          });
        });
      });
    }

    return { nodes: nodeList, edges: edgeList };
  }, [mode, selectedCountryIso, countries, countriesByIso, artifacts, itemsPerCat]);

  const nodesById = useMemo(() => {
    const map: Record<string, GraphNode> = {};
    for (const n of nodes) map[n.id] = n;
    return map;
  }, [nodes]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl text-stone-50">
            Interactive Knowledge Graph
          </h1>
          <p className="text-sm text-stone-400">
            Explore country-centered subgraphs or cross-country shared artifacts. Click any artifact node to inspect its RDF triples.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMode('country')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              mode === 'country'
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-stone-800 bg-stone-900 text-stone-300 hover:border-stone-700'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Country Subgraph
          </button>
          <button
            onClick={() => setMode('shared')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              mode === 'shared'
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-stone-800 bg-stone-900 text-stone-300 hover:border-stone-700'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            Shared Artifacts Network
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-4">
          {mode === 'country' && (
            <>
              <label className="flex items-center gap-2 text-xs text-stone-300">
                <span>Country:</span>
                <select
                  value={selectedCountryIso}
                  onChange={(e) => onSelectCountryIso(e.target.value)}
                  className="rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-stone-100 focus:border-amber-500 focus:outline-none"
                >
                  {countries.map((c) => (
                    <option key={c.iso} value={c.iso}>
                      {c.name} ({c.iso})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs text-stone-300">
                <span>Artifacts / category:</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={itemsPerCat}
                  onChange={(e) => setItemsPerCat(Number(e.target.value))}
                  className="accent-amber-500"
                />
                <span className="font-mono-code text-amber-300">{itemsPerCat}</span>
              </label>
            </>
          )}
          {mode === 'shared' && (
            <span className="text-xs text-stone-300">
              Showing 12 multi-country <code className="text-amber-300">ch:SharedArtifact</code> nodes bridged across their associated countries.
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
            className="rounded-lg border border-stone-800 bg-stone-950 p-1.5 text-stone-300 hover:border-stone-700"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="font-mono-code w-12 text-center text-xs text-stone-400">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
            className="rounded-lg border border-stone-800 bg-stone-950 p-1.5 text-stone-300 hover:border-stone-700"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            onClick={() => setZoom(1)}
            className="rounded-lg border border-stone-800 bg-stone-950 p-1.5 text-stone-300 hover:border-stone-700"
            title="Reset zoom"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-stone-800 bg-stone-950">
        <svg
          viewBox="0 0 960 680"
          className="h-[620px] w-full select-none"
        >
          <defs>
            <radialGradient id="bgGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#0c0a09" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="960" height="680" fill="url(#bgGlow)" />

          <g transform={`translate(480, 340) scale(${zoom}) translate(-480, -340)`}>
            {/* Edges */}
            {edges.map((edge, idx) => {
              const a = nodesById[edge.from];
              const b = nodesById[edge.to];
              if (!a || !b) return null;
              const isHighlighted =
                hoveredNode === edge.from || hoveredNode === edge.to;
              return (
                <line
                  key={idx}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={edge.color ?? '#57534e'}
                  strokeWidth={isHighlighted ? 2 : 1}
                  strokeOpacity={hoveredNode ? (isHighlighted ? 0.9 : 0.15) : 0.4}
                />
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const isHovered = hoveredNode === node.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => {
                    if (node.artifact) onSelectArtifact(node.artifact);
                  }}
                  className={node.artifact ? 'cursor-pointer' : 'cursor-default'}
                >
                  <circle
                    r={node.radius + (isHovered ? 3 : 0)}
                    fill={node.color}
                    fillOpacity={node.kind === 'artifact' ? 0.22 : 0.28}
                    stroke={node.color}
                    strokeWidth={isHovered ? 2.5 : 1.5}
                  />
                  <text
                    y={node.radius + 14}
                    textAnchor="middle"
                    className="fill-stone-200 text-[11px] font-medium"
                  >
                    {node.label}
                  </text>
                  {isHovered && node.sublabel && (
                    <text
                      y={node.radius + 27}
                      textAnchor="middle"
                      className="font-mono-code fill-amber-300 text-[10px]"
                    >
                      {node.sublabel}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 border-t border-stone-800 bg-stone-900/70 px-4 py-2.5 text-xs text-stone-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Country
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Continent
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />
            Wikidata (owl:sameAs)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            CulturalArtifact (click node to inspect)
          </span>
        </div>
      </div>
    </div>
  );
}
