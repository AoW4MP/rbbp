function MoveRbbpTitleIconsToFront(article) {
    MoveRbbpWorldIconsToFront(article);
    article.querySelectorAll("h2, h3, h4").forEach((title) => {
        const icon = title.querySelector("img.rbbp-entity-icon");
        if (!icon) return;
        if (title.querySelector("img.rbbp-inline-icon")) icon.remove();
        else if (title.firstChild !== icon) title.prepend(icon);
    });
}


const RBBP_RESOURCE_TAGS = [
    [/(\d+)(\s+)(золот[а-яё]*)/gi, "gold"],
    [/(\d+)(\s+)(маны|мана\b)/gi, "mana"],
    [/(\d+)(\s+)(знани[а-яё]*)/gi, "knowledge"],
    [/(\d+)(\s+)(пищ[а-яё]*)/gi, "food"],
    [/(\d+)(\s+)(производств[а-яё]*)/gi, "production"],
    [/(\d+)(\s+)(найм[а-яё]*)/gi, "draft"],
    [/(\d+)(\s+)(влияни[а-яё]*)/gi, "influence"],
    [/(\d+)(\s+)(стабильност[а-яё]*)/gi, "happiness"]
];

function RbbpTagResourceIcons(html) {
    for (const [regex, tag] of RBBP_RESOURCE_TAGS) {
        html = html.replace(regex, (m, num, space, word) => `${num}${space}<${tag}></${tag}>${word}`);
    }
    return html;
}

