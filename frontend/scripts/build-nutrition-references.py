#!/usr/bin/env python3
"""
HGC Nutrition – Referenzwerte-Importer.

Erzeugt zwei statische JSON-Dateien in frontend/public/data/:

  nutrition-reference-dge.json      DGE/ÖGE-Referenzwerte (3. Auflage 2025)
  nutrition-reference-eu-nrv.json   EU-NRV nach VO (EU) 1169/2011, Anhang XIII

Beide Dateien sind reine Referenzdaten. Sie werden NICHT vom BLS-Katalog
überschrieben und enthalten keine Nutzerdaten.

Quellen:
  - DGE/ÖGE-Referenzwerte-Tool (XLSX-Export pro Filterkombination)
  - Publications Office / Cellar, CELEX 02011R1169-20250401 (XHTML)

Voraussetzungen (nur für diesen Build-Schritt, nicht für die App):
  pip install openpyxl beautifulsoup4 lxml

Ausführen (aus frontend/):
  python scripts/build-nutrition-references.py
"""

from __future__ import annotations

import io
import json
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from bs4 import BeautifulSoup
from openpyxl import load_workbook

SCRIPT_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = SCRIPT_DIR.parent
DATA_DIR = FRONTEND_DIR / "public" / "data"
CATALOG_PATH = DATA_DIR / "nutrition-nutrients.json"
OUT_DGE = DATA_DIR / "nutrition-reference-dge.json"
OUT_EU = DATA_DIR / "nutrition-reference-eu-nrv.json"

DGE_URL = "https://www.dge.de/wissenschaft/referenzwerte-tool"
DGE_EXPORT_URL = (
    DGE_URL
    + "?tx_dmnutrients_nutrientfilter%5Baction%5D=xls"
    + "&tx_dmnutrients_nutrientfilter%5Bcontroller%5D=Nutrient"
    + "&type=162429"
)
# Interne IDs des DGE-Tools. Sie können sich mit einem Website-Update ändern;
# der Importer prüft deshalb die erwarteten Zeilen- und Gruppenzahlen.
DGE_GENDERS = "f,m"
DGE_POPULATION_GROUPS = "684,689,696,699,703"
DGE_NUTRIENT_GROUPS = "633,634,648,664,682"

EU_CELEX = "02011R1169-20250401"
EU_CELLAR_URL = f"https://publications.europa.eu/resource/celex/{EU_CELEX}"

USER_AGENT = "HGC nutrition reference importer (+https://github.com/)"

