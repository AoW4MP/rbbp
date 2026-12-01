"""Refresh canonical wiki descriptions from an active RbBP bridge export."""

import argparse
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2] / "Data"
FIELDS = {
    "HeroSkills.json": "FScreenDescriptionLink",
    "StructureUpgrades.json": "FScreenDescriptionLink",
    "Spells.json": "FScreenDescription",
}
REFERENCE = re.compile(r"\{(GLOBAL\.[\w.]+)\}")
LOCALIZATION = re.compile(r"\{LOC\.([\w@]+)\}")
BULLET_TAG = re.compile(r"\[bulletlist\]|\[bullet/\]|\[/bulletlist\]")
REALM_TRAITS = {
    "RBBP@EMPIRE_CORE@REALM_TRAITS@CONSEQUENCES_OF_DEFEAT":
        "Interface/Header/RbbP_RealmTraits_ConsequencesofDefeat.png",
    "RBBP@EMPIRE_CORE@REALM_TRAITS@MARTIAL_DISCIPLINE":
        "Interface/Header/RbbP_RealmTraits_MartialDiscipline.png",
}
GIANT_SOURCES = {
    f"{kind} Giant King Concept":
        f"DLC@GIANTKINGS@TRAITS_BACKGROUND_CHARACTERS@MAIN_TYPE@GIANT_KING_{kind.upper()}"
    for kind in ("Frost", "Fire", "Stone", "Storm")
}
CONCEPT_SOURCES = {
    "GLOBAL.MagicVictoryConcept": ("Magic Victory Concept", "Magic Victory"),
    "GLOBAL.ExpansionVictoryConcept": ("Expansion Victory Concept", "Expansion Victory"),
    "GLOBAL.ArcaneInspirationConcept": ("Arcane Inspiration Concept", "Arcane Inspiration"),
    "GLOBAL.CombatCastingPointConcept": ("Combat Casting Point Concept", "Combat Casting Points"),
    "GLOBAL.WorldMapCastingPointConcept": ("World Map Casting Point Concept", "World Map Casting Points"),
    "GLOBAL.EchoInfusionConcept": ("Echo Infusion Concept", "Echo Infusion"),
    "GLOBAL.PvEVassalConcept": ("PvE Vassal Concept", "City Vassalage"),
    "GLOBAL.ProvinceAnnexationConcept": ("Province Annexation Concept", "Province Annexation"),
    "GLOBAL.AggressiveExpansionConcept": ("Nomad Conquerors - Aggressive Annexation - Concept", "Aggressive Annexation"),
    "GLOBAL.Devotion0Concept": ("Devotion - Neutral Concept", "Sacred Oath Neutral"),
}


def load(path):
    return json.loads(path.read_bytes())


def render_bullets(value):
    open_items = []

    def replace(match):
        tag = match[0]
        if tag == "[bulletlist]":
            open_items.append(False)
            return "<bulletlist>"
        if not open_items:
            return tag
        if tag == "[bullet/]":
            prefix = "</bullet>" if open_items[-1] else ""
            open_items[-1] = True
            return prefix + "<bullet>"
        return ("</bullet>" if open_items.pop() else "") + "</bulletlist>"

    result = BULLET_TAG.sub(replace, value)
    return None if open_items else result


def render(value, references):
    def link(match):
        key = match[1].removesuffix(".Hyperlink").removesuffix(".Name")
        reference = references.get(key, {})
        name = reference.get("name")
        if not name:
            return match[0]
        return f"[hyperlink,{key}]{name}[/hyperlink]" if reference.get("description") or reference.get("descriptionId") else name

    value = REFERENCE.sub(link, value)
    if "{" in value or "}" in value:
        return None
    value = re.sub(r"<<[a-zA-Z,]+:(.*?)>>", r"\1", value)
    value = value.replace("[helpcolor]", "").replace("[/helpcolor]", "")
    value = render_bullets(value)
    if value is None:
        return None
    value = re.sub(r"\[(\w+)/\]", r"<\1></\1>", value)
    if re.search(r"<<|>>|\[/?(?!hyperlink\b)[A-Za-z_][\w,.:>-]*\]", value):
        return None
    return value.replace("<br></br>", "<br>").strip()


