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
    searched = {c: 0 for c in CAPS}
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
                searched[cat] += 1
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
    with open("rdf/search_stats.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(["category", "items_searched", "items_with_exact_label_match"])
        for c in CAPS: w.writerow([c, searched[c], done[c]])
    print(f"Searched per category: {searched}")
    print(f"Wrote {len(rows)} candidate rows ({done}) to {CAND_CSV}")
    print("Open it, check wikidata_description against item_name + country, then write yes (one row per record) or no in 'confirm'.")


YES_PAIRS = {  # (record_id, wikidata_id) reviewed against the Wikidata description, country and label
    ("AM_lan_002", "Q3107472"), ("AR_lan_002", "Q11073333"), ("AU_lan_002", "Q21929053"),
    ("CA_lan_002", "Q126937160"), ("CO_lan_002", "Q16440718"), ("DE_lan_002", "Q98337641"),
    ("ES_lan_002", "Q57500212"), ("ET_lan_002", "Q113556137"), ("FR_lan_002", "Q3398503"),
    ("AU_his_002", "Q7438642"), ("BR_his_002", "Q2745716"), ("CA_his_002", "Q5499726"),
    ("CO_his_002", "Q112111634"), ("DE_his_002", "Q449819"), ("ES_his_002", "Q22314611"),
    ("ET_his_002", "Q5403515"), ("FR_his_002", "Q16531723"), ("GH_his_003", "Q24890108"),
    ("AE_cui_002", "Q16841203"), ("AU_cui_002", "Q6418060"), ("CA_cui_002", "Q5186070"),
    ("CN_cui_002", "Q2476688"), ("CO_cui_002", "Q3006733"), ("ES_cui_002", "Q102311007"),
    ("AM_spp_002", "Q2047052"), ("BR_spp_002", "Q16264417"), ("CN_spp_002", "Q33104570"),
}


def cmd_confirm():
    """Fill in 'yes' for the reviewed matches so the CSV does not have to be edited by hand."""
    rows = list(csv.DictReader(open(CAND_CSV, encoding="utf-8-sig")))
    found = set()
    for r in rows:
        key = (r["record_id"], r["wikidata_id"])
        if key in YES_PAIRS:
            r["confirm"] = "yes"; found.add(key)
    with open(CAND_CSV, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    print(f"Marked {len(found)} rows as yes (of {len(YES_PAIRS)} reviewed matches).")
    missing = sorted(YES_PAIRS - found)
    if missing:
        print("Not found in your CSV (candidates may differ); these were skipped:", missing)


def cmd_rate():
    """Estimate, on a RANDOM sample, how often a SCALE item has a Wikidata entity with exactly the same label.
    Compares the first 20 items of each country list (head) with the rest (tail). Not a confirmed-match rate."""
    df = pd.read_csv(CSV_IN, encoding="utf-8-sig")
    df = df[~df.multi_country_flag.astype(bool)]
    out, table = [], []
    for cat in CAPS:
        sub = df[df.category == cat]
        sample = sub.sample(n=min(30, len(sub)), random_state=42)
        n = fails = 0
        for r in sample.itertuples():
            try:
                res = fetch_json(WDAPI, {"action": "wbsearchentities", "search": r.item_name, "language": "en",
                                         "uselang": "en", "type": "item", "limit": 5, "format": "json"})
                fails = 0
            except Exception as e:
                fails += 1
                print(f"  skipped '{r.item_name}': {type(e).__name__}: {e}")
                if fails >= 8:
                    print("Too many consecutive errors. Wait a few minutes and run again."); break
                time.sleep(5); continue
            ok = any(h.get("label", "").casefold() == r.item_name.casefold() for h in res.get("search", []))
            out.append([cat, r.record_id, r.source_row, r.item_name, ok]); n += 1
            time.sleep(0.5)
        print(f"  {cat}: {n} searched", flush=True)
    os.makedirs("rdf", exist_ok=True)
    with open("rdf/match_rate_sample.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(["category", "record_id", "source_row", "item_name", "exact_label_in_wikidata"]); w.writerows(out)
    print("\nExact-label hit rate on a random sample (not confirmed matches):")
    print(f"  {'category':18} {'sampled':>7} {'hit rate':>9} {'first 20 items':>16} {'later items':>14}")
    for cat in CAPS:
        rs = [r for r in out if r[0] == cat]
        def pct(x): return f"{round(100*sum(1 for r in x if r[4])/len(x))}% (n={len(x)})" if x else "n/a"
        head = [r for r in rs if r[2] <= 21]; tail = [r for r in rs if r[2] > 21]
        print(f"  {cat:18} {len(rs):>7} {pct(rs):>9} {pct(head):>16} {pct(tail):>14}")
    print("Wrote rdf/match_rate_sample.csv")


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
    stats = {}
    if os.path.exists("rdf/search_stats.csv"):
        stats = {r["category"]: r for r in csv.DictReader(open("rdf/search_stats.csv", encoding="utf-8-sig"))}
    with open("rdf/link_match_stats.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(["category", "items_searched", "exact_label_match", "confirmed_by_you", "confirmed_of_searched_%"])
        print("\nMatch rate per category (confirmed links / items searched):")
        for c in CAPS:
            n = sum(1 for r in yes if r["category"] == c)
            srch = int(stats[c]["items_searched"]) if c in stats else 0
            ex = int(stats[c]["items_with_exact_label_match"]) if c in stats else 0
            pct = round(100 * n / srch, 1) if srch else ""
            w.writerow([c, srch, ex, n, pct]); print(f"  {c:18} searched {srch:3}  exact label match {ex:3}  confirmed {n:3}  -> {pct}%")
    print("Wrote rdf/link_match_stats.csv (use this table in your report)")
    print(f"Confirmed links: {len(yes)} of {len(rows)} candidate rows; with a DBpedia page: {len(titles)}; triples: {len(g)}")
    print("Wrote rdf/external_links_artifacts.ttl")


if __name__ == "__main__":
    cmds = {"countries": cmd_countries, "candidates": cmd_candidates, "confirm": cmd_confirm, "rate": cmd_rate, "build": cmd_build}
    if len(sys.argv) < 2 or sys.argv[1] not in cmds:
        sys.exit("usage: python3 python/external_links.py [countries|candidates|confirm|rate|build]")
    cmds[sys.argv[1]]()
