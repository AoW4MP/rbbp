searchParams = new URLSearchParams(window.location.search);
searchKeyword = searchParams.get("u");

var rulerOrigin = "Champion";
var rulerClass = "Warrior";
var rulerSubType = "OrderDragon";
let currentSelectedSkillsArray = [];
var currentsignatureSelectionsArray = [];
const heroMaxLevel = 20;
const heroSignatureLevels = [4, 8, 12, 16];
let heroBonusSkillPoints = 0;
let heroBonusPurchases = new Set();

const heroStartingSkills = {
    Champion: 4273492481388,
    Wizard: 5111011084976,
    Dragon: 4273492487240,
    Eldritch: 5046586576674,
    GiantFire: 5046586578740,
    GiantFrost: 5046586582508,
    GiantStorm: 5046586578726,
    GiantRock: 5046586578733
};

const exclusionListElementalistDisplines = [5222680233915, 5222680233899, 5222680233884, 5222680233875];
const exclusionListElementalistFinalSkills = [5222680234221, 5222680234241, 5222680234248, 5222680234256];

var signature1 = "";
var signature2 = "";
var signature3 = "";
var signature4 = "";

var listOfWarriorWeaponTypes = ["Great Weapon", "One Handed Weapon", "Shield", "Fist Weapon", "Polearm Weapon"];
var listOfDefenderWeaponTypes = ["One Handed Weapon", "Shield", "Fist Weapon", "Polearm Weapon"];
var listOfMageWeaponTypes = ["Magic Orb Weapon", "Magic Staff Weapon", "Eldritch Relic Weapon"];
var listOfRitualistWeaponTypes = ["Magic Orb Weapon", "Magic Staff Weapon", "Eldritch Relic Weapon"];
var listOfRangerWeaponTypes = ["Ranged Weapon", "Skirmisher Weapon"];

var astralDragon = 4995046967543;
var chaosDragon = 4995046967544;
var materiumDragon = 4995046967545;
var natureDragon = 4995046967546;
var orderDragon = 4995046967547;
var shadowDragon = 4995046967548;

// Function to convert a number to hexadecimal
function decimalToHex(decimal) {
    return decimal.toString(16);
}

// Function to convert a hexadecimal string to a number
function hexToDecimal(hex) {
    return parseInt(hex, 16);
}

function TestLoad(code) {
    LookupCode(code);
}

function LookUpHeroTableData(lookUpId) {
    for (let index = 0; index < jsonBuilderHeroLookUp.length; index++) {
        if (jsonBuilderHeroLookUp[index].resid == lookUpId) {
            return index;
        }
    }
}

function GetQuickLinkHero() {
    var code = "";
    // 0 origin

    // if no formtraits
    if (rulerOrigin == "Dragon" || rulerOrigin == "Giant") {
        code += rulerOrigin + ":" + rulerSubType + ",";
    } else {
        code += rulerOrigin + ",";
    }

    // 1 class

    code += rulerClass + ",";
    //2 skills
    for (let index = 0; index < currentSelectedSkillsArray.length; index++) {
        var number = decimalToHex(LookUpHeroTableData(currentSelectedSkillsArray[index]));
        //console.log(number);
        if (index == 0) {
            code += number;
        } else {
            code += ":" + number;
        }
    }
    code += ",";

    // 3 signatures
    code += [signature1, signature2, signature3, signature4]
        .map((signature) => signature ? decimalToHex(LookUpHeroTableData(signature)) : "").join(":");
    code += ",";
    //4 sigskills
    for (let index = 0; index < currentsignatureSelectionsArray.length; index++) {
        let number = decimalToHex(LookUpHeroTableData(currentsignatureSelectionsArray[index]));
        // console.log(currentsignatureSelectionsArray);
        if (index == 0) {
            code += number;
        } else {
            code += ":" + number;
        }
    }
    code += ",";

    //5 build name
    var Bname = document.getElementById("buildNameInput").value;
    code += (Bname || heroText("defaultBuild")) + ",";

    const url = new URL(location.pathname, location.origin);
    url.searchParams.set("u", code);
    if (heroBonusSkillPoints) url.searchParams.set("bonus", heroBonusSkillPoints);
    url.searchParams.set("bp", [...heroBonusPurchases].map((id) => decimalToHex(LookUpHeroTableData(id))).join(":"));
    document.getElementById("shareLink").value = url.href;
}

function getHeroSignatures() {
    return [signature1, signature2, signature3, signature4];
}

function getHeroStartingSkill() {
    return heroStartingSkills[rulerOrigin === "Giant" ? rulerSubType : rulerOrigin];
}

function parseHeroBonusPoints(value) {
    const points = Math.trunc(Number(value));
    const maxBonus = Number.MAX_SAFE_INTEGER - heroMaxLevel - heroSignatureLevels.length;
    return Number.isSafeInteger(points) && points >= 0 && points <= maxBonus ? points : 0;
}

function getHeroPurchasedSkills() {
    const selected = new Set([...currentSelectedSkillsArray, ...currentsignatureSelectionsArray]);
    selected.delete(getHeroStartingSkill());
    return selected;
}

function getHeroSkillProgress() {
    const signatures = getHeroSignatures();
    const levelFloor = heroSignatureLevels[signatures.findLastIndex(Boolean)] ?? 1;
    const total = heroMaxLevel - 1;
    const bonusSpent = heroBonusPurchases.size;
    const spent = Math.min(total, getHeroPurchasedSkills().size - bonusSpent);
    return {
        spent,
        total,
        level: Math.max(levelFloor, 1 + spent),
        bonusSpent,
        bonusEarned: Math.max(bonusSpent, signatures.filter(Boolean).length + heroBonusSkillPoints)
    };
}

function heroSkillUsesBonusPoint() {
    const { spent, total, bonusSpent, bonusEarned } = getHeroSkillProgress();
    return bonusSpent < bonusEarned || spent >= total;
}

function getHeroSignatureLock(slot, level, signatures) {
    const requiredLevel = heroSignatureLevels[slot - 1];
    if (level < requiredLevel) return `${heroText("signatureRequiresLevel")} ${requiredLevel}`;
    if (signatures.slice(0, slot - 1).some((signature) => !signature)) {
        return heroText("signatureRequiresPrevious");
    }
    return "";
}

function ResetAll() {
    signature1 = signature2 = signature3 = signature4 = "";
    rebuildHeroBuild();
}

function rebuildHeroBuild(skills = [], affinitySkills = [], bonusSkills) {
    currentSelectedSkillsArray = [];
    currentsignatureSelectionsArray = [];
    heroBonusPurchases = new Set();
    UpdatePage();

    const startingSkill = getHeroStartingSkill();
    const startingNode = document.getElementById(startingSkill);
    if (startingNode) toggleNodeSelection(ReturnHeroSkillItself(null, startingSkill), startingNode, true);

    for (const ids of [affinitySkills, skills]) {
        for (const id of new Set(ids)) {
            const node = document.getElementById(id);
            if (node && !node.classList.contains("activated")) {
                toggleNodeSelection(ReturnHeroSkillItself(null, id), node, true);
            }
        }
    }
    const selected = getHeroPurchasedSkills();
    // Older links encode selections but have no record of how each purchase was paid.
    const legacyAffinityPoints = getHeroSignatures().filter(Boolean).length;
    const savedBonusSkills = bonusSkills ?? [...new Set(currentsignatureSelectionsArray)].slice(0, legacyAffinityPoints);
    heroBonusPurchases = new Set([...savedBonusSkills].filter((id) => selected.has(id)));
    const ordinary = [...selected].filter((id) => !heroBonusPurchases.has(id));
    for (const id of ordinary.slice(heroMaxLevel - 1)) heroBonusPurchases.add(id);
    UpdateSkillPoints();
}

