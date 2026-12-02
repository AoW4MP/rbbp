const skillListText = {
    title: ["Skill List", "Список навыков"],
    tree: ["Skill tree", "Дерево навыков"],
    nav: ["Hero Builder", "Конструктор героя"],
    search: ["Search", "Поиск"],
    source: ["Source", "Источник"],
    type: ["Skill type", "Тип навыка"],
    sort: ["Sort by", "Сортировка"],
    allSources: ["All sources", "Все источники"],
    allTypes: ["All types", "Все типы"],
    allClasses: ["All classes", "Все классы"],
    allRulers: ["All rulers", "Все правители"],
    class: ["Classes", "Классы"],
    ruler: ["Rulers", "Правители"],
    affinity: ["Affinity skills", "Навыки приверженности"],
    affinitySkill: ["Affinity skill", "Навык приверженности"],
    availableTo: ["Ruler types", "Типы правителей"],
    minimumAffinity: ["Required affinity", "Требуется приверженность"],
    heroLevel: ["Available from hero level", "Доступен с уровня героя"],
    dragonBaseType: ["Base dragon type", "Исходный тип дракона"],
    anyDragonType: ["Any", "Любой"],
    commonDragonEffect: ["Effect for other dragon types", "Эффект для остальных типов драконов"],
    dragonVariant: ["Variant", "Вариант"],
    dragonUnlocks: ["Unlocks by dragon type", "Открываемые навыки по типу дракона"],
    grantedBy: ["Granted by", "Даётся навыком"],
    unlocksSkills: ["Unlocks skills", "Открывает для изучения"],
    noRulers: ["Ruler types are unspecified in the game data.", "Типы правителей в игровых данных не указаны."],
    activeAbility: ["Active ability", "Активная способность"],
    passiveAbility: ["Passive ability", "Пассивная способность"],
    spellPreview: ["Spell description", "Описание заклинания"],
    spellCost: ["Casting cost", "Стоимость применения"],
    spellStrategicPoints: ["World casting points", "Очки глобальных заклинаний"],
    spellTacticalPoints: ["Combat casting points", "Очки боевых заклинаний"],
    pantheon: ["Pantheon", "Пантеон"],
    training: ["Training Camp", "Учебный лагерь"],
    culture: ["Culture", "Культура"],
    other: ["Other skills", "Другие навыки"],
    outsideTree: ["Outside the skill tree", "Вне дерева навыков"],
    unknownSource: ["Source unspecified", "Источник не указан"],
    questSource: ["Quests and events", "Задания и события"],
    questReward: ["Quest reward", "Награда за задание"],
    ysarielLoadout: ["Ysariel's loadout", "Снаряжение Изариэля"],
    hiddenSkill: ["Hidden skill", "Скрытый навык"],
    active: ["Active", "Активный"],
    passive: ["Passive", "Пассивный"],
    spell: ["Unlocks a spell", "Открывает заклинание"],
    name: ["Skill", "Навык"],
    description: ["Description", "Описание"],
    depth: ["Position in tree", "Порядок в дереве"],
    range: ["Range", "Дальность"],
    accuracy: ["Accuracy", "Точность"],
    damage: ["Damage", "Урон"],
    action: ["Action", "Действие"],
    ascending: ["Sort ascending", "По возрастанию"],
    descending: ["Sort descending", "По убыванию"],
    reset: ["Clear filters", "Сбросить фильтры"],
    loading: ["Loading skills…", "Загрузка навыков…"],
    empty: ["No skills match the filters.", "По этим фильтрам ничего не найдено."],
    missing: ["No description in the game data.", "В игровых данных нет описания."],
    more: ["Show more skills", "Показать ещё навыки"],
    requires: ["Prerequisite", "Предыдущий навык"],
    requiresAny: ["One of these skills", "Один из предыдущих навыков"]
};

const skillRulerLabels = {
    "Mortal Champion": ["Champion", "Герой / Чемпион"],
    "Wizard King": ["Wizard King", "Король-волшебник"],
    "Dragon Lord": ["Dragon Lord", "Повелитель драконов"],
    "Eldritch Sovereign": ["Eldritch Sovereign", "Тёмный повелитель"],
    "Giant Kings": ["Giant King", "Король великанов"],
    Vampire: ["Elder Vampire", "Старший вампир"]
};

const skillSourceConcepts = {
    "Mortal Champion": "MortalChampionConcept",
    "Wizard King": "WizardKingLoreConcept",
    "Dragon Lord": "DragonLordConcept",
    "Eldritch Sovereign": "EldritchSovereignLoreConcept",
    "Giant Kings": "GiantKingLoreConcept",
    Vampire: "ElderVampireLoreConcept",
    Warrior: "HeroClassWarrior",
    Defender: "HeroClassDefender",
    Ranger: "HeroClassRanger",
    Elementalist: "HeroClassMage",
    Ritualist: "HeroClassRitualist",
    Warlock: "HeroClassWarlock",
    Spellblade: "HeroClassSpellblade",
    "Death Knight": "HeroClassDeathKnight",
    Battlesaint: "HeroClassBattlesaint",
    affinity: "HeroDedication",
    pantheon: "PantheonLoreConcept"
};

const skillReferenceAliases = new Map(Object.entries({
    EnchantingNonRepeatingConcept: ["усиливаются"],
    StatusResistanceConcept: ["Status Resistance", "сопротивлению эффектам"],
    ResistanceConcept: ["Resistance"],
    HitPointConcept: ["Hit Points", "здоровье"],
    MeleeConcept: ["ближнем бою"],
    DebuffConcept: ["ослабляющие", "ослабляющие способности", "ослабляющих способностей"],
    MagicConcept: ["Magic", "магическими"],
    MagicStrikeConcept: ["магических ударов"],
    CriticalHitConcept: ["Critical Hit"],
    UnitMoraleConcept: ["Low Morale", "низкий"],
    AffinityConcept: ["Order Affinity", "Chaos Affinity", "Astral Affinity", "Materium Affinity", "Nature Affinity", "Shadow Affinity",
        "приверженность порядку", "приверженность хаосу", "приверженность астралу", "приверженность материи", "приверженность природе", "приверженность тени"],
    TurnConcept: ["х", "х."],
    RangedConcept: ["стрелковая", "стрелковые"],
    ChargeConcept: ["натиска"],
    WorldMapRegeneration: ["восстанавливают"],
    WorldMapSpellConcept: ["Глобальное заклинание"],
    OverchargedSpellConcept: ["Overcharged Spell", "в режиме перегрузки"],
    SharpConcept: ["шипастую"],
    "UNITS.DREAD_SPIDER_MATRIARCH": ["матриарха кошмарных пауков"],
    "UNITS.VAMPIRE_SPIDER_MATRIARCH": ["матриарха пауков-вампиров"],
    "UNITS.BOLT_REPEATER": ["многозарядную баллисту"],
    "UNITS.LIVING_VINE_UNIT": ["Living Vines"],
    "SPECIAL_OPERATIONS.WIGHTBORN": ["Wightborn"],
    "UNITS.VIGIL": ["Vigil", "смотрящего"],
    "UNITS.BLOOD_MAGGOT": ["кровавую личинку"],
    "UNITS.WARG": ["варг"],
    "UNITS.LIEUTENANT": ["лейтенанта"],
    "UNITS.CLAY_ARBALEST": ["глиняного арбалетчика"],
    "UNITS.CLAY_CHARGER": ["глиняного берсерка"],
    "UNITS.CLAY_DEFENDER": ["глиняного защитника"],
    "UNITS.ANIMATED_IRON_SWORD": ["Animated Sword"],
    "UNITS.ANIMATED_STEEL_HAMMER": ["оживлённый молот"],
    "UNITS.ANIMATED_STEEL_SHIELD": ["Animated Shield"]
}).flatMap(([concept, names]) => names.map((name) => [name.toLowerCase().replace(/ё/g, "е"), concept])));

