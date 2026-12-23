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
    if (typeof heroSpellUnlocksRpk !== "undefined" && window.jsonSpellsLocalized) {
        for (const id of heroSpellUnlocksRpk[skill.resid] ?? []) {
            const spell = findBy(jsonSpellsLocalized, "resid", id);
            if (!spell) continue;
            const original = window.jsonSpells && findBy(jsonSpells, "resid", id);
            if (!original) continue;
            const row = document.createElement("a");
            row.className = "hero-spell-grant";
            row.dataset.heroSpell = id;
            row.href = "/rbbp/HTML/Spells.html?spell=" + encodeURIComponent(original.id);
            row.target = "_blank";
            row.rel = "noopener";
            const icon = document.createElement("img");
            icon.src = "/rbbp/Icons/" + (original.icon && !incorrectIconOverrideList.includes(original.id)
                ? "SpellIcons/" + original.icon : "SummonIcons/" + original.id) + ".png";
            icon.alt = "";
            const label = document.createElement("span");
            label.textContent = heroSkillName(spell);
            row.append(icon, label, "↗");
            detail.append(row);
        }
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
    const rule = heroAbilitiesRpk.astral_elder_dragon_signature_skill;
    const ru = document.documentElement.lang === "ru";
    // The Russian string says all units, but the circle targeter is Enemies Only.
    const description = entry.ability_description
        .replace("Все воины по соседству смещаются на", "Враги по соседству смещаются на расстояние до")
        .replace(/<eventColor>[^<]*MaxDistance[^<]*<\/eventColor>/i, rule.distance);
    return {
        name: entry.ability_name, description, icon: rule.icon, damage: "",
        accuracy: ru ? "Всегда попадает в цель" : "Always Hits",
        actionPoints: "<freeaction></freeaction>", range: "0",
        notes: [{ note: (ru ? "Перезарядка: " : "Cooldown: ") + rule.cooldown + " <turn></turn>" }],
        requisites: [{ requisite: "<hyperlink>" + (ru ? "Магия" : "Magic") + "</hyperlink>" }],
        modifiers: [{ name: breathStatuses.ELECTRIFIED[Number(ru)], count: 1,
            description: (ru ? "Гарантированно на " : "Guaranteed for ") + rule.turns + " <turn></turn>" }]
    };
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

function localizeHeroAbilityCard(card, ability) {
    if (!ability.accuracy || getUserSettings().language !== "RU") return;
    const cooldowns = card.querySelector("#abilityCooldowns");
    cooldowns.innerHTML = cooldowns.innerHTML.replace("Cooldown:", "Перезарядка:");
    const notes = card.querySelector("#abilityMods");
    notes.innerHTML = notes.innerHTML.replace("Cannot be used when within an enemy <hyperlink>Zone of Control</hyperlink>.",
        "Нельзя использовать в зоне контроля противника.");
    const labels = { Support: "Поддержка", Magic: "Магия", Debuff: "Ослабление", "Single Shot": "Однократная атака", "Forgotten Tome": "Забытая книга" };
    for (const tag of card.querySelectorAll(".requisiteSlot")) tag.textContent = labels[tag.textContent] ?? tag.textContent;
}

function GetHeroAbilityReferenceTooltip(key) {
    const extra = jsonExtraTooltips.find(({ slug }) => slug === key);
    if (extra?.heroTooltipRU) {
        const russian = getUserSettings().language === "RU";
        const ability = russian ? { ...extra, ...extra.heroTooltipRU } : extra;
        if (russian && ability.accuracy === "Always Hits") ability.accuracy = "Всегда попадает в цель";
        const card = GetAbilityInfo(ability);
        if (forgottenTomeAbilitySlugs.has(key)) card.querySelector("#abilityRange").remove();
        localizeHeroAbilityCard(card, ability);
        return card.outerHTML;
    }
    if (key === eldritchMindControlTextId) {
        const entry = findBy(jsonAllFromPOLocalized, "id", key);
        return entry?.description && GetAbilityInfo({ ...entry, icon: "hs_eldritch_mind_control" }).outerHTML;
    }
    if (key === dragonStormcallTextId) {
        const entry = getDragonStormcallDescription();
        return entry && GetAbilityInfo(entry).outerHTML;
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
        }), undefined, true, false, { dynamic: true });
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
    scheduleHeroAbilities();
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

function effectiveHeroProperties(selected) {
    const replaced = new Set(selected.map(s => heroPropertyReplacementsRpk[s.id]).filter(Boolean));
    return selected.filter(s => !replaced.has(s.id));
}

function resolveHeroAbilityTags(ability, perks) {
    const plugin = ability.label && perks.flatMap(p => heroModifiersRpk[p.id] ?? [])
        .find(rule => rule.label === ability.label);
    const extra = plugin ? plugin.pluginTags : ability.pluginTags;
    return extra ? { ...ability, tags: [...new Set([...ability.tags, ...extra])] } : ability;
}

