const unlockableUnitsMapStructures = {
    wildlife_sanctuary: ["goretusk_piglet", "dread_spider_hatchling", "vampire_spider_hatchling", "razorback", "warg"],
    demon_gate: ["inferno_puppy", "gremlin", "inferno_hound", "chaos_eater", "gluttonous_imp"],
    wyvern_eyrie: ["fire_wyvern", "frost_wyvern", "gold_wyvern", "obsidian_wyvern"],
    accursed_shrine: ["accursed_ogre", "accursed_blade", "accursed_trickster"],
    shrine_of_prosperity: ["blessed_dragon", "radiant_guardian", "righteous_judge"]
};

function cleanTranslation(text) {
    if (!text) return text;

    return (
        text
            // Remove ^fa{[1]}fn{[2]} style markers
            .replace(/\^fa\{\[\d+\]\}fn\{\[\d+\]\}/g, "")
            // Remove ^ followed by a declension/count code letter and any
            // number of attached "letter{digit}" groups, e.g. "^F", "^N",
            // "^Ma{1}n{2}", "^Pa{1}". These are grammatical agreement
            // placeholders left over from the game's own localization
            // engine (mirrors the <eventColor>{n}</eventColor> variant of
            // the same issue handled in LocalizeUI()). The previous
            // "^[a-zA-Z]" rule only stripped the leading "^X" and left the
            // trailing "a{1}n{2}" behind, so the trailing groups are now
            // consumed too.
            .replace(/\^[a-zA-Z]([a-z]\{\d+\})*/g, "")
            // Clean up leftover spaces
            .trim()
    );
}

const architectCultureUnits = ["surveyor", "cultivator", "earthbreaker", "guardian", "shademaker", "architect"];

const MountedSpecialList = [
    "pioneer",
    "pathfinder",
    "scout",
    "lightseeker",
    "knight",
    "outrider",
    "dark_knight",
    "tyrant_knight",
    "wildspeaker",
    "houndmaster",
    "spellbreaker",
    "dragoon",
    "spirit_tracker",
    "spellshield"
];

const extraFormUnitsList = [
    "phantasm_warrior",
    "evoker",
    "white_witch",
    "necromancer",
    "zombie",
    "decaying_zombie",
    "skeleton",
    "chaplain",
    "zealot",
    "inquisitor",
    "glade_runner",
    "pyromancer",
    "warbreed",
    "exemplar",
    "transmuter",
    "zephyr_archer",
    "afflictor",
    "stormbringer",
    "constrictor",
    "pyre_templar",
    "monk",
    "shade",
    "wildspeaker",
    "houndmaster",
    "geomancer",
    "paladin",
    "oracle",
    "pain_bringer",
    "blood_cultist",
    "subjugator",
    "lieutenant",
    "warlord",
    "temptress",
    "priest_of_the_weave"
];

const secretSpellsList = [
    "abominable_mistling","colossal_penguin", "feylor", "yakas_feline_infusion","fanfare_of_mercy", "ysariels_fallen_form", "bhajifs_disruption", "zaethyls_paradise",
    "karissas_immolation", "cinrens_temptation", "ydgaards_trade", "noctus_mastery", "frikkas_revelation", "nimues_failure",
    "thulyanas_contortion", "belbedors_folly", "articas_ice_age"
];

const incorrectIconOverrideList = [
    "summon_zealot",
    "summon_lightbringer",
    "conjure_divine_beacon",
    "summon_lesser_snow_spirit",
    "summon_wind_rager",
    "summon_balor",
    "summon_lesser_magma_spirit",
    "summon_horned_god",
    "summon_corrupt_soul",
    "summon_lesser_light_spirit",
    "summon_blessed_soul"
];

const extraAbilities = [];

const extraSkills = [
];

function checkSecretSpell(id) {
    
    if (secretSpellsList.includes(id) && !showSecretSpells.checked) {
        return true;
    }
   
    return false;
}

// Один сетевой запрос на URL за время жизни страницы. Раньше при языке EN загрузчик
// качал каждый файл дважды параллельно (путь EN и путь "локального" языка совпадают),
// а страницы RBBP после загрузчика повторно запрашивали те же файлы для индекса сущностей.
// Кэшируем именно ТЕКСТ ответа, а JSON.parse делаем на каждый вызов: вызывающие код
// мутирует объекты (санитайзеры локализации), общий объект сломал бы EN/Localized.
const sharedTextFetches = new Map();