// ---------- ссылки на объекты вики: тома/постройки/юниты/заклинания/способности ----------
// Триггер - ТОЛЬКО точное совпадение английского названия в скобках, которое
// автор текста сам расставляет рядом с русским (напр. "Покров мрака (Pall of
// Gloom)"). Раньше матчинг шёл по голым RU-подстрокам - это ловило случайные
// совпадения обычных русских слов с названиями сущностей без учёта контекста
// предложения (напр. "Призыв" как обычное слово vs субкультура "Призыв", или
// "Покров мрака"/"Ритуал ускорения" как части описания vs совпадающее название
// способности/заклинания в данных игры). Английские игровые названия гораздо
// менее склонны к таким случайным коллизиям с обычной речью.
//
// Культуры/происхождения/классы/стремления героев сюда сознательно НЕ включены:
// в этом документе они и так явно помечены кодами вида [hero]/[warhero] прямо в
// заголовках - добавление их же в автопоиск давало задвоенные иконки на той же
// строке (код уже вставил иконку, а автопоиск находил то же имя ещё раз).
async function BuildRbbpEntityIndexByEnglishName(contentLang) {
    const index = new Map();

    function add(enName, entry) {
        if (!enName) return;
        // некоторые постройки (StructureUpgrades.json) хранят готовый инлайн-тег
        // прямо в поле name ("<conduit></conduit> Glacial Megalith") - без этой
        // очистки такие постройки никогда не совпадут с текстом статьи, где
        // просто "Glacial Megalith" без тега (see CLAUDE.md, раздел 8.2 - это
        // касается ~100 из 349 построек, не только этой одной)
        enName = enName.replace(/^<[a-zA-Z]+><\/[a-zA-Z]+>\s*/, "").trim();
        // 11 из 53 social-трейтов (Traits.json) хранят тег С ДРУГОЙ стороны имени
        // ("Apex Predators <evilact></evilact>") - тот же паттерн, что и выше у
        // построек, но суффиксом, а не префиксом (см. CLAUDE.md, раздел 8.3)
        enName = enName.replace(/\s*<[a-zA-Z]+><\/[a-zA-Z]+>\s*$/, "").trim();
        if (enName.length < 3) return;
        if (RBBP_EXCLUDED_EN_NAMES.has(enName)) return;
        if (!index.has(enName)) index.set(enName, entry);
    }

    function byKey(arr, key) {
        const m = new Map();
        for (const e of arr) {
            if (e && e[key] !== undefined && e[key] !== null && !m.has(e[key])) m.set(e[key], e);
        }
        return m;
    }

    // Названия типов оружия из таблицы множителей урона Рейнджера (Sniper
    // Shot/Scatter Shot) случайно совпадают с реальными именами юнитов/способностей
    // в данных игры (Magelock - юнит, Javelin - способность броска копья и т.д.) -
    // в контексте этой таблицы это категория предмета, а не конкретная карточка,
    // поэтому для них ссылка сознательно не строится вообще.
    const RBBP_EXCLUDED_EN_NAMES = new Set([
        "Crossbow",
        "Floating Daggers",
        "Floating",
        "Magelock",
        "Greatbow",
        "Bow",
        "Blowgun",
        "Sword and Crossbow",
        "Pistol and Sword",
        "Javelin",
        "Sword and Daggers",
        "Sword and Net",
        "Sword and Whip",
        // ниже - общеупотребимые английские слова/фразы, которые СЛУЧАЙНО
        // совпадают с реальным юнитом/способностью/тегом в данных игры, но в
        // контексте документа означают что-то другое (см. фидбек по 1.7.6):
        // "Champion"/"Observer" - в игре это ещё и юнит/правитель по имени, но в
        // тексте почти всегда просто ранг ("на ранге чемпион...") или заголовок
        // раздела ("Observer:" - тип лидера, не юнит Reaver); "Tower"/"Frozen"/
        // "Haunted"/"Dragon"/"Construct"/"Animal"/"Fury" - обычные слова описания
        // (название события/ландшафта/сущ.), которые ещё и совпадают с именем
        // способности или юнита где-то в другом контексте игры; "Frost Giant"/
        // "Rock Giant" - юниты-гиганты, но в тексте это часть заголовка вида
        // "Frost Giant King" (правитель, не юнит)
        "Champion",
        "Observer",
        "Tower",
        "Frozen",
        "Haunted",
        "Dragon",
        "Construct",
        "Animal",
        "Fury",
        "Frost Giant",
        "Rock Giant",
        // "Vigor" (HeroSkills.json) встречается 9 раз в 5 разных классах героев,
        // и у части классов РАЗНЫЕ иконки для одного и того же имени (Defender
        // отличается от Warrior/Death Knight/Spellblade) - линковка по голому
        // имени показала бы неверную иконку для части классов, см. комментарий
        // у индексации HeroSkills.json ниже.
        "Vigor",
        // "Defense" - та же ловушка, что и "Vigor": имя навыка HeroSkills.json
        // повторяется в 5+ классах (Warrior/Defender/Mage/Ranger/Battlesaint) с
        // РАЗНЫМИ иконками у каждого. Плюс это ещё и заголовок группы Form Traits
        // "## Защита (Defense)" - без исключения RU-скобки "(Defense)" в этом
        // групповом заголовке (не про конкретный трейт) ложно линковались на
        // случайный навык не того класса.
        "Defense"
    ]);

    const [
        tomesEN,
        tomesLoc,
        strucEN,
        strucLoc,
        unitsEN,
        unitsLoc,
        spellsEN,
        spellsLoc,
        abilitiesEN,
        abilitiesLoc,
        empireEN,
        empireLoc,
        heroSkillsEN,
        heroSkillsLoc,
        traitsEN,
        traitsLoc,
        siegeEN,
        siegeLoc,
        itemsEN,
        itemsLoc
    ] = await Promise.all([
            fetchJsonShared(`/rbbp/Data/EN/Tomes.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/Tomes.json`),
            fetchJsonShared(`/rbbp/Data/EN/StructureUpgrades.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/StructureUpgrades.json`),
            fetchJsonShared(`/rbbp/Data/EN/Units.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/Units.json`),
            fetchJsonShared(`/rbbp/Data/EN/Spells.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/Spells.json`),
            fetchJsonShared(`/rbbp/Data/EN/Abilities.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/Abilities.json`),
            fetchJsonShared(`/rbbp/Data/EN/EmpireProgression.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/EmpireProgression.json`),
            fetchJsonShared(`/rbbp/Data/EN/HeroSkills.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/HeroSkills.json`),
            fetchJsonShared(`/rbbp/Data/EN/Traits.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/Traits.json`),
            fetchJsonShared(`/rbbp/Data/EN/SiegeProjects.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/SiegeProjects.json`),
            fetchJsonShared(`/rbbp/Data/EN/HeroItems.json`),
            fetchJsonShared(`/rbbp/Data/${contentLang}/HeroItems.json`)
        ]);

    // та же дедупликация имён, что и в общем пайплайне SanitizeLocalizedNames()
    if (typeof splitDuplicatedLocalizedText === "function") {
        for (const tome of tomesLoc) {
            if ("name" in tome) tome.name = splitDuplicatedLocalizedText(tome.name);
        }
    }

    const tomesLocByResid = byKey(tomesLoc, "resid");
    for (const tome of tomesEN) {
        if (!tome.icon) continue;
        add(tome.name, {
            type: "tome",
            icon: `/rbbp/Icons/TomeIcons/${tome.icon}.png`,
            obj: tome,
            loc: tomesLocByResid.get(tome.resid)
        });
    }

    // Бонусы империи из навыков книг (type "Empire Bonus" в Tomes.json: Skeleton
    // Reanimation, Mentorship, Bone Dragon Reanimation и т.д., всего 6) - это не
    // заклинания и не способности, отдельных записей в других файлах у них нет.
    // Иконка - Icons/ExtraIcons/{имя_в_snake_case}.png (см. showEmpireUpgrade() в
    // Data/Builder.js), RU-текст - навык с тем же индексом в RU-версии книги
    // (массивы skills EN/RU совпадают по порядку, проверено 551/551).
    for (const tome of tomesEN) {
        const tomeLocEntry = tomesLocByResid.get(tome.resid);
        (tome.skills || []).forEach((skill, i) => {
            if (skill.type !== "<hyperlink>Empire Bonus</hyperlink>") return;
            add(skill.name, {
                type: "tomeskill",
                icon: `/rbbp/Icons/ExtraIcons/${skill.name.replaceAll(" ", "_").toLowerCase()}.png`,
                obj: skill,
                loc: tomeLocEntry && tomeLocEntry.skills ? tomeLocEntry.skills[i] : undefined
            });
        });
    }

    const strucLocByResid = byKey(strucLoc, "resid");
    for (const struc of strucEN) {
        if (!struc.icon) continue;
        add(struc.name, {
            type: "structure",
            icon: `/rbbp/Icons/UpgradeIcons/${struc.icon}.png`,
            obj: struc,
            loc: strucLocByResid.get(struc.resid)
        });
    }

    const unitsLocByResid = byKey(unitsLoc, "resid");
    for (const unit of unitsEN) {
        if (!unit.id) continue;
        add(unit.name, {
            type: "unit",
            icon: `/rbbp/PreviewsAvif/${unit.id}.avif`,
            obj: unit,
            loc: unitsLocByResid.get(unit.resid)
        });
    }

    // "Gesture of Goodwill" (icon-код CBE7688B0000080C) - файла в Icons/SpellIcons/
    // нет вообще (не заглушка - проверено `find` по всей папке Icons), но тот же
    // код иконки реально экспортирован в Icons/EmpireProgressionIcons/ (то же
    // заклинание ещё и перк Дерева империи с тем же именем и тем же icon-кодом).
    // Не входит в incorrectIconOverrideList (Data/src/dataloader.js) - тот список
    // редиректит на SummonIcons, а там этого файла тоже нет; похоже, это отдельный,
    // ранее не замеченный баг данных, который затрагивает и настоящую карточку
    // заклинания на Spells.html, не только эту страницу.
    const RBBP_SPELL_ICON_FOLDER_OVERRIDE = { gesture_of_goodwill: "EmpireProgressionIcons" };

    const spellsLocByResid = byKey(spellsLoc, "resid");
    for (const spell of spellsEN) {
        // у заклинаний призыва (Summon Spell) поле icon часто пустое в данных
        // игры - для них картинка называется по EN id и лежит в SummonIcons
        // (та же особенность, что и incorrectIconOverrideList в Builder.js)
        const iconFolder = RBBP_SPELL_ICON_FOLDER_OVERRIDE[spell.id] || "SpellIcons";
        // заклинания из incorrectIconOverrideList (Data/src/dataloader.js) имеют в
        // данных заведомо неверный icon-код - как и сам сайт (Builder.js showSpell),
        // берём для них картинку из SummonIcons по EN id
        const iconOverridden =
            typeof incorrectIconOverrideList !== "undefined" &&
            incorrectIconOverrideList.includes(spell.id);
        const iconPath =
            spell.icon && !iconOverridden
                ? `/rbbp/Icons/${iconFolder}/${spell.icon}.png`
                : spell.id
                  ? `/rbbp/Icons/SummonIcons/${spell.id}.png`
                  : null;
        if (!iconPath) continue;
        add(spell.name, {
            type: "spell",
            icon: iconPath,
            obj: spell,
            loc: spellsLocByResid.get(spell.resid)
        });
    }

    // Предметы героев (HeroItems.json) - ТОЛЬКО явный список имён, а не все 688
    // записей: имена предметов массово совпадают с категориями оружия
    // (Staff/Wand/Polearm...) и с одноимёнными способностями/трейтами, которые
    // в тексте означают другое (Barbed Shield, Fractured Eagle Mount - это
    // способность и трейт, не предмет). Добавляются ДО способностей, чтобы
    // предмет "Cryptblade" выиграл у одноимённой способности. Ссылка ведёт на
    // страницу HeroEquipment.html нужного слота (см. RBBP_ITEM_SLOT_LABEL).
    // Чтобы добавить предмет - дописать его EN-имя сюда (имя должно быть
    // уникальным среди HeroItems.json, проверять по данным).
    const RBBP_ITEM_NAMES = new Set(["Cryptblade", "Druid's Staff", "Relic of Mind", "White Wolf Mount", "Murder Ring", "Slayer Sword"]);
    const RBBP_ITEM_SLOT_LABEL = {
        Primary: "Primary Weapon",
        Secondary: "Secondary Weapon",
        Head: "Head",
        Torso: "Torso",
        Legs: "Legs",
        Mount: "Mounts",
        Ring: "Rings",
        Miscellaneous: "Miscellaneous"
    };
    const itemsLocByResid = byKey(itemsLoc, "resid");
    for (const item of itemsEN) {
        const isBreachgunParley = item.id === "pirate_negotiations_non_magic_tier_3";
        if (!item.icon || (!isBreachgunParley && !RBBP_ITEM_NAMES.has(item.name))) continue;
        add(item.name, {
            type: "item",
            icon: `/rbbp/Icons/UnitIcons/${item.icon}.png`,
            obj: item,
            loc: itemsLocByResid.get(item.resid),
            link:
                "/rbbp/HTML/HeroEquipment.html?type=" +
                encodeURIComponent(RBBP_ITEM_SLOT_LABEL[item.slot] || item.slot) +
                "&"
        });
    }

    const abilitiesLocBySlug = byKey(abilitiesLoc, "slug");
    for (const ability of abilitiesEN) {
        if (!ability.icon) continue;
        add(ability.name, {
            type: "ability",
            icon: `/rbbp/Icons/UnitIcons/${ability.icon}.png`,
            obj: ability,
            loc: abilitiesLocBySlug.get(ability.slug)
        });
    }

    // EmpireProgression.json (перки Дерева империи) не имеет поля resid вообще
    // (как и Governance.json, см. CLAUDE.md раздел 2.4), а RU id - локализованная
    // строка, не слаг ("Приверженность_космосу"), так что единственный надёжный
    // способ сопоставить EN-запись с RU-переводом - позиционный индекс массива
    // (проверено: required_level и cost совпадают попарно на всех 143 записях -
    // порядок в обоих языках идентичен).
    for (let i = 0; i < empireEN.length; i++) {
        const emp = empireEN[i];
        if (!emp.icon || !emp.description || !empireLoc[i]?.description) continue;
        add(emp.name, {
            type: "empire",
            icon: `/rbbp/Icons/EmpireProgressionIcons/${emp.icon}.png`,
            obj: emp,
            loc: empireLoc[i]
        });
    }

    // HeroSkills.json (пассивки/навыки в деревьях классов героев, напр.
    // Willbreaker/Vigor/Bladestorm) - EN и RU сопоставляются по resid, как обычно
    // (проверено: 0 из 827 EN-записей без пары в RU по resid). ВАЖНО: некоторые
    // названия повторяются ОДИНАКОВО у нескольких классов с одной и той же иконкой
    // (Willbreaker - Warrior/Death Knight/Warlock, icon один и тот же для всех
    // трёх) - для них линковка по голому имени безопасна. Но "Vigor" - другой
    // случай: это имя встречается 9 раз в 5 разных классах, и у части классов
    // РАЗНЫЕ иконки для одного и того же имени (Defender's Vigor I/II отличается
    // от Warrior/Death Knight/Spellblade) - при линковке по голому имени первое
    // добавленное в индекс совпадение "выиграет" для всех остальных классов, что
    // даст неверную иконку. Раз безопасного способа отличить "чья именно Vigor"
    // по голому имени нет, "Vigor" сознательно в RBBP_EXCLUDED_EN_NAMES.
    const heroSkillsLocByResid = byKey(heroSkillsLoc, "resid");
    for (const skill of heroSkillsEN) {
        if (!skill.icon) continue;
        const rank = { hs_defender_vigor_i: "I", hs_defender_vigor_ii: "II" }[skill.id];
        add(rank ? "Vigor " + rank : skill.name, {
            type: "heroskill",
            icon: `/rbbp/Icons/UnitIcons/${skill.icon}.png`,
            obj: skill,
            loc: heroSkillsLocByResid.get(skill.resid)
        });
    }

    // The localized dump translates trait IDs. Pair the ordered rows within each trait type.
    const linkedTraitTypes = ["form", "society", "destiny"];
    const englishTraits = traitsEN.filter((trait) => linkedTraitTypes.includes(trait.type));
    const localizedTraits = traitsLoc.filter((trait) => linkedTraitTypes.includes(trait.type));
    for (const [i, trait] of englishTraits.entries()) {
        if (!trait.icon) continue;
        add(trait.name, {
            type: "trait",
            icon: `/rbbp/Icons/TraitIcons/${trait.icon}.png`,
            obj: trait,
            loc: localizedTraits[i]
        });
    }

    // SiegeProjects.json (осадные проекты, напр. Construct Onagers) - resid есть,
    // сопоставление EN/RU обычное (проверено: 0 из 31 записей без пары в RU по
    // resid, имена уникальны). Иконка - Icons/SiegeProjectIcons/{icon}.png
    // (см. showSiegeProject() в Data/Builder.js), все 31 файла на месте.
    const siegeLocByResid = byKey(siegeLoc, "resid");
    for (const siege of siegeEN) {
        if (!siege.icon) continue;
        add(siege.name, {
            type: "siege",
            icon: `/rbbp/Icons/SiegeProjectIcons/${siege.icon}.png`,
            obj: siege,
            loc: siegeLocByResid.get(siege.resid)
        });
    }

    const cityTierIds = ["town_hall_i_town_center", "town_hall_ii", "town_hall_iii", "town_hall_iv"];
    const cityTierNames = ["I", "II", "III", "IV"];
    function commonTownHallFields(rows) {
        const shared = {};
        if (!rows.length) return shared;
        for (const field of ["requirement_description", "description", "prediction_description", "cost", "boost_requirements"]) {
            const first = rows[0][field];
            if (!first) continue;
            if (rows.every((row) => row[field] === first)) {
                shared[field] = first;
            } else if (field === "description" || field === "prediction_description") {
                const bullets = [...first.matchAll(/<bullet>([\s\S]*?)<\/bullet>/g)].map((match) => match[0]);
                const common = bullets.filter((bullet) => rows.every((row) => row[field]?.includes(bullet)));
                if (common.length) shared[field] = "<bulletlist>" + common.join("") + "</bulletlist>";
            }
        }
        return shared;
    }

    cityTierNames.forEach((roman, i) => {
        const id = cityTierIds[i];
        const name = "Town Hall " + roman;
        const variants = strucEN.filter((entry) => entry.icon && entry.id.startsWith(id + "_"));
        const localVariants = variants.map((entry) => strucLocByResid.get(entry.resid) || entry);
        const locName = contentLang === "RU" ? "Ратуша " + roman : name;
        const allTiers = variants.map((entry) => entry.name).join("; ");
        const localTiers = localVariants.map((entry) => entry.name).join("; ");
        add(name, {
            type: "structure",
            icon: `/rbbp/Icons/ExtraIcons/${id}.png`,
            obj: { name, ...commonTownHallFields(variants), variants: allTiers },
            loc: { name: locName, ...commonTownHallFields(localVariants), variants: localTiers },
            link: `/rbbp/HTML/CityTrees.html#${id}`
        });
    });

    // Tower/Siegecraft/Construct как ТИП юнита (иконка из шапки меню
    // Icons/Interface/Header/, та же, что у "Towers"/"Siegecraft" в подменю
    // "Other" и у "Construct" в подменю "Types", см. HTML/header.html) -
    // эти три слова сознательно в RBBP_EXCLUDED_EN_NAMES (коллизия с другими
    // сущностями в прошлых раундах - есть, напр., способность Abilities.json
    // по имени ровно "Tower"), но в этом документе они последовательно
    // используются именно как ссылка на категорию типа юнита ("Не применяется
    // к... Осадные орудия (Siegecraft), Башни (Tower) и Конструкции
    // (Construct)") - жёстко переопределяем через index.set() в обход
    // add()/EXCLUDED-проверки и порядка "первый добавленный побеждает",
    // чтобы гарантированно получить иконку типа, а не что-то случайное.
    const RBBP_UNIT_TYPE_ICONS = {
        Tower: { icon: "tower", ru: "Башни" },
        Siegecraft: { icon: "siegecraft", ru: "Осадные орудия" },
        Construct: { icon: "construct", ru: "Конструкции" }
    };
    for (const [name, def] of Object.entries(RBBP_UNIT_TYPE_ICONS)) {
        const locName = contentLang === "RU" ? def.ru : name;
        index.set(name, {
            type: "unittype",
            icon: `/rbbp/Icons/Interface/Header/${def.icon}.png`,
            obj: { name, description: "" },
            loc: { name: locName, description: "" }
        });
    }

    await AddRbbpReleaseEntities(index, contentLang, abilitiesEN, abilitiesLoc,
        heroSkillsEN, heroSkillsLoc, true);
    const [realmEN, realmLoc] = await Promise.all(["EN", contentLang].map((lang) =>
        fetchJsonShared(`/rbbp/Data/${lang}/all.json`)));
    const localizedRealm = byKey(realmLoc, "id");
    for (const entry of realmEN) {
        if (!/@REALM_TRAITS?@/.test(entry.id ?? "") || !entry.description) continue;
        const localized = localizedRealm.get(entry.id);
        if (!localized?.description) continue;
        add(entry.name, {
            type: "realmtrait", obj: entry, loc: localized,
            icon: entry.icon && "/rbbp/Icons/" + entry.icon
        });
    }
    const [conceptEN, conceptLoc] = await Promise.all(["EN", contentLang].map((lang) =>
        fetchJsonShared(`/rbbp/Data/${lang}/concept_tooltips.json`)));
    for (const [key, entry] of Object.entries(conceptEN)) {
        const localized = conceptLoc[key];
        if (!localized?.description) continue;
        add(entry.name, { type: "concept", obj: entry, loc: localized });
        if (["GLOBAL.HandcraftedRegionConcept", "GLOBAL.LandmarkConcept"].includes(key)) {
            const plural = entry.name + "s";
            add(plural, { type: "concept", obj: entry, loc: localized });
            add(plural.toLowerCase(), { type: "concept", obj: entry, loc: localized });
        }
    }

    const englishText = byKey(realmEN, "id");
    const factionOptions = await fetchJsonShared("/rbbp/Data/GEN/FactionCreation.json");
    for (const option of factionOptions) {
        if (option.type === "SubType" && option.requirement === "Giant King") {
            const obj = englishText.get(option.extraLookup);
            const loc = localizedRealm.get(option.extraLookup);
            if (obj?.description && loc?.description) {
                const nameOf = (entry) => (entry.hyperlink || entry.name || option.name).replace(/<[^>]*>/g, "");
                index.set(option.name, {
                    type: "guide",
                    icon: "/rbbp/Icons/FactionCreation/" + option.id + ".png",
                    obj: { ...obj, name: nameOf(obj) },
                    loc: { ...loc, name: nameOf(loc) }
                });
            }
            continue;
        }
        if (!["Culture", "SubCulture"].includes(option.type)) continue;
        const entry = englishText.get(option.extraLookup2 || option.extraLookup);
        const local = localizedRealm.get(option.extraLookup2 || option.extraLookup);
        const names = [option.name, entry?.tome_name];
        if (option.requirement) names.push(option.requirement + " - " + option.name);
        if (option.id === "cult_of_death") names.push("Dark - Cult of Death");
        if (option.id === "cult_of_tyranny") names.push("Dark - Cult of Tyranny");
        const fallback = contentLang === "RU"
            ? "Сведения о культуре в разделе создания фракции."
            : "See the faction creation page for culture details.";
        const link = "/rbbp/HTML/FactionCreation.html";
        for (const name of names.filter(Boolean)) {
            index.set(name, {
                type: "culture",
                icon: option.icon && `/rbbp/Icons/FactionCreation/${option.icon}.png`,
                obj: { name, description: entry?.description || fallback },
                loc: { name: local?.tome_name || local?.name || name, description: local?.description || fallback },
                link
            });
        }
    }

    const [referencesEN, referencesLoc] = await Promise.all(["EN", contentLang].map((lang) =>
        fetchJsonShared(`/rbbp/Data/${lang}/reference_tooltips.json`)));
    for (const [key, names, icon] of [
        ["GLOBAL.HeroConcept", ["Hero"], "Text/hero.png"],
        ["GLOBAL.PROPERTIES.SHOCK_UNIT", ["Shock Units", "Shock Unit", "Shock"], "Text/shock_unit.png"],
        ["GLOBAL.PROPERTIES.MYTHIC_UNIT", ["Mythic Units", "Mythic Unit"], "Text/mythic_unit.png"],
        ["GLOBAL.PROPERTIES.SUPPORT_UNIT", ["Support Unit", "Support"], "Text/support_unit.png"],
        ["GLOBAL.PROPERTIES.POLEARM_UNIT", ["Polearm Unit", "Polearm"], "Text/polearm_unit.png"],
        ["GLOBAL.STRUCTURES.ARCHON_BLOOD", ["Archon Blood"], "WorldStructures/archon_blood.png"]
    ]) {
        if (!referencesEN[key]?.description || !referencesLoc[key]?.description) continue;
        for (const name of names) {
            index.set(name, {
                type: "guide",
                icon: icon && "/rbbp/Icons/" + icon,
                obj: referencesEN[key],
                loc: referencesLoc[key]
            });
        }
    }

    const townCenter = index.get("Town Hall I");
    const townCenterEN = englishText.get("CITYUPGRADES_STRATEGIC@CITY_PROVINCE_BASE_1");
    const townCenterLoc = localizedRealm.get("CITYUPGRADES_STRATEGIC@CITY_PROVINCE_BASE_1");
    if (townCenter && townCenterEN && townCenterLoc) {
        townCenter.obj.description = townCenterEN.description;
        townCenter.loc.description = townCenterLoc.description;
    }
    function withStructureUnlock(structure, text) {
        if (!structure?.id) return structure;
        const id = structure.id.toUpperCase();
        const entry = text.get("CITYUPGRADES_STRATEGIC@" + id) ||
            text.get("COLONYUPGRADES_STRATEGIC@" + id);
        return entry?.unlock ? { ...structure, unlock: entry.unlock } : structure;
    }
    for (const entry of index.values()) {
        if (entry.type !== "structure") continue;
        const id = entry.obj.id;
        entry.obj = withStructureUnlock(entry.obj, englishText);
        if (entry.loc) entry.loc = withStructureUnlock({ ...entry.loc, id }, localizedRealm);
    }

    const stonestele = index.get("Stonestele");
    if (stonestele) index.set("Sylvan Stonestele", stonestele);

    const supplementalFields = {
        "Relic of Mind": ["DLC@ELDRITCHREALMS@TRAITS_BACKGROUND_CHARACTERS@ELDRITCH01", "description"],
        "Brawn Rune": ["DLC@GIANTKINGS@GIANT_SIGNATURES@MATERIUM2", "modifier_description"],
        "Hemomancer": ["DLC@THRONESOFBLOOD@SIGNATURES@VAMPIRE@BLOOD@SKILL01", "passive_description", "ability_description"],
        "Nightsworn": ["DLC@THRONESOFBLOOD@SIGNATURES@VAMPIRE@NIGHTSWORN", "passive_description"],
        "Dreadful": ["DLC@THRONESOFBLOOD@SIGNATURES@VAMPIRE@TYRANNY@SKILL01", "passive_description", "ability_description"],
        "Desecrator": ["DLC@THRONESOFBLOOD@SIGNATURES@VAMPIRE@DESECRATION@SKILL01", "passive_description", "ability_description"],
        "Rosebound Noble": ["DLC@THRONESOFBLOOD@SIGNATURES@VAMPIRE@CONJURE_ROSE_KNIGHT", "passive_description", "ability_description"],
        "Consolidating Push": ["HERO_SKILLS@CONSOLIDATING_PUSH", "description", "modifier_description"],
        "Cryptblade": ["HERO_ITEM@CRYPTBLADE", "effect_description"],
        "Murder Ring": ["HERO_ITME@RING16", "description"],
        "Slayer Sword": ["META_EMPIRE@PROGRESSION_ITEM@HERO_BACKGROUND_BLOODBLADE@PROPERTY", "description"],
        "Twin Awaken": ["CULTURE_HIGH@HERO_SKILL_1", "description"],
        "Bolstering": ["CULTURE_INDUSTRIOUS@BOLSTERING", "description"],
    };
    for (const [name, [id, ...fields]] of Object.entries(supplementalFields)) {
        const entry = index.get(name);
        if (!entry) continue;
        const localized = localizedRealm.get(id);
        const english = englishText.get(id);
        const localizedDescription = fields.map((field) => localized?.[field]).filter(Boolean).join("<br>");
        const englishDescription = fields.map((field) => english?.[field]).filter(Boolean).join("<br>");
        const usable = (description) => description && !/\{[^{}]+\}|<<|>>/.test(description);
        if (!entry.obj.description && usable(englishDescription)) {
            entry.obj = { ...entry.obj, description: englishDescription };
        }
        if (!entry.loc?.description && usable(localizedDescription)) {
            entry.loc = { ...entry.loc, name: entry.loc?.name || localized.name?.trim(), description: localizedDescription };
        }
    }

    const hitPoints = index.get("Hit Points");
    if (hitPoints && conceptEN["GLOBAL.HitPointConcept"] && conceptLoc["GLOBAL.HitPointConcept"]) {
        hitPoints.obj = conceptEN["GLOBAL.HitPointConcept"];
        hitPoints.loc = conceptLoc["GLOBAL.HitPointConcept"];
    }

    const linkedAbilitiesEN = byKey(abilitiesEN, "slug");
    const linkedAbilitiesLoc = byKey(abilitiesLoc, "slug");
    for (const entry of index.values()) {
        if (entry.type !== "item" && entry.type !== "heroskill") continue;
        const slugs = (entry.obj.ability_slugs || entry.obj.abilities || []).map(({ slug }) => slug);
        const details = (catalog) => slugs.map((slug) => catalog.get(slug)).filter(Boolean)
            .map((ability) => [
                [ability.name, ability.damage, ability.actionPoints,
                    ability.range && ability.range + "<range></range>"].filter(Boolean).join(" "),
                ability.description,
                ...(ability.notes || []).map(({ note }) => note)
            ].filter(Boolean).join("<br>"))
            .join("<br>");
        if (!entry.obj.description) entry.obj = { ...entry.obj, description: details(linkedAbilitiesEN) };
        if (entry.loc && !entry.loc.description) entry.loc = { ...entry.loc, description: details(linkedAbilitiesLoc) };
    }

    const guideEntries = await fetchJsonShared(`/rbbp/Data/${contentLang}/rbbp_guide_tooltips.json`);
    for (const [name, entry] of Object.entries(guideEntries)) {
        const key = entry.referenceKey;
        const source = entry.descriptionId;
        const slug = entry.abilitySlug;
        const modifier = (abilities, caption) =>
            abilities.get(slug)?.modifiers?.find(({ name }) => name === caption);
        const obj = slug ? modifier(linkedAbilitiesEN, name) :
            source ? englishText.get(source) : key ? referencesEN[key] ?? conceptEN[key] : entry;
        const loc = slug ? modifier(linkedAbilitiesLoc, entry.name) :
            source ? localizedRealm.get(source) : key ? referencesLoc[key] ?? conceptLoc[key] : undefined;
        if (!obj || ((key || source || slug) && !loc)) continue;
        const field = entry.descriptionField;
        if (field && !loc[field]) continue;
        index.set(name, {
            type: "guide", obj,
            loc: source ? { ...loc, name: entry.name, description: field ? loc[field] : loc.description } : loc,
            icon: entry.icon && "/rbbp/Icons/" + entry.icon
        });
    }
    for (const [file, type, icons] of [
        ["Governance.json", "governance", "GovernanceIcons"],
        ["Destinies.json", "ambition", "AmbitionIcons"]
    ]) {
        const [english, localized] = await Promise.all(["EN", contentLang].map((lang) =>
            fetchJsonShared(`/rbbp/Data/${lang}/${file}`)));
        const localByIcon = byKey(localized, "icon");
        for (const obj of english) {
            const loc = localByIcon.get(obj.icon);
            if (!loc?.screen_description || !obj.screen_description) continue;
            // Giant governors share an icon and name but have different unit unlocks.
            if (obj.id === "giant_king_governor") continue;
            const name = type === "ambition" && index.has(obj.name) ? obj.name + " Ambition" : obj.name;
            index.set(name, {
                type, obj, loc,
                icon: obj.icon && `/rbbp/Icons/${icons}/${obj.icon}.png`
            });
        }
        if (type === "governance") {
            const variants = english.filter(({ id }) => id === "giant_king_governor");
            const localVariants = localized.filter(({ icon }) => icon === variants[0]?.icon);
            function withCombinedLevels(rows) {
                if (!rows.length) return undefined;
                const levels = new Map();
                for (const row of rows) {
                    for (const { level, effect_description } of row.level_data || []) {
                        if (!levels.has(level)) levels.set(level, new Set());
                        levels.get(level).add(effect_description);
                    }
                }
                const description = [...levels].map(([level, effects]) =>
                    "<bullet><renown></renown> " + level + "<br>" + [...effects].join("<br>") + "</bullet>"
                ).join("");
                return description ? { ...rows[0], description: "<bulletlist>" + description + "</bulletlist>" } : undefined;
            }
            const obj = withCombinedLevels(variants);
            const loc = withCombinedLevels(localVariants);
            if (obj && loc) index.set(obj.name, {
                type, obj, loc,
                icon: `/rbbp/Icons/${icons}/${obj.icon}.png`
            });
        }
    }
    for (const [name, english, local, id] of [
        ["Avatar of the Primal Beast", heroSkillsEN.filter(({ id }) => id?.startsWith("hs_avatar_of_the_")),
            heroSkillsLocByResid, "resid"],
        ["Summon Primal Animal", abilitiesEN.filter(({ slug }) => slug?.startsWith("rbbp_summon_totem_animal_ability_")),
            linkedAbilitiesLoc, "slug"]
    ]) {
        const entry = index.get(name);
        const variants = english.map((row) => local.get(row[id]));
        if (entry && variants.length && variants.every((row) => row?.description)) {
            entry.loc = {
                ...entry.obj,
                description: variants.map(({ name, description }) => "<white>" + name + "</white><br>" + description).join("<br><br>")
            };
        }
    }
    return index;
}

