# Implementation notes

**Team** Rabiah Ashraf (2024527) and Emaan Swati (2024156)

**Course** AI311 Knowledge Representation and Problem Solving, Fall 2026

## 1. Source data

The project uses SCALE from Google Research. The original files are stored in `dataset/original/SCALE-Cultural-Data/`. The seven workbooks contain 203 country sheets and 18,870 records. Original counts are cuisine 2,817, clothing and accessories 2,573, holidays and festivals 1,954, landmarks 2,900, historical events 2,826, sports people 2,900 and sports teams 2,900. Each sheet has an Item column and may have a Translation column. The files have no source identifiers or descriptions. The revised proposal identifies the release as version 1.0, updated August 2025.

The included data card states Apache License 2.0. The source paper is Stepanyan et al., “Scaling Cultural Resources for Improving Generative Models,” [arXiv:2510.25167](https://arxiv.org/abs/2510.25167). The dataset draws on sources including Wikidata, which limits the independence of external validation.

## 2. Cleaning

`python/clean_dataset.py` combines the sheets, normalizes Unicode and whitespace, standardizes country names and adds ISO codes and stable record IDs. It excludes one record missing an English item name. The cleaned CSV contains 18,869 records. Similar names, cross-country occurrences and identical translations are flagged for review. The source file, sheet and row are retained for provenance. The cleaning log and removed record are in `dataset/`.

## 3. Ontology

`ontology/cultural_heritage_tbox.owl` contains 21 named classes, 9 object properties and 8 datatype properties. CulturalCategory and Continent use enumerations. FestivalOrHoliday, ClothingItem and SportsArtifact use unions. NonSportsArtifact uses a complement, AsianArtifact an intersection, and SharedArtifact a minimum cardinality of two associated countries.

The schema declares belongsToCategory and partOfContinent functional, describesArtifact inverse-functional, and three country sub-properties with country ranges. The schema includes the individuals required by its enumerations. The ontology and data share the namespace `http://www.semanticweb.org/rabia/cultural-heritage#`. The separate `cultural_heritage_with_individuals.owl` file contains hand-annotated examples for reasoning tests.

## 4. RDF conversion

`python/csv_to_rdf.py` produces `rdf/cultural_data.ttl`. Selected cuisine, clothing and landmark records with identical names across countries are merged, with four exclusions in the script. A merged artifact has multiple country links and a source record listing the original rows. Other records receive individual artifacts and source records.

The output contains 190,240 triples, 18,823 artifacts and 18,823 source records. There are 34 artifacts linked to more than one country and 18,869 artifact-country associations. Country-to-continent assignments follow the project's UN geoscheme mapping.

nativeName is an xsd:string without a language tag because the source does not specify translation languages. sourceReference stores the file, sheet and row as an xsd:string. The cultural data file contains 9,924 nativeName values and no description values. Wikidata IDs are stored in the external-link files where available.

SCALE does not reliably distinguish festivals from holidays or garments from accessories. The conversion therefore uses the corresponding union classes.

## 5. GraphDB and reasoning

The saved GraphDB repository screenshot shows 190,638 explicit and 57,102 inferred statements in the cultural-heritage repository. The repository ruleset name is not recorded in the available documentation.

The OWL schema defines the classes used for reasoning. The hand-annotated ontology and two negative test files are provided for HermiT testing in Protégé. See `testing.md` for the distinction between expected results and recorded evidence.

## 6. External links

The stored country links contain 29 links each to Wikidata, DBpedia and GeoNames. Country matching uses ISO codes, with DBpedia resource names derived from English Wikipedia sitelinks.

The artifact link file contains 27 Wikidata and 16 DBpedia links. Candidate review and category statistics are stored in `rdf/artifact_link_candidates.csv` and `rdf/link_match_stats.csv`. Exact label matches were reviewed for identity, but some historical-event candidates describe organizations or movements. These links should be interpreted with that limitation.

A separate sample of 30 records per tested category reports exact-label hits of 25 for landmarks, 17 for historical events, 20 for cuisine and 26 for sportspeople. These are search hit counts and do not establish identity.

## 7. Competency queries

The twelve query files are in `sparql/sparql/`. CQ10 and CQ11 include SERVICE calls to Wikidata and DBpedia. Direct-endpoint alternatives are also provided in `sparql/`. Direct endpoint results are recorded in `testing.md`. A temporary GraphDB repository executed both SERVICE queries. CQ11 returned no descriptions. The local queries were run from Python during verification using RDFLib. No reusable Python query runner is included in the repository.

CQ9 currently returns artifact counts by Asian country. CQ12 calculates sports and non-sports groups using the asserted sportsperson and team types. The query results and OWL reasoning evidence are documented separately in `testing.md`.

## 8. Limitations

The graph reflects SCALE's coverage and naming choices. Identical labels can refer to different entities, and merging can conflate them. External artifact links cover a sample of the graph and require careful interpretation. Full-graph OWL reasoning has not been documented. The hand-annotated test files provide a smaller basis for checking the definitions.

## 9. Proposal evidence

The revised proposal describes SCALE as tabular data with no supplied RDF serialization. The repository contains the original workbooks and data card. Screenshots of the three proposed discovery checks (LOD Cloud, Google Dataset Search and a SCALE endpoint or RDF dump search) are not present in the saved evidence.
