"""Run from AoW4 Diff Tools: python export_hero_rules.py path/to/RbbP.acp."""
import json
import sys
from pathlib import Path
from functools import lru_cache

sys.path.insert(0, str(Path.cwd()))
from aow4lib import Schema, read_pack
from aow4diff import res_head, scan_game
from acpread import mod_overrides
from decode import Decoder

root = Path(__file__).resolve().parents[2]
acp = Path(sys.argv[1])
decoder = Decoder(Schema("schema_db.json"))
db = {}
for folder in [Path(json.loads(Path("config.json").read_text())["game"]) / "Content", acp.parent]:
    for path in scan_game(folder).values():
        for raw in read_pack(path):
            _, rid, name = res_head(raw)
            if rid:
                db[rid] = (name, raw)
for override in mod_overrides(acp.read_bytes())[1]:
    db[override["id"]] = (override["name"], override["raw"])


def flat(node):
    if node[0] == "o":
        return {"_": node[1], **{k: flat(v) for k, _, v in node[2]}}
    if node[0] == "l":
        return list(map(flat, node[1]))
    if node[0] == "r":
        return node[2]
    return node[1]


@lru_cache(None)
def get(rid):
    if rid not in db or not db[rid][1]:
        return {}
    return flat(decoder.resource(db[rid][1])[1])


def walk(ids, seen):
    for rid in ids:
        if rid in seen:
            continue
        seen.add(rid)
        obj = get(rid)
        if obj.get("_") == "TUnitPropertyGroup":
            yield from walk(obj.get("List", []), seen)
        elif obj:
            yield obj


# Only presentation metadata. Keys are property resources, values are zero-based
# localized clauses. Applicability always comes from the property's own filter.
clauses = {
    "0000041B0000113B": [2], "0000049700002CE0": [1],
    "00000497000027D1": [1], "00000497000027D0": [0],
    "0000048B000005AA": [2],
    "0000048D00000FB3": [0], "0000048B00000597": [0], "000004A600000BC4": [0],
    "0000048D0000101A": [1], "000004C0000006C9": [1],
    "0000048B00000534": [0], "0000048B00000533": [1],
    "000004A600000BD6": [0], "000004A600000BD5": [1],
    "000004C000000701": [0], "000004C000000703": [1],
    "000004C000000C90": [1], "000004C000000C91": [0],
    "000004A600000A1E": [1], "000004A600000A04": [0],
    "0000048D00000DE8": [1, 2], "0000048D00000DEC": [1],
    "0000048D00000DFC": [1], "0000048D00000E07": [1],
    "0000048D00000E89": [2], "0000048D00000EAE": [1],
    "0000048D00001106": [2], "0000048D00001107": [2],
    "0000048D00000E44": [2], "0000048D00000E1B": [3],
    "000003EB000006BB": [2], "000003EB000006B9": [2],
}

# The wiki exports rendered modifier strings inside abilities. Index copies
# of the same RPK modifier, including the x2 variant in Curse's default plugin.
effect_text = {
    "000003E3000069DA": ("0000049700000DE8", "deathly_exhaust_ability_0000049700000DE0", 0),
    "0000048D00000CE2": ("000004C00000078B", "hs_death_knight_curse_ability_hs_death_knight_curse", 2),
}
for effect, (owner, slug, index) in effect_text.items():
    source = get(owner)
    assert effect in source.get("Modifiers", []) + source.get("Plugin", {}).get("Ability Modifiers", [])