const skillAbilityReferences = {
    HS_PUSHING_ATTACK_ABILITY: "hs_defender_pushing_attack_unit_property_ability_hs_defender_pushing_attack",
    WARSEEKER: "0000048d0000104e",
    SIPHON_BLOOD: "siphon_blood_ability_hs_siphon_blood",
    INEXORABLE_CAST_ABILITY: "hs_mage_inexorable_cast_ability_hs_mage_inexorable_cast",
    NEW_LIFE_STEAL: "000004970000362e",
    PREPARED_SHOT: "0000048d00002049",
    PREPARED_STRIKE: "0000048d00002045",
    FRENZY: "0000048b00000b35"
};

const skillUnitReferenceIds = {
    ANIMATED_IRON_SWORD: "animated_sword",
    ANIMATED_STEEL_HAMMER: "animated_hammer",
    ANIMATED_STEEL_SHIELD: "animated_shield"
};

const skillDumpReferences = {
    "GLOBAL.AfflictingMiasmaHazard": ["UNITPROPERTIES_TACTICALOBSTACLES@AFFLICTING_MIASMA", "name", "description"],
    "GLOBAL.SharpConcept": ["UNITPROPERTIES_TACTICALOBSTACLES@SHARP_TAG", "name", "description"],
    "GLOBAL.OverchargedSpellConcept": ["INTERFACE@TEXT", "spell_overcharge_name", "spell_overcharge_tooltip"],
    "GLOBAL.PROPERTIES.ASCENDED_ARTILLERIST_COMBAT_PROPERTY": ["META_EMPIRE@ASCENSION_TRAIT@DREADNOUGHT@ARTILLERIST", "combat_property_name", "combat_property_description"]
};

const skillDumpEffectKeys = {
    Bleeding: "BLEEDING",
    Weakened: "WEAKENED",
    Marked: "MARKED",
    "Afflicting miasma status effect": "AFFLICTING_MIASMA_STATUS_EFFECT",
    "Bolstered resistance": "BOLSTERED_RESISTANCE",
    "Sundered resistance": "SUNDERED_RESISTANCE",
    Strengthened: "STRENGTHENED"
};

const skillSourceIcons = {
    "": "Interface/Header/HeroesIcon.png",
    class: "Text/hero.png",
    ruler: "Text/throne.png",
    "Mortal Champion": "FactionCreation/champion.png",
    "Wizard King": "FactionCreation/wizard_king.png",
    "Dragon Lord": "FactionCreation/dragon_lord.png",
    "Eldritch Sovereign": "FactionCreation/eldritch_sovereign.png",
    "Giant Kings": "FactionCreation/giant_king.png",
    Vampire: "FactionCreation/elder_vampire.png",
    Warrior: "FactionCreation/warrior.png",
    Defender: "FactionCreation/defender.png",
    Ranger: "FactionCreation/ranger.png",
    Elementalist: "FactionCreation/mage.png",
    Ritualist: "FactionCreation/ritualist.png",
    Warlock: "FactionCreation/warlock.png",
    Spellblade: "FactionCreation/spellblade.png",
    "Death Knight": "FactionCreation/death_knight.png",
    Battlesaint: "FactionCreation/battlesaint.png",
    affinity: "Interface/signature.png",
    pantheon: "Text/pantheon.png",
    training: "Text/xp.png",
    culture: "Interface/Header/CultureUnitsIcon.png",
    other: "Text/hero.png"
};

const skillSpecialSources = {
    "Affinity Hero Skill Group": "affinity",
    "Pantheon Hero Skills": "pantheon",
    "Training Camp Skill Group": "training"
};

const skillUnlistedCultures = {
    hs_warriors_soul_invalid: "oathsworn",
    hs_nobility_invalid: "oathsworn",
    hs_harmonize_invalid: "oathsworn",
    hs_astral_summoners_spirit_summoner_invalid: "mystic",
    hs_attunement_seekers_overcharge_cast_disabled: "mystic",
    hs_ciphers_of_dissonance_invalid: "mystic",
    hs_spell_arcanists_overcharge_cast_disabled: "mystic",
    hs_resistance_training_disabled: "mystic",
    hs_attunement_star_blades_invalid: "mystic",
    hs_bolstering_invalid: "industrious",
    hs_twin_awaken_invalid: "high",
    hs_cull_the_weak_invalid: "dark",
    hs_brutal_mark_invalid: "barbarian",
    hs_focused_aggression_invalid: "reaver"
};

const skillCultureLabels = {
    barbarian: ["Barbarian culture", "Культура варваров"],
    dark: ["Dark culture", "Культура Тьмы"],
    high: ["High culture", "Культура Высших"],
    industrious: ["Industrious culture", "Культура мастеровых"],
    mystic: ["Mystic culture", "Культура мистиков"],
    oathsworn: ["Oathsworn culture", "Культура Присягнувших"],
    primal: ["Primal culture", "Культура Первобытных"],
    reaver: ["Reaver culture", "Культура корсаров"]
};

const skillSignatureRulers = {
    DRAGONLORDS: "Dragon Lord",
    ELDRITCHREALMS: "Eldritch Sovereign",
    GIANTKINGS: "Giant Kings",
    THRONESOFBLOOD: "Vampire"
};

const skillGiantVariants = {
    Fire: ["Fire Giant King", "Король огненных великанов", "fire_giant_king"],
    Frost: ["Frost Giant King", "Король ледяных великанов", "frost_giant_king"],
    Storm: ["Storm Giant King", "Король штормовых великанов", "storm_giant_king"],
    Rock: ["Rock Giant King", "Король каменных великанов", "rock_giant_king"]
};

const skillAffinityLabels = {
    astral: ["Astral", "Астрал"],
    chaos: ["Chaos", "Хаос"],
    materium: ["Materium", "Материя"],
    nature: ["Nature", "Природа"],
    order: ["Order", "Порядок"],
    shadow: ["Shadow", "Тень"]
};

// The four thresholds match the unlock settings on all 24 common dedications.
const skillDedicationThresholds = [1, 4, 6, 8];

const skillDragonAffinities = {
    order: ["Order Dragon", "Дракон порядка"],
    chaos: ["Chaos Dragon", "Дракон хаоса"],
    astral: ["Astral Dragon", "Дракон астрала"],
    nature: ["Nature Dragon", "Дракон природы"],
    materium: ["Materium Dragon", "Дракон материи"],
    shadow: ["Shadow Dragon", "Дракон тени"]
};

const skillPantheonSpells = {
    arctica: "articas_ice_age",
    belbedor: "belbedors_folly",
    bhajif: "bhajifs_disruption",
    cinren: "cinrens_temptation",
    duatha: "thulyanas_contortion",
    evermore: "fanfare_of_mercy",
    frikka: "frikkas_revelation",
    karissa: "karissas_immolation",
    nimue: "nimues_failure",
    noctus: "noctus_mastery",
    yaka: "yakas_feline_infusion",
    ydgaard: "ydgaards_trade",
    ysariel: "ysariels_fallen_form",
    zaethyl: "zaethyls_paradise"
};

