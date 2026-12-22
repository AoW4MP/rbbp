function factionData(ru, loadouts, ascension, prophecies, spellAffinities) {
  const D = Object.create(null),
    O = Object.create(null),
    schools = ["materium", "nature", "order", "astral", "shadow", "chaos"];
  const tr = (r, e) => (ru ? r : e);
  function ability(a) {
    if (!a) return "";
    const stats = [
      a.actionPoints,
      a.damage,
      a.range && tr("Дальность ", "Range ") + a.range,
      a.accuracy && tr("Точность ", "Accuracy ") + a.accuracy,
    ].filter(Boolean);
    const tags = (a.requisites || [])
      .map((v) => v.requisite?.replace(/\^[a-zA-Z]+(?:\{\d+\}[a-z]*)*/g, ""))
      .filter(Boolean);
    const effects = [
      tags.join(" · "),
      a.description,
      ...(a.modifiers || []).map((m) => m.description || m.name),
      ...(a.notes || []).map((m) => m.note || m.description),
    ].filter(Boolean);
    return (
      '<span class="skillBlock"><b>' +
      a.name +
      "</b>" +
      (stats.length
        ? '<span class="stats">' + stats.join(" · ") + "</span>"
        : "") +
      effects.map((v) => "<span>" + references(v) + "</span>").join("") +
      "</span>"
    );
  }
  const index = (rows, key) => new Map(rows.map((x) => [x[key], x]));
  const concepts = index(jsonAllFromPOLocalized, "id"),
    abilities = index(jsonUnitAbilitiesLocalized, "slug");
  const pairs = (en, localized) => {
    const byId = index(localized, "resid");
    return new Map(en.map((x) => [x.id, [x, byId.get(x.resid) || x]]));
  };
  const units = pairs(jsonUnits, jsonUnitsLocalized),
    spells = pairs(jsonSpells, jsonSpellsLocalized),
    upgrades = pairs(jsonStructureUpgrades, jsonStructureUpgradesLocalized),
    sieges = pairs(jsonSiegeProjects, jsonSiegeProjectsLocalized);
  function aff(raw) {
    return Array.from(
      String(raw)
        .replaceAll("arcana", "astral")
        .replaceAll("matter", "materium")
        .matchAll(
          /(\d*)\s*<(?:empire)?(materium|order|nature|shadow|chaos|astral)>/gi,
        ),
      (m) => Array(Number(m[1] || 1)).fill(schools.indexOf(m[2].toLowerCase())),
    ).flat();
  }
  // Resolve wiki references before combining individual effect descriptions.
  function references(text) {
    if (!text || typeof text !== "string") return text;
    const source = window.jsonReferenceDescriptionsLocalized;
    const key = cleanTranslation(text);
    return source && Object.hasOwn(source, key) ? source[key] : text;
  }
  const join = (rows) => rows.filter(Boolean).map(references).join("<br><br>");
  function add(id, g, name, d, p, meta = {}) {
    const n = sanitizeLocalizationMacros(
      (name || id).replace(/\^[a-zA-Z]+(?:\{\d+\}[a-z]*)+/g, ""),
    )
      .replace(/<[^>]+>/g, "")
      .trim()
      .replace(/\s+—$/, "");
    D[id] = {
      g,
      n,
      d: sanitizeLocalizationMacros(
        references(d || "")
          .replaceAll("\\<", "<")
          .replaceAll("\\>", ">")
          .replace(/\{(GLOBAL\.[\w.]+)\.Hyperlink\}/g, (token, key) => {
            const label = tooltipReference(key)?.name;
            return label
              ? "[hyperlink," +
                  key +
                  "]" +
                  sanitizeLocalizationMacros(label) +
                  "[/hyperlink]"
              : token;
          }),
      ),
      p,
      ...meta,
    };
  }
  function rules(x) {
    return {
      e: x.name,
      req: x.requirement,
      exclude: [
        ...(x.incompatible || []),
        ...(x.incompatible_society_traits || []),
      ].map((v) => v.name),
      a: aff(x.affinity),
    };
  }
  function prophecy(data, destiny) {
    const q = data[ru ? "RU" : "EN"];
    const clean = text => sanitizeLocalizationMacros(text
      .replace(/\|\|\[hyperlink,[^\]]+\].*?\[\/hyperlink\]/g, "")
      .replace(/\|\|.*?(?=\[\/hyperlink\]|>>|$)/g, "")
      .replace(/<eventColor>\{PlayerLeader\}<\/eventColor>/g, tr("Правитель", "Ruler"))
      .replace(/<<gen:<eventColor>\{EventRace\}<\/eventColor>>>/g, "")
      .replace(/<eventColor>\{EventRace\}<\/eventColor>/g, tr("народа", "faction"))
      .replace(/[a-z]?<eventColor>\{[123]\}<\/eventColor>/g, "")
      .replace(/acc,c(?=Приверженность)/g, "")
      .replace(/\[hyperlink,GLOBAL\.UNITS\.\](.*?)\[\/hyperlink\]/g, "<hyperlink>$1</hyperlink>")
      .replace(/ +\./g, "."));
    const heading = label => '<b class="level">' + label + '</b>';
    const lines = rows => rows.map(row => clean(row.html)).join("<br>");
    const objectives = q.objectives.map(row => {
      const goal = row.count ? heading(tr("Цель · ", "Target · ") + row.count) : "";
      const scores = (row.points || []).map(([event, score]) =>
        '<div class="questScore"><span>' + eventLabel(event) + '</span><b>' +
        (score > 0 ? "+" : "") + score + '</b></div>').join("");
      return goal + clean(row.html) + scores;
    });
    if (data.city) {
      const [, population, stability] = data.city;
      objectives.push("<population></population> " + tr("Население", "Population") + " · " + population,
        "<happiness></happiness> " + tr("Стабильность города", "City Stability") + " · " + stability + "+");
    }
    const defenders = data.defenders?.map(stack => stack.map(({unit,count}) =>
      count + " × " + jsonUnitsLocalized.find(u => u.resid === unit)?.name).join(", "));
    // The exported start line combines the two stages of Destiny.
    const start = destiny ? q.start.map(line => ({...line, html: line.html.replace("+2", "+1")})) : q.start;
    const completion = destiny ? heading(tr("После выполнения", "On completion")) + lines(start) : "";
    return heading(clean(q.title)) + heading(tr("В начале", "At the start")) + lines(start) +
      heading(tr("Условия", "Objectives")) + objectives.join("<br>") +
      (defenders ? heading(tr("Защитники", "Defenders")) + defenders.map(line => "<div>" + line + "</div>").join("") : "") +
      completion + heading(tr("Награды", "Rewards")) + lines(q.rewards) +
      q.granted.map(([name, desc]) => heading(clean(name)) + clean(desc)).join("");
  }
  function eventLabel(event) {
    const key = event.replace(/ \(-?\d+p\)$/, "");
    if (!ru) return key;
    const names = {
      "Vassalize City":"Вассализация города", "Destroy Infestation":"Уничтожение вторжения",
      "Form Defensive Pact":"Оборонительный пакт", "Form Alliance":"Союз",
      "Slay Hero":"Убийство героя", "Defeat Empire":"Победа над империей",
      "Conquer City":"Захват города", "Explore Bronze Wonder":"Бронзовое чудо",
      "Explore Silver Wonder":"Серебряное чудо", "Explore Gold Wonder":"Золотое чудо",
      "Unlock Tome":"Открытие книги", "Construct SPI":"Особое улучшение провинции",
      "Construct City Structure":"Городское сооружение", "Claim Province":"Получение провинции",
      "Lose Province":"Потеря провинции", "Ruler slayed":"Убийство правителя",
      "Declare Justified War":"Объявление оправданной войны"
    };
    return names[key] || key.replace("Construct ", "").replace(" Structure", " · сооружение")
      .replace("/Hero", " / герой").replace("Enemy Unit is killed", "· гибель вражеского воина")
      .replace("Friendly Unit is killed", "· гибель своего воина").replace(/Unit (Dies|is killed)/, "· гибель воина")
      .replace("City Conquered", "· захват города").replace("City Razed", "· разрушение города");
  }
  for (const x of jsonFactionCreation) {
    const destiny = x.id.startsWith("vision_of_destiny_");
    const y = concepts.get(x.extraLookup) || concepts.get(x.objective) || {},
      z = concepts.get(x.extraLookup2) || y;
    add(
      x.id,
      x.type,
      z.wiki_title || z.hyperlink || z.name || z.title || x.name,
      prophecies[x.id] ? prophecy(prophecies[x.id], destiny) : y.description ||
        y.bio ||
        y.fpg_description ||
        (x.id === "simian" &&
          concepts.get("DLC@WAYSOFWAR@ESSENCE_FORCE@SKIN_MONKEY")?.bio) ||
        y.description_short ||
        join(
          Object.keys(y)
            .filter((k) => k.startsWith("objective_"))
            .map((k) => y[k]),
        ),
      "FactionCreation/" + x.id,
      {...rules(x), destiny},
    );
  }
  for (const x of jsonFactionCreation2) {
    if (!x.enabled || !["form", "society"].includes(x.type)) continue;
    const y = jsonFactionCreation2Localized.find((v) => v.icon === x.icon) || x;
    const bonuses = (x.starting_bonuses || []).map((b, i) => {
      if (b.structure_upgrade_slug)
        return upgrades.get(b.structure_upgrade_slug)?.[1].name;
      if (b.empire_progression_slug) {
        const en = jsonEmpire.find((t) => t.id === b.empire_progression_slug);
        return (
          jsonEmpireLocalized.find((t) => t.icon === en?.icon)?.name || en?.name
        );
      }
      return y.starting_bonuses?.[i]?.description || b.description;
    });
    add(
      x.id,
      x.type,
      y.name,
      join([...(y.effect_descriptions || []).map((b) => b.name), ...bonuses]) ||
        y.screen_description,
      "TraitIcons/" + x.icon,
      {
        ...rules(x),
        group: y.group_name || x.group_name,
        adaptation: x.group_name === "Adaptations",
        cost: x.point_cost,
        a: aff((x.affinities || []).map((a) => a.name)),
      },
    );
  }
  for (const x of jsonHeroAmbitions) {
    if (!x.available_to_rulers && !x.available_to_non_rulers) continue;
    const y = jsonHeroAmbitionsLocalized.find((v) => v.icon === x.icon) || x;
    add(
      "amb" + x.id,
      "amb",
      y.name,
      join([
        y.screen_description,
        ...(y.ambitions || []).map(
          (a) =>
            '<b class="level">' +
            (a.type === "major"
              ? tr("Главное стремление", "Major ambition")
              : tr("Малое стремление", "Minor ambition")) +
            "</b>" +
            a.screen_description +
            "<br><b>+" +
            a.reward_renown +
            " <renown></renown>" +
            "</b>" +
            (a.repeatable ? tr(" · Повторяемое", " · Repeatable") : "") +
            a.reward_properties
              .map(
                (v) =>
                  '<span class="skillBlock"><b>' +
                  v.name +
                  "</b>" +
                  v.screen_description +
                  "</span>",
              )
              .join(""),
        ),
      ]),
      "AmbitionIcons/" + x.icon,
      { r: x.available_to_rulers, h: x.available_to_non_rulers },
    );
  }
  jsonHeroGovernance.forEach((x, i) => {
    // The other nine governance records are ruler presets with Can Be Randomly Picked = false.
    if (
      !/^(trollkin|fortifying|specialist|nautical|scholarly|arcane|prospecting|agricultural|industrious|recruiting)_governor$/.test(
        x.id,
      )
    )
      return;
    const y = jsonHeroGovernanceLocalized[i];
    add(
      "gov" + x.id,
      "gov",
      y.name,
      join([
        ...y.level_data.map(
          (l) =>
            '<b class="level">' +
            tr("Уровень славы ", "Renown level ") +
            l.level +
            "</b>" +
            l.effect_description,
        ),
      ]),
      "GovernanceIcons/" + x.icon,
    );
  });

  const heroSkills = index(jsonHeroSkillsLocalized, "resid");
  function perk(id) {
    const k = "perk:" + id;
    if (D[k]) return k;
    const skill = heroSkills.get(id) || jsonHeroSkills.find(s => s.resid === id);
    if (!skill?.name) return null;
    const details = (skill.abilities || []).map(a => abilities.get(a.slug)).filter(Boolean);
    add(k, "perk", skill.name, join([skill.description, ...details.map(ability)]),
      skill.icon ? "UnitIcons/" + skill.icon : null);
    return k;
  }
  const equipment = pairs(jsonHeroItems, jsonHeroItemsLocalized);
  function item(k) {
    if (D["item:" + k]) return D["item:" + k];
    const [x, y] = equipment.get(k);
    // As in the forge, shield properties are absent from ability_slugs.
    const slugs = new Set(x.ability_slugs.map(a => a.slug));
    if (/^dragon_claw_.*_item_\(armored\)$/.test(k) || /_shield_tier_/.test(k)) {
      slugs.add("000003e300004c8a");
      slugs.add("000003e300004c8f");
    }
    const actions = [...slugs]
      .map(slug => abilities.get(slug))
      .filter(Boolean);
    add(
      "item:" + k,
      "item",
      y.name,
      (references(y.description) || "") + actions.map(a => {
        const card = "accuracy" in a ? GetAbilityToolTip(a) :
          CreatePassiveSlotToolTip(a.icon, a.name, a.description);
        card.classList.add("forge-types-ability");
        card.dataset.ability = a.slug;
        card.removeAttribute("id");
        card.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
        return card.outerHTML;
      }).join(""),
      "UnitIcons/" + x.icon,
    );
    return D["item:" + k];
  }
  for (const [id, set] of Object.entries(loadouts)) {
    const [weapon] = equipment.get(set.weapon);
    const primary = item(set.weapon),
      gear = set.gear.map((k) => {
        item(k);
        return "item:" + k;
      });
    add("loadout:" + id, "weapon", primary.n, primary.d, primary.p, {
      ...set,
      perks: (set.perks || []).map(perk).filter(Boolean),
      gear,
      cls: weapon.hero_classes.map((c) =>
        c.name.match(/<class(.*?)>/i)?.[1].toLowerCase(),
      ),
      types: weapon.hero_types.map((a) => a.name),
    });
  }
  for (const x of jsonFactionCreation.filter(
    (x) => x.requirement === "Dragon Lord",
  )) {
    const claw = D["item:dragon_claw_" + x.id + "_item"];
    if (claw)
      D[x.id].d = D[x.id].d.replace(
        /<hyperlink>[^<]*dragon claw item<\/hyperlink>/i,
        claw.n,
      );
  }
  function entry(src, k, g, n, d, p, link) {
    add(k, "entry", n, d, p, { link });
    const section = (O[src] ??= {});
    (section[g] ??= []).push(k);
  }
  // Ability names can be shared by attacks with different damage and effects.
  function actionLink(a) {
    const key = "planner.ability." + a.slug;
    window.jsonReferenceTooltipsLocalized[key] = {abilitySlug: a.slug};
    return '<hyperlink class="gameReference" data-key="' + key + '">' + a.name + '</hyperlink>';
  }
  function unit(src, id) {
    const pair = units.get(id);
    if (!pair) return;
    const [x, y] = pair;
    const role = (x.secondary_passives || []).find(p => getUnitTypeTag([p]));
    const tag = role ? getUnitTypeTag([role]) : "";
    const skills = (x.abilities || []).map(a => abilities.get(a.slug))
      .filter(a => a?.actionPoints)
      .map(a => '<div class="unitAction">' +
        (a.icon ? '<img alt="" src="/rbbp/Icons/UnitIcons/' + a.icon + '.png">' : "") +
        '<span>' + actionLink(a) + '</span><b>' + (a.damage || "") + '</b></div>');
    entry(src, "unit:" + id, tr("Воины", "Units"),
      (["", "I", "II", "III", "IV", "V"][x.tier] || x.tier) + " · " + y.name,
      '<div class="unitBrief">' + tag + " " + (abilities.get(role?.slug)?.name || "") +
      '<div class="unitStats"><hp></hp> ' + x.hp + '　<defense></defense> ' + x.armor +
      '　<resistance></resistance> ' + x.resistance + '　<mp></mp> ' + x.mp +
      '</div>' + skills.join("") + '</div>', null, "Units.html?unit=" + encodeURIComponent(id));
    D["unit:" + id].role = tag;
  }
  function spellDescription(spell, localized, skill, fallback) {
    const labels = ru ? ["Материя", "Природа", "Порядок", "Астрал", "Тень", "Хаос"] :
      ["Materium", "Nature", "Order", "Astral", "Shadow", "Chaos"];
    const affinity = (spellAffinities[spell.id] || []).map(name =>
      '<img class="spellSchool" alt="" src="/rbbp/Icons/Text/' + name + '.png"> ' +
      labels[schools.indexOf(name)]).join(" · ");
    const rank = skill.tier && (["","I","II","III","IV","V","VI","VII","VIII","IX","X"][skill.tier] || skill.tier);
    const meta = [rank && tr("Ранг ", "Tier ") + rank, localized.spellType || fallback.type, affinity];
    const cost = [spell.casting_cost, spell.operation_point_cost &&
      spell.operation_point_cost + (spell.tactical ? "<casttactical></casttactical>" : "<caststrategic></caststrategic>")].filter(Boolean).join(" ");
    const targets = localized.enchantment_requisites?.map(r => r.requisite).join(" · ");
    return '<div class="spellMeta">' + meta.filter(Boolean).join(" · ") + '</div>' +
      join([localized.description || fallback.description, targets,
        cost && tr("Стоимость заклинания · ", "Casting cost · ") + cost,
        spell.upkeep && tr("Содержание · ", "Upkeep · ") + spell.upkeep]);
  }
  for (const [id, [x]] of units) if (x.culture_name) unit(x.culture_name, id);
  for (const x of jsonTomes) {
    const k = x.id,
      y = jsonTomesLocalized.find((v) => v.resid === x.resid) || x;
    if (x.tier > 0)
      add(k, "book", y.name, y.gameplay_description, "TomeIcons/" + x.icon, {
        link: "Spells.html?tome=" + encodeURIComponent(k),
        rank: x.tier,
        perks: (ascension[k] || []).map(perk).filter(Boolean),
        a: aff(x.affinities),
      });
    y.passives?.forEach((a, i) =>
      entry(
        k,
        "pass:" + k + i,
        ru ? "Пассивные эффекты" : "Passives",
        a.name,
        a.description,
      ),
    );
    x.skills?.forEach((a, i) => {
      const b = y.skills?.[i] || a;
      if (a.unit_slug && units.has(a.unit_slug)) return unit(k, a.unit_slug);
      const [z, v] =
        spells.get(a.spell_slug) ||
        upgrades.get(a.upgrade_slug) ||
        sieges.get(a.siege_project_slug) ||
        [];
      const g =
        (b.type || "").replace(/<[^>]+>/g, "").trim() ||
        (ru ? "Исследования" : "Research");
      const p =
        a.spell_slug && z
          ? z.icon
            ? "SpellIcons/" + z.icon
            : "SummonIcons/" + z.id
          : null;
      entry(
        k,
        "skill:" + k + ":" + i,
        g,
        v?.name || b.name,
        a.spell_slug && z ? spellDescription(z, v, a, b) : v?.description || b.description,
        p,
        z
          ? "Spells.html?" +
              (a.spell_slug
                ? "spell"
                : a.siege_project_slug
                  ? "siege"
                  : "structure") +
              "=" +
              encodeURIComponent(z.id)
          : null,
      );
    });
    for (const a of x.initial_upgrades || []) {
      const [z, v] = upgrades.get(a.upgrade_slug) || [];
      if (z)
        entry(
          k,
          "spi:" + z.id,
          ru ? "Улучшения провинций" : "Province improvements",
          v.name,
          v.description,
          "UpgradeIcons/" + z.icon,
          "Spells.html?structure=" + encodeURIComponent(z.id),
        );
    }
  }
  return [D, O];
}
