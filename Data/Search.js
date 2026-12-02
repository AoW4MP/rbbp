const excludeListStructures = [
    "shadow_focus_crystal",
    "nature_focus_crystal",
    "materium_focus_crystal",
    "chaos_focus_crystal",
    "order_focus_crystal",
    "astral_focus_crystal"
];

const filterMap = {
    unitsCheck: "u",
    namesCheck: "un",
    abilityNamesCheck: "an",
    abilityDescriptionCheck: "ad",
    passivesCheck: "p",
    resistancesCheck: "r",
    spellsCheck: "s",
    siegeCheck: "sg",
    heroSkillsCheck: "hs",
    heroItemsCheck: "hi",
    ambitionsCheck: "ha",
    worldStructuresCheck: "ws",
    cityStructuresCheck: "cs",
    factionTraitCheck: "ft",
    empireTreeCheck: "et",
    artifactCheck : "ar",
    infusionsCheck: "i"
};

const input = document.getElementById("searchInput");
const result = document.getElementById("searchResult");

// unit checks
const unitsChecked = document.getElementById("unitsCheck");
const namesChecked = document.getElementById("namesCheck");
const abilityNamesChecked = document.getElementById("abilityNamesCheck");
const abilityDescriptionChecked = document.getElementById("abilityDescriptionCheck");
const passivesChecked = document.getElementById("passivesCheck");
const resistancesChecked = document.getElementById("resistancesCheck");

// rest checks
const spellsChecked = document.getElementById("spellsCheck");
const siegeChecked = document.getElementById("siegeCheck");
const artifactChecked = document.getElementById("artifactCheck");
const empireTreeChecked = document.getElementById("empireTreeCheck");
const heroSkillChecked = document.getElementById("heroSkillsCheck");
const factionTraitsChecked = document.getElementById("factionTraitCheck");
const heroItemsChecked = document.getElementById("heroItemsCheck");
const worldStructuresChecked = document.getElementById("worldStructuresCheck");
const cityStructuresChecked = document.getElementById("cityStructuresCheck");
const ambitionsChecked = document.getElementById("ambitionsCheck");
const infusionsChecked = document.getElementById("infusionsCheck");

const deprecatedCheckList = ["000003e300005fe2", "000003e300005fe5", "000003e300005fe7", "000003e300005fe6"];
const invalidUnitCheckList = ["fracture", "townsman"];

const searchLabels = {
    title: ["Search", "Поиск"], query: ["Search the wiki", "Поиск по вики"], submit: ["Search", "Найти"],
    dlc: ["Show all entries from a DLC", "Показать все записи дополнения"],
    filters: ["Search filters", "Фильтры поиска"], toggle: ["Select all", "Выбрать всё"],
    unitFilters: ["Unit filters", "Фильтры юнитов"], units: ["Units", "Юниты"],
    names: ["Unit name", "Название юнита"], abilityNames: ["Ability names", "Названия способностей"],
    abilityDescription: ["Ability descriptions and modifiers", "Описания и модификаторы способностей"],
    passives: ["Passives and types", "Пассивные способности и типы"], resistances: ["Resistances", "Сопротивления"],
    spells: ["Spells", "Заклинания"], siege: ["Siege Projects", "Осадные проекты"],
    skills: ["Hero Skills", "Навыки героев"], items: ["Hero Equipment", "Снаряжение героев"],
    forge: ["Item Forge", "Кузня"], infusions: ["Forge Infusions", "Усиления кузни"],
    templates: ["Forge Templates", "Шаблоны кузни"], ambitions: ["Hero Ambitions", "Амбиции героев"],
    world: ["World Structures", "Мировые сооружения"], artifacts: ["Artifacts", "Артефакты"],
    relics: ["Artifacts and Secret Spells", "Артефакты и тайные заклинания"],
    structures: ["City Structures and SPIs", "Городские постройки и ОУП"],
    traits: ["Faction Traits", "Особенности фракции"], empire: ["Empire Tree", "Древо империи"],
    categories: ["Result categories", "Категории результатов"],
    searching: ["Searching…", "Идёт поиск…"], found: ["Results", "Найдено"],
    empty: ["No results found.", "Ничего не найдено."],
    partial: ["Some categories could not be loaded.", "Не удалось загрузить некоторые категории."],
    open: ["Open in Faction Traits", "Открыть в особенностях фракции"],
    Culture: ["Culture", "Культура"], SubCulture: ["Subculture", "Подкультура"],
    "Ruler Origin": ["Ruler", "Правитель"], SubType: ["Ruler subtype", "Подтип правителя"],
    SubSociety: ["Prophecy variant", "Вариант пророчества"]
};

