"""
Chunk 6: convert dataset/cleaned_scale.csv into RDF (Turtle) using the cultural-heritage ontology.

Run from the project root:
    pip3 install pandas rdflib
    python3 python/csv_to_rdf.py

Input : dataset/cleaned_scale.csv
Output: rdf/cultural_data.ttl

Design decisions (agreed):
 1. One CulturalArtifact + one SourceRecord per SCALE record, because describesArtifact is
    inverse-functional (an artifact can be described by only one source record).
    EXCEPTION: cuisine / clothing / landmark items that appear in 2+ countries under the same
    name are merged into ONE artifact with several associatedWithCountry links and ONE
    SourceRecord that lists every original row. Holidays, historical events and sports items
    are never merged (generic names such as "independence day" are not the same entity).
 2. Continents follow the UN geoscheme (Armenia -> Asia, Russia -> Europe).
 3. Countries (and the category / continent individuals in the TBox) are declared pairwise
    different (owl:AllDifferent) so min-cardinality (SharedArtifact) can be inferred.
"""
import sys
import pandas as pd
from rdflib import Graph, Namespace, Literal, RDF, RDFS, OWL, XSD, BNode, URIRef
from rdflib.collection import Collection

CSV_IN = sys.argv[1] if len(sys.argv) > 1 else "dataset/cleaned_scale.csv"
TTL_OUT = sys.argv[2] if len(sys.argv) > 2 else "rdf/cultural_data.ttl"

CH = Namespace("http://www.semanticweb.org/rabia/cultural-heritage#")

CONTINENT = {  # UN geoscheme
    "IN": "asia", "KR": "asia", "CN": "asia", "TH": "asia", "JP": "asia", "ID": "asia",
    "AE": "asia", "IR": "asia", "AM": "asia",
    "FR": "europe", "GR": "europe", "ES": "europe", "DE": "europe", "PT": "europe",
    "IT": "europe", "RU": "europe",
    "ET": "africa", "ZA": "africa", "MA": "africa", "GH": "africa", "NG": "africa",
    "CA": "north_america", "MX": "north_america", "US": "north_america",
    "AR": "south_america", "CO": "south_america", "PE": "south_america", "BR": "south_america",
    "AU": "oceania",
}
# category -> country-link subproperty (asserted IN ADDITION to associatedWithCountry)
SUBPROP = {
    "landmarks": CH.locatedInCountry,
    "holidays_and_festivals": CH.celebratedIn,
    "sports_people": CH.representsCountry,
    "sports_teams": CH.representsCountry,
}
CAT_CODE = {"cuisine": "cui", "clothing_and_accessories": "clo", "landmarks": "lan"}
MERGE_CATEGORIES = set(CAT_CODE)  # only these may be merged across countries
# Same text but clearly NOT the same real-world entity -> never merge (kept as separate artifacts)
EXCLUDE_MERGE = {
    ("landmarks", "church of saint george"),      # different churches (Ethiopia vs Spain)
    ("landmarks", "museo arqueológico"),          # different museums (Colombia vs Peru)
    ("cuisine", "chinese"),                       # generic label, not a specific dish
    ("clothing_and_accessories", "dress"),        # generic label, not a specific garment
}


def add_artifact(g, iri, cls, name, cat, countries, native=None):
    g.add((iri, RDF.type, CH[cls]))
    g.add((iri, RDFS.label, Literal(name)))
    g.add((iri, CH.artifactName, Literal(name, datatype=XSD.string)))
    if native:
        g.add((iri, CH.nativeName, Literal(native, datatype=XSD.string)))
    g.add((iri, CH.belongsToCategory, CH["cat_" + cat]))
    for iso in countries:
        c = CH["country_" + iso]
        g.add((iri, CH.associatedWithCountry, c))
        if cat in SUBPROP:
            g.add((iri, SUBPROP[cat], c))