def modifier(obj):
    f = obj["Requisite Filter"]
    rule = {key: f.get(field + " Requisites", []) for key, field in
            [("any", "Required"), ("all", "Must Have"), ("none", "Forbidden")]}
    rule["action"] = obj.get("Ability Type Filter", "").strip("'")
    if obj["ID"] in clauses:
        rule["clauses"] = clauses[obj["ID"]]
    if obj["ID"] in ("000004C00000093B", "000004C00000093C"):
        rule["paragraph"] = 1
    if obj["ID"] == "000004970000473E":
        rule["showBonus"] = True
    if len(obj["Modifiers"]) == 1 and obj["Modifiers"][0] in effect_text:
        rule["effect"] = obj["Modifiers"][0]
    for rid in obj["Modifiers"]:
        m = get(rid)
        if m.get("_") == "TCooldownAbilityModifier":
            rule["cooldown"] = int(m["Cooldown Modifier"])
        if m.get("_") == "TCriticalChanceAbilityModifier":
            rule["crit"] = round(float(m["Critical Chance Bonus"]) * 100)
        # Counting extra damage depends on the battlefield. Only add fixed channels.
        if m.get("_") == "TExtraDamageAbilityModifier" and m.get("Criticals Only") != "true":
            if not any(k.startswith("Target ") and isinstance(v, dict) and any(
                    values for key, values in v.items() if key != "_") for k, v in m.items()):
                for channel, amount in m["Damage"].items():
                    if channel == "_":
                        continue
                    element = "lightning" if channel == "Shock" else channel.lower()
                    flat_damage = rule.setdefault("flatDamage", {})
                    flat_damage[element] = flat_damage.get(element, 0) + int(amount)
        if m.get("_") == "TDamageMultiplierAbilityModifier":
            # Never include contextual hits in the unconditional damage preview.
            if any(k.endswith(" Attack") or (k.startswith("Target ") and isinstance(v, dict)
                   and any(values for key, values in v.items() if key != "_")) for k, v in m.items()):
                continue
            rule["bonus"] = round((float(m["Multiplier"]) - 1) * 100)
    return {k: v for k, v in rule.items() if v}


def breath(obj):
    damage = get(obj["PrimaryEffectLink"])["field_1"]
    effects = {}
    durations = {}
    targeting = {}
    for rid in obj["Plugin"]["Ability Modifiers"]:
        m = get(rid)
        for link in m.get("Targeters", []):
            target = get(link)
            if not target["_"].startswith("TTacticalUnit"):
                continue
            if target.get("Friendly Fire Type") == "'Enemies Only'" and target.get("Use Plugin Effects") != "false":
                targeting["enemiesOnly"] = True
            if target.get("Friendly Fire Type") == "'Friendlies Only'":
                for effect_id in target["Effects"]:
                    applied = get(effect_id)
                    if applied["_"] == "TTacticalUnitHealEffect":
                        targeting["heal"] = int(applied["Num Hitpoints To Restore"])
                    if applied.get("Positive Filter") == "'Negative Only'":
                        targeting["cleanse"] = int(applied["Num Things To Dispel"])
        if "Group Name" in m:
            effect = get(m["Effects"][0])
            applied = get(effect.get("Success Effect Link", m["Effects"])[0])
            if isinstance(applied.get("Status Effect Link"), str):
                status = get(applied["Status Effect Link"])
                durations[m["Group Name"].strip("'")] = int(status.get("Num Turns", 1))
            effects[m["Group Name"].strip("'")] = int(effect.get("Strength", 0)) * 10
    return {"damage": {k: int(v) for k, v in damage.items() if k != "_"}, "effects": effects,
            "turns": durations, **targeting}


skills = json.loads((root / "Data/EN/HeroSkills.json").read_text(encoding="utf8"))
skill_ids = {f"{s['resid']:016X}": s['id'] for s in skills}
abilities = {}
tag_labels = {}


def ability_tags(data):
    tags = data.get("Requisites", [])
    for rid in tags:
        key = get(rid).get("Screen Name Link", {}).get("msgid")
        if key:
            group, field = key.strip("'").rsplit("@", 1)
            tag_labels[rid] = [group, field.lower()]
    return tags

rules = {}
breaths = {}
# Unit panel visibility is independent of gameplay modifier applicability.
catalog = json.loads((root / "Data/EN/Abilities.json").read_text(encoding="utf8"))
passive_slugs = {a["slug"] for a in catalog if not a.get("accuracy")}
passives = {}
origins = {"Champion":"0000041B00000685","Wizard":"0000041B00000686","Dragon":"000003E300006ADF","Eldritch":"000004930000037C","Vampire":"000004C500000AC3","GiantStorm":"0000049000000FA4","GiantRock":"0000049700001600","GiantFire":"0000049700001602","GiantFrost":"00000490000014A6"}
ruler_types = {}
skill_types = {}


def unit_types(resource):
    result = []
    for rid in resource.get("Requisites", []):
        req = get(rid)
        if not any(tag.startswith("Logic.RequisiteLogic.UnitType.Group.") for tag in req.get("Tags", [])):
            continue
        prop = req["Property Link"]
        slug = prop.lower()
        if slug not in passive_slugs:
            raise ValueError(f"Unknown unit type property {prop} from requisite {rid}")
        if slug not in result:
            result.append(slug)
    return result