const searchDlcLabels = {
    PRIMALFURY: "tomesU-pf", GIANTKINGS: "tomesU-gk", ARCHONPROPHECY: "tomesU-ap",
    THRONESOFBLOOD: "tomesU-tob", SECRETSOFTHEARCHMAGES: "tomesU-sota", SILVERSEAS: "tomesU-ss"
};

const searchLanguage = wikiLanguage === "RU" ? "ru" : "en";
const searchText = (en, ru) => searchLanguage === "ru" ? ru : en;
const searchLabel = (key) => searchText(...searchLabels[key]);
let searchRequest = 0;
let selectedSearchCategory;
let searchInfusionCatalog;
let searchTemplateCatalog;
let searchSkillCatalog;
let searchFactionCatalog;

function initializeWikiSearch() {
    const form = document.getElementById("wikiSearchForm");
    const main = form.closest("main");
    document.title = "AoW4 RbbP - " + searchLabel("title");
    main.querySelectorAll("[data-search-text]").forEach(element => {
        element.textContent = searchLabel(element.dataset.searchText);
    });
    for (const label of main.querySelectorAll("[data-search-icon]")) {
        const source = document.getElementById(label.dataset.searchIcon)?.querySelector("img[src]");
        if (!source) continue;
        const icon = document.createElement("img");
        icon.className = "search-category-icon";
        icon.src = source.src;
        icon.alt = "";
        icon.width = icon.height = 20;
        label.before(icon);
    }
    document.getElementById("buttonHolder").setAttribute("aria-label", searchLabel("categories"));
    main.classList.add("wiki-language-ready");
    main.setAttribute("aria-busy", "false");

    document.getElementById("searchFilters").open = matchMedia("(min-width: 641px)").matches;
    const all = document.getElementById("toggleAllCheck");
    const unitFilters = document.getElementById("unitSubFilters");
    const filters = [...form.querySelectorAll('input[name="checkToggle"]')];
    const updateFilters = () => {
        unitFilters.disabled = !unitsChecked.checked;
        all.checked = filters.filter((filter) => filter !== resistancesChecked).every((filter) => filter.checked);
    };
    all.addEventListener("change", () => {
        for (const filter of filters) filter.checked = all.checked;
        updateFilters();
    });
    form.addEventListener("change", updateFilters);
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        void searchData();
    });
    const dlcRow = document.getElementById("dlcButtonRow");
    for (const [key, dlc] of Object.entries(dlcMap)) {
        const name = dlc.text.replace(/^Part of the | DLC$/g, "");
        const localizedName = jsonUILocalized[searchDlcLabels[key]]?.label || name;
        const button = document.createElement("button");
        button.type = "button";
        button.id = key;
        button.className = "catalog-control search-dlc-button";
        button.title = button.ariaLabel = searchText(name + " DLC", "Дополнение «" + localizedName + "»");
        const icon = document.createElement("img");
        icon.src = dlc.src;
        icon.alt = "";
        button.append(icon);
        button.addEventListener("click", () => {
            input.value = key;
            void searchData();
        });
        dlcRow.append(button);
    }

    const params = new URLSearchParams(location.search.replace(/&amp;/g, "&"));
    if (params.has("f")) {
        const active = params.get("f").split(",");
        for (const [id, code] of Object.entries(filterMap)) {
            document.getElementById(id).checked = active.includes(code);
        }
    }
    updateFilters();
    input.value = params.get("q") ?? params.get("u") ?? "";
    if (input.value) void searchData();
}

