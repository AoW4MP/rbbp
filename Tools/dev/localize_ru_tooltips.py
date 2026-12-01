"""Restore Russian concept captions and game keys in tooltip exports."""
import argparse
import collections
import re
from pathlib import Path

from restore_wiki_references import DATA, LINK, clean, dump_pairs, plain, read, read_mo, save

SPAN = r'(?:<span style="">|<hyperlink>)([^<>]+)(?:</span>|</hyperlink>)'
WRAPPED = re.compile(r"<<([a-z,]*):" + SPAN + r">>|" + SPAN)
LATIN = re.compile(r"[A-Za-z]{2}|[A-Z](?:[ _.]+[A-Z]){2}")
RU = re.compile(r"[А-Яа-яЁё]")

ALIASES = {
    "leader": "GLOBAL.LeaderConcept",
    "leaderconceptname": "GLOBAL.LeaderConcept",
    "independentcityconceptname": "GLOBAL.IndependentCityConcept",
    "dsalliance": "GLOBAL.DSAllianceConcept",
    "chargehexes": "GLOBAL.ChargeConcept",
    "puresoul": "GLOBAL.PROPERTIES.PURE_SOUL",
    "shroudedarcanum": "GLOBAL.STRUCTURES.SHROUDED_ARCANUM",
    "entwinedscourgeunit": "GLOBAL.UNITS.ENTWINED_SCOURGE_UNIT",
    "order": "GLOBAL.OrderConcept", "chaos": "GLOBAL.ChaosConcept",
    "nature": "GLOBAL.NatureConcept", "materium": "GLOBAL.MateriumConcept",
    "astral": "GLOBAL.AstralConcept", "shadow": "GLOBAL.ShadowConcept",
}

# Link labels used in different grammatical contexts by the game templates.
FORMS = {
    "GLOBAL.UnitConcept": {"m": "воины", "gen": "воина", "dat": "воину", "pre": "воине", "ins": "воином"},
    "GLOBAL.WorldMapConcept": {"pre": "глобальной карте", "gen": "глобальной карты"},
    "GLOBAL.GoldConcept": {"pre": "золоте", "gen": "золота"},
    "GLOBAL.ManaConcept": {"pre": "мане", "gen": "маны"},
    "GLOBAL.UnitTierConcept": {"gen": "ранга воина"},
    "GLOBAL.TurnConcept": {"gen": "хода", "dat": "ходу", "pre": "ходе"},
    "GLOBAL.CityConcept": {"m": "города", "gen": "города", "dat": "городу", "pre": "городе", "ins": "городом"},
    "GLOBAL.EmpireConcept": {"m": "империи", "gen": "империи", "dat": "империи", "acc": "империю", "pre": "империи", "ins": "империей"},
    "GLOBAL.ProvinceConcept": {"m": "провинции", "gen": "провинции", "dat": "провинции", "acc": "провинцию", "pre": "провинции", "ins": "провинцией"},
    "GLOBAL.IndependentCityConcept": {"m": "вольные города", "gen": "вольного города", "dat": "вольному городу", "pre": "вольном городе", "ins": "вольным городом"},
    "GLOBAL.CombatConcept": {"gen": "боя", "dat": "бою", "pre": "бою", "ins": "боем"},
    "GLOBAL.HeroConcept": {"m": "герои", "gen": "героя", "dat": "герою", "acc": "героя", "pre": "герое", "ins": "героем"},
    "GLOBAL.SpellConcept": {"m": "заклинания", "gen": "заклинания", "dat": "заклинанию", "pre": "заклинании", "ins": "заклинанием"},
    "GLOBAL.LeaderConcept": {"m": "правители", "gen": "правителя", "dat": "правителю", "acc": "правителя", "pre": "правителе", "ins": "правителем"},
}
CONTEXT_FORMS = {
    ("GLOBAL.UnitUpkeepConcept", "GLOBAL.UnitMoraleConcept"): "боевой дух",
    ("GLOBAL.UnitUpkeepConcept", "GLOBAL.ImperiumConcept"): "империум",
}
LOCALIZATION_IDS = {
    "GLOBAL.EQUIPMENT.CRYSTALRUNNER_MOUNT": "META_EMPIRE@PROGRESSION_ITEM@CRYSTAL_HORSE_MOUNT@NAME",
    "GLOBAL.PROPERTIES.PURE_SOUL": "DLC@ARCHONPROPHECY@TOME_ARCHON@SKILL2@NAME",
    "GLOBAL.STRUCTURES.SHROUDED_ARCANUM": "DLC@SECRETSOFTHEARCHMAGES@EXPLORATIONSITES_STRATEGIC@SHROUDED_ALTAR@NAME",
    "GLOBAL.UNITS.ENTWINED_SCOURGE_UNIT": "UNITS_WILDLIFE@ENTWINED_03@NAME",
    "GLOBAL.EQUIPMENT.ETERNAL_SHATTERBLADES": "DLC@GIANTKINGS@WEAPON@CRYSTAL_DWELLING@WEAPON_01@NAME",
    "GLOBAL.EQUIPMENT.ETERNAL_TITANS_GREATBOW": "DLC@GIANTKINGS@WEAPON@CRYSTAL_DWELLING@WEAPON_02@NAME",
    "GLOBAL.EQUIPMENT.ETERNAL_GOLDSEEKERS_PICKAXE": "DLC@GIANTKINGS@WEAPON@CRYSTAL_DWELLING@WEAPON_03@NAME",
    "GLOBAL.EQUIPMENT.ETERNAL_LITHORINE_ORB": "DLC@GIANTKINGS@WEAPON@CRYSTAL_DWELLING@WEAPON_04@NAME",
    "GLOBAL.STRUCTURES.BREACHED_ARCANUM": "DLC@SECRETSOFTHEARCHMAGES@EXPLORATIONSITES_STRATEGIC@BREACHED_ALTAR@NAME",
    "GLOBAL.PROPERTIES.HEROTRAIT_GOVERNANCE_WIZARD_GOVERNOR": "HERO_TRAIT@GOVERNANCE@WIZARD_GOVERNOR@NAME",
}
for variant in ("FIRE", "FROST", "ROCK"):
    LOCALIZATION_IDS[f"GLOBAL.PROPERTIES.HEROTRAIT_GOVERNANCE_GIANT_GOVERNOR_{variant}"] = (
        "DLC@GIANTKINGS@HERO_TRAIT@GOVERNANCE@GIANT_GOVERNOR@NAME"
    )