// Основной триггер - "(Заглавные Английские Слова)", ровно тот паттерн, которым
// автор документа сам размечает игровые названия в скобках рядом с RU-текстом.
//
// На EN-версии этих скобок в тексте почти никогда нет - незачем повторять
// английское имя английскими же буквами рядом с самим собой, оно и так стоит
// прямо в прозе ("Unit - Aspirant Knight T2", без "(Aspirant Knight)"). Поэтому
// для EN эта же комбинированная regex-альтернация ДОПОЛНИТЕЛЬНО включает прямое
// совпадение по голым именам сущностей - тот же приём longest-first / единый
// проход, что и в buildAbilityTagCache() (Builder.js): длинные имена идут первыми
// в альтернации, поэтому более короткое имя не может задвоить совпадение внутри
// уже найденного длинного (regex-альтернация - first-match-wins, не
// longest-match-wins). Список исключений (RBBP_EXCLUDED_EN_NAMES, см. add() выше)
// действует одинаково для обеих веток, потому что применяется на этапе построения
// индекса, а не самого regex.
function BuildRbbpLinkRegex(index, contentLang) {
    const parenPart = "\\(([A-Z][A-Za-z0-9''\\-\\s:]*?)\\)";
    // Explicit markers also support a localized caption for ambiguous names.
    const explicitPart = "\\{\\{([^}|]+)(?:\\|([^}]+))?\\}\\}";
    const actions = contentLang === "EN"
        ? "|(\\b(?:Full Action Continue|Leave One Action Point|Repeating Action|Single Action|Free Action|Full Action)\\b)" : "";
    return new RegExp(`${parenPart}|${explicitPart}${actions}`, "g");
}