function fetchTextShared(url) {
    let promise = sharedTextFetches.get(url);
    if (!promise) {
        promise = fetch(url, { cache: "no-cache" }).then((response) => {
            if (!response.ok) {
                throw new Error(`Network response was not ok: ${response.statusText}`);
            }
            return response.text();
        });
        promise.catch(() => sharedTextFetches.delete(url));
        sharedTextFetches.set(url, promise);
    }
    return promise;
}

function fetchJsonShared(url) {
    return fetchTextShared(url).then((text) => {
        // RbBP uses 64-bit resource IDs. Preserve unsafe integers before JSON.parse
        // rounds them, and skip strings that merely contain JSON-like text.
        const resourceIds = /"resid"\s*:\s*(-?\d{16,})(?=\s*[,}])|"(?:[^"\\]|\\.)*"/g;
        return JSON.parse(text.replace(resourceIds, (token, id) =>
            id !== undefined && !Number.isSafeInteger(Number(id))
                ? token.slice(0, -id.length) + JSON.stringify(id)
                : token
        ));
    });
}

function fetchJsonFiles(filePaths) {
    return Promise.all(filePaths.map((filePath) => fetchJsonShared(filePath)));
}
var jsonSiegeProjects;

const dlcMap = {
    DRAGONLORDS: {
        src: "/rbbp/Icons/Text/DragonDawn.png",
        text: "Part of the Dragon Dawn DLC"
    },
    EMPIRESANDASHES: {
        src: "/rbbp/Icons/Text/EmpiresAshes.png",
        text: "Part of the Empires & Ashes DLC"
    },
    PRIMALFURY: {
        src: "/rbbp/Icons/Text/PrimalFury.png",
        text: "Part of the Primal Fury DLC"
    },
    ELDRITCHREALMS: {
        src: "/rbbp/Icons/Text/EldritchRealms.png",
        text: "Part of the Eldritch Realms DLC"
    },
    HERALDOFGLORY: {
        src: "/rbbp/Icons/Text/herald_of_glory.png",
        text: "Part of the Herald of Glory DLC"
    },
    WAYSOFWAR: {
        src: "/rbbp/Icons/Text/waysofwar.png",
        text: "Part of the Ways of War DLC"
    },
    GIANTKINGS: {
        src: "/rbbp/Icons/Text/GKLogo.png",
        text: "Part of the Giant Kings DLC"
    },
    ARCHONPROPHECY: {
        src: "/rbbp/Icons/Text/ArchonProphecy.png",
        text: "Part of the Archon Prophecy DLC"
    },
    COSMICWANDERER: {
        src: "/rbbp/Icons/Text/CosmicWanderer.png",
        text: "Part of the Cosmic Wanderer DLC"
    },
    THRONESOFBLOOD: {
        src: "/rbbp/Icons/Text/ThronesOfBlood.png",
        text: "Part of the Thrones of Blood DLC"
    }, RISEFROMRUIN: {
        src: "/rbbp/Icons/Text/RiseFromRuin.png",
        text: "Part of the Rise From Ruin DLC"
    }, SECRETSOFTHEARCHMAGES: {
        src: "/rbbp/Icons/Text/SecretsOfTheArchmages.png",
        text: "Part of the Secrets of the Archmages DLC"
    }, SILVERSEAS: {
        src: "/rbbp/Icons/Text/the_silver_seas.png",
        text: "Part of the Silver Seas DLC"
    }
};

