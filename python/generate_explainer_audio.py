"""
Generate narrated voiceover audio tracks (.m4a) for the 7-scene animated explainer video
using macOS `say` and `afconvert`, and write frontend/public/audio/manifest.json.
"""
import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "frontend" / "public" / "audio"

SCENES = [
    {
        "id": "scene1_intro",
        "title": "1. Introduction & Vision",
        "text": (
            "Welcome to the Global Cultural Heritage Knowledge Graph. "
            "Cultural knowledge is often trapped in disconnected spreadsheets. "
            "In this project, built for AI 311 Knowledge Representation and Problem Solving, "
            "we transform raw cultural data across 29 countries and 7 categories "
            "into a connected, machine-readable OWL 2 Knowledge Graph."
        ),
    },
    {
        "id": "scene2_data",
        "title": "2. SCALE Dataset & Cleaning",
        "text": (
            "Our foundation is Google Research's SCALE Cultural Data: "
            "7 Excel workbooks containing 203 country sheets and 18,870 records "
            "spanning cuisine, clothing, festivals, landmarks, history, and sports. "
            "Our Python cleaning pipeline normalizes Unicode, standardizes country names, "
            "assigns ISO codes, and removes one invalid entry, leaving 18,869 clean records with full provenance."
        ),
    },
    {
        "id": "scene3_ontology",
        "title": "3. OWL 2 Ontology Schema",
        "text": (
            "Next, we designed an OWL 2 ontology with 21 named classes, 9 object properties, "
            "and 8 datatype properties. Functional properties ensure every artifact has one category "
            "and every country belongs to one continent. Defined classes like Shared Artifact, "
            "Asian Artifact, and Non-Sports Artifact enable automated semantic classification."
        ),
    },
    {
        "id": "scene4_rdf",
        "title": "4. RDF Graph & Merging",
        "text": (
            "Converting the cleaned data into Turtle produces 190,240 RDF triples "
            "and 18,823 cultural artifacts. Identical dishes, garments, and landmarks "
            "across borders are merged into 34 Shared Artifacts linked to multiple countries, "
            "while 9,924 native-language names preserve local cultural identity."
        ),
    },
    {
        "id": "scene5_links",
        "title": "5. Linked Open Data",
        "text": (
            "To connect our graph to the wider Semantic Web, we linked all 29 countries "
            "to Wikidata, DBpedia, and GeoNames using owl same-as. "
            "We also curated 27 Wikidata and 16 DBpedia links for individual artifacts, "
            "enabling federated SPARQL queries across external knowledge bases."
        ),
    },
    {
        "id": "scene6_reasoning",
        "title": "6. HermiT Reasoning & Testing",
        "text": (
            "We verified the ontology using the HermiT reasoner. "
            "Every hand-annotated individual was classified into its expected inferred class, "
            "including 2 shared artifacts, 11 Asian artifacts, and 10 non-sports artifacts. "
            "Two negative test ontologies also triggered expected inconsistencies, proving our axioms hold."
        ),
    },
    {
        "id": "scene7_sparql",
        "title": "7. SPARQL Queries & Interactive App",
        "text": (
            "Finally, 12 competency queries validate the graph, from counting 68 festivals in Japan "
            "to comparing 5,800 sports items against 13,023 non-sports artifacts. "
            "Explore every triple, country subgraph, and SPARQL query interactively right here in the app. "
            "Thank you for watching!"
        ),
    },
]


def get_duration(path: Path) -> float:
    out = subprocess.check_output(["afinfo", str(path)], text=True)
    m = re.search(r"estimated duration:\s*([\d.]+)\s*sec", out)
    if m:
        return float(m.group(1))
    return 18.0


def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    manifest = []
    total = 0.0

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for scene in SCENES:
            aiff_path = tmp_dir / f"{scene['id']}.aiff"
            m4a_path = AUDIO_DIR / f"{scene['id']}.m4a"

            subprocess.run(
                ["say", "-v", "Samantha", "-r", "175", "-o", str(aiff_path), scene["text"]],
                check=True,
            )
            subprocess.run(
                ["afconvert", "-f", "m4af", "-d", "aac", str(aiff_path), str(m4a_path)],
                check=True,
            )
            dur = round(get_duration(m4a_path) + 0.8, 2)  # +0.8s breathing room between scenes
            total += dur
            manifest.append({
                "id": scene["id"],
                "title": scene["title"],
                "audioUrl": f"/audio/{scene['id']}.m4a",
                "duration": dur,
                "narration": scene["text"],
            })
            print(f"Generated {m4a_path.name}: {dur}s")

    (AUDIO_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Total explainer duration: {total:.1f}s ({total/60:.2f} min)")


if __name__ == "__main__":
    main()