function LookupCode(code) {
    const parts = code.split(",");
    const [origin, subtype] = parts[0].split(":");
    if (!Object.hasOwn(heroOptions.actionDropdownOrigin, origin) || !Object.hasOwn(heroOptions.actionDropdownClass, parts[1])) {
        ResetAll();
        return;
    }
    rulerOrigin = origin;
    rulerSubType = subtype || ({ Dragon: "OrderDragon", Giant: "GiantFire" }[origin] ?? "");
    rulerClass = parts[1];
    updateHeroControls();

    const fromToken = (token) => token ? jsonBuilderHeroLookUp[hexToDecimal(token)]?.resid : undefined;
    const signatures = (parts[3] ?? "").split(":");
    [signature1, signature2, signature3, signature4] = heroSignatureLevels.map((_, index) => {
        const skill = ReturnHeroSkillItself(null, fromToken(signatures[index]));
        return skill?.type === "signature" ? skill.resid : "";
    });
    document.getElementById("buildNameInput").value = parts.slice(5, -1).join(",") || parts[5] || "";
    const readSkills = (part) => (part ?? "").split(":").map(fromToken).filter(Boolean);
    const bonusSkills = searchParams.has("bp") ? readSkills(searchParams.get("bp")) : undefined;
    rebuildHeroBuild(readSkills(parts[2]), readSkills(parts[4]), bonusSkills);
}

function UpdatePage() {
    var holder = document.getElementById("treeHolder");
    var holder2 = document.getElementById("treeHolderClass");
    var treespace = document.getElementById("treeLineHolder");
    var treespace2 = document.getElementById("treeLineHolderClass");

    holder.innerHTML = "";
    treespace.innerHTML = "";
    holder2.innerHTML = "";
    treespace2.innerHTML = "";
    SetUpTreeNodes(rulerOrigin, rulerSubType, 0, holder);
    SetUpTreeNodes(rulerClass, null, 0, holder2);
    drawHeroTreeConnections(holder, treespace);
    drawHeroTreeConnections(holder2, treespace2);
    SetUpSignatures();
    closeTooltips();
    // console.log(currentSelectedSkillsArray);

    measureHeroTree(holder);
    measureHeroTree(holder2);
    fitHeroTrees();
    // add a summary
    // CreateSummary();
}

function CreateSummary() {
    var summaryHolder = document.getElementById("summaryHolder");
    summaryHolder.innerHTML = "";

    var activeAbilitiesList = [];
    var passiveAbilitiesList = [];
    var baseStatsList = [];
    // selected skills
    for (let i = 0; i < currentSelectedSkillsArray.length; i++) {
        let listEntry = document.createElement("DIV");
        let thisSkill = ReturnHeroSkillItself(null, currentSelectedSkillsArray[i]);

        if ("abilities" in thisSkill) {
            let ability = ReturnSkillItself(thisSkill.abilities[0].slug);

            if ("range" in ability) {
                // active ability
                // img.setAttribute("height", "65px");
                activeAbilitiesList.push(thisSkill);
            } else {
                // passive
                passiveAbilitiesList.push(thisSkill);
                // img.setAttribute("height", "50px");
            }
        } else {
            baseStatsList.push(thisSkill);
        }
        listEntry.innerHTML = thisSkill.name + "\n" + thisSkill.description;

        // find passives

        //Holder.appendChild(listEntry);
    }

    // signatures
    for (let i = 0; i < currentsignatureSelectionsArray.length; i++) {
        let listEntry = document.createElement("DIV");
        listEntry.innerHTML = ReturnHeroSkillItself(null, currentsignatureSelectionsArray[i]).name;
        //summaryHolder.appendChild(listEntry);
    }
    //  summaryHolder.innerHTML += "Actives: \n";
    SetSummaryAbilities(activeAbilitiesList, summaryHolder);
    //summaryHolder.innerHTML += "Passives: \n";
    SetSummaryAbilities(passiveAbilitiesList, summaryHolder);
    // summaryHolder.innerHTML += "Base Stats: \n";
    SetSummaryBaseStats(baseStatsList, summaryHolder);
    // console.log(activeAbilitiesList);
}

function SetSummaryAbilities(list, holder) {
    for (let i = 0; i < list.length; i++) {
        // let span = document.createElement("div");

        addAbilityslot(list[i].abilities[0].slug, holder, []);
        // console.log(GetSkillData(list[i]));
        //span.innerHTML += GetSkillData(list[i]).innerHTML;
        //holder.appendChild(span);
    }
}

function SetSummaryBaseStats(list, holder) {
    var baseStats = document.createElement("DIV");
    for (let i = 0; i < list.length; i++) {
        baseStats.innerHTML += list[i].description + "<br>";
    }
    // console.log(baseStats.innerHTML);
    baseStats.innerHTML = cleanUpMergeStatsText(baseStats.innerHTML);
    holder.appendChild(baseStats);
}

function cleanUpMergeStatsText(text) {
    // A function to extract the numeric value and base text (removing unnecessary tags)
    function extractNumberAndText(line) {
        // Match the number and the rest of the text, ignoring tags
        const regex = /([+-]?\d+(?:\.\d+)?)(.*?)(<\/.*?>|\n|$)/;
        const match = line.trim().match(regex);

        if (match) {
            // Extract number and remove any unnecessary inner HTML tags for comparison
            const cleanText = match[2].replace(/<\/?[^>]+(>|$)/g, "").trim();
            return { number: parseFloat(match[1]), text: cleanText, originalLine: line };
        }
        return { number: 0, text: line.trim(), originalLine: line };
    }

    // Process the lines
    let lines = text.split("<br>");
    const statsMap = new Map();

    for (let line of lines) {
        const { number, text, originalLine } = extractNumberAndText(line);

        if (statsMap.has(text)) {
            // If the text exists, add the numbers
            statsMap.set(text, { number: statsMap.get(text).number + number, originalLine });
        } else {
            // Otherwise, store the line
            statsMap.set(text, { number, originalLine });
        }
    }

    // Now rebuild the text with summed numbers and preserved structure
    let mergedText = "";
    statsMap.forEach(({ number, originalLine }, key) => {
        if (number !== 0) {
            // Replace the original number in the text with the summed number
            const updatedLine = originalLine.replace(/([+-]?\d+(?:\.\d+)?)/, number);
            mergedText += updatedLine + "<br>";
        } else {
            mergedText += originalLine + "<br>";
        }
    });
    return mergedText;
}
function SetUpSignatures() {
    [signature1, signature2, signature3, signature4].forEach((signature, index) => {
        SetBaseSignatureChoices(signature, index + 1);
    });
}