function LinkRbbpEntitiesByEnglishName(html, index, contentLang) {
    window.__rbbpEntityData = {};
    let counter = 0;

    // не трогаем текст внутри заголовков, которые УЖЕ несут вручную
    // расставленную иконку (rbbp-inline-icon от кода [hero]/[warhero]/...) -
    // тот же "Champion"/"(Champion)" иногда ЕЩЁ и совпадает с названием юнита/
    // способности/заклинания в данных игры, без этой защиты сюда добавлялась бы
    // вторая, лишняя иконка. Заголовки БЕЗ такого кода (напр. названия книг - для
    // них отдельного кода нет) через эту защиту не трогаются и линкуются как обычно.
    const headings = [];
    html = html.replace(/<h[234][^>]*>[\s\S]*?<\/h[234]>/g, (m) => {
        if (m.indexOf("rbbp-inline-icon") === -1) return m;
        const name = m.match(/\(([^()]+)\)\s*<\/h[234]>/)?.[1];
        const explicitName = m.match(/\{\{([^}|]+)(?:\|[^}]+)?\}\}/)?.[1];
        const type = index.get(name || explicitName)?.type;
        if (["realmtrait", "guide", "culture", "unittype", "ambition", "governance"].includes(type)) return m;
        const token = `__RBBP_HEADING_${headings.length}__`;
        headings.push(m);
        return token;
    });

    // не трогаем текст уже существующих ссылок (markdown-ссылки из исходника,
    // напр. "Steam Workshop::RbbP") - названия там иногда случайно содержат
    // слово, совпадающее с игровой сущностью ("Workshop" - реальная постройка),
    // и ссылка внутри ссылки только запутывает читателя
    const links = [];
    html = html.replace(/<a\s[^>]*>[\s\S]*?<\/a>/g, (m) => {
        const token = `__RBBP_LINK_${links.length}__`;
        links.push(m);
        return token;
    });

    const regex = BuildRbbpLinkRegex(index, contentLang);

    html = html.replace(regex, (match, parenName, explicitName, explicitLabel) => {
        // скобочная ветка (RU) - parenName задан, видимые скобки нужно
        // воспроизвести вокруг ссылки; явный маркер {{...}} (EN) - explicitName
        // задан, сама разметка невидима, скобки вокруг ссылки не нужны
        const isParen = parenName !== undefined;
        const name = isParen ? parenName.trim() : explicitName !== undefined ? explicitName.trim() : match;
        const entry = index.get(name);
        const label = explicitLabel?.trim() || name;
        if (!entry) return explicitName !== undefined ? label : match;

        // Юниты - просто кликабельная ссылка на карточку юнита в вики (как
        // ссылки на книги в самой вики), без иконки и без выпадающего тултипа.
        if (entry.type === "unit") {
            const unitUrl = "/rbbp/HTML/Units.html?unit=" + encodeURIComponent(entry.obj.id);
            const link = '<a href="' + unitUrl + '">' + label + "</a>";
            return isParen ? "(" + link + ")" : link;
        }

        counter++;
        const key = "rbbp-ent-" + counter;
        window.__rbbpEntityData[key] = entry;
        const nameSpan = '<span style="text-decoration:underline;">' + label + "</span>";
        const icon = entry.icon
            ? '<img class="rbbp-entity-icon" src="' + entry.icon + '" onerror="this.style.display=\'none\'">'
            : "";
        const handlerSpan =
            '<span class="rbbpEntityHandler" data-rbbp-key="' + key + '">' + icon +
            (isParen ? "(" + nameSpan + ")" : nameSpan) +
            "</span>";

        // Книги - вдобавок к иконке и тултипу делаем кликабельными: открывают
        // карточку тома в вики (та же логика, что и для юнитов).
        if (entry.type === "tome") {
            const tomeUrl = "/rbbp/HTML/Spells.html?tome=" + encodeURIComponent(entry.obj.id);
            return '<a href="' + tomeUrl + '" style="text-decoration:none;">' + handlerSpan + "</a>";
        }

        // Town Hall I-IV - тоже кликабельны, ведут на CityTrees.html#id
        // (см. RBBP_CITY_TIER_STRUCTURES в BuildRbbpEntityIndexByEnglishName).
        if (entry.link) {
            return '<a href="' + entry.link + '" style="text-decoration:none;">' + handlerSpan + "</a>";
        }

        return handlerSpan;
    });

    links.forEach((l, i) => {
        html = html.replace(`__RBBP_LINK_${i}__`, l);
    });

    headings.forEach((h, i) => {
        html = html.replace(`__RBBP_HEADING_${i}__`, h);
    });

    return html;
}