async function searchData() {
    const request = ++searchRequest;
    const query = input.value.trim();
    const keyword = query.split("+", 1)[0].trim().toUpperCase();
    const params = new URLSearchParams({ q: query, f: Object.entries(filterMap)
        .filter(([id]) => document.getElementById(id).checked).map(([, code]) => code).join(",") });
    history.replaceState(null, "", location.pathname + "?" + params);
    for (const button of document.getElementById("dlcButtonRow").children) {
        button.setAttribute("aria-pressed", String(button.id === keyword));
    }
    const layout = document.getElementById("searchLayout");
    const nav = document.getElementById("buttonHolder");
    const content = document.getElementById("dataHolder");
    layout.hidden = true;
    nav.replaceChildren();
    content.replaceChildren();
    closeTooltips();
    if (!keyword) {
        result.textContent = "";
        return;
    }
    result.textContent = searchLabel("searching");
    const categories = await searchAll(keyword);
    if (request !== searchRequest) return;
    const count = categories.matches.reduce((total, [, , list]) => total + list.length, 0);
    result.textContent = (count ? searchLabel("found") + " · " + count : searchLabel("empty")) +
        (categories.failed ? " " + searchLabel("partial") : "");
    if (!count) return;
    layout.hidden = false;
    await renderSearchResults(categories.matches);
}

function isInArray(array, search) {
    return array.indexOf(search) >= 0;
}

function depCheckResID(resid) {
    let unitEN = findBy(jsonUnits, "resid", resid);
    if (invalidUnitCheckList.includes(unitEN.id)) {
        return true;
    }
    let unit = findBy(jsonUnitsLocalized, "resid", resid);
    if (unit != undefined) {
        for (let l = 0; l < unit.primary_passives.length; l++) {
            if (deprecatedCheckList.includes(unit.primary_passives[l].slug)) {
                return true;
            }
        }
    }
    return false;
}



function DLCCheck(fieldToSearch) {
    return Object.hasOwn(dlcMap, fieldToSearch.toUpperCase());
}

function DLCAdd(jsonLookup, DLC, type, toArray, depCheck = false) {
    const results = new Set();
    for (const unit of jsonLookup) {
        if ("DLC" in unit) {
            if (unit.DLC.indexOf(DLC) != -1) {
                if (depCheck == true) {
                    if (!depCheckResID(unit.resid)) {
                        if (type == null) {
                            results.add(unit);
                        } else {
                            results.add(unit[type]);
                        }
                    }
                } else {
                    if (type == null) {
                        results.add(unit);
                    } else {
                        results.add(unit[type]);
                    }
                }
            }
        }
    }
    //  console.log(results);
    if (toArray) {
        return Array.from(results);
    } else {
        return results;
    }
}

function returnUnitList(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.toLowerCase();
    const results = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonUnits, fieldToSearch, "id", false, true);
    }

    // --- Name-based search ---

    for (const unit of jsonUnitsLocalized) {
        const enUnit = findBy(jsonUnits, "resid", unit.resid);
        if (namesChecked.checked) {
            if (unit.name.toLowerCase().includes(search) && !depCheckResID(unit.resid)) {
                let entry;

                if (unit.sub_culture_name && !architectCultureUnits.includes(enUnit.id)) {
                    entry = `${enUnit.id},${enUnit.sub_culture_name}`;
                } else {
                    entry = enUnit.id;
                }
                results.add(entry);
            }
        }

        if (resistancesChecked.checked) {
            if (Array.isArray(unit.resistances)) {
                for (const resistance of unit.resistances) {
                    if (
                        resistance.slug.toLowerCase().replaceAll("_", " ").includes(search) &&
                        !depCheckResID(unit.resid)
                    ) {
                        let entry;
                        if (unit.sub_culture_name && !architectCultureUnits.includes(enUnit.id)) {
                            entry = `${enUnit.id},${enUnit.sub_culture_name}`;
                        } else {
                            entry = enUnit.id;
                        }
                        results.add(entry);
                    }
                }
            }
        }
    }
    return results;
}