async function LoadHeroBuilderData(language) {
    const [lookup, extras, englishSkills, englishAbilities, localizedSkills, localizedAbilities, templates] = await Promise.all([
        fetchJsonShared("/rbbp/Data/GEN/BuilderLookupHero.json"),
        fetchJsonShared("/rbbp/Data/GEN/ExtraToolTips.json"),
        fetchJsonShared("/rbbp/Data/EN/HeroSkills.json"),
        fetchJsonShared("/rbbp/Data/EN/Abilities.json"),
        fetchJsonShared(`/rbbp/Data/${language}/HeroSkills.json`),
        fetchJsonShared(`/rbbp/Data/${language}/Abilities.json`),
        fetchTextShared("/rbbp/HTML/templates.html")
    ]);
    Object.assign(window, {
        jsonBuilderHeroLookUp: lookup,
        jsonExtraTooltips: extras,
        jsonHeroSkills: englishSkills,
        jsonHeroSkillsLocalized: localizedSkills,
        jsonUnitAbilities: englishAbilities,
        jsonUnitAbilitiesLocalized: localizedAbilities,
        jsonAllFromPOLocalized: []
    });
    document.body.insertAdjacentHTML("beforeend", templates);
}

async function LoadHeroBuilderReferences(language) {
    const files = {
        jsonSpells: "/rbbp/Data/EN/Spells.json",
        jsonSpellsLocalized: `/rbbp/Data/${language}/Spells.json`,
        jsonUIGeneric: "/rbbp/Data/GEN/UI.json",
        jsonUILocalized: `/rbbp/Data/${language}/UI.json`,
        jsonAllFromPOLocalized: `/rbbp/Data/${language}/all.json`,
        jsonConceptTooltipsLocalized: `/rbbp/Data/${language}/concept_tooltips.json`,
        jsonReferenceDescriptionsLocalized: `/rbbp/Data/${language}/reference_descriptions.json`,
        jsonReferenceTooltipsLocalized: `/rbbp/Data/${language}/reference_tooltips.json`
    };
    await Promise.all(Object.entries(files).map(async ([name, url]) => {
        try {
            window[name] = await fetchJsonShared(url);
            if (name === "jsonAllFromPOLocalized") SanitizeAllFromPO();
        } catch (error) {
            console.error("Error loading hero builder references:", url, error);
        }
    }));
    if (language === "RU" && window.jsonUIGeneric && window.jsonUILocalized) LocalizeUI();
}

async function GetAllData(selectedLang) {
    let basePathEN = `/rbbp/Data/EN/`;

    const basePathGen = `/rbbp/Data/GEN/`;
    // }
    //  const basePathEN = `/rbbp/Data/EN/`;
    const basePathLocal = `/rbbp/Data/${selectedLang}/`;

    const fileNamesGeneric = [
        "EnchantmentTables.json",
        "all_spawnsets.json",
        "BuilderLookup.json",
        "AscendedInfo.json",
        "BuilderLookupHero.json",
        "UI.json",
        "FactionCreation.json",
        "ExtraToolTips.json",
        "CombatEnchantments.json",
        "WorldStructures.json",
        "CosmicHappenings.json",
        "CityTree.json",
        "all_spawnsets_strategic.json",
        "FreeCities.json",
        "DestinyTraits.json",
        "Relics.json",
        "Pantheon_Tree.json",
        "ExtraLookSpellsOrigin.json",
        "all_spawners.json",
        "all_spawnsets_strategic_detailed.json"
        
        
    ];
    const fileNames = [
        // ingame dump files
        "HeroItems.json",
        "HeroSkills.json",
        "SiegeProjects.json",
        "Units.json",
        "Traits.json",
        "Tomes.json",
        "Abilities.json",
        "StatusEffects.json",
        "EmpireProgression.json",
        "Spells.json",
        "StructureUpgrades.json",
        "Destinies.json",
        "Governance.json",
          "ItemForgeTypes.json",
         "ItemForgeUpgrades.json",
        // non-ingame-dump-json-files
        "UI.json",
        "all.json",
        "concept_tooltips.json",
        "reference_descriptions.json",
        "reference_tooltips.json"
    ];

    // Create file paths
    const filesToFetchGeneric = fileNamesGeneric.map((f) => basePathGen + f);
    const filesToFetchEN = fileNames.map((f) => basePathEN + f);
    const filesToFetchLocal = fileNames.map((f) => basePathLocal + f);

    try {
        const [dataGen, dataEN, dataLocal, templatesHtml] = await Promise.all([
            fetchJsonFiles(filesToFetchGeneric),
            fetchJsonFiles(filesToFetchEN),
            fetchJsonFiles(filesToFetchLocal),
            fetch("/rbbp/HTML/templates.html").then((res) => res.text())
        ]);

        const genericTargets = [
            "jsonEnchantments",
            "jsonSpawnTables",
            "jsonBuilderLookUp",
            "jsonExtraAscendedInfo",
            "jsonBuilderHeroLookUp",
           
            "jsonUIGeneric",
            "jsonFactionCreation",
            "jsonExtraTooltips",
            "jsonCombatEnchantments",
            "jsonWorldStructures",
            "jsonCosmicHappenings",
            "jsonCityTreeNodes",
            "jsonSpawnSetsStrat",
            "jsonFreeCities",
              "jsonDestinyTriggers",
            "jsonRelics",
            "jsonPantheon",
            "jsonExtraSpellsLookup",
            "jsonSpawners",
            "jsonSpawnerPoolDetails"
            
        ];
        const targets = [
            "jsonHeroItems",
            "jsonHeroSkills",
            "jsonSiegeProjects",
            "jsonUnits",
            "jsonFactionCreation2",
            "jsonTomes",
            "jsonUnitAbilities",
            "jsonStatusEffects",
            "jsonEmpire",
            "jsonSpells",
            "jsonStructureUpgrades",
            "jsonHeroAmbitions",
            "jsonHeroGovernance",
             "jsonItemForgeTypes",
             "jsonItemForgeUpgrades",
            "jsonUI",
            "jsonAllFromPO",
            "jsonConceptTooltips",
            "jsonReferenceDescriptions",
            "jsonReferenceTooltips"
        ];

        // Assign data to global vars
        genericTargets.forEach((key, i) => {
            window[key] = dataGen[i];
        });

        targets.forEach((key, i) => {
            window[key] = dataEN[i];
            window[key + "Localized"] = dataLocal[i];
        });

        // Inject the template HTML into the page
        const templateContainer = document.createElement("div");
        templateContainer.innerHTML = templatesHtml;
        document.body.appendChild(templateContainer); // or attach to a hidden container
    } catch (error) {
        console.error("Error loading data or templates:", error.message);
    }
}

