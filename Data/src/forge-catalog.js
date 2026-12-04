function forgeSlotLabels(tr) {
    return {
        Primary: tr("Weapons", "Оружие"),
        Secondary: tr("Off hand", "Вторая рука"),
        Head: tr("Head", "Голова"),
        Torso: tr("Torso", "Туловище"),
        Legs: tr("Legs", "Ноги"),
        Ring: tr("Rings", "Кольца"),
        Miscellaneous: tr("Accessories", "Аксессуары")
    };
}

function getForgeItemTypes(lang, tr) {
    const collator = new Intl.Collator(lang, { numeric: true, sensitivity: "base" });
    const byResid = list => new Map(list.map(item => [item.resid, item]));
    const localItems = byResid(jsonItemForgeTypesLocalized);
    const baseItems = byResid(jsonHeroItems);
    const localizedBaseItems = byResid(jsonHeroItemsLocalized);
    const types = new Map();
    const names = new Map();
    for (const item of jsonItemForgeTypes) {
        const key = item.slot + ":" + item.name;
        if (!types.has(key)) {
            // This pair of forge templates shares a generic game label with magical weapons.
            const swordStaff = item.tags.some(({ tag }) => tag === "ItemTypeWeapon.MagicMeleeRanged.SwordStaff");
            const localized = swordStaff ? tr("Sword and Staff", "Меч и посох") :
                item.name === "Short Spear" ? tr("Short Spear", "Короткое копьё") :
                sanitizeLocalizationMacros(localItems.get(item.resid)?.name || item.name);
            const type = { key, slot: item.slot, english: swordStaff ? "Sword and Staff" : item.name, name: localized, variants: [] };
            types.set(key, type);
            names.set(localized, (names.get(localized) || 0) + 1);
        }
        const type = types.get(key);
        const base = baseItems.get(item.base_hero_item_resid);
        const localizedBase = localizedBaseItems.get(item.base_hero_item_resid);
        type.base ??= base;
        type.localizedBase ??= localizedBase;
        const icon = base?.icon;
        if (icon && !type.icon) type.icon = "UnitIcons/" + icon + ".png";
        type.variants.push({
            resid: item.resid,
            tags: (item.tags || []).map(({ tag }) => tag.toLowerCase()),
            description: item.description,
            localizedDescription: localItems.get(item.resid)?.description,
            names: [base?.name, sanitizeLocalizationMacros(localizedBase?.name)].filter(Boolean)
        });
    }
    const sortedTypes = [...types.values()].sort((a, b) => collator.compare(a.name, b.name));
    for (const type of sortedTypes) {
        if (names.get(type.name) > 1 && type.name !== type.english) type.name += " (" + type.english + ")";
    }
    return sortedTypes;
}