# DGE-Nährstoff -> BLS-Code + Einordnung.
# `match` beschreibt, wie direkt der Wert mit dem BLS-Katalog vergleichbar ist:
#   exact             gleiche Größe, ggf. nur Einheitenfaktor
#   approximate       gleiche Größe, aber leicht abweichende Definition/Einheit
#   requires-profile  Tageswert hängt von Körpergewicht, Energiebedarf oder PAL ab
#   none              kein passender BLS-Code
NUTRIENT_MAP: dict[str, dict[str, Any]] = {
    "Alkohol": {"blsCode": "ALC", "group": "Energieliefernde Nährstoffe", "match": "none", "referenceBasis": "none"},
    "Ballaststoffe": {"blsCode": "FIBT", "group": "Energieliefernde Nährstoffe", "match": "exact", "referenceBasis": "day"},
    "Biotin": {"blsCode": "BIOT", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Calcium": {"blsCode": "CA", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Chlorid": {"blsCode": "CLD", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Chrom": {"blsCode": "CR", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "EPA_DHA": {
        "blsCode": None,
        "group": "Energieliefernde Nährstoffe",
        "match": "none",
        "referenceBasis": "day",
        "note": "BLS führt EPA und DHA getrennt; kein gemeinsamer Summencode.",
    },
    "Einfach ungesättigte Fettsäuren": {"blsCode": "FAMS", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "energyPercent"},
    "Eisen": {"blsCode": "FE", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Energie": {"blsCode": "ENERCC", "group": "Energie", "match": "exact", "referenceBasis": "day"},
    "Energie bei PAL 1,4": {"blsCode": "ENERCC", "group": "Energie", "match": "requires-profile", "referenceBasis": "day", "variant": {"kind": "pal", "pal": 1.4}},
    "Energie bei PAL 1,6": {"blsCode": "ENERCC", "group": "Energie", "match": "requires-profile", "referenceBasis": "day", "variant": {"kind": "pal", "pal": 1.6}},
    "Energie bei PAL 1,8": {"blsCode": "ENERCC", "group": "Energie", "match": "requires-profile", "referenceBasis": "day", "variant": {"kind": "pal", "pal": 1.8}},
    "Fluorid": {"blsCode": "FD", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Folat": {"blsCode": "FOL", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Gesamtfett": {"blsCode": "FAT", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "energyPercent"},
    "Gesättigte Fettsäuren": {"blsCode": "FASAT", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "energyPercent"},
    "Jod": {"blsCode": "ID", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Kalium": {"blsCode": "K", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Kohlenhydrate": {"blsCode": "CHO", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "energyPercent"},
    "Kupfer": {"blsCode": "CU", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Linolsäure": {"blsCode": "F18:2CN6", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "energyPercent"},
    "Magnesium": {"blsCode": "MG", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Mangan": {"blsCode": "MN", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Mehrfach ungesättigte Fettsäuren": {"blsCode": "FAPU", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "energyPercent"},
    "Molybdän": {"blsCode": "MO", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Natrium": {"blsCode": "NA", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Niacin": {"blsCode": "NIA", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Pantothensäure": {"blsCode": "PANTAC", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Phosphor": {"blsCode": "P", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Protein": {"blsCode": "PROT625", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "bodyWeight"},
    "Riboflavin": {"blsCode": "RIBF", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Selen": {
        "blsCode": None,
        "group": "Mineralstoffe",
        "match": "none",
        "referenceBasis": "day",
        "note": "Selen ist im BLS-4.0-Katalog nicht als eigener Nährstoff enthalten.",
    },
    "Thiamin": {"blsCode": "THIA", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Vitamin A": {"blsCode": "VITAA", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Vitamin B12 (Cobalamine)": {"blsCode": "VITB12", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Vitamin B6": {"blsCode": "VITB6", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Vitamin C": {"blsCode": "VITC", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Vitamin D": {"blsCode": "VITD", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Vitamin E": {"blsCode": "VITE", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Vitamin K": {"blsCode": "VITK", "group": "Vitamine", "match": "exact", "referenceBasis": "day"},
    "Wasser": {"blsCode": "WATER", "group": "Wasser", "match": "approximate", "referenceBasis": "day"},
    "Zink": {"blsCode": "ZN", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day"},
    "Zink bei hoher Phytatzufuhr": {"blsCode": "ZN", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day", "variant": {"kind": "phytate", "level": "high"}},
    "Zink bei mittlerer Phytatzufuhr": {"blsCode": "ZN", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day", "variant": {"kind": "phytate", "level": "medium"}},
    "Zink bei niedriger Phytatzufuhr": {"blsCode": "ZN", "group": "Mineralstoffe", "match": "exact", "referenceBasis": "day", "variant": {"kind": "phytate", "level": "low"}},
    "α-Linolensäure": {"blsCode": "F18:3CN3", "group": "Energieliefernde Nährstoffe", "match": "requires-profile", "referenceBasis": "energyPercent"},
}

EU_NUTRIENT_MAP: dict[str, dict[str, Any]] = {
    "Vitamin A": {"blsCode": "VITA", "match": "approximate"},
    "Vitamin D": {"blsCode": "VITD", "match": "exact"},
    "Vitamin E": {"blsCode": "VITE", "match": "exact"},
    "Vitamin K": {"blsCode": "VITK", "match": "exact"},
    "Vitamin C": {"blsCode": "VITC", "match": "exact"},
    "Thiamin": {"blsCode": "THIA", "match": "exact"},
    "Riboflavin": {"blsCode": "RIBF", "match": "exact"},
    "Niacin": {"blsCode": "NIA", "match": "exact"},
    "Vitamin B6": {"blsCode": "VITB6", "match": "exact"},
    "Folsäure": {"blsCode": "FOLAC", "match": "exact"},
    "Vitamin B12": {"blsCode": "VITB12", "match": "exact"},
    "Biotin": {"blsCode": "BIOT", "match": "exact"},
    "Pantothensäure": {"blsCode": "PANTAC", "match": "exact"},
    "Kalium": {"blsCode": "K", "match": "exact"},
    "Chlorid": {"blsCode": "CLD", "match": "exact"},
    "Calcium": {"blsCode": "CA", "match": "exact"},
    "Phosphor": {"blsCode": "P", "match": "exact"},
    "Magnesium": {"blsCode": "MG", "match": "exact"},
    "Eisen": {"blsCode": "FE", "match": "exact"},
    "Zink": {"blsCode": "ZN", "match": "exact"},
    "Kupfer": {"blsCode": "CU", "match": "exact"},
    "Mangan": {"blsCode": "MN", "match": "exact"},
    "Fluorid": {"blsCode": "FD", "match": "exact"},
    "Selen": {"blsCode": None, "match": "none", "note": "Selen ist im BLS-4.0-Katalog nicht als eigener Nährstoff enthalten."},
    "Chrom": {"blsCode": "CR", "match": "exact"},
    "Molybdän": {"blsCode": "MO", "match": "exact"},
    "Jod": {"blsCode": "ID", "match": "exact"},
    "Energie (kJ)": {"blsCode": "ENERCJ", "match": "exact"},
    "Energie (kcal)": {"blsCode": "ENERCC", "match": "exact"},
    "Gesamtfett": {"blsCode": "FAT", "match": "exact"},
    "Gesättigte Fettsäuren": {"blsCode": "FASAT", "match": "exact"},
    "Kohlenhydrate": {"blsCode": "CHO", "match": "exact"},
    "Zucker": {"blsCode": "SUGAR", "match": "exact"},
    "Eiweiß": {"blsCode": "PROT625", "match": "exact"},
    "Salz": {"blsCode": "NACL", "match": "exact"},
}

GROUP_ORDER = {
    "0 bis unter 4 Monate": 0,
    "4 bis unter 12 Monate": 1,
    "1 bis unter 4 Jahre": 2,
    "4 bis unter 7 Jahre": 3,
    "7 bis unter 10 Jahre": 4,
    "10 bis unter 13 Jahre": 5,
    "13 bis unter 15 Jahre": 6,
    "15 bis unter 19 Jahre": 7,
    "19 bis unter 25 Jahre": 8,
    "25 bis unter 51 Jahre": 9,
    "51 bis unter 65 Jahre": 10,
    "65 Jahre und älter": 11,
    "1. Trimester": 12,
    "2. Trimester": 13,
    "3. Trimester": 14,
    "Stillende": 15,
}

CATEGORY_ORDER = {
    "Energie": 0,
    "Energieliefernde Nährstoffe": 1,
    "Vitamine": 2,
    "Mineralstoffe": 3,
    "Wasser": 4,
}

MASS_TO_MICROGRAM = {"g": 1_000_000.0, "mg": 1_000.0, "ug": 1.0}


def download(url: str, data: bytes | None = None, headers: dict[str, str] | None = None) -> bytes:
    request_headers = {"User-Agent": USER_AGENT}
    if headers:
        request_headers.update(headers)
    request = urllib.request.Request(url, data=data, headers=request_headers)
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def clean_text(value: Any) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        value = str(value)
    value = value.replace("\xa0", " ")
    value = re.sub(r"\s+", " ", value).strip()
    return value or None


def slugify(value: str) -> str:
    replacements = {
        "ä": "ae",
        "ö": "oe",
        "ü": "ue",
        "Ä": "Ae",
        "Ö": "Oe",
        "Ü": "Ue",
        "ß": "ss",
        "α": "alpha",
        "µ": "u",
        "μ": "u",
    }
    for source, target in replacements.items():
        value = value.replace(source, target)
    value = value.lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


def unit_base(unit: str | None) -> str | None:
    if not unit:
        return None
    value = clean_text(unit) or ""
    value = value.replace("µg", "ug").replace("μg", "ug")
    lower = value.lower()
    if lower.startswith("ug-RAE".lower()) or lower.startswith("ug-rae"):
        return "ug"
    if lower.startswith("g/kg"):
        return "g/kg"
    if "/" in lower:
        lower = lower.split("/", 1)[0].strip()
    if lower.startswith("kcal"):
        return "kcal"
    if lower.startswith("kj"):
        return "kJ"
    if lower.startswith("ug"):
        return "ug"
    if lower.startswith("mg"):
        return "mg"
    if lower.startswith("g"):
        return "g"
    if lower.startswith("ml"):
        return "ml"
    if "%" in lower:
        return "%"
    return lower


def unit_factor(source_unit: str | None, target_unit: str | None) -> float | None:
    source = unit_base(source_unit)
    target = unit_base(target_unit)
    if source is None or target is None:
        return None
    if source in MASS_TO_MICROGRAM and target in MASS_TO_MICROGRAM:
        return MASS_TO_MICROGRAM[target] / MASS_TO_MICROGRAM[source]
    if source == target:
        return 1.0
    if source == "ml" and target == "g":
        return 1.0
    return None


def parse_number(value: Any) -> int | float | None:
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return value
    if not isinstance(value, str):
        return None
    text = value.strip().replace(" ", "")
    text = text.replace(",", ".")
    if not re.fullmatch(r"-?\d+(?:\.\d+)?", text):
        return None
    number = float(text)
    return int(number) if number.is_integer() else number


def parse_reference_value(value: Any) -> dict[str, Any]:
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return {"value": value, "min": None, "max": None, "operator": None, "valueText": None, "valueKind": "number"}

    text = clean_text(value)
    if text is None:
        return {"value": None, "min": None, "max": None, "operator": None, "valueText": None, "valueKind": "none"}

    if text in {"-", "–", "—"}:
        return {"value": None, "min": None, "max": None, "operator": None, "valueText": text, "valueKind": "none"}

    range_match = re.fullmatch(r"(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)", text)
    if range_match:
        return {
            "value": None,
            "min": parse_number(range_match.group(1)),
            "max": parse_number(range_match.group(2)),
            "operator": None,
            "valueText": None,
            "valueKind": "range",
        }

    operator_match = re.fullmatch(r"(max\.|min\.|ca\.|etwa|>|<|≥|≤|≈)\s*(\d+(?:[.,]\d+)?)", text, flags=re.IGNORECASE)
    if operator_match:
        return {
            "value": parse_number(operator_match.group(2)),
            "min": None,
            "max": None,
            "operator": operator_match.group(1),
            "valueText": None,
            "valueKind": "operator",
        }

    number = parse_number(text)
    if number is not None:
        return {"value": number, "min": None, "max": None, "operator": None, "valueText": None, "valueKind": "number"}

    return {"value": None, "min": None, "max": None, "operator": None, "valueText": text, "valueKind": "text"}


def split_footnotes(value: Any) -> list[str]:
    text = clean_text(value)
    if text is None:
        return []
    return [part for part in re.split(r"[,\s]+", text) if part]


def group_id(label: str, gender: str) -> str:
    if label == "Stillende":
        return f"lactation-{gender}"
    trimester = re.fullmatch(r"(\d)\. Trimester", label)
    if trimester:
        return f"pregnancy-t{trimester.group(1)}-{gender}"
    months = re.fullmatch(r"(\d+) bis unter (\d+) Monate", label)
    if months:
        return f"infant-{months.group(1)}-{months.group(2)}-months-{gender}"
    years = re.fullmatch(r"(\d+) bis unter (\d+) Jahre", label)
    if years:
        prefix = "adult" if int(years.group(1)) >= 19 else "child"
        return f"{prefix}-{years.group(1)}-{years.group(2)}-years-{gender}"
    older = re.fullmatch(r"(\d+) Jahre und älter", label)
    if older:
        return f"adult-{older.group(1)}-plus-{gender}"
    return f"{slugify(label)}-{gender}"


def group_metadata(label: str, gender: str) -> dict[str, Any]:
    meta: dict[str, Any] = {
        "id": group_id(label, gender),
        "label": label,
        "gender": "female" if gender == "female" else "male",
    }
    months = re.fullmatch(r"(\d+) bis unter (\d+) Monate", label)
    years = re.fullmatch(r"(\d+) bis unter (\d+) Jahre", label)
    older = re.fullmatch(r"(\d+) Jahre und älter", label)
    trimester = re.fullmatch(r"(\d)\. Trimester", label)

    if months:
        meta.update({"lifeStage": "infant", "sourceGroup": "Säuglinge", "ageMin": int(months.group(1)), "ageMax": int(months.group(2)), "ageUnit": "months"})
    elif years:
        age_min = int(years.group(1))
        meta.update({
            "lifeStage": "adult" if age_min >= 19 else "child",
            "sourceGroup": "Erwachsene" if age_min >= 19 else "Kinder & Jugendliche",
            "ageMin": age_min,
            "ageMax": int(years.group(2)),
            "ageUnit": "years",
        })
    elif older:
        meta.update({"lifeStage": "adult", "sourceGroup": "Erwachsene", "ageMin": int(older.group(1)), "ageMax": None, "ageUnit": "years"})
    elif trimester:
        meta.update({"lifeStage": "pregnancy", "sourceGroup": "Schwangere", "ageMin": None, "ageMax": None, "ageUnit": None, "trimester": int(trimester.group(1))})
    elif label == "Stillende":
        meta.update({"lifeStage": "lactation", "sourceGroup": "Stillende", "ageMin": None, "ageMax": None, "ageUnit": None})
    else:
        meta.update({"lifeStage": "unknown", "sourceGroup": None, "ageMin": None, "ageMax": None, "ageUnit": None})
    return meta


def verify_dge_filters() -> None:
    """Stellt sicher, dass die internen DGE-Filter-IDs noch existieren."""
    html = download(DGE_URL).decode("utf-8", errors="replace")
    for group_id in DGE_POPULATION_GROUPS.split(","):
        if f"filter[populationgroup][{group_id}]" not in html:
            raise RuntimeError(f"DGE-Tool: Populationgroup-ID {group_id} nicht mehr vorhanden.")
    for nutrient_id in DGE_NUTRIENT_GROUPS.split(","):
        if f"filter[nutrientgroup][{nutrient_id}]" not in html:
            raise RuntimeError(f"DGE-Tool: Nutrientgroup-ID {nutrient_id} nicht mehr vorhanden.")


def build_dge(catalog: dict[str, Any]) -> dict[str, Any]:
    verify_dge_filters()
    body = urllib.parse.urlencode({
        "filter[gender]": DGE_GENDERS,
        "filter[populationgroup]": DGE_POPULATION_GROUPS,
        "filter[nutrientgroup]": DGE_NUTRIENT_GROUPS,
    }).encode("utf-8")
    xlsx_bytes = download(DGE_EXPORT_URL, data=body, headers={"Content-Type": "application/x-www-form-urlencoded"})
    if not xlsx_bytes.startswith(b"PK"):
        raise RuntimeError("DGE-Export ist keine XLSX-Datei (evtl. Website-Struktur geändert).")

    workbook = load_workbook(io.BytesIO(xlsx_bytes), data_only=True)
    if "Referenzwerte" not in workbook.sheetnames:
        raise RuntimeError("DGE-Export: Sheet 'Referenzwerte' fehlt.")

    value_rows = list(workbook["Referenzwerte"].iter_rows(min_row=2, values_only=True))
    footnote_rows = list(workbook["Fußnoten"].iter_rows(min_row=2, values_only=True)) if "Fußnoten" in workbook.sheetnames else []

    footnotes: dict[str, str] = {}
    for row in footnote_rows:
        key = clean_text(row[0])
        description = clean_text(row[1])
        if key and description:
            footnotes[key] = description

    catalog_by_code = {entry["code"]: entry for entry in catalog["nutrients"]}

    groups_by_key: dict[tuple[str, str], dict[str, Any]] = {}
    nutrient_names: list[str] = []
    for row in value_rows:
        group_label = clean_text(row[0])
        gender_label = clean_text(row[1])
        nutrient_name = clean_text(row[2])
        if not group_label or not gender_label or not nutrient_name:
            raise RuntimeError(f"DGE-Export: unvollständige Zeile: {row!r}")
        gender = "female" if gender_label == "Weiblich" else "male" if gender_label == "Männlich" else None
        if gender is None:
            raise RuntimeError(f"DGE-Export: unbekanntes Geschlecht: {gender_label!r}")
        groups_by_key.setdefault((group_label, gender), group_metadata(group_label, gender))
        if nutrient_name not in nutrient_names:
            nutrient_names.append(nutrient_name)

    groups = sorted(
        groups_by_key.values(),
        key=lambda item: (GROUP_ORDER.get(item["label"], 999), 0 if item["gender"] == "female" else 1),
    )
    group_id_by_key = {(item["label"], item["gender"]): item["id"] for item in groups}

    nutrients: list[dict[str, Any]] = []
    nutrient_id_by_name: dict[str, str] = {}
    for name in nutrient_names:
        mapping = NUTRIENT_MAP.get(name)
        if mapping is None:
            raise RuntimeError(f"DGE-Export: unbekannter Nährstoff ohne Mapping: {name!r}")
        nutrient_id = slugify(name)
        nutrient_id_by_name[name] = nutrient_id
        bls_code = mapping.get("blsCode")
        bls_entry = catalog_by_code.get(bls_code) if bls_code else None
        if bls_code and bls_entry is None:
            raise RuntimeError(f"DGE-Export: BLS-Code {bls_code!r} für {name!r} fehlt im Katalog.")

        units = sorted({clean_text(row[4]) for row in value_rows if clean_text(row[2]) == name and clean_text(row[4])})
        categories = sorted({clean_text(row[6]) for row in value_rows if clean_text(row[2]) == name and clean_text(row[6])})
        units = [unit for unit in units if unit]
        categories = [category for category in categories if category]

        nutrient = {
            "id": nutrient_id,
            "name": name,
            "group": mapping["group"],
            "units": units,
            "unit": units[0] if units else None,
            "categories": categories,
            "blsCode": bls_code,
            "blsUnit": bls_entry["unit"] if bls_entry else None,
            "unitFactor": unit_factor(units[0] if units else None, bls_entry["unit"] if bls_entry else None),
            "referenceBasis": mapping["referenceBasis"],
            "match": mapping["match"],
        }
        if "variant" in mapping:
            nutrient["variant"] = mapping["variant"]
        if "note" in mapping:
            nutrient["note"] = mapping["note"]
        nutrients.append(nutrient)

    nutrients.sort(key=lambda item: (CATEGORY_ORDER.get(item["group"], 999), item["name"]))
    nutrient_index = {item["id"]: index for index, item in enumerate(nutrients)}
    group_index = {item["id"]: index for index, item in enumerate(groups)}

    values: list[dict[str, Any]] = []
    for row in value_rows:
        group_label = clean_text(row[0])
        gender_label = clean_text(row[1])
        nutrient_name = clean_text(row[2])
        gender = "female" if gender_label == "Weiblich" else "male"
        group_key = (group_label, gender)
        nutrient_id = nutrient_id_by_name[nutrient_name]
        parsed = parse_reference_value(row[3])
        unit = clean_text(row[4])
        category = clean_text(row[6])
        note = clean_text(row[5])
        footnote_ids = split_footnotes(row[7])
        missing_footnotes = [footnote_id for footnote_id in footnote_ids if footnote_id not in footnotes]
        if missing_footnotes:
            raise RuntimeError(f"DGE-Export: unbekannte Fußnoten {missing_footnotes!r} in Zeile {row!r}")

        values.append({
            "groupId": group_id_by_key[group_key],
            "nutrientId": nutrient_id,
            "valueRaw": row[3] if isinstance(row[3], (int, float, str)) else None,
            "valueKind": parsed["valueKind"],
            "value": parsed["value"],
            "min": parsed["min"],
            "max": parsed["max"],
            "operator": parsed["operator"],
            "valueText": parsed["valueText"],
            "unit": unit,
            "category": category,
            "note": note,
            "footnoteIds": footnote_ids,
        })

    values.sort(key=lambda item: (group_index[item["groupId"]], nutrient_index[item["nutrientId"]]))

    value_types = {"number": 0, "operator": 0, "range": 0, "text": 0, "none": 0}
    for item in values:
        value_types[item["valueKind"]] += 1

    if len(values) < 1000:
        raise RuntimeError(f"DGE-Export unerwartet klein: {len(values)} Zeilen")
    if len(groups) < 20:
        raise RuntimeError(f"DGE-Export: unerwartet wenige Zielgruppen: {len(groups)}")
    if len(nutrients) < 40:
        raise RuntimeError(f"DGE-Export: unerwartet wenige Nährstoffe: {len(nutrients)}")

    return {
        "meta": {
            "schema": 1,
            "id": "dge-oege-reference-values",
            "source": "DGE/ÖGE",
            "title": "DGE/ÖGE-Referenzwerte für die Nährstoffzufuhr",
            "edition": "3. Auflage, 1. Ausgabe 2025",
            "language": "de",
            "sourceUrl": DGE_URL,
            "exportUrl": DGE_EXPORT_URL,
            "downloadedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
            "license": "DGE/ÖGE – Nutzungsrechte für eine Weitergabe prüfen.",
            "note": "Export über das DGE-Referenzwerte-Tool. Referenzwerte können Zahlen, Bereiche, Operatoren oder Freitext sein.",
            "unitFactorHint": "BLS-Wert × unitFactor ergibt den Wert in der Einheit des Referenzwerts.",
            "matchHint": "exact | approximate | requires-profile | none",
            "counts": {
                "values": len(values),
                "populationGroups": len(groups),
                "nutrients": len(nutrients),
                "footnotes": len(footnotes),
            },
            "valueTypes": value_types,
        },
        "footnotes": footnotes,
        "populationGroups": groups,
        "nutrients": nutrients,
        "values": values,
    }


def parse_eu_value(raw: str) -> tuple[float | int, str]:
    text = clean_text(raw) or ""
    text = text.replace(" ", "").replace("μ", "µ")
    match = re.fullmatch(r"(\d+(?:[.,]\d+)?)(kJ|kcal|g|mg|µg|ug)", text)
    if not match:
        raise RuntimeError(f"EU-NRV: Wert nicht parsebar: {raw!r}")
    number = parse_number(match.group(1))
    unit = match.group(2).replace("ug", "µg")
    return number, unit


def build_eu(catalog: dict[str, Any]) -> dict[str, Any]:
    html_bytes = download(EU_CELLAR_URL, headers={
        "Accept": "application/xhtml+xml",
        "Accept-Language": "deu",
    })
    soup = BeautifulSoup(html_bytes, "xml")
    annex = soup.find(id="anx_XIII")
    if annex is None:
        raise RuntimeError("EU-XHTML: Anhang XIII nicht gefunden.")
    tables = annex.find_all("table")
    if len(tables) < 2:
        raise RuntimeError(f"EU-XHTML: erwartete 2 Tabellen, gefunden {len(tables)}.")

    catalog_by_code = {entry["code"]: entry for entry in catalog["nutrients"]}
    values: list[dict[str, Any]] = []

    def add_value(label: str, unit: str, value: float | int, part: str, source_label: str | None = None) -> None:
        mapping = EU_NUTRIENT_MAP.get(label)
        if mapping is None:
            raise RuntimeError(f"EU-NRV: unbekannter Nährstoff ohne Mapping: {label!r}")
        bls_code = mapping.get("blsCode")
        bls_entry = catalog_by_code.get(bls_code) if bls_code else None
        if bls_code and bls_entry is None:
            raise RuntimeError(f"EU-NRV: BLS-Code {bls_code!r} für {label!r} fehlt im Katalog.")
        item = {
            "id": slugify(label),
            "label": label,
            "part": part,
            "valueKind": "number",
            "value": value,
            "unit": unit,
            "blsCode": bls_code,
            "blsUnit": bls_entry["unit"] if bls_entry else None,
            "unitFactor": unit_factor(unit, bls_entry["unit"] if bls_entry else None),
            "referenceBasis": "day",
            "match": mapping["match"],
        }
        if source_label and source_label != label:
            item["sourceLabel"] = source_label
        if "note" in mapping:
            item["note"] = mapping["note"]
        values.append(item)

    def clean_cell(text: str) -> str:
        text = clean_text(text) or ""
        text = text.replace("μ", "µ")
        text = re.sub(r"[►◄]\s*[A-Z]+\d*\s*", "", text)
        text = text.replace("►", "").replace("◄", "")
        return clean_text(text) or ""

    for row in tables[0].find_all("tr"):
        cells = row.find_all(["td", "th"])
        if len(cells) != 2:
            continue
        name_cell = clean_cell(cells[0].get_text(" ", strip=True))
        value_cell = clean_cell(cells[1].get_text(" ", strip=True))
        match = re.fullmatch(r"(.*?)\s*\((µg|mg|g|kcal|kJ)\)", name_cell)
        if not match:
            raise RuntimeError(f"EU-NRV: Nährstoff/Einheit nicht parsebar: {name_cell!r}")
        label = match.group(1).strip()
        unit = match.group(2)
        value = parse_number(value_cell)
        if value is None:
            raise RuntimeError(f"EU-NRV: Wert nicht numerisch: {value_cell!r}")
        add_value(label, unit, value, "A")

    part_b_labels = {
        "Gesamtfett": "Gesamtfett",
        "gesättigte Fettsäuren": "Gesättigte Fettsäuren",
        "Kohlenhydrate": "Kohlenhydrate",
        "Zucker": "Zucker",
        "Eiweiß": "Eiweiß",
        "Salz": "Salz",
    }
    for row in tables[1].find_all("tr"):
        cells = row.find_all(["td", "th"])
        if len(cells) != 2:
            continue
        label_cell = clean_cell(cells[0].get_text(" ", strip=True))
        value_cell = clean_cell(cells[1].get_text(" ", strip=True))
        if label_cell == "Energie oder Nährstoff":
            continue
        if label_cell == "Energie":
            energy_match = re.fullmatch(r"(\d+(?:[.,]\d+)?)kJ/(\d+(?:[.,]\d+)?)kcal", value_cell.replace(" ", ""))
            if not energy_match:
                raise RuntimeError(f"EU-NRV: Energie nicht parsebar: {value_cell!r}")
            add_value("Energie (kJ)", "kJ", parse_number(energy_match.group(1)), "B", label_cell)
            add_value("Energie (kcal)", "kcal", parse_number(energy_match.group(2)), "B", label_cell)
            continue
        label = part_b_labels.get(label_cell)
        if label is None:
            raise RuntimeError(f"EU-NRV: unbekannter Part-B-Nährstoff: {label_cell!r}")
        value, unit = parse_eu_value(value_cell)
        add_value(label, unit, value, "B", label_cell)

    expected_part_a = 27
    expected_part_b = 8
    if len([item for item in values if item["part"] == "A"]) != expected_part_a:
        raise RuntimeError("EU-NRV: Part A hat nicht 27 Einträge.")
    if len([item for item in values if item["part"] == "B"]) != expected_part_b:
        raise RuntimeError("EU-NRV: Part B hat nicht 8 Einträge.")

    return {
        "meta": {
            "schema": 1,
            "id": "eu-nrv-1169-2011",
            "source": "Verordnung (EU) Nr. 1169/2011, Anhang XIII",
            "title": "Referenzmengen für die tägliche Zufuhr (Erwachsene)",
            "version": "consolidated 2025-04-01",
            "celex": EU_CELEX,
            "language": "de",
            "sourceUrl": EU_CELLAR_URL,
            "humanUrl": "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:02011R1169-20250401",
            "downloadedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
            "license": "© Europäische Union; Weiterverwendung mit Quellenangabe gestattet (Beschluss 2011/833/EU).",
            "note": "NRV sind Kennzeichnungswerte für Erwachsene, keine individualisierten Empfehlungen.",
            "unitFactorHint": "BLS-Wert × unitFactor ergibt den Wert in der Einheit des Referenzwerts.",
            "matchHint": "exact | approximate | requires-profile | none",
            "counts": {
                "values": len(values),
                "partA": expected_part_a,
                "partB": expected_part_b,
            },
        },
        "values": values,
    }


def write_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="\n") as handle:
        json.dump(data, handle, ensure_ascii=False, separators=(",", ":"))
        handle.write("\n")


def main() -> int:
    if not CATALOG_PATH.exists():
        print(f"Katalog fehlt: {CATALOG_PATH}", file=sys.stderr)
        return 1

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    dge = build_dge(catalog)
    eu = build_eu(catalog)
    write_json(OUT_DGE, dge)
    write_json(OUT_EU, eu)

    print(f"DGE: {dge['meta']['counts']} -> {OUT_DGE}")
    print(f"EU:  {eu['meta']['counts']} -> {OUT_EU}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
