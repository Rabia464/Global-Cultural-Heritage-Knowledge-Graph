# Testing record

| # | Test | Expected result | Evidence | Status |
|---|---|---|---|---|
| 1 | Ontology loads | No structural errors; 21 classes, 9 object and 8 datatype properties | `screenshots/protege/classes_definitions.tiff`, `krr proj ss.docx` (properties) | Done |
| 2 | Reasoner on the ontology | Consistent, no unsatisfiable classes; defined classes placed under CulturalArtifact | HermiT "Reasoner inferred" screenshot in `krr proj ss.docx` | Done |
| 3 | Reasoner on hand-annotated individuals | Consistent; FestivalOrHoliday 2, ClothingItem 2, SportsArtifact 5, NonSportsArtifact 10, AsianArtifact 11, SharedArtifact 2; `hand_tokiwa_park` inferred as Landmark | `ontology/cultural_heritage_with_individuals.owl` | _Run in Protégé and add screenshots_ |
| 4 | Negative tests | Both `neg_test_*.owl` files reported inconsistent | `ontology/neg_test_complement.owl`, `neg_test_functional.owl` | _Run in Protégé and add screenshots_ |
| 5 | RDF imports | 190,638 explicit statements | GraphDB repository summary screenshot | Done |
| 6 | Artifact count | 18,823 artifacts | CQ-count screenshot in `screenshots/GraphDB/` | Done |
| 7 | Country query | 29 countries, links total 18,869 | Per-country screenshot | Done |
| 8 | External links | 29 countries x 3 links; 27 artifacts linked to Wikidata, 16 to DBpedia | `rdf/external_links*.ttl`, link-query screenshot | Done |
| 9 | CQ1 to CQ9 and CQ12 | CQ4: 29 rows with 7 categories; CQ5: 203 rows summing to 18,869; CQ6: 29 countries; CQ7: 34 artifacts; CQ9: 9 Asian countries; CQ12: 5,800 sports and 13,023 non-sports | `screenshots/GraphDB/CQxx.png` | _Confirm each result_ |
| 10 | CQ10 and CQ11 (federated) | CQ10: capital, population and languages for 29 countries; CQ11: 6 abstracts | Screenshots, or the manual endpoint queries | _State what happened_ |
| 11 | Visualisation | Ontology structure shown | `screenshots/vowl/` | _Add_ |

Notes: expected CQ numbers were first checked on a local copy of the data and then compared with GraphDB. Anything marked in italics must be completed before submission.
