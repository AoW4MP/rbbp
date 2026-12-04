async function makeForgeTemplateRecords(lang, tr) {
    const templates = await fetchJsonShared("/rbbp/Data/GEN/ForgeTemplates.json");
    const byId = entries => new Map(entries.map(entry => [entry.resid, entry]));
    const types = byId(jsonItemForgeTypes);
    const localizedTypes = byId(jsonItemForgeTypesLocalized);
    const items = byId(jsonHeroItems);
    const localizedItems = byId(jsonHeroItemsLocalized);
    const upgrades = byId(jsonItemForgeUpgrades);
    const localizedUpgrades = byId(jsonItemForgeUpgradesLocalized);
    return templates.flatMap(template => {
        const type = types.get(template.itemType);
        if (!type) return [];
        const name = template.name[lang.toUpperCase()] || template.name.EN;
        const englishType = forgeTemplateItemType(type, type.name, (en) => en);
        const typeName = forgeTemplateItemType(type, localizedTypes.get(template.itemType)?.name || type.name, tr);
        const defaults = template.defaults ?? [];
        const effects = [...defaults, ...template.infusions].flatMap(id => {
            const data = upgrades.get(id);
            if (!data) return [];
            return [{ data, local: localizedUpgrades.get(id) || data, preselected: defaults.includes(id) }];
        });
        const upgradeNames = effects.map(({ local }) => local.name);
        const item = items.get(type.base_hero_item_resid);
        const search = [template.name.RU, template.name.EN, typeName, englishType, type.name, item?.name,
            sanitizeLocalizationMacros(localizedItems.get(type.base_hero_item_resid)?.name),
            ...upgradeNames].filter(Boolean).join(" ").toLocaleLowerCase(lang);
        return [{ template, name, typeName, item, effects, search }];
    });
}