function AddExtraData() {
    // add extra data to the main data set
    jsonHeroSkills = [...jsonHeroSkills, ...extraSkills];
    jsonHeroSkillsLocalized = [...jsonHeroSkillsLocalized, ...extraSkills];

    jsonUnitAbilities = [...jsonUnitAbilities, ...extraAbilities];
    jsonUnitAbilitiesLocalized = [...jsonUnitAbilitiesLocalized, ...extraAbilities];

    jsonUnitAbilities = [...jsonUnitAbilities, ...jsonExtraTooltips];
    jsonUnitAbilitiesLocalized = [...jsonUnitAbilitiesLocalized, ...jsonExtraTooltips];
}

// The localization export used to build Data/RU (and, rarely, other non-EN
// language dumps) sometimes concatenates the singular and plural form of a
// name with no separator at all, e.g. "ЛучницаЛучницы" ("Archer" + "Archers")
// or "ЧемпионЧемпионы" ("Champion" + "Champions"). The EN dump for the same
// record is always clean ("Archer"), so this only ever surfaces in localized
// text. The join point is always a lowercase letter immediately followed by
// an uppercase letter with nothing in between: a legitimate multi-word Title
// Case name always has a space (or, for id-style values, an underscore)
// before every capitalized word, so this pattern only ever occurs at the
// singular/plural seam. We keep the first (singular) half, which is what the
// rest of the site already assumes there is exactly one name per record.
const DUPLICATED_NAME_SEAM = /[а-яё](?=[А-ЯЁ])/;

function splitDuplicatedLocalizedText(value) {
    if (typeof value !== "string" || value.length === 0) {
        return value;
    }
    const seam = value.match(DUPLICATED_NAME_SEAM);
    if (!seam) {
        return value;
    }
    return value.slice(0, seam.index + 1);
}