for origin, main_id in origins.items():
    main = get(main_id)
    template = get(main["Lord Type Template"])
    unit = get(template["Unit Link"])
    ruler_types[origin] = unit_types(unit)

missing_icons = set()


def text_keys(obj):
    return tuple(obj.get(k, {}).get("msgid") for k in ("Screen Name", "Screen Description"))


aliases = {text_keys(get(slug.upper())): slug for slug in sorted(passive_slugs)
           if len(slug) == 16 and slug.upper() in db}
markers = {"TAbilityProperty", "TAbilityPluginProperty", "TFigureOverrideProperty",
           "TUpkeepModifierProperty", "TUnitModularityProviderProperty"}


def panel_properties(ids, seen):
    for rid in ids:
        if rid in seen:
            continue
        seen.add(rid)
        prop = get(rid)
        if not prop:
            continue
        # A hidden group may still expose its children and vice versa.
        if prop.get("Display in Unit Panel") != "false" and prop["_"] not in markers:
            yield prop
        if prop["_"] == "TUnitPropertyGroup" and prop.get("Display Children") != "false":
            yield from panel_properties(prop.get("List", []), seen)


extra_text = {
    "0000049700000B18": "savant_channeling", "0000049700000B13": "chaos_channeling",
    "0000049700000AFB": "expert_channeling", "0000049700000A52": "manipulator",
    "0000049700000D89": "fleshsculpt", "0000049700000A71": "mindrend",
    "0000049700000A6D": "eldritch_breach",
}


# A property can share its title with the hero skill but have a separate
# Screen Description. Resolve the property link, never the skill's grant list.
property_values = {
    "HS_SPIRITBREAKER_UNIT_TARGETER_CIRCLE>AREA>Radius": get("0000048D0000102B")["Area"]["field_1"],
    "REMORSE_RESISTANCE>ResolvedStrength": int(get(get("000004A6000009D4")["Effects"][0])["Strength"]) * 10,
    "DRAGON_MINOR_MOD>ResolvedMultiplier": round((float(get("0000048D00000DFE")["Multiplier"]) - 1) * 100),
    "NATURE_DRAGON_MINOR_MOD_TARGETER_CASTER>MaxDistance": get("0000048D00000EB2")["Max Distance"],
    "NATURE_DRAGON_MINOR_EFFECT_HEAL>NumHitpointsToRestore": get("0000048D00000EB5")["Num Hitpoints To Restore"],
    "DRAGON_MINOR_HALO_PROP>BONUS>DEFENSE>Resistance": get("0000048D00000E01")["Bonus"]["Defenses"]["Resistance"],
}
panel_text = {}
# Builder summaries for hidden groups. IDs select the gameplay component,
# offsets select only its localized bullets (skip elder stat bonuses).
builder_passives = {
    "0000048D00000E4B": 1,
    "0000048D00000EAE": 1,
    "0000048D00000D96": 0,
}
builder_text = {}


def export_panel_text(language):
    folder = root / "Data" / language
    strings = {item["id"]: item for item in json.loads((folder / "all.json").read_text(encoding="utf8"))}
    path = folder / "reference_tooltips.json"
    refs = json.loads(path.read_text(encoding="utf8"))
    for ref, (keys, icon) in panel_text.items():
        def resolve(key):
            group, field = key.strip("'").removeprefix("RBBP@").rsplit("@", 1)
            return strings[group][field.lower()]
        name, description = map(resolve, keys)
        for key, value in property_values.items():
            description = description.replace("{" + key + "}", str(value))
        for status in ("WEAKENED", "REMORSE", "FIRES_OF_WAR", "MATERIUM_HARDENING"):
            target = "GLOBAL.PROPERTIES." + status
            label = status.replace("_", " ").capitalize()
            description = description.replace("<hyperlink>" + label + "</hyperlink>",
                                              "[hyperlink," + target + "]" + refs[target]["name"] + "[/hyperlink]")
        description = description.replace("{<temphp></temphp>}", "<temphp></temphp>")
        if "{" in description and "<eventColor>{" in description:
            raise ValueError((ref, description))
        refs[ref] = {"name": name, "description": description, "icon": icon}
    for skill in json.loads((folder / "HeroSkills.json").read_text(encoding="utf8")):
        if skill["resid"] not in builder_text:
            continue
        ref, icon, skip = builder_text[skill["resid"]]
        if skip is None:
            refs[ref] = {"name": skill["name"], "icon": icon, "description": skill["description"]}
            continue
        bullets = skill["description"].split("<bullet>")[1 + skip:]
        assert bullets
        refs[ref] = {"name": skill["name"], "icon": icon,
                     "description": "<bulletlist><bullet>" + "<bullet>".join(bullets)}
    path.write_text(json.dumps(refs, ensure_ascii=False, indent=2) + "\n", encoding="utf8", newline="\n")


