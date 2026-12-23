# Testing record

Verification date 23 December 2026. Local results use the included files. Public endpoint results may change over time.

## Dataset and ontology

| Test | Observed result | Status |
|---|---|---|
| Source workbooks | 7 workbooks, 203 sheets, 18,870 populated source rows | Verified from workbook contents and headers. |
| Ontology structure | 21 named classes, 9 object properties, 8 datatype properties | Verified by parsing the TBox. |
| HermiT on schema | Consistent, no unsatisfiable named classes | Passed using HermiT through Owlready2. |
| HermiT on individuals | Consistent, no unsatisfiable named classes | Passed using HermiT through Owlready2. |
| Negative complement test | Inconsistent | Passed. HermiT reported inconsistency for `neg_test_complement.owl`. |
| Negative functional test | Inconsistent | Passed. HermiT reported inconsistency for `neg_test_functional.owl`. |
| RDF data | 190,240 triples, 18,823 artifacts, 18,823 source records, 29 countries, 18,869 country associations | Verified by parsing the Turtle file. |
| External links | 29 country links per service, 27 Wikidata and 16 DBpedia artifact links | Verified from the two external-link Turtle files. |
| Python syntax | All three scripts parse | Passed without running the data-generating scripts. |

### Inferred individuals

HermiT returned the following counts for hand-annotated individuals.

| Class | Expected | Observed |
|---|---:|---:|
| FestivalOrHoliday | 2 | 2 |
| ClothingItem | 2 | 2 |
| SportsArtifact | 5 | 5 |
| NonSportsArtifact | 10 | 10 |
| AsianArtifact | 11 | 11 |
| SharedArtifact | 2 | 2 |

HermiT also classified `hand_tokiwa_park` as a Landmark. These checks used Owlready2 0.51 with Java. Protégé screenshots in `screenshots/krr proj ss.docx` show an inferred hierarchy and an active reasoner. The new checks ran outside Protégé.

## Competency queries

CQ1–CQ9 and CQ12 were executed locally with RDFLib 7.6.0 using the cultural data and TBox. The GraphDB-specific `FROM <http://www.ontotext.com/disable-sameAs>` clause was removed for the local runs. No OWL inference was applied to the local query graph.

| Query | Observed result |
|---|---|
| CQ1 | 50 rows for Japan, at the query limit |
| CQ2 | 100 rows, at the query limit |
| CQ3 | 68 festivals or holidays for Japan |
| CQ4 | 29 countries, each with 7 categories |
| CQ5 | 203 rows, totaling 18,869 artifact-country associations |
| CQ6 | 29 countries |
| CQ7 | 34 multi-country artifacts |
| CQ8 | 50 rows for France, at the query limit |
| CQ9 | 9 Asian countries with artifact counts |
| CQ12 | 5,800 sports and 13,023 non-sports artifacts |

These results verify the local queries. CQ9 returns counts by country. CQ12 computes groups from asserted sportsperson and team types. The HermiT checks above separately verify the OWL classifications.

### Public endpoints

| Query | Observed result | Status |
|---|---|---|
| CQ10 | The direct Wikidata query returned 31 rows covering 29 distinct countries. South Africa appeared in 3 rows. A temporary GraphDB repository also returned 31 rows through SERVICE. | Execution verified. GraphDB required a project user-agent for Wikidata. |
| CQ11 | Both the direct DBpedia query and the temporary GraphDB SERVICE query returned 0 rows. A control query also returned no abstract or comment for the tested resources, including Paris. | Execution verified. Retrieval of the expected descriptions did not pass. |

The direct tests used `sparql/CQ10_manual_wikidata.rq` and `sparql/CQ11_manual_dbpedia.rq`. The GraphDB tests used the original CQ10 and CQ11 files in `sparql/sparql/` with the cultural data, TBox and external links loaded into a temporary GraphDB 11.5.3 repository. The repository used the rdfsplus-optimized ruleset and disabled sameAs expansion. All 14 SPARQL files parsed successfully.

## Saved evidence and remaining checks

- The GraphDB repository screenshot shows 190,638 explicit and 57,102 inferred statements. The repository ruleset is not identified in the screenshot. The temporary repository used for federation was separate from the saved repository.
- GraphDB screenshots show artifact counts, country counts and linked artifacts. VOWL and GraphDB visualizations are saved in `screenshots/Vowl/` and `screenshots/GraphDB/`.
- Screenshots for the proposed LOD Cloud, Google Dataset Search and SCALE endpoint or RDF dump discovery checks are absent.
- Full GraphDB comparison for CQ1–CQ9 and CQ12 remains open. The local Python query runs used a temporary script, and no reusable query runner was added to the repository.