function makeForgeTypeRecords(lang, tr) {
    const readable = (text) => sanitizeLocalizationMacros(cleanTranslation(text ?? "") ?? "").replace(/<[^>]*>/g, "").trim();
    const slots = forgeSlotLabels(tr);
    slots.Wand = tr("Wands", "Жезлы");
    const classNames = new Map();
    const rulerNames = new Map();
    const localizedAbilities = new Map(jsonUnitAbilitiesLocalized.map(ability => [ability.slug, ability]));
    const englishAbilities = new Map(jsonUnitAbilities.map(ability => [ability.slug, ability]));
    const resolveAbility = slug => localizedAbilities.get(slug) ?? englishAbilities.get(slug);
    // The game applies these properties from the equipment, outside the base ability export.
    const piercing = resolveAbility("fire_heavy_magelocks_(item_forge)_ability_heavy_magelock_rifle_tier_i")?.modifiers?.[0];
    const carbine = resolveAbility("shoot_crossbow_(item_forge)_ability_mercantile_carbine_item_tier_1");
    const forgeAbility = slug => {
        const ability = resolveAbility(slug);
        if (ability && carbine && slug === "shoot_crossbow_(item_forge)_ability_equipment_item_carbine_base") {
            return { ...ability, name: carbine.name, icon: "0000048D00002399" };
        }
        if (ability && piercing && /^(?:fire_heavy_magelocks(?:_snap_shot)?|pistol_shot)_\(item_forge\)_ability_equipment_item_.*_base$/.test(slug)) {
            const modifiers = ability.modifiers ?? [];
            if (!modifiers.some(({ name }) => name === piercing.name)) return { ...ability, modifiers: [...modifiers, piercing] };
        }
        return ability;
    };
    const rulerLabels = {
        Champion: "Герой",
        "Elder Vampire Pureblood": "Чистокровный старший вампир"
    };
    const portraits = new Map(jsonFactionCreation
        .filter(({ type }) => type === "Class" || type === "Ruler Origin")
        .map(({ name, icon }) => [name, "FactionCreation/" + icon + ".png"]));
    portraits.set("Elder Vampire Pureblood", "FactionCreation/elder_vampire_pureblood.png");
    const damageLabels = {
        damagephysical: tr("Physical", "Физический"),
        damagefire: tr("Fire", "Огонь"),
        damagefrost: tr("Frost", "Холод"),
        damagelightning: tr("Lightning", "Молния"),
        damagespirit: tr("Spirit", "Дух"),
        damageblight: tr("Blight", "Яд")
    };
    const damageRules = jsonItemForgeUpgrades.flatMap(upgrade => {
        if (!/^equipment_upgrade__damage_channel_.+_physical$/.test(upgrade.id)) return [];
        const step = /\+(\d+) damage per Item Tier/i.exec(readable(upgrade.description));
        return step ? [{ rule: upgrade.tag_filter, step: Number(step[1]) }] : [];
    });
    const records = getForgeItemTypes(lang, tr).map(type => {
        const classes = new Map();
        for (const { name } of type.base?.hero_classes ?? []) {
            const iconTag = /^<(class[a-z]+)>/i.exec(name)?.[1];
            const localized = type.localizedBase?.hero_classes?.find(entry => entry.name.startsWith(`<${iconTag}>`));
            const key = readable(name);
            const label = { name: readable(localized?.name || name), icon: portraits.get(key) };
            classes.set(key, label);
            classNames.set(key, label);
        }
        const rulers = new Map();
        for (const [index, { name }] of (type.base?.hero_types ?? []).entries()) {
            const giant = name.endsWith(" Giant King");
            const key = giant ? "Giant King" : name;
            const caption = giant ? tr("Giant King", "Король великанов") :
                tr(name, rulerLabels[name] || readable(type.localizedBase?.hero_types?.[index]?.name || name));
            const label = { name: caption, icon: portraits.get(key) };
            rulers.set(key, label);
            rulerNames.set(key, label);
        }
        const shield = type.key === "Secondary:Shield";
        const propertySlugs = [];
        const describes = text => type.variants.every(variant => variant.description?.includes(text));
        // Some equipment properties are attached directly to the base item, outside ability_slugs.
        if (shield || describes("Grants Shield Defense")) {
            propertySlugs.push("000003e300004c8a", "000003e300004c8f");
        }
        if (describes("Grants Defense Mode: Warding")) propertySlugs.push("000003e300004c97");
        if (describes("Charge Resistance, Cavalry Slayer, and Giant Slayer")) propertySlugs.push("0000048b0000177f");
        if (type.key === "Miscellaneous:Immortality Stone") propertySlugs.push("000003e300004a40");
        const abilitiesFor = base => [...new Set([...(base?.ability_slugs ?? []).map(({ slug }) => slug), ...propertySlugs])]
            .map(forgeAbility).filter(Boolean);
        const abilities = abilitiesFor(type.base);
        const isWeapon = type.slot === "Primary";
        const twoHanded = isWeapon && type.base?.disabled_slots?.some(({ slot_name }) => slot_name === "Secondary");
        const matchesTag = (tag, inherited = false) => type.variants.some(({ tags }) => hasInfusionTag(tags, tag, inherited));
        const slot = matchesTag("itemtypemisc.wand", true) ? "Wand" : type.slot;
        const infusionKinds = [
            (isWeapon || shield || slot === "Wand") && tr("Active", "Активные"),
            slot !== "Wand" && tr("Passive", "Пассивные"),
            isWeapon && tr("Damage type", "Тип урона")
        ].filter(Boolean).join(" · ");
        const dragonClaw = matchesTag("itemtypeweapon.dragonclaw", true);
        const grip = !isWeapon ? "" : twoHanded ? tr("Two-handed", "Двуручное") :
            dragonClaw ? tr("Dragon weapon", "Драконье оружие") : tr("One-handed", "Одноручное");
        const shieldCompatible = isWeapon && !twoHanded && matchesTag("itemtypeweapon.onehanded", true);
        const damageSteps = [...new Set(damageRules.filter(({ rule }) =>
            type.variants.some(({ tags }) => matchInfusionRule(rule, tags) === true)
        ).map(({ step }) => step))];
        return { type, slot, infusionKinds, classes, rulers, abilities, abilitiesFor, grip, isWeapon, shield, shieldCompatible, damageSteps,
            dragonUsable: matchesTag("filters.dragonusable") };
    });
    const shieldWeapons = records.filter(record => record.shieldCompatible);
    for (const record of records) {
        const { type, classes, rulers, abilities, grip, shield, dragonUsable } = record;
        if (shield) {
            record.shieldWeapons = shieldWeapons.filter(weapon => !classes.size ||
                [...classes.keys()].some(heroClass => weapon.classes.has(heroClass)));
        }
        if (!rulers.size) {
            for (const [name, label] of rulerNames) {
                if (shield && !record.shieldWeapons.some(weapon => weapon.rulers.has(name))) continue;
                if (name === "Dragon Lord" && !dragonUsable) continue;
                if (name === "Eldritch Sovereign" && type.slot === "Legs") continue;
                rulers.set(name, label);
            }
        }
        record.search = [type.name, type.english, slots[record.slot], record.infusionKinds, grip, ...classes.keys(), ...rulers.keys(),
            ...[...classes.values(), ...rulers.values()].map(({ name }) => name),
            ...type.variants.flatMap(({ names }) => names),
            ...abilities.flatMap(({ name, slug }) => [name, englishAbilities.get(slug)?.name])].join(" ").toLocaleLowerCase(lang);
    }

    return { records, slots, classNames, rulerNames, englishAbilities, damageLabels };
}