function localizeSkillCatalogFrame(main, label) {
    document.title = "AoW4 RbbP - " + label("title");
    for (const element of main.querySelectorAll("[data-skill-text]")) {
        element.textContent = label(element.dataset.skillText);
    }
    for (const element of main.querySelectorAll("[data-skill-label]")) {
        element.setAttribute("aria-label", label(element.dataset.skillLabel));
    }
    main.classList.add("wiki-language-ready");
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.documentElement.lang !== "ru") return;
    const main = document.querySelector(".hero-skills");
    if (main) localizeSkillCatalogFrame(main, (key) => skillListText[key][1]);
}, { once: true });

function initializeSkillCatalog() {
    const language = getUserSettings().language === "RU" ? "ru" : "en";
    const local = (labels) => labels[language === "ru" ? 1 : 0];
    const label = (key) => local(skillListText[key]);
    const collator = new Intl.Collator(language, { sensitivity: "base", numeric: true });
    const main = document.querySelector(".hero-skills");
    document.documentElement.lang = language;
    localizeSkillCatalogFrame(main, label);

    const form = main.querySelector("form");
    const { skill, source, type, sort, direction } = form.elements;
    const reset = main.querySelector("[type=reset]");
    const status = main.querySelector("#hero-skill-count");
    const table = main.querySelector(".hero-skill-table");
    const list = table.tBodies[0];
    const more = main.querySelector(".hero-skill-more");
    const pageSize = 24;
    let results = [];
    let shown = 0;
    let descending = false;

    const records = makeSkillCatalogRecords(local, label);
    const groups = [
        ["class", "allClasses"],
        ["ruler", "allRulers"]
    ];
    source.add(new Option(label("allSources"), ""));
    for (const [group, all] of groups) {
        const options = document.createElement("optgroup");
        options.label = label(group);
        options.append(new Option(label(all), group));
        const values = new Map(records.filter((record) => record.group === group)
            .map((record) => [record.sourceKey, record.sourceName]));
        for (const [key, name] of [...values].sort((a, b) => collator.compare(a[1], b[1]))) {
            options.append(new Option(name, key));
        }
        source.append(options);
    }
    for (const key of ["affinity", "pantheon", "training", "culture", "other"]) {
        if (records.some((record) => record.sources.has(key))) source.add(new Option(label(key), key));
    }

    type.add(new Option(label("allTypes"), ""));
    for (const key of ["active", "passive", "affinity", "spell"]) {
        type.add(new Option(label(key === "affinity" ? "affinitySkill" : key), key));
    }
    for (const key of ["name", "source", "depth", "range", "accuracy", "damage", "action"]) {
        sort.add(new Option(label(key), key));
    }
    const query = new URLSearchParams(location.search);
    const id = query.get("resid");
    const grantedAbility = query.get("ability") || "";
    let target = id && records.find((record) =>
        (String(record.skill.resid) === id || record.dragonVariants?.some(({ skill }) => String(skill.resid) === id)) &&
        (record.grantedBy ? record.abilities[0].slug : "") === grantedAbility);
    function clearTarget() {
        if (!target) return;
        target = undefined;
        query.delete("resid");
        query.delete("ability");
    }
    const savedSource = query.get("source");
    if (savedSource === "signature") query.set("source", "affinity");
    if (savedSource === "unavailable") query.set("source", "other");
    skill.value = query.get("skill") ?? "";
    for (const control of [source, type, sort]) {
        const saved = query.get(control.name);
        if ([...control.options].some((option) => option.value === saved)) control.value = saved;
    }
    descending = query.get("direction") === "desc";
    buildCatalogSelect(source, { iconFor: (value) => skillSourceIcons[value], optionKey: "sourceOption", separateGroups: true });
    buildCatalogSelect(type);
    buildCatalogSelect(sort);

    function showNext() {
        const fragment = document.createDocumentFragment();
        const slice = results.slice(shown, shown + pageSize);
        for (const record of slice) fragment.append(renderSkillCatalogRow(record, label));
        const firstNew = fragment.querySelector("h2");
        list.append(fragment);
        if (shown) {
            firstNew?.focus();
        }
        shown += slice.length;
        table.hidden = !results.length;
        more.hidden = shown >= results.length;
        more.textContent = label("more");
        status.textContent = results.length
            ? (language === "ru" ? "Показано " + shown + " из " + results.length : "Showing " + shown + " of " + results.length)
            : label("empty");
    }

    function filter(updateUrl = true) {
        for (const control of [source, type, sort]) syncCatalogSelect(control);
        const words = skillListSearchText(skill.value).split(" ").filter(Boolean);
        results = records.filter((record) => (!type.value || record.types.has(type.value))
            && (!source.value || record.sources.has(source.value))
            && (target ? record === target : skillCatalogMatchesSearch(record, words)));
        table.classList.toggle("hero-skill-table-with-rulers", results.some((record) => record.types.has("affinity")));
        const sameNameOrder = (a, b) => collator.compare(a.name, b.name) || collator.compare(a.variant, b.variant);
        const sortKey = sort.value;
        results.sort((a, b) => {
            if (sortKey === "depth" && (a.signatureLevel != null || b.signatureLevel != null)) {
                if (a.signatureLevel == null || b.signatureLevel == null) return (a.signatureLevel == null) - (b.signatureLevel == null);
                const byLevel = a.signatureLevel - b.signatureLevel;
                return (descending ? -byLevel : byLevel) || sameNameOrder(a, b);
            }
            const left = a.sort[sortKey];
            const right = b.sort[sortKey];
            if (left == null || right == null) {
                return (left == null) - (right == null) || sameNameOrder(a, b);
            }
            const order = typeof left === "number" ? left - right : collator.compare(left, right);
            return (descending ? -order : order) || sameNameOrder(a, b);
        });
        for (const heading of table.querySelectorAll("[data-skill-sort]")) {
            if (heading.dataset.skillSort === sortKey) {
                heading.setAttribute("aria-sort", descending ? "descending" : "ascending");
            } else {
                heading.removeAttribute("aria-sort");
            }
        }
        direction.textContent = descending ? "↓" : "↑";
        direction.setAttribute("aria-label", label(descending ? "ascending" : "descending"));
        reset.hidden = !target && !skill.value && !source.value && !type.value && sort.value === "name" && !descending;

        if (updateUrl) {
            for (const [key, value] of Object.entries({
                skill: skill.value, source: source.value, type: type.value,
                sort: sort.value === "name" ? "" : sort.value, direction: descending ? "desc" : ""
            })) {
                if (value) query.set(key, value);
                else query.delete(key);
            }
            const serialized = query.toString();
            history.replaceState(null, "", location.pathname + (serialized ? "?" + serialized : "") + location.hash);
        }
        if (updateUrl) closeTooltips();
        list.replaceChildren();
        shown = 0;
        showNext();
    }

    skill.addEventListener("input", () => {
        clearTarget();
        filter();
    });
    form.addEventListener("change", (event) => {
        if (event.target === skill) return;
        if (event.target !== sort) clearTarget();
        filter();
    });
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("reset", (event) => {
        event.preventDefault();
        clearTarget();
        skill.value = source.value = type.value = "";
        sort.value = "name";
        descending = false;
        filter();
        skill.focus();
    });
    direction.addEventListener("click", () => {
        descending = !descending;
        filter();
    });
    for (const heading of table.querySelectorAll("[data-skill-sort]")) {
        heading.firstElementChild.addEventListener("click", () => {
            const key = heading.dataset.skillSort;
            descending = sort.value === key && !descending;
            sort.value = key;
            filter();
        });
    }
    more.addEventListener("click", showNext);
    form.hidden = false;
    filter(false);
    main.setAttribute("aria-busy", "false");
}