function returnEmpireTreeList(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonEmpire, fieldToSearch, "id", true);
    }

    for (const spell of jsonEmpireLocalized) {
        const name = spell.name?.toUpperCase() || "";
        const description = Sanitize(spell.description || "").toUpperCase();

        if (name.includes(search) || description.includes(search)) {
            const spellEN = findBy(jsonEmpire, "icon", spell.icon);
            results.add(spellEN.id);
        }
    }

    return Array.from(results);
}

function returnSpellList(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonSpells, fieldToSearch, "id", true);
    }

    for (const spell of jsonSpellsLocalized) {
        const name = spell.name?.toUpperCase() || "";
        const description = Sanitize(spell.description || "").toUpperCase();

        if (name.includes(search) || description.includes(search)) {
            const spellEN = findBy(jsonSpells, "resid", spell.resid);
            results.add(spellEN.id);
        }
    }

    return Array.from(results);
}

function returnArtifactsList(fieldsToSearch){
      if (!fieldsToSearch) return [];

    const search = fieldsToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldsToSearch)) {
        return DLCAdd(jsonRelics, fieldsToSearch, null, true);
    }

    for (const trait of jsonRelics) {
        const name = trait.name?.toUpperCase() || "";
        const description = Sanitize(trait.description || "").toUpperCase();

        if (name.includes(search) || description.includes(search)) {
           // const traitEN = findBy(jsonHeroAmbitions, "icon", trait.icon);
            results.add(trait);
        }
    }

    return Array.from(results);
}

function returnAmbitionsList(fieldsToSearch) {
    if (!fieldsToSearch) return [];

    const search = fieldsToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldsToSearch)) {
        return DLCAdd(jsonHeroAmbitions, fieldsToSearch, null, true);
    }

    for (const trait of jsonHeroAmbitionsLocalized) {
        const name = trait.name?.toUpperCase() || "";
        const description = Sanitize(trait.description || "").toUpperCase();

        if (name.includes(search) || description.includes(search)) {
            const traitEN = findBy(jsonHeroAmbitions, "icon", trait.icon);
            results.add(traitEN);
        }
    }

    return Array.from(results);
}

function returnLocList(fieldsToSearch) {
    if (!fieldsToSearch) return [];

    const search = fieldsToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldsToSearch)) {
        return [];
    }

    for (const entry of jsonAllFromPOLocalized) {
        const name = entry.name?.toUpperCase() || "";
        const description = Sanitize(entry.description || "").toUpperCase();

        if (name.includes(search) || description.includes(search)) {
            // const traitEN = findBy(jsonHeroAmbitions, "icon", trait.icon);
            results.add(entry);
        }
    }

    return Array.from(results);
}

function returnEquipList(fieldToSearch, listofAllMatchingUnitAbilities) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
   
    const resultsSet = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonHeroItems, fieldToSearch, null, true);
    }

    // Collect abilities matching the search
    
    
   
    // Match items with those abilities

    for (const item of jsonHeroItemsLocalized) {
        if (item.ability_slugs?.some((a) => listofAllMatchingUnitAbilities.has(a.slug))) {
            const itemEN = findBy(jsonHeroItems, "resid", item.resid);

            resultsSet.add(itemEN);
            continue; // skip description/name check if already matched
        }

        const matches = (text) => text && Sanitize(text).toUpperCase().includes(search);

        if (matches(item.description) || matches(item.name)) {
            const itemEN = findBy(jsonHeroItems, "resid", item.resid);

            resultsSet.add(itemEN);
        }
    }

    return Array.from(resultsSet);
}

function returnSiegeProj(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonSiegeProjects, fieldToSearch, "id", true);
    }

    for (const spell of jsonSiegeProjectsLocalized) {
        const name = spell.name?.toUpperCase() || "";
        const description = Sanitize(spell.description || "").toUpperCase();

        if (name.includes(search) || description.includes(search)) {
            const siegeEN = findBy(jsonSiegeProjects, "resid", spell.resid);

            results.add(siegeEN.id);
        }
    }

    return Array.from(results);
}

function Sanitize(string) {
    string = string.replaceAll("<hyperlink>", "");
    string = string.replaceAll("</hyperlink>", "");
    return string;
}

