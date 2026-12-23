# Global Cultural Heritage Knowledge Graph

An OWL knowledge graph for exploring cultural artifacts across countries and seven cultural aspects. Built for AI311 Knowledge Representation and Problem Solving, Fall 2026.

**Team** Rabiah Ashraf (2024527) and Emaan Swati (2024156)

## Project contents

| Location | Contents |
|---|---|
| [dataset/](dataset/) | Original SCALE workbooks, cleaned CSV, removed records and cleaning log |
| [ontology/](ontology/) | OWL schema, hand-annotated individuals and negative test files |
| [python/](python/) | Data cleaning, RDF conversion and external linking scripts |
| [rdf/](rdf/) | Cultural data in Turtle, external links and matching statistics |
| [sparql/](sparql/) | Twelve competency queries and two direct-endpoint alternatives |
| [screenshots/](screenshots/) | GraphDB, Protégé and visualization evidence |
| [implementation.md](implementation.md) | Model, pipeline and limitations |
| [testing.md](testing.md) | Available evidence and verification status |

## Explore the graph

Load `ontology/cultural_heritage_tbox.owl` and `rdf/cultural_data.ttl` into a GraphDB repository. Import `rdf/external_links.ttl` and `rdf/external_links_artifacts.ttl` to include the stored links and Wikidata IDs. Run queries from `sparql/sparql/` in the GraphDB SPARQL editor. The queries use GraphDB's `disable-sameAs` dataset option.

CQ10 and CQ11 use remote SERVICE endpoints and require network access. Direct endpoint alternatives are in `sparql/CQ10_manual_wikidata.rq` and `sparql/CQ11_manual_dbpedia.rq`. Direct and GraphDB SERVICE results are recorded in [testing.md](testing.md). CQ11 returned no descriptions.

For OWL classification, open `ontology/cultural_heritage_with_individuals.owl` in Protégé and run HermiT. The two `ontology/neg_test_*.owl` files are separate tests expected to be inconsistent.

## Rebuild the data

The generated files are already included. To regenerate them, run from the repository root with Python 3 and the packages pandas, openpyxl and RDFLib installed.

```sh
python3 -m pip install pandas openpyxl rdflib
python3 python/clean_dataset.py
python3 python/csv_to_rdf.py
```

These commands overwrite the corresponding generated files. External linking also requires internet access and may return different results over time. The linking script's `countries`, `candidates`, `confirm`, `rate` and `build` commands are documented in `python/external_links.py`. Review candidate matches before building links and preserve the included outputs if reproducing the original results matters.

## Data attribution

The source is [SCALE Cultural Data by Google Research](https://github.com/google-research-datasets/SCALE-Cultural-Data). The included data card states Apache License 2.0. SCALE draws on public sources including Wikidata, so links back to Wikidata and DBpedia do not constitute independent validation.

The source paper is [Scaling Cultural Resources for Improving Generative Models](https://arxiv.org/abs/2510.25167) by Stepanyan et al. The revised proposal describes the collection and its relationship to Wikidata in detail.