function makeForgeCompatibility(values, empty, allCount) {
    const list = document.createElement("div");
    list.className = "forge-types-labels";
    if (!values.size || values.size === allCount) {
        list.textContent = empty;
        return list;
    }
    for (const { name, icon } of values.values()) {
        if (!icon) {
            const text = document.createElement("span");
            text.textContent = name;
            list.append(text);
            continue;
        }
        const button = document.createElement("button");
        button.className = "catalog-control forge-types-portrait";
        button.type = "button";
        button.setAttribute("aria-label", name);
        const image = document.createElement("img");
        image.src = "/rbbp/Icons/" + icon;
        image.alt = "";
        image.width = image.height = 26;
        image.loading = "lazy";
        button.append(image);
        addTooltipListeners(button, () => {
            const content = document.createElement("span");
            const title = document.createElement("strong");
            title.textContent = name;
            content.append(title);
            return content;
        }, undefined, false, true);
        list.append(button);
    }
    return list;
}

function makeForgeFilter(controls, lang, fieldId, heading, empty, values) {
    const make = tag => document.createElement(tag);
    const wrapper = make("div");
    wrapper.className = "infusion-select-field";
    const title = make("label");
    title.textContent = heading;
    title.id = `${fieldId}Label`;
    title.htmlFor = fieldId;
    const field = make("select");
    field.id = fieldId;
    field.setAttribute("aria-labelledby", title.id);
    field.append(new Option(empty, ""));
    for (const [key, { name }] of [...values].sort((a, b) => a[1].name.localeCompare(b[1].name, lang))) {
        field.append(new Option(name, key));
    }
    wrapper.append(title, field);
    controls.append(wrapper);
    buildCatalogSelect(field, { iconFor: key => values.get(key)?.icon });
    return field;
}