function returnWorldStructure(fieldToSearch, locToCheck) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonWorldStructures, fieldToSearch, "id", true);
    }

    for (const entry of jsonWorldStructures) {
        const name = entry.name?.toUpperCase() || "";
        const description = Sanitize(entry.description || "").toUpperCase();

        if ("extraLookup" in entry) {
            const exists = locToCheck.some((e) => e.id === entry.extraLookup);

            if (exists) {
                results.add(entry.id);
            }
        }

        if (name.includes(search) || description.includes(search)) {
            results.add(entry.id);
        }
    }

    return Array.from(results);
}

function returnStructure(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();
    const excludeSet = new Set(excludeListStructures);

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonStructureUpgrades, fieldToSearch, "id", true);
    }

    const checkAndAdd = (struct, text) => {
        if (text && text.toUpperCase().includes(search) && !excludeSet.has(struct.id)) {
            const structEN = findBy(jsonStructureUpgrades, "resid", struct.resid);

            results.add(structEN.id);
        }
    };

    for (const struct of jsonStructureUpgradesLocalized) {
        // Name check
        checkAndAdd(struct, struct.name);
        checkAndAdd(struct, Sanitize(struct.description || ""));
        checkAndAdd(struct, Sanitize(struct.prediction_description || ""));
    }
    return Array.from(results);
}

function makeSearchFactionCatalog() {
    const { traits, sections, prophecies, variants } = getFactionTraitCatalog();
    const encyclopedia = new Map(jsonAllFromPOLocalized.map(entry => [entry.id, entry]));
    const english = new Map(jsonAllFromPO.map(entry => [entry.id, entry]));
    const directLinks = new Map();
    const linkToCatalog = (id, type, view) => {
        const params = new URLSearchParams({ type, trait: id });
        if (view) params.set("view", view);
        directLinks.set(id, "FactionCreation.html?" + params);
    };
    for (const [type, ids] of [...sections, ["Society Traits", prophecies]]) {
        for (const id of ids) {
            const view = prophecies.includes(id) ? "prophecies" : "";
            linkToCatalog(id, type, view);
            for (const variant of variants.get(id) ?? []) linkToCatalog(variant.id, type, view);
        }
    }
    const fields = (trait) => [trait.name, trait.description, trait.lore_description,
        ...(trait.effect_descriptions ?? []).map(effect => effect.name),
        ...(trait.starting_bonuses ?? []).map(bonus => bonus.description)];
    return [...traits.values()].map(trait => {
        const translated = trait.icon && findBy(jsonFactionCreation2Localized, "icon", trait.icon);
        const lookups = [trait.extraLookup, trait.extraLookup2, trait.objective];
        const namesAndDescriptions = lookups.flatMap(key => [encyclopedia.get(key), english.get(key)]
            .flatMap(entry => Object.values(entry ?? {}).filter(value => typeof value === "string")));
        return {
            trait, href: directLinks.get(trait.id),
            search: [trait.id.replaceAll("_", " "), ...fields(trait), ...(translated ? fields(translated) : []),
                ...namesAndDescriptions].map(skillListSearchText)
        };
    });
}