TITLE_OVERRIDES = {
    "GLOBAL.UnitMoraleConcept": "Боевой дух",
}


CAPTIONS = {
    "head helmet": "Шлем", "reaver axe": "Топор корсара", "primal shield": "Щит первобытных",
    "godir greataxe": "Секира годира", "greataxe": "Секира", "greatsword": "Двуручный меч",
    "lance": "Копьё", "staff of fire": "Посох огня", "staff of frost": "Посох холода",
    "staff of lightning": "Посох молний", "staff of poison": "Посох яда",
    "staff of spirit": "Посох духа", "staff of steel": "Стальной посох",
    "bow": "Лук", "crossbow": "Арбалет", "godir bow": "Лук годира",
    "fire orb": "Сфера огня", "frost orb": "Сфера холода", "lightning orb": "Сфера молний",
    "poison orb": "Сфера яда", "spirit orb": "Сфера духа",
    "fire polehammer": "Древковый молот огня", "stone polehammer": "Каменный древковый молот",
    "storm polehammer": "Грозовой древковый молот", "icetouch": "Ледяное прикосновение",
    "whisperingstoneconcept": "Камень шёпота", "lich queen leader": "Королева-лич Меленис",
    "the destroyer property": "Разрушительница", "chosen alipavar": "Избранник Аллипавар",
    "cruel damage multiplier": "Жестокость", "arcanist mastery": "Мастерство арканиста",
    "chosen boszorkan": "Избранник Бозоркана", "forgefather property": "Отец Кузни",
    "voxsebas blessing ability": "Благословение Вокс-Себаса", "mountain walk": "Хождение по горам",
    "mend matter": "Восстановление материи", "arcended diviner": "Вознесённый прорицатель",
    "frost evocation": "Призыв холода", "lightning evocation": "Призыв молний",
    "mana unchained": "Высвобождение маны", "natural regeneration": "Естественное восстановление",
    "rallying blessing": "Воодушевляющее благословение", "collectors gift": "Дар Собирательницы",
    "chosen kralicavir": "Избранник Краликавир", "inspiring resistance": "Вдохновляющее сопротивление",
    "storm marked": "Метка бури", "grovetenders gift": "Дар Хранительницы",
    "chosen sumuskira": "Избранник Самаскиры", "radiant guidance": "Лучезарное наставление",
    "chosen soncevar": "Избранник Сонсевара", "hs dagger throw ability": "Бросок кинжала",
    "weakening aura": "Аура ослабления", "kralicavir summon undead": "Призыв нежити Краликавир",
    "chosen of voxsebas ability": "Избранник Вокс-Себаса", "chosen voxsebas": "Избранник Вокс-Себаса",
    "voxsebas creation ability": "Творение Вокс-Себаса",
}