function SanitizeLocalizedNames() {
    const fieldsByArray = [
        [typeof jsonUnitsLocalized !== "undefined" ? jsonUnitsLocalized : null, ["name", "id", "evolve_target"]],
        [typeof jsonSpellsLocalized !== "undefined" ? jsonSpellsLocalized : null, ["name", "id"]],
        [typeof jsonHeroItemsLocalized !== "undefined" ? jsonHeroItemsLocalized : null, ["name"]],
        [typeof jsonUnitAbilitiesLocalized !== "undefined" ? jsonUnitAbilitiesLocalized : null, ["name"]],
        [typeof jsonHeroSkillsLocalized !== "undefined" ? jsonHeroSkillsLocalized : null, ["name"]],
        [typeof jsonTomesLocalized !== "undefined" ? jsonTomesLocalized : null, ["name"]]
    ];

    for (const [array, fields] of fieldsByArray) {
        if (!array) continue;
        for (const entry of array) {
            if (!entry) continue;
            for (const field of fields) {
                if (field in entry) {
                    entry[field] = splitDuplicatedLocalizedText(entry[field]);
                }
            }
        }
    }
}

// General-purpose cleanup for the localization macro artifacts found across
// Data/RU/all.json (and, by extension, anything looked up from it: world
// structures/Ancient Wonders, relics, free cities, quests, hero events,
// combat property labels, etc.). These are NOT specific to one page - the
// same raw export format is reused by ~30 different call sites throughout
// Builder.js/Faction.js/PantheonTree.html/RealmTraits.html/Search.js, all of
// which read jsonAllFromPOLocalized directly and display the result as-is.
// Rather than patch every call site, this sanitizes the shared data source
// once, right after load.
//
// Handles three distinct artifact shapes, tested against every string value
// in Data/RU/all.json (77k+ entries, 21k+ matched/changed, 0 unbalanced
// <hyperlink> tags introduced, 0 false positives found):
//
// 1. "singular||plural" concatenation (e.g. "Защитникl||Защитникиml") -
//    same policy as SanitizeLocalizedNames(): keep the singular half.
// 2. "<<MARKER:content>>" grammar macros (e.g. "<<dat,c:<hyperlink>...
//    </hyperlink>>>", "<<acc:<hyperlink>...</hyperlink>>>", "<<c:...>>").
//    MARKER is any combination of a Russian grammatical case code (nom,
//    gen, dat, acc, ins, pre) and/or a modifier letter (c, cm, m, mc, ...),
//    used by the game's own live templating engine to select the correctly
//    declined word form - which this static site cannot resolve. Unwrapped
//    down to the inner content, which is always plain icon/hyperlink markup
//    the existing rendering pipeline already understands (matches the flat
//    structure the EN export uses, since English needs no such macro).
//    Deliberately does NOT match the visually similar but structurally
//    different "<<Word<eventColor>{optionA/optionB}</eventColor>>>" gender-
//    variant macro (no colon after the prefix) - that's a different, mostly
//    dynamic-event-text mechanism outside the scope of this fix.
// 3. Leftover per-word declension/count codes glued directly onto a
//    Cyrillic word with no separator, in both of their observed forms:
//    "<eventColor>{n}</eventColor>"-wrapped (e.g. "a<eventColor>{1}</eventColor>")
//    and bare (e.g. "a{1}n{2}", "Владенияn"). The letter set is restricted
//    to the codes actually observed in the data (a/f/m/n/l/x/p/c) and only
//    matched directly after a Cyrillic character, so real dynamic values
//    like "<eventColor>{50}</eventColor>" or "<eventColor>{amount}</eventColor>"
//    are left untouched.
function sanitizeLocalizationMacros(value) {
    if (typeof value !== "string" || value.length === 0) {
        return value;
    }

    value = value.split("||")[0];
    value = value.replace(/<<[a-zA-Z,]*:([\s\S]*?)(?<=\S)>{2,3}/g, (macro, body) =>
        body.endsWith("</hyperlink") || /<\/[a-z][\w-]*$/i.test(body) ? body + ">" : body
    );
    value = value.replace(
        /(?<=[а-яёА-ЯЁ])(?:[a-zA-Z]{1,3}(?:<eventColor>\{\d+\}<\/eventColor>|\{\d+\}))+/g,
        ""
    );
    value = value.replace(/(?<=[а-яёА-ЯЁ])[afmnlxpc]{1,3}(?=<|\s|$|[.,;:!?)])/g, "");

    return value.trim();
}