function bindForgeDescriptionLinks(table, tr) {
    const referenceKeys = new Map([
        [tr("heroes", "героем"), "GLOBAL.HeroConcept"],
        [tr("hit points", "здоровья"), "GLOBAL.HitPointConcept"],
        [tr("resistance", "сопротивлению"), "GLOBAL.ResistanceConcept"],
        [tr("status resistance", "сопротивлению эффектам"), "GLOBAL.StatusResistanceConcept"],
        [tr("turns", "ходы"), "GLOBAL.TurnConcept"],
        [tr("melee", "ближнем бою"), "GLOBAL.MeleeConcept"],
        [tr("magic", "магии"), "GLOBAL.MagicConcept"],
        [tr("critical hit chance", "шанс критического удара"), "GLOBAL.CriticalHitConcept"],
        [tr("large target", "крупную цель"), "GLOBAL.PROPERTIES.LARGE_TARGET"],
        [tr("stone walls", "каменных стенов"), "GLOBAL.UNITS.STONE_WALL"],
        [tr("crystal pillar", "кристаллический столп"), "GLOBAL.UNITS.CRYSTAL_PILLAR"],
        [tr("lava runestone", "рунный камень лавы"), "GLOBAL.UNITS.LAVA_RUNESTONE"],
        [tr("ice runestone", "рунный камень льда"), "GLOBAL.UNITS.ICE_RUNESTONE"],
        [tr("physical damage", "физический"), "GLOBAL.PhysicalDamageConcept"],
        [tr("fire damage", "огненный"), "GLOBAL.FireDamageConcept"],
        [tr("lightning damage", "электрический"), "GLOBAL.LightningDamageConcept"],
        [tr("blight damage", "ядовитый"), "GLOBAL.BlightDamageConcept"]
    ]);
    for (const link of table.querySelectorAll("hyperlink:not([data-key])")) {
        const key = referenceKeys.get(tooltipLabel(link.textContent));
        if (key) {
            link.dataset.key = key;
            link.classList.add("gameReference");
        }
    }
    HandleExtraTooltips(table);
}