async function searchAll(keyword) {
    const dlc = DLCCheck(keyword);
    const term = keyword.replaceAll("_", " ").toLocaleLowerCase(searchLanguage);
    const normalized = skillListSearchText(term);
    const abilities = dlc || !(unitsChecked.checked || heroItemsChecked.checked || infusionsChecked.checked)
        ? new Set() : GetAllMatchingAbilities(keyword);
    const units = unitsChecked.checked ? [...returnAbilitiesUnits(keyword, returnUnitList(keyword), abilities)].sort() : [];
    const faction = factionTraitsChecked.checked ? (searchFactionCatalog ??= makeSearchFactionCatalog()).filter(record =>
        dlc ? record.trait.DLC?.includes(keyword) : normalized && record.search.some(text => text.includes(normalized))) : [];
    const localSkillText = labels => searchText(...labels);
    const skillLabel = key => localSkillText(skillListText[key]);
    const words = normalized.split(" ").filter(Boolean);
    const skillMatches = heroSkillChecked.checked ?
        (searchSkillCatalog ??= makeSkillCatalogRecords(localSkillText, skillLabel)).filter(record =>
            dlc ? (record.dragonVariants ?? [record]).some(({ skill }) => skill.DLC?.includes(keyword)) :
                words.length && skillCatalogMatchesSearch(record, words)) : [];
    if (!dlc && skillMatches.length > 1) {
        // Rank name and dragon subtype matches ahead of skills that mention them in their prerequisites.
        const rank = ({ name, dragon }) => {
            const heading = skillListSearchText(name);
            if (heading.includes(normalized)) return 0;
            const variant = heading + " " + skillListSearchText(dragon?.baseName);
            return words.every(word => variant.includes(word)) ? 1 : 2;
        };
        skillMatches.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, searchLanguage));
    }
    const spells = spellsChecked.checked ? returnSpellList(keyword) : [];
    const sieges = siegeChecked.checked ? returnSiegeProj(keyword) : [];
    const structures = cityStructuresChecked.checked ? returnStructure(keyword) : [];
    const world = worldStructuresChecked.checked ? returnWorldStructure(keyword, returnLocList(keyword)) : [];
    const items = heroItemsChecked.checked ? returnEquipList(keyword, abilities) : [];
    const empire = empireTreeChecked.checked ? returnEmpireTreeList(keyword) : [];
    const relics = artifactChecked.checked ? returnArtifactsList(keyword) : [];
    const ambitions = ambitionsChecked.checked ? returnAmbitionsList(keyword) : [];
    const forge = infusionsChecked.checked ? await Promise.allSettled([
        searchInfusionCatalog ??= makeInfusionCatalog(searchLanguage, searchText).catch(error => {
            searchInfusionCatalog = undefined;
            throw error;
        }),
        searchTemplateCatalog ??= makeForgeTemplateRecords(searchLanguage, searchText).catch(error => {
            searchTemplateCatalog = undefined;
            throw error;
        })
    ]) : [];
    for (const data of forge) {
        if (data.status === "rejected") console.error("Search forge data:", data.reason);
    }
    const infusions = forge[0]?.value?.rows.filter(({ infusion, search }) => dlc ? infusion.DLC?.includes(keyword) :
        search.includes(term) || infusion.abilities?.some(({ slug }) => abilities.has(slug))) ?? [];
    const templates = forge[1]?.value?.filter(({ template, search }) =>
        dlc ? template.DLC?.includes(keyword) : search.includes(term)) ?? [];
    return {
        failed: forge.some(data => data.status === "rejected"),
        matches: [
            ["units", renderSearchUnits, units],
            ["spells", showSpellFromList, spells],
            ["siege", showSiegeProjects, sieges],
            ["structures", showStructures, structures],
            ["world", showWorldStructures, world],
            ["skills", renderSearchCards(record => renderSearchSkill(record, skillLabel)), skillMatches],
            ["items", showItemFromList, items],
            ["infusions", renderSearchCards(record => renderSearchInfusion(record, forge[0].value.categoryLabels)), infusions],
            ["templates", renderSearchCards(renderSearchTemplate), templates],
            ["empire", showEmpireTrees, empire],
            ["relics", showRelicsFromList, relics],
            ["traits", renderSearchCards(renderSearchTrait), faction],
            ["ambitions", showHeroTraitFromList, ambitions]
        ].filter(([, , records]) => records.length)
    };
}

async function renderSearchResults(categories) {
    const nav = document.getElementById("buttonHolder");
    const content = document.getElementById("dataHolder");
    const tabs = [];
    for (const [key, render, records] of categories) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "catalog-control search-category";
        button.dataset.searchCategory = key;
        button.id = "search-category-" + key;
        const count = document.createElement("span");
        count.className = "search-category-count";
        count.textContent = records.length;
        button.append(searchLabel(key), count);
        const panel = document.createElement("section");
        panel.id = "search-" + key;
        panel.setAttribute("aria-labelledby", button.id);
        button.setAttribute("aria-controls", panel.id);
        nav.append(button);
        content.append(panel);
        let rendered = false;
        const select = async () => {
            selectedSearchCategory = key;
            for (const tab of tabs) {
                const selected = tab.button === button;
                tab.button.setAttribute("aria-pressed", String(selected));
                tab.panel.hidden = !selected;
            }
            const unitList = document.getElementById("search-unit-list");
            if (unitList) unitList.hidden = key !== "units";
            if (rendered) return;
            rendered = true;
            await render(records, panel.id);
            if (panel.isConnected) {
                await SetLevelUpStuff(panel);
                HandleExtraTooltips(panel);
            }
        };
        button.addEventListener("click", () => void select());
        tabs.push({ key, button, panel, select });
    }
    await (tabs.find(({ key }) => key === selectedSearchCategory) ?? tabs[0]).select();
}