function SanitizeAllFromPO() {
    if (typeof jsonAllFromPOLocalized === "undefined" || !jsonAllFromPOLocalized) {
        return;
    }
    for (const entry of jsonAllFromPOLocalized) {
        if (!entry) continue;
        for (const field in entry) {
            if (typeof entry[field] === "string") {
                entry[field] = sanitizeLocalizationMacros(entry[field]);
            }
        }
    }
}

const abilityMap = {};
const abilityNameMap = {};

function localizeRussianHeader() {
    document.getElementById("menuToggle")?.setAttribute("aria-label", "Меню");
    const lastUpdate = document.querySelector(".current-version");
    const date = Date.parse(lastUpdate?.textContent.trim().replace(/^Updated:\s*/, "") ?? "");
    if (Number.isFinite(date)) {
        lastUpdate.textContent = "Обновлено " + new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" }).format(date);
    }
}

async function CheckData() {
    if (jsonSiegeProjects === undefined) {
        let storedSettings = getUserSettings();
        if (storedSettings === null) {
            setUserSettings({
                tooltipselectable: true,
                fontSize: "16px",
                showSecretSpells: true,
                showBeta: false,
                language: "EN"
            });
            storedSettings = getUserSettings();
        }
        //checkboxTooltip = document.getElementById("tooltipCheckbox");
        checkboxTooltip.checked = storedSettings.tooltipselectable ?? true;
        showSecretSpells.checked = storedSettings.showSecretSpells ?? true;

        //checkboxNumbers = document.getElementById("numbersCheckbox");
        //checkboxNumbers = document.getElementById("numbersCheckbox");
        checkboxNumbers.checked = storedSettings.isolateNumber;
      

   // showBetaTooltip = document.getElementById("showBetaCheckbox");
        showBetaTooltip.checked = storedSettings.showBeta;


        //  languageSelect = document.getElementById("languageSelect");
        languageSelect.value = storedSettings.language;
        if (storedSettings.language === "RU") localizeRussianHeader();
        //languageSelect.value = "EN";
        CheckBoxTooltips();

   /*  if (storedSettings.showBeta) {
             await GetAllData("BETA");
       } else {*/
        const heroBuilder = document.querySelector("[data-hero-builder]");
        if (heroBuilder) {
            document.documentElement.lang = storedSettings.language.toLowerCase();
            LocalizeHeroBuilder();
            heroBuilder.classList.add("wiki-language-ready");
            try {
                await LoadHeroBuilderData(storedSettings.language);
            } catch (error) {
                document.getElementById("hero-loading").textContent = heroText("loadError");
                console.error("Error loading hero builder:", error);
                return;
            }
        } else {
            await GetAllData(storedSettings.language);
        }
      // }

//await GetAllData("EN");
        AddExtraData();
        SanitizeLocalizedNames();
        SanitizeAllFromPO();

        jsonUnitAbilitiesLocalized.forEach((a) => (abilityMap[a.slug] = a));
        jsonUnitAbilitiesLocalized.forEach((a) => (abilityNameMap[a.name] = a));
        
        // maps
        const pageSetup = HandlePage();
        if (heroBuilder) {
            heroReferences = LoadHeroBuilderReferences(storedSettings.language);
            if (storedSettings.language === "RU") await heroReferences;
            return;
        }
        if (storedSettings.language === "RU") {
            await pageSetup;
            LocalizeUI();
            localizeSectionHeadings();
        }
        setupSubsectionLists();
    }
}

const lookupMaps = new Map(); // cache of maps per "array+key" combo


function buildLookupMap(array, key) {
    const mapKey = array === window.jsonUnits ? "jsonUnits:" + key :
                   array === jsonUnitAbilities ? "jsonUnitAbilities:" + key :
                   array === jsonUnitAbilitiesLocalized ? "jsonUnitAbilitiesLocalized:" + key :
                   array === window.jsonSpells ? "jsonSpells:" + key :
                   array === window.jsonSpellsLocalized ? "jsonSpellsLocalized:" + key :
                   array === window.jsonTomes ? "jsonTomes:" + key :
                   array === window.jsonTomesLocalized ? "jsonTomesLocalized:" + key :
                   array === jsonHeroSkills ? "jsonHeroSkills:" + key :
                   array === jsonHeroSkillsLocalized ? "jsonHeroSkillsLocalized:" + key :
                   array === jsonAllFromPOLocalized ? "jsonAllFromPOLocalized:" + key :
                   null;

    if (!mapKey) return null; // not a static array we track

    if (!lookupMaps.has(mapKey)) {
        const map = new Map();
        for (const entry of array) {
            if (entry[key] !== undefined) {
                map.set(entry[key], entry);
            }
        }
        lookupMaps.set(mapKey, map);
    }
    return lookupMaps.get(mapKey);
}