function renderForgeTypes(panel, lang, tr) {
    const make = (tag, text, className) => {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text) element.textContent = text;
        return element;
    };
    const readable = (text) => sanitizeLocalizationMacros(cleanTranslation(text ?? "") ?? "").replace(/<[^>]*>/g, "").trim();
    const polearmReferences = [
        [tr("First Strike", "Первый удар"), "GLOBAL.FirstStrikeConcept"],
        [tr("Charge Resistance", "Стойкость перед натиском"), "GLOBAL.PROPERTIES.CHARGE_RESISTANCE"],
        [tr("Cavalry Slayer", "Убийца всадников"), "GLOBAL.PROPERTIES.CAVALRY_SLAYER"],
        [tr("Giant Slayer", "Убийца великанов"), "GLOBAL.PROPERTIES.GIANT_SLAYER"]
    ];
    const { records, slots, classNames, rulerNames, englishAbilities, damageLabels } = makeForgeTypeRecords(lang, tr);
    const controls = make("div", "", "infusion-controls catalog-panel catalog-panel-textured");
    panel.append(controls);
    const query = make("input");
    query.type = "search";
    query.placeholder = tr("Type or skill", "Тип или навык");
    const queryLabel = make("label", tr("Search", "Поиск"));
    queryLabel.append(query);
    controls.append(queryLabel);
    const slotIcons = { Primary: "onehanded.png", Secondary: "Shield.png", Head: "Head.png", Torso: "armor.png",
        Legs: "Legs.png", Ring: "Ring.png", Miscellaneous: "amulet.png", Wand: "Wand.png" };
    const slotChoices = new Map(Object.entries(slots).map(([key, name]) =>
        [key, { name, icon: "ItemForge/" + slotIcons[key] }]));
    const slot = makeForgeFilter(controls, lang, "forgeTypesSlot", tr("Slot", "Слот"), tr("All slots", "Все слоты"), slotChoices);
    const heroClass = makeForgeFilter(controls, lang, "forgeTypesClass", tr("Class", "Класс"), tr("All classes", "Все классы"), classNames);
    const ruler = makeForgeFilter(controls, lang, "forgeTypesRuler", tr("Ruler type", "Тип правителя"), tr("Any ruler", "Любой"), rulerNames);
    const status = make("p", "", "forge-types-status");
    status.setAttribute("role", "status");
    const damageNote = make("p", tr("Forge damage per hit before infusions. Items can be forged up to tier IV.",
        "Урон за попадание без усилений. В кузне доступны ранги I–IV."), "forge-types-damage-note");
    const table = make("table", "", "infusion-results forge-types-results catalog-panel-textured");
    const headers = [tr("Item type", "Тип предмета"), tr("Classes", "Классы"), tr("Rulers", "Правители"), tr("Default abilities and traits", "Способности и свойства по умолчанию")];
    const heading = table.createTHead().insertRow();
    for (const title of headers) {
        const cell = make("th", title);
        cell.scope = "col";
        heading.append(cell);
    }
    const body = table.createTBody();
    const icon = (path, size) => Object.assign(make("img"), {
        src: "/rbbp/Icons/" + path, alt: "", width: size, height: size, loading: "lazy"
    });
    const mountLabel = tr("Mount", "Ездовое животное");
    for (const record of records) {
        const { type, slot, infusionKinds, classes, rulers, abilities, grip, isWeapon, shield, damageSteps } = record;
        const row = record.row = body.insertRow();
        row.dataset.itemType = type.key;
        const cells = headers.map(title => {
            const cell = row.insertCell();
            cell.dataset.label = title;
            return cell;
        });
        const title = make("div", "", "infusion-title");
        if (type.icon) title.append(icon(type.icon, 36));
        const label = make("div");
        label.append(make("strong", type.name), make("small", [slots[slot], grip].filter(Boolean).join(" · ")),
            make("small", tr("Infusions: ", "Усиления: ") + infusionKinds));
        if (shield) label.append(make("small", tr("Active infusions replace the defense mode", "Активные усиления заменяют защитную стойку")));
        if (shield) label.append(make("small", tr("Requires a one-handed weapon", "Требуется одноручное оружие")));
        title.append(label);
        cells[0].append(title);
        const blocked = type.base?.disabled_slots?.map(({ slot_name }) =>
            slot_name === "Mount" ? mountLabel : slots[slot_name] || slot_name);
        const itemDescription = make("div", "", "forge-types-description");
        if (blocked?.length) {
            itemDescription.append(make("p", tr("Blocked slots", "Блокирует ячейки") + " · " + blocked.join(", ")));
        }
        const sample = type.variants[0];
        const description = sample.localizedDescription || sample.description || "";
        const itemName = readable(type.localizedBase?.name ?? type.base?.name);
        for (const paragraph of description.split(/(?:<br\s*\/?>|<\/br>)+/i)) {
            const text = readable(paragraph);
            if (!text || text === type.name || text === itemName) continue;
            const line = make("p");
            let markup = sanitizeLocalizationMacros(paragraph);
            if (abilities.some(({ slug }) => slug === "0000048b0000177f")) {
                for (const [label, key] of polearmReferences) {
                    markup = markup.replace(new RegExp(`<hyperlink>${label}</hyperlink>|${label}`, "i"),
                        match => `[hyperlink,${key}]${readable(match)}[/hyperlink]`);
                }
            }
            line.innerHTML = AddTagIconsForStatusEffects(markup);
            itemDescription.append(line);
        }
        cells[0].append(itemDescription);
        cells[1].append(makeForgeCompatibility(classes, tr("All classes", "Все классы")));
        cells[2].append(makeForgeCompatibility(rulers, tr("All rulers", "Все правители"), rulerNames.size));
        const abilityList = make("div", abilities.length ? "" : "—", "forge-types-abilities");
        for (const [index, ability] of abilities.entries()) {
            const card = "accuracy" in ability ? GetAbilityToolTip(ability) :
                CreatePassiveSlotToolTip(ability.icon, ability.name, ability.description);
            card.classList.add("forge-types-ability");
            card.dataset.ability = ability.slug;
            const abilityIcon = card.querySelector("img");
            if (abilityIcon) {
                abilityIcon.alt = "";
                abilityIcon.loading = "lazy";
            }
            if (isWeapon && ability.damage) {
                const damage = [...ability.damage.matchAll(/(\d+)\s*<(damage[a-z]+)><\/\2>/gi)]
                    .map(([, value, channel]) => ({ value: Number(value), channel: channel.toLowerCase() }));
                const base = damage.reduce((total, { value }) => total + value, 0);
                // Quick Stab has the same damage on weapons of all four tiers.
                const quickStab = englishAbilities.get(ability.slug)?.name === "Quick Stab";
                const step = quickStab ? 0 : index === 0 && damageSteps.length ? Math.min(...damageSteps) : undefined;
                if (base) {
                    const channels = [...new Set(damage.map(({ channel }) => channel))];
                    const damageLine = make("span", "", "forge-types-damage");
                    for (const channel of channels) {
                        const damageType = make("span");
                        if (damageLabels[channel]) {
                            damageType.setAttribute("role", "img");
                            damageType.setAttribute("aria-label", damageLabels[channel]);
                            damageType.title = damageLabels[channel];
                        }
                        damageType.prepend(make(channel));
                        damageLine.append(damageType);
                    }
                    const values = step === undefined ? [base] : [base, base + step, base + 2 * step, base + 3 * step];
                    damageLine.append(make("span", values.join(" – ")));
                    card.querySelector("#abilityDamage")?.replaceChildren(damageLine);
                }
            }
            for (const element of card.querySelectorAll("[id]")) element.removeAttribute("id");
            abilityList.append(card);
        }
        cells[3].append(abilityList);
    }
    panel.append(status, damageNote, table);
    bindForgeDescriptionLinks(table, tr);
    function filter() {
        const term = query.value.trim().toLocaleLowerCase(lang);
        let count = 0;
        for (const { slot: itemSlot, classes, rulers, shieldWeapons, search, row } of records) {
            const shieldAllowed = !shieldWeapons || shieldWeapons.some(weapon =>
                (!ruler.value || weapon.rulers.has(ruler.value)) &&
                (!heroClass.value || weapon.classes.has(heroClass.value)));
            row.hidden = !search.includes(term) || (slot.value && itemSlot !== slot.value) ||
                (heroClass.value && classes.size && !classes.has(heroClass.value)) ||
                (ruler.value && !rulers.has(ruler.value)) || !shieldAllowed;
            if (!row.hidden) count++;
        }
        table.hidden = count === 0;
        damageNote.hidden = count === 0;
        status.textContent = count ? tr("Found · ", "Найдено · ") + count : tr("No item types found.", "Типы предметов не найдены.");
    }
    query.addEventListener("input", filter);
    controls.addEventListener("change", filter);
    filter();
}