def passive_entries(resource, skill):
    grants = {}
    # Mount state is unknown. Show the conditional skill once, including its condition.
    for group in walk(resource.get("Unit Gameplay Properties", []), set()):
        if group["ID"] != "0000049700002F03":
            continue
        for data in dynamic_groups[group["ID"]]:
            if data["ID"] == "0000049700002F06" and "0000038400000370" in data["Requisite Filter"]["Forbidden Requisites"]:
                ref = "HERO.PASSIVE." + group["ID"]
                builder_text[skill["resid"]] = (ref, skill["icon"], None)
                grants[group["ID"]] = {"ref": ref, "icon": skill["icon"]}
    for prop in panel_properties(resource.get("Unit Gameplay Properties", []), set()):
        rid = prop["ID"]
        icon = prop.get("Large Icon Link")
        keys = text_keys(prop)
        slug = rid.lower() if rid.lower() in passive_slugs else None
        if not slug and all(keys):
            slug = aliases.get(keys)
        if not keys[0] or not isinstance(icon, str):
            continue
        if slug:
            grants[slug] = {"slug": slug}
        elif keys[0] == text_keys(resource)[0]:
            ref = "GLOBAL.PROPERTIES." + prop["DataStoreTag"].strip("'")
            panel_text[ref] = (keys, icon)
            grants[rid] = {"ref": ref, "icon": icon}
            missing_icons.add(icon)
        else:
            entry = {"icon": icon, "ref": "GLOBAL.PROPERTIES." + prop.get("DataStoreTag", "").strip("'"),
                     "text": keys[0].strip("'").rsplit("@", 1)[0]}
            if rid == "0000048D00000E91":
                panel_text[entry["ref"]] = (keys, icon)
            if rid in extra_text:
                entry["extra"] = extra_text[rid]
            grants[rid] = entry
            missing_icons.add(icon)
    roots = resource.get("Unit Gameplay Properties", [])
    for prop in [*(get(r) for r in roots if r in builder_passives), *walk(roots, set())]:
        rid = prop["ID"]
        if rid in builder_passives:
            icon = prop.get("Large Icon Link")
            if not isinstance(icon, str):
                icon = skill["icon"]
            ref = "HERO.PASSIVE." + rid
            builder_text[skill["resid"]] = (ref, icon, builder_passives[rid])
            grants[rid] = {"ref": ref, "icon": icon}
            missing_icons.add(icon)
    for group in walk(roots, set()):
        if group["ID"] != "0000049700000D88":
            continue
        for data in dynamic_groups[group["ID"]]:
            for prop in walk(data["Properties"], set()):
                if prop.get("DataStoreTag") != "'FLESHWEAVE'":
                    continue
                icon = prop["Large Icon Link"]
                blocked = data["Forbidden Root Unit Property Link"]
                grants[prop["ID"]] = {"ref": "GLOBAL.PROPERTIES.FLESHWEAVE", "extra": "fleshweave",
                                      "icon": icon, "unless": root_owners[blocked]}
                missing_icons.add(icon)
    result = list(grants.values())
    if result:
        passives[str(skill["resid"])] = result


# Dynamic groups are linked from the data resources back to the group.
dynamic_groups = {}
for rid, (_, raw) in db.items():
    if raw and res_head(raw)[0] == 0x471857:  # TUnitDynamicPropertyGroupData
        data = get(rid)
        group = data.get("Dynamic Group Link")
        if isinstance(group, str):
            dynamic_groups.setdefault(group, []).append(data)

hero_requisites = {}
summoning = "0000041B00001655"
pact_clauses = {"'HEX_PACT'": [0], "'BLOOD_PACT_PLUGIN'": [1, 2]}