function heroAbilityRequisites(tags) {
    const labels = new Set();
    for (const tag of tags) {
        const key = heroTagLabelsRpk[tag];
        if (!key) continue;
        const text = findBy(jsonAllFromPOLocalized, "id", key[0])?.[key[1]];
        if (text) labels.add(text);
    }
    return [...labels].map(requisite => ({ requisite }));
}

function matchesHeroAbility(rule, ability, skill, heroTags) {
    if (rule.heroAll?.some(tag => !heroTags.has(tag)) || rule.heroNone?.some(tag => heroTags.has(tag))) return false;
    const has = tag => ability.tags.includes(tag);
    if (rule.label && rule.label !== ability.label) return false;
    if (rule.any && !rule.any.some(has)) return false;
    if (rule.all && !rule.all.every(has)) return false;
    if (rule.none?.some(has)) return false;
    if (rule.action === "Single Action" && !skill.actionPoints?.includes("singleuseaction")) return false;
    if (rule.action === "Repeating" && !skill.actionPoints?.includes("repeating")) return false;
    return true;
}

const breathStatuses = {
    ELECTRIFIED: ["Electrified", "Наэлектризованность"], DISTRACTED: ["Distracted", "Рассеянный"],
    BURNING: ["Burning", "Горение"], BLEEDING: ["Bleeding", "Кровотечение"],
    POISON: ["Poisoned", "Отравление"], CHILLED: ["Chilled", "Озноб"],
    FROZEN: ["Frozen", "Заморожен"], BLIND: ["Blind", "Слепота"],
    GHOSTFIRE: ["Ghostfire", "Призрачный огонь"], MISFORTUNE: ["Misfortune", "Невезение"],
    SUNDERED_ARMOR: ["Sundered Defense", "Пробитая защита"], SLOWED: ["Slowed", "Скорость снижена"],
    WEAKENED: ["Weakened", "Слабость"]
};

function applyBreathPlugin(skill, plugin, major, ru) {
    skill.damage = Object.entries(plugin.damage).map(([element, amount]) => {
        const channel = element === "Shock" ? "lightning" : element.toLowerCase();
        return amount + "<damage" + channel + "></damage" + channel + ">";
    }).join(" ");

    skill.modifiers = Object.entries(plugin.effects).map(([effect, chance]) => {
        const name = breathStatuses[effect][ru ? 1 : 0];
        let description = chance ? chance + "%" : (ru ? "Гарантированно" : "Guaranteed");
        const turns = plugin.turns[effect];
        if (chance) {
            // Use localized game wording with the chance and duration of this plugin.
            const en = breathStatuses[effect][0];
            const match = m => m.name === en && m.description.includes("chance of inflicting");
            const template = jsonUnitAbilities.find(a => a.modifiers?.some(match));
            if (template) {
                const index = template.modifiers.findIndex(match);
                const local = findBy(jsonUnitAbilitiesLocalized, "slug", template.slug)?.modifiers?.[index];
                if (local) description = local.description.replace(/\d+%/, chance + "%")
                    .replace(/\d+(?=\s*<turn>)/i, String(turns));
            }
        }
        if (turns && !description.includes("<turn>")) description += " · " + turns + " <turn></turn>";
        return { name, description, count: 1 };
    });
    if (plugin.enemiesOnly) {
        skill.description = ru
            ? skill.description.replace("всем воинам", "врагам").replace("урон в конусе", "урон врагам в конусе")
            : skill.description.replace("all units", "enemies").replace("damage in a", "damage to enemies in a");
    }
    if (major && !skill.slug.startsWith("line_")) {
        skill.description = skill.description.replace(/\d+/, n => Number(n) + 1);
    }
}

function dynamicEvocationCard(rule) {
    const ru = document.documentElement.lang === "ru";
    const text = findBy(jsonAllFromPOLocalized, "id", "HERO_SKILLS@MAGE@LESSER_EVOCATION");
    const { slug, icon, range, plugin } = rule.dynamic;
    const card = {
        slug, name: text.name, icon, range, actionPoints: "<fullaction></fullaction>",
        accuracy: ru ? "Всегда попадает в цель" : "Always Hits",
        description: text.description, requisites: heroAbilityRequisites(rule.tags),
        notes: [{ note: ru ? "Нельзя использовать в пределах вражеской <hyperlink>зоны контроля</hyperlink>." :
            "Cannot be used when within an enemy <hyperlink>Zone of Control</hyperlink>." },
            { note: (ru ? "Перезарядка: " : "Cooldown: ") + rule.cooldown + " <turn></turn>" }]
    };
    applyBreathPlugin(card, plugin, false, ru);
    if (plugin.damage.Fire) {
        card.description = text.flames_description.replace(/<eventColor>[^<]+<\/eventColor>/i, plugin.damage.Fire);
    }
    return card;
}