async function makeInfusionCatalog(lang, tr) {
    const categoryLabels = {
        Active: tr("Active", "Активное"),
        Passive: tr("Passive", "Пассивное"),
        Damage: tr("Damage", "Тип урона")
    };
    const requirements = new Map([
        ["always", { label: tr("Always available", "Доступно всегда") }],
        ["pantheon", { label: tr("Pantheon", "Пантеон"), icon: "Text/pantheon.png" }],
        ["giant", { label: tr("Giant King", "Король великанов"), icon: "FactionCreation/giant_king.png" }]
    ]);
    const sortedTypes = getForgeItemTypes(lang, tr);
    const localInfusions = new Map(jsonItemForgeUpgradesLocalized.map(item => [item.resid, item]));
    // The dump omits the forge kind. Live game categories correct the name-based fallback.
    const overlays = await fetchJsonShared("/rbbp/Data/GEN/InfusionCategories.json");
    const abilityBySlug = new Map(jsonUnitAbilitiesLocalized.map(ability => [ability.slug, ability]));
    const pantheon = new Set(pantheonList);
    const htmlText = document.createElement("template");
    const toText = html => {
        htmlText.innerHTML = html;
        return htmlText.content.textContent;
    };

    const rows = jsonItemForgeUpgrades.flatMap(infusion => {
        const local = localInfusions.get(infusion.resid) || infusion;
        const category = overlays[infusion.resid] ||
            (infusion.abilities?.length ? "Active" : infusion.name.includes(" Damage") ? "Damage" : "Passive");
        if (category === "Damage" && !infusion.unlock_requirements?.length) return [];
        const unlocks = (infusion.unlock_requirements || []).map(({ token_name, num_required }, index) => {
            if (!requirements.has(token_name)) {
                requirements.set(token_name, {
                    label: local.unlock_requirements?.[index]?.token_name || token_name,
                    icon: "WorldStructures/" + token_name.toLowerCase().replaceAll(" ", "_") + ".png"
                });
            }
            return { key: token_name, count: num_required };
        });
        if (pantheon.has(infusion.id)) unlocks.unshift({ key: "pantheon" });
        if (!unlocks.length) unlocks.push({ key: infusion.name.startsWith("Rune of ") ? "giant" : "always" });

        const compatible = [];
        for (const type of sortedTypes) {
            const variants = type.variants.flatMap(({ tags, names }) => {
                const result = matchInfusionRule(infusion.tag_filter, tags);
                return result === false ? [] : [{ tags, names, conditional: result === null }];
            });
            if (variants.length) compatible.push({ key: type.key, name: type.name, english: type.english, icon: type.icon, variants });
        }
        const description = sanitizeLocalizationMacros(local.description || "");
        const abilities = (infusion.abilities || []).map(({ slug }) => abilityBySlug.get(slug)).filter(Boolean);
        const name = sanitizeLocalizationMacros(local.name);
        const search = [name, infusion.name, toText(description),
            ...abilities.map(ability => ability.name + " " + toText(ability.description || "")),
            ...unlocks.map(({ key }) => requirements.get(key).label),
            ...compatible.flatMap(type => [type.name, type.english, ...type.variants.flatMap(variant => variant.names)])].join(" ").toLocaleLowerCase(lang);
        return [{ infusion, name, description, abilities, category, unlocks, compatible, search }];
    });

    return { rows, sortedTypes, requirements, categoryLabels };
}