function measureHeroTree(holder) {
    const canvas = holder.parentElement;
    const padding = 8;
    let left = Infinity;
    let right = -Infinity;
    let bottom = 90;
    for (const node of holder.children) {
        const style = getComputedStyle(node);
        const x = parseFloat(style.left) + parseFloat(style.marginLeft);
        const y = parseFloat(style.top) + parseFloat(style.marginTop);
        left = Math.min(left, x);
        right = Math.max(right, x + parseFloat(style.width));
        bottom = Math.max(bottom, y + parseFloat(style.height));
    }
    const start = holder.children.length ? Math.floor(left) - padding : 0;
    const width = holder.children.length ? Math.ceil(right) + padding - start : 90;
    canvas.dataset.width = String(width);
    canvas.style.setProperty("--hero-tree-offset", `${-start}px`);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${Math.ceil(bottom) + padding}px`;
}

function SetBaseSignatureChoices(signature, slot) {
    const holder = document.getElementById("treeHolderSignature" + slot);
    const lines = document.getElementById("treeLineHolderSignature" + slot);
    holder.replaceChildren();
    lines.replaceChildren();

    const skill = ReturnHeroSkillItself(null, signature);
    const top = 10 + (slot - 1) * 146;
    const node = document.createElement("button");
    node.type = "button";
    node.className = "unittype_ic shape-signature";
    node.id = `hero-signature-${slot}`;
    node.style.left = "125px";
    node.style.top = `${top}px`;
    node.addEventListener("click", () => ChooseSignatures(slot, node));
    holder.appendChild(node);
    setSignatureSelection(skill, node, holder, lines);
    if (slot > 1) {
        const previousNode = document.getElementById(`hero-signature-${slot - 1}`);
        BuildLine(heroNodeCenter(previousNode), heroNodeCenter(node), lines, "branch-line", "white");
    }
    const level = heroSignatureLevels[slot - 1];
    const slotLabel = `${heroText("affinitySlot")} ${slot} · ${heroText("heroLevel")} ${level}`;
    node.setAttribute("aria-label", skill ? `${slotLabel} · ${heroSkillName(getLocalizedHeroSkill(skill))}` : slotLabel);
    node.setAttribute("aria-haspopup", "dialog");
    const badge = document.createElement("span");
    badge.className = "hero-signature-level";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = `${heroText("heroLevelShort")} ${level}`;
    node.append(badge);
}

function getLocalizedHeroSkill(skill) {
    return findBy(jsonHeroSkillsLocalized, "resid", skill.resid) ?? skill;
}

function heroSkillName(skill) {
    return sanitizeLocalizationMacros(skill.name).replace(/<[^>]*>/g, "");
}

function CreateHeroSkillTooltip(skill, subtype, showTitle = true, enhance = true) {
    const content = document.createElement("div");
    const sameAbilityTitle = !skill.description && skill.type === "signature" && skill.abilities?.some(({ slug }) =>
        tooltipLabel(ReturnSkillItself(slug, subtype)?.name ?? "") === tooltipLabel(skill.name));
    if (showTitle && !sameAbilityTitle) {
        const title = document.createElement("strong");
        title.className = "hero-tooltip-title";
        title.textContent = heroSkillName(skill);
        if (skill.type === "signature" && skill.description && skill.icon) {
            const icon = document.createElement("img");
            icon.src = `/rbbp/Icons/UnitIcons/${skill.icon}.png`;
            icon.alt = "";
            icon.width = icon.height = 36;
            title.prepend(icon);
        }
        content.append(title);
    }
    const tree = skill.tree_name && heroSkillName({ name: skill.tree_name });
    if (tree) {
        const subtitle = document.createElement("div");
        subtitle.className = "hero-tooltip-subtitle";
        subtitle.textContent = tree;
        content.append(subtitle);
    }
    const detail = document.createElement("div");
    if (enhance) {
        detail.innerHTML = skill.description ? AddTagIconsForStatusEffects(skill.description) : GetSkillData(skill, subtype);
        if (skill.type === "signature") LinkHeroSignatureAbilities(detail, skill);
    } else {
        const descriptions = skill.description ? [skill.description] :
            skill.abilities?.map(({ slug }) => ReturnSkillItself(slug, subtype)?.description).filter(Boolean) ?? [];
        detail.innerHTML = descriptions.map((description) => sanitizeLocalizationMacros(description)
            .replace(/<\/?hyperlink(?:\s[^>]*)?>|\[\/?(?:hyperlink|spellref)(?:,[\w.@:-]+)?\]/gi, "")).join("<br>");
    }
    content.append(detail);
    return content;
}

const eldritchMindControlTextId = "DLC@ELDRITCHREALMS@ELDRITCHLEADER@ABILTIY03";
const dragonStormcallTextId = "DLC@DRAGONLORDS@DRAGON_TRANSFORMATION@ASTRAL_ELDER";
const dragonCosmicBoltsSource = "magic_hero_bolts_(cosmic)_forge_ability_cosmic_orb_item_tier_3";
const dragonLifeStealSource = "000003eb000006b8";
const dragonSignatureAbilities = {
    5003636903623: dragonStormcallTextId,
    5003636903606: dragonCosmicBoltsSource,
    5003636903438: dragonLifeStealSource
};
const forgottenTomeAbilities = {
    5046586575348: ["hs_cosmic_barrage", "hs_astral_storm", "hs_astral_rift"],
    5046586575351: ["hs_arcfire_typhoon", "hs_blazing_chain_lightning", "hs_arcfire_weapons"],
    5046586575345: ["hs_rot_away", "hs_mass_plague", "hs_debilitation"],
    5046586575354: ["hs_renew", "hs_blessed_champion", "hs_blessed_judgment"],
    5046586575341: ["hs_frost_hex", "hs_fire_hex", "hs_necro_hex"]
};
const forgottenTomeAbilitySlugs = new Set(Object.values(forgottenTomeAbilities).flat());
const heroSignatureReferenceKeys = {
    "hit points": "GLOBAL.HitPointConcept",
    resistance: "GLOBAL.ResistanceConcept",
    "status resistance": "GLOBAL.StatusResistanceConcept",
    "critical hit": "GLOBAL.CriticalHitConcept",
    "critical hit chance": "GLOBAL.CriticalHitChanceConcept",
    magic: "GLOBAL.MagicConcept",
    "зоны контроля": "GLOBAL.ZoneOfControlConcept",
    "ближнем бою": "GLOBAL.MeleeConcept",
    "рыцаря роз": "GLOBAL.UNITS.ROSE_KNIGHT",
    "гибельного нетопыря": "GLOBAL.UNITS.DOOM_BAT",
    "усиливаются": "GLOBAL.EnchantingNonRepeatingConcept",
    "х": "GLOBAL.TurnConcept"
};
const heroSignatureStatusKeys = {
    "GLOBAL.PROPERTIES.RESURGENCE": ["Resurgence", "Воскрешение"],
    "GLOBAL.PROPERTIES.VERY_FAST_MOVEMENT": ["Very Fast Movement", "Очень высокая скорость"],
    "GLOBAL.PROPERTIES.BOLSTERED_DEFENSE": ["Bolstered Defense", "Усиленная защита"],
    "GLOBAL.PROPERTIES.BOLSTERED_RESISTANCE": ["Bolstered Resistance", "Усиленное сопротивление"],
    "GLOBAL.PROPERTIES.DISRUPTION_TOOLTIP_PROPERTY": ["Disrupted", "Под помехами"]
};

function getDragonStormcallDescription() {
    const entry = findBy(jsonAllFromPOLocalized, "id", dragonStormcallTextId);
    if (!entry?.ability_description) return;
    // The exported description has a distance variable without a resolved value.
    const description = entry.ability_description.replace(/ (?:up to|на) <eventColor>[^<]+<\/eventColor> (?:hexes|кл)\.$/, ".");
    return { name: entry.ability_name, description };
}

function LinkHeroSignatureAbilities(detail, skill) {
    const abilities = [];
    const language = getUserSettings().language;
    const tomeAbilities = forgottenTomeAbilities[skill.resid];
    if (skill.DLC?.trim() === "ELDRITCHREALMS") {
        for (const extra of jsonExtraTooltips) {
            if (extra.heroTooltipRU && (tomeAbilities ? tomeAbilities.includes(extra.slug) : !forgottenTomeAbilitySlugs.has(extra.slug))) {
                abilities.push({
                    slug: extra.slug,
                    name: language === "RU" ? extra.heroTooltipRU.name : extra.name
                });
            }
        }
        const mindControl = findBy(jsonAllFromPOLocalized, "id", eldritchMindControlTextId);
        if (mindControl?.description) abilities.push({ slug: eldritchMindControlTextId, name: mindControl.name });
    }
    const dragonAbility = dragonSignatureAbilities[skill.resid];
    if (dragonAbility) {
        const entry = dragonAbility === dragonStormcallTextId ? getDragonStormcallDescription() :
            findBy(jsonUnitAbilitiesLocalized, "slug", dragonAbility);
        if (entry?.description) {
            abilities.push({ slug: dragonAbility, name: entry.name });
            if (language === "EN" && dragonAbility !== dragonLifeStealSource) {
                abilities.push({ slug: dragonAbility, name: `${entry.name} ability` });
            }
        }
    }
    for (const requirement of skill.required_skills ?? []) {
        for (const { slug } of ReturnHeroSkillItself(null, requirement.resid)?.abilities ?? []) {
            const ability = findBy(jsonUnitAbilitiesLocalized, "slug", slug);
            if (ability?.description) abilities.push(ability);
        }
    }
    const byName = new Map(abilities.map(({ name, slug }) => [tooltipLabel(name), { key: slug, kind: "hero-ability" }]));
    const names = abilities.map(({ name }) => name);
    for (const [key, labels] of Object.entries(heroSignatureStatusKeys)) {
        const label = labels[language === "RU" ? 1 : 0];
        const normalized = tooltipLabel(label);
        if (!byName.has(normalized) && tooltipReference(key)?.description) {
            byName.set(normalized, { key });
            names.push(label);
        }
    }
    const createReference = (text, { key, kind }) => {
        const link = document.createElement("hyperlink");
        link.className = "gameReference";
        if (kind) link.dataset.kind = kind;
        link.dataset.key = key;
        link.textContent = text;
        return link;
    };
    if (tomeAbilities) {
        for (const bullet of detail.querySelectorAll("bulletlist > bullet")) {
            // The description renderer can split a name by formatting one of its words.
            const [, prefix, name, suffix] = /^(\s*[«“"]?)(.*?)([»”";.]*\s*)$/s.exec(bullet.textContent);
            const reference = byName.get(tooltipLabel(name));
            if (reference) bullet.replaceChildren(prefix, createReference(name, reference), suffix);
        }
    }
    for (const candidate of detail.querySelectorAll("hyperlink, .statusEffectHandler")) {
        const name = tooltipLabel(candidate.textContent);
        const reference = byName.get(name);
        if (reference) candidate.replaceWith(createReference(candidate.textContent, reference));
        else if (!candidate.dataset.key && tooltipReference(heroSignatureReferenceKeys[name])?.description) {
            candidate.classList.add("gameReference");
            candidate.dataset.key = heroSignatureReferenceKeys[name];
        }
    }

    if (!names.length) return;
    names.sort((a, b) => b.length - a.length);
    const alternatives = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alternatives})(?![\\p{L}\\p{N}_])`, "giu");
    const walker = document.createTreeWalker(detail, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement.closest("a, hyperlink, .statusEffectHandler, .abilityHighLighter, #abilityName, #abilityTags")) textNodes.push(node);
    }
    for (const node of textNodes) {
        const matches = [...node.data.matchAll(pattern)];
        if (!matches.length) continue;
        const fragment = document.createDocumentFragment();
        let start = 0;
        for (const match of matches) {
            fragment.append(node.data.slice(start, match.index));
            const reference = byName.get(tooltipLabel(match[0]));
            fragment.append(reference ? createReference(match[0], reference) : match[0]);
            start = match.index + match[0].length;
        }
        fragment.append(node.data.slice(start));
        node.replaceWith(fragment);
    }
}

