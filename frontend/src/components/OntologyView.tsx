import { CheckCircle2, Box, ArrowRightLeft, Hash } from 'lucide-react';
import type { OntologyData } from '../types';

interface OntologyViewProps {
  ontology: OntologyData;
}

const HERMIT_COUNTS = [
  { cls: 'FestivalOrHoliday', expected: 2, observed: 2 },
  { cls: 'ClothingItem', expected: 2, observed: 2 },
  { cls: 'SportsArtifact', expected: 5, observed: 5 },
  { cls: 'NonSportsArtifact', expected: 10, observed: 10 },
  { cls: 'AsianArtifact', expected: 11, observed: 11 },
  { cls: 'SharedArtifact', expected: 2, observed: 2 },
];

export function OntologyView({ ontology }: OntologyViewProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif-display text-3xl text-stone-50">
          OWL 2 Ontology & Verification
        </h1>
        <p className="mt-1 text-sm text-stone-400">
          Schema parsed from <code className="text-amber-300">ontology/cultural_heritage_tbox.owl</code> · Namespace:{' '}
          <code className="text-stone-300">{ontology.namespace}</code>
        </p>
      </div>

      {/* Summary Badges */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
          <div className="flex items-center gap-2 text-xs text-stone-400">
            <Box className="h-4 w-4 text-amber-400" />
            Named Classes
          </div>
          <div className="font-mono-code mt-2 text-2xl font-semibold text-stone-50">
            {ontology.classes.length}
          </div>
        </div>
        <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
          <div className="flex items-center gap-2 text-xs text-stone-400">
            <ArrowRightLeft className="h-4 w-4 text-amber-400" />
            Object Properties
          </div>
          <div className="font-mono-code mt-2 text-2xl font-semibold text-stone-50">
            {ontology.objectProperties.length}
          </div>
        </div>
        <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
          <div className="flex items-center gap-2 text-xs text-stone-400">
            <Hash className="h-4 w-4 text-amber-400" />
            Datatype Properties
          </div>
          <div className="font-mono-code mt-2 text-2xl font-semibold text-stone-50">
            {ontology.datatypeProperties.length}
          </div>
        </div>
      </div>

      {/* Classes */}
      <section className="rounded-2xl border border-stone-800 bg-stone-900/40 p-6">
        <h2 className="font-serif-display mb-4 text-2xl text-stone-100">
          OWL Classes ({ontology.classes.length})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ontology.classes.map((cls) => (
            <div
              key={cls.id}
              className="rounded-xl border border-stone-800 bg-stone-950/70 p-3.5"
            >
              <div className="font-mono-code text-sm font-semibold text-amber-300">
                ch:{cls.id}
              </div>
              {cls.subClassOf.length > 0 && (
                <div className="mt-1 text-xs text-stone-400">
                  rdfs:subClassOf{' '}
                  <span className="font-mono-code text-stone-200">
                    {cls.subClassOf.map((p) => `ch:${p}`).join(', ')}
                  </span>
                </div>
              )}
              {cls.comment && (
                <p className="mt-1.5 text-xs leading-relaxed text-stone-400">{cls.comment}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Properties */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-800 bg-stone-900/40 p-6">
          <h2 className="font-serif-display mb-4 text-2xl text-stone-100">
            Object Properties ({ontology.objectProperties.length})
          </h2>
          <div className="space-y-2.5">
            {ontology.objectProperties.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-stone-800 bg-stone-950/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-code text-sm font-semibold text-amber-300">
                    ch:{p.id}
                  </span>
                  <div className="flex gap-1.5">
                    {p.functional && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                        Functional
                      </span>
                    )}
                    {p.inverseFunctional && (
                      <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                        InverseFunctional
                      </span>
                    )}
                  </div>
                </div>
                <div className="font-mono-code mt-1.5 text-xs text-stone-400">
                  {p.domain.length > 0 ? p.domain.join(', ') : 'owl:Thing'} →{' '}
                  {p.range.length > 0 ? p.range.join(', ') : 'owl:Thing'}
                </div>
                {p.subPropertyOf.length > 0 && (
                  <div className="mt-1 text-xs text-stone-500">
                    subPropertyOf: <code className="text-stone-300">{p.subPropertyOf.join(', ')}</code>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-800 bg-stone-900/40 p-6">
            <h2 className="font-serif-display mb-4 text-2xl text-stone-100">
              Datatype Properties ({ontology.datatypeProperties.length})
            </h2>
            <div className="space-y-2.5">
              {ontology.datatypeProperties.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-stone-800 bg-stone-950/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code text-sm font-semibold text-amber-300">
                      ch:{p.id}
                    </span>
                    {p.functional && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                        Functional
                      </span>
                    )}
                  </div>
                  <div className="font-mono-code mt-1 text-xs text-stone-400">
                    {p.domain.join(', ') || 'owl:Thing'} →{' '}
                    {p.range.map((r) => `xsd:${r}`).join(', ') || 'rdfs:Literal'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* HermiT Reasoning Verification */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-6">
            <div className="mb-3 flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="font-serif-display text-2xl text-stone-100">
                HermiT Reasoning Record
              </h2>
            </div>
            <p className="mb-4 text-xs text-stone-300">
              Verified via Owlready2 & HermiT on <code className="text-amber-300">cultural_heritage_with_individuals.owl</code> and negative tests (<code className="text-amber-300">neg_test_complement.owl</code>, <code className="text-amber-300">neg_test_functional.owl</code>).
            </p>
            <div className="overflow-hidden rounded-xl border border-stone-800 bg-stone-950/80">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-800 bg-stone-900 text-stone-400 uppercase">
                  <tr>
                    <th className="px-3 py-2">Defined Class</th>
                    <th className="px-3 py-2 text-right">Expected</th>
                    <th className="px-3 py-2 text-right">Observed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800/70">
                  {HERMIT_COUNTS.map((row) => (
                    <tr key={row.cls}>
                      <td className="font-mono-code px-3 py-2 text-stone-200">ch:{row.cls}</td>
                      <td className="font-mono-code px-3 py-2 text-right text-stone-400">
                        {row.expected}
                      </td>
                      <td className="font-mono-code px-3 py-2 text-right font-semibold text-emerald-400">
                        {row.observed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