def dynamic_rules(group):
    for data in dynamic_groups.get(group, []):
        f = data["Requisite Filter"]
        for plugin in walk(data["Properties"], set()):
            if plugin["_"] != "TAbilityPluginProperty":
                continue
            label = plugin["Label"]
            yield {"label": label, "clauses": pact_clauses[label],
                   "heroAll": f["Must Have Requisites"], "heroNone": f["Forbidden Requisites"]}


property_owners = {}
for skill in skills:
    for prop in walk(get(f"{skill['resid']:016X}").get("Unit Gameplay Properties", []), set()):
        property_owners.setdefault(prop["ID"], []).append(skill["resid"])


def dynamic_evocation(data, active, resource):
    plugin = next(p for p in walk(resource["Unit Gameplay Properties"], set())
                  if p.get("Label") == active["PluginLabel"])
    payload = breath(plugin)
    for rid in plugin["Plugin"]["Effects"]:
        check = get(rid)
        if "Strength" in check:
            effect = {"000003FE00000A30": "ELECTRIFIED", "000003E1000013D5": "SUNDERED_ARMOR"}[rid]
            status = get(get(check["Success Effect Link"][0])["Status Effect Link"])
            payload["effects"][effect] = int(check["Strength"]) * 10
            payload["turns"][effect] = int(status["Num Turns"])
    accuracy = get(active["AccuracySettingsLink"])
    assert accuracy["Accuracy"] == "-1.0" and active["AbilityType"] == "2" and active["BlockedWhenEngaged"] == "true"
    missing_icons.add(active["Large Icon Link"])
    return {"tags": ability_tags(active), "label": active["PluginLabel"], "cooldown": int(active["Cooldown"]),
            "dynamic": {"slug": active["ID"].lower(), "icon": active["Large Icon Link"],
                        "range": accuracy["Range Data"]["Max Range"], "plugin": payload,
                        "unless": property_owners[data["Forbidden Root Unit Property Link"]]}}


root_owners = {rid: skill["resid"] for skill in skills
               for rid in get(f"{skill['resid']:016X}").get("Unit Gameplay Properties", [])}
spell_unlocks = {}
for spell in json.loads((root / "Data/EN/Spells.json").read_text(encoding="utf8")):
    operation = get(f"{spell['resid']:016X}")
    for side in operation.get("Required Unlock Side Properties", []):
        spell_unlocks.setdefault(side, []).append(spell["resid"])
