"""Build link overlays from game MO templates and a matching reference export.

Usage: python Tools/dev/restore_wiki_references.py GAME_LANGUAGE_DIR EVOLVED_DATA_DIR [HYPERLINK_DUMP] [BRIDGE_EXPORT]
The reference export supplies key-to-object mappings. RbBP supplies displayed text.
"""
import argparse
import collections
import json
from pathlib import Path
import re
import struct

DATA = Path(__file__).resolve().parents[2] / "Data"
LINK = re.compile(r"\[(?:hyperlink|spellref),([\w.@:-]+)\]([\s\S]*?)\[/(?:hyperlink|spellref)\]")
MO_LINK = re.compile(r"\{(GLOBAL\.[\w.@:-]+)\.Hyperlink\}")
TAG = re.compile(r"<[^>]*>|\[/?bullet[^\]]*\]")
GRAMMAR = re.compile(r"\^[A-Za-z](?:[a-z]\{\d+\})*|(?:[anx](?:\{\d+\}|<eventColor>\{\d+\}</eventColor>))+")
GOOD = re.compile(r"[\wА-Яа-яЁё]", re.UNICODE)


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def read_mo(path):
    blob = path.read_bytes()
    magic, _, count, source, target = struct.unpack_from("<5I", blob)
    assert magic == 0x950412DE

    def entry(table, index):
        size, start = struct.unpack_from("<2I", blob, table + index * 8)
        return blob[start:start + size].decode("utf-8")

    return {entry(source, i).rsplit("\x04", 1)[-1].split("\0", 1)[0]: entry(target, i).split("\0", 1)[0]
            for i in range(count)}


def clean(text):
    return GRAMMAR.sub("", text).split("||")[0].strip()


def plain(text):
    return re.sub(r"\s+", " ", TAG.sub("", LINK.sub(r"\2", clean(text)))).strip()


def records(value):
    if isinstance(value, dict):
        yield value
        for item in value.values():
            yield from records(item)
    elif isinstance(value, list):
        for item in value:
            yield from records(item)


def template(value):
    value = clean(value)
    value = re.sub(r"<<[A-Za-z,]+:(.*?)>>", r"\1", value)
    literal_links = {}
    def literal_link(match):
        token = "{WikiLiteralLink" + str(len(literal_links)) + "}"
        label = re.sub(r"\[\w+/\]", "", match[2])
        literal_links[token] = (match[1], plain(label))
        return token

    value = LINK.sub(literal_link, value)
    value = re.sub(r"\[hyperlink(?:,[^\]]+)?\]", "", value)
    value = value.replace("[/hyperlink]", "")
    value = re.sub(r"\[\w+/\]", "", TAG.sub("", value)).replace("[br]", "")
    value = re.sub(r"\s+", " ", value)
    parts = re.split(r"(\{[^{}]+\})", value)
    pattern = []
    keys = []
    for part in parts:
        link = MO_LINK.fullmatch(part)
        if part in literal_links:
            key, label = literal_links[part]
            pattern.append("(" + re.escape(label) + ")")
            keys.append(key)
        elif link:
            pattern.append(r"(.+?)")
            keys.append(link[1])
        elif part.startswith("{") and part.endswith("}"):
            pattern.append(r".*?")
        else:
            pattern.append(re.escape(part))
    if keys and len(re.sub(r"\{[^{}]+\}", "", value).strip()) >= 12:
        return re.compile("".join(pattern)), keys
    return None


def text_fields(rows):
    for row in rows:
        for field, value in row.items():
            if isinstance(value, str) and ("description" in field or field in ("effect", "counter", "text")):
                yield row, value


def insert_links(text, links):
    if LINK.search(text):
        return text
    counts = collections.Counter(label for _, label in links)
    visible = TAG.sub(" ", clean(text))
    if any(len(re.findall(r"(?<!\w)" + re.escape(label) + r"(?!\w)", visible)) != count
           for label, count in counts.items()):
        return text
    # Project spans onto text nodes, preserving the card's own formatting.
    tokens = list(re.finditer(r"<[^>]*>|[^<]+|<", text))
    parts = []
    from_link = 0
    for token in tokens:
        chunk = token[0]
        if TAG.fullmatch(chunk):
            parts.append(chunk)
            continue
        cursor = 0
        while from_link < len(links):
            key, label = links[from_link]
            match = re.search(r"(?<!\w)" + re.escape(label) + r"(?!\w)", chunk[cursor:])
            if not match:
                break
            start, end = cursor + match.start(), cursor + match.end()
            parts += [chunk[cursor:start], f"[hyperlink,{key}]{chunk[start:end]}[/hyperlink]"]
            cursor = end
            from_link += 1
        parts.append(chunk[cursor:])
    return "".join(parts) if from_link == len(links) else text


