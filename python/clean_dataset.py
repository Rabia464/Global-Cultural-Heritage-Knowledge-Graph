"""
Chunk 2: clean the SCALE dataset into one tidy CSV.

Run from the project root (Global-Cultural-Heritage-Knowledge-Graph/):
    python python/clean_dataset.py

Input : dataset/original/SCALE-Cultural-Data/data/*.xlsx   (7 files, 1 sheet per country)
Output: dataset/cleaned_scale.csv
        dataset/removed_records.csv
        dataset/cleaning_log.md
"""
import glob
import os
import re
import sys
import unicodedata

import pandas as pd

IN_DIR = sys.argv[1] if len(sys.argv) > 1 else "dataset/original/SCALE-Cultural-Data/data"
OUT_CSV = "dataset/cleaned_scale.csv"
OUT_REMOVED = "dataset/removed_records.csv"
OUT_LOG = "dataset/cleaning_log.md"

# sheet name -> (clean country name, ISO 3166-1 alpha-2)
COUNTRIES = {
    "India": ("India", "IN"), "South Korea": ("South Korea", "KR"), "China": ("China", "CN"),
    "Thailand": ("Thailand", "TH"), "Japan": ("Japan", "JP"), "Indonesia": ("Indonesia", "ID"),
    "UAE": ("United Arab Emirates", "AE"), "Iran": ("Iran", "IR"), "Ethiopia": ("Ethiopia", "ET"),
    "South Africa": ("South Africa", "ZA"), "Morocco": ("Morocco", "MA"), "Ghana": ("Ghana", "GH"),
    "Nigeria": ("Nigeria", "NG"), "Canada": ("Canada", "CA"), "Mexico": ("Mexico", "MX"),
    "USA": ("United States", "US"), "Argentina": ("Argentina", "AR"), "Colombia": ("Colombia", "CO"),
    "Peru": ("Peru", "PE"), "Brazil": ("Brazil", "BR"), "France": ("France", "FR"),
    "Armenia": ("Armenia", "AM"), "Greece": ("Greece", "GR"), "Spain": ("Spain", "ES"),
    "Germany": ("Germany", "DE"), "Portugal": ("Portugal", "PT"), "Australia": ("Australia", "AU"),
    "Italy": ("Italy", "IT"), "Russia": ("Russia", "RU"),
}

# file stem -> (category label, short code for IDs, proposed ontology class)
CATEGORIES = {
    "cuisine": ("cuisine", "cui", "Dish"),
    "clothing_and_accessories": ("clothing_and_accessories", "clo", "ClothingItem"),
    "holidays_and_festivals": ("holidays_and_festivals", "hol", "FestivalOrHoliday"),
    "landmarks": ("landmarks", "lan", "Landmark"),
    "historical_events": ("historical_events", "his", "HistoricalEvent"),
    "sports_people": ("sports_people", "spp", "Sportsperson"),
    "sports_teams": ("sports_teams", "spt", "SportsTeam"),
}


def clean_text(v):
    """NFC-normalise, turn odd whitespace into plain spaces, collapse runs, strip."""
    if not isinstance(v, str):
        return None
    v = unicodedata.normalize("NFC", v)
    v = v.replace("\u00a0", " ").replace("\u200b", "").replace("\ufeff", "")
    v = re.sub(r"\s+", " ", v).strip()
    return v or None


def fold(v):
    """Accent- and case-insensitive key, used only to FLAG near-duplicates."""
    d = unicodedata.normalize("NFKD", v.casefold())
    return "".join(c for c in d if not unicodedata.combining(c))


records, removed = [], []
for path in sorted(glob.glob(os.path.join(IN_DIR, "*.xlsx"))):
    stem = os.path.splitext(os.path.basename(path))[0]
    if stem not in CATEGORIES:
        print("Skipping unknown file:", stem)
        continue
    cat, code, cls = CATEGORIES[stem]
    xl = pd.ExcelFile(path)
    for sheet in xl.sheet_names:
        country, iso = COUNTRIES[sheet]
        df = xl.parse(sheet)
        for i, row in df.iterrows():
            src_row = i + 2  # Excel row number (row 1 is the header)
            item = clean_text(row.get("Item"))
            tr = clean_text(row.get("Translation")) if "Translation" in df.columns else None
            rec = {
                "record_id": f"{iso}_{code}_{src_row:03d}",
                "country": country,
                "iso_code": iso,
                "category": cat,
                "proposed_class": cls,
                "item_name": item,
                "translation": tr,
                "source_file": f"{stem}.xlsx",
                "source_sheet": sheet,
                "source_row": src_row,
            }
            if item is None:
                rec["reason"] = "missing Item (English name)"
                removed.append(rec)
            else:
                records.append(rec)

df = pd.DataFrame(records)

# Exact duplicates inside the same country + category (expected: none)
exact = df.duplicated(subset=["country", "category", "item_name"], keep="first")
for _, r in df[exact].iterrows():
    removed.append({**r.to_dict(), "reason": "exact duplicate in same country+category"})
df = df[~exact].copy()

# FLAGS (nothing deleted for these)
df["fold_key"] = df["item_name"].map(fold)
df["near_duplicate_flag"] = df.duplicated(subset=["country", "category", "fold_key"], keep=False)
n_countries = df.groupby(["category", "fold_key"])["country"].transform("nunique")
df["shared_across_countries"] = n_countries
df["multi_country_flag"] = n_countries > 1
n_cats = df.groupby(["country", "fold_key"])["category"].transform("nunique")
df["multi_category_flag"] = n_cats > 1
df["translation_same_as_item"] = df["translation"].notna() & (df["translation"].str.casefold() == df["item_name"].str.casefold())
df = df.drop(columns="fold_key")

cols = ["record_id", "country", "iso_code", "category", "proposed_class", "item_name", "translation",
        "translation_same_as_item", "multi_country_flag", "shared_across_countries",
        "multi_category_flag", "near_duplicate_flag", "source_file", "source_sheet", "source_row"]
df = df[cols].sort_values(["country", "category", "source_row"]).reset_index(drop=True)

assert df["record_id"].is_unique, "record_id must be unique"
os.makedirs("dataset", exist_ok=True)
df.to_csv(OUT_CSV, index=False, encoding="utf-8-sig")
rem = pd.DataFrame(removed)
if not rem.empty:
    rem.to_csv(OUT_REMOVED, index=False, encoding="utf-8-sig")

log = [
    "# Cleaning log", "",
    f"- Input files: {len(glob.glob(os.path.join(IN_DIR, '*.xlsx')))}",
    f"- Records kept: {len(df)}",
    f"- Records removed: {len(rem)}",
    f"- Countries: {df['country'].nunique()}  Categories: {df['category'].nunique()}",
    f"- Records with a translation: {int(df['translation'].notna().sum())}",
    f"- multi_country_flag = True: {int(df['multi_country_flag'].sum())} records",
    f"- multi_category_flag = True: {int(df['multi_category_flag'].sum())} records",
    f"- near_duplicate_flag = True: {int(df['near_duplicate_flag'].sum())} records (flagged, not deleted)",
    "", "## Removed records",
]
if rem.empty:
    log.append("None.")
else:
    for _, r in rem.iterrows():
        log.append(f"- {r['record_id']} ({r['source_file']}, sheet {r['source_sheet']}, row {r['source_row']}): {r['reason']}")
open(OUT_LOG, "w", encoding="utf-8").write("\n".join(log) + "\n")
print("\n".join(log))