function applyHeroAbilityUpgrades(skill, subtype, source) {
    // Hero.js is shared with the static skill list and search.
    if (typeof heroAbilitiesRpk === "undefined" || !skill.accuracy) return;
    const base = source ?? jsonHeroSkills.find(s => s.abilities?.some(a => a.slug === skill.slug));
    if (!base || !heroAbilitiesRpk[base.id]) return;
    const ru = document.documentElement.lang === "ru";
    const perks = [...new Set([...currentSelectedSkillsArray, ...currentsignatureSelectionsArray, ...getHeroSignatures().filter(Boolean)])]
        .map(resid => findBy(jsonHeroSkills, "resid", resid)).filter(Boolean);
    // Follow Supercede Skill Link even if the export only contains upgrade text.
    // Keep individual breath shapes available for comparison.
    let ability = heroAbilitiesRpk[base.id];
    let replacement;
    const visited = new Set([base.id]);
    while (!ability.tags.includes("000003E300004FCD")) {
        const next = perks.find(p => !visited.has(p.id) &&
            heroAbilitiesRpk[p.id]?.replaces === (replacement ?? base.id));
        if (!next) break;
        visited.add(next.id);
        replacement = next.id;
        ability = heroAbilitiesRpk[next.id];
        const upgraded = next.abilities?.map(a => findBy(jsonUnitAbilitiesLocalized, "slug", a.slug))
            .find(a => a?.accuracy);
        if (upgraded) Object.assign(skill, upgraded, { modifiers: [...(upgraded.modifiers ?? [])] });
    }
    // A replacement may reuse the original wiki card but has its own RPK tags.
    // Action cost is independent of Single Shot.
    const originalTags = ability.tags;
    ability = resolveHeroAbilityTags(ability, perks);
    if (ability.replaces || ability.pluginTags || ability.tags !== originalTags) {
        skill.requisites = heroAbilityRequisites(ability.tags);
    }
    if (ability.override) {
        const { name, description, values } = ability.override;
        skill.name = findBy(jsonAllFromPOLocalized, "id", name).name;
        skill.description = findBy(jsonAllFromPOLocalized, "id", description).description
            .replace(/<eventColor>[^<]*>(Radius|MaxJumps|MaxDistance)\}<\/eventColor>/gi, (_, key) => values[key]);
        // The active card describes the final targeter. Keep the individual
        // changes in purchase order in the drill-down, including both cooldown steps.
        for (const id of visited) {
            if (id === base.id) continue;
            const upgrade = getLocalizedHeroSkill(findBy(jsonHeroSkills, "id", id));
            (skill.modifiers ??= []).push({ name: heroSkillName(upgrade), description: upgrade.description,
                count: 1, perkId: upgrade.resid, includedInDescription: true });
        }
    }
    if (replacement === "hs_ranger_knockback_snapshot") {
        skill.notes = skill.notes.filter(n => !/Zone of Control|зоны контроля/i.test(n.note));
    }
    const major = perks.find(p => heroBreathsRpk[p.id]?.[ability.label]);
    const plugin = heroBreathsRpk[major?.id ?? subtype ?? rulerSubType]?.[ability.label];
    if (plugin) applyBreathPlugin(skill, plugin, Boolean(major), ru);
    if (major) {
        skill.preferredDamage = { shadow: "frost", astral: "lightning", chaos: "fire",
            order: "spirit", nature: "blight", materium: "phys" }[major.id.split("_")[0]];
    }
    if (ability.replaces && !ability.override && !ability.label.endsWith("BREATH_PLUGIN'") &&
        replacement !== "hs_ranger_knockback_snapshot") {
        const upgrade = findBy(jsonHeroSkills, "id", replacement ?? base.id);
        const previous = findBy(jsonHeroSkills, "id", ability.replaces);
        const original = previous?.abilities?.map(a => findBy(jsonUnitAbilitiesLocalized, "slug", a.slug))
            .find(a => a?.accuracy);
        if (original) {
            const changes = [];
            if (skill.range !== original.range) changes.push(original.range + " → " + skill.range + " <range></range>");
            if (skill.actionPoints !== original.actionPoints) {
                const actions = { freeaction: ru ? "Бесплатное действие" : "Free Action",
                    singleuseaction: ru ? "Одиночное действие" : "Single Action" };
                const action = actions[skill.actionPoints.split(">")[0].slice(1)];
                if (action) changes.push(action);
            }
            if (heroAbilitiesRpk[previous.id].cooldown !== ability.cooldown) {
                changes.push((ru ? "Перезарядка: " : "Cooldown: ") + ability.cooldown + " <turn></turn>");
            }
            // RPK selects the replacement. Compare localized clauses only to avoid
            // repeating unchanged lines from its complete card in the perk list.
            const clauses = text => text.split(/<br><\/br>|<\/?bullet(?:list)?>/i).map(t => t.trim()).filter(Boolean);
            const normalize = line => line.replace(/\s+/g, '').replace(/[.;]$/, '');
            const before = new Set(clauses(original.description).map(normalize));
            changes.push(...clauses(skill.description).filter(line => !before.has(normalize(line))));
            if (changes.length) (skill.modifiers ??= []).push({ name: heroSkillName(getLocalizedHeroSkill(upgrade)),
                description: changes.join("<br>"), count: 1, perkId: upgrade.resid, includedInDescription: true });
        }
    }

    // The exported base text includes the effect granted only by Defensive Swipe.
    if (base.id === "hs_tail_swipe") skill.description = skill.description.split("<br></br>")[0];
    if (ability.copy) {
        const label = ru ? "Базовый урон без оружия" : "Base damage without a weapon";
        const types = ["Repeating", "Single Action"].map((type, i) => {
            const name = ru ? ["Повторяющаяся атака", "Одиночное действие"][i] : type;
            return name + " ×" + ability.copy[type].toLocaleString(ru ? "ru" : "en");
        });
        skill.description += "<br><small>" + label + " · " + ability.copy.fallback +
            "<br>" + types.join(" · ") + "</small>";
    }
    if (skill.damage) {
        const types = new Set();
        for (const perk of perks) {
            for (const slug of heroSkillTypesRpk[perk.resid] ?? []) {
                if (types.has(slug)) continue;
                types.add(slug);
                for (const rule of heroTypeModifiersRpk[slug] ?? []) {
                    if (!matchesHeroAbility(rule, ability, skill)) continue;
                    skill.critBonus = (skill.critBonus ?? 0) + rule.crit;
                    const type = findBy(jsonUnitAbilitiesLocalized, "slug", slug);
                    const label = ru ? "к шансу критического удара" : "Critical Hit Chance";
                    const description = heroSkillName(type) + " · +" + rule.crit + "% " + label;
                    (skill.modifiers ??= []).push({ name: heroSkillName(getLocalizedHeroSkill(perk)),
                        description, count: 1, perkId: perk.resid });
                }
            }
        }
    }
    const heroTags = new Set(perks.flatMap(perk => heroRequisitesRpk[perk.resid] ?? []));
    let cooldown = ability.cooldown;
    let bonus = 0;
    const flatDamage = new Map();
    for (const perk of effectiveHeroProperties(perks)) {
        const id = perk.id;
        if (id === base.id || (visited.has(id) && (ability.override || id !== replacement))) continue;
        const rules = heroModifiersRpk[id]?.filter(rule => (!rule.crit || skill.damage) && matchesHeroAbility(rule, ability, skill, heroTags)) ?? [];
        if (!rules.length && id !== replacement) continue;
        if (skill.damage) {
            for (const rule of rules) {
                if (rule.crit) skill.critBonus = (skill.critBonus ?? 0) + rule.crit;
            }
        }
        const localized = getLocalizedHeroSkill(perk);
        const owner = rules.find(r => r.passive)?.passive;
        let description = owner ? findBy(jsonUnitAbilitiesLocalized, "slug", owner)?.description : localized.description;
        if (description && id.startsWith("hs_empowered_throw_")) {
            const amount = rules.flatMap(r => Object.values(r.flatDamage ?? {})).reduce((a, b) => a + b, 0);
            if (amount) description = description.split("<br></br>")[0].replace(/\+\d+/, "+" + amount);
        }
        if (!description && perk.abilities?.length === 1) {
            const passive = findBy(jsonUnitAbilitiesLocalized, "slug", perk.abilities[0].slug);
            if (!passive?.accuracy) description = passive?.description;
        }
        for (const rule of rules) {
            for (const [channel, amount] of Object.entries(rule.flatDamage ?? {})) {
                flatDamage.set(channel, (flatDamage.get(channel) ?? 0) + amount);
            }
            bonus += rule.bonus ?? 0;
            cooldown += rule.cooldown ?? 0;
        }

        if (id === "hs_spellblade_devastating_evocation") {
            skill.damage = skill.damage.replace(/^\d+/, base.id === "hs_spellblade_fire_evoker" ? "24" : "27");
        }
        const summon = rules.find(rule => rule.summons);
        if (summon) {
            const names = summon.summons.map(slug => "<hyperlink>" + heroSkillName(findBy(jsonUnitAbilitiesLocalized, "slug", slug)) + "</hyperlink>");
            description = heroText("summonRecipient") + names.join(", ");
        }
        if (description && (id === "hs_tail_bash" || id === "hs_defensive_swipe")) {
            description = description.slice(description.indexOf("<bulletlist>"));
        }
        const power = rules.find(r => r.showBonus);
        if (power) {
            const scaling = (ru ? "Урон" : "Damage") + " +" + power.bonus + "%";
            description = rules.some(r => !r.showBonus) && description ? description + "<br>" + scaling : scaling;
        }
        const paragraph = rules.find(r => r.paragraph !== undefined);
        if (paragraph) description = description?.split("<br></br><br></br>")[paragraph.paragraph];
        if (!description) continue;
        // Localize only the properties that passed the RPK filters.
        if (rules.some(r => r.effect || r.clauses)) {
            const bullets = Array.from(description.matchAll(/<bullet>(.*?)<\/bullet>/gs), m => m[1]);
            const parts = new Set();
            for (const rule of rules) {
                if (rule.effect) {
                    const [slug, index] = heroEffectTextRpk[rule.effect];
                    const text = findBy(jsonUnitAbilitiesLocalized, "slug", slug)?.modifiers?.[index]?.description;
                    if (text) parts.add(text);
                }
                for (const index of rule.clauses ?? []) {
                    if (bullets[index]) parts.add(bullets[index].replace(/;$/, "."));
                }
            }
            description = [...parts].join("<br>");
            if (!description) continue;
        }
        if (id.endsWith("_sundering_strikes") || id === "hs_meteor_strikes") {
            const bullets = description.split("<bullet>").slice(1).map(b => b.split("</bullet>")[0]);
            description = rules.some(r => !r.demolisher) ? bullets.join("<br>") : bullets.at(-1);
            if (id !== "hs_meteor_strikes" && ability.tags.includes("0000048B00000B1F")) description = description.replace("60%", "90%");
        }
        if (perk === major && skill.slug.startsWith("line_")) {
            skill.description += ru ? " (+1 кл. к радиусу)" : " (+1 hex radius)";
        }
        if (perk === major) {
            const bullets = description.split("<bullet>").slice(3);
            // The plugin already supplies size, channels and individual status chances.
            const details = bullets.map(b => b.split("</bullet>")[0]);
            const affinity = id.split("_")[0];
            const keep = { astral: [2], chaos: [2, 4], materium: [4], nature: [2, 3], order: [2], shadow: [2] };
            description = keep[affinity].map(i => details[i]).filter(Boolean).join("<br>");
            if (plugin.heal) {
                description = description.replace(/\d+/, String(plugin.heal));
                if (plugin.cleanse) description = description.replace(/\d+(?!.*\d)/, String(plugin.cleanse));
                description = description.replace("2 отрицательных эффектов", "2 отрицательных эффекта");
                skill.allyEffect = { perkId: perk.resid, description: description[0].toUpperCase() + description.slice(1) };
            }

        }
        const spread = rules.find(r => r.jumps);
        const march = rules.find(r => r.marchTurns);
        if (spread) {
            let index = 0;
            skill.description = skill.description.replace(/^[^<]+/, title =>
                title.replace(/\d+/g, value => spread.jumps[index++] ?? value));
        }
        if (march) {
            const template = findBy(jsonAllFromPOLocalized, "id", march.template).ability_description;
            const values = { Radius: 1, RandomHexes: 4, TimeToLive: march.marchTurns };
            skill.description = template.replace(/<eventColor>[^<]*>(Radius|RandomHexes|TimeToLive)\}<\/eventColor>/g,
                (_, key) => values[key]).replace("Undead", ru ? "нежити" : "Undead");
        }
        const rank = id.endsWith("_fighting_i") ? " I" : id.endsWith("_fighting_ii") ? " II" : "";
        (skill.modifiers ??= []).push({ name: heroSkillName(localized) + rank, description, count: 1, perkId: perk.resid, includedInDescription: Boolean(spread || march) });
    }
    if (skill.notes && cooldown > 0) {
        skill.notes = skill.notes.map(({ note }) => ({
            note: note.replace(/^(Cooldown|Перезарядка): \d+/, (_, label) => label + ": " + cooldown)
        }));
    }
    if (skill.damage && flatDamage.size) {
        skill.damage = skill.damage.replace(/(\d+)(?=<damage([a-z]+)>)/gi, (n, _, element) => {
            const channel = element.toLowerCase();
            const amount = flatDamage.get(channel) ?? 0;
            flatDamage.delete(channel);
            return Number(n) + amount;
        });
        for (const [channel, amount] of flatDamage) {
            skill.damage += " " + amount + "<damage" + channel + "></damage" + channel + ">";
        }
    }
    if (bonus && skill.damage) {
        skill.damage = skill.damage.replace(/\d+(?=<damage)/gi, n => Math.round(n * (100 + bonus) / 100));
    }
}