def dump_pairs(path):
    if path.is_file():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            if "\t" in line:
                yield tuple(part.strip() for part in line.split("\t", 1))


def main(language_path, reference=None, hyperlink_dump=None, bridge_export=None, game_dumps=None, output=None, merge_existing=False):
    live_texts = collections.defaultdict(set)
    resources_by_name = collections.defaultdict(list)
    resource_names_by_tag = collections.defaultdict(set)
    russian_dump_names = collections.defaultdict(set)
    if game_dumps:
        text_dumps = game_dumps / "TextDumps"
        for tag, name in dump_pairs(text_dumps / "DataStoreTagsDump.txt"):
            if tag and name:
                resource_names_by_tag[tag].add(name)
        for key, name in dump_pairs(text_dumps / "TextVariableResults.txt"):
            if key.endswith("@NAME") and name:
                russian_dump_names[key].add(clean(name))
    live_fields = collections.defaultdict(set)
    live_named_texts = collections.defaultdict(set)
    if bridge_export:
        for resource in read(bridge_export)["resources"]:
            resources_by_name[resource.get("dev_name")].append(resource)
            fields = resource["text"]
            name_fields = {field["key"] for name, field in fields.items()
                           if "Name" in name and not name.startswith("FEffect")}
            description_fields = {field["key"] for name, field in fields.items()
                                  if name.startswith("FScreenDescription")}
            if resource["class"].startswith("TUnit"):
                for name_id in name_fields:
                    live_fields[name_id].update(description_fields)
            for field in fields.values():
                for lang in ("EN", "RU"):
                    if field.get(lang):
                        live_texts[lang, field["key"]].add(field[lang])
                        if field["key"] in description_fields and resource["class"].startswith("TUnit"):
                            for name_id in name_fields:
                                live_named_texts[lang, name_id, field["key"]].add(field[lang])
    hyperlink_ids = {}
    if hyperlink_dump:
        for line in hyperlink_dump.read_text(encoding="utf-8-sig").splitlines():
            match = re.fullmatch(r"\{(GLOBAL\.[^}]+)\.HyperlinkID\}\s*	\s*(\S+)", line)
            if match:
                hyperlink_ids[match[1]] = match[2]
    icons = {file.stem.lower(): file.stem
             for file in (DATA.parent / "Icons" / "UnitIcons").glob("*.png")}
    reference_all = read(reference / "all.json") if reference else []
    reference_concepts = read(reference / "concept_tooltips.json") if reference else {}
    mo = {lang: read_mo(language_path / lang / f"{lang}.MO") for lang in ("EN", "RU")}
    def localization_label(key):
        text = mo["EN"].get(hyperlink_ids.get(key), "")
        return plain(re.sub(r"\[\w+/\]", "", text))
    descriptions = collections.defaultdict(set)
    reference_labels = collections.defaultdict(set)
    en_dumps = {
        filename: read(DATA / "EN" / f"{filename}.json")
        for filename in ("Abilities", "Units", "Spells", "HeroItems", "StructureUpgrades")
    }
    by_description = collections.defaultdict(set)
    reference_abilities = read(reference / "LinkedAbilities.json") if reference else []
    property_slugs = collections.defaultdict(set)
    for item in reference_abilities:
        for tag in item.get("tags", []):
            property_slugs["GLOBAL.PROPERTIES." + tag].add(item["slug"].lower())
    for row in reference_all:
        if row.get("name") and row.get("description"):
            by_description[(row["name"], plain(row["description"]))].add(row["id"])
    for _, value in text_fields(records(reference_all)):
        links = tuple((m[1], plain(m[2])) for m in LINK.finditer(value))
        if links:
            descriptions[plain(value)].add(links)
            for key, label in links:
                reference_labels[key].add(label)

    # Match concept definitions to their game localization entries through the
    # English definition. Keep only unique source entries.
    en_templates = collections.defaultdict(list)
    for source_id, value in mo["EN"].items():
        prefix = plain(re.sub(r"\[\w+/\]", "", value)).split("{", 1)[0][:12]
        if len(prefix) == 12 and (parsed := template(value)):
            en_templates[prefix].append((source_id, parsed[0]))
    concept_sources = {}
    for key, entry in reference_concepts.items():
        if not entry.get("description"):
            continue
        value = plain(entry["description"])
        matches = {source_id for source_id, pattern in en_templates[value[:12]] if pattern.fullmatch(value)}
        if len(matches) == 1:
            concept_sources[key] = next(iter(matches))

    for lang in ("EN", "RU"):
        folder = DATA / lang
        all_rows = read(folder / "all.json")
        by_id = {row["id"]: row for row in all_rows if "id" in row}
        local_names = collections.defaultdict(set)
        for key, name in mo[lang].items():
            if key.endswith("@NAME"):
                local_names[clean(name)].add(key[:-5])
        templates = collections.defaultdict(list)
        templates_by_prefix = collections.defaultdict(set)
        for key, value in mo[lang].items():
            if (".Hyperlink}" in value or LINK.search(value)) and (parsed := template(value)):
                templates[key.rsplit("@", 1)[0]].append(parsed)
                prefix = re.split(r"\{|\[(?:hyperlink|spellref),|<<", value, maxsplit=1)[0]
                prefix = plain(re.sub(r"\[\w+/\]", "", prefix))
                if len(prefix) >= 24:
                    templates_by_prefix[prefix[:24]].add((parsed[0], tuple(parsed[1])))

        dump_names = collections.defaultdict(set)
        if game_dumps:
            for file in sorted((game_dumps / f"JSONDump{lang}").glob("*.json")):
                for row in records(read(file)):
                    identity = row.get("resid") or row.get("slug")
                    if identity and isinstance(row.get("name"), str):
                        dump_names[identity].add(clean(row["name"]))

        generated = collections.defaultdict(set)
        used = collections.Counter()
        examples = collections.defaultdict(list)

        def count_references(text, example):
            for match in LINK.finditer(text):
                key = match[1].removesuffix(".Hyperlink")
                used[key] += 1
                if len(examples[key]) < 3 and example not in examples[key]:
                    examples[key].append(example)

        def collect(row, value):
            candidates = set(descriptions.get(plain(value), ())) if lang == "EN" else set()
            names = dump_names.get(row.get("resid") or row.get("slug"), set()) | {clean(row.get("name", ""))}
            source_ids = {row.get("id", "")}
            for name in names:
                source_ids.update(local_names.get(name, set()))
            for source_id in source_ids:
                for pattern, keys in templates.get(source_id, ()):
                    match = pattern.fullmatch(plain(value))
                    if match and all(GOOD.search(label) for label in match.groups()):
                        candidates.add(tuple(zip(keys, match.groups())))
            if not candidates:
                visible = plain(value)
                for pattern, keys in templates_by_prefix[visible[:24]]:
                    match = pattern.fullmatch(visible)
                    if match and all(GOOD.search(label) for label in match.groups()):
                        candidates.add(tuple(zip(keys, match.groups())))
            candidates.discard(())
            if len(candidates) == 1:
                linked = insert_links(value, next(iter(candidates)))
                if linked != value:
                    generated[clean(value)].add(linked)

        files = sorted(folder.glob("*.json")) + sorted((DATA / "GEN").glob("*.json"))
        for file in files:
            if file.name in ("reference_descriptions.json", "reference_tooltips.json", "concept_tooltips.json"):
                continue
            for row, value in text_fields(records(read(file))):
                if LINK.search(value):
                    identifier = row.get("id") or row.get("slug") or row.get("name") or ""
                    count_references(value, f"{file.parent.name}/{file.name} {identifier}".strip())
                    if lang == "EN":
                        for match in LINK.finditer(value):
                            reference_labels[match[1].removesuffix(".Hyperlink")].add(plain(match[2]))
                else:
                    collect(row, value)

        def game_source(reference_entry):
            matches = by_description[(reference_entry["name"], plain(reference_entry["description"]))]
            if len(matches) == 1:
                return next(iter(matches))
            return None

        existing = read(folder / "concept_tooltips.json")
        result = {}
        local_dumps = {name: read(folder / f"{name}.json") for name in en_dumps}
        abilities = local_dumps["Abilities"]
        en_abilities = en_dumps["Abilities"]
        linked_fields = collections.defaultdict(list)
        for source_id, label in mo["EN"].items():
            if not source_id.endswith("@NAME"):
                continue
            tag = source_id.rsplit("@", 2)[-2]
            linked_fields[tag].append(clean(label))

        categories = {
            "PROPERTIES": ("Abilities", "slug"),
            "UNITS": ("Units", "resid"),
            "SPECIAL_OPERATIONS": ("Spells", "resid"),
            "EQUIPMENT": ("HeroItems", "resid"),
            "STRUCTURE_UPGRADES": ("StructureUpgrades", "resid"),
        }
        en_by_name = {}
        for dataset, entries in en_dumps.items():
            index = collections.defaultdict(list)
            for item in entries:
                index[clean(item["name"])].append(item)
            en_by_name[dataset] = index

        restored_keys = set()
        for linked_variants in generated.values():
            if len(linked_variants) != 1:
                continue
            for match in LINK.finditer(next(iter(linked_variants))):
                key = match[1].removesuffix(".Hyperlink")
                restored_keys.add(key)
                if lang == "EN":
                    reference_labels[key].add(plain(match[2]))
        for key in sorted(set(used) | set(reference_labels) | restored_keys | set(hyperlink_ids)):
            parts = key.split(".")
            if len(parts) != 3 or parts[1] not in categories or key in existing:
                continue
            dataset, identity = categories[parts[1]]
            labels = reference_labels[key]
            canonical = set(linked_fields[parts[2]])
            verified_name = localization_label(key)
            def matches_key(item):
                name = clean(item["name"])
                identifier = item.get("id", "").upper()
                if dataset == "Abilities":
                    identifier = re.sub(r"[^A-Z0-9]+", "_", name.upper()).strip("_")
                tag = parts[2].removesuffix("_UNIT") if dataset == "Units" else parts[2]
                return (verified_name and name == verified_name) or (
                    name in labels and (identifier == tag or name in canonical)
                )

            names = labels | {verified_name}
            hits = [item for name in names for item in en_by_name[dataset].get(name, ()) if matches_key(item)]
            ids = {item[identity] for item in hits if identity in item}
            matches = [item for item in local_dumps[dataset] if item.get(identity) in ids]
            presentations = {(item.get("name"), item.get("description"), item.get("icon")) for item in matches}
            if not matches or len(presentations) != 1:
                continue
            item = matches[0]
            description = item.get("description") or ""
            if dataset == "Units" and len(ids) == 1:
                slug = next(hit["id"] for hit in hits if hit.get(identity) in ids)
                if re.fullmatch(r"[a-z0-9_]+", slug):
                    label = "Открыть карточку воина" if lang == "RU" else "Open unit card"
                    description += f'<br><a href="/rbbp/HTML/Units.html?unit={slug}">{label}</a>'
            if not description:
                continue
            result[key] = {"name": clean(item["name"]), "description": description}
            if dataset == "Abilities" and item.get("icon"):
                result[key]["icon"] = item["icon"]
            if item.get("description"):
                collect(item, item["description"])
        # Explicitly associate these property keys with the exported property/ability.
        for key, name in {"GLOBAL.PROPERTIES.BOUNTY": "Bounty", "GLOBAL.PROPERTIES.ASSIGN_BOUNTY": "Assign Bounty"}.items():
            slugs = {item["slug"] for item in en_abilities if item["name"].split("^")[0] == name}
            matches = [item for item in abilities if item["slug"] in slugs]
            if matches and len({(item["name"], item["description"]) for item in matches}) == 1:
                item = matches[0]
                result[key] = {field: item[field] for field in ("name", "description", "icon") if field in item}
                collect(item, item["description"])

        by_slug = {item["slug"].lower(): item for item in abilities}
        for key, slugs in property_slugs.items():
            if key in existing or key in result:
                continue
            matches = [by_slug[slug] for slug in slugs if slug in by_slug]
            if len(matches) == 1 and matches[0].get("description"):
                item = matches[0]
                result[key] = {field: item[field] for field in ("name", "description", "icon") if field in item}
                collect(item, item["description"])

        # Reference exports are evidence for mappings, not a substitute for RbBP balance text.
        for key, entry in reference_concepts.items():
            if key in existing or key in result or not entry.get("description"):
                continue
            source = game_source(entry)
            localization_id = hyperlink_ids.get(key, "")
            root = re.sub(r"(?:@HYPERLINK|@NAME|_HYPERLINK)$", "", localization_id)
            local = next((row for row in (by_id.get(root), by_id.get(source))
                          if row and row.get("description") and row.get("name")), None)
            if not local and source:
                source_name = mo[lang].get(source + "@NAME")
                source_text = mo[lang].get(source + "@DESCRIPTION")
                # The simple templates can be reconstructed when every referenced
                # label is present in the same language.
                catalog = existing | result
                keys = MO_LINK.findall(source_text or "")
                if source_name and source_text and all(k in catalog for k in keys):
                    rendered = MO_LINK.sub(lambda m: f"[hyperlink,{m[1]}]{clean(catalog[m[1]]['name'])}[/hyperlink]", source_text)
                    if "{" not in rendered and "<<" not in rendered:
                        rendered = re.sub(r"\[(\w+)/\]", r"<\1></\1>", rendered)
                        rendered = rendered.replace("<bullet></bullet>", "<bullet>")
                        rendered = rendered.replace("[bulletlist]", "<bulletlist>").replace("[/bulletlist]", "</bullet></bulletlist>")
                        rendered = rendered.replace("<bullet>", "</bullet><bullet>").replace("<bulletlist></bullet>", "<bulletlist>")
                        local = {"name": source_name, "description": rendered}
            if not local and lang == "EN" and key in concept_sources and not key.startswith("GLOBAL.PROPERTIES."):
                game_text = mo[lang][concept_sources[key]]
                if not re.search(r"\{", MO_LINK.sub("", game_text)):
                    local = entry
            if not local or not local.get("description") or not local.get("name"):
                continue
            result[key] = {"name": clean(local["name"]), "description": local["description"]}
            collect(local, local["description"])

        # A localization hyperlink can explicitly redirect to a different
        # concept, for example Critical Hit Chance -> Critical Hit.
        for key in sorted(restored_keys | used.keys()):
            if key in existing or key in result:
                continue
            links = list(LINK.finditer(mo[lang].get(hyperlink_ids.get(key), "")))
            if len(links) != 1:
                continue
            target = links[0][1]
            entry = result.get(target) or existing.get(target)
            if entry and entry.get("description"):
                result[key] = {"name": entry["name"], "description": entry["description"]}

        # For high-traffic concepts whose name and description use different
        # localization IDs, use the game text and the bridge's resolved values.
        concept_fields = {
            "GLOBAL.ProvinceConcept": "INTERFACE@STRATEGIC_MAP@PROVINCE_DESCRIPTION",
            "GLOBAL.CityStabilityConcept": "INTERFACE@TEXT@CITY_MORALE_DESCRIPTION",
            "GLOBAL.SoulConcept": "INTERFACE@RESOURCE_ITEM@SOULS_DESCRIPTION_SHORT",
            "GLOBAL.ThrallConcept": "INTERFACE@RESOURCES@THRALLS_DESCRIPTION",
            "GLOBAL.ProvinceFeatureConcept": "INTERFACE@TEXT@PROVINCE_FEATURE@DESCRIPTION",
            "GLOBAL.MagicVictoryConcept": "INTERFACE@MAGIC_VICTORY@DESCRIPTION",
            "GLOBAL.PROPERTIES.BATTLE_MAGE": "UPGRADES_CORE_UNITPROPERTIES@BATTLE_MAGE_UNIT@DESCRIPTION",
        }
        russian_captions = {
            "GLOBAL.ProvinceConcept": {"WorldMapConcept": "глобальной карты", "CityConcept": "городу",
                                       "NodeConcept": "источники ресурсов", "PickupConcept": "находки",
                                       "AncientWonderConcept": "древние чудеса"},
            "GLOBAL.CityStabilityConcept": {"CityConcept": "городом", "FoodConcept": "пищи",
                                             "UnitProductionConcept": "найма", "StructureProductionConcept": "производства",
                                             "CityIncomeConcept": "доходы города", "ProvinceConcept": "провинций",
                                             "DomainConcept": "владений", "CityStructureConcept": "городских сооружений"},
            "GLOBAL.SoulConcept": {"UnitConcept": "воинов", "SpellConcept": "заклинаний"},
            "GLOBAL.ThrallConcept": {"SpellConcept": "заклинаний",
                                     "EldritchSovereignLoreConcept": "Тёмные повелители",
                                     "ElderVampireLoreConcept": "Древние вампиры"},
            "GLOBAL.ProvinceFeatureConcept": {"ProvinceConcept": "провинции", "OceanConcept": "побережье"},
        }
        english_captions = {
            "GLOBAL.ProvinceConcept": {"ProvinceFeatureConcept": "Province Features", "NodeConcept": "Resource Nodes",
                                       "PickupConcept": "Pickups"},
            "GLOBAL.CityStabilityConcept": {"ProvinceConcept": "Provinces", "CityStructureConcept": "City Structures"},
            "GLOBAL.SoulConcept": {"UnitConcept": "Units", "SpellConcept": "Spells"},
            "GLOBAL.ThrallConcept": {"SpellConcept": "Spells",
                                     "EldritchSovereignLoreConcept": "Eldritch Sovereigns",
                                     "ElderVampireLoreConcept": "Elder Vampires"},
            "GLOBAL.ProvinceFeatureConcept": {"ProvinceImprovementConcept": "Province Improvements"},
        }
        observed = restored_keys | used.keys()
        for key, name_id in hyperlink_ids.items():
            if key in concept_fields or key in existing or key in result or key not in observed:
                continue
            if len(live_fields[name_id]) == 1:
                concept_fields[key] = next(iter(live_fields[name_id]))
                continue
            if name_id.endswith(("@NAME", "@HYPERLINK")):
                candidate = name_id.rsplit("@", 1)[0] + "@DESCRIPTION"
            elif name_id.endswith("_HYPERLINK"):
                candidate = name_id.removesuffix("_HYPERLINK") + "_DESCRIPTION"
            else:
                continue
            if candidate in mo[lang]:
                if not live_fields[name_id] or candidate in live_fields[name_id]:
                    concept_fields[key] = candidate

        resource_definitions = {}
        wiki_by_resource = collections.defaultdict(list)
        for item in abilities:
            slug = item.get("slug", "")
            if re.fullmatch(r"[0-9a-fA-F]{16}", slug):
                wiki_by_resource[int(slug, 16)].append(item)
        for entries in local_dumps.values():
            for item in entries:
                if isinstance(item.get("resid"), int):
                    wiki_by_resource[item["resid"]].append(item)

        for key in sorted(observed):
            if key in existing or key in result or key.count(".") < 2:
                continue
            tags = resource_names_by_tag[key.rsplit(".", 1)[-1]]
            if len(tags) != 1:
                continue
            matches = resources_by_name[next(iter(tags))]
            if len(matches) != 1:
                continue
            resource = matches[0]
            exact = {(clean(item["name"]), item["description"])
                     for item in wiki_by_resource[int(resource["id"], 16)]
                     if item.get("name") and item.get("description")}
            if len(exact) == 1:
                name, description = next(iter(exact))
                result[key] = {"name": name, "description": description}
                collect({"name": name}, description)
                continue

            fields = resource["text"]
            names = set()
            definitions = set()
            for field_name, field in fields.items():
                if field_name.startswith("FScreenName"):
                    name = field.get(lang)
                    if not name and lang == "RU" and len(russian_dump_names[field["key"]]) == 1:
                        name = next(iter(russian_dump_names[field["key"]]))
                    if name:
                        names.add(name)
                if field_name.startswith("FScreenDescription") and field.get(lang):
                    definitions.add(field[lang])
            if len(names) == len(definitions) == 1:
                resource_definitions[key] = (next(iter(names)), next(iter(definitions)))
                concept_fields.setdefault(key, None)

        for key, field in concept_fields.items():
            name_id = hyperlink_ids.get(key)
            name = mo[lang].get(name_id, "")
            candidates = live_named_texts[lang, name_id, field] or live_texts[lang, field]
            live = {text for text in candidates if "{" not in MO_LINK.sub("", text)}
            if len(live) > 1:
                continue
            description = next(iter(live)) if live else mo[lang].get(field, "")
            if key in resource_definitions:
                name, description = resource_definitions[key]
            if not name or not description or key in existing or key in result:
                continue

            def replace_link(match):
                target = match[1]
                label_id = hyperlink_ids.get(target)
                captions = russian_captions if lang == "RU" else english_captions
                label = (captions.get(key, {}).get(target.removeprefix("GLOBAL."))
                         or mo[lang].get(label_id, "") or (existing | result).get(target, {}).get("name", ""))
                if not label:
                    return match[0]
                label = clean(re.sub(r"\[\w+/\]", "", LINK.sub(r"\2", label)))
                return f"[hyperlink,{target}]{label}[/hyperlink]"

            if key not in russian_captions and lang == "RU" and "<<" in description:
                continue
            description = MO_LINK.sub(replace_link, description)
            if "{" in description:
                continue
            description = re.sub(r"<<[A-Za-z,]+:(.*?)>>", r"\1", description)
            description = description.replace("[bullet/]", "</bullet><bullet>")
            description = description.replace("[bulletlist]</bullet>", "<bulletlist>")
            description = description.replace("[/bulletlist]", "</bullet></bulletlist>")
            description = re.sub(r"\[(\w+)/\]", r"<\1></\1>", description)
            result[key] = {"name": clean(re.sub(r"\[\w+/\]", "", LINK.sub(r"\2", name))),
                           "description": description}

        # The compact Wiki dump omits this property. Use the resolved values
        # shown in the reference export and the localized game templates.
        key = "GLOBAL.PROPERTIES.BOUNTY_HUNTER"
        source = "DLC@SILVERSEAS@CULTURE_MERCANTILE@BARONY@BOUNTY_HUNTER"
        bounty_labels = ("Bounty", "Defense", "Resistance") if lang == "EN" else ("награда", "защите", "сопротивлению")
        bounty_texts = {value for value in live_texts[lang, source + "@DESCRIPTION"]
                        if "{" not in MO_LINK.sub("", value)}
        if len(bounty_texts) == 1:
            description = next(iter(bounty_texts))
        elif reference and all(part in reference_concepts[key]["description"] for part in ("+20%", "+2")):
            description = mo[lang][source + "@DESCRIPTION"]
            for token, value in (("{DamageIncrease}", "20"), ("{DefenseBoost}", "2"), ("{ResistBoost}", "2")):
                description = description.replace(token, value)
        else:
            description = ""

        if description:
            tags = ("", "<defense></defense> ", "<resistance></resistance> ")
            replacements = iter(zip(bounty_labels, tags))

            def bounty_link(match):
                label, tag = next(replacements)
                return f"{tag}[hyperlink,{match[1]}]{label}[/hyperlink]"

            description = MO_LINK.sub(bounty_link, description)
            description = re.sub(r"<<[A-Za-z,]+:(.*?)>>", r"\1", description)
            description = description.replace("[bullet/]", "</bullet><bullet>")
            description = description.replace("[bulletlist]</bullet>", "<bulletlist>").replace("[/bulletlist]", "</bullet></bulletlist>")
            if "{" not in description:
                result[key] = {"name": clean(mo[lang][source + "@NAME"]), "description": description}

        # Older concept tooltips had their keys replaced with inline spans.
        for key, entry in existing.items():
            value = entry.get("description")
            if not value:
                continue
            if key == "GLOBAL.UnitTierConcept":
                targets = ["GLOBAL.UnitConcept", "GLOBAL.CombatConcept", "GLOBAL.UnitConcept",
                           "GLOBAL.UnitUpkeepConcept", "GLOBAL.StatusResistanceConcept", "GLOBAL.HeroConcept"]
                labels = (["Unit", "Combat", "Units", "Unit Upkeep", "Status Resistance", "Heroes"] if lang == "EN"
                          else ["воина", "сражении", "Воины", "содержание", "сопротивление эффектам", "герои"])
                spans = re.findall(r'<span style="">(.*?)</span>', value)
                if spans == (["Unit", "Combat", "Unit", "Unit Upkeep", "Status Resistance", "Hero"] if lang == "EN"
                             else ["Unit", "Combat", "Unit", "содержание", "Status Resistance", "Hero"]):
                    entries = iter(zip(targets, labels))
                    linked = re.sub(r'<span style="">(.*?)</span>',
                                    lambda _: "[hyperlink,{0}]{1}[/hyperlink]".format(*next(entries)), value)
                    result[key] = {"name": entry["name"], "description": re.sub(r"<<[A-Za-z,]+:(.*?)>>", r"\1", linked)}
                    continue
            source_text = mo[lang].get(concept_sources.get(key, ""), "")
            parsed = template(source_text) if source_text else None
            match = parsed[0].fullmatch(plain(value)) if parsed else None
            if match:
                linked = insert_links(value, list(zip(parsed[1], match.groups())))
                if linked != value:
                    generated[clean(value)].add(linked)
            else:
                collect(entry, value)

        overlays = {k: next(iter(v)) for k, v in sorted(generated.items()) if len(v) == 1}
        if merge_existing:
            previous_targets = read(folder / "reference_tooltips.json")
            previous_overlays = read(folder / "reference_descriptions.json")
            previous_report = read(DATA.parent / "Tools" / "dev" / f"wiki-unresolved-{lang}.json")
            previous_keys = existing.keys() | previous_targets.keys()
            wanted = observed | previous_report.keys()
            additions = {key: entry for key, entry in result.items()
                         if key in wanted and key not in previous_keys}
            result = previous_targets | additions
            available = existing.keys() | result.keys()
            accepted = {source: linked for source, linked in overlays.items()
                        if source not in previous_overlays and all(
                            link[1].removesuffix(".Hyperlink") in available for link in LINK.finditer(linked)
                        )}
            overlays = previous_overlays | accepted
            print(f"{lang}: added {len(additions)} targets and {len(accepted)} fully linked descriptions")

        for source_text, value in overlays.items():
            count_references(value, "Restored description: " + plain(source_text)[:130])
        for key, entry in (existing | result).items():
            count_references(entry.get("description") or "", "Tooltip: " + key)
        for entry in result.values():
            if icon := entry.pop("icon", None):
                if icon.lower() in icons:
                    entry["icon"] = icons[icon.lower()]
        data_output = output / lang if output else folder
        data_output.mkdir(parents=True, exist_ok=True)
        save(data_output / "reference_descriptions.json", overlays)
        save(data_output / "reference_tooltips.json", dict(sorted(result.items())))
        missing = {key: {"occurrences": count, "examples": examples[key],
                         "localization_id": hyperlink_ids.get(key),
                         "live_description_ids": sorted(live_fields[hyperlink_ids.get(key)])}
                   for key, count in sorted(used.items()) if key not in existing and key not in result}
        print(f"{lang}: {len(overlays)} descriptions, {len(result)} added targets, {len(used)} observed keys, {len(missing)} unresolved keys")
        save((output or DATA.parent / "Tools" / "dev") / f"wiki-unresolved-{lang}.json", missing)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Restore RbBP game references from EN/RU localization")
    parser.add_argument("language_path", type=Path)
    parser.add_argument("reference", type=Path, nargs="?", help="Legacy Evolved input for comparison")
    parser.add_argument("hyperlink_dump", type=Path, nargs="?")
    parser.add_argument("bridge_export", type=Path, nargs="?")
    parser.add_argument("--game-dumps", type=Path, help="Directory containing JSONDumpEN, JSONDumpRU and HyperlinkDump.txt")
    parser.add_argument("--live", type=Path, help="Bridge JSON with resolved EN/RU strings")
    parser.add_argument("--output", type=Path, help="Write results here instead of changing Wiki data")
    parser.add_argument("--merge-existing", action="store_true",
                        help="Retain Wiki data and accept new, fully resolved overlays")
    args = parser.parse_args()
    if not args.reference and (not args.game_dumps or not (args.output or args.merge_existing)):
        parser.error("Game-only mode requires --game-dumps and --output or --merge-existing")
    main(args.language_path, args.reference,
         args.hyperlink_dump or (args.game_dumps / "HyperlinkDump.txt" if args.game_dumps else None),
         args.live or args.bridge_export, args.game_dumps, args.output, args.merge_existing)