function makeSkillIcon(file, size) {
    const icon = document.createElement("img");
    icon.src = "/rbbp/Icons/" + file;
    icon.width = icon.height = size;
    icon.alt = "";
    return icon;
}

function makeSkillSourceLabel(name, file) {
    const content = document.createElement("span");
    content.className = "catalog-option-label";
    const text = document.createElement("span");
    text.className = "catalog-option-text";
    text.textContent = name;
    content.append(makeSkillIcon(file || skillSourceIcons.other, 22), text);
    return content;
}

function makeSkillReference(element, concept) {
    if (concept) {
        element.classList.add("gameReference");
        element.dataset.key = "GLOBAL." + concept;
    }
    return element;
}

function prepareSkillCatalogReferences(content) {
    prepareTooltipLinks(content);
    for (const reference of content.querySelectorAll("hyperlink:not([data-key])")) {
        const caption = tooltipLabel(reference.textContent);
        const concept = skillReferenceAliases.get(caption)
            ?? (/^overcharg(?:e|ed)$/.test(caption) && /\bspells?\b/i.test(reference.parentElement.textContent) ? "OverchargedSpellConcept" : undefined);
        if (concept) makeSkillReference(reference, concept);
    }
}

function getSkillCatalogTooltipReference(key) {
    if (typeof key !== "string") return undefined;
    if (key === "GLOBAL.LowMoraleConcept") return tooltipReference("GLOBAL.UnitMoraleConcept");
    if (key === "GLOBAL.PROPERTIES.ANCIENT_OF_EARTH_STAT_BONUS") return tooltipReference("GLOBAL.HitPointConcept");
    if (key === "GLOBAL.PROPERTIES.DEMONIC_HUNGER_PROPERTY_GROUP") return findBy(jsonSpellsLocalized, "resid", 5046586587731);
    if (key === "GLOBAL.PROPERTIES.CRUEL_ABILITY_MODIFIER_PROPERTY") {
        const source = findBy(jsonUnitAbilities, "slug", "heavy_melee_charge_strike_(giants)_ability_000004C000000519");
        const localized = source && findBy(jsonUnitAbilitiesLocalized, "slug", source.slug);
        return localized?.modifiers?.[source.modifiers.findIndex(({ name }) => name === "Cruel")];
    }
    if (Object.hasOwn(skillDumpReferences, key)) {
        const [id, nameField, descriptionField] = skillDumpReferences[key];
        const entry = findBy(jsonAllFromPOLocalized, "id", id);
        if (!entry?.[descriptionField]) return undefined;
        const description = entry[descriptionField]
            .replace(/<eventColor>\{ASCENDED_ARTILLERIST_COMBAT_PROPERTY_EFFECT_DAMAGE[^}]+\}<\/eventColor>(?:\s*ед\.)?\s*/g, "")
            .replace(/<hyperlink>([^<]+)<\/hyperlink>/g, (original, name) => {
                if (!Object.hasOwn(skillDumpEffectKeys, name)) return original;
                const effect = "GLOBAL.PROPERTIES." + skillDumpEffectKeys[name];
                const caption = tooltipReference(effect)?.name;
                return caption ? `[hyperlink,${effect}]${caption}[/hyperlink]` : original;
            });
        const name = key === "GLOBAL.SharpConcept" && entry[nameField] === "Шипыm" ? "Шипы" : entry[nameField];
        return { name, description };
    }

    const property = key.replace(/^GLOBAL\.PROPERTIES\./, "");
    if (Object.hasOwn(skillAbilityReferences, property)) {
        const slug = skillAbilityReferences[property];
        const ability = findBy(jsonUnitAbilitiesLocalized, "slug", slug);
        return ability && { name: ability.name, description: ability.description, unitIcon: ability.icon };
    }

    const rune = /^GLOBAL\.EQUIPMENT_UPGRADES\.RUNE_OF_(PROTECTION|COMMAND|FURY_REPEATING_UPGRADE|CREATION)_(\w+)$/.exec(key);
    let infusionId;
    if (rune) {
        const effect = rune[1].toLowerCase();
        const element = rune[2] === "STONE" ? "rock" : rune[2].toLowerCase();
        infusionId = "equipment_upgrade_passive_rune_of_" + (effect === "fury_repeating_upgrade" ? "power_" + element + "_repeating" : effect + "_" + element);
    } else if (key === "GLOBAL.PROPERTIES.FAST_MOVEMENT") {
        infusionId = "equipment_upgrade_passive_fast_movement";
    }
    if (infusionId) {
        const english = findBy(jsonItemForgeUpgrades, "id", infusionId);
        const infusion = english && findBy(jsonItemForgeUpgradesLocalized, "resid", english.resid);
        const ability = infusion?.abilities?.[0] && findBy(jsonUnitAbilitiesLocalized, "slug", infusion.abilities[0].slug);
        return infusion && { name: infusion.name, description: infusion.description || ability?.description, unitIcon: infusion.icon };
    }

    if (!key.startsWith("GLOBAL.UNITS.")) return undefined;
    const resource = key.slice("GLOBAL.UNITS.".length);
    const id = skillUnitReferenceIds[resource] ?? resource.toLowerCase();
    const english = findBy(jsonUnits, "id", id);
    const unit = english && findBy(jsonUnitsLocalized, "resid", english.resid);
    if (!unit) return undefined;
    const russian = document.documentElement.lang === "ru";
    return {
        name: unit.name.split(/(?<=[а-яё])(?=[А-ЯЁ])/u)[0],
        description: `${unit.hp} <hp></hp><br><a href="/rbbp/HTML/Units.html?unit=${encodeURIComponent(id)}">${russian ? "Открыть карточку воина" : "Open unit card"}</a>`
    };
}

function skillListPlainText(value) {
    return cleanTranslation(value ?? "").replace(/<[^>]*>|\[\/?(?:hyperlink|spellref)(?:,[\w.@:-]+)?\]/gi, " ")
        .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").trim();
}

function skillListSearchText(value) {
    return skillListPlainText(value).normalize("NFKC").toLowerCase().replaceAll("ё", "е");
}

function skillCatalogMatchesSearch(record, words) {
    return words.every((word) => record.search.includes(word));
}