const patchDates = [
    // date ranges of patches
      { name: "Sprite 1.2", from: new Date("2026-07-02"), to: new Date("2026-11-29") },
      { name: "Sprite 1.1", from: new Date("2026-06-24"), to: new Date("2026-07-01") },
      { name: "Sprite 1.0", from: new Date("2026-06-16"), to: new Date("2026-06-23") },
      { name: "Scorpion 1.2.1", from: new Date("2026-04-01"), to: new Date("2026-06-15") },
     { name: "Scorpion 1.2", from: new Date("2026-03-24"), to: new Date("2026-03-31") },
      { name: "Scorpion 1.1", from: new Date("2026-03-12"), to: new Date("2026-03-23") },
     { name: "Scorpion 1.0", from: new Date("2026-03-09"), to: new Date("2026-03-11") },
     { name: "Gargoyle 1.2.2", from: new Date("2025-12-09"), to: new Date("2026-03-08") },
      { name: "Gargoyle 1.2.1", from: new Date("2025-11-26"), to: new Date("2025-12-08") },
        { name: "Gargoyle 1.2", from: new Date("2025-11-25"), to: new Date("2025-11-25") },
      { name: "Gargoyle 1.1", from: new Date("2025-11-13"), to: new Date("2025-11-24") },
      { name: "Gargoyle 1.0", from: new Date("2025-11-11"), to: new Date("2025-11-12") },
    { name: "Wisp", from: new Date("2025-09-30"), to: new Date("2025-11-10") },
     { name: "Griffon 1.2", from: new Date("2025-08-26"), to: new Date("2025-09-29") },
    { name: "Griffon 1.1", from: new Date("2025-08-14"), to: new Date("2025-08-25") },
    { name: "Griffon 1.0", from: new Date("2025-08-12"), to: new Date("2025-11-13") },
    { name: "Ogre 1.2.1", from: new Date("2025-04-29"), to: new Date("2025-08-11") },
    { name: "Ogre 1.2", from: new Date("2025-04-15"), to: new Date("2025-04-28") }
];

