"""Regenerate the faction planner's starting sets with AoW4 Diff Tools (tested at 69a99a0).
Usage: python Tools/dev/faction_loadouts.py --diff PATH_TO_DIFF_TOOLS --acp PATH_TO_RBBP_ACP
The configured game, mod and wiki dump must describe the same version.
"""
import argparse
import json
from pathlib import Path
import sys

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--diff", type=Path, required=True)
parser.add_argument("--acp", type=Path, required=True)
args = parser.parse_args()
sys.path.insert(0, str(args.diff.resolve()))
from heroitems import Game, aow4diff, fields, hexid, stale, value

root = Path(__file__).resolve().parents[2] / "Data"
game = Game(aow4diff.load_config(), str(args.acp.resolve(strict=True)))
items = {hexid(x["resid"]): x for x in json.loads((root / "EN/HeroItems.json").read_text(encoding="utf-8-sig"))}
perks = set(game.of_class("TLoadoutLordPerk"))
sets = {}


def source_key(prop):
    if "Culture - Player Property" in prop:
        return prop.split()[0].lower()
    if "Subculture" in prop:
        return prop.split()[0].lower() + ":" + prop.split(" - ")[1].lower()
    if " - GK - " in prop:
        return prop.split(" - ")[-1].lower() + "_giant_king"
    return {
        "Unlock Property - All Leaders": "common",
        "Unlock Property - WK": "wizard_king",
        "Unlock Property - DL": "dragon_lord",
        "Unlock Property - ES": "eldritch_sovereign",
        "Unlock Property - Vampire Lord": "elder_vampire",
    }.get(prop)


def read_set(rid):
    node = game.node(rid)
    gear = [items[j] for field, _, j in stale.refs(node) if field.startswith("Equipment /")]
    primary, = [item for item in gear if item["slot"] == "Primary"]
    if not primary.get("hero_classes") or not primary.get("hero_types"):
        raise ValueError(f"Missing class or owner restrictions for {rid}")
    # Serialized false overrides the schema default of true.
    flag = value(fields(node).get("Allowed For Generated Heroes"))
    if flag not in (None, "true", "false"):
        raise ValueError(f"Unexpected generation flag for {rid}: {flag}")
    return dict(weapon=primary["id"], gear=[i["id"] for i in gear if i != primary],
                generated=flag != "false", sources=[])


for cls in ("TPropertyUnlockSettings", "TPlayerEmpireItem"):
    for holder in game.of_class(cls):
        links = list(stale.refs(game.node(holder)))
        ids = [rid for _, _, rid in links if rid in perks]
        if not ids:
            continue
        key = "pantheon" if cls == "TPlayerEmpireItem" else source_key(next(n for w, n, _ in links if w == "Property"))
        if not key:
            continue
        for rid in ids:
            if rid not in sets:
                sets[rid] = read_set(rid)
            if key not in sets[rid]["sources"]:
                sets[rid]["sources"].append(key)
if not sets:
    raise ValueError("No unlockable loadouts found")
tomes={hexid(x["resid"]):x for x in json.load(open(root/"EN/Tomes.json",encoding='utf-8-sig')) if x.get("tier")}
skills={hexid(x["resid"]):x for x in json.load(open(root/"EN/HeroSkills.json",encoding='utf-8-sig'))}
import re
def skill_ids(rid):
    return [skills[r]["resid"] for w, _, r in stale.refs(game.node(rid)) if w.startswith("Hero Skills /")]

for rid, data in sets.items():
    if skill_ids(rid):
        data["perks"] = skill_ids(rid)

ascension = {}
for bonus in game.of_class("TPlayerEmpireHeroBonusTrait"):
    rule = fields(game.node(bonus)).get("Availability Tag Filter")
    tags = re.findall(r"Contains '(TomeOfWonders\.Tomes\.[^']+)'", str(rule))
    for rid, tome in tomes.items():
        if set(tags).intersection(fields(game.node(rid)).get("Tags", ("t", []))[1]):
            ascension.setdefault(tome["id"], []).extend(skill_ids(bonus))
print("Ascension",len(ascension),sum(map(len,ascension.values())))
(root / "GEN/FactionAscension.json").write_text(json.dumps(ascension, indent=2) + "\n", encoding="utf-8")
out = root / "GEN/FactionLoadouts.json"
out.write_text(json.dumps(sets, indent=2) + "\n", encoding="utf-8")
print(f"{len(sets)} sets, {sum(x['generated'] for x in sets.values())} allowed for generated heroes")

# Spell affinity comes from the operation requisites, independent of the source tome.
spell_affinities = {}
for spell in json.loads((root / "EN/Spells.json").read_text(encoding="utf-8-sig")):
    rid = hexid(spell["resid"])
    if rid not in game.raw:
        continue
    schools = [name.split()[0].lower() for field, name, _ in stale.refs(game.node(rid))
               if field.startswith("Requisites /") and name.endswith(" Affinity Content")]
    if schools:
        spell_affinities[spell["id"]] = list(dict.fromkeys(schools))
(root / "GEN/FactionSpellAffinities.json").write_text(json.dumps(spell_affinities, indent=2) + "\n", encoding="utf-8")
