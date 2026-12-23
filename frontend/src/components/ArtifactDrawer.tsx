import { X, ExternalLink, Globe, Database, Tag, GitBranch } from 'lucide-react';
import type { ArtifactData, CountryData } from '../types';
import { CATEGORY_COLORS, formatCategory } from '../utils/format';

interface ArtifactDrawerProps {
  artifact: ArtifactData | null;
  countriesByIso: Record<string, CountryData>;
  onClose: () => void;
  onSelectCountry: (iso: string) => void;
}

export function ArtifactDrawer({
  artifact,
  countriesByIso,
  onClose,
  onSelectCountry,
}: ArtifactDrawerProps) {
  if (!artifact) return null;

  const badgeClass =
    CATEGORY_COLORS[artifact.category] ?? 'bg-stone-800 text-stone-300 border-stone-700';

  const sourceRefs = artifact.sourceRef ? artifact.sourceRef.split('; ') : [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative h-full w-full max-w-xl overflow-y-auto border-l border-stone-800 bg-stone-950 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
              >
                {formatCategory(artifact.category)}
              </span>
              <span className="font-mono-code rounded-md border border-stone-700 bg-stone-900 px-2 py-0.5 text-xs text-stone-300">
                ch:{artifact.rdfClass}
              </span>
              {artifact.countries.length > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                  <GitBranch className="h-3 w-3" />
                  Shared ({artifact.countries.length} countries)
                </span>
              )}
            </div>
            <h2 className="font-serif-display text-3xl text-stone-50 capitalize">
              {artifact.name}
            </h2>
            {artifact.nativeName && (
              <p className="mt-1 text-base text-amber-300/90">{artifact.nativeName}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-stone-800 bg-stone-900 p-2 text-stone-400 transition hover:border-stone-700 hover:text-stone-100"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Associated Countries */}
          <section>
            <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-stone-400 uppercase">
              <Globe className="h-3.5 w-3.5 text-amber-400" />
              Associated Countries
            </h3>
            <div className="flex flex-wrap gap-2">
              {artifact.countries.map((iso) => {
                const country = countriesByIso[iso];
                return (
                  <button
                    key={iso}
                    onClick={() => {
                      onSelectCountry(iso);
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-stone-800 bg-stone-900/80 px-3 py-1.5 text-sm text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200"
                  >
                    <span className="font-mono-code text-xs text-amber-400">{iso}</span>
                    <span>{country?.name ?? iso}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* External Links */}
          {(artifact.wikidataId || (artifact.sameAs && artifact.sameAs.length > 0)) && (
            <section>
              <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-stone-400 uppercase">
                <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
                Linked Open Data (owl:sameAs)
              </h3>
              <div className="space-y-2">
                {artifact.wikidataId && (
                  <div className="flex items-center justify-between rounded-lg border border-stone-800 bg-stone-900/60 px-3 py-2 text-sm">
                    <span className="text-stone-400">Wikidata ID</span>
                    <a
                      href={`https://www.wikidata.org/wiki/${artifact.wikidataId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-code inline-flex items-center gap-1.5 text-amber-300 hover:underline"
                    >
                      {artifact.wikidataId}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
                {artifact.sameAs?.map((uri) => (
                  <a
                    key={uri}
                    href={uri}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-code flex items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-900/60 px-3 py-2 text-xs text-stone-300 transition hover:border-amber-500/40 hover:text-amber-200"
                  >
                    <span className="truncate">{uri}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* RDF Triples Preview */}
          <section>
            <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-stone-400 uppercase">
              <Tag className="h-3.5 w-3.5 text-amber-400" />
              RDF Representation (Turtle)
            </h3>
            <pre className="font-mono-code overflow-x-auto rounded-xl border border-stone-800 bg-stone-900/90 p-4 text-xs leading-relaxed text-stone-300">
{`ch:${artifact.id} a ch:${artifact.rdfClass} ;
  ch:artifactName "${artifact.name}"^^xsd:string ;${
    artifact.nativeName ? `\n  ch:nativeName "${artifact.nativeName}"^^xsd:string ;` : ''
  }
  ch:belongsToCategory ch:cat_${artifact.category} ;
  ch:associatedWithCountry ${artifact.countries.map((c) => `ch:country_${c}`).join(', ')} ${
    artifact.subprop
      ? `;\n  ch:${artifact.subprop} ${artifact.countries.map((c) => `ch:country_${c}`).join(', ')} `
      : ''
  }.${
    artifact.wikidataId
      ? `\n\nch:${artifact.id} ch:wikidataId "${artifact.wikidataId}"^^xsd:string .`
      : ''
  }`}
            </pre>
          </section>

          {/* Source Provenance */}
          {sourceRefs.length > 0 && (
            <section>
              <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-stone-400 uppercase">
                <Database className="h-3.5 w-3.5 text-amber-400" />
                Source Provenance (ch:SourceRecord)
              </h3>
              <div className="space-y-1.5 rounded-xl border border-stone-800 bg-stone-900/50 p-3.5">
                {sourceRefs.map((ref, idx) => (
                  <div
                    key={idx}
                    className="font-mono-code text-xs text-stone-300"
                  >
                    {ref}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