function getSkillCatalogSource(english, classTrees, local, label) {
    const tree = skillListPlainText(english.tree_name);
    const groupName = english.group_name ?? "";
    const special = skillSpecialSources[groupName];
    const outsideTree = groupName === "Invalid Hero Skills";
    const dlc = english.DLC?.trim();
    const primalAnimal = groupName.match(/^Primal SubCulture - (\w+) -/)?.[1]
        ?? english.id.match(/^hs_primal_fury_\((\w+)\)_invalid$/)?.[1];
    if (primalAnimal) {
        const key = "DLC@PRIMALFURY@SUBCULTURE_PRIMAL@" + primalAnimal.toUpperCase();
        const origin = findBy(jsonFactionCreation, "extraLookup", key);
        if (origin) {
            return { sourceKey: "culture", sourceName: skillListPlainText(findOriginLocName(origin, "SubCulture")), sourceIcon: "Text/" + origin.icon + ".png" };
        }
        return { sourceKey: "culture", sourceName: local(skillCultureLabels.primal), sourceIcon: "Text/primal.png" };
    }
    if (outsideTree) {
        const culture = skillUnlistedCultures[english.id];
        if (culture) return { sourceKey: "culture", sourceName: local(skillCultureLabels[culture]), sourceIcon: "Text/" + culture + ".png" };
        if (english.id === "hs_quest_skill_inspiring_presence") {
            return { sourceKey: "other", sourceName: label("questSource"), sourceIcon: "Text/quest.png", outsideTreeStatus: "questReward" };
        }
        if (english.id === "ysariel_flying_hs_hidden") {
            return { sourceKey: "other", sourceName: label("ysarielLoadout"), sourceIcon: "Pantheon/ysariel_sword.png", outsideTreeStatus: "hiddenSkill" };
        }
        if (english.id === "hs_defender_chaotic_rebuke__unused_") {
            const defender = classTrees.get("Defender - Hero Skill Group");
            if (defender) return defender;
        }
    }
    const dlcRuler = english.type === "signature" || outsideTree ? skillSignatureRulers[dlc] : undefined;
    const ruler = dlcRuler || tree || (groupName.startsWith("Origin: Wizard King") ? "Wizard King" : "");
    const rulerLabels = skillRulerLabels[ruler];
    if (special) return { sourceKey: special, sourceName: label(special) };

    if (rulerLabels) {
        const variant = groupName.match(/^Giant Kings - (Fire|Frost|Storm|Rock) -/)?.[1];
        return {
            group: "ruler", sourceKey: ruler, sourceName: local(rulerLabels),
            variant: variant ? local(skillGiantVariants[variant]) : "",
            sourceIcon: variant ? "FactionCreation/" + skillGiantVariants[variant][2] + ".png" : skillSourceIcons[ruler]
        };
    }
    if (outsideTree) return { sourceKey: "other", sourceName: label("unknownSource") };
    if (english.type === "signature") {
        return { sourceKey: "affinity", sourceName: label("affinity") };
    }
    return classTrees.get(groupName) ?? { sourceKey: "other", sourceName: label("other") };
}

function getSkillCatalogSpell(skill) {
    const pantheon = skill.id.match(/^(.+)_secret_spell_hero_skill_normal$/)?.[1];
    const id = Object.hasOwn(skillPantheonSpells, pantheon) && skillPantheonSpells[pantheon];
    const english = id && findBy(jsonSpells, "id", id);
    if (!english) return null;
    const localized = findBy(jsonSpellsLocalized, "resid", english.resid);
    if (!localized) return null;
    return {
        id, englishName: english.name, name: localized.name,
        icon: getSpellIconFile(english, localized), description: localized.description,
        type: localized.spellType, mana: localized.casting_cost, castingPoints: localized.operation_point_cost,
        tactical: localized.tactical
    };
}

function getSkillAffinityRulers(skill, englishSkills) {
    const signatures = skill.type === "signature" ? [skill]
        : (skill.required_skills ?? []).map(({ resid }) => englishSkills.get(resid))
            .filter((requirement) => requirement?.type === "signature");
    const rulers = new Set();
    for (const signature of signatures) {
        const dlc = signature.DLC?.trim();
        if (!dlc) {
            rulers.add("Mortal Champion");
            rulers.add("Wizard King");
        } else if (Object.hasOwn(skillSignatureRulers, dlc)) {
            rulers.add(skillSignatureRulers[dlc]);
        }
    }
    return Object.keys(skillRulerLabels).filter((ruler) => rulers.has(ruler));
}

function getSkillAffinityRequirement(skill, local) {
    const dedication = getDedicationSignature(skill);
    if (dedication && Object.hasOwn(skillAffinityLabels, dedication[1])) {
        const affinity = dedication[1];
        return { affinity, name: local(skillAffinityLabels[affinity]), points: skillDedicationThresholds[Number(dedication[2]) - 1] };
    }

    return null;
}

function getSkillCombatSort(ability) {
    const damage = skillListPlainText(ability?.damage).match(/\d+/g);
    return {
        range: ability?.range == null ? null : Number(ability.range),
        accuracy: ability && (parseInt(ability.accuracy, 10) || 100),
        damage: damage?.reduce((total, amount) => total + Number(amount), 0),
        action: LookUpActionPointsName(ability?.actionPoints) || null
    };
}

function getDragonSkillCatalogData(skill, englishSkills, local) {
    if (!getDragonSignatureSlot(skill)) return null;
    const baseId = englishSkills.get(skill.required_skills?.[0]?.resid)?.id;
    const base = baseId?.match(/^base_dragon_(\w+)$/)?.[1];
    return {
        family: skill.name, base,
        baseName: Object.hasOwn(skillDragonAffinities, base) ? local(skillDragonAffinities[base]) : "",
        affinity: skill.hero_property?.replace(/ Property$/, "").toLowerCase()
    };
}

function groupDragonSkillCatalogRecords(records) {
    const families = new Map();
    for (const record of records) {
        if (!record.dragon?.baseName || record.grantedBy || record.abilities.length || record.spell) continue;
        if (record.skill.id.startsWith("primal_transformation_")) continue;
        const key = record.dragon.family;
        const variants = families.get(key) ?? [];
        variants.push(record);
        families.set(key, variants);
    }
    const grouped = new Set();
    return records.flatMap((record) => {
        const variants = record.dragon?.baseName && families.get(record.dragon.family);
        if (!variants || variants.length < 2 || !variants.includes(record)) return [record];
        if (grouped.has(variants)) return [];
        grouped.add(variants);

        const dragonTypes = Object.keys(skillDragonAffinities);
        const ordered = variants.toSorted((a, b) => dragonTypes.indexOf(a.dragon.base) - dragonTypes.indexOf(b.dragon.base));
        const main = ordered.find(({ dragon }) => dragon.base === dragon.affinity) ?? ordered[0];
        return [{ ...main, dragonVariants: ordered, search: ordered.map(({ search }) => search).join(" ") }];
    });
}