function renderSearchUnits(list, panelId) {
    const panel = document.getElementById(panelId);
    panel.classList.add("search-unit-panel");
    const unitList = document.createElement("div");
    unitList.id = "search-unit-list";
    unitList.className = "search-unit-results";
    document.getElementById("search-category-units").after(unitList);
    SetButtonsAndDivs(list, unitList.id, "searchUnit", panelId);
    panel.removeAttribute("style");
    for (const unit of panel.children) unit.removeAttribute("style");
    for (const button of unitList.children) button.classList.add("catalog-control");
    const showAll = unitList.firstElementChild;
    showAll.removeAttribute("onclick");
    showAll.textContent = showAll.getAttribute("aria-label");
    showAll.addEventListener("click", () => {
        for (const button of unitList.children) {
            button.classList.remove("w3-red");
            button.setAttribute("aria-pressed", String(button === showAll));
        }
        for (const unit of panel.children) unit.style.display = "block";
    });
    unitList.children[1]?.click();
}

function renderSearchCards(render) {
    return (records, panelId) => document.getElementById(panelId).append(...records.map(render));
}

function makeSearchCard(name, href, icon, meta) {
    const card = document.createElement("article");
    card.className = "search-result-card catalog-panel";
    const heading = document.createElement("h2");
    heading.className = "search-result-heading";
    if (icon) {
        const image = makeSkillIcon("UnitIcons/" + icon + ".png", 36);
        image.loading = "lazy";
        image.addEventListener("error", () => image.remove(), { once: true });
        heading.append(image);
    }
    const title = document.createElement("a");
    title.href = href;
    title.textContent = name;
    heading.append(title);
    const subtitle = document.createElement("p");
    subtitle.className = "search-result-meta";
    subtitle.textContent = meta;
    card.append(heading, subtitle);
    return card;
}

function renderSearchInfusion(record, categories) {
    const { infusion, name, category } = record;
    const card = makeSearchCard(name, "Infusions.html?infusion=" + encodeURIComponent(infusion.resid), infusion.icon,
        categories[category] + " · " + infusion.point_cost + searchText(" pts", " очк."));
    card.append(makeInfusionDescription(record, searchText));
    return card;
}

function renderSearchTemplate({ template, name, typeName, item, effects }) {
    const href = "Infusions.html?" + new URLSearchParams({ view: "templates", template: template.id });
    const source = template.source === "pantheon" ? searchText("Pantheon", "Пантеон") : searchText("Quest reward", "Награда за задание");
    const card = makeSearchCard(name, href, item?.icon, typeName + " · " + source);
    const upgrades = document.createElement("div");
    upgrades.textContent = effects.map(({ local }) => local.name).join(" · ");
    card.append(upgrades);
    return card;
}

function renderSearchTrait({ trait, href }) {
    const card = document.createElement("article");
    card.className = "search-result-card catalog-panel";
    card.dataset.trait = trait.id;
    const details = spell_card_template.content.firstElementChild.cloneNode(true);
    showTrait(trait.id, details);
    const kind = searchLabels[trait.type];
    if (kind) {
        const meta = document.createElement("p");
        meta.className = "search-result-meta";
        meta.textContent = searchText(...kind);
        card.append(meta);
    }
    card.append(details);
    if (href) {
        const link = document.createElement("a");
        link.className = "search-trait-link";
        link.href = href;
        link.textContent = searchLabel("open");
        card.append(link);
    }
    return card;
}

