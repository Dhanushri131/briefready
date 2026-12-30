#!/usr/bin/env python3
"""
BriefReady Full Dataset Extractor (Zero External Dependencies!)
Uses only Python stdlib (zipfile + xml.etree.ElementTree + json).

Reads the 3 BriefReady Excel (.xlsx) workbooks and writes EVERY domain,
subdomain (~30 domains, ~132 subdomains), feature, page, integration,
constraint, risk, colour palette, vague term, classification rule, and
question into:
    e:\\Freelancers\\src\\lib\\dataset-generated.json

Usage (PowerShell):
    python scripts/extract-datasets.py
Or pass custom folder/file paths:
    python scripts/extract-datasets.py "path/to/file1.xlsx" "path/to/file2.xlsx" "path/to/file3.xlsx"
"""

import glob
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
NS_REL = "http://schemas.openxmlformats.org/package/2006/relationships"
NS_DOCREL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "src", "lib", "dataset-generated.json")

DEFAULT_XLSX_CANDIDATES = [
    r"C:\Users\Hp\.gemini\antigravity\brain\93ceccc5-1647-4ba1-80d3-494dc1fca257\.user_uploaded\media_1798553982619_66b5b0e8.xlsx",
    r"C:\Users\Hp\.gemini\antigravity\brain\93ceccc5-1647-4ba1-80d3-494dc1fca257\.user_uploaded\media_1798553982705_3b1a4b1d.xlsx",
    r"C:\Users\Hp\.gemini\antigravity\brain\93ceccc5-1647-4ba1-80d3-494dc1fca257\.user_uploaded\media_1798553993712_5d4e05dc.xlsx",
]


def col_to_index(cell_ref: str) -> int:
    m = re.match(r"([A-Z]+)", cell_ref or "")
    if not m:
        return 0
    idx = 0
    for ch in m.group(1):
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return idx - 1


def read_xlsx_sheets(xlsx_path: str) -> dict[str, list[dict[str, str]]]:
    """Reads all worksheets in an .xlsx file into {sheet_name: [row_dict, ...]}."""
    sheets_data: dict[str, list[dict[str, str]]] = {}
    with zipfile.ZipFile(xlsx_path, "r") as z:
        # Shared strings
        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall(f"{{{NS_MAIN}}}si"):
                parts = [t.text or "" for t in si.iter(f"{{{NS_MAIN}}}t")]
                shared_strings.append("".join(parts))

        # Workbook relationships: rId -> target path
        rid_to_target: dict[str, str] = {}
        rels_root = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        for rel in rels_root.findall(f"{{{NS_REL}}}Relationship"):
            rid = rel.attrib.get("Id", "")
            target = rel.attrib.get("Target", "").lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target
            rid_to_target[rid] = target

        # Sheet names
        wb_root = ET.fromstring(z.read("xl/workbook.xml"))
        sheet_elems = wb_root.findall(f".//{{{NS_MAIN}}}sheet")

        for sh in sheet_elems:
            name = sh.attrib.get("name", "Sheet")
            rid = sh.attrib.get(f"{{{NS_DOCREL}}}id", "")
            target = rid_to_target.get(rid)
            if not target or target not in z.namelist():
                continue

            ws_root = ET.fromstring(z.read(target))
            rows_raw: list[list[str]] = []

            for row_el in ws_root.findall(f".//{{{NS_MAIN}}}sheetData/{{{NS_MAIN}}}row"):
                row_map: dict[int, str] = {}
                max_col = -1
                for c_el in row_el.findall(f"{{{NS_MAIN}}}c"):
                    ref = c_el.attrib.get("r", "A1")
                    c_idx = col_to_index(ref)
                    c_type = c_el.attrib.get("t", "")
                    val = ""
                    if c_type == "inlineStr":
                        val = "".join(t.text or "" for t in c_el.iter(f"{{{NS_MAIN}}}t"))
                    else:
                        v_el = c_el.find(f"{{{NS_MAIN}}}v")
                        if v_el is not None and v_el.text is not None:
                            raw_v = v_el.text
                            if c_type == "s":
                                s_idx = int(raw_v)
                                val = shared_strings[s_idx] if s_idx < len(shared_strings) else raw_v
                            else:
                                val = raw_v
                    row_map[c_idx] = val.strip()
                    if c_idx > max_col:
                        max_col = c_idx

                if max_col >= 0:
                    rows_raw.append([row_map.get(i, "") for i in range(max_col + 1)])

            if not rows_raw:
                sheets_data[name] = []
                continue

            # Find header row (first row with >= 2 non-empty cells)
            header_idx = 0
            for i, r in enumerate(rows_raw[:10]):
                if sum(1 for cell in r if cell.strip()) >= 2:
                    header_idx = i
                    break

            headers = [h.strip() or f"col_{i}" for i, h in enumerate(rows_raw[header_idx])]
            dict_rows: list[dict[str, str]] = []
            for r in rows_raw[header_idx + 1 :]:
                if not any(cell.strip() for cell in r):
                    continue
                obj = {
                    headers[i]: (r[i].strip() if i < len(r) else "")
                    for i in range(len(headers))
                }
                dict_rows.append(obj)

            sheets_data[name] = dict_rows
    return sheets_data