function AttachRbbpEntityTooltips(article) {
    const handlers = article.querySelectorAll(".rbbpEntityHandler");
    handlers.forEach((el) => {
        const key = el.dataset.rbbpKey;
        const entry = (window.__rbbpEntityData || {})[key];
        if (!entry) return;
        addTooltipListeners(el, () => {
            const html = BuildRbbpEntityTooltip(entry);
            if (!html) {
                if (!el.closest("a")) el.lastElementChild?.style.removeProperty("text-decoration");
                return null;
            }
            const tooltip = document.createElement("template");
            tooltip.innerHTML = RbbpOptimizeImgHtml(html);
            return tooltip;
        }, "something");
    });
}

function BuildRbbpEntityTooltip(entry) {
    const displayName = sanitizeLocalizationMacros((entry.loc && entry.loc.name) || entry.obj.name);

    // SetTomePreview() читает АМБИЕНТНЫЙ jsonTomesLocalized (следует за глобальным
    // переключателем языка сайта), а не за языком этой статьи - переиспользуем её
    // только когда они совпадают, иначе тултип может внезапно оказаться не на том
    // языке. entry.obj для тома - уже EN-объект, доп. поиск по resid не нужен.
    const ambientMatchesContent =
        typeof languageSelect !== "undefined" && languageSelect.value === window.__rbbpContentLang;

    if (
        entry.type === "tome" &&
        ambientMatchesContent &&
        typeof SetTomePreview === "function"
    ) {
        // <template>, а не <span>: SetTomePreview делает span.innerHTML += '<img ...>',
        // и в обычном (даже отсоединённом) элементе браузер сразу качает все
        // полноразмерные иконки; содержимое template инертно - запросов нет
        const span = document.createElement("template");
        try {
            SetTomePreview(span, entry.obj);
            return span.innerHTML;
        } catch (e) {
            console.error("SetTomePreview failed for RBBP tooltip", e);
        }
    }

    const icon = entry.icon ? '<img src="' + entry.icon + '" width="30" style="float:left;margin-right:8px;">' : "";
    const underline =
        '<span style="color:white; text-decoration:underline; font-size:16px;">' + displayName + "</span><br>";

    const descSource = entry.loc || entry.obj;
    let desc = "";
    if (descSource) {
        desc = descSource.description || descSource.gameplay_description || descSource.fpg_description ||
            descSource.lore_description || descSource.screen_description || descSource.effect_description || "";
        if (["destiny", "form"].includes(descSource.type) && descSource.effect_descriptions?.length) {
            desc += "<bulletlist>" + descSource.effect_descriptions.map(
                ({ name }) => "<bullet>" + name + "</bullet>"
            ).join("") + "</bulletlist>";
        }
    }
    if (entry.type === "ambition") {
        const objectives = (descSource.ambitions || []).filter(({ screen_description }) => screen_description);
        if (objectives.length) {
            desc += "<bulletlist>" + objectives.map(({ screen_description, reward_renown }) =>
                "<bullet>" + screen_description + " — " + reward_renown + " <renown></renown></bullet>"
            ).join("") + "</bulletlist>";
        }
    }
    if (entry.type === "structure") {
        const ru = window.__rbbpContentLang === "RU";
        desc = [
            descSource.description,
            descSource.unlock && !descSource.description?.includes(descSource.unlock) && descSource.unlock,
            descSource.prediction_description,
            descSource.requirement_description,
            descSource.cost && (ru ? "Стоимость: " : "Cost: ") + descSource.cost,
            descSource.boost_requirements && (ru ? "Ускорение: " : "Boost: ") + descSource.boost_requirements,
            descSource.variants && (ru ? "Варианты культур: " : "Culture variants: ") + descSource.variants
        ].filter(Boolean).join("<br>");
    }
    const body = desc ? AddTagIconsForStatusEffects(desc) : "";

    return body?.trim() ? icon + underline + body : "";
}