def substitute(value, fields, ancestors=frozenset()):
    def replace(match):
        key = match[1]
        candidates = fields.get(key, ())
        if key in ancestors or len(candidates) != 1:
            return match[0]
        return substitute(next(iter(candidates)), fields, ancestors | {key})

    return LOCALIZATION.sub(replace, value)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--dump-root", type=Path, help="Game directory containing JSONDumpEN and JSONDumpRU")
    args = parser.parse_args()
    resources = {int(item["id"], 16): item for item in load(args.export)["resources"]}
    fields = {
        field["key"]: field
        for item in resources.values() for field in item.get("text", {}).values()
        if field.get("key", "").startswith(tuple(REALM_TRAITS))
    }
    by_dev_name = {item.get("dev_name"): item.get("text", {}) for item in resources.values()}
    faction_options = load(ROOT / "GEN" / "FactionCreation.json")
    resources_on_map = load(ROOT / "GEN" / "WorldStructures.json")
    catalogs = {}
    for language in ("EN", "RU"):
        folder = ROOT / language
        localized_fields = {}
        for item in resources.values():
            for field in item.get("text", {}).values():
                if field.get(language):
                    localized_fields.setdefault(field["key"], set()).add(field[language])
        concept_path = folder / "concept_tooltips.json"
        reference_path = folder / "reference_tooltips.json"
        concepts = load(concept_path)
        definitions = load(reference_path)
        beacon_id = "COLONYUPGRADES_STRATEGIC@PROVINCE_IMPROVEMENT_BEACON_OF_UNITY"
        beacon = next((entry for entry in load(folder / "all.json") if entry["id"] == beacon_id), None)
        beacon_key = "GLOBAL.STRUCTURE_UPGRADES.BEACONOFUNITY"
        if beacon and beacon.get("name") and beacon.get("description") and beacon_key not in definitions:
            name = re.sub(r"(?:[a-z]+\{\d+\})+$", "", re.sub(r"<[^>]*>", "", beacon["name"]))
            name = name.split("^")[0].strip()
            definitions[beacon_key] = {"name": name, "descriptionId": beacon_id}
            catalogs[reference_path] = definitions
        references = concepts | definitions
        article_names = load(folder / "rbbp_guide_tooltips.json")
        for key, (dev_name, article_name) in CONCEPT_SOURCES.items():
            description = render(by_dev_name.get(dev_name, {}).get("FDescription", {}).get(language) or "",
                                 references)
            catalog, path = (definitions, reference_path) if key in definitions or key not in concepts else (concepts, concept_path)
            entry = catalog.get(key)
            if entry is None and article_name in article_names:
                entry = {"name": article_names[article_name]["name"]}
            if not description or entry is None:
                print(f"{language}/{path.name}: unresolved {key}")
            elif entry.get("description") != description:
                catalog[key] = {**entry, "description": description}
                references[key] = catalog[key]
                catalogs[path] = catalog
        for kind in ("Rock", "Fire", "Frost"):
            text = by_dev_name.get(f"Giant Governor - Hero Property: Trait - {kind}", {})
            name = next((field[language] for field in text.values()
                         if field.get("key", "").endswith("@GIANT_GOVERNOR@NAME") and field.get(language)), None)
            if name:
                references.setdefault(f"GLOBAL.PROPERTIES.HEROTRAIT_GOVERNANCE_GIANT_GOVERNOR_{kind.upper()}",
                                      {"name": name})
        for filename, field in FIELDS.items():
            path = folder / filename
            entries = load(path)
            changed = 0
            confirmed = 0
            skipped = []
            dump_path = args.dump_root / ("JSONDump" + language) / filename if args.dump_root else None
            dump = {entry["resid"]: entry for entry in load(dump_path) if "resid" in entry} if dump_path else {}
            for entry in entries:
                source = resources.get(entry.get("resid"), {}).get("text", {}).get(field, {})
                key = source.get("key", "")
                if not key.startswith("RBBP@"):
                    continue
                value = source.get(language) or ""
                for token, supplied in source.get("values", {}).items():
                    value = value.replace(token, str(supplied))
                description = render(substitute(value, localized_fields), references)
                if not description:
                    exported = dump.get(entry.get("resid"), {}).get("description")
                    if (exported and exported == entry.get("description")
                            and not re.search(r"\{[^{}]+\}|(?<!\d)\s%(?=\s)", exported)):
                        confirmed += 1
                    else:
                        skipped.append((entry["id"], key))
                    continue
                if entry.get("description") != description:
                    entry["description"] = description
                    changed += 1
            print(f"{language}/{filename}: {changed} updates, {confirmed} match the game dump, {len(skipped)} unresolved")
            for entry_id, key in skipped:
                print(f"  {entry_id}: {key}")
            if changed:
                catalogs[path] = entries
        path = folder / "all.json"
        entries = load(path)
        by_id = {entry["id"]: entry for entry in entries}
        for structure in resources_on_map:
            if structure["type"] not in {"plant", "liquid", "ore"}:
                continue
            name, key = structure["name"], structure["extraLookup"]
            picker_name = "Focus Crystal" if structure["id"] == "focus_crystals" else name
            field = by_dev_name.get(picker_name + " - Income Picker Data", {}).get("FScreenDescriptionLink", {})
            value = field.get(language, "")
            description = render(substitute(value, localized_fields).replace("\n", "[br/]"), references)
            if not description or key not in by_id:
                print(f"{language}/all.json: unresolved material {key}")
                continue
            if by_id[key].get("description") != description:
                by_id[key]["description"] = description
                catalogs[path] = entries
            ref_key = "GLOBAL.STRUCTURES." + structure["id"].upper()
            ref = definitions.get(ref_key, references.get(ref_key, {}))
            if ref.get("name") and ref.get("descriptionId") != key:
                definitions[ref_key] = {k: v for k, v in ref.items() if k != "description"}
                definitions[ref_key]["descriptionId"] = key
                catalogs[reference_path] = definitions
        for option in faction_options:
            if option["type"] not in {"Ruler Origin", "SubType"}:
                continue
            key = option.get("extraLookup")
            if key is None or key in GIANT_SOURCES.values() or key not in by_id:
                continue
            sources = localized_fields.get("RBBP@" + key + "@DESCRIPTION") or localized_fields.get(key + "@DESCRIPTION", ())
            if len(sources) != 1:
                continue
            description = render(substitute(next(iter(sources)), localized_fields), references)
            if description and by_id[key].get("description") != description:
                by_id[key]["description"] = description
                catalogs[path] = entries
        for dev_name, key in GIANT_SOURCES.items():
            description = render(by_dev_name.get(dev_name, {}).get("FDescription", {}).get(language) or "",
                                 references)
            if not description or key not in by_id:
                print(f"{language}/all.json: unresolved {key}")
            elif by_id[key].get("description") != description:
                by_id[key]["description"] = description
                catalogs[path] = entries
        for key, icon in REALM_TRAITS.items():
            name = fields.get(key + "@NAME", {}).get(language)
            description = render(fields.get(key + "@DESCRIPTION", {}).get(language) or "", references)
            if not name or not description:
                print(f"{language}/all.json: unresolved {key}")
                continue
            entry = by_id.get(key)
            if entry is None:
                entry = {"id": key}
                entries.append(entry)
            if (entry.get("name"), entry.get("description"), entry.get("icon")) != (name, description, icon):
                entry.update(name=name, description=description, icon=icon)
                catalogs[path] = entries
    if args.write:
        for path, entries in catalogs.items():
            original = path.read_bytes()
            indent = 2 if path.name in {"all.json", "concept_tooltips.json", "reference_tooltips.json"} else 1
            payload = json.dumps(entries, ensure_ascii=False, indent=indent).encode("utf-8")
            path.write_bytes(payload + (b"\n" if original.endswith(b"\n") else b""))


if __name__ == "__main__":
    main()