async function renderForgeTemplates(panel, lang, tr) {
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = tr("Loading templates…", "Загружаются шаблоны…");
    panel.append(status);
    let records;
    try {
        records = await makeForgeTemplateRecords(lang, tr);
    } catch {
        status.textContent = tr("Templates could not be loaded.", "Не удалось загрузить шаблоны.");
        return;
    }

    const { records: itemTypes, slots, classNames, rulerNames } = makeForgeTypeRecords(lang, tr);
    const fitByType = new Map(itemTypes.flatMap(record => record.type.variants.map(({ resid }) => [resid, record])));
    const abilities = new Map(jsonUnitAbilitiesLocalized.map(ability => [ability.slug, ability]));
    const make = (tag, text, className) => {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        return node;
    };
    const icon = (path, size) => Object.assign(make("img"), {
        src: "/rbbp/Icons/" + path, alt: "", width: size, height: size, loading: "lazy"
    });
    const controls = make("div", "", "infusion-controls catalog-panel catalog-panel-textured");
    const label = document.createElement("label");
    const query = document.createElement("input");
    query.type = "search";
    query.placeholder = tr("Name, item type or infusion", "Название, тип предмета или усиление");
    label.append(tr("Search templates", "Поиск шаблонов"), query);
    controls.append(label);
    status.before(controls);
    const classFilter = makeForgeFilter(controls, lang, "forgeTemplateClass", tr("Class", "Класс"),
        tr("All classes", "Все классы"), classNames);
    const rulerFilter = makeForgeFilter(controls, lang, "forgeTemplateRuler", tr("Ruler type", "Тип правителя"),
        tr("Any ruler", "Любой"), rulerNames);
    const headers = [tr("Template", "Шаблон"), tr("Classes", "Классы"), tr("Rulers", "Правители"),
        tr("Abilities and infusions", "Способности и усиления")];

    const url = new URL(location.href);
    let target = records.find(({ template }) => template.id === url.searchParams.get("template"));
    const groups = new Map();
    for (const [source, title] of [
        ["quests", tr("Quests", "Задания")], ["pantheon", tr("Pantheon", "Пантеон")]
    ]) {
        const section = document.createElement("details");
        section.className = "forge-template-group";
        section.open = source === "pantheon";
        const heading = document.createElement("summary");
        const table = make("table", "", "infusion-results forge-types-results catalog-panel-textured");
        const head = table.createTHead().insertRow();
        for (const title of headers) {
            const cell = make("th", title);
            cell.scope = "col";
            head.append(cell);
        }
        const rows = table.createTBody();
        section.append(heading, table);
        panel.append(section);
        groups.set(source, { section, heading, rows, title, entries: [] });
    }

    for (const record of records) {
        const { template, name, typeName, item, effects } = record;
        const group = groups.get(template.source);
        const fit = fitByType.get(template.itemType);
        const row = group.rows.insertRow();
        row.dataset.template = template.id;
        const cells = headers.map(title => {
            const cell = row.insertCell();
            cell.dataset.label = title;
            return cell;
        });
        const identity = make("div", "", "infusion-title");
        if (item?.icon) identity.append(icon("UnitIcons/" + item.icon + ".png", 44));
        const title = make("div");
        title.append(make("strong", name), make("small", [typeName, slots[fit?.slot], fit?.grip].filter(Boolean).join(" · ")));
        identity.append(title);
        cells[0].append(identity);
        const availability = make("div", "", "forge-template-meta");
        const points = effects.reduce((sum, { data }) => sum + data.point_cost, 0);
        const source = template.source === "pantheon"
            ? tr("Unlock this template in the Pantheon", "Открыть этот шаблон в Пантеоне")
            : tr("Obtain this template as a quest reward in the current game", "Получить этот шаблон в награду за задание в текущей партии");
        availability.textContent = tr("Points occupied: ", "Занято очков: ") + points + " · " + source;
        cells[0].append(availability);
        const blocked = item?.disabled_slots?.map(({ slot_name }) =>
            slot_name === "Mount" ? tr("Mount", "Ездовое животное") : slots[slot_name] || slot_name);
        if (blocked?.length) cells[0].append(make("p", tr("Blocked slots: ", "Блокирует ячейки: ") + blocked.join(", ")));
        if (fit?.shield) cells[0].append(make("p", tr("Requires a one-handed weapon", "Требуется одноручное оружие")));
        cells[1].append(makeForgeCompatibility(fit?.classes ?? new Map(), tr("All classes", "Все классы")));
        cells[2].append(makeForgeCompatibility(fit?.rulers ?? new Map(), tr("All rulers", "Все правители"), rulerNames.size));
        const baseAbilities = fit?.abilitiesFor(item) ?? [];
        if (baseAbilities.length) {
            const base = make("div", "", "forge-types-abilities");
            base.append(make("strong", tr("Base abilities before infusions", "Базовые способности до усилений")));
            for (const ability of baseAbilities) {
                const card = GetAbilityInfo(ability);
                card.classList.add("forge-types-ability");
                for (const child of card.querySelectorAll("[id]")) child.removeAttribute("id");
                base.append(card);
            }
            cells[3].append(base);
        }

        const effectList = document.createElement("div");
        effectList.className = "forge-template-effects";
        if (effects.length) effectList.append(make("strong", tr("Template infusions", "Усиления шаблона")));
        for (const { data, local, preselected } of effects) {
            const effect = document.createElement("div");
            effect.className = "forge-template-effect";
            const header = document.createElement("div");
            header.className = "forge-template-effect-title";
            if (data.icon) {
                const icon = document.createElement("img");
                icon.src = "/rbbp/Icons/UnitIcons/" + data.icon + ".png";
                icon.alt = "";
                icon.width = 28;
                icon.height = 28;
                icon.loading = "lazy";
                header.append(icon);
            }
            const effectName = document.createElement("strong");
            effectName.textContent = local.name;
            header.append(effectName);
            if (preselected) header.append(make("small", tr("Preselected", "Предвыбрано")));
            const description = document.createElement("div");
            description.innerHTML = AddTagIconsForStatusEffects(sanitizeLocalizationMacros(local.description || ""));
            effect.append(header, description);
            for (const { slug } of data.abilities || []) {
                const ability = abilities.get(slug);
                if (ability) effect.append(GetAbilityInfo(ability));
            }
            if (data.unlock_requirements?.length) {
                const materials = document.createElement("div");
                materials.className = "forge-template-materials";
                materials.append(tr("To unlock separately:", "Для отдельного открытия:"));
                data.unlock_requirements.forEach(({ token_name, num_required }, index) => {
                    const material = document.createElement("span");
                    const name = local.unlock_requirements?.[index]?.token_name || token_name;
                    const icon = document.createElement("img");
                    icon.alt = name;
                    icon.src = "/rbbp/Icons/WorldStructures/" + token_name.toLowerCase().replaceAll(" ", "_") + ".png";
                    material.title = name;
                    material.append(String(num_required), icon);
                    materials.append(material);
                });
                effect.append(materials);
            }
            effectList.append(effect);
        }
        if (effects.length) cells[3].prepend(effectList);
        group.entries.push({ row, record, fit });
    }

    function filter() {
        const term = query.value.trim().toLocaleLowerCase(lang);
        const filtered = Boolean(term || target || classFilter.value || rulerFilter.value);
        let total = 0;
        for (const { section, heading, title, entries } of groups.values()) {
            let count = 0;
            for (const { row, record, fit } of entries) {
                const classAllowed = !classFilter.value || !fit?.classes.size || fit.classes.has(classFilter.value);
                const rulerAllowed = !rulerFilter.value || !fit?.rulers.size || fit.rulers.has(rulerFilter.value);
                const shieldAllowed = !fit?.shieldWeapons || fit.shieldWeapons.some(weapon =>
                    (!classFilter.value || weapon.classes.has(classFilter.value)) &&
                    (!rulerFilter.value || weapon.rulers.has(rulerFilter.value)));
                row.hidden = (!classAllowed || !rulerAllowed || !shieldAllowed) ||
                    (target ? record !== target : !record.search.includes(term));
                if (!row.hidden) count++;
            }
            heading.textContent = title + " (" + count + ")";
            section.hidden = filtered && !count;
            if (filtered && count) section.open = true;
            total += count;
        }
        status.textContent = total ? "" : tr("No templates match the search.", "Шаблоны не найдены.");
    }
    query.addEventListener("input", () => {
        if (target) {
            target = undefined;
            url.searchParams.delete("template");
            history.replaceState(null, "", url);
        }
        filter();
    });
    classFilter.addEventListener("change", filter);
    rulerFilter.addEventListener("change", filter);
    bindForgeDescriptionLinks(panel, tr);
    filter();
}


