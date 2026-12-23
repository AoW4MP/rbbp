// Run with node Tools/dev/test_hero_rules.cjs from the wiki root.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const jsonHeroSkills = require("../../Data/EN/HeroSkills.json");
const jsonUnitAbilities = require("../../Data/EN/Abilities.json");
const js = fs.readFileSync("Data/Hero.js", "utf8");
const logic = js.slice(js.indexOf("function effectiveHeroProperties"), js.indexOf("function ReturnSkillItself"));
for (const language of ["RU", "EN"]) {
    const localized = require("../../Data/" + language + "/HeroSkills.json");
    const indices = new WeakMap();
    function findBy(list, key, value) {
        if (!indices.has(list)) indices.set(list, {});
        const index = indices.get(list);
        index[key] ??= new Map(list.map(entry => [entry[key], entry]));
        return index[key].get(value);
    }
    const hero = id => findBy(jsonHeroSkills, "id", id);
    const ctx = vm.createContext({
        jsonAllFromPOLocalized: require("../../Data/" + language + "/all.json"),
        jsonHeroSkills, jsonUnitAbilities, findBy, heroText: key => key,
        jsonUnitAbilitiesLocalized: require("../../Data/" + language + "/Abilities.json"),
        getLocalizedHeroSkill: s => findBy(localized, "resid", s.resid),
        heroSkillName: s => s.name, document: { documentElement: { lang: language.toLowerCase() } },
        getHeroSignatures: () => [], currentsignatureSelectionsArray: [], currentSelectedSkillsArray: []
    });
    vm.runInContext(fs.readFileSync("Data/HeroAbilityRules.js", "utf8") + logic, ctx);
    const origins = JSON.parse(vm.runInContext("JSON.stringify(heroRulerTypesRpk)", ctx));
    const types = JSON.parse(vm.runInContext("JSON.stringify(heroSkillTypesRpk)", ctx));
    assert.deepEqual(origins.Dragon, ["000003e30000426c"]);
    assert.deepEqual(origins.Eldritch, ["000003e300004802"]);
    assert.deepEqual(origins.Vampire, ["000003e500001a37"]);
    assert.deepEqual(types[5003636903564], ["000003e300004968"]);
    assert.deepEqual(types[5003636903580], ["000003fe0000001c", "000003e3000051e7"]);
    for (const slug of [...Object.values(types), ...Object.values(origins)].flat()) {
        const unitType = findBy(ctx.jsonUnitAbilitiesLocalized, "slug", slug);
        assert.ok(unitType?.description && fs.existsSync("Icons/UnitIcons/" + unitType.icon + ".png"));
    }
    const typeGrants = JSON.parse(vm.runInContext("JSON.stringify(heroTypePassivesRpk)", ctx));
    assert.deepEqual(typeGrants[origins.Dragon[0]], ["000003e300004e71"]);
    assert.deepEqual(types[5003636903580].flatMap(t => typeGrants[t]), ["0000049700000533", "0000049300000407"]);
    for (const slug of Object.values(typeGrants).flat()) {
        const passive = findBy(ctx.jsonUnitAbilitiesLocalized, "slug", slug);
        assert.ok(passive?.description && !passive.accuracy && fs.existsSync("Icons/UnitIcons/" + passive.icon + ".png"));
    }
    const passives = JSON.parse(vm.runInContext("JSON.stringify(heroPassiveGrantsRpk)", ctx));
    const grants = id => passives[hero(id).resid] ?? [];
    assert.deepEqual(grants("hs_warrior_undying_warrior"), [{ slug: "0000035700000332" }]);
    assert.deepEqual(grants("hs_warrior_killing_momentum"), [{ slug: "000003e300004ef4" }]);
    assert.deepEqual(grants("nature_transformation_dragon_signature_skill"), [{ slug: "000004c0000006ba" }]);
    assert.deepEqual(grants("hs_warrior_berserker"), []);
    assert.deepEqual(grants("shadow_aspect_minor_transformation_dragon_signature_skill"), []);
    assert.deepEqual(grants("hs_tail_swipe"), []);
    assert.deepEqual(grants("hs_warrior_keen_edge"), []);
    assert.deepEqual(grants("hs_warrior_willbreaker"), [
        { ref: "GLOBAL.PROPERTIES.HS_SPIRITBREAKER_MOD", icon: "0000048D00001019" }, { slug: "000003e3000049bf" }
    ]);
    assert.deepEqual(grants("es_signature_madcaster_signature").map(g => g.extra), ["expert_channeling"]);
    const references = require("../../Data/" + language + "/reference_tooltips.json");
    for (const id of ["hs_lead_by_example", "order_elder_dragon_signature_skill", "nature_elder_dragon_signature_skill"]) {
        const entries = grants(id);
        assert.equal(entries.length, 1, id);
        const description = references[entries[0].ref].description;
        assert.doesNotMatch(description, /<hp>|<defense>|<resistance>/);
        assert.ok(description.includes(id.startsWith("nature") ? "10" : "+5"));
    }
    assert.ok(!vm.runInContext("heroModifiersRpk.hs_lead_by_example", ctx));
    const call = vm.runInContext("heroAbilitiesRpk.astral_elder_dragon_signature_skill", ctx);
    assert.deepEqual([call.cooldown, call.distance, call.turns], [2, 2, 3]);
    assert.ok(fs.existsSync("Icons/UnitIcons/" + call.icon + ".png"));
    const willbreaker = references["GLOBAL.PROPERTIES.HS_SPIRITBREAKER_MOD"].description;
    assert.match(willbreaker, /GLOBAL.PROPERTIES.WEAKENED/);
    assert.match(willbreaker, /GLOBAL.PROPERTIES.REMORSE/);
    assert.doesNotMatch(willbreaker, /HS_SPIRITBREAKER_MOD|VICIOUS_KILLER/);
    for (const [id, entries] of Object.entries(passives)) {
        const keys = entries.map(g => g.slug ?? g.ref ?? id);
        assert.equal(new Set(keys).size, entries.length);
        for (const grant of entries) {
            const info = grant.ref && !grant.extra ? references[grant.ref] :
                grant.slug ? findBy(ctx.jsonUnitAbilitiesLocalized, "slug", grant.slug) : grant;
            assert.ok(info && !info.accuracy && (grant.ref || info.description), id);
            assert.ok(fs.existsSync("Icons/UnitIcons/" + (grant.icon ?? info.icon) + ".png"), id);
        }
    }
    function preview(id, ...perks) {
        ctx.currentSelectedSkillsArray = perks.map(key => hero(key).resid);
        const a = structuredClone(findBy(ctx.jsonUnitAbilitiesLocalized, "slug", hero(id).abilities[0].slug));
        ctx.applyHeroAbilityUpgrades(a, "OrderDragon");
        return a;
    }
    const abilities = vm.runInContext("heroAbilitiesRpk", ctx);
    const properties = vm.runInContext("heroPropertyReplacementsRpk", ctx);
    vm.runInContext(js.slice(js.indexOf("const dragonStormcallTextId"), js.indexOf("const heroSignatureReferenceKeys")) +
        js.slice(js.indexOf("function getDragonStormcallDescription"), js.indexOf("function LinkHeroSignatureAbilities")) +
        js.slice(js.indexOf("const heroSignatureGrants"), js.indexOf("function heroPassiveInfo")), ctx);
    const spellLinks = vm.runInContext("heroSpellUnlocksRpk", ctx);
    const spells = require("../../Data/" + language + "/Spells.json");
    for (const ids of Object.values(spellLinks)) for (const id of ids) {
        const spell = findBy(spells, "resid", id);
        assert.ok(spell?.name && spell.description, id);
    }
    assert.equal(spellLinks[5046586575926][0], 5046586575942);
    assert.equal(spellLinks[5046586575836].length, 2);
    assert.equal(passives[5046586575299][0].unless, 5046586575314);
    for (const [first, upgrades] of [[5046586575303,[5046586575322,5046586575318]],
        [5046586575299,[5046586575314,5046586575310]], [5046586575294,[5046586575329,5046586575333]]]) {
        const source = findBy(jsonHeroSkills, "resid", first);
        for (const tome of vm.runInContext("Object.keys(forgottenTomeAbilities).map(Number)", ctx)) {
            const ids = new Set([first,tome]);
            assert.equal(ctx.heroGrantedAbilities(source, ids).length, 1);
            for (const upgrade of upgrades) assert.equal(ctx.heroGrantedAbilities(source, new Set([...ids, upgrade])).length, 0);
        }
    }
    const special = vm.runInContext("({...heroSignatureGrants, ...dragonSignatureAbilities})", ctx);
    const extras = require("../../Data/GEN/ExtraToolTips.json");
    const cards = new Map(ctx.jsonUnitAbilitiesLocalized.map(a => [a.slug, a]));
    for (const [discipline, channel] of Object.entries({storms: "lightning", earth: "physical", flames: "fire", frost: "frost"})) {
        const source = hero("hs_mage_discipline_of_" + discipline);
        const rule = abilities[source.id];
        const ids = new Set([source.resid]);
        const granted = () => ctx.heroGrantedAbilities(source, ids).includes("000004c000000bfc");
        assert.ok(granted());
        assert.equal(rule.dynamic.unless.length, 5);
        for (const upgrade of rule.dynamic.unless) {
            ids.add(upgrade);
            assert.ok(!granted());
            ids.delete(upgrade);
            assert.ok(granted());
        }
        const card = ctx.dynamicEvocationCard(rule);
        assert.equal(card.damage, "20<damage" + channel + "></damage" + channel + ">");
        assert.ok(fs.existsSync("Icons/UnitIcons/" + card.icon + ".png"));
        ctx.currentSelectedSkillsArray = [source.resid, hero("hs_mage_empowered_evocations").resid];
        ctx.applyHeroAbilityUpgrades(card, "OrderDragon", source);
        assert.match(card.damage, /^30</);
    }
    const active = s => {
        if (abilities[s.id]?.dynamic) return ctx.dynamicEvocationCard(abilities[s.id]);
        if (s.id === "astral_elder_dragon_signature_skill") return { ...ctx.getDragonStormcallDescription(), slug: special[s.resid] };
        // Pantheon traits are outside the selectable trees. Ice Nova has no wiki card.
        // Match using its RPK action and damage fields only (447A -> 447E).
        if (s.id === "frost_reaper_hero_skill_normal") return { slug: "000004970000447A",
            accuracy: true, actionPoints: "<fullaction></fullaction>", damage: "16<damagefrost></damagefrost>" };
        if (s.id === "fiery_seductor_hero_skill_normal") return cards.get("kiss_of_seduction_ability_0000049700003B0A");
        const slug = special[s.resid];
        return s.abilities?.map(a => cards.get(a.slug)).find(a => a?.accuracy) ??
            (slug && (cards.get(slug) ?? extras.find(a => a.slug === slug)));
    };
    const sources = new Map();
    for (const [id, rule] of Object.entries(abilities)) {
        const path = [id];
        while (abilities[path[0]]?.replaces) {
            const prev = abilities[path[0]].replaces;
            assert.ok(!path.includes(prev) && abilities[prev], id);
            path.unshift(prev);
        }
        const source = path.findLast(k => active(hero(k)));
        if (!source) continue;
        const upgrades = path.slice(path.indexOf(source) + 1);
        sources.set(id, {source, upgrades});
        if (!rule.replaces) continue;
        const result = id.endsWith("_breath") ? preview(id) : preview(path[0], ...path.slice(1).reverse());
        if (!id.endsWith("_breath")) assert.ok(result.modifiers.some(m => m.perkId === hero(id).resid), id);
        const finalTags = ctx.resolveHeroAbilityTags(rule, path.slice(1).map(hero)).tags;
        assert.deepEqual(JSON.parse(JSON.stringify(result.requisites)), JSON.parse(JSON.stringify(ctx.heroAbilityRequisites(finalTags))), id);
        if (rule.override) {
            assert.equal(result.name, findBy(ctx.jsonAllFromPOLocalized, "id", rule.override.name).name);
            assert.doesNotMatch(result.description, /undefined|[{}]/);
            for (const n of Object.values(rule.override.values)) assert.ok(result.description.includes(String(n)));
            assert.equal(result.modifiers.filter(m => m.includedInDescription).length, upgrades.length);
            assert.ok(result.notes.some(n => n.note.includes(": " + rule.cooldown + " ")));
        } else if (active(hero(id)) && !id.endsWith("_breath")) assert.equal(result.slug, active(hero(id)).slug);
    }
    for (const [key, parent] of Object.entries(properties)) {
        assert.deepEqual(Array.from(ctx.effectiveHeroProperties([hero(parent), hero(key)]), s => s.id), [key]);
    }
    const modifiers = vm.runInContext("heroModifiersRpk", ctx);
    const missing = new Set();
    let pairs = 0, hits = 0;
    for (const [id, {source, upgrades}] of sources) {
        const initial = active(hero(source));
        const activeRule = ctx.resolveHeroAbilityTags(abilities[id], upgrades.map(hero));
        for (const perk of jsonHeroSkills) {
            const card = {...initial, modifiers: [...(initial.modifiers ?? [])]};
            ctx.currentSelectedSkillsArray = [...upgrades.map(k => hero(k).resid), perk.resid];
            ctx.applyHeroAbilityUpgrades(card, "OrderDragon", hero(source));
            pairs++;
            const matches = modifiers[perk.id]?.some(rule => (!rule.crit || initial.damage) &&
                ctx.matchesHeroAbility(rule, activeRule, initial, new Set()));
            // Origins supply the base breath. A skill's own plugin isn't a perk on itself.
            if (matches && perk.id !== id && !perk.id.startsWith("base_dragon_") &&
                !card.modifiers.some(m => m.perkId === perk.resid)) missing.add(perk.id);
            for (const m of card.modifiers ?? []) {
                if (!m.perkId) continue;
                assert.ok(m.description && !/undefined|NaN/.test(m.description), id + " " + perk.id);
                if (m.perkId === perk.resid) hits++;
            }
        }
    }
    assert.deepEqual([...missing], []);
    assert.equal(sources.size, Object.keys(abilities).length);
    assert.ok(!preview("hs_ranger_snapshot", "hs_ranger_knockback_snapshot").notes.some(
        n => /Zone of Control|зоны контроля/i.test(n.note)));
    console.log(language, sources.size, pairs, hits);
    // Numeric expectations independent of the exported modifier table. The
    // circle and jump targeters lack the single-shot tag, even for one AP.
    const damageOf = (id, ...skills) => Object.fromEntries(Array.from(
        preview(id, ...skills).damage.matchAll(/(\d+)<damage([a-z]+)>/gi),
        m => [m[2].toLowerCase(), Number(m[1])]));
    for (const [throwId, channel, giant, sunder, area, base, extra] of [
        ["ice", "frost", "frost", "ice", "large_ice_boulder", 25, 20],
        ["flame", "fire", "fire", "flame", "large_flame", 25, 20],
        ["boulder", "physical", "rock", "boulder_rock", "large_boulder", 25, 20],
        ["lightning", "lightning", "storm", "lightning", "chain_lightning", 15, 10]
    ]) {
        const id = "hs_hurl_" + throwId;
        const split = "hs_sundering_" + sunder;
        const power = "hs_empowered_throw_" + giant + "_giant";
        for (const [skills, amount] of [
            [[], base], [[split], base + 10], [[split, power], base + 10 + extra],
            [[power, split], base + 10 + extra], [["hs_" + area, power], base + 10]
        ]) {
            assert.deepEqual(damageOf(id, ...skills), { [channel]: amount }, [id, ...skills].join(" "));
            if (skills.includes(power)) {
                const effect = preview(id, ...skills).modifiers.find(m => m.perkId === hero(power).resid);
                assert.ok(effect.description.includes("+" + (skills.includes(split) ? extra : 10)), id);
                assert.ok(!effect.description.includes("<br>"));
            }
        }
    }
    const attack = "hs_warrior_cleaving_sweep";
    for (const [id, channel] of Object.entries({
        hs_frost_strikes: "frost", hs_lightning_strikes: "lightning", hs_blight_strikes: "blight",
        hs_searing_steel: "fire", hs_zealous: "spirit", fiery_seductor_hero_skill_normal: "fire"
    })) assert.deepEqual(damageOf(attack, id), { physical: 20, [channel]: 2 }, id);
    assert.deepEqual(damageOf(attack, "hs_defender_leaden_blows"), { physical: 22 });
    assert.deepEqual(damageOf(attack, "hs_sundering_ice", "hs_mage_amplifying_elements"), { physical: 20 });
    const singleShot = findBy(ctx.jsonAllFromPOLocalized, "id", "ABILITYREQ@SINGLE_SHOT").hyperlink;
    for (const [id, first, second] of [
        ["hs_hurl_boulder", "hs_large_boulder", "hs_massive_boulder"],
        ["hs_hurl_ice", "hs_large_ice_boulder", "hs_massive_ice_boulder"],
        ["hs_hurl_flame", "hs_large_flame", "hs_massive_flame"]
    ]) {
        for (const upgrades of [[first], [first, second], [second, first]]) {
            const card = preview(id, ...upgrades);
            assert.equal(card.requisites.length, 1);
            assert.notEqual(card.requisites[0].requisite, singleShot);
            assert.match(card.actionPoints, /singleuseaction/);
        }
    }
    assert.equal(preview("hs_ranger_snapshot", "hs_ranger_knockback_snapshot").requisites.length, 2);
    assert.ok(preview("vampire_signature_exsanguinate").requisites.some(r => r.requisite === singleShot));
    assert.deepEqual(damageOf("vampire_signature_exsanguinate", "hs_zealous"), { physical: 40, spirit: 4 });
    const flight = hero("hs_vampiric_flight");
    const flightGrants = grants(flight.id);
    assert.equal(flightGrants.length, 1);
    assert.equal(flightGrants[0].icon, flight.icon);
    assert.equal(references[flightGrants[0].ref].description,
        require("../../Data/" + language + "/HeroSkills.json").find(s => s.resid === flight.resid).description);
    const defiler = "vampire_signature_defiler";
    const dispel = findBy(ctx.jsonUnitAbilitiesLocalized, "slug", hero(defiler).abilities[0].slug).description;
    for (const id of ["hs_siphon_blood", "hs_tail_swipe"]) {
        const text = preview(id, defiler).modifiers.find(m => m.perkId === hero(defiler).resid).description;
        assert.ok(text.includes(dispel), text);
        assert.equal(text.includes("+10%"), id === "hs_siphon_blood");
    }
    const blight = preview("vampire_signature_bloodblight", "vampire_signature_spreading_blight");
    assert.match(blight.description, /^[^<]*4[^<]*3/);
    const march = preview("vampire_signature_gravemarch", "vampire_signature_elite_march");
    assert.match(march.description, /III.*IV.*4 <turn>/s);
    assert.doesNotMatch(march.description, /eventColor|undefined/);
    const purify = "hs_battlesaint_purifying_fervor";
    for (const id of [purify, "hs_battlesaint_warriors_fervor"]) {
        const result = preview(id, purify);
        const added = result.modifiers.filter(m => m.perkId === hero(purify).resid);
        assert.equal(added.length, 1);
        assert.match(added[0].description, /1.*2/s);
        assert.doesNotMatch(added[0].description, /temphp/);
    }
    assert.equal(preview("hs_comet_breath", "shadow_order_frostbreath_dragon_signature_skill").preferredDamage, "frost");
    const shadow = "shadow_aspect_minor_transformation_dragon_signature_skill";
    const shadowText = id => preview(id, shadow).modifiers?.find(m => m.perkId === hero(shadow).resid)?.description;
    assert.equal(shadowText("hs_tail_swipe"),
        findBy(ctx.jsonUnitAbilitiesLocalized, "slug", "deathly_exhaust_ability_0000049700000DE0").modifiers[0].description);
    assert.match(shadowText("hs_defender_pushing_attack"), /2x/);
    assert.equal(shadowText("hs_warrior_second_wind"), undefined);
    for (const id of ["hs_ranger_martial_expertise", "hs_spellblade_spellblade_expertise",
        "chaos_aspect_minor_transformation_dragon_signature_skill", "hs_warrior_berserker"]) {
        const text = preview("hs_tail_swipe", id).modifiers.find(m => m.perkId === hero(id).resid).description;
        assert.match(text, /%/);
        assert.doesNotMatch(text, /<(hp|defense|resistance)>/i);
    }
    const empowered = "hs_warlock_empowered_pacts";
    const hex = "hs_warlock_hex_pact", blood = "hs_warlock_blood_pact";
    const effects = (ability, perk) => (ability.modifiers ?? []).filter(m => m.perkId === hero(perk).resid);
    for (const extra of [[], ["hs_warlock_hex_of_broken_spirit", "hs_warlock_pact_of_eternal_servitude"]]) {
        const curse = effects(preview(hex, empowered, ...extra), empowered);
        assert.equal(curse.length, 1);
        assert.match(curse[0].description, /Disrupted|Под помехами/i);
        assert.doesNotMatch(curse[0].description, /20%/);
        const pact = preview(blood, empowered, ...extra);
        assert.equal(effects(pact, empowered).length, 1);
        assert.equal(effects(pact, empowered)[0].description.match(/20%/g).length, 2);
        assert.equal(pact.critBonus, undefined);
    }
    const unstable = "hs_warlock_unstable_summons";
    assert.deepEqual(grants(unstable), []);
    assert.deepEqual(grants("hs_warlock_infested_summons").filter(g => g.slug === "0000049700000252"), []);
    assert.equal(vm.runInContext("heroModifiersRpk.hs_warlock_unstable_summons[0].summons[0]", ctx), "000004c000000be2");
    for (const id of ["hs_warlock_raise_undead", "hs_warlock_awaken_corrupted_soul"]) {
        assert.equal(effects(preview(id, unstable), unstable).length, 1);
    }
    for (const id of ["hs_limited_breath", "hs_warrior_cleaving_sweep", "hs_ranger_snapshot", "hs_warrior_second_wind"]) {
        for (const perk of ["hs_warlock_feed_on_despair", "hs_warlock_willbreaker", "hs_warrior_willbreaker",
            "hs_death_knight_willbreaker", unstable, empowered, "hs_warlock_transfer_life"]) {
            assert.equal(effects(preview(id, perk), perk).length, 0, id + " / " + perk);
        }
    }
    const keen = "hs_warrior_keen_edge";
    const fiend = "chaos_transformation_dragon_signature_skill";
    for (const id of ["hs_warrior_cleaving_sweep", "hs_ranger_snapshot", "hs_line_breath"]) {
        assert.equal(preview(id, fiend).critBonus, 15);
        assert.equal(preview(id, fiend, keen).critBonus, 35);
        assert.equal(preview(id, keen).critBonus, 20);
    }
    assert.equal(preview("hs_warrior_second_wind", fiend).critBonus, undefined);
    assert.equal(preview("hs_warrior_cleaving_sweep", fiend, keen,
        "chaos_aspect_minor_transformation_dragon_signature_skill").critBonus, 55);
    for (const id of ["hs_line_breath", "hs_warrior_cleaving_sweep", "hs_ranger_snapshot"]) {
        assert.equal(preview(id, keen).critBonus, 20);
        assert.equal(preview(id).critBonus, undefined);
    }
    assert.equal(preview("hs_line_breath", keen, "chaos_aspect_minor_transformation_dragon_signature_skill").critBonus, 40);
    assert.equal(preview("hs_warrior_second_wind", keen).critBonus, undefined);
    const melee = ["hs_warrior_berserker", "hs_warrior_fighting_i", "hs_warrior_fighting_ii"];
    const strikes = "hs_warrior_sundering_strikes";
    const sweep = preview("hs_warrior_cleaving_sweep", ...melee, strikes);
    assert.match(sweep.damage, /^26</);
    assert.match(sweep.modifiers.at(-1).description, /60%/);
    const swipe = preview("hs_tail_swipe");
    assert.doesNotMatch(swipe.description, /after use|После использования/i);
    const bash = preview("hs_tail_swipe", "hs_tail_bash");
    assert.match(bash.modifiers.at(-1).description, /60%/);
    const defensive = preview("hs_tail_swipe", "hs_defensive_swipe");
    assert.match(defensive.modifiers.at(-1).description, /Defense Mode|защитную позицию/i);
    assert.doesNotMatch(defensive.modifiers.at(-1).description, /60%/);
    const tail = preview("hs_tail_swipe", ...melee, strikes);
    assert.doesNotMatch(tail.modifiers.at(-1).description, /60%|90%/);
    assert.match(preview("hs_warrior_cleaving_sweep").damage, /^20</);
    assert.match(preview("hs_line_breath", ...melee).damage, /^30<damagespirit>/);
    assert.match(preview("hs_line_breath").modifiers[0].description, /60%.*1 /);
    assert.match(preview("hs_limited_breath").modifiers[0].description, /30%/);
    ctx.getHeroSignatures = () => [4273492487857, "", "", ""];
    const aspect = preview("hs_line_breath", "hs_quickened_breath");
    assert.match(aspect.damage, /^39</);
    assert.match(aspect.modifiers.find(m => m.perkId === 4273492487857).description, /90%/);
    assert.match(preview("hs_tail_swipe").damage, /^35</);
    ctx.getHeroSignatures = () => [];
    for (const id of ["hs_comet_breath", "hs_limited_breath", "hs_line_breath", "hs_cone_breath"]) {
        const pure = preview(id, "order_astral_purebreath_dragon_signature_skill");
        assert.match(pure.description, /врагам|enemies/);
        assert.match(pure.allyEffect.description, /25.*2 /);
        assert.match(pure.modifiers[0].description, id === "hs_limited_breath" ? /60%.*3\s*<turn>/ : /90%.*3\s*<turn>/);
        const life = preview(id, "nature_astral_lifebreath_dragon_signature_skill");
        assert.match(life.allyEffect.description, /20.*30%/);
        assert.equal(preview(id).allyEffect, undefined);
    }
    const storm = preview("hs_line_breath", "hs_quickened_breath", "astral_order_stormbreath_dragon_signature_skill");
    assert.match(storm.notes[0].note, /: 2 /);
    assert.match(storm.damage, /damagelightning.*damagespirit/);
    assert.match(preview("hs_mage_blast_evocation", "hs_mage_empowered_evocations").damage, /^30</);
    assert.match(preview("hs_hurl_ice", "hs_massive_ice_boulder", "hs_large_ice_boulder").notes.at(-1).note, /: 4 /);
    assert.match(preview("hs_siphon_blood", "hs_deep_hunger").notes.at(-1).note, /: 2 /);
    console.log(language, "OK");
}
