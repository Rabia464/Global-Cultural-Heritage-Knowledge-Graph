# Implementation notes: Global Cultural Heritage Knowledge Graph

Team: Rabiah Ashraf (2024527), Emaan Swati (2024156). Course: AI311 Knowledge Representation and Problem Solving, Fall 2026.

## 1. Source data
The dataset is SCALE (Google Research), cloned from `google-research-datasets/SCALE-Cultural-Data` into `dataset/original/`. It holds seven Excel workbooks (one per cultural aspect) with one sheet per country (29 countries). Each sheet has an `Item` column (English name) and, for most countries, a `Translation` column. There are 18,870 records. The licence is Apache 2.0, stated in the data card. The paper and the data card show that SCALE was seeded from Wikidata and expanded with a language model, so links to Wikidata and DBpedia are not treated as independent validation.

## 2. Cleaning (`python/clean_dataset.py`)
The sheets are combined into one table (`dataset/cleaned_scale.csv`, 18,869 records). Unicode and whitespace are normalised, country names are standardised (UAE, USA), ISO codes are added, and every record gets a stable identifier built from country, aspect and source row. One record without an English name was excluded (`dataset/removed_records.csv`). No exact duplicates were found. Records with similar names, items shared across countries, and translations identical to the English name are flagged, not deleted.

## 3. Ontology (`ontology/cultural_heritage_tbox.owl`)
The ontology has 21 classes, 9 object properties and 8 datatype properties, built in Protégé/WebProtégé and checked with HermiT. The restrictions are: enumerations for CulturalCategory (7 individuals) and Continent (6), unions for FestivalOrHoliday, ClothingItem and SportsArtifact, the complement NonSportsArtifact, the intersection AsianArtifact, the cardinality restriction SharedArtifact (`associatedWithCountry min 2`), functional `belongsToCategory` and `partOfContinent`, inverse-functional `describesArtifact`, and three country sub-properties with range restrictions. The artifact subclasses are pairwise disjoint (except Festival and Holiday), which is what lets the reasoner infer NonSportsArtifact.

## 4. Conversion to RDF (`python/csv_to_rdf.py`, output `rdf/cultural_data.ttl`)
Each record becomes one artifact and one SourceRecord (`describesArtifact` is inverse-functional, so an artifact can have only one source record). Records of type festival/holiday and clothing are typed with the union classes because SCALE does not separate them. Cuisine, clothing and landmark items that carry the same name in several countries are merged into one artifact with several countries (34 merged artifacts, 4 generic names excluded by hand). Continents follow the UN geoscheme (Armenia in Asia, Russia in Europe). Countries are declared pairwise different so that SharedArtifact can be inferred. The graph holds 18,823 artifacts, 18,823 source records and 190,240 data triples.

## 5. GraphDB
The ontology and `rdf/cultural_data.ttl` were imported into a GraphDB Free repository named `cultural-heritage` (190,638 explicit statements, 57,102 inferred by the repository ruleset; ruleset: _fill in the name from Setup > Repositories_). GraphDB's rules do not classify unions, complements or cardinalities, so those are demonstrated with HermiT in Protégé on the hand-annotated individuals, and the SPARQL queries compute the corresponding sets explicitly.

## 6. External links (`python/external_links.py`)
Countries are linked to Wikidata, GeoNames and DBpedia by ISO code (29 of 29 matched; `rdf/external_links.ttl`). Artifacts were linked from a sample: Wikidata candidates with an exactly matching label were reviewed against their descriptions, 27 were confirmed, and 16 of them have an English Wikipedia page that gives a DBpedia link (`rdf/external_links_artifacts.ttl`). A random sample of 30 items per category shows exact-label hit rates between 57 and 87 per cent, higher for the first 20 items of each list (24 of 25) than for later ones (64 of 95). A label hit is not a confirmed match: only 27 of 40 reviewed hits were confirmed. `owl:sameAs` is written only for verified matches.

## 7. Queries (`sparql/`)
The twelve competency questions are implemented as SPARQL files. CQ10 and CQ11 are federated queries to Wikidata and DBpedia; _state here whether the SERVICE calls worked from GraphDB or whether the equivalent queries were run directly on the public endpoints_. Because of `owl:sameAs`, count queries use `FROM <http://www.ontotext.com/disable-sameAs>` so linked aliases are not counted twice.

## 8. Limitations
The Festival/Holiday and Garment/Accessory distinctions are not in the data. Only a sample of artifacts is linked externally. Label matching is unreliable for personal names. Reasoning over all 18,823 individuals was not attempted; the defined classes are tested on 24 hand-annotated individuals.
