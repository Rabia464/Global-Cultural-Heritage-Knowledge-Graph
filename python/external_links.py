"""
Chunk 8: link the knowledge graph to GeoNames, Wikidata and DBpedia.

Run from the project root (needs internet):
    python3 python/external_links.py countries     # 1) countries -> GeoNames/Wikidata/DBpedia (verified by ISO code)
    python3 python/external_links.py candidates    # 2) find Wikidata candidates for some artifacts
    #   -> open rdf/artifact_link_candidates.csv, write yes/no in the 'confirm' column, save
    python3 python/external_links.py build         # 3) write TTL links for the artifacts you confirmed

Outputs: rdf/country_links.csv, rdf/external_links.ttl,
         rdf/artifact_link_candidates.csv, rdf/external_links_artifacts.ttl

Rule: owl:sameAs is written ONLY for matches that are verified
 - countries: matched through the ISO 3166-1 alpha-2 code (Wikidata P297 and GeoNames countryInfo)
 - artifacts: only rows you explicitly confirmed with 'yes'.
"""
import csv, json, os, sys, time, urllib.error, urllib.parse, urllib.request
import pandas as pd
from rdflib import Graph, Namespace, Literal, URIRef, OWL, XSD

CH = Namespace("http://www.semanticweb.org/rabia/cultural-heritage#")
CSV_IN = "dataset/cleaned_scale.csv"
UA = {"User-Agent": "GlobalCulturalHeritageKG/1.0 (university course project; https://github.com/Rabia464/Global-Cultural-Heritage-Knowledge-Graph)"}
WDQS = "https://query.wikidata.org/sparql"
WDAPI = "https://www.wikidata.org/w/api.php"
GN_URL = "https://download.geonames.org/export/dump/countryInfo.txt"
CAND_CSV = "rdf/artifact_link_candidates.csv"
CAPS = {"landmarks": 12, "historical_events": 12, "cuisine": 8, "sports_people": 8}  # max candidate items per category


def fetch_text(url, params=None, tries=3):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if i == tries - 1:
                raise
            time.sleep(15 * (i + 1) if e.code in (429, 503) else 2 * (i + 1))
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))


def fetch_json(url, params=None):
    return json.loads(fetch_text(url, params))


def sparql(query):
    return fetch_json(WDQS, {"format": "json", "query": query})["results"]["bindings"]


def qid_of(uri):
    return uri.rsplit("/", 1)[-1]


def dbpedia_iri(title):
    return "http://dbpedia.org/resource/" + urllib.parse.quote(title.replace(" ", "_"), safe="/_(),!*'~:-.")


def sitelinks(qids):
    """Q-id -> English Wikipedia title (used to derive the DBpedia resource)."""
    out = {}
    qids = sorted(set(qids))
    for i in range(0, len(qids), 50):
        vals = " ".join("wd:" + q for q in qids[i:i + 50])
        rows = sparql(f"""PREFIX wd: <http://www.wikidata.org/entity/> PREFIX schema: <http://schema.org/>
        SELECT ?c ?title WHERE {{ VALUES ?c {{ {vals} }}
          ?s schema:about ?c ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title . }}""")
        for r in rows:
            out[qid_of(r["c"]["value"])] = r["title"]["value"]
    return out


# ---------------------------------------------------------------- countries
def parse_geonames(text):
    out = {}
    for line in text.splitlines():
        if not line or line.startswith("#"):
            continue
        p = line.split("\t")
        if len(p) > 16 and p[16].strip():
            out[p[0]] = {"geonames_id": p[16].strip(), "geonames_name": p[4]}
    return out