// The dump's name can describe a unique item or a hero origin. The type tag describes the equipment.
function forgeTemplateItemType(type, fallback, tr) {
    const tag = type.tags.find(({ tag }) => /^ItemType(?:Weapon|Armor|Jewelry|Misc)\./.test(tag))?.tag;
    const kind = tag?.split(".").at(-1);
    const labels = {
        Sword: ["Sword", "Меч"], Axe: ["Axe", "Топор"], Mace: ["Mace", "Булава"],
        Cestus: ["Cestus", "Цестус"], Bow: ["Bow", "Лук"], Greatbow: ["Greatbow", "Длинный лук"],
        Crossbow: ["Crossbow", "Арбалет"], Lance: ["Lance", "Рыцарское копьё"],
        Spear: ["Spear", "Копьё"], Pike: ["Pike", "Пика"],
        Greatsword: ["Greatsword", "Двуручный меч"], Greataxe: ["Greataxe", "Двуручный топор"],
        Greathammer: ["Greathammer", "Двуручный молот"], MagicalOrb: ["Magical Orb", "Магический шар"],
        Staff: ["Staff", "Посох"], MeleeRanged: ["Melee and ranged weapon", "Комбинированное оружие"],
        SwordPistol: ["Sword and pistol", "Меч и пистолет"], SwordStaff: ["Sword and Staff", "Меч и посох"],
        Shield: ["Shield", "Щит"], Mask: ["Mask", "Маска"], LightArmor: ["Light armor", "Лёгкий доспех"],
        HeavyArmor: ["Heavy armor", "Тяжёлый доспех"], Robe: ["Robe", "Одеяние"], Cloak: ["Cloak", "Плащ"],
        Feet: ["Footwear", "Обувь"], Greaves: ["Greaves", "Поножи"], Ring: ["Ring", "Кольцо"],
        Amulet: ["Amulet", "Амулет"], Wand: ["Wand", "Палочка"], Horn: ["Horn", "Рог"],
        Bell: ["Bell", "Колокол"], Dagger: ["Dagger", "Кинжал"], Bottle: ["Bottle", "Флакон"]
    };
    if (type.tags.some(({ tag }) => tag.endsWith(".SwordThrowingDaggerFlavor"))) {
        return tr("Sword and throwing dagger", "Меч и метательный кинжал");
    }
    return labels[kind] ? tr(...labels[kind]) : sanitizeLocalizationMacros(fallback);
}