function makeSkillCatalogRecords(local, label) {
    const translations = new Map(jsonHeroSkillsLocalized.map((skill) => [skill.resid, skill]));
    const englishSkills = new Map(jsonHeroSkills.map((skill) => [skill.resid, skill]));
    const classTrees = new Map();
    for (const skill of jsonHeroSkills) {
        if (!skill.tree_name?.startsWith("<class")) continue;
        const translatedTree = translations.get(skill.resid)?.tree_name;
        if (!translatedTree) continue;
        classTrees.set(skill.group_name, {
            group: "class",
            sourceKey: skillListPlainText(skill.tree_name),
            sourceName: skillListPlainText(translatedTree)
        });
    }
    const englishAbilities = new Map(jsonUnitAbilities.map((ability) => [ability.slug, ability]));
    const localizedAbilities = new Map(jsonUnitAbilitiesLocalized.map((ability) => [ability.slug, ability]));
    const active = (ability) => Boolean(ability?.actionPoints);
    const dependentSkills = new Map();
    for (const skill of jsonHeroSkills) {
        if (skill.group_name !== "Affinity Hero Skill Group") continue;
        for (const { resid } of skill.required_skills ?? []) {
            const dependents = dependentSkills.get(resid) ?? [];
            dependents.push(skill.resid);
            dependentSkills.set(resid, dependents);
        }
    }
    const results = [];
    function fields(entry) {
        return [entry.name, entry.description, entry.damage, entry.range, entry.accuracy,
            ...(entry.notes ?? []).map(({ note }) => note),
            ...(entry.modifiers ?? []).flatMap(({ name, description }) => [name, description]),
            ...(entry.requisites ?? []).map(({ requisite }) => requisite)];
    }
    for (const english of jsonHeroSkills) {
        const skill = translations.get(english.resid);
        if (!skill) continue;
        const abilities = (english.abilities ?? []).map(({ slug }) => localizedAbilities.get(slug)).filter(Boolean);
        const name = skillListPlainText(skill.name || abilities[0]?.name);
        if (!name) continue;

        const source = getSkillCatalogSource(english, classTrees, local, label);
        const { group, sourceKey, sourceName } = source;
        const sources = new Set([sourceKey, group]);
        const outsideTree = english.group_name === "Invalid Hero Skills";
        const isAffinity = english.type === "signature" || sourceKey === "affinity";
        if (isAffinity) sources.add("affinity");
        const rulers = isAffinity ? getSkillAffinityRulers(english, englishSkills) : [];
        if (rulers.length) {
            sources.add("ruler");
            for (const ruler of rulers) sources.add(ruler);
        }
        const spell = getSkillCatalogSpell(english);
        const types = new Set(isAffinity ? ["affinity"] : spell ? ["spell"] : abilities.map((ability) => active(ability) ? "active" : "passive"));
        if (!isAffinity && !spell && (!types.size || skill.description)) types.add("passive");
        const primary = isAffinity ? undefined : abilities.find(active);
        const prerequisites = [...new Set((english.required_skills ?? []).map(({ resid }) => resid))].flatMap((resid) => {
            const requirement = translations.get(resid);
            if (!requirement) return [];
            const base = requirement.id.match(/^base_dragon_(\w+)$/)?.[1];
            const name = base && Object.hasOwn(skillDragonAffinities, base)
                ? local(skillDragonAffinities[base]) : skillListPlainText(requirement.name);
            return name ? [{ resid, name }] : [];
        });

        const search = [english.id, ...fields(skill), ...fields(english), sourceName, sourceKey, source.variant,
            ...prerequisites.map(({ name }) => name), spell?.name, spell?.englishName, spell?.type,
            ...rulers.flatMap((ruler) => skillRulerLabels[ruler]),
            ...[...types].map((type) => label(type === "affinity" ? "affinitySkill" : type)),
            ...abilities.flatMap((ability) => [...fields(ability), ...fields(englishAbilities.get(ability.slug) ?? {})])]
            .map(skillListSearchText).filter(Boolean).join(" ");
        const record = {
            skill, name, ...source, variant: source.variant ?? "", outsideTree, sources, types, search, abilities, spell, prerequisites,
            rulers: rulers.map((ruler) => ({ name: local(skillRulerLabels[ruler]), icon: skillSourceIcons[ruler], concept: skillSourceConcepts[ruler] })),
            unlockedSkills: dependentSkills.get(skill.resid) ?? [],
            dragon: getDragonSkillCatalogData(english, englishSkills, local),
            signatureLevel: getFirstSignatureLevel(english),
            affinityRequirement: isAffinity ? getSkillAffinityRequirement(english, local) : null,
            sort: { name, source: sourceName, depth: english.tree_pos_y, ...getSkillCombatSort(primary) }
        };
        results.push(record);
        if (!isAffinity) continue;

        for (const ability of abilities) {
            const abilityName = skillListPlainText(ability.name);
            if (!abilityName) continue;
            const type = active(ability) ? "active" : "passive";
            results.push({
                ...record,
                name: abilityName,
                grantedBy: record,
                abilities: [ability],
                types: new Set([type]),
                search: [ability.slug, english.id, skill.name, english.name, sourceName, sourceKey, source.variant,
                    label(type), ...fields(ability), ...fields(englishAbilities.get(ability.slug) ?? {})]
                    .map(skillListSearchText).filter(Boolean).join(" "),
                dragon: null,
                signatureLevel: null,
                sort: { name: abilityName, source: sourceName, ...getSkillCombatSort(ability) }
            });
        }
    }
    const recordsByResid = new Map(results.filter((record) => !record.grantedBy).map((record) => [record.skill.resid, record]));
    for (const record of recordsByResid.values()) {
        record.unlockedSkills = record.unlockedSkills.map((resid) => recordsByResid.get(resid)).filter(Boolean);
        for (const prerequisite of record.prerequisites) prerequisite.record = recordsByResid.get(prerequisite.resid);
    }
    return groupDragonSkillCatalogRecords(results);
}

function renderSkillCatalogRow(record, label) {
    const { skill, name, sourceKey, sourceName, variant, types, abilities, prerequisites, rulers, grantedBy } = record;
    const isAffinity = types.has("affinity");
    const row = document.getElementById("hero-skill-row").content.firstElementChild.cloneNode(true);
    row.dataset.resid = skill.resid;
    if (grantedBy) row.dataset.grantedAbility = abilities[0].slug;
    const imageHolder = row.querySelector(".hero-skill-icon");
    const icon = document.createElement("img");
    icon.alt = "";
    icon.width = icon.height = 42;
    icon.loading = "lazy";
    icon.decoding = "async";
    icon.addEventListener("error", () => {
        icon.src = "/rbbp/Icons/Interface/skill_unassigned.png";
    }, { once: true });
    const iconName = grantedBy ? abilities[0].icon : skill.icon || abilities[0]?.icon;
    icon.src = iconName ? "/rbbp/Icons/UnitIcons/" + iconName + ".png" : "/rbbp/Icons/Interface/skill_unassigned.png";
    imageHolder.append(icon);
    if (isAffinity) imageHolder.classList.add("hero-skill-icon-affinity");
    if (types.has("active")) imageHolder.classList.add("hero-skill-icon-active");

    const heading = row.querySelector("h2");
    heading.textContent = name;
    const buildPreview = () => buildSkillCatalogPreview(record, label);
    addTooltipListeners(heading, buildPreview, "skill", false, true);
    addTooltipListeners(imageHolder, buildPreview, "skill");
    const meta = row.querySelector(".hero-skill-meta");
    const source = row.querySelector(".hero-skill-source");
    const sourceLabel = makeSkillReference(makeSkillSourceLabel(variant || sourceName,
        record.sourceIcon || skillSourceIcons[sourceKey]), skillSourceConcepts[sourceKey]);
    sourceLabel.dataset.tooltipTitle = sourceLabel.textContent;
    source.append(sourceLabel);
    if (!isAffinity || sourceKey !== "affinity") {
        const compactSource = document.createElement("span");
        compactSource.className = "hero-skill-compact hero-skill-source";
        compactSource.append(sourceLabel.cloneNode(true));
        meta.append(compactSource);
    }
    const typeCell = row.querySelector(".hero-skill-type");
    for (const type of types) {
        const kind = document.createElement("span");
        kind.textContent = label(type === "affinity" ? "affinitySkill" : type);
        typeCell.append(kind);
    }
    if (record.outsideTree && sourceKey !== "culture") {
        const status = document.createElement("span");
        status.textContent = label(record.outsideTreeStatus ?? "outsideTree");
        meta.append(status);
    }

    if (isAffinity) {
        const availability = row.querySelector(".hero-skill-ruler-list");
        if (rulers.length) {
            for (const ruler of rulers) {
                const rulerLabel = makeSkillReference(makeSkillSourceLabel(ruler.name, ruler.icon), ruler.concept);
                rulerLabel.dataset.tooltipTitle = ruler.name;
                availability.append(rulerLabel);
            }
        } else {
            availability.textContent = label("noRulers");
        }
    }

    const content = row.querySelector(".hero-skill-content");
    appendSkillCatalogDescription(content, record, label, row);
    if (grantedBy) {
        const unlock = document.createElement("p");
        unlock.className = "hero-skill-notes";
        unlock.append(label("grantedBy") + " · ", makeSkillRecordTrigger(grantedBy, grantedBy.name, label));
        content.prepend(unlock);
    } else {
        appendSkillCatalogUnlocks(content, record, label);
    }
    if (!grantedBy && !isAffinity && prerequisites.length) {
        const requires = document.createElement("p");
        requires.className = "hero-skill-notes hero-skill-unlocks";
        requires.append(label(prerequisites.length > 1 ? "requiresAny" : "requires") + " · ");
        for (const { name, record: prerequisite } of prerequisites) {
            if (prerequisite) requires.append(makeSkillRecordTrigger(prerequisite, name, label));
            else requires.append(name);
        }
        content.append(requires);
    }
    return row;
}