function GetHeroAbilityReferenceTooltip(key) {
    const extra = jsonExtraTooltips.find(({ slug }) => slug === key);
    if (extra?.heroTooltipRU) {
        const russian = getUserSettings().language === "RU";
        const ability = russian ? { ...extra, ...extra.heroTooltipRU } : extra;
        if (russian && ability.accuracy === "Always Hits") ability.accuracy = "Всегда попадает в цель";
        const card = GetAbilityInfo(ability);
        if (forgottenTomeAbilitySlugs.has(key)) card.querySelector("#abilityRange").remove();
        if (russian && ability.accuracy) {
            const cooldowns = card.querySelector("#abilityCooldowns");
            cooldowns.innerHTML = cooldowns.innerHTML.replace("Cooldown:", "Перезарядка:");
            const notes = card.querySelector("#abilityMods");
            notes.innerHTML = notes.innerHTML.replace("Cannot be used when within an enemy <hyperlink>Zone of Control</hyperlink>.",
                "Нельзя использовать в зоне контроля противника.");
            const labels = { Support: "Поддержка", Magic: "Магия", Debuff: "Ослабление", "Single Shot": "Однократная атака", "Forgotten Tome": "Забытая книга" };
            for (const tag of card.querySelectorAll(".requisiteSlot")) tag.textContent = labels[tag.textContent] ?? tag.textContent;
        }
        return card.outerHTML;
    }
    if (key === eldritchMindControlTextId) {
        const entry = findBy(jsonAllFromPOLocalized, "id", key);
        return entry?.description && GetAbilityInfo({ ...entry, icon: "hs_eldritch_mind_control" }).outerHTML;
    }
    if (key === dragonStormcallTextId) {
        const entry = getDragonStormcallDescription();
        // The separate ability icon is absent from the export; use the granting signature's icon.
        const icon = ReturnHeroSkillItself(null, 5003636903623)?.icon;
        return entry && (icon ? GetAbilityInfo({ ...entry, icon }).outerHTML : createStatusEffectTooltip(entry));
    }
    const ability = findBy(jsonUnitAbilitiesLocalized, "slug", key);
    if (ability?.description) {
        if (key === dragonCosmicBoltsSource) {
            return CreatePassiveSlotToolTip(ability.icon, ability.name, ability.description).outerHTML;
        }
        return GetAbilityInfo(ability).outerHTML;
    }
}

function SetSkillData(node, skill, subtype, choice = false) {
    const image = document.createElement("img");
    image.className = "empireNodeIcon";
    image.alt = "";
    image.decoding = "async";
    node.replaceChildren(image);

    if (!skill) {
        image.src = "/rbbp/Icons/Interface/skill_unassigned.png";
        image.height = 74;
        return;
    }
    image.src = `/rbbp/Icons/UnitIcons/${skill.icon}.png`;
    image.loading = "lazy";
    image.addEventListener("error", () => { image.src = "/rbbp/Icons/Interface/skill_unassigned.png"; }, { once: true });
    const localized = getLocalizedHeroSkill(skill);
    const ability = skill.abilities && ReturnSkillItself(skill.abilities[0].slug, subtype);
    image.height = skill.type === "signature" ? (choice ? 44 : 84) : (ability?.range !== undefined ? 65 : 50);

    const name = heroSkillName(localized);
    node.setAttribute("aria-label", name);
    if (choice) {
        const label = document.createElement("span");
        label.textContent = name;
        node.append(label);
    } else {
        addTooltipListeners(node, () => heroReferences.then(() => {
            const tooltip = CreateHeroSkillTooltip(localized, subtype);
            if (skill.type !== "signature" && heroSkillIsLocked(node)) appendHeroSkillRequirements(tooltip, skill);
            return tooltip;
        }), undefined, true);
    }
}

function ChooseSignatures(slot, nodeElement) {
    if (getHeroSignatureLock(slot, getHeroSkillProgress().level, getHeroSignatures())) return;
    BuildChoicesPanel(GetAllAvailableSignatureSkills(slot), nodeElement, slot);
}

function getDragonSignatureSlot(skill) {
    if (skill.type !== "signature" || skill.DLC?.trim() !== "DRAGONLORDS") return null;
    if (skill.name.includes("Aspect")) return 1;
    if (skill.name.includes("Transformation") || skill.name.includes("Primal")) return 2;
    if (skill.name.includes("breath")) return 3;
    if (skill.name.includes("Elder")) return 4;
    return null;
}

const eldritchSignatureFirstChoices = ["Mindbreaker", "Fleshweaver", "Madcaster"];
const eldritchSignatureBranches = [
    ["Enthraller", "Mind Devourer"], ["Puppeteer", "Fleshsculptor"], ["Cosmic Caster", "Havoc Caster"]
];
const vampireSignatureChoices = [
    ["Vampiric Rage", "Profane Body Mastery", "Marrow Drinker", "Blood Communion"],
    ["Nightlord", "Desecrator", "Nightsworn", "Dreadful", "Hemomancer", "Defiler"],
    ["Rosebound Noble", "Exsanguinate", "Bloodblight", "Tormenting Mist", "Festering Spine", "Gravemarch"],
    ["Supernatural Speed", "Reaper", "Curse to Undeath"]
];

function getDedicationSignature(skill) {
    return skill.id.match(/^hs_dedication_(\w+)_([1-4])(?:_paragon)?$/);
}

function getFirstSignatureLevel(skill) {
    if (skill.type !== "signature") return null;
    let slot;
    switch (skill.DLC?.trim()) {
        case "DRAGONLORDS":
            slot = getDragonSignatureSlot(skill);
            break;
        case "GIANTKINGS":
            slot = Number(skill.id.match(/^giant_signature_\w+_rune_([1-4])(?:_|$)/)?.[1]);
            break;
        case "ELDRITCHREALMS":
            if (eldritchSignatureFirstChoices.includes(skill.name)) slot = 1;
            else if (skill.id.startsWith("es_signature_forbidden_tome_")) slot = 2;
            else if (eldritchSignatureBranches.some((choices) => choices.includes(skill.name))) slot = 3;
            break;
        case "THRONESOFBLOOD":
            slot = vampireSignatureChoices.findIndex((choices) => choices.includes(skill.name)) + 1;
            if (!slot && skill.required_skills?.length) slot = 4;
            break;
        default:
            slot = Number(getDedicationSignature(skill)?.[2]);
    }
    return heroSignatureLevels[slot - 1] ?? null;
}