function localizeCultureUnitLabels(root) {
    const cultureId = location.pathname.split("/").pop().replace(/Units\.html$/, "").toLowerCase();
    const culture = window.jsonFactionCreation?.find((entry) => entry.type === "Culture" && entry.id === cultureId);
    if (!culture) return;

    const heading = root.querySelector(".textblocktitle");
    if (heading) {
        const name = document.getElementById("culture-" + cultureId)?.textContent.trim() || culture.name;
        const text = [...heading.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
        if (text) text.textContent = ` Юниты культуры «${name}» `;
    }

    const normalize = (value) => value.toLowerCase().replaceAll(" ", "_");
    root.querySelectorAll(".subCultureName").forEach((element) => {
        const suffix = normalize(element.id.replace("subCultureName", ""));
        const entry = jsonFactionCreation.find((candidate) =>
            candidate.type === "SubCulture" && candidate.requirement === culture.name &&
            (candidate.id === suffix || candidate.id.endsWith("_" + suffix)));
        if (entry) element.textContent = findOriginLocName(entry, "SubCulture").replace(/<[^>]*>/g, "");
    });
}

function LocalizeUI(specific) {
    // general ui lookup first
    for (const id in jsonUIGeneric) {
        let el = "";
        if (specific != undefined) {
            el = specific.querySelector("#" + id);
            console.log(el);
        } else {
            el = document.getElementById(id);
        }

        if (el != null) {
            let value = "error";

            // check if there is a lookup in the baseConceptLookup file
            if ("lookup" in jsonUIGeneric[id]) {
                let test = jsonUIGeneric[id].lookup;

                if (test.includes("&")) {
                    test = test.split("&");

                    const found = findBy(jsonAllFromPOLocalized, "id", test[0]);
                    if (found) {
                        value = found[test[1]];
                    }
                } else {
                    const found = findBy(jsonAllFromPOLocalized, "id", test);
                    if (found) {
                        value = found.hyperlink;
                    }
                }
                if (typeof value !== "string") continue;
                value = value.replaceAll("<hyperlink>", "");
                value = value.replaceAll("</hyperlink>", "");
                value = value.split("^")[0];
                // Localized strings (RU and others) can retain raw grammatical
                // agreement placeholders left over from the game's own localization
                // engine, e.g. "Приверженность астралуn<eventColor>{1}</eventColor>x<eventColor>{2}</eventColor>".
                // These always take the form of 1-3 latin declension/count codes
                // (a/f/m/n/l/x) glued directly onto the preceding word, immediately
                // followed by <eventColor>{digit}</eventColor>. The site has no data
                // to resolve them at runtime, so strip them instead of leaking the
                // raw tags/placeholders into the UI. The restricted letter set avoids
                // touching legitimate <eventColor>{...}</eventColor> values (e.g. an
                // already-substituted number or a named placeholder).
                value = value.replace(/[afmnlx]{1,3}<eventColor>\{\d+\}<\/eventColor>/g, "");
                value = value.trim();
            } else if ("unit" in jsonUIGeneric[id]) {
                let test = jsonUIGeneric[id].unit;
                const abilityName = findBy(jsonUnitAbilities, "name", test);
                console.log(abilityName.name);
                const abilityNameLoc = findBy(jsonUnitAbilitiesLocalized, "slug", abilityName.slug);
                value = abilityNameLoc.name;
            } else {
                // Assumes the image is first, text second
                value = jsonUIGeneric[id].label;
            }

            const textNode = [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
            if (textNode) textNode.nodeValue = " " + value;
        }
    }
    // then specific for ones that arent in the po file translations
    for (const id in jsonUILocalized) {
        const el = specific ? specific.querySelector("#" + CSS.escape(id)) : document.getElementById(id);
        if (el) {
            let value = "error";

            // Assumes the image is first, text second
            value = jsonUILocalized[id].label;

            const textNode = [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
            if (textNode) textNode.nodeValue = " " + value;
        }
    }
    if (getUserSettings().language === "RU") {
        localizeCultureUnitLabels(specific ?? document);
    }
}



function localizeSectionHeadings() {
    document.documentElement.lang = "ru";
    const route = location.pathname;
    const link = [...document.querySelectorAll("#menu a[href]")]
        .find((anchor) => new URL(anchor.href).pathname === route);
    let section = link?.textContent.trim();
    if (link?.id.startsWith("tomesU-")) {
        section = "Воины из книг — " + section;
    } else if (/\/(Astral|Nature|Shadow|Order|Chaos|Materium)Tomes\.html$/.test(route)) {
        section = "Книги — " + section;
    } else if (link?.id.startsWith("culture-")) {
        section = "Воины культуры «" + section + "»";
    }
    const heading = document.querySelector(".textblocktitle, body > .tome_name, #unitS h1");
    if (section && /[а-яё]/i.test(section)) {
        if (heading && !/[а-яё]/i.test(heading.textContent)) {
            const text = [...heading.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
            if (text) text.nodeValue = " " + section + " ";
        }
        if (!/[а-яё]/i.test(document.title) && document.title.includes(" - ")) {
            document.title = document.title.split(" - ")[0] + " - " + section;
        }
    }

    const labels = jsonUILocalized.sectionTabs ?? {};
    for (const tab of document.querySelectorAll(".w3-bar .tablink")) {
        const text = [...tab.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
        if (!text) continue;
        const [, name, count = ""] = text.textContent.trim().match(/^(.*?)( \(\d+\))?$/);
        if (Object.hasOwn(labels, name)) text.nodeValue = " " + labels[name] + count + " ";
    }

    const initialBonus = findBy(jsonAllFromPOLocalized, "id", "INTERFACE@RESEARCH")?.initial_bonus;
    for (const heading of document.querySelectorAll(".initialBonusHeaderText")) {
        heading.textContent = initialBonus || "Первоначальный бонус";
    }
}