function renderSearchSkill(record, label) {
    const { skill, name, variant, sourceName, types, rulers, grantedBy, abilities } = record;
    const params = new URLSearchParams({ resid: skill.resid });
    if (grantedBy) params.set("ability", abilities[0].slug);
    const kinds = [...types].map(type => label(type === "affinity" ? "affinitySkill" : type));
    const source = variant || (record.sourceKey === "affinity" ? "" : sourceName);
    const meta = [source, ...kinds].filter(Boolean).join(" · ");
    const icon = grantedBy ? abilities[0].icon : skill.icon || abilities[0]?.icon;
    const card = makeSearchCard(name, "HeroSkillsList.html?" + params, icon, meta);
    if (types.has("affinity")) {
        const availability = document.createElement("p");
        availability.className = "search-result-meta";
        availability.textContent = rulers.length
            ? label("availableTo") + " · " + rulers.map(({ name }) => name).join(", ")
            : label("noRulers");
        card.append(availability);
    }
    const description = document.createElement("div");
    description.className = "hero-skill-content";
    appendSkillCatalogDescription(description, record, label);
    if (grantedBy) {
        const source = document.createElement("p");
        source.className = "hero-skill-notes";
        source.append(label("grantedBy") + " · ", makeSkillRecordTrigger(grantedBy, grantedBy.name, label));
        description.prepend(source);
    } else {
        appendSkillCatalogUnlocks(description, record, label);
    }
    card.append(description);
    return card;
}

function GetAllMatchingAbilities(fieldToSearch) {
    let abilitiesList = new Set();
    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();

    for (const ability of jsonUnitAbilitiesLocalized) {
        const matches = (text) => text && text.toUpperCase().includes(search);

        if (abilityNamesChecked.checked && matches(ability.name)) {
            abilitiesList.add(ability.slug);
        }
        if (abilityDescriptionChecked.checked && matches(ability.description)) {
            abilitiesList.add(ability.slug);
        }

        if (abilityDescriptionChecked.checked && Array.isArray(ability.modifiers)) {
            for (const mod of ability.modifiers) {
                if (matches(mod.description) || matches(mod.name)) {
                    abilitiesList.add(ability.slug);
                    break; // stop early if already matched
                }
            }
        }
    }
    return abilitiesList;
}

function returnAbilitiesUnits(fieldToSearch, unitSetToCheckTo, allMatchedAbilitiesList) {
    let returnList = new Set();
    for (const slug of allMatchedAbilitiesList) {
        findUnitWithAbility(slug, returnList);
    }

    for (const unit of returnList) {
        unitSetToCheckTo.add(unit);
    }

    return unitSetToCheckTo;
}

function searchArray(keyword, arraytosearch, listToPushTo, index) {
    var j = 0;
    for (j in arraytosearch) {
        if ("slug" in arraytosearch[j]) {
            textvalue = arraytosearch[j].slug;
            if (textvalue.toUpperCase().indexOf(keyword) > -1) {
                // if (listToPushTo.length >= 1) {

                if ("sub_culture_name" in jsonUnitsLocalized[index]) {
                    // not architects
                    if (jsonUnitsLocalized[index].culture_name == "Architect") {
                        // skip
                        newEntry = jsonUnitsLocalized[index].id;
                    } else {
                        newEntry = jsonUnitsLocalized[index].id + "," + jsonUnitsLocalized[index].sub_culture_name;
                    }
                } else {
                    newEntry = jsonUnitsLocalized[index].id;
                }
                listToPushTo.push(newEntry);
            }
        }
    }
}

function findUnitWithAbility(ability, results) {
    for (const unit of jsonUnitsLocalized) {
        const enUnit = findBy(jsonUnits, "resid", unit.resid);
        const checkSources = [
            ...(unit.abilities || []),
            ...(passivesChecked.checked ? unit.primary_passives || [] : []),
            ...(passivesChecked.checked ? unit.secondary_passives || [] : [])
        ];

        if (checkSources.some((source) => source.slug === ability) && !depCheckResID(unit.resid)) {
            const entry =
                unit.sub_culture_name && !architectCultureUnits.includes(enUnit.id)
                    ? `${enUnit.id},${enUnit.sub_culture_name}`
                    : enUnit.id;

            results.add(entry);
        }
    }
}
