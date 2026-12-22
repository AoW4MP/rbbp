"""Run with the same --diff and --acp arguments as faction_loadouts.py."""
import argparse
import json
from pathlib import Path
import sys

parser = argparse.ArgumentParser()
parser.add_argument("--diff", type=Path, required=True)
parser.add_argument("--acp", type=Path, required=True)
args = parser.parse_args()
sys.path.insert(0, str(args.diff.resolve()))
from prophecies import Game, aow4diff, build, fields, of_class, refs, tooltips, value, Texts

root = Path(__file__).resolve().parents[2] / "Data"
cfg = aow4diff.load_config()
game = Game(cfg, str(args.acp))
quests = {game.name(r): r for r in game.of_class("TQuestResource")}
result = {}
for lang in ["EN", "RU"]:
    if lang == "EN":
        texts = tooltips.load_texts(cfg["game"], str(args.acp.parent))
    else:
        texts = tooltips.read_mo(str(Path(cfg["game"]) / "Language/RU/RU.MO"))
        texts.update(tooltips.read_po(str(args.acp.parent.parent / "RbbP_RU/Language/RU/RbbP.po")))
    data, warnings = build(game, texts)
    if warnings:
        raise ValueError(warnings)
    filler = Texts(game, texts)
    def render(mid):
        return filler(mid)
    for k, row in data.items():
        dest = result.setdefault(k, {})
        settings = fields(game.node(quests[row["quest"]]))["Objective Settings"]
        for obj, (_, rid) in zip(row["objectives"], refs(settings), strict=True):
            f = fields(game.node(rid))
            if "Tier Requirement" in f:
                level = fields(game.node(f["Happiness Requirement"][2]))
                dest["city"] = [int(value(f["Tier Requirement"])), int(value(f["Population Requirement"])),
                                int(value(level["Happiness Lower Threshold"]))]
            events = of_class(f.get("Script Events"), "TQuestScriptedPointsObjectiveEvent")
            if events:
                obj["points"] = [[value(fields(e)["Name"]), int(value(fields(e).get("Points")) or 1)] for e in events]
        for group in ["start", "objectives", "rewards"]:
            for line in row[group]:
                mid = line.pop("text")
                if not line.get("html"):
                    line["html"] = render(mid)
        dest[lang] = dict(title=render(row["name"]), start=row["start"], objectives=row["objectives"],
                          rewards=row["rewards"], granted=[[render(g["name"]),render(g["description"])] for g in row["granted"]])
        if row.get("defenders"):
            dest["defenders"] = row["defenders"]
(root / "GEN/Prophecies.json").write_text(json.dumps(result, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")