function appendSkillCatalogDescription(content, record, label, row) {
    const { skill, name, sourceKey, types, abilities, spell, grantedBy, affinityRequirement } = record;
    const isAffinity = types.has("affinity");
    if (!grantedBy && skill.description) {
        const description = document.createElement("div");
        description.innerHTML = AddTagIconsForStatusEffects(skill.description);
        content.append(description);
    }
    // The corresponding Primal ability repeats the skill but omits the hero target restriction.
    const displayedAbilities = sourceKey === "culture" && skill.description ? [] : abilities;
    for (const ability of displayedAbilities) {
        const showTitle = !grantedBy && (skillListSearchText(name) !== skillListSearchText(ability.name)
            || abilities.length > 1 || (row && (isAffinity || Boolean(skill.description))));
        content.append(renderSkillCatalogAbility(ability, isAffinity ? null : row, label, showTitle, isAffinity && Boolean(row)));
    }
    if (skill.type === "signature") LinkHeroSignatureAbilities(content, skill);
    if (spell?.name) content.append(row ? renderSkillSpellUnlock(spell, label) : buildSkillSpellPreview(spell, label));
    if (!content.childElementCount) {
        const missing = document.createElement("p");
        missing.textContent = label("missing");
        content.append(missing);
    }
    if (record.dragon) appendDragonSkillDetails(content, record, label);
    if (affinityRequirement && isAffinity) {
        const { affinity, name, points } = affinityRequirement;
        const requirement = document.createElement("p");
        requirement.className = "hero-skill-notes hero-skill-affinity-requirement";
        const text = points == null ? name : name + " " + points;
        requirement.append(label("minimumAffinity") + " · ",
            makeSkillReference(makeSkillSourceLabel(text, "Text/" + affinity + ".png"), "AffinityConcept"));
        content.prepend(requirement);
    }
    if (record.signatureLevel != null) {
        const level = document.createElement("p");
        level.className = "hero-skill-notes hero-skill-signature-level";
        level.textContent = label("heroLevel") + " · " + record.signatureLevel;
        content.prepend(level);
    }
    prepareSkillCatalogReferences(content);
}

function dragonSkillDetails(summaryText) {
    const details = document.createElement("details");
    details.className = "hero-skill-dragon-details";
    const summary = document.createElement("summary");
    summary.textContent = summaryText;
    details.append(summary);
    return details;
}

function showChangedDragonEffect(effect, commonEffect) {
    const leafSelector = "bullet:not(:has(bullet))";
    const getBullets = (element) => [...element.querySelectorAll(leafSelector)];
    const common = getBullets(commonEffect).map((bullet) => bullet.outerHTML);
    const changed = getBullets(effect);
    const current = changed.map((bullet) => bullet.outerHTML);
    const first = common.findIndex((bullet, index) => bullet !== current[index]);
    const index = first < 0 ? common.length : first;
    if (!changed[index]) return;
    let commonEnd = common.length - 1;
    let changedEnd = current.length - 1;
    while (commonEnd >= index && changedEnd >= index && common[commonEnd] === current[changedEnd]) {
        commonEnd--;
        changedEnd--;
    }
    if (changedEnd < index || commonEnd > changedEnd) return;

    const withoutBullets = (element) => {
        const clone = element.cloneNode(true);
        for (const bullet of getBullets(clone)) bullet.remove();
        return clone.innerHTML;
    };
    if (withoutBullets(effect) !== withoutBullets(commonEffect)) return;
    const difference = document.createElement("bulletlist");
    difference.append(...changed.slice(index, changedEnd + 1));
    effect.replaceChildren(difference);
}

function appendDragonSkillDetails(content, record, label) {
    const variants = record.dragonVariants ?? [record];
    const requirements = document.createElement("div");
    requirements.className = "hero-skill-notes hero-skill-dragon-requirements";
    const baseTypes = [...new Set(variants.map(({ dragon }) => dragon.baseName).filter(Boolean))];
    if (baseTypes.length) {
        const base = document.createElement("p");
        base.textContent = label("dragonBaseType") + " · " + (baseTypes.length === Object.keys(skillDragonAffinities).length
            ? label("anyDragonType") : baseTypes.join(", "));
        requirements.append(base);
    }
    if (requirements.childElementCount) content.prepend(requirements);

    const alternatives = new Map();
    for (const variant of variants) {
        const description = variant.skill.description;
        if (description === record.skill.description) continue;
        const sameEffect = alternatives.get(description) ?? [];
        sameEffect.push(variant);
        alternatives.set(description, sameEffect);
    }
    if (!alternatives.size) return;
    const mainEffect = document.createElement("p");
    mainEffect.className = "hero-skill-notes";
    mainEffect.textContent = label("commonDragonEffect");
    requirements.after(mainEffect);
    const commonEffect = document.createElement("div");
    commonEffect.innerHTML = AddTagIconsForStatusEffects(record.skill.description);
    for (const [description, sameEffect] of alternatives) {
        const details = dragonSkillDetails(label("dragonVariant") + " · " + sameEffect.map(({ dragon }) => dragon.baseName).join(", "));
        const effect = document.createElement("div");
        effect.innerHTML = AddTagIconsForStatusEffects(description);
        showChangedDragonEffect(effect, commonEffect);
        LinkHeroSignatureAbilities(effect, sameEffect[0].skill);
        details.append(effect);
        content.append(details);
    }
}

function appendSkillCatalogUnlocks(content, record, label) {
    function unlockRow(title, skills) {
        const row = document.createElement("div");
        row.className = "hero-skill-notes hero-skill-unlocks";
        row.append(title, " · ");
        for (const skill of skills) row.append(makeSkillRecordTrigger(skill, skill.name, label));
        return row;
    }

    const { unlockedSkills, dragonVariants } = record;
    const ids = (skills) => skills.map(({ skill }) => skill.resid).sort((a, b) => a - b).join(" ");
    if (dragonVariants?.some((variant) => ids(variant.unlockedSkills) !== ids(unlockedSkills))) {
        const details = dragonSkillDetails(label("dragonUnlocks"));
        for (const variant of dragonVariants) {
            if (variant.unlockedSkills.length) {
                const title = makeSkillSourceLabel(variant.dragon.baseName, "UnitIcons/" + variant.skill.icon + ".png");
                details.append(unlockRow(title, variant.unlockedSkills));
            }
        }
        content.append(details);
    } else if (unlockedSkills.length) {
        content.append(unlockRow(label("unlocksSkills"), unlockedSkills));
    }
}

function buildSkillPreviewHeading(name, icon) {
    const heading = document.createElement("strong");
    heading.append(makeSkillSourceLabel(skillListPlainText(name), icon));
    return heading;
}

function wrapSkillPreview(preview) {
    const template = document.createElement("template");
    template.content.append(preview);
    return template;
}