def cmd_countries():
    df = pd.read_csv(CSV_IN, encoding="utf-8-sig")
    ctry = df[["iso_code", "country"]].drop_duplicates().sort_values("iso_code")
    isos = ctry.iso_code.tolist()
    gn = parse_geonames(fetch_text(GN_URL))
    vals = " ".join(f'"{i}"' for i in isos)
    rows = sparql(f"""PREFIX wdt: <http://www.wikidata.org/prop/direct/>
        PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX bd: <http://www.bigdata.com/rdf#>
        SELECT ?iso ?c ?cLabel WHERE {{ VALUES ?iso {{ {vals} }} ?c wdt:P297 ?iso .
          FILTER NOT EXISTS {{ ?c wdt:P576 ?end }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en" }} }}""")
    wd = {}
    for r in rows:
        wd.setdefault(r["iso"]["value"], []).append((qid_of(r["c"]["value"]), r["cLabel"]["value"]))
    titles = sitelinks([v[0][0] for v in wd.values() if len(v) == 1])
    g = Graph(); g.bind("ch", CH); g.bind("owl", OWL)
    os.makedirs("rdf", exist_ok=True)
    table, problems = [], []
    for iso, name in zip(ctry.iso_code, ctry.country):
        c = CH["country_" + iso]
        gid = gn.get(iso, {}).get("geonames_id"); gname = gn.get(iso, {}).get("geonames_name", "")
        cands = wd.get(iso, [])
        q = lab = title = ""
        if len(cands) == 1:
            q, lab = cands[0]; title = titles.get(q, "")
        else:
            problems.append(f"{iso} {name}: {len(cands)} Wikidata matches {cands}")
        if gid is None:
            problems.append(f"{iso} {name}: not in GeoNames countryInfo")
        if q:
            g.add((c, OWL.sameAs, URIRef("http://www.wikidata.org/entity/" + q)))
            g.add((c, CH.wikidataId, Literal(q, datatype=XSD.string)))
        if gid:
            g.add((c, OWL.sameAs, URIRef(f"https://sws.geonames.org/{gid}/")))
        if title:
            g.add((c, OWL.sameAs, URIRef(dbpedia_iri(title))))
        table.append([iso, name, gname, lab, q, gid or "", title])
    g.serialize("rdf/external_links.ttl", format="turtle")
    with open("rdf/country_links.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(["iso", "our_name", "geonames_name", "wikidata_label", "wikidata_id", "geonames_id", "enwiki_title"]); w.writerows(table)
    print(f"{'ISO':4} {'our name':22} {'GeoNames name':22} {'Wikidata label':22} {'QID':10} {'GeoNames id'}")
    for t in table:
        flag = "" if (t[1].lower() == t[2].lower() == t[3].lower()) else "   <-- names differ, check"
        print(f"{t[0]:4} {t[1]:22} {t[2]:22} {t[3]:22} {t[4]:10} {t[5]}{flag}")
    print(f"\nWrote rdf/external_links.ttl ({len(g)} triples) and rdf/country_links.csv")
    if problems:
        print("\nPROBLEMS (not linked, fix before using):"); [print(" -", p) for p in problems]


# ---------------------------------------------------------------- artifact candidates
def cmd_candidates():
    df = pd.read_csv(CSV_IN, encoding="utf-8-sig")
    df = df[~df.multi_country_flag.astype(bool)]  # merged artifacts have different IRIs; skip them
    rows, done, calls, fails = [], {c: 0 for c in CAPS}, 0, 0
    try:
      for pos in range(0, 40):  # walk down each country's list, spreading across countries
        for cat in CAPS:
            for iso, grp in df[df.category == cat].groupby("iso_code"):
                if done[cat] >= CAPS[cat] or pos >= len(grp):
                    continue
                if calls >= 250:   # safety limit on the number of searches
                    raise StopIteration
                r = grp.sort_values("source_row").iloc[pos]
                try:
                    res = fetch_json(WDAPI, {"action": "wbsearchentities", "search": r.item_name, "language": "en",
                                             "uselang": "en", "type": "item", "limit": 5, "format": "json"})
                    fails = 0
                except Exception as e:
                    fails += 1
                    print(f"  skipped '{r.item_name}': {type(e).__name__}: {e}")
                    if fails >= 8:
                        print("Too many consecutive errors (network or rate limit). Wait a few minutes and run again.")
                        raise StopIteration
                    time.sleep(5)
                    continue
                calls += 1
                if calls % 25 == 0:
                    print(f"  ...{calls} searches done, matched so far: {done}", flush=True)
                time.sleep(0.5)
                hits = [h for h in res.get("search", []) if h.get("label", "").casefold() == r.item_name.casefold()][:2]
                if hits:
                    done[cat] += 1
                    for h in hits:
                        rows.append([r.record_id, cat, r.country, r.item_name, h["id"], h.get("label", ""), h.get("description", ""), ""])
        if all(done[c] >= CAPS[c] for c in CAPS):
            break
    except StopIteration:
        pass
    os.makedirs("rdf", exist_ok=True)
    with open(CAND_CSV, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(["record_id", "category", "country", "item_name", "wikidata_id", "wikidata_label", "wikidata_description", "confirm"])
        w.writerows(rows)
    print(f"Wrote {len(rows)} candidate rows ({done}) to {CAND_CSV}")
    print("Open it, check wikidata_description against item_name + country, then write yes (one row per record) or no in 'confirm'.")


def cmd_build():
    rows = list(csv.DictReader(open(CAND_CSV, encoding="utf-8-sig")))
    yes = [r for r in rows if r["confirm"].strip().lower() in ("yes", "y")]
    seen = {}
    for r in yes:
        if r["record_id"] in seen:
            sys.exit(f"ERROR: two 'yes' for {r['record_id']} - confirm only one row per record.")
        seen[r["record_id"]] = r
    titles = sitelinks([r["wikidata_id"] for r in yes]) if yes else {}
    g = Graph(); g.bind("ch", CH); g.bind("owl", OWL)
    for r in yes:
        a = CH[r["record_id"]]
        g.add((a, OWL.sameAs, URIRef("http://www.wikidata.org/entity/" + r["wikidata_id"])))
        g.add((a, CH.wikidataId, Literal(r["wikidata_id"], datatype=XSD.string)))
        t = titles.get(r["wikidata_id"])
        if t:
            g.add((a, OWL.sameAs, URIRef(dbpedia_iri(t))))
    g.serialize("rdf/external_links_artifacts.ttl", format="turtle")
    print(f"Confirmed links: {len(yes)} of {len(rows)} candidate rows; with a DBpedia page: {len(titles)}; triples: {len(g)}")
    print("Wrote rdf/external_links_artifacts.ttl")


if __name__ == "__main__":
    cmds = {"countries": cmd_countries, "candidates": cmd_candidates, "build": cmd_build}
    if len(sys.argv) < 2 or sys.argv[1] not in cmds:
        sys.exit("usage: python3 python/external_links.py [countries|candidates|build]")
    cmds[sys.argv[1]]()