def pick_val(row: dict[str, str], *candidates: str) -> str:
    lower_map = {k.lower().strip(): v for k, v in row.items()}
    for cand in candidates:
        c = cand.lower()
        for k, v in lower_map.items():
            if c in k and v:
                return v
    return ""


def split_list(val: str) -> list[str]:
    if not val:
        return []
    items = re.split(r"[;\n•|,]+", val)
    return [it.strip(" -\t\r") for it in items if it.strip(" -\t\r")]


def slug_keywords(domain: str, subdomain: str, extra: str = "") -> list[str]:
    raw = f"{domain} {subdomain} {extra}".lower()
    words = re.findall(r"[a-z0-9][a-z0-9\-/]{2,}", raw)
    stop = {"and", "the", "for", "with", "web", "website", "app", "portal", "system", "management", "platform", "service", "services", "general", "other"}
    out = []
    seen = set()
    for w in words:
        w = w.strip("-/")
        if len(w) >= 3 and w not in stop and w not in seen:
            seen.add(w)
            out.append(w)
    return out[:18]


def discover_files(args: list[str]) -> list[str]:
    if args:
        return [p for p in args if os.path.isfile(p)]
    found = [p for p in DEFAULT_XLSX_CANDIDATES if os.path.isfile(p)]
    if found:
        return found
    # Also scan current folder and Downloads
    for pattern in ("*.xlsx", os.path.expanduser("~/Downloads/BriefReady*.xlsx")):
        found.extend(glob.glob(pattern))
    return sorted(set(found))


