"""
Export the Global Cultural Heritage Knowledge Graph (RDF Turtle, OWL TBox, and SPARQL queries)
into compact JSON files for the React frontend in frontend/public/data/.

Run from the repository root:
    python3 python/export_frontend_data.py
"""
import json
import os
import re
from collections import Counter, defaultdict
from pathlib import Path
from rdflib import Graph, Namespace, RDF, RDFS, OWL

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "frontend" / "public" / "data"

CH = Namespace("http://www.semanticweb.org/rabia/cultural-heritage#")


def local_name(uri) -> str:
    s = str(uri)
    if "#" in s:
        return s.split("#", 1)[1]
    return s.rstrip("/").rsplit("/", 1)[-1]


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("Loading RDF files...")
    g_data = Graph()
    g_data.parse(ROOT / "rdf" / "cultural_data.ttl", format="turtle")

    g_links = Graph()
    g_links.parse(ROOT / "rdf" / "external_links.ttl", format="turtle")
    g_links.parse(ROOT / "rdf" / "external_links_artifacts.ttl", format="turtle")

    g_tbox = Graph()
    g_tbox.parse(ROOT / "ontology" / "cultural_heritage_tbox.owl", format="xml")

    # 1. Countries
    countries = {}
    for c_uri in g_data.subjects(RDF.type, CH.Country):
        cid = local_name(c_uri)
        iso = str(g_data.value(c_uri, CH.isoCountryCode) or cid.replace("country_", ""))
        name = str(g_data.value(c_uri, CH.countryName) or g_data.value(c_uri, RDFS.label) or iso)
        cont_uri = g_data.value(c_uri, CH.partOfContinent)
        continent = local_name(cont_uri).replace("continent_", "") if cont_uri else "unknown"

        wikidata_id = g_links.value(c_uri, CH.wikidataId)
        same_as = sorted(str(o) for o in g_links.objects(c_uri, OWL.sameAs))

        countries[iso] = {
            "id": cid,
            "iso": iso,
            "name": name,
            "continent": continent,
            "artifactCount": 0,
            "categoryCounts": {},
            "wikidataId": str(wikidata_id) if wikidata_id else None,
            "sameAs": same_as,
        }

    # 2. Source records (artifact -> sourceReference)
    source_refs = {}
    for src_uri in g_data.subjects(RDF.type, CH.SourceRecord):
        art_uri = g_data.value(src_uri, CH.describesArtifact)
        ref = g_data.value(src_uri, CH.sourceReference)
        if art_uri and ref:
            source_refs[str(art_uri)] = str(ref)

    # 3. Artifacts
    # Find all subjects that have ch:artifactName
    artifacts = []
    cat_counts = Counter()
    cont_artifact_counts = Counter()
    sports_count = 0
    non_sports_count = 0
    native_name_count = 0
    shared_count = 0
    linked_artifact_count = 0

    subprops = [
        (CH.locatedInCountry, "locatedInCountry"),
        (CH.celebratedIn, "celebratedIn"),
        (CH.representsCountry, "representsCountry"),
    ]

    for art_uri in g_data.subjects(CH.artifactName, None):
        aid = local_name(art_uri)
        name = str(g_data.value(art_uri, CH.artifactName))
        native = g_data.value(art_uri, CH.nativeName)
        if native:
            native_name_count += 1

        # rdf:type (pick the most specific non-OWL/NamedIndividual class)
        types = [local_name(t) for t in g_data.objects(art_uri, RDF.type) if str(t).startswith(str(CH))]
        rdf_class = types[0] if types else "CulturalArtifact"

        cat_uri = g_data.value(art_uri, CH.belongsToCategory)
        category = local_name(cat_uri).replace("cat_", "") if cat_uri else "unknown"
        cat_counts[category] += 1

        if rdf_class in ("Sportsperson", "SportsTeam") or category in ("sports_people", "sports_teams"):
            sports_count += 1
        else:
            non_sports_count += 1

        c_isos = sorted({
            local_name(c).replace("country_", "")
            for c in g_data.objects(art_uri, CH.associatedWithCountry)
        })
        if len(c_isos) > 1:
            shared_count += 1

        seen_conts = set()
        for iso in c_isos:
            if iso in countries:
                countries[iso]["artifactCount"] += 1
                cc = countries[iso]["categoryCounts"]
                cc[category] = cc.get(category, 0) + 1
                seen_conts.add(countries[iso]["continent"])
        for cont in seen_conts:
            cont_artifact_counts[cont] += 1

        used_subprop = None
        for sp_uri, sp_name in subprops:
            if any(True for _ in g_data.objects(art_uri, sp_uri)):
                used_subprop = sp_name
                break

        wikidata_id = g_links.value(art_uri, CH.wikidataId)
        same_as = sorted(str(o) for o in g_links.objects(art_uri, OWL.sameAs))
        if wikidata_id or same_as:
            linked_artifact_count += 1

        item = {
            "id": aid,
            "name": name,
            "rdfClass": rdf_class,
            "category": category,
            "countries": c_isos,
        }
        if native:
            item["nativeName"] = str(native)
        if used_subprop:
            item["subprop"] = used_subprop
        if str(art_uri) in source_refs:
            item["sourceRef"] = source_refs[str(art_uri)]
        if wikidata_id:
            item["wikidataId"] = str(wikidata_id)
        if same_as:
            item["sameAs"] = same_as

        artifacts.append(item)

    artifacts.sort(key=lambda x: (x["category"], x["name"].lower(), x["id"]))
    countries_list = sorted(countries.values(), key=lambda x: x["name"])

    # 4. Ontology TBox
    classes = []
    for cls_uri in g_tbox.subjects(RDF.type, OWL.Class):
        if not str(cls_uri).startswith(str(CH)):
            continue
        parents = [
            local_name(p)
            for p in g_tbox.objects(cls_uri, RDFS.subClassOf)
            if str(p).startswith(str(CH))
        ]
        comment = g_tbox.value(cls_uri, RDFS.comment)
        classes.append({
            "id": local_name(cls_uri),
            "subClassOf": sorted(parents),
            "comment": str(comment) if comment else None,
        })
    classes.sort(key=lambda x: x["id"])

    obj_props = []
    for p_uri in g_tbox.subjects(RDF.type, OWL.ObjectProperty):
        if not str(p_uri).startswith(str(CH)):
            continue
        types = [local_name(t) for t in g_tbox.objects(p_uri, RDF.type)]
        domains = [local_name(d) for d in g_tbox.objects(p_uri, RDFS.domain) if str(d).startswith(str(CH))]
        ranges = [local_name(r) for r in g_tbox.objects(p_uri, RDFS.range) if str(r).startswith(str(CH))]
        supers = [local_name(s) for s in g_tbox.objects(p_uri, RDFS.subPropertyOf) if str(s).startswith(str(CH))]
        obj_props.append({
            "id": local_name(p_uri),
            "domain": domains,
            "range": ranges,
            "subPropertyOf": supers,
            "functional": "FunctionalProperty" in types,
            "inverseFunctional": "InverseFunctionalProperty" in types,
        })
    obj_props.sort(key=lambda x: x["id"])

    data_props = []
    for p_uri in g_tbox.subjects(RDF.type, OWL.DatatypeProperty):
        if not str(p_uri).startswith(str(CH)):
            continue
        types = [local_name(t) for t in g_tbox.objects(p_uri, RDF.type)]
        domains = [local_name(d) for d in g_tbox.objects(p_uri, RDFS.domain) if str(d).startswith(str(CH))]
        ranges = [local_name(r) for r in g_tbox.objects(p_uri, RDFS.range)]
        data_props.append({
            "id": local_name(p_uri),
            "domain": domains,
            "range": ranges,
            "functional": "FunctionalProperty" in types,
        })
    data_props.sort(key=lambda x: x["id"])

    ontology = {
        "namespace": str(CH),
        "classes": classes,
        "objectProperties": obj_props,
        "datatypeProperties": data_props,
    }

    # 5. SPARQL Queries
    sparql_dir = ROOT / "sparql" / "sparql"
    queries = []
    for rq_path in sorted(sparql_dir.glob("*.rq")):
        text = rq_path.read_text(encoding="utf-8")
        first_line = text.splitlines()[0] if text.splitlines() else ""
        desc = first_line.lstrip("# ").strip() if first_line.startswith("#") else rq_path.stem
        code = rq_path.stem.split("_", 1)[0]
        queries.append({
            "id": rq_path.stem,
            "code": code,
            "title": desc,
            "file": f"sparql/sparql/{rq_path.name}",
            "federated": "SERVICE" in text,
            "sparql": text,
        })

    for manual_name in ["CQ10_manual_wikidata.rq", "CQ11_manual_dbpedia.rq"]:
        mp = ROOT / "sparql" / manual_name
        if mp.exists():
            text = mp.read_text(encoding="utf-8")
            first_line = text.splitlines()[0] if text.splitlines() else ""
            desc = first_line.lstrip("# ").strip() if first_line.startswith("#") else mp.stem
            queries.append({
                "id": mp.stem,
                "code": mp.stem.replace("_manual_", " (Direct "),
                "title": desc,
                "file": f"sparql/{mp.name}",
                "federated": False,
                "directEndpoint": True,
                "sparql": text,
            })

    # 6. Summary
    continent_country_counts = Counter(c["continent"] for c in countries_list)
    summary = {
        "tripleCount": len(g_data),
        "artifactCount": len(artifacts),
        "sourceRecordCount": len(source_refs),
        "countryCount": len(countries_list),
        "continentCount": len(continent_country_counts),
        "categoryCount": len(cat_counts),
        "sharedArtifactCount": shared_count,
        "nativeNameCount": native_name_count,
        "linkedCountryCount": sum(1 for c in countries_list if c["wikidataId"]),
        "linkedArtifactCount": linked_artifact_count,
        "associationCount": sum(len(a["countries"]) for a in artifacts),
        "categoryCounts": dict(sorted(cat_counts.items())),
        "continentCounts": {
            cont: {
                "countries": continent_country_counts[cont],
                "artifacts": cont_artifact_counts[cont],
            }
            for cont in sorted(continent_country_counts)
        },
        "sportsVsNonSports": {
            "sports": sports_count,
            "nonSports": non_sports_count,
        },
    }

    (OUT_DIR / "summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    (OUT_DIR / "countries.json").write_text(json.dumps(countries_list, indent=2), encoding="utf-8")
    (OUT_DIR / "artifacts.json").write_text(json.dumps(artifacts, separators=(",", ":")), encoding="utf-8")
    (OUT_DIR / "ontology.json").write_text(json.dumps(ontology, indent=2), encoding="utf-8")
    (OUT_DIR / "queries.json").write_text(json.dumps(queries, indent=2), encoding="utf-8")

    print(f"Exported to {OUT_DIR}:")
    print(f"  - summary.json ({summary['tripleCount']} triples, {summary['artifactCount']} artifacts)")
    print(f"  - countries.json ({len(countries_list)} countries)")
    print(f"  - artifacts.json ({len(artifacts)} items)")
    print(f"  - ontology.json ({len(classes)} classes, {len(obj_props)} obj props, {len(data_props)} data props)")
    print(f"  - queries.json ({len(queries)} queries)")


if __name__ == "__main__":
    main()
