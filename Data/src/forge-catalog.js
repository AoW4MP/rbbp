async function makeInfusionCatalog(lang, tr) {
    const collator = new Intl.Collator(lang, { numeric: true, sensitivity: "base" });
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
    const byResid = list => new Map(list.map(item => [item.resid, item]));
    const localItems = byResid(jsonItemForgeTypesLocalized);
    const localInfusions = byResid(jsonItemForgeUpgradesLocalized);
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
                sanitizeLocalizationMacros(localItems.get(item.resid)?.name || item.name);
            const type = { key, slot: item.slot, english: swordStaff ? "Sword and Staff" : item.name, name: localized, variants: [] };
            types.set(key, type);
            names.set(localized, (names.get(localized) || 0) + 1);
        }
        const type = types.get(key);
        const base = baseItems.get(item.base_hero_item_resid);
        const localizedBase = localizedBaseItems.get(item.base_hero_item_resid);
        const icon = base?.icon;
        if (icon && !type.icon) type.icon = "UnitIcons/" + icon + ".png";
        type.variants.push({
            tags: (item.tags || []).map(({ tag }) => tag.toLowerCase()),
            names: [base?.name, sanitizeLocalizationMacros(localizedBase?.name)].filter(Boolean)
        });
    }
    const sortedTypes = [...types.values()].sort((a, b) => collator.compare(a.name, b.name));
    for (const type of sortedTypes) {
        if (names.get(type.name) > 1 && type.name !== type.english) type.name += " (" + type.english + ")";
    }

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