hero_spells = {}
property_replacements = {}
for skill in skills:
    key = skill["id"]
    resource = get(f"{skill['resid']:016X}")
    if resource.get("Requisites"):
        hero_requisites[str(skill["resid"])] = resource["Requisites"]
    parent = resource.get("Supercede Skill Link")
    if isinstance(parent, str) and parent in skill_ids and not any(
            x["_"] == "TAbilityProperty" for x in walk(resource.get("Unit Gameplay Properties", []), set())):
        property_replacements[key] = skill_ids[parent]
    spells = sorted({spell for side in resource.get("Side Properties", []) for spell in spell_unlocks.get(side, [])})
    if spells:
        hero_spells[str(skill["resid"])] = spells
    passive_entries(resource, skill)
    if types := unit_types(resource):
        skill_types[str(skill["resid"])] = types
    for obj in walk(resource.get("Unit Gameplay Properties", []), set()):
        if obj["_"] == "TAbilityProperty":
            abilities[key] = {"tags": ability_tags(obj), "label": obj.get("PluginLabel", ""),
                              "cooldown": int(obj.get("Cooldown", 0))}
            default = obj.get("DefaultPluginLink")
            if isinstance(default, str):
                extra = ability_tags(get(default).get("Plugin", {}))
                if extra:
                    abilities[key]["pluginTags"] = extra
            if obj.get("PluginLabel") == "'HURL_BOULDER_PLUGIN'":
                plugin = get(obj["DefaultPluginLink"])
                if "msgid" in plugin["ScreenDescriptionOverride"]:
                    targeters = [get(t) for m in plugin["Plugin"]["Ability Modifiers"]
                                 for t in get(m)["Targeters"]]
                    target = next(t for t in targeters if t["_"].startswith("TTacticalUnit"))
                    values = ({"Radius": int(target["Area"]["field_1"]) if target["Area"] else 1} if "Area" in target else
                              {"MaxJumps": int(target["Max Num Jumps"]), "MaxDistance": int(target.get("Max Jump Distance", 3))})
                    abilities[key]["override"] = {
                        field: plugin["Screen" + field.title() + "Override"]["msgid"].strip("'").rsplit("@", 1)[0]
                        for field in ("name", "description")
                    }
                    abilities[key]["override"]["values"] = values
            if obj["ID"] == "0000048D00000ECC":
                displacement = get("0000048D00000ECE")
                status = get(get("000003FE00000A33")["Status Effect Link"])
                assert int(obj["AbilityType"]) == 4
                abilities[key].update(icon=obj["Large Icon Link"], distance=int(displacement["Max Distance"]),
                                      turns=int(status["Num Turns"]))
                missing_icons.add(obj["Large Icon Link"])
            parent = resource.get("Supercede Skill Link")
            if isinstance(parent, str) and parent in skill_ids:
                abilities[key]["replaces"] = skill_ids[parent]
            for rid in obj.get("Modifiers", []):
                m = get(rid)
                if m.get("_") == "TCopyDefaultDamageAbilityModifier" and "Fallback Damage" in m:
                    abilities[key]["copy"] = {
                        "fallback": int(m["Fallback Damage"]),
                        **{v["Ability Type Filter"].strip("'"): float(v["Multiplier"])
                           for v in m.get("Multiplier Settings", {}).get("Entries", [])
                           if "Multiplier" in v and "Ability Type Filter" in v}
                    }
        elif obj["_"] == "TUnitDynamicPropertyGroup":
            for data in dynamic_groups.get(obj["ID"], []):
                for active in walk(data["Properties"], set()):
                    if active["_"] != "TAbilityProperty" or key.endswith("_invalid"):
                        continue
                    assert active.get("DataStoreTag") == "'LESSER_EVOCATION'", (key, active["ID"])
                    abilities[key] = dynamic_evocation(data, active, resource)
            for rule in dynamic_rules(obj["ID"]):
                rules.setdefault(key, []).append(rule)
        elif obj["_"] == "TUnitAbilityModifierProperty":
            mods = [get(link) for link in obj["Modifiers"]]
            # Lead by Example listens for support use and kills as one hero passive.
            if obj["ID"] in ("000004A600000A1E", "000004A600000A04"):
                continue
            # Kill triggers use attack filters to listen for kills, not to change attack stats.
            if mods and all(m["_"] == "TOnTargetKilledAbilityModifier" for m in mods):
                continue
            # Cruel is a separate conditional damage property. Never attach the
            # sibling auto-spell's fumble/health description to an attack.
            if obj["ID"] == "00000497000006E3":
                continue
            rule = modifier(obj)
            # Locate the actual owning passive even when a skill grants several.
            for grant in skill.get("abilities", []):
                slug = grant["slug"]
                if slug not in passive_slugs:
                    continue
                owner = get(slug.upper())
                if (obj["ID"] == slug.upper() or obj["ID"] in owner.get("List", []) or
                        (slug == "0000048d00000a3b" and text_keys(owner) == text_keys(obj))):
                    if slug in {"0000049700003527", "0000049700004175", "0000049700002f33",
                                "0000048d00000a3b", "0000048d000003fd", "000004970000470b", "0000049700003f60"}:
                        rule["passive"] = slug
                        if slug in {"0000049700002f33", "000004970000470b", "0000049700003f60"}:
                            rule["clauses"] = [0 if slug == "0000049700002f33" else 1]
            if not rule and len(mods) == 1 and mods[0]["_"] == "TSummonStatusEffectAbilityModifier":
                status = get(mods[0]["Status Effect Link"])
                grants = [p["ID"].lower() for p in panel_properties([status["Property Link"]], set())
                          if p["ID"].lower() in passive_slugs]
                if not grants:
                    continue
                rule = {"all": [summoning], "summons": grants}
            if obj.get("DataStoreTag") == "'DEMOLISHER'":
                rule["demolisher"] = True
            if rule and any(k in rule for k in ("any", "all", "none", "action", "crit")):
                rules.setdefault(key, []).append(rule)
        elif obj["_"] == "TAbilityPluginProperty" and obj.get("Label"):
            label = obj["Label"]
            rule = {"label": label}
            if key == "vampire_signature_spreading_blight":
                jump = get(get(obj["Plugin"]["Ability Modifiers"][0])["Targeters"][0])
                rule["jumps"] = [int(jump["Max Num Jumps"]), int(jump.get("Max Jump Distance", 3))]
            if key == "vampire_signature_elite_march":
                effect = next(get(i) for i in obj["Plugin"]["Effects"] if "Property Link" in get(i))
                rule["marchTurns"] = int(get(effect["Property Link"])["TimeToLive"])
                rule["template"] = obj["ScreenDescriptionOverride"]["msgid"].strip("'").rsplit("@", 1)[0]
            if extra := ability_tags(obj["Plugin"]):
                rule["pluginTags"] = extra
            if obj["ID"] in clauses:
                rule["clauses"] = clauses[obj["ID"]]
            for rid in obj["Plugin"].get("Ability Modifiers", []):
                m = get(rid)
                if m.get("_") == "TCooldownAbilityModifier":
                    rule["cooldown"] = int(m["Cooldown Modifier"])
            rules.setdefault(key, []).append(rule)
            if key.endswith("breath_dragon_signature_skill"):
                breaths.setdefault(key, {})[label] = breath(obj)