TERRAIN = {
    "Ashlands": "Пепельные земли", "Forest": "Лес", "Grasslands": "Равнины",
    "Mushroom Forest": "Грибной лес", "Sand": "Пески", "Snow": "Снег", "Swamp": "Болото",
}


def restore_prose(text):
    text = re.sub(r"Alters terrain to ([A-Za-z ]+?) +at (.*?) per (.*?)\. Extends in a radius equal to the city tier\.",
                  lambda m: (f"Меняет тип местности на «{TERRAIN[m[1]]}» со скоростью {m[2]} за {m[3]}."
                             " Радиус действия равен уровню города.").replace(">Провинция[", ">провинций[")
                  if m[1] in TERRAIN else m[0], text)
    replacements = {
        " active in combat.": " действует в бою.",
        "Units on Forest provinces suffer from ": "На воинов в лесных провинциях действует эффект ",
        " are restored to full ": " полностью восстанавливают ",
        " and regain ": " и восстанавливают ", " of their ": " своих ",
        " after using a ": " после использования ", " grant ": " дают ", " income.": " дохода.",
        " income bonus increased by +": " увеличивает доход на +",
        " attacks gain +": " наносит на ", "% damage.": "% больше урона.",
        "Build Roads can be enabled in the ": "Строительство дорог включается на панели ",
        " panel. Roads are built on hexes the ": ". Дороги строятся на клетках, по которым проходит ",
        " moves along for 3 ": ". Стоимость за клетку: 3 ", " per hex.": ".",
        "Dark Lady Melenis holds court on this realm, her assassins keeping the minor houses in line, while the undead legions under her command crush any false claimants.":
            "Тёмная владычица Меленис правит этим миром. Её убийцы держат малые дома в повиновении, а легионы нежити сокрушают самозванцев.",
        "The Lich Queen ": "", " starts with a large ": " начинает игру с большим ",
        " starts with some ": " начинает игру с несколькими ", " as ": " в качестве ",
        "Whoever defeats ": "Тот, кто победит ", " is [abilityblue]Victorious": " одержит победу",
        "Feedback related to the empire development system. Subject examples: ": "Отзывы о системе развития империи. Примеры тем: ",
        " levels, empire points, the empire development interface.": ", очки империи и интерфейс развития империи.",
        "Lethal Thunderstorms ravage this realm.": "Этот мир опустошают смертоносные грозы.",
        "[abilityred]Thunderstorms[/abilityred] occur during Tactical Combat.": "Грозы возникают во время тактического боя.",
        "[abilityred]Thunderstorm[/abilityred]: each turn, 1–3 random units take 20 ": "Гроза: каждый ход от одного до трёх случайных воинов получают 20 ед. ",
        " and each unit on the battlefield suffers ": ", а все воины на поле боя получают эффект ",
        "Target gains ": "Цель получает эффект ", "Target province becomes ": "Выбранная провинция получает свойство ",
        "The <hyperlink>": "<hyperlink>", " tolerates you.": " терпит вас.",
        "Grants the same benefits as ": "Даёт те же преимущества, что и ",
        "Grants the same benefits в качестве ": "Даёт те же преимущества, что и ",
        "If you assign a ": "Если назначить ", " and make more sacrifices you may reach an ": " и принести больше жертв, можно заключить ",
        "The first city you acquire gains +": "Первый приобретённый город получает +",
        "This unit gains +": "Этот воин получает +", "% extra ": "% к получаемому ",
        "This unit gains:": "Этот воин получает:", ", increasing ": ", повышающее шанс на ",
        " with each spell cast in combat.": " с каждым заклинанием, произнесённым в бою.",
        "Unit gains ": "Воин получает ", " and inflicts ": " и наносит ", " until the end of combat.": " до конца боя.",
        "When an attack hits, the attacker sustains ": "При попадании атакующий получает ",
        " Hit Points out of combat per turn.": " ед. здоровья за ход вне боя.",
        "- Units ": "• ", "[abilityblue]Nature[/abilityblue]": "приверженность природе",
        "на Population": "на {Population}", "WEAK_POSHOT>ResolvedMultiplier": "{WEAK_POSHOT>ResolvedMultiplier}",
        "SPREFFECT_DESCRIPTION>NumTurns": "{SPREFFECT_DESCRIPTION>NumTurns}",
    }
    for old, new in replacements.items():
        if old.startswith(("WEAK_POSHOT", "SPREFFECT")):
            text = re.sub(r"(?<!\{)" + re.escape(old), lambda _: new, text)
        else:
            text = text.replace(old, new)
    if "attacks targeting this unit suffer" in text:
        text = text.replace(" and ", " и ").replace(" attacks targeting this unit suffer ", " по этому воину получают штраф ")
        text = text.replace("Can stack up to ", "Накапливается до ").replace(" times.", " раз.")
    if "получает эффект " in text or "Выбранная провинция получает свойство " in text:
        text = re.sub(r"(?<=</hyperlink>) for (?=<eventColor>)", " на ", text)
    if "Даёт те же преимущества" in text:
        text = text.replace(" and ", " и ")
    return text.replace(" за turn.", " за ход.").replace(
        " per turn. Extends in a radius equal to the city tier.", " за ход. Радиус действия равен уровню города."
    )