function GetAllAvailableSignatureSkills(slot) {
    const [listOfSecondChoiceMindbreaker, listOfSecondChoiceFleshweaver, listOfSecondChoiceMadcaster] = eldritchSignatureBranches;
    const dragonBreathIDList = [
        "4273492487959",
        "4273492488409",
        "4273492488425",
        "4273492488436",
        "4273492488449",
        "4273492488460"
    ];
    const GiantFirstRuneList = [
        "Reflecting Rune",
        "Critical Rune",
        "Damage Rune",
        "Vitality Rune",
        "Guard Rune",
        "Dispelling Rune"
    ];

    const GiantSecondRuneList = [
        "Cascading Rune",
        "Fury Rune",
        "Brawn Rune",
        "Life Rune",
        "Safeguard Rune",
        "Disruption Rune"
    ];

    const [listOfFirstChoiceVampire, listOfSecondChoiceVampire, listOfThirdChoiceVampire, listOfFourthChoiceVampire] = vampireSignatureChoices;
    // Parasitic Communion, Violent Exsanguination, Spreading Blight, Aura of
    // Torment, Miasmic Spine and Elite March also belong here, but each only
    // unlocks once its own earlier-tier version (from any of slots 1-3,
    // per its required_skills entry) has been picked - see the
    // required_skills check below, not this static list.

    var listOfSkills = [];
    for (var s = 0; s < jsonHeroSkills.length; s++) {
        if (jsonHeroSkills[s].type == "signature") {
            if ((rulerOrigin == "Champion" || rulerOrigin == "Wizard") && jsonHeroSkills[s].DLC == undefined) {
                if (slot === 1 && jsonHeroSkills[s].name.indexOf("Initiate") != -1) {
                    listOfSkills.push(jsonHeroSkills[s]);
                }

                if (
                    slot === 2 &&
                    (jsonHeroSkills[s].name.indexOf("Initiate") != -1 || jsonHeroSkills[s].name.indexOf("Adept") != -1)
                ) {
                    if (jsonHeroSkills[s].resid != signature1) {
                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                }
                if (
                    slot === 3 &&
                    (jsonHeroSkills[s].name.indexOf("Initiate") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Adept") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Master") != -1)
                ) {
                    if (jsonHeroSkills[s].resid != signature1 && jsonHeroSkills[s].resid != signature2) {
                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                }
                if (
                    slot === 4 &&
                    (jsonHeroSkills[s].name.indexOf("Initiate") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Adept") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Master") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Paragon") != -1)
                ) {
                    if (
                        jsonHeroSkills[s].resid != signature1 &&
                        jsonHeroSkills[s].resid != signature2 &&
                        jsonHeroSkills[s].resid != signature3
                    ) {
                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                }
            } else if (rulerOrigin == "Dragon") {
                const skill = jsonHeroSkills[s];
                if (getDragonSignatureSlot(skill) === slot) {
                    const needsBaseType = slot === 3 || (slot === 2 && skill.name.includes("Primal"));
                    if (!needsBaseType || skill.required_skills?.[0]?.resid === lookupDragonAffinity(rulerSubType)) listOfSkills.push(skill);
                }
            } else if (rulerOrigin == "Eldritch") {
                if ("DLC" in jsonHeroSkills[s]) {
                    if (jsonHeroSkills[s].DLC.indexOf("ELDRITCHREALMS") != -1) {
                        if (slot == 1) {
                            if (eldritchSignatureFirstChoices.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 2) {
                            if (jsonHeroSkills[s].name.indexOf("Forgotten Tome") != -1) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 3) {
                            // fleshweaver
                            if (signature1 == "5046586575299") {
                                if (listOfSecondChoiceFleshweaver.includes(jsonHeroSkills[s].name)) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                            // madcaster
                            if (signature1 == "5046586575303") {
                                if (listOfSecondChoiceMadcaster.includes(jsonHeroSkills[s].name)) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                            // mindbreaker
                            if (signature1 == "5046586575294") {
                                if (listOfSecondChoiceMindbreaker.includes(jsonHeroSkills[s].name)) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        } else if (slot == 4) {
                            if (jsonHeroSkills[s].name.indexOf("Forgotten Tome") != -1) {
                                if (signature2 != jsonHeroSkills[s].resid) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        }

                        // forgotten tome
                    }
                }
            } else if (rulerOrigin.indexOf("Giant") != -1) {
                // one of the giants
                if ("DLC" in jsonHeroSkills[s]) {
                    if (jsonHeroSkills[s].DLC.indexOf("GIANTKINGS") != -1) {
                        if (slot == 1) {
                            if (
                                GiantFirstRuneList.includes(jsonHeroSkills[s].name) &&
                                jsonHeroSkills[s].id.indexOf("1") != -1
                            ) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        }
                        if (slot == 2) {
                            if (
                                GiantSecondRuneList.includes(jsonHeroSkills[s].name) &&
                                jsonHeroSkills[s].id.indexOf("2") != -1
                            ) {
                                // check type
                                if (jsonHeroSkills[s].name == "Cascading Rune") {
                                    let listTocheck = ["fire", "frost", "storm", "rock"];
                                    for (let k = 0; k < listTocheck.length; k++) {
                                        if (
                                            rulerSubType.toLowerCase().indexOf(listTocheck[k]) != -1 &&
                                            jsonHeroSkills[s].id.indexOf(listTocheck[k]) != -1
                                        ) {
                                            listOfSkills.push(jsonHeroSkills[s]);
                                        }
                                    }
                                } else {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        }
                        if (slot == 3) {
                            if (
                                GiantFirstRuneList.includes(jsonHeroSkills[s].name) &&
                                jsonHeroSkills[s].id.indexOf("3") != -1
                            ) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        }
                        if (slot == 4) {
                            if (jsonHeroSkills[s].name.indexOf("Grand ") != -1) {
                                if (jsonHeroSkills[s].name == "Grand Cascading Rune") {
                                    let listTocheck = ["fire", "frost", "storm", "rock"];
                                    for (let k = 0; k < listTocheck.length; k++) {
                                        if (
                                            rulerSubType.toLowerCase().indexOf(listTocheck[k]) != -1 &&
                                            jsonHeroSkills[s].id.indexOf(listTocheck[k]) != -1
                                        ) {
                                            listOfSkills.push(jsonHeroSkills[s]);
                                        }
                                    }
                                } else {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        }

                        // forgotten tome
                    }
                }
            } else if (rulerOrigin == "Vampire") {
                if ("DLC" in jsonHeroSkills[s]) {
                    if (jsonHeroSkills[s].DLC.indexOf("THRONESOFBLOOD") != -1) {
                        if (slot == 1) {
                            if (listOfFirstChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 2) {
                            if (listOfSecondChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 3) {
                            // fleshweaver
                            if (listOfThirdChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 4) {
                            if ("required_skills" in jsonHeroSkills[s]) {
                                // The upgraded skill's prerequisite can be
                                // whichever earlier-tier skill was picked in
                                // slot 1, 2 or 3 - it isn't always slot 3
                                // (e.g. Parasitic Communion requires Blood
                                // Communion, which is a slot 1 choice).
                                const pickedSignatures = [signature1, signature2, signature3];
                                for (let j = 0; j < jsonHeroSkills[s].required_skills.length; j++) {
                                    //     console.log(type);
                                    if (
                                        pickedSignatures.includes(jsonHeroSkills[s].required_skills[j].resid) &&
                                        jsonHeroSkills[s].type == "signature"
                                    ) {
                                        listOfSkills.push(jsonHeroSkills[s]);
                                    }
                                }
                            }

                            // generic skills
                            if (listOfFourthChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        }

                        // forgotten tome
                    }
                }
            }
        }
    }

    return listOfSkills;
}
function lookupDragonAffinity(type) {
    if (type == "AstralDragon") {
        return astralDragon;
    } else if (type == "OrderDragon") {
        return orderDragon;
    } else if (type == "ChaosDragon") {
        return chaosDragon;
    } else if (type == "NatureDragon") {
        return natureDragon;
    } else if (type == "MateriumDragon") {
        return materiumDragon;
    } else if (type == "ShadowDragon") {
        return shadowDragon;
    }
}

function BuildChoicesPanel(choices, origin, slot) {
    const dialog = document.getElementById("selectionsHolder");
    const panel = document.getElementById("choicesPanel");
    panel.replaceChildren();
    for (const skill of choices) {
        const row = document.createElement("div");
        row.className = "hero-choice-row";
        const node = document.createElement("button");
        node.type = "button";
        node.className = "hero-choice-skill";
        SetSkillData(node, skill, undefined, true);
        node.addEventListener("click", () => ClearAndSetSignature(skill, origin, slot));

        const localized = getLocalizedHeroSkill(skill);
        const content = () => heroReferences.then(() => CreateHeroSkillTooltip(localized));
        addTooltipListeners(node, content, undefined, true, true);

        const info = document.createElement("button");
        info.type = "button";
        info.className = "hero-choice-info";
        info.textContent = "ⓘ";
        info.setAttribute("aria-label", `${heroText("skillInfo")} · ${node.getAttribute("aria-label")}`);
        addTooltipListeners(info, content);
        row.append(node, info);
        panel.append(row);
    }
    closeTooltips();
    dialog.showModal();
}

function ClearAndSetSignature(chosenSkill, origin, slot) {
    closePanel();
    const signatures = getHeroSignatures();
    if (signatures[slot - 1] !== chosenSkill.resid) {
        signatures[slot - 1] = chosenSkill.resid;
        [signature1, signature2, signature3, signature4] = signatures;
        rebuildHeroBuild(currentSelectedSkillsArray, currentsignatureSelectionsArray, heroBonusPurchases);
    }
    document.getElementById(origin.id).focus();
}

function closePanel() {
    document.getElementById("selectionsHolder").close();
}

function setSignatureSelection(chosenSkill, origin, holder, treespace) {
    SetSkillData(origin, chosenSkill);
    if (!chosenSkill) return;
    const top = parseFloat(origin.style.top);
    const source = heroNodeCenter(origin);
    for (const [index, skill] of GetSignatureSkillUnlocks(chosenSkill).slice(0, 2).entries()) {
        const node = BuildSkillTreeEntry(skill, 0, holder, [18, top - 8 + index * 72]);
        BuildLine(source, heroNodeCenter(node), treespace, "branch-line", "white");
    }
}

function GetSignatureSkillUnlocks(currentSig) {
    var unlockedSigs = [];
    for (let i = 0; i < jsonHeroSkills.length; i++) {
      /*  // hardcode some of these because theyre not hooked up properly
        // mind devourer - ancient one not exported
        // ev ancient one not exported
        // mind devourer || roseblood noble || bloodsomething
        if (
            currentSig.resid == 5046586575333 ||
            currentSig.resid == 5046586586510 ||
            currentSig.resid == 5046586586483
        ) {
            // ancient one : +30% damage +20 hp, same as ancient of earth but different name

            if (jsonHeroSkills[i].resid == 4514010632504) {
                // modify ancient of earth
                let skill = jsonHeroSkills[i];
                console.log(skill);
                 const dropdownOrigin = document.getElementById("actionDropdownOrigin");
                // change name to Ancient One
                if (dropdownOrigin.value == "Eldritch" || dropdownOrigin.value == "Vampire") {
                    // console.log("here");
                    skill.name = document.documentElement.lang === "ru" ? "Древний" : "Ancient One";
                }

                unlockedSigs.push(skill);
            }
        }
        // grand brawn rune - ancient of earth
        if (currentSig.resid == 5046586579058) {
            if (jsonHeroSkills[i].resid == 4514010632504) {
                unlockedSigs.push(jsonHeroSkills[i]);
            }
        } */
        if ("required_skills" in jsonHeroSkills[i]) {
            for (let j = 0; j < jsonHeroSkills[i].required_skills.length; j++) {
                if (
                    jsonHeroSkills[i].required_skills[j].resid == currentSig.resid &&
                    jsonHeroSkills[i].type != "signature"
                ) {
                    unlockedSigs.push(jsonHeroSkills[i]);
                }
            }
        }
    }
    return unlockedSigs;
}

function heroNodeCenter(node) {
    const style = getComputedStyle(node);
    // Use canvas coordinates so these are also available while a mobile tab is hidden.
    return {
        id: node.id,
        x: parseFloat(node.style.left) + parseFloat(style.marginLeft) + parseFloat(style.width) / 2,
        y: parseFloat(node.style.top) + parseFloat(style.marginTop) + parseFloat(style.height) / 2
    };
}

function BuildLine(source, target, treespace, className = "branch-line", color) {
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const line = document.createElement("div");
    line.className = className;
    line.dataset.source = source.id;
    line.dataset.target = target.id;
    line.style.left = `${source.x}px`;
    line.style.top = `${source.y}px`;
    line.style.width = `${Math.hypot(dx, dy)}px`;
    line.style.transform = `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`;
    if (color) line.style.backgroundColor = color;
    treespace.appendChild(line);
}

function drawHeroTreeConnections(holder, treespace) {
    const nodes = new Map([...holder.children].map((node) => [Number(node.id), heroNodeCenter(node)]));
    const exclusionLines = new Set();
    for (const [id, node] of nodes) {
        const skill = ReturnHeroSkillItself(null, id);
        for (const { resid } of skill.required_skills ?? []) {
            const prerequisite = nodes.get(resid);
            const crossDiscipline = exclusionListElementalistDisplines.includes(resid) && exclusionListElementalistFinalSkills.includes(id);
            if (prerequisite && !crossDiscipline) BuildLine(prerequisite, node, treespace);
        }
        for (const { resid } of skill.excluded_skills ?? []) {
            const excluded = nodes.get(resid);
            const pair = `${Math.min(id, resid)}:${Math.max(id, resid)}`;
            if (excluded && !exclusionLines.has(pair)) {
                exclusionLines.add(pair);
                BuildLine(excluded, node, treespace, "dotted-line");
            }
        }
    }
}

function SetUpTreeNodes(keyword, subtype, row, holder) {
    let overrideKeyword = keyword;
    for (var s = 0; s < jsonHeroSkills.length; s++) {
        let currentSkill = jsonHeroSkills[s];
        // Check if the current skill is of the right class
        if ("tree_name" in currentSkill) {
            // check type

            // manually add in the 2 mission giant kings parts
            if (keyword == "Giant") {
                if (currentSkill.resid == 5046586578724 || currentSkill.resid == 5046586579832) {
                    BuildSkillTreeEntry(currentSkill, row, holder);
                }
            }

            if (subtype == "GiantFrost") {
                overrideKeyword = "Kings - Frost";
            }
            if (subtype == "GiantStorm") {
                overrideKeyword = "Kings - Storm";
            }
            if (subtype == "GiantFire") {
                overrideKeyword = "Kings - Fire";
            }
            if (subtype == "GiantRock") {
                overrideKeyword = "Kings - Rock";
            }

            if (currentSkill.tree_name.indexOf(overrideKeyword) != -1) {
                if (currentSkill.id.indexOf("unlinked") == -1) {
                    BuildSkillTreeEntry(currentSkill, row, holder, undefined, subtype);
                }
            } else {
                if ("group_name" in currentSkill) {
                    if (currentSkill.group_name.indexOf(overrideKeyword) != -1) {
                        if (currentSkill.id.indexOf("unlinked") == -1) {
                            BuildSkillTreeEntry(currentSkill, row, holder, undefined, subtype);
                        }
                    }
                }
            }
        }
    }
}

function BuildSkillTreeEntry(currentSkill, row, holder, extraOffset, rulerSubType) {
    // var currentSkillLoc = json;
    var nodeHeight = 50;

    var left = 1;
    var top = 1;

    let name = currentSkill.id;
    let form = currentSkill.form || "circle"; // Default to shield if no form is specified

    // Adjust the form based on the description

    // get skill data, if its got a range its an active ability and needs diamond
    let overwriteIcon = "";
    let abilityIconType = "";

    let leftPosition = currentSkill.tree_pos_x + row * 200; // x-coordinate scaled to grid size
    let topPosition = currentSkill.tree_pos_y; // y-coordinate scaled to grid size
    // add custom offset for signatures
    if (extraOffset != undefined) {
        leftPosition = extraOffset[0] + row * 200; // x-coordinate scaled to grid size
        topPosition = extraOffset[1]; // y-coordinate scaled to grid size
    }

    if ("abilities" in currentSkill) {
        let skill = ReturnSkillItself(currentSkill.abilities[0].slug, rulerSubType);
        // console.log(skill.damage);

        if ("range" in skill) {
            form = "diamond";

            overwriteIcon = skill.icon;
            abilityIconType = "";
            topPosition -= 10;
            leftPosition -= 5;
            //  abilityIconType = GetAbilityBackground(skill.damage);
        } else {
            form = "square";
            topPosition += 5;
            leftPosition += 10;
        }
    }

    if (
        currentSkill.name.indexOf("Defense") != -1 ||
        currentSkill.name.indexOf("Vigor") != -1 ||
        currentSkill.name.indexOf("Resistance") != -1
    ) {
        form = "shield";
    }

    let newNode = document.createElement("button");
    newNode.type = "button";
    newNode.setAttribute("aria-pressed", "false");

    // Convert the x and y coordinates to pixel positions

    // Set the style to position the node based on x and y coordinates
    newNode.setAttribute("style", `position: absolute; left: ${leftPosition}px; top: ${topPosition}px;`);

    // Apply the appropriate shape class
    newNode.className = `unittype_ic shape-${form}`;

    if (abilityIconType != "") {
        newNode.style.backgroundImage = "url('/rbbp/Icons/Interface/" + abilityIconType + ".png";
    }

    SetSkillData(newNode, currentSkill, rulerSubType);

    newNode.setAttribute("id", currentSkill.resid);

    holder.appendChild(newNode);

    // Add event listener for node selection
    newNode.addEventListener("click", (event) => {
        if (heroSkillNeedsDetails(event)) ShowHeroSkillDetails(currentSkill, rulerSubType, newNode);
        else toggleNodeSelection(currentSkill, newNode);
    });

    if (!("required_skills" in currentSkill)) {
        newNode.classList.add("selectable");
    }

    return newNode;
}

function isHeroAffinityNode(node) {
    return Boolean(node.closest("#hero-affinity"));
}

function toggleNodeSelection(nodeData, nodeElement, restoring = false) {
    // `nodeData` is the data object for the skill
    // `nodeElement` is the HTML element representing the skill
    //
    //
    //
    //

    //console.log("toggling" + nodeData.id);

    // Check if the node is already active
    const isActive = nodeElement.classList.contains("activated");
    const isSig = isHeroAffinityNode(nodeElement);
    // console.log(nodeData);
    // If the node is not active, activate it
    if (!isActive) {
        // Check whether the skill has met its prerequisites.
        if (
            !("required_skills" in nodeData) ||
            nodeElement.classList.contains("selectable") ||
            isSig
        ) {
            // also check if excluded_skills isnt in there
            if ("excluded_skills" in nodeData) {
                for (let i = 0; i < nodeData.excluded_skills.length; i++) {
                    const requiredNodeElement = document.getElementById(nodeData.excluded_skills[i].resid);
                    if (requiredNodeElement?.classList.contains("activated")) {
                        // console.log("excluded");
                        return;
                    }
                }
            }

            const bonus = !restoring && nodeData.resid !== getHeroStartingSkill() && heroSkillUsesBonusPoint();
            activateNode(nodeElement, nodeData, isSig, bonus);

            // Check other nodes to see if they require this skill
            jsonHeroSkills.forEach((otherNode) => {
                // Skip the current node itself
                if (otherNode.resid !== nodeData.resid) {
                    if (
                        otherNode.required_skills &&
                        otherNode.required_skills.some((req) => String(req.resid) === String(nodeData.resid))
                    ) {
                        // Get the corresponding DOM element for this other node
                        const relatedNode = document.getElementById(otherNode.resid);
                        if (relatedNode) {
                            // check if its not the special elementalist nodes
                            //
                            if (
                                exclusionListElementalistDisplines.includes(nodeData.resid) &&
                                exclusionListElementalistFinalSkills.includes(otherNode.resid)
                            ) {
                                console.log("found special");
                                return;
                            }
                            // check if final skills have the right node 5222680234186 = elemental mastery
                            const elemental_Mastery = 5222680234186;
                            if (
                                nodeData.resid == elemental_Mastery &&
                                exclusionListElementalistFinalSkills.includes(otherNode.resid)
                            ) {
                                console.log("found special");
                                // get the required node data

                                const secondRelatedNode = document.getElementById(otherNode.required_skills[1].resid);
                                if (!secondRelatedNode.classList.contains("activated")) {
                                    return;
                                }
                            }
                            //
                            // chec kif its not already activated
                            if (!relatedNode.classList.contains("activated")) {
                                // Change the color of the related node to blue
                                relatedNode.classList.remove("activated");
                                relatedNode.classList.add("selectable");
                            }
                        }
                    }
                }
            });
        }
    } else {
        let allowedToDisable = true;
        // check if any below the node have been activated
        jsonHeroSkills.forEach((otherNode) => {
            // Skip the current node itself
            if (otherNode.resid !== nodeData.resid) {
                if (
                    otherNode.required_skills &&
                    otherNode.required_skills.some((req) => String(req.resid) === String(nodeData.resid))
                ) {
                    // Get the corresponding DOM element for this other node
                    const relatedNode = document.getElementById(otherNode.resid);

                    if (relatedNode) {
                        if (relatedNode.classList.contains("activated")) {
                            // console.log("found existing activated node " + otherNode.id);
                            allowedToDisable = false;
                            return;
                        }
                    }
                }
            }
        });
        if (allowedToDisable) {
            if (nodeData.resid === getHeroStartingSkill()) return;
            deactivateNode(nodeElement, nodeData, isSig);
        }
    }
    // CreateSummary();
}

function UpdateSkillPoints() {
    const { spent, total, level, bonusSpent, bonusEarned } = getHeroSkillProgress();
    document.getElementById("hero-spent-points").textContent = spent;
    document.getElementById("hero-total-points").textContent = total;
    document.getElementById("hero-level").textContent = level;
    document.getElementById("hero-bonus-spent").textContent = bonusSpent;
    document.getElementById("hero-bonus-earned").textContent = bonusEarned;

    const signatures = getHeroSignatures();
    for (const [index, signature] of signatures.entries()) {
        const node = document.getElementById(`hero-signature-${index + 1}`);
        const reason = getHeroSignatureLock(index + 1, level, signatures);
        node.classList.toggle("signature-level-locked", level < heroSignatureLevels[index]);
        node.setAttribute("aria-disabled", String(Boolean(reason)));
        if (reason) node.setAttribute("aria-description", reason);
        else node.removeAttribute("aria-description");
        if (reason && !signature) node.title = reason;
        else node.removeAttribute("title");
    }
    if (!document.getElementById("hero-share").hidden) GetQuickLinkHero();
}

function activateNode(newNode3, nodeData, isSig, bonus) {
    // Activate the node
    newNode3.classList.remove("selectable");
    newNode3.classList.add("activated");
    newNode3.setAttribute("aria-pressed", "true");

    //  newNode3.style.backgroundColor = "green"; // Active color

    // Revert the connection lines color
    document.querySelectorAll(`.branch-line`).forEach((line) => {
        if (line.dataset.source === nodeData.resid.toString()) {
            line.style.backgroundColor = "white"; // Revert line color
        } else if (line.dataset.target === nodeData.resid.toString()) {
            let targetS = document.getElementById(line.dataset.source);
            //console.log(line.dataset.target);
            if (targetS != undefined) {
                if (targetS.classList.contains("activated")) {
                    line.style.backgroundColor = "green"; // Revert line color
                }
            }
        }
    });
    let idNumber = nodeData.resid;
    if (isSig == true) {
        // console.log("here sig");
        currentsignatureSelectionsArray.push(idNumber);
    } else {
        currentSelectedSkillsArray.push(idNumber);
    }
    if (bonus) heroBonusPurchases.add(idNumber);

    UpdateSkillPoints();
    //  console.log("Activated this: " + newNode3.id);

    // block the excluded skill visually
    if ("excluded_skills" in nodeData) {
        nodeData.excluded_skills.forEach((skill) => {
            const requiredNodeElement = document.getElementById(skill.resid);
            requiredNodeElement?.classList.add("blocked");

            document.querySelectorAll(".dotted-line").forEach((line) => {
                if (
                    line.dataset.source === nodeData.resid.toString() ||
                    line.dataset.target === nodeData.resid.toString()
                ) {
                    line.style.borderColor = "red";
                }
            });
        });
    }
}

function deactivateNode(newNode, nodeData, isSig) {
    // Deactivate the node
    if (isSig == true) {
        currentsignatureSelectionsArray = currentsignatureSelectionsArray.filter((item) => item !== nodeData.resid);
    } else {
        currentSelectedSkillsArray = currentSelectedSkillsArray.filter((item) => item !== nodeData.resid);
    }
    heroBonusPurchases.delete(nodeData.resid);

    UpdateSkillPoints();
    newNode.classList.remove("activated");
    newNode.setAttribute("aria-pressed", "false");
    newNode.classList.remove("selectable");

    // if the required skills are still there, turn it blue again
    if ("required_skills" in nodeData) {
        for (let i = 0; i < nodeData.required_skills.length; i++) {
            const requiredNodeElement = document.getElementById(nodeData.required_skills[i].resid);
            if (requiredNodeElement != undefined) {
                newNode.classList.remove("activated");
                newNode.classList.remove("blocked");
                newNode.classList.add("selectable"); // still blue
            }
        }
    } else {
        newNode.classList.add("selectable"); // still blue
    }

    // Find all nodes that list this node in their required_skills
    jsonHeroSkills.forEach((otherNode) => {
        if (otherNode.required_skills && otherNode.required_skills.some((req) => req.resid === nodeData.resid)) {
            // Check if any of the required skills for this node are still active
            const anyRequiredActive = otherNode.required_skills.some((req) => {
                let requiredNodeElement = document.getElementById(req.resid);
                return requiredNodeElement && requiredNodeElement.classList.contains("activated");
            });

            // If none of the required skills are active, reset the color
            if (!anyRequiredActive) {
                const relatedNode = document.getElementById(otherNode.resid);
                if (relatedNode) {
                    relatedNode.classList.remove("selectable");
                    relatedNode.classList.remove("activated");
                    relatedNode.classList.remove("blocked");
                    // relatedNode.style.backgroundColor = ""; // Reset to default color
                }
            }
        }

        if ("excluded_skills" in otherNode) {
            if (otherNode.excluded_skills.some((req) => req.resid === nodeData.resid)) {
                document.getElementById(otherNode.resid)?.classList.remove("blocked");
            }
        }

        // Revert the connection lines color
        document.querySelectorAll(`.branch-line`).forEach((line) => {
            if (line.dataset.source === nodeData.resid.toString()) {
                line.style.backgroundColor = "black"; // Revert line color
            }
        });
    });
    for (const line of document.querySelectorAll(".dotted-line")) {
        if (line.dataset.source === newNode.id || line.dataset.target === newNode.id) {
            line.style.removeProperty("border-color");
        }
    }
}

function ReturnSkillItself(lookup, subTypeOverride) {
    for (let j in jsonUnitAbilitiesLocalized) {
        if (jsonUnitAbilitiesLocalized[j].slug === lookup) {
            let originalSkill = jsonUnitAbilitiesLocalized[j];
            let skill = {
                ...originalSkill,
                modifiers: originalSkill.modifiers ? originalSkill.modifiers.map((mod) => ({ ...mod })) : undefined
            };
            const eldritchAncientOne = ["0000041b0000113a"];
            const dropdownOrigin = document.getElementById("actionDropdownOrigin");
            //console.log(dropdownOrigin.value);
            if (
                eldritchAncientOne.includes(skill.slug) &&
                (dropdownOrigin.value == "Eldritch" || dropdownOrigin.value == "Vampire")
            ) {
                // console.log("here");
                skill.name = document.documentElement.lang === "ru" ? "Древний" : "Ancient One";
                skill.description =
                    skill.description.split("</bullet>")[1] + "</bullet>" + skill.description.split("</bullet>")[2];
                skill.description = skill.description.replace("+30", "+20");
            }
            if (
                eldritchAncientOne.includes(skill.slug) &&
                (dropdownOrigin.value == "Dragon" || dropdownOrigin.value == "Giant")
            ) {
                  skill.description =skill.description.split("</bullet>")[1] + "</bullet>" + skill.description.split("</bullet>")[2];
                skill.description = skill.description.replace("+30", "+20");
            }

            if (subTypeOverride !== undefined) {
                // Shallow clone of skill — safe for top-level edits
                //let skill = { ...originalSkill };

                const dragonBreath = [
                    "limited_breath_ability_000003BD00002895",
                    "cone_breath_ability_000003BD00002895",
                    "line_breath_ability_000003BD00002895",
                    "comet_breath_ability_000003BD00002895"
                ];

                //   console.log(skill.name);

                if (dragonBreath.includes(skill.slug)) {
                    switch (subTypeOverride) {
                        case "AstralDragon":
                            skill.damage = skill.damage.replaceAll("physical", "lightning");
                            skill.modifiers[0].name = skill.modifiers[0].name.replaceAll("Bleeding", "Electrified");
                            skill.modifiers[0].description = skill.modifiers[0].description.replaceAll(
                                "Bleeding",
                                "Electrified"
                            );
                            break;
                        case "OrderDragon":
                            skill.damage = skill.damage.replaceAll("physical", "spirit");
                            skill.modifiers[0].name = skill.modifiers[0].name.replaceAll("Bleeding", "Distracted");
                            skill.modifiers[0].description = skill.modifiers[0].description.replaceAll(
                                "Bleeding",
                                "Distracted"
                            );
                            break;
                        case "ChaosDragon":
                            skill.damage = skill.damage.replaceAll("physical", "fire");
                            skill.modifiers[0].name = skill.modifiers[0].name.replaceAll("Bleeding", "Burning");
                            skill.modifiers[0].description = skill.modifiers[0].description.replaceAll(
                                "Bleeding",
                                "Burning"
                            );
                            break;
                        case "ShadowDragon":
                            skill.damage = skill.damage.replaceAll("physical", "frost");
                            skill.modifiers[0].name = skill.modifiers[0].name.replaceAll("Bleeding", "Slowed");
                            skill.modifiers[0].description = skill.modifiers[0].description.replaceAll(
                                "Bleeding",
                                "Slowed"
                            );
                            break;
                        case "NatureDragon":
                            skill.damage = skill.damage.replaceAll("physical", "blight");
                            skill.modifiers[0].name = skill.modifiers[0].name.replaceAll("Bleeding", "Poisoned");
                            skill.modifiers[0].description = skill.modifiers[0].description.replaceAll(
                                "Bleeding",
                                "Poisoned"
                            );
                            break;
                    }
                }

                return skill; // ✅ Return modified copy
            }

            return skill; // No subtype override, return original
        }
    }
}

function TestSignatureUnlocksRandom(id) {
    var list = [];
    for (let j = 0; j < jsonHeroSkills.length; j++) {
        if (jsonHeroSkills[j].group_name == "Affinity Hero Skill Group") {
            list.push(jsonHeroSkills[j]);
        }
    }
    return list[id];
}

function ReturnHeroSkillItself(lookup, resid) {
    for (let j = 0; j < jsonHeroSkills.length; j++) {
        if (lookup != null) {
            if (jsonHeroSkills[j].id == lookup) {
                return jsonHeroSkills[j];
            }
        }

        if (resid != undefined) {
            if (jsonHeroSkills[j].resid === resid) {
                return jsonHeroSkills[j];
            }
        }
    }
}

function GetSkillData(a, subtype) {
    var spa = "";
    if ("abilities" in a) {
        var l = 0;

        for (l in a.abilities) {
            let lookup = a.abilities[l].slug;
            let thisSkill = ReturnSkillItself(lookup, subtype);
            if (thisSkill) spa += GetAbilityInfo(thisSkill).outerHTML + "<br>";
        }
    }
    return spa;
}