function ReturnSkillItself(lookup, subTypeOverride, preview = true) {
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

            // The tree previews the base ability for the chosen origin.
            if (preview && typeof heroAbilitiesRpk !== "undefined" && skill.slug.includes("_breath_ability_hs_")) {
                const label = heroAbilitiesRpk[skill.slug.split("_ability_")[1]]?.label;
                const plugin = heroBreathsRpk[subTypeOverride ?? rulerSubType]?.[label];
                if (plugin) {
                    applyBreathPlugin(skill, plugin, false, document.documentElement.lang === "ru");

                }
            }
            return skill;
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

function appendHeroPerks(card, perks) {
    const group = document.createElement("span");
    group.className = "hero-perks";
    const interactive = selectableTooltips();
    for (const modifier of perks) {
        const perk = findBy(jsonHeroSkills, "resid", modifier.perkId);
        const item = document.createElement(interactive ? "button" : "span");
        item.className = "hero-perk";
        if (interactive) {
            item.type = "button";
            item.dataset.heroPerk = perk.resid;
        }
        const icon = document.createElement("img");
        icon.src = "/rbbp/Icons/UnitIcons/" + perk.icon + ".png";
        icon.width = icon.height = 28;
        icon.alt = modifier.name;
        item.setAttribute("aria-label", modifier.name);
        item.append(icon);
        const detail = document.createElement("span");
        detail.className = "hero-perk-effect";
        detail.innerHTML = AddTagIconsForStatusEffects(modifier.description);
        const row = document.createElement("span");
        row.className = "hero-perk-row";
        row.append(item, detail);
        group.append(row);
    }
    card.append(group);
}

function bindHeroSpellTooltip(row) {
    addTooltipListeners(row, () => {
        const spell = findBy(jsonSpellsLocalized, "resid", Number(row.dataset.heroSpell));
        const ru = document.documentElement.lang === "ru";
        const card = document.createElement("div");
        const title = document.createElement("strong");
        title.className = "hero-tooltip-title";
        const icon = row.querySelector("img").cloneNode();
        icon.width = icon.height = 40;
        title.append(icon, heroSkillName(spell));
        card.append(title);
        function line(text) {
            if (!text) return;
            const el = document.createElement("div");
            el.className = "hero-spell-detail";
            el.innerHTML = AddTagIconsForStatusEffects(sanitizeLocalizationMacros(text));
            card.append(el);
        }
        line(spell.spellType);
        line(spell.description);
        const points = spell.operation_point_cost;
        const cost = [spell.casting_cost, points && points + (spell.tactical
            ? "<casttactical></casttactical>" : "<caststrategic></caststrategic>")].filter(Boolean).join(" ");
        if (cost) line((ru ? "Стоимость заклинания · " : "Casting cost · ") + cost);
        const link = document.createElement("a");
        link.href = row.href;
        link.target = "_blank";
        link.rel = "noopener";
        link.className = "hero-spell-wiki";
        link.textContent = ru ? "Открыть в вики ↗" : "Open in wiki ↗";
        card.append(link);
        return card;
    }, "hero-spell", false, true);
}

function bindHeroPerkTooltip(item) {
    addTooltipListeners(item, () => {
        const content = document.createElement("span");
        const title = document.createElement("strong");
        title.className = "hero-tooltip-title";
        title.textContent = item.getAttribute("aria-label");
        content.append(title);
        return content;
    }, "hero-perk", false, true, { openOnClick: true });
}

function GetSkillData(a, subtype) {
    var spa = "";
    if ("abilities" in a) {
        var l = 0;

        for (l in a.abilities) {
            let lookup = a.abilities[l].slug;
            let thisSkill = ReturnSkillItself(lookup, subtype);
            if (!thisSkill) continue;
            if (a.resid === 4514010634590) thisSkill.icon = a.icon;
            const card = GetAbilityInfo(thisSkill);
            localizeHeroAbilityCard(card, thisSkill);
            spa += card.outerHTML + "<br>";
        }
    }
    return spa;
}

let heroAbilitiesPending = false;
function scheduleHeroAbilities() {
    if (heroAbilitiesPending) return;
    heroAbilitiesPending = true;
    queueMicrotask(() => {
        heroAbilitiesPending = false;
        heroReferences.then(renderHeroAbilities);
    });
}

function heroAbilityCard(thisSkill, expanded) {
    const perks = thisSkill.modifiers?.filter(m => m.perkId && (expanded || (!m.includedInDescription && m.perkId !== thisSkill.allyEffect?.perkId))) ?? [];
    const card = GetAbilityInfo({ ...thisSkill, modifiers: thisSkill.modifiers?.filter(m => !m.perkId) });
    localizeHeroAbilityCard(card, thisSkill);
    if (!expanded && thisSkill.allyEffect) {
        const allies = document.createElement("div");
        allies.className = "hero-ability-effects";
        allies.innerHTML = AddTagIconsForStatusEffects(thisSkill.allyEffect.description);
        card.querySelector("#abilityDescription").append(allies);
    }
    if (thisSkill.critBonus) {
        const label = document.documentElement.lang === "ru" ?
            "Бонус к шансу критического удара" : "Critical Hit Chance Bonus";
        const crit = document.createElement("span");
        crit.className = "hero-crit-bonus";
        crit.title = label;
        crit.innerHTML = "+" + thisSkill.critBonus + '%<img alt="' + label +
            '" width="20" height="20" src="/rbbp/Icons/Text/crit.png">';
        card.querySelector("#abilityDamage")?.prepend(crit);
    }
    const container = document.createElement("div");
    container.append(card);
    if (expanded) {
        const heading = document.createElement("strong");
        heading.className = "hero-applied-title";
        heading.textContent = heroText(perks.length ? "modifiers" : "noModifiers");
        container.append(heading);
        if (perks.length) {
            appendHeroPerks(container, perks);
        }
    } else if (perks.length) {
        const effects = document.createElement("div");
        effects.className = "hero-ability-effects";
        for (const perk of perks) {
            const line = document.createElement("div");
            line.className = "hero-perk-effect";
            line.innerHTML = AddTagIconsForStatusEffects(perk.description);
            effects.append(line);
        }
        card.querySelector("#abilityMods .ability-notes").before(effects);
    }
    return container;
}

// Signature grants kept in ExtraToolTips rather than the skill's abilities list.
const heroSignatureGrants = {
    5046586575303: "hs_chaos_pulse", 5046586575294: "hs_eldritch_truth", 5046586575299: "hs_possession",
    5046586575322: "hs_cosmic_pulse", 5046586575318: "hs_havoc_pulse",
    5046586575314: "hs_greater_possession", 5046586575329: "hs_enrapturing_truth",
    5046586575333: "hs_mind_shattering_truth", 5046586575310: "hs_puppeteers_possession"
};

function heroGrantedAbilities(source, ids) {
    const grants = source.abilities?.map(a => a.slug) ?? [];
    const dynamic = heroAbilitiesRpk[source.id]?.dynamic;
    if (dynamic && !dynamic.unless.some(id => ids.has(id))) grants.push(dynamic.slug);
    const key = source.resid;
    if (heroSignatureGrants[key]) {
        // Forgotten Tomes occupy slots two and four and never replace the first active.
        const label = heroAbilitiesRpk[source.id]?.label;
        if (label && [...ids].some(id => {
            if (!heroSignatureGrants[id] || id === key) return false;
            const other = findBy(jsonHeroSkills, "resid", id);
            return heroModifiersRpk[other?.id]?.some(rule => rule.label === label);
        })) return grants;
        grants.push(heroSignatureGrants[key]);
    }
    if (key === 5046586575310) grants.push("hs_puppeteers_domination");
    if (key === 5046586576674 && !ids.has(5046586575310)) grants.push(eldritchMindControlTextId);
    if (forgottenTomeAbilities[key]) grants.push(...forgottenTomeAbilities[key]);
    if (dragonSignatureAbilities[key] && dragonSignatureAbilities[key] !== dragonLifeStealSource) {
        grants.push(dragonSignatureAbilities[key]);
    }
    return grants;
}

function heroPassiveInfo(grant) {
    if (grant.slug) return findBy(jsonUnitAbilitiesLocalized, "slug", grant.slug);
    if (grant.extra) {
        const extra = findBy(jsonExtraTooltips, "slug", grant.extra);
        const text = document.documentElement.lang === "ru" ? extra?.heroTooltipRU : extra;
        if (text?.description) return { ...text, icon: grant.icon };
    }
    const text = tooltipReference(grant.ref);
    if (text?.description) return { name: text.name, description: text.description, icon: grant.icon };
}

function heroPassiveTooltip(info, sources) {
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.className = "hero-tooltip-title";
    const icon = document.createElement("img");
    icon.src = "/rbbp/Icons/UnitIcons/" + info.icon + ".png";
    icon.alt = "";
    icon.width = icon.height = 36;
    title.append(icon, heroSkillName(info));
    const origin = document.createElement("div");
    origin.className = "hero-tooltip-subtitle";
    origin.textContent = heroText("grantedBy") + sources.join(", ");
    const detail = document.createElement("div");
    detail.innerHTML = AddTagIconsForStatusEffects(info.description);
    content.append(title);
    if (sources.length) content.append(origin);
    content.append(detail);
    return content;
}

function getHeroUnitTypes(selected) {
    const giant = rulerOrigin === "Giant";
    const key = giant ? rulerSubType : rulerOrigin;
    const base = heroRulerTypesRpk[key];
    if (!base) return new Map();
    const options = giant ? heroOptions.actionDropdownOriginGiant : heroOptions.actionDropdownOrigin;
    const [en, ru] = options[key];
    const name = document.documentElement.lang === "ru" ? ru : en;
    const types = new Map(base.map(slug => [slug, new Set([name])]));
    for (const skill of selected) {
        for (const slug of heroSkillTypesRpk[skill.resid] ?? []) {
            if (!types.has(slug)) types.set(slug, new Set());
            types.get(slug).add(heroSkillName(getLocalizedHeroSkill(skill)));
        }
    }
    return types;
}

function renderHeroUnitTypes(types) {
    const list = document.getElementById("hero-unit-types");
    list.replaceChildren();
    function append(id, info, sources) {
        const item = document.createElement("span");
        item.tabIndex = 0;
        item.dataset.unitType = id;
        const image = document.createElement("img");
        image.src = "/rbbp/Icons/UnitIcons/" + info.icon + ".png";
        image.alt = heroSkillName(info);
        item.append(image);
        list.append(item);
        addTooltipListeners(item, () => heroPassiveTooltip(info, sources), undefined, true, true);
    }
    for (const [slug, sources] of types) {
        const info = findBy(jsonUnitAbilitiesLocalized, "slug", slug);
        if (info) append(slug, info, [...sources]);
    }
    list.parentElement.hidden = !list.childElementCount;
}

function renderHeroPassives(selected, types) {
    const list = document.getElementById("hero-passive-list");
    const entries = new Map();
    function add(grant, sourceName) {
        const key = grant.slug ?? grant.ref;
        const original = heroPassiveInfo(grant);
        const info = original && grant.icon ? { ...original, icon: grant.icon } : original;
        if (!info?.description || !info.icon) return;
        if (!entries.has(key)) entries.set(key, { info, sources: new Set() });
        entries.get(key).sources.add(sourceName);
    }
    for (const type of types.keys()) {
        const info = findBy(jsonUnitAbilitiesLocalized, "slug", type);
        for (const slug of heroTypePassivesRpk[type] ?? []) add({ slug }, heroSkillName(info));
    }
    for (const source of selected) {
        for (const grant of heroPassiveGrantsRpk[source.resid] ?? []) {
            if (grant.unless && selected.some(skill => skill.resid === grant.unless)) continue;
            const display = source.resid === 4514010634590 ? { ...grant, icon: source.icon } : grant;
            add(display, heroSkillName(getLocalizedHeroSkill(source)));
        }
    }
    list.replaceChildren();
    for (const [key, entry] of entries) {
        const { info } = entry;
        const sources = [...entry.sources];
        const icon = document.createElement("img");
        icon.src = "/rbbp/Icons/UnitIcons/" + info.icon + ".png";
        icon.alt = heroSkillName(info) + ". " + heroText("grantedBy") + sources.join(", ");
        icon.dataset.passive = key;
        icon.tabIndex = 0;
        list.append(icon);
        addTooltipListeners(icon, () => heroPassiveTooltip(info, sources), undefined, true, true);
    }
    if (!entries.size) list.textContent = heroText("noPassives");
}

function renderHeroAbilities() {
    const list = document.getElementById("hero-ability-list");
    if (!list) return;
    const ids = new Set([...currentSelectedSkillsArray, ...currentsignatureSelectionsArray, ...getHeroSignatures().filter(Boolean)]);
    const selected = [...ids].map(id => findBy(jsonHeroSkills, "resid", id)).filter(Boolean);
    const types = getHeroUnitTypes(selected);
    renderHeroPassives(effectiveHeroProperties(selected), types);
    renderHeroUnitTypes(types);
    // Place an upgraded ability in the original slot, regardless of purchase order.
    const upgrades = new Map();
    for (const skill of selected) {
        const parent = heroAbilitiesRpk[skill.id]?.replaces;
        if (parent && skill.abilities?.some(a => findBy(jsonUnitAbilities, "slug", a.slug)?.accuracy)) {
            upgrades.set(parent, skill);
        }
    }
    const seen = new Set();
    list.replaceChildren();
    for (const original of selected) {
        let source = original;
        const path = new Set();
        while (upgrades.has(source.id) && !path.has(source.id)) {
            path.add(source.id);
            source = upgrades.get(source.id);
        }
        for (const slug of heroGrantedAbilities(source, ids)) {
            if (seen.has(slug)) continue;
            const reference = slug === dragonStormcallTextId || slug === eldritchMindControlTextId;
            const rule = heroAbilitiesRpk[source.id];
            const ability = rule?.dynamic?.slug === slug ? dynamicEvocationCard(rule)
                : reference ? { slug, icon: slug === dragonStormcallTextId ? source.icon : "hs_eldritch_mind_control" }
                : ReturnSkillItself(slug, rulerSubType, false);
            if (!reference && !ability?.accuracy) continue;
            if (reference) {
                const text = slug === dragonStormcallTextId ? getDragonStormcallDescription() :
                    findBy(jsonAllFromPOLocalized, "id", slug);
                if (!text?.description) continue;
                Object.assign(ability, slug === dragonStormcallTextId ? text : { name: text.name, description: text.description });
            }
            if (ability.heroTooltipRU && document.documentElement.lang === "ru") {
                Object.assign(ability, ability.heroTooltipRU);
                if (ability.accuracy === "Always Hits") ability.accuracy = "Всегда попадает в цель";
            }
            seen.add(slug);
            applyHeroAbilityUpgrades(ability, rulerSubType, source);
            const button = document.createElement("button");
            button.type = "button";
            button.dataset.ability = slug;
            button.setAttribute("aria-label", ability.name);
            button.setAttribute("aria-haspopup", "dialog");
            const icon = document.createElement("img");
            icon.src = "/rbbp/Icons/UnitIcons/" + ability.icon + ".png";
            icon.style.backgroundImage = "url(/rbbp/Icons/Interface/" + GetAbilityBackground(ability.damage, ability.preferredDamage) + ".png)";
            icon.alt = "";
            button.append(icon);
            const count = ability.modifiers?.filter(m => m.perkId).length;
            if (count) {
                const badge = document.createElement("span");
                badge.textContent = count;
                button.append(badge);
            }
            list.append(button);
            addTooltipListeners(button, () => heroReferences.then(() => heroAbilityCard(ability, false)), undefined, true, true);
            button.onclick = () => {
                closeTooltips();
                const dialog = document.getElementById("hero-ability-detail");
                const body = document.getElementById("hero-ability-content");
                document.getElementById("hero-ability-title").textContent = ability.name;
                body.replaceChildren(heroAbilityCard(ability, true));
                dialog.showModal();
                dialog.scrollTop = 0;
                HandleExtraTooltips(body);
            };
        }
    }
    if (!seen.size) list.textContent = heroText("noAbilities");
}