function BuildRbbpToc(article) {
    const tocRoot = document.getElementById("rbbpToc");
    // Оглавление - двухуровневое (h2 -> h3), h4 в него сознательно не
    // включаем - в длинных разделах (напр. "Культуры") h4 даёт слишком
    // мелкую, третью вложенность и превращает панель в нечитаемую простыню.
    // Сами h4-заголовки на странице остаются, просто не дублируются в TOC.
    // BuildRbbpToc вызывается дважды (ранняя и полная версия) - чистим прежнее
    tocRoot.querySelectorAll(":scope > ul").forEach((ul) => ul.remove());
    if (window.__rbbpTocObserver) window.__rbbpTocObserver.disconnect();

    const headings = article.querySelectorAll("h2, h3");
    if (headings.length === 0) {
        tocRoot.style.display = "none";
        return;
    }
    tocRoot.style.display = "";

    const sectionIcons = {
        "Information": "Text/exclamationpoint.png",
        "Victory conditions": "Text/victory_magic.png",
        "Realm traits": "Text/spelltype_world.png",
        "Strategic map": "Interface/Header/strategic_map.png",
        "Empire Tree": "Interface/Header/empire_tree.png",
        "Rulers": "Text/throne.png",
        "Lords": "Text/rally.png",
        "Actions on heroes": "Interface/Header/hero_actions.png",
        "Hero classes": "Text/hero.png",
        "Governors": "Interface/Header/godir_governor.png",
        "Hero Ambitions": "Interface/Header/renown.png",
        "Item forge": "Interface/Header/item_forge.png",
        "Cultures": "Text/feudal.png",
        "Form Traits": "Interface/Header/faction_traits.png",
        "Society Traits": "Interface/Header/society_traits.png",
        "Cities": "Text/city.png",
        "Units": "Text/unit.png",
        "Status Effects": "Text/status_resistance.png",
        "Tomes": "Text/knowledge.png",
        "Neutral units": "Interface/Header/CultureUnitsIcon.png",
        "Информация": "Text/exclamationpoint.png",
        "Условия победы (Victory conditions)": "Text/victory_magic.png",
        "Особенности мира (Realm traits)": "Text/spelltype_world.png",
        "Стратегическая карта (Strategic map)": "Interface/Header/strategic_map.png",
        "Дерево империи (Empire Tree)": "Interface/Header/empire_tree.png",
        "Правители (Rulers)": "Text/throne.png",
        "Лидеры (Lords)": "Text/rally.png",
        "Действия над героями (Actions on heroes)": "Interface/Header/hero_actions.png",
        "Классы героев (Hero classes)": "Text/hero.png",
        "Губернаторы (Governors)": "Interface/Header/godir_governor.png",
        "Стремления (Hero Ambitions)": "Interface/Header/renown.png",
        "Кузница предметов (Item forge)": "Interface/Header/item_forge.png",
        "Культуры (Cultures)": "Text/feudal.png",
        "Особенности облика (Form Traits)": "Interface/Header/faction_traits.png",
        "Социальные особенности (Society Traits)": "Interface/Header/society_traits.png",
        "Города (Cities)": "Text/city.png",
        "Воины (Units)": "Text/unit.png",
        "Эффекты в бою (Status Effects)": "Text/status_resistance.png",
        "Книги (Tomes)": "Text/knowledge.png",
        "Нейтральные юниты (Neutral units)": "Interface/Header/CultureUnitsIcon.png",
        "Umbral Abyss": "RealmTraits/umbral_abyss.png",
        "Пучины мрака (Umbral Abyss)": "RealmTraits/umbral_abyss.png",
        "Crystal Dwelling": "RealmTraits/crystal_dwelling.png",
        "Кристаллический чертог (Crystal Dwelling)": "RealmTraits/crystal_dwelling.png",
        "Shrouded Isles": "RealmTraits/shrouded_isles.png",
        "Потерянные острова (Shrouded Isles)": "RealmTraits/shrouded_isles.png",
        "Strategic resources": "Text/gold.png",
        "Стратегические ресурсы (Strategic resources)": "Text/gold.png",
        "Magic Materials": "Interface/Header/magic_materials.png",
        "Магические ресурсы (Magic Materials)": "Interface/Header/magic_materials.png",
        "Free cities": "Text/free_city.png",
        "Свободные города (Free cities)": "Text/free_city.png",
        "Traders": "Interface/Header/shop_marker.png",
        "Торговцы (Traders)": "Interface/Header/shop_marker.png",
        "Ancient Wonders": "Text/ancientwonder.png",
        "Древние чудеса (Ancient Wonders)": "Text/ancientwonder.png",
        "Landmarks": "Text/landmark.png",
        "Достопримечательности (Landmarks)": "Text/landmark.png",
        "Infestations": "Interface/Header/Infestation.png",
        "Логова (infestations)": "Interface/Header/Infestation.png",
        "Nature Affinity": "Text/nature.png",
        "Приверженность природы (Nature Affinity)": "Text/nature.png",
        "Adaptations": "FactionCreation/arctic_adaptation.png",
        "Адаптации (Adaptations)": "FactionCreation/arctic_adaptation.png",
        "Defense": "FactionCreation/bulwark.png",
        "Защита (Defense)": "FactionCreation/bulwark.png",
        "Mounts": "UnitIcons/0000038400000372.png",
        "Ездовые животные (Mounts)": "UnitIcons/0000038400000372.png",
        "Flaws": "TraitIcons/0000049700002D42.png",
        "Недостатки (Flaws)": "TraitIcons/0000049700002D42.png",
        "Destiny Traits": "Interface/Header/mark_of_the_owl.png",
        "Особенность судьбы (Destiny Traits)": "Interface/Header/mark_of_the_owl.png",
        "Prophecy": "Interface/Header/unknown_affinity.png",
        "Пророчества (Prophecy)": "Interface/Header/unknown_affinity.png",
        "Province Improvement": "Interface/Header/province_improvement.png",
        "Особые улучшения провинции (Province Improvement)": "Interface/Header/province_improvement.png",
        "Siege Projects": "SiegeProjectIcons/000003FE000009F9.png",
        "Осадные проекты (Siege Projects)": "SiegeProjectIcons/000003FE000009F9.png",
        "Unit classes": "Text/shock_unit.png",
        "Классы юнитов (Unit classes)": "Text/shock_unit.png",
        "Unit Types": "Interface/Header/umbral_demon.png",
        "Типы юнитов (Unit Types)": "Interface/Header/umbral_demon.png",
        "Unit subtypes": "UnitIcons/00000357000001A5.png",
        "Подтипы юнитов (Unit subtypes)": "UnitIcons/00000357000001A5.png",
        "Special": "TomeIcons/000003AD00002BA3.png",
        "Особенные (Special)": "TomeIcons/000003AD00002BA3.png",
        "Map generation (RMG)": "Interface/Header/map_generation.png",
        "Генерация карты (RMG)": "Interface/Header/map_generation.png",
        "Lost Soul": "Interface/Header/lost_soul_quest.png",
        "Потерянная Душа (Lost Soul)": "Interface/Header/lost_soul_quest.png",
        "Pickups": "Text/scout_unit.png",
        "Находки (Pickup)": "Text/scout_unit.png",
        "City structures": "Text/production.png",
        "Городские постройки (City structures)": "Text/production.png",
        "Obstacle": "Interface/Header/tower.png",
        "Препятствия (Obstacle)": "Interface/Header/tower.png",
        "Morale": "Text/happiness.png",
        "Боевой дух (Morale)": "Text/happiness.png",
    };
    const list = document.createElement("ul");
    let sectionIcon = "Text/quest.png";
    let currentH2Sub = null;

    headings.forEach((h, idx) => {
        if (!h.id) h.id = "rbbp-sec-" + idx;

        const link = document.createElement("a");
        link.href = "#" + h.id;
        const label = document.createElement("span");
        label.textContent = h.textContent.replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g,
            (_, name, caption) => caption || name).trim();
        const forgeSubsection = h.tagName === "H3" && sectionIcon === sectionIcons["Item forge"];
        const customIcon = forgeSubsection ? "Interface/Header/item_forge_empty.png" :
            sectionIcons[label.textContent];
        if (h.tagName === "H2") sectionIcon = customIcon || "Text/quest.png";
        const headingIcon = h.querySelector("img.rbbp-inline-icon, img.rbbp-entity-icon, img.rbbp-section-icon");
        const neutralTier = h.tagName === "H3" &&
            sectionIcon === sectionIcons["Neutral units"] &&
            /^[TТ][1-5]$/i.test(label.textContent);
        if (neutralTier) {
            link.classList.add("rbbp-toc-text-only");
        } else {
            const icon = document.createElement("img");
            icon.className = "rbbp-toc-icon";
            icon.alt = "";
            icon.loading = "lazy";
            const iconSrc = customIcon ? "/rbbp/Icons/" + customIcon :
                headingIcon?.getAttribute("src") || "/rbbp/Icons/" + sectionIcon;
            icon.src = iconSrc;
            link.append(icon);

            const articleIcon = headingIcon || document.createElement("img");
            articleIcon.classList.add("rbbp-section-icon");
            articleIcon.alt = "";
            articleIcon.loading = "lazy";
            articleIcon.setAttribute("src", iconSrc);
            h.prepend(articleIcon);
        }
        link.append(label);
        link.addEventListener("click", (evt) => {
            evt.preventDefault();
            h.scrollIntoView({ behavior: "smooth", block: "start" });
            history.replaceState(null, "", "#" + h.id);
        });

        if (h.tagName === "H2") {
            const li = document.createElement("li");
            li.appendChild(link);
            currentH2Sub = document.createElement("ul");
            currentH2Sub.className = "rbbp-toc-sub";
            li.appendChild(currentH2Sub);
            list.appendChild(li);
        } else if (h.tagName === "H3" && currentH2Sub) {
            const subLi = document.createElement("li");
            subLi.appendChild(link);
            currentH2Sub.appendChild(subLi);
        }
    });

    tocRoot.appendChild(list);

    // подсветка текущего раздела при прокрутке - следим только за
    // заголовками, попавшими в TOC (h2/h3); пока читатель листает h4-
    // подпункты внутри раздела, родительский h3 остаётся подсвеченным -
    // это и есть корректное поведение для двухуровневого меню
    const allLinks = Array.from(tocRoot.querySelectorAll("a"));
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                const link = tocRoot.querySelector('a[href="#' + entry.target.id + '"]');
                if (!link) return;
                if (entry.isIntersecting) {
                    allLinks.forEach((l) => l.classList.remove("rbbp-toc-active"));
                    link.classList.add("rbbp-toc-active");
                }
            });
        },
        { rootMargin: "0px 0px -70% 0px" }
    );
    window.__rbbpTocObserver = observer;
    headings.forEach((h) => observer.observe(h));
}