def normalized(value):
    return re.sub(r"[^a-z0-9-]", "", value.lower())


def label_text(value):
    value = LINK.sub(r"\2", clean(value))
    value = re.sub(r"(?<=[А-Яа-яЁё])(?:[a-z]{1,3}\{\d+\})+[a-z]{0,3}", "", value)
    value = re.sub(r"(?<=[А-Яа-яЁё])[afmnlxpc]{1,3}(?=\W|$)", "", value)
    return re.sub(r"<[^<>]+>|\[[\w-]+/\]", "", value).strip()


def main(language_path, hyperlink_dump, apply=False, live=None):
    filenames = ("concept_tooltips.json", "reference_tooltips.json")
    catalogs = {lang: {file: read(DATA / lang / file) for file in filenames} for lang in ("EN", "RU")}
    mo = {lang: read_mo(language_path / lang / f"{lang}.MO") for lang in ("EN", "RU")}
    names = {}
    labels = collections.defaultdict(set)
    keys = set()
    for field, loc_id in dump_pairs(hyperlink_dump):
        if field.endswith(".Name}"):
            key = field[1:-len(".Name}")]
            caption = label_text(loc_id)
            if RU.search(caption) and not LATIN.search(caption):
                names[key] = caption
                keys.add(key)
        if not field.endswith(".HyperlinkID}") or not loc_id:
            continue
        key = field[1:-len(".HyperlinkID}")]
        en, ru = (label_text(mo[lang].get(loc_id, "")) for lang in ("EN", "RU"))
        if en and RU.search(ru) and not LATIN.search(ru):
            names[key] = ru
            labels[normalized(en)].add(key)
            keys.add(key)
    for file in filenames:
        for key, record in catalogs["RU"][file].items():
            ru = label_text(record.get("name", ""))
            if RU.search(ru) and not LATIN.search(ru):
                names[key] = ru
                en = label_text(catalogs["EN"][file].get(key, {}).get("name", ""))
                if en:
                    labels[normalized(en)].add(key)
                keys.add(key)
    if live:
        tags = collections.defaultdict(set)
        for tag, dev_name in dump_pairs(hyperlink_dump.parent / "TextDumps" / "DataStoreTagsDump.txt"):
            if tag and dev_name:
                tags[tag].add(dev_name)
        resources = collections.defaultdict(list)
        for resource in read(live)["resources"]:
            resources[resource.get("dev_name")].append(resource)
        direct = re.compile(r"\[(?:hyperlink|spellref),(GLOBAL\.[\w.@:-]+)\]")
        overlays = read(DATA / "RU" / "reference_descriptions.json")
        linked_keys = {key for text in overlays.values() for key in direct.findall(text)}
        for key in linked_keys - names.keys():
            tagged = tags.get(key.rsplit(".", 1)[-1], set())
            if len(tagged) != 1:
                continue
            matches = resources[next(iter(tagged))]
            if len(matches) != 1:
                continue
            titles = {label_text(field["RU"]) for field_name, field in matches[0]["text"].items()
                      if field_name.startswith("FScreenName") and field.get("RU")}
            if len(titles) == 1:
                title = next(iter(titles))
                if RU.search(title) and not LATIN.search(title):
                    names[key] = title

    names.update({key: label_text(mo["RU"][loc_id]) for key, loc_id in LOCALIZATION_IDS.items()})
    names.update(TITLE_OVERRIDES)
    keys.update(names)
    key_index = collections.defaultdict(set)
    for key in keys:
        suffix = key.rsplit(".", 1)[-1]
        for label in (suffix, suffix.removesuffix("Concept"), key.removeprefix("GLOBAL.")):
            key_index[normalized(label)].add(key)

    unknown = collections.Counter()
    def restore(text, owner):
        def replace(match):
            prefix, wrapped, unwrapped = match.groups()
            source = wrapped or unwrapped
            if LINK.fullmatch(source) or not LATIN.search(source) or RU.search(source):
                return match[0]
            term = normalized(source)
            candidates = key_index.get(term) or labels.get(term) or set()
            alias = ALIASES.get(term)
            if alias in names:
                candidates = {alias}
            elif len(candidates) > 1:
                preferred = {key for key in candidates if normalized(key.removeprefix("GLOBAL.")).removesuffix("concept") == term
                             and key.startswith("GLOBAL.") and key.count(".") == 1}
                if len(preferred) == 1:
                    candidates = preferred
            if len(candidates) != 1:
                caption = CAPTIONS.get(source.casefold())
                if caption:
                    return f"<hyperlink>{caption}</hyperlink>" if match[0].startswith("<hyperlink>") else caption
                unknown[source] += 1
                return match[0]
            key = next(iter(candidates))
            codes = set((prefix or "").split(","))
            case = next((case for case in ("gen", "dat", "acc", "ins", "pre", "nom") if case in codes), None)
            case = case or ("m" if codes & {"m", "cm", "mc"} else "")
            caption = CONTEXT_FORMS.get((owner, key)) or FORMS.get(key, {}).get(case)
            if not caption:
                caption = names[key]
                if prefix is not None and match.start() > 0 and caption[:1].isupper():
                    if not re.search(r"(?:^|[.!?]|<bullet>|<br>)\s*$", text[:match.start()]):
                        caption = caption[0].lower() + caption[1:]
            return f"[hyperlink,{key}]{caption}[/hyperlink]"
        def replace_keyed(match):
            key, caption = match.groups()
            translated = names.get(key) or CAPTIONS.get(caption.casefold())
            if translated and LATIN.search(caption) and not RU.search(caption):
                start, end = match.span(2)
                return match[0][:start - match.start()] + translated + match[0][end - match.start():]
            return match[0]

        text = re.sub(r"\{LOC\.([\w@]+)\}", lambda m: mo["RU"].get(m[1]) or m[0], text)
        return WRAPPED.sub(replace, LINK.sub(replace_keyed, text))

    for file in filenames:
        records = catalogs["RU"][file]
        changed = 0
        for key, row in records.items():
            if not isinstance(row.get("description"), str):
                continue
            text = row["description"]
            if key == "GLOBAL.KeeperConcept":
                text = re.sub(r'не менее <span style="">M I S C\. R A C E_ P O P U L A T I O N_ T H R E S H O L D</span>%',
                              "не менее установленной доли", text)
                text = re.sub(r'на <span style="">M I S C\. R A C E_ P O P U L A T I O N_ O V E R T A K E_ T H R E S H O L D</span>',
                              "на установленное число", text)
            text = text.replace("<<acc,c<hyperlink>", "<<acc,c:<hyperlink>")
            updated = restore(text, key)
            if key == "GLOBAL.MortalRacesLoreConcept":
                updated = updated.replace("WIP", "В разработке")
            if key == "GLOBAL.KeeperConcept":
                updated = updated.replace("]население[/hyperlink]", "]населения[/hyperlink]", 1)
                updated = updated.replace("]население[/hyperlink] больше", "]жителей[/hyperlink] больше")
                updated = updated.replace("]вассал[/hyperlink]", "]вассалов[/hyperlink]")
            if key == "GLOBAL.UnitUpkeepConcept":
                updated = updated.replace('<span style="">применённых чар</span>',
                                          "[hyperlink,GLOBAL.UnitEnchantmentConcept]применённых чар[/hyperlink]")
            if updated != row["description"]:
                changed += 1
                row["description"] = updated
        print(file, changed)
        if apply:
            save(DATA / "RU" / file, records)
    descriptions_path = DATA / "RU" / "reference_descriptions.json"
    descriptions = read(descriptions_path)
    localized = {original: restore_prose(restore(text, "")) for original, text in descriptions.items()}
    print(descriptions_path.name, sum(text != localized[original] for original, text in descriptions.items()))
    if apply:
        save(descriptions_path, localized)
    print("Unresolved mixed-language spans", sum(unknown.values()), unknown.most_common())


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("language_path", type=Path)
    p.add_argument("hyperlink_dump", type=Path)
    p.add_argument("--apply", action="store_true")
    p.add_argument("--live", type=Path)
    args = p.parse_args()
    main(args.language_path, args.hyperlink_dump, args.apply, args.live)