def main():
    files = discover_files(sys.argv[1:])
    if not files:
        print("ERROR: No .xlsx files found. Pass the 3 workbook paths as arguments.")
        sys.exit(1)

    print(f"Reading {len(files)} Excel workbooks...")
    all_sheets: dict[str, list[dict[str, str]]] = {}
    for fp in files:
        print(f"  - {os.path.basename(fp)}")
        sheets = read_xlsx_sheets(fp)
        for sname, rows in sheets.items():
            print(f"      sheet '{sname}': {len(rows)} rows")
            all_sheets[sname] = rows

    # Collect domains/subdomains
    profiles_by_key: dict[str, dict] = {}
    unique_domains: set[str] = set()
    unique_subdomains: set[str] = set()
    palettes_by_domain: dict[str, dict] = {}
    questions_by_domain: dict[str, list[str]] = {}
    vague_terms: list[dict] = []
    classification_rules: list[dict] = []

    # 1. Extract Colour Palettes
    for sname, rows in all_sheets.items():
        if "palette" in sname.lower() or "colour" in sname.lower() or "color" in sname.lower():
            for row in rows:
                dom = pick_val(row, "domain", "category", "profile")
                sub = pick_val(row, "subdomain", "sub-domain")
                primary = pick_val(row, "primary")
                secondary = pick_val(row, "secondary")
                bg = pick_val(row, "background", "bg") or "#FFFFFF"
                accent = pick_val(row, "accent") or secondary or "#2563EB"
                text = pick_val(row, "text") or "#111827"
                rationale = pick_val(row, "rationale", "note", "reason", "usage", "mood")
                pname = pick_val(row, "palette name", "name", "theme") or f"{dom} Palette"
                if dom and primary.startswith("#"):
                    key = (sub or dom).lower().strip()
                    palettes_by_domain[key] = {
                        "name": pname,
                        "primary": primary,
                        "secondary": secondary or "#2563EB",
                        "background": bg,
                        "accent": accent,
                        "text": text,
                        "rationale": rationale or f"Extracted from {sname} for {dom}.",
                    }
                    palettes_by_domain.setdefault(dom.lower().strip(), palettes_by_domain[key])

    # 2. Extract Domain & Subdomain Profiles
    for sname, rows in all_sheets.items():
        sl = sname.lower()
        if any(k in sl for k in ("domain_subdomain", "profile", "domain_list", "subdomain", "domains")):
            if "question" in sl:
                continue
            for idx, row in enumerate(rows):
                dom = pick_val(row, "domain")
                sub = pick_val(row, "subdomain", "sub-domain", "sub domain", "project type")
                pid = pick_val(row, "profile_id", "profile id", "id", "code") or f"DS-{idx+1:03d}"
                if not dom:
                    continue
                dom_clean = dom.strip()
                sub_clean = (sub or dom_clean).strip()
                key = f"{dom_clean.lower()}::{sub_clean.lower()}"
                unique_domains.add(dom_clean)
                unique_subdomains.add(f"{dom_clean} -> {sub_clean}")

                features = split_list(pick_val(row, "feature", "suggested_feature", "core feature"))
                pages = split_list(pick_val(row, "page", "module", "screen"))
                users = split_list(pick_val(row, "user", "role", "audience"))
                goals = split_list(pick_val(row, "goal", "objective", "purpose"))
                integrations = split_list(pick_val(row, "integration", "api", "third-party"))
                constraints = split_list(pick_val(row, "constraint", "compliance", "requirement"))
                risks = split_list(pick_val(row, "risk", "pitfall"))
                techs = split_list(pick_val(row, "tech", "stack", "tool"))
                layout = pick_val(row, "layout", "ui")
                kw = split_list(pick_val(row, "keyword", "trigger", "tag"))
                if not kw:
                    kw = slug_keywords(dom_clean, sub_clean, " ".join(features[:6]))

                if key not in profiles_by_key:
                    profiles_by_key[key] = {
                        "profileId": pid,
                        "domain": dom_clean,
                        "subdomain": sub_clean,
                        "keywords": kw,
                        "typicalUsers": users or ["Customer / User", "Staff", "Administrator"],
                        "goals": goals or [f"Deliver a clear {sub_clean} experience"],
                        "pages": pages or ["Home", "About", "Services / Catalogue", "Contact"],
                        "suggestedFeatures": features,
                        "integrations": integrations,
                        "constraints": constraints,
                        "risks": risks,
                        "technologies": techs or ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL"],
                        "layout": layout or f"Modern responsive layout tailored for {sub_clean}.",
                        "palette": palettes_by_domain.get(sub_clean.lower())
                            or palettes_by_domain.get(dom_clean.lower())
                            or {
                                "name": f"{dom_clean} Navy",
                                "primary": "#1E3A8A",
                                "secondary": "#2563EB",
                                "background": "#FFFFFF",
                                "accent": "#F59E0B",
                                "text": "#111827",
                                "rationale": f"Default balanced palette for {dom_clean}.",
                            },
                        "questions": [],
                    }
                else:
                    # Merge additional details if row appears in another sheet
                    existing = profiles_by_key[key]
                    existing["suggestedFeatures"] = list(dict.fromkeys(existing["suggestedFeatures"] + features))
                    existing["pages"] = list(dict.fromkeys(existing["pages"] + pages))
                    existing["integrations"] = list(dict.fromkeys(existing["integrations"] + integrations))

    # 3. Extract Questions from all Question sheets (31 Domains)
    total_questions = 0
    for sname, rows in all_sheets.items():
        if "question" in sname.lower():
            for row in rows:
                dom = pick_val(row, "domain", "category")
                sub = pick_val(row, "subdomain", "sub-domain")
                q = pick_val(row, "question", "prompt", "ask")
                if not q:
                    continue
                total_questions += 1
                if dom:
                    dkey = dom.lower().strip()
                    questions_by_domain.setdefault(dkey, [])
                    if q not in questions_by_domain[dkey] and len(questions_by_domain[dkey]) < 20:
                        questions_by_domain[dkey].append(q)
                    unique_domains.add(dom.strip())
                if sub and dom:
                    unique_subdomains.add(f"{dom.strip()} -> {sub.strip()}")

    # Attach questions to matching profiles
    for prof in profiles_by_key.values():
        qs = questions_by_domain.get(prof["domain"].lower(), [])
        if qs:
            prof["questions"] = qs[:10]

    # 4. Extract Vague Terms
    for sname, rows in all_sheets.items():
        if "vague" in sname.lower():
            for row in rows:
                term = pick_val(row, "term", "word", "phrase")
                why = pick_val(row, "why", "issue", "reason", "unclear")
                guide = pick_val(row, "guidance", "question", "clarif", "ask")
                if term:
                    vague_terms.append({"term": term, "whyUnclear": why or "Vague requirement", "guidance": guide or "Ask for concrete criteria."})

    # 5. Extract Classification Rules
    for sname, rows in all_sheets.items():
        if "classification_rules" in sname.lower():
            for idx, row in enumerate(rows):
                rid = pick_val(row, "id", "rule_id") or f"CLS-R{idx+1:02d}"
                name = pick_val(row, "name", "rule", "label", "category")
                defn = pick_val(row, "definition", "description")
                if name and defn:
                    classification_rules.append({
                        "id": rid,
                        "name": name,
                        "definition": defn,
                        "signal": pick_val(row, "signal", "trigger"),
                        "doNotDo": pick_val(row, "do not", "avoid"),
                        "handling": pick_val(row, "handling", "action"),
                        "example": pick_val(row, "example"),
                    })

    # Build final JSON
    profiles_list = list(profiles_by_key.values())
    payload = {
        "generated": True,
        "stats": {
            "domainCount": len(unique_domains),
            "subdomainCount": len(unique_subdomains),
            "profileCount": len(profiles_list),
            "questionCount": total_questions,
            "vagueTermCount": len(vague_terms),
            "ruleCount": len(classification_rules),
            "workbookCount": len(files),
            "sheetCount": len(all_sheets),
        },
        "domains": sorted(unique_domains),
        "profiles": profiles_list,
        "vagueTerms": vague_terms,
        "classificationRules": classification_rules,
    }

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    print("\n=== EXTRACTION COMPLETE ===")
    print(f"Domains found:         {payload['stats']['domainCount']}")
    print(f"Subdomains found:      {payload['stats']['subdomainCount']}")
    print(f"Full profiles saved:   {payload['stats']['profileCount']}")
    print(f"Questions indexed:     {payload['stats']['questionCount']}")
    print(f"Vague terms saved:     {payload['stats']['vagueTermCount']}")
    print(f"Classification rules:  {payload['stats']['ruleCount']}")
    print(f"Output written to:     {os.path.abspath(OUT_PATH)}")


if __name__ == "__main__":
    main()