function makeInfusionDescription({ description: effect, abilities }, tr) {
    const description = document.createElement("div");
    description.className = "infusion-description";
    description.innerHTML = AddTagIconsForStatusEffects(effect);
    for (const ability of abilities) description.append(GetAbilityInfo(ability));
    if (!description.textContent.trim()) description.textContent = tr("No description available.", "Описание отсутствует.");
    return description;
}

function matchInfusionRule(node, tags) {
    if (!node) return true;
    const { type, text } = parseCondition(node.condition);
    if (type === "all" || type === "any") {
        const values = (node.children || []).map(child => matchInfusionRule(child, tags));
        const determining = type === "any";
        if (values.includes(determining)) return determining;
        return values.includes(null) ? null : !determining;
    }
    if (type === "unknown") return null;
    const condition = text.toLowerCase();
    const inherited = condition.startsWith("inherited ");
    const tag = inherited ? condition.slice("inherited ".length) : condition;
    // A hero can supply archetype tags that are absent from the item template.
    if (tag.startsWith("heroskillarchetype.")) return null;
    const matches = hasInfusionTag(tags, tag, inherited);
    return type === "not" ? !matches : matches;
}

function hasInfusionTag(tags, tag, inherited) {
    return tags.some(candidate => candidate === tag || inherited && candidate.startsWith(tag + "."));
}


function matchesItemFamily(tags, key) {
    if (key === "accessories") {
        return !hasInfusionTag(tags, "itemtypemisc.wand", true) &&
            (hasInfusionTag(tags, "itemtypejewelry.amulet", true) || hasInfusionTag(tags, "itemtypemisc", true));
    }
    return hasInfusionTag(tags, key, true);
}