for rid, (name, raw) in db.items():
    if name and " Breath - " in name and name.endswith(" Plugin") and not name.startswith("Major "):
        obj = get(rid)
        if obj.get("Label", "").endswith("BREATH_PLUGIN'"):
            origin = name.split()[-2].split("/")[-1] + "Dragon"
            breaths.setdefault(origin, {})[obj["Label"]] = breath(obj)

type_grants = {}
type_modifiers = {}
all_types = set().union(*ruler_types.values(), *skill_types.values())
for slug in sorted(all_types):
    group = get(slug.upper())
    # Panel visibility does not disable gameplay modifiers inside the type.
    for prop in walk(group.get("List", []), set()):
        if prop["_"] == "TUnitAbilityModifierProperty":
            rule = modifier(prop)
            if rule.get("crit"):
                type_modifiers.setdefault(slug, []).append(rule)
    if group.get("Display Children") == "false":
        continue
    children = [p["ID"].lower() for p in panel_properties(group.get("List", []), set())]
    if set(children) - passive_slugs:
        raise ValueError(f"Unresolved unit type properties for {slug}: {set(children) - passive_slugs}")
    if children:
        type_grants[slug] = children

out = root / "Data/HeroAbilityRules.js"
with out.open("w", encoding="utf8", newline="\n") as f:
    f.write("// Generated by Tools/dev/export_hero_rules.py from game RPKs and RbBP overrides.\n")
    for var, data in [("heroSpellUnlocksRpk", hero_spells), ("heroTagLabelsRpk", tag_labels), ("heroPropertyReplacementsRpk", property_replacements), ("heroRulerTypesRpk", ruler_types), ("heroSkillTypesRpk", skill_types),
                      ("heroRequisitesRpk", hero_requisites),
                      ("heroTypeModifiersRpk", type_modifiers), ("heroTypePassivesRpk", type_grants), ("heroPassiveGrantsRpk", passives), ("heroAbilitiesRpk", abilities), ("heroModifiersRpk", rules), ("heroBreathsRpk", breaths),
                      ("heroEffectTextRpk", {k: v[1:] for k, v in effect_text.items()})]:
        f.write("const " + var + " = {\n")
        for key, value in sorted(data.items()):
            f.write("    " + json.dumps(key) + ": " + json.dumps(value, separators=(",", ":")) + ",\n")
        f.write("};\n")
print(len(abilities), len(rules), len(breaths))


missing_icons = [icon for icon in missing_icons if not (root / "Icons/UnitIcons" / (icon + ".png")).exists()]
if missing_icons:
    import abilities as game_abilities
    import clbicons
    libraries = game_abilities.icon_images(json.loads(Path("config.json").read_text()))
    for icon in missing_icons:
        library, image = game_abilities.icon_image(db[icon][1], libraries)
        assert image["format"] == clbicons.RGBA
        clbicons.write_png(str(root / "Icons/UnitIcons" / (icon + ".png")), image["width"], image["height"], library.pixels(image))

for language in ("EN", "RU"):
    export_panel_text(language)