function buildSkillCatalogPreview(record, label) {
    const preview = document.createElement("div");
    preview.className = "hero-skill-content";
    appendSkillCatalogDescription(preview, record, label);
    const icon = record.grantedBy ? record.abilities[0].icon : record.skill.icon || record.abilities[0]?.icon;
    preview.prepend(buildSkillPreviewHeading(record.name, icon ? "UnitIcons/" + icon + ".png" : "Interface/skill_unassigned.png"));
    return wrapSkillPreview(preview);
}

function makeSkillRecordTrigger(record, name, label) {
    return makeSkillPreviewTrigger(name, record.skill.icon || record.abilities[0]?.icon, () => buildSkillCatalogPreview(record, label));
}

function makeSkillPreviewTrigger(name, icon, buildPreview) {
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "hero-skill-linked-name";
    if (icon) trigger.append(makeSkillIcon("UnitIcons/" + icon + ".png", 22));
    trigger.append(skillListPlainText(name));
    addTooltipListeners(trigger, buildPreview, "skill", false, true);
    trigger.dataset.tooltipBound = "true";
    return trigger;
}

function renderSkillSpellUnlock(spell, label) {
    const unlock = document.createElement("p");
    unlock.className = "hero-skill-spell-unlock";
    const name = skillListPlainText(spell.name);
    const icon = makeSkillIcon(spell.icon, 28);
    const preview = document.createElement("button");
    preview.type = "button";
    preview.setAttribute("aria-label", label("spellPreview") + " · " + name);
    preview.append(icon);

    const link = document.createElement("a");
    link.href = "Spells.html?spell=" + encodeURIComponent(spell.id);
    link.textContent = name;
    const buildPreview = () => wrapSkillPreview(buildSkillSpellPreview(spell, label));
    addTooltipListeners(link, buildPreview, "spell", true, true);
    addTooltipListeners(preview, buildPreview, "spell", false, true);
    unlock.append(label("spell"), preview, link);
    const block = document.createElement("div");
    block.className = "hero-skill-spell-block";
    block.append(unlock, renderSkillSpellMetadata(spell, label));
    return block;
}

function renderSkillSpellMetadata(spell, label) {
    const metadata = document.createElement("div");
    metadata.className = "hero-skill-spell-meta";
    const type = document.createElement("div");
    type.className = "hero-skill-spell-type";
    type.innerHTML = AddTagIconsForStatusEffects(spell.type);
    const cost = document.createElement("div");
    cost.className = "hero-skill-spell-cost";
    cost.append(label("spellCost") + " · ");
    if (spell.mana) {
        const mana = document.createElement("span");
        mana.innerHTML = AddTagIconsForStatusEffects(spell.mana);
        cost.append(makeSkillReference(mana, "ManaConcept"));
    }
    if (spell.castingPoints != null) {
        const points = document.createElement("span");
        const icon = document.createElement(spell.tactical ? "casttactical" : "caststrategic");
        const name = label(spell.tactical ? "spellTacticalPoints" : "spellStrategicPoints");
        points.setAttribute("role", "img");
        points.setAttribute("aria-label", spell.castingPoints + " · " + name);
        icon.title = name;
        points.append(spell.castingPoints + " ", icon);
        cost.append(points);
    }
    if (spell.type) metadata.append(type);
    if (spell.mana || spell.castingPoints != null) metadata.append(cost);
    return metadata;
}

function buildSkillSpellPreview(spell, label) {
    const preview = document.createElement("div");
    preview.className = "hero-skill-content";
    const description = document.createElement("div");
    description.innerHTML = AddTagIconsForStatusEffects(spell.description);
    preview.append(buildSkillPreviewHeading(spell.name, spell.icon), renderSkillSpellMetadata(spell, label), description);
    prepareSkillCatalogReferences(preview);
    return preview;
}

function renderSkillStat(key, value, action) {
    const content = document.createElement("span");
    if (key === "action") {
        content.className = "hero-skill-action-value";
        const symbol = document.createElement("span");
        symbol.className = "hero-skill-action-symbol";
        symbol.setAttribute("aria-hidden", "true");
        symbol.innerHTML = value;
        content.append(symbol, action || "");
    } else if (key === "range" || key === "accuracy") {
        content.className = "hero-skill-stat-value";
        const text = document.createElement("span");
        text.textContent = value;
        content.append(makeSkillIcon("Text/" + key + ".png", 16), " ", text);
    } else {
        content.innerHTML = AddTagIconsForStatusEffects(value);
    }
    return makeSkillReference(content, { range: "RangeConcept", accuracy: "AccuracyConcept", action: "ActionPointConcept" }[key]);
}

function renderSkillCatalogAbility(ability, row, label, showTitle, linkTitle) {
    const block = document.createElement("div");
    block.className = "hero-skill-ability";
    if (showTitle) {
        const title = document.createElement("h3");
        if (linkTitle) {
            title.append(makeSkillPreviewTrigger(ability.name, ability.icon, () => {
                const preview = renderSkillCatalogAbility(ability, null, label, false);
                preview.prepend(buildSkillPreviewHeading(ability.name, ability.icon ? "UnitIcons/" + ability.icon + ".png" : "Interface/skill_unassigned.png"));
                prepareSkillCatalogReferences(preview);
                return wrapSkillPreview(preview);
            }));
        } else title.textContent = skillListPlainText(ability.name);
        block.append(title);
        if (!row) {
            const kind = document.createElement("span");
            kind.className = "hero-skill-notes";
            kind.textContent = label(ability.actionPoints ? "activeAbility" : "passiveAbility");
            block.append(kind);
        }
    }

    const stats = document.createElement("dl");
    stats.className = row ? "hero-skill-stats" : "hero-skill-stats hero-skill-stats-inline";
    const action = LookUpActionPointsName(ability.actionPoints);
    for (const [key, value] of Object.entries({
        range: ability.range, accuracy: ability.accuracy, damage: ability.damage,
        action: ability.actionPoints
    })) {
        if (value == null || value === "") continue;
        const stat = document.createElement("div");
        const name = document.createElement("dt");
        const detail = document.createElement("dd");
        name.textContent = label(key);
        const valueElement = renderSkillStat(key, value, action);
        detail.append(valueElement);
        row?.querySelector('[data-skill-stat="' + key + '"]').replaceChildren(valueElement.cloneNode(true));
        stat.append(name, detail);
        stats.append(stat);
    }
    const description = document.createElement("div");
    description.innerHTML = AddTagIconsForStatusEffects(ability.description);
    block.append(description);
    if (stats.childElementCount) block.append(stats);
    for (const modifier of ability.modifiers ?? []) {
        const element = document.createElement("div");
        element.className = "hero-skill-modifier";
        const title = document.createElement("strong");
        title.innerHTML = AddTagIconsForStatusEffects(modifier.name);
        const detail = document.createElement("div");
        detail.innerHTML = AddTagIconsForStatusEffects(modifier.description);
        element.append(title, detail);
        block.append(element);
    }
    if (ability.notes?.length) {
        const notes = document.createElement("div");
        notes.className = "hero-skill-notes";
        for (const { note } of ability.notes) {
            if (!note) continue;
            const paragraph = document.createElement("p");
            paragraph.innerHTML = AddTagIconsForStatusEffects(note);
            notes.append(paragraph);
        }
        block.append(notes);
    }
    if (ability.requisites?.length) {
        const tags = document.createElement("div");
        tags.className = "hero-skill-tags";
        for (const { requisite } of ability.requisites) {
            const tag = document.createElement("span");
            tag.textContent = skillListPlainText(requisite);
            tags.append(tag);
        }
        block.append(tags);
    }
    return block;
}