def add_source(g, art, src_iri, ref):
    g.add((src_iri, RDF.type, CH.SourceRecord))
    g.add((src_iri, CH.describesArtifact, art))
    g.add((src_iri, CH.partOfDataset, CH.dataset_SCALE))
    g.add((src_iri, CH.sourceReference, Literal(ref, datatype=XSD.string)))


def build_graph(df):
    g = Graph()
    g.bind("ch", CH); g.bind("owl", OWL); g.bind("rdfs", RDFS); g.bind("xsd", XSD)

    # dataset
    g.add((CH.dataset_SCALE, RDF.type, CH.Dataset))
    g.add((CH.dataset_SCALE, RDFS.label, Literal("SCALE Cultural Data (Google Research)")))
    g.add((CH.dataset_SCALE, RDFS.comment, Literal("Apache License 2.0 per SCALE_data_card.pdf")))
    g.add((CH.dataset_SCALE, RDFS.seeAlso, URIRef("https://github.com/google-research-datasets/SCALE-Cultural-Data")))

    # countries
    countries = df[["country", "iso_code"]].drop_duplicates().sort_values("iso_code")
    c_iris = []
    for _, r in countries.iterrows():
        c = CH["country_" + r.iso_code]; c_iris.append(c)
        g.add((c, RDF.type, CH.Country))
        g.add((c, RDFS.label, Literal(r.country)))
        g.add((c, CH.countryName, Literal(r.country, datatype=XSD.string)))
        g.add((c, CH.isoCountryCode, Literal(r.iso_code, datatype=XSD.string)))
        g.add((c, CH.partOfContinent, CH["continent_" + CONTINENT[r.iso_code]]))
    b = BNode(); g.add((b, RDF.type, OWL.AllDifferent))
    lst = BNode(); Collection(g, lst, c_iris); g.add((b, OWL.distinctMembers, lst))

    # decide which records are merged
    multi = (df[df.category.isin(MERGE_CATEGORIES)]
             .groupby(["category", "item_name"]).country.nunique())
    merged_keys = sorted(k for k in multi[multi > 1].index.tolist() if k not in EXCLUDE_MERGE)
    merged_idx = set()
    counters = {}
    for cat, name in merged_keys:
        grp = df[(df.category == cat) & (df.item_name == name)]
        merged_idx.update(grp.index)
        counters[cat] = counters.get(cat, 0) + 1
        code = CAT_CODE[cat]
        iri = CH[f"shared_{code}_{counters[cat]:03d}"]
        add_artifact(g, iri, grp.proposed_class.iloc[0], name, cat, sorted(grp.iso_code.unique()))
        refs = "; ".join(f"{r.source_file}|{r.source_sheet}|row {r.source_row}" for r in grp.itertuples())
        add_source(g, iri, CH[f"src_shared_{code}_{counters[cat]:03d}"], refs)

    # all other records: one artifact + one source record each
    for r in df.drop(index=list(merged_idx)).itertuples():
        iri = CH[r.record_id]
        native = r.translation if (isinstance(r.translation, str) and not r.translation_same_as_item) else None
        add_artifact(g, iri, r.proposed_class, r.item_name, r.category, [r.iso_code], native)
        add_source(g, iri, CH["src_" + r.record_id], f"{r.source_file}|{r.source_sheet}|row {r.source_row}")
    return g, len(merged_keys), len(merged_idx)


if __name__ == "__main__":
    df = pd.read_csv(CSV_IN, encoding="utf-8-sig")
    g, n_merged, n_rows_merged = build_graph(df)
    g.serialize(TTL_OUT, format="turtle")
    print(f"Records read:            {len(df)}")
    print(f"Merged multi-country artifacts: {n_merged} (from {n_rows_merged} records)")
    print(f"Artifacts created:       {len(df) - n_rows_merged + n_merged}")
    print(f"RDF triples:             {len(g)}")
    print(f"Written to:              {TTL_OUT}")
