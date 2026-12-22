async function HandlePage() {
  const root = document.querySelector("#planner"),
    el = (id) => root.querySelector("#" + id);
  const nav = el("nav"),
    work = el("work"),
    info = el("info"),
    editor = el("editor"),
    hire = el("hire"),
    review = el("review"),
    booksTab = el("booksTab");
  const ru = wikiLanguage === "RU",
    tr = (r, e) => (ru ? r : e);
  const [response, ascension, prophecies, spellAffinities] = await Promise.all(["FactionLoadouts", "FactionAscension", "Prophecies", "FactionSpellAffinities"].map(
    name => fetch("/rbbp/Data/GEN/" + name + ".json").catch(() => null)
  ));
  if (!response?.ok || !ascension?.ok || !prophecies?.ok || !spellAffinities?.ok) {
    work.textContent = tr(
      "Не удалось загрузить комплекты снаряжения",
      "Unable to load equipment sets",
    );
    return;
  }
  // No numeric value in the localized export. Keep the missing value visible.
  const resonance = window.jsonReferenceTooltipsLocalized?.["GLOBAL.PROPERTIES.ATTUNEMENT_ASTRAL_RESONANCE"];
  if (resonance?.description)
    resonance.description = resonance.description.replace("{ATTUNEMENT_ASTRAL_RESONANCE_EFFECT_HEAL>NumHitpointsToRestore}", "?");
  const [D, O] = factionData(ru, await response.json(), await ascension.json(), await prophecies.json(), await spellAffinities.json());
  function image(p) {
    return p
      ? '<img alt="" src="/rbbp/Icons/' +
          (A.includes(p) ? "Text/" + p : p) +
          '.png">'
      : "";
  }
  const rules = Object.keys(D).filter(k => D[k].exclude);
  const plain = v => v.replace(/<[^>]*>/g, "").trim().toLowerCase();
  const conflicts = new Map(rules.map(k => [k, new Set()]));
  for (const k of rules) for (const v of D[k].exclude) {
    for (const j of rules) {
      if (j === k || !(plain(v) === plain(D[j].e) ||
          (plain(v) === "adaptation" && D[j].adaptation))) continue;
      conflicts.get(k).add(j);
      conflicts.get(j).add(k);
    }
  }
  function exclusions(k) {
    const keys = conflicts.get(k);
    if (!keys?.size) return "";
    const names = [...keys].filter(j => ![...keys].some(parent =>
      D[j].req && D[parent].e === D[j].req)).map(objectRow);
    return '<div class="exclusions">' + tr("Несовместимо с", "Incompatible with") +
      " · " + names.join("") + "</div>";
  }
  function objectRow(k) {
    const x = D[k];
    const label = image(x.p) + "<span>" + x.n + "</span>";
    const attrs = ' class="objectRow" data-k="' + k + '"';
    return x.link ? '<a' + attrs + ' href="' + x.link + '" target="_blank" rel="noopener">' + label + ' ↗</a>'
      : '<div tabindex="0"' + attrs + '>' + label + '</div>';
  }
  function unlocks(k) {
    const x = D[k];
    const groups = x.g === "book" ? Object.entries(O[k] || {}) : [];
    if (x.perks?.length) groups.push([x.g === "book" ? tr("Вознесение", "Ascension") :
      tr("Стартовые навыки", "Starting skills"), x.perks]);
    return groups.map(([name, ids]) => '<section class="unlock"><h3>' + name +
      '</h3>' + ids.map(objectRow).join("") + '</section>').join("");
  }
  function defaultSub(s) {
    const variants = all("SubCulture").filter(k => D[k].req === D[s.culture]?.e);
    return variants.find(sub => !check({...s, sub})) || variants[0];
  }
  function formBudget(traits) {
    let spent = 0, limit = 5;
    for (const k of traits) {
      const cost = D[k].cost;
      if (cost < 0) limit -= cost;
      else spent += cost;
    }
    return {spent, limit, label: spent + "/" + limit};
  }
  function check(s) {
    const budget = formBudget(s.traits);
    if (budget.spent > budget.limit)
      return tr("Превышен лимит очков облика · ", "Form trait limit exceeded · ") + budget.label;
    const choices = [s.culture, s.sub, ...s.soc, ...s.traits].filter(Boolean);
    for (const k of choices)
      for (const other of choices)
        if (conflicts.get(k)?.has(other))
          return (
            tr("Несовместимы · ", "Incompatible · ") +
            D[k].n +
            " / " +
            D[other].n
          );
    return "";
  }
  function branches() {
    return S.soc.filter((k) =>
      all("SubSociety").some((j) => D[j].req === D[k].e),
    );
  }
  function syncBranches() {
    const previous = [S.vision0, S.vision1];
    for (let n = 0; n < 2; n++) {
      const f = "vision" + n, variants = options(f);
      S[f] = previous.find(k => variants.includes(k)) || null;
    }
    if (!S.completedDestiny?.startsWith?.("vision_of_destiny_") ||
        ![S.vision0, S.vision1].includes(S.completedDestiny)) delete S.completedDestiny;
  }
  function candidate(key = focusId, kind = field) {
    let s = structuredClone(S),
      v = s[kind];
    if (Array.isArray(v)) {
      if (v.includes(key)) v.splice(v.indexOf(key), 1);
      else v.push(key);
    } else s[kind] = key;
    if (kind === "culture" && s.culture !== S.culture)
      s.sub = defaultSub(s);
    return check(s);
  }
  function equipmentPreview(k) {
    const x = D[k];
    if (!x?.gear) return "";
    return (
      "<div class=gear>" +
      x.gear
        .map(
          (j) =>
            '<div data-k="' +
            j +
            '" tabindex="0">' +
            image(D[j].p) +
            D[j].n +
            "</div>",
        )
        .join("") +
      "</div>" +
      (!x.generated
        ? tr("<small>Пантеон</small>", "<small>Pantheon</small>")
        : "")
    );
  }
  function state() {
    return { S, heroes, path, stars: [...stars], step, field, hi };
  }
  function restore() {
    let encoded = location.hash.slice(1);
    if (!encoded.startsWith("build=")) return;
    try {
      const data = JSON.parse(decodeURIComponent(encoded.slice(6)));
      const valid = (f, k) => typeof k === "string" && D[k]?.g === groups[f];
      const b = data.S;
      if (
        !["skin", "culture", "origin", "cls", "book", "amb"].every(
          (f) => b[f] == null || valid(f, b[f]),
        ) ||
        (b.book && D[b.book].rank !== 1) ||
        (b.amb && !D[b.amb].r)
      )
        throw Error();
      for (const f of ["sub", "type", "weapon"])
        if (b[f] && !valid(f, b[f])) throw Error();
      for (const f of ["traits", "soc"])
        if (
          !Array.isArray(b[f]) ||
          !b[f].every((k) => valid(f, k)) ||
          new Set(b[f]).size !== b[f].length
        )
          throw Error();
      if (
        b.soc.length > 2 ||
        check(b) ||
        !data.path.every((k) => valid("book", k)) ||
        new Set([b.book, ...data.path]).size !== data.path.length + 1
      )
        throw Error();
      if (
        !Array.isArray(data.stars) ||
        !Array.isArray(data.heroes) ||
        !data.heroes.every(
          (h) =>
            (h.cls === null || valid("cls", h.cls)) &&
            (h.gov === null || valid("gov", h.gov)) &&
            (h.amb === null || valid("amb", h.amb)) &&
            (!h.amb || D[h.amb].h),
        )
      )
        throw Error();
      if (
        !Array.isArray(data.path) ||
        !Number.isInteger(data.step) ||
        data.step < 0 ||
        data.step > 10
      )
        throw Error();
      S = b;
      heroes = data.heroes;
      path = data.path;
      pos = path.length;
      stars = new Set(
        data.stars.filter((k) => typeof k === "string" && D[k]?.g === "entry"),
      );
      hi = Number.isInteger(data.hi) && heroes[data.hi] ? data.hi : 0;
      for (const f of ["sub", "type"])
        if (!options(f).includes(S[f])) S[f] = options(f)[0];
      fix(S);
      heroes.forEach(fix);
      step = data.step;
      field = tabs().includes(data.field) ? data.field : tabs()[0];
    } catch {
      el("status").textContent = tr(
        "Не удалось прочитать сборку",
        "Invalid build link",
      );
    }
  }
  function saveLink() {
    const url = new URL(location.href);
    url.hash = "build=" + encodeURIComponent(JSON.stringify(state()));
    history.replaceState(null, "", url);
    return url;
  }
  document
    .getElementById("languageSelect")
    .addEventListener("change", saveLink, true);
  async function share() {
    const url = saveLink();
    const input = el("shareUrl");
    input.value = url.href;
    input.hidden = false;
    input.select();
    try {
      await navigator.clipboard.writeText(input.value);
      el("status").textContent = tr("Ссылка скопирована", "Link copied");
    } catch {
      el("status").textContent = tr(
        "Скопируйте выделенную ссылку",
        "Copy the selected link",
      );
    }
  }
  function randomize() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    for (const f of [
      "skin",
      "culture",
      "sub",
      "origin",
      "type",
      "cls",
      "weapon",
      "amb",
      "book",
    ])
      S[f] = pick(options(f));
    S.soc = [];
    S.traits = [];
    for (let i = 0; i < 2; i++) {
      let k = pick(
        options("soc").filter(
          (k) => !S.soc.includes(k) && !check({ ...S, soc: [...S.soc, k] }),
        ),
      );
      if (k) S.soc.push(k);
    }
    for (let i = 0; i < 5; i++) {
      let k = pick(
        options("traits").filter(
          (k) =>
            D[k].cost > 0 &&
            !S.traits.includes(k) &&
            !check({ ...S, traits: [...S.traits, k] }),
        ),
      );
      if (!k) break;
      S.traits.push(k);
    }
    path = [];
    pos = 0;
    heroes.forEach(fix);
    stars.clear();
    go(0);
  }

  const keys = Object.keys(D),
    all = (g) => keys.filter((k) => D[k].g == g),
    A = ["materium", "nature", "order", "astral", "shadow", "chaos"],
    N = [
      tr("Материум", "Materium"),
      tr("Природа", "Nature"),
      tr("Порядок", "Order"),
      tr("Астрал", "Astral"),
      tr("Тень", "Shadow"),
      tr("Хаос", "Chaos"),
    ];
  if (!ru) {
    const labels = [
      "Faction creator",
      "Faction",
      "Tome path",
      "Recruitable heroes",
      "Overview",
      "Randomize",
      "Share",
    ];
    root
      .querySelectorAll("header h1, header button")
      .forEach((el, i) => (el.textContent = labels[i]));
  }
  let S = {
      skin: "human",
      traits: ["strong", "hardy", "tough"],
      culture: "industrious",
      sub: undefined,
      soc: ["adept_settlers", "runesmiths"],
      book: "tome_of_enchantment",
      origin: "dragon_lord",
      cls: "defender",
      type: "materium_dragon",
      weapon: "loadout:0000048B000008F5",
      amb: "ambdefender",
    },
    heroes = [],
    hi = 0,
    step = 0,
    last = 0,
    field = "skin",
    focusId,
    stars = new Set(),
    only = false;
  const titles = [
      tr("Облик", "Form"),
      tr("Культура", "Culture"),
      tr("Общество", "Society"),
      tr("Стартовая книга", "Starting tome"),
      tr("Правитель", "Ruler"),
      tr("Класс правителя", "Ruler class"),
      tr("Стартовый комплект", "Starting equipment"),
      tr("Амбиция правителя", "Ruler ambition"),
      tr("Герои для найма", "Recruitable heroes"),
      tr("Обзор сборки", "Overview"),
    ],
    fields = {
      skin: tr("Облик", "Form"),
      traits: tr("Особенности", "Traits"),
      culture: tr("Культура", "Culture"),
      sub: tr("Подкультура", "Subculture"),
      soc: tr("Особенности общества", "Society traits"),
      book: tr("Стартовая книга", "Starting tome"),
      origin: tr("Правитель", "Ruler"),
      cls: tr("Класс", "Class"),
      type: tr("Происхождение", "Origin"),
      weapon: tr("Артефакт", "Artifact"),
      amb: tr("Амбиция", "Ambition"),
      gov: tr("Губернаторство", "Governance"),
    },
    groups = {
      skin: "Skin",
      traits: "form",
      culture: "Culture",
      sub: "SubCulture",
      soc: "society",
      book: "book",
      origin: "Ruler Origin",
      cls: "Class",
      type: "SubType",
      weapon: "weapon",
      amb: "amb",
      gov: "gov",
    };
  for (let k of all("Class"))
    D[k].n = D[k].n
      .replace(/^(Класс героя|Hero Class): /i, "")
      .replace(/^./, (s) => s.toUpperCase());
  function badge(a = []) {
    return (
      "<div class=bonus>" +
      a
        .map(
          (i) => '<i class=badge title="' + N[i] + '">' + image(A[i]) + "</i>",
        )
        .join("") +
      "</div>"
    );
  }
  function contribution(k) {
    const points = D[k].a || [];
    return D[k].destiny && S.completedDestiny !== k ? points.slice(0, 1) : points;
  }
  function questProgress(k) {
    if (!D[k]?.destiny) return "";
    const done = S.completedDestiny === k;
    return '<button class="questProgress ' + (done ? 'on' : '') +
      '" data-do="completeDestiny" aria-pressed="' + done + '">' +
      (done ? "✓ " : "□ ") + tr("Задание выполнено", "Quest completed") +
      " · +1 " + badge(D[k].a.slice(0,1)) + "</button>";
  }
  function societyStep() {
    const slots = [0, 1].map(i => {
      const k = S.soc[i];
      if (!k) return '<div class="socSlot"></div>';
      const quest = [S.vision0, S.vision1].find(id => id && D[id].req === D[k].e);
      const points = quest ? contribution(quest) : contribution(k);
      return '<div class="socSlot" data-k="' + k + '"><div class="chip">' +
        image(D[k].p) + badge(points) + '</div><div>' + D[k].n + '</div></div>';
    });
    return '<button class="step societyStep ' + (step === 2 ? "on" : "") +
      '" data-do="go" data-i="2"><div class="num">3</div><div class="socPair"><small>' +
      titles[2] + '</small>' + (S.soc.length ? slots.join("") :
        '<div class="socEmpty">' + tr("Выберите объект", "Choose an option") + '</div>') +
      '</div></button>';
  }
  function chip(k) {
    return k
      ? '<div class=chip data-k="' +
          k +
          '">' +
          image(D[k].p) +
          badge(contribution(k)) +
          "</div>"
      : "";
  }
  function options(f, h = null) {
    if (f.startsWith("vision"))
      return all("SubSociety").filter(
        (k) => D[k].req === D[branches()[Number(f.at(-1))]]?.e,
      );
    let a = all(groups[f]);
    if (f == "book") return a.filter((k) => D[k].rank == 1);
    if (f == "sub" || f == "type")
      return a.filter(
        (k) => D[k].req === D[f == "sub" ? S.culture : S.origin]?.e,
      );
    if (f == "amb") return a.filter((k) => D[k][h ? "h" : "r"]);
    if (f == "cls" && !h && !S.origin) return [];
    if (f == "weapon") {
      if (!(h || S).cls || (!h && !S.origin)) return [];
      const owner = h
        ? "champion"
        : S.type === "elder_vampire_hybrid"
          ? "elder_vampire_pureblood"
          : S.type || S.origin;
      const available = new Set(["common"]);
      if (!h) available.add("pantheon");
      if (h || S.origin === "champion") {
        available.add(S.culture);
        if (S.sub) available.add(S.culture + ":" + S.sub.split("_").at(-1));
      } else available.add(S.origin === "giant_king" ? S.type : S.origin);
      return a
        .filter((k) => {
          const x = D[k];
          if (h && !x.generated) return false;
          if (
            !x.cls.includes((h || S).cls) ||
            !x.types.includes(
              D[S.origin === "dragon_lord" && !h ? "dragon_lord" : owner].e,
            )
          )
            return false;
          if (
            owner.endsWith("_dragon") &&
            !x.weapon.startsWith("dragon_claw_" + owner + "_item")
          )
            return false;
          return x.sources.some((src) => available.has(src));
        })
        .sort(
          (a, b) =>
            Number(D[b].generated) - Number(D[a].generated) ||
            D[a].n.localeCompare(D[b].n),
        );
    }
    if (f == "cls" && !h) {
      let banned =
        {
          dragon_lord: ["ranger"],
          giant_king: ["ranger"],
          eldritch_sovereign: [
            "ranger",
            "defender",
            "warrior",
            "spellblade",
            "deathknight",
          ],
        }[S.origin] || [];
      return a.filter((k) => !banned.includes(k));
    }
    return a;
  }
  function fix(h) {
    for (let f of ["cls", "weapon", "amb"]) {
      let a = options(f, h === S ? null : h);
      if (h[f] !== null && !a.includes(h[f])) h[f] = a[0];
    }
  }
  function addHero(cls = "warrior") {
    let h = {
      cls,
      gov: all("gov")[heroes.length % all("gov").length],
      amb: options("amb", {})[heroes.length % options("amb", {}).length],
    };
    fix(h);
    heroes.push(h);
    hi = heroes.length - 1;
  }

  function tabs() {
    return (
      [
        ["skin", "traits"],
        ["culture"],
        ["soc"],
        ["book"],
        ["origin"],
        ["cls"],
        ["weapon"],
        ["amb"],
        ["cls", "weapon", "amb", "gov"],
      ][step]?.filter(
        (f) => !["sub", "type"].includes(f) || options(f).length,
      ) || []
    );
  }
  function target() {
    return step == 8 ? heroes[hi] : S;
  }
  function go(i, f) {
    step = i;
    if (i < 8) last = i;
    field = f || tabs()[0];
    focusId = field === "soc" ? branches()[0] : null;
    render();
  }
  function side() {
    syncBranches();

    let rows = [
      [S.skin, ...S.traits],
      [S.culture, S.sub],
      S.soc,
      [S.book],
      [S.origin, S.type],
      [S.cls],
      [S.weapon],
      [S.amb],
    ].map((a) => a.filter(Boolean));
    nav.innerHTML =
      "<small class=label>" +
      tr("Приверженности с учётом книг", "Affinities including tomes") +
      "</small><div class=line>" +
      A.map(
        (v, i) =>
          '<div title="' +
          N[i] +
          '" class=badge>' +
          image(v) +
          [...rows.flat(), S.vision0, S.vision1, ...path]
            .filter(Boolean)
            .flatMap(contribution)
            .filter((j) => j == i).length +
          "</div>",
      ).join("") +
      "</div>" +
      rows
        .map(
          (a, i) => i === 2 ? societyStep() :
            '<button class="step ' +
            (step == i ? "on" : "") +
            '" data-do="go" data-i="' +
            i +
            '"><div class=num>' +
            (i + 1) +
            "</div>" +
            chip(i === 0 ? S.skin : a[0]) +
            (i === 0 ? '<b class="formBudget">' + formBudget(S.traits).label + '</b>' : '') +
            "<span><small>" +
            titles[i] +
            "</small>" +
            (a
              .map((k) => D[k].n)
              .slice(0, i == 0 ? 1 : 2)
              .join(" · ") || tr("Выберите объект", "Choose an option")) +
            "</span>" +
            (i == 0
              ? "<div class=strip>" + S.traits.map(chip).join("") + "</div>"
              : chip(a[1])) +
            "</button>",
        )
        .join("") +
      '<button class="step ' +
      (step == 8 ? "on" : "") +
      tr(
        '" data-do="hire">＋ Герои для найма · ',
        '" data-do="hire">＋ Recruitable heroes · ',
      ) +
      heroes.length +
      "</button>";
    nav.innerHTML +=
      '<button class="step ' +
      (step == 10 ? "on" : "") +
      tr(
        '" data-do="path"><span>Путь книг · ',
        '" data-do="path"><span>Tome path · ',
      ) +
      (Number(!!S.book) + path.length) +
      "</span><div class=strip>" +
      path.map(chip).join("") +
      "</div></button>";
    booksTab.className = step == 10 ? "on" : "";
    editor.className = step < 8 ? "on" : "";
    hire.className = step == 8 ? "on" : "";
    review.className = step == 9 ? "on" : "";
  }
  function roster() {
    return (
      heroes
        .map(
          (h, i) =>
            '<div class="row ' +
            (hi == i ? "on" : "") +
            '"><b>' +
            (i + 1) +
            "</b>" +
            tabs()
              .map(
                (f) =>
                  '<button data-k="' +
                  (h[f] || "") +
                  '" data-do="hero" data-i="' +
                  i +
                  '" data-f="' +
                  f +
                  '" class="' +
                  (hi == i && f == field ? "on" : "") +
                  '">' +
                  (h[f] ? image(D[h[f]].p) : "—") +
                  "<small>" +
                  fields[f] +
                  "</small>" +
                  (h[f] ? D[h[f]].n : "") +
                  "</button>",
              )
              .join("") +
            tr(
              '<button class=remove aria-label="Удалить героя" data-do="removeHero" data-i="',
              '<button class=remove aria-label="Remove hero" data-do="removeHero" data-i="',
            ) +
            i +
            '">×</button></div>',
        )
        .join("") +
      tr(
        '<button data-do="addHero">＋ Добавить героя</button>',
        '<button data-do="addHero">＋ Add hero</button>',
      )
    );
  }
  function render() {
    closeTooltips();
    side();
    work.className = step == 9 ? "wide" : "";
    info.hidden = step == 9 || !target();
    if (step == 9) return overview();
    if (step == 10) return route();
    let h = target(),
      t = tabs();
    work.innerHTML =
      "<section><h2>" +
      titles[step] +
      "</h2><small>" +
      (step < 8
        ? tr("Шаг ", "Step ") + (step + 1) + tr(" из 8", " of 8")
        : tr("Список · ", "Roster · ") + heroes.length) +
      "</small></section>" +
      (step == 8 ? roster() : "") +
      (step == 5 && S.origin
        ? "<p>" +
          D[S.origin].n +
          tr(" · Доступно классов ", " · Available classes ") +
          options("cls").length +
          tr(" из 9</p>", " of 9</p>")
        : "") +
      "<section class=tabs>" +
      (!h || t.length < 2
        ? ""
        : t
            .map(
              (f) =>
                '<button class="' +
                (f == field ? "on" : "") +
                '" data-do="tab" data-f="' +
                f +
                '">' +
                fields[f] +
                "</button>",
            )
            .join("")) +
      "</section>" +
      (step === 8 && h?.cls && field === "weapon" && S.culture
        ? '<section class="gearSource"><button data-do="go" data-i="1">' +
          image(D[S.culture].p) + [S.culture, S.sub].filter(Boolean).map(k => D[k].n).join(" · ") +
          '</button><small>' + D[h.cls].n + " · " + options("weapon", h).length +
          '</small></section>' : "") +
      (h
        ? tr(
            '<input id=q type=search aria-label="Поиск" placeholder="Поиск по названию…" data-do="list"><div id=grid></div>',
            '<input id=q type=search aria-label="Search" placeholder="Search by name…" data-do="list"><div id=grid></div>',
          )
        : "") +
      tr(
        '<footer><button data-do="back">Назад</button><button class=gold data-do="next">',
        '<footer><button data-do="back">Back</button><button class=gold data-do="next">',
      ) +
      (step == 8 ? tr("Обзор сборки", "Overview") : tr("Далее　›", "Next　›")) +
      "</button></footer>";
    if (!h) return;
    if (field === "book") affinityFilters();
    let value = h[field];
    focusId =
      focusId ||
      (Array.isArray(value) ? value[0] : value) ||
      options(field, step == 8 ? h : null)[0];
    list();
    detail();
  }
  function next() {
    let t = tabs(),
      i = t.indexOf(field);
    if (step < 8 && i < t.length - 1) go(step, t[i + 1]);
    else go(step == 7 ? 10 : step + 1);
  }
  function selected(k) {
    let v = target()[field];
    return Array.isArray(v) ? v.includes(k) : v == k;
  }
  function blocked(k) {
    if (step === 8) return "";
    if (field === "soc" && S.soc.length === 2 && !selected(k))
      return candidate(k) || tr("Выбрано 2 из 2", "Selected 2 of 2");
    return candidate(k);
  }
  function list() {
    if (step === 8 && field === "weapon" && !target().cls) {
      el("grid").innerHTML = '<button data-do="tab" data-f="cls">' + tr("Выберите класс", "Choose class") + "</button>";
      return;
    }
    if (step === 8 && field === "weapon" && !S.culture) {
      el("grid").innerHTML = '<button data-do="go" data-i="1">' + tr("Выберите культуру", "Choose culture") + "</button>";
      return;
    }
    let a = options(field, step == 8 ? target() : null).filter(
      (k) =>
        (field !== "book" || school < 0 || D[k].a.includes(school)) &&
        D[k].n.toLowerCase().includes(el("q").value.toLowerCase()),
    );
    if (!a.includes(focusId)) {
      focusId = a[0];
      if (!focusId) info.innerHTML = "";
      else detail();
    }
    if (field === "traits") a.sort((j,k) => D[j].group.localeCompare(D[k].group));
    el("grid").innerHTML =
      a
        .map(
          (k, i) =>
            (field === "traits" && D[k].group !== D[a[i-1]]?.group ?
              '<h3 class="traitGroup">' + D[k].group + '</h3>' : "") +
            '<button class="tile ' +
            (selected(k) ? "on " : "") +
            (blocked(k) ? "locked" : "") +
            '" data-k="' +
            k +
            '" data-do="preview">' +
            image(D[k].p) +
            "<span>" +
            D[k].n +
            "<small>" +
            badge(D[k].a) +
            (D[k].gear
              ? D[k].gear.map((j) => D[j].n).join(" · ") +
                (D[k].generated ? "" : tr(" ★ Пантеон", " ★ Pantheon"))
              : "") +
            (field == "traits" ? '<b class="cost">' + (D[k].cost < 0 ? '+' + -D[k].cost : D[k].cost) + "</b>" : "") +
            "</small></span>" +
            (selected(k) ? "<em>✓</em>" : "") +
            "</button>",
        )
        .join("") || tr("Нет подходящих объектов", "No available options");
  }
  function detail(key = focusId) {
    const x = D[key];
    if (!x) {
      info.innerHTML = tr("Нет доступных вариантов", "No available options");
      return;
    }
    const vision = field === "soc" && branches().includes(key);
    const sub = vision ? "vision" + branches().indexOf(key) :
      field === "culture" ? "sub" : field === "origin" ? "type" : null;
    const choices = sub && selected(key) ? options(sub) : [];
    const extra = choices.length
      ? "<h3>" +
        (vision ? tr("Задание видения", "Vision quest") : fields[sub]) +
        '</h3><div class="variants">' +
        choices
          .map(
            (k) =>
              '<button data-do="variant" data-k="' +
              k +
              '" class="' +
              (S[sub] === k ? "on " : "") +
              (candidate(k, sub) ? "locked" : "") +
              '">' +
              image(D[k].p) +
              "<span>" +
              D[k].n +
              "</span>" +
              badge(contribution(k)) +
              "</button>",
          )
          .join("") +
        '</div>' + (vision ? questProgress(S[sub]) : "") + '<div class="description">' +
        (S[sub] ? D[S[sub]].d + exclusions(S[sub]) : tr("Не выбрано", "Not selected")) +
        "</div>"
      : "";

    let warning = blocked(key);
    info.innerHTML =
      "<small>" +
      fields[field] +
      "</small>" +
      image(x.p) +
      "<h2>" +
      x.n +
      "</h2>" +
      badge(x.a) +
      reference(key) +
      (field === "traits"
        ? '<b class="level">' +
          tr("Очки облика", "Form points") +
          " · " +
          formBudget(S.traits).label + "</b>"
        : "") +
      (field === "weapon"
        ? "<small>" +
          [step === 8 ? S.culture : S.origin, target().cls]
            .filter(Boolean)
            .map((k) => D[k].n)
            .join(" · ") +
          "</small>"
        : "") +
      (warning ? '<small class="warning">' + warning + "</small>" : "") +
      exclusions(key) +
      extra +
      (x.g === "weapon" ? unlocks(key) : "") +
      '<div class="description">' +
      x.d +
      "</div>" +
      equipmentPreview(key) + (x.g === "book" ? unlocks(key) : "");
  }
  function choose() {

    let h = target(),
      v = h[field],
      k = focusId;
    if (Array.isArray(v)) {
      if (v.includes(k)) v.splice(v.indexOf(k), 1);
      else v.push(k);
    } else {
      h[field] = v === k ? null : k;
      if (field == "book") {
        if (S.book) path = path.filter((j) => j !== k);
        pos = path.length;
      }
      if (field === "culture") S.sub = defaultSub(S);
      if (field == "origin") S.type = options("type")[0];
      fix(h);
      if (["culture", "sub"].includes(field)) heroes.forEach(fix);
    }
    if (!selected(k)) focusId = Array.isArray(v) ? v[0] : null;
    const top = el("grid").scrollTop,
      q = el("q").value;
    render();
    el("q").value = q;
    list();
    detail();
    el("grid").scrollTop = top;
  }
  function overview() {
    info.hidden = true;
    work.className = "wide";
    let sub = S.sub || S.culture || "",
      src =
        {
          cartel: "mercantile_cartel",
          barony: "mercantile_barony",
          reaver_federate: "reaver_federated",
          cult_of_death: "dark_cult_of_death",
          cult_of_tyranny: "dark_cult_of_tyranny",
        }[sub] || sub.replace("oathsworn_oath_of_", "oathsworn_"),
      out = {};
    for (let s of [D[S.culture]?.e, O[src] ? src : S.culture, S.book, ...path])
      for (let [g, ids] of Object.entries(O[s] || {}))
        for (let k of ids) if (!only || stars.has(k)) (out[g] ??= []).push(k);
    work.innerHTML =
      tr(
        '<section><h2>Обзор сборки</h2><button data-do="resetStars">Очистить избранное</button><button data-do="filter">',
        '<section><h2>Overview</h2><button data-do="resetStars">Clear favorites</button><button data-do="filter">',
      ) +
      (only
        ? tr("Показать все", "Show all")
        : tr("Только избранное", "Favorites only")) +
      "</button></section><p>" +
      (D[S.culture]?.n || "—") +
      " · " +
      (D[S.book]?.n || "—") +
      "</p><div class=cols>" +
      Object.entries(out)
        .map(
          ([g, ids]) =>
            "<div class=block><h3>" +
            g +
            "</h3>" +
            ids
              .map((k) => {
                const x = D[k],
                  label = stars.has(k)
                    ? tr("Убрать из избранного", "Unfavorite")
                    : tr("В избранное", "Favorite");
                return (
                  '<div class=entry><button class=tile data-k="' +
                  k +
                  '" data-do="open">' +
                  (x.role || image(x.p)) +
                  "<span>" +
                  x.n +
                  "</span><small>" +
                  tr("Открыть", "Open") +
                  '</small></button><button class="favorite ' +
                  (stars.has(k) ? "on" : "") +
                  '" title="' +
                  label +
                  '" aria-label="' +
                  label +
                  '" data-do="star" data-k="' +
                  k +
                  '">' +
                  (stars.has(k) ? "★" : "☆") +
                  "</button></div>"
                );
              })
              .join("") +
            "</div>",
        )
        .join("") +
      tr(
        "</div><small>Показаны данные культуры и выбранных книг. Состав войск общий для подкультур.</small>",
        "</div><small>Includes culture and selected tomes. Units are shared across subcultures.</small>",
      );
  }
  function star(k) {
    stars.has(k) ? stars.delete(k) : stars.add(k);
    overview();
    closeTooltips();
  }
  function reference(k) {
    const url = D[k].link;
    return url
      ? '<a class="source" href="' +
          url +
          '" target="_blank" rel="noopener" aria-label="' +
          tr("Открыть в вики", "Open in wiki") +
          '">' +
          tr("Открыть в вики", "Open in wiki") +
          " ↗</a>"
      : "";
  }
  // Some older descriptions contain captions without a resource key. Prefer
  // the shared wiki handler, then use an exact unambiguous localized match.
  const byCaption = new Map();
  for (const x of Object.values(D)) {
    if (!x.d) continue;
    const name = tooltipLabel(x.n.replace(/^I+ · /, ""));
    if (!name) continue;
    if (!byCaption.has(name)) byCaption.set(name, x);
    else if (byCaption.get(name)?.d !== x.d) byCaption.set(name, null);
  }
  const extraCaptions = new Map();
  for (const entry of jsonAllFromPOLocalized) {
    if (!entry.description || /[{}]/.test(entry.description)) continue;
    for (const text of [entry.name, entry.hyperlink, entry.wiki_title]) {
      if (!text) continue;
      const key = tooltipLabel(text);
      if (!key || byCaption.has(key)) continue;
      if (!extraCaptions.has(key))
        extraCaptions.set(key, { n: text, d: entry.description });
      else if (extraCaptions.get(key)?.d !== entry.description)
        extraCaptions.set(key, null);
    }
  }
  const bindReferences = () => {
    HandleExtraTooltips(info);
    for (const caption of info.querySelectorAll(
      "hyperlink:not([data-tooltip-bound])",
    )) {
      if (caption.closest("a, [data-tooltip-bound], [data-tooltip-skip]"))
        continue;
      const key = tooltipLabel(caption.textContent);
      const match = byCaption.get(key) || extraCaptions.get(key);
      if (!match) {
        caption.dataset.tooltipSkip = "true";
        continue;
      }
      const span = document.createElement("span");
      span.innerHTML = "<b>" + match.n + "</b><br>" + match.d;
      addTooltipListeners(caption, span, "reference");
      caption.dataset.tooltipBound = "true";
    }
  };
  new MutationObserver(bindReferences).observe(info, { childList: true });
  // Use the wiki delay, selectable dialogs and nested reference handling.
  const bound = new WeakSet();
  function bindObjects() {
    for (const node of root.querySelectorAll("[data-k]")) {
      if (bound.has(node) || node.closest("#grid") || node.dataset.do === "star") continue;
      const k = node.dataset.k, x = D[k];
      if (!x) continue;
      bound.add(node);
      addTooltipListeners(node, () => {
        const content = document.createElement("div");
        content.innerHTML = '<div class="plannerTooltip">' + image(x.p) + '<b>' + x.n +
          '</b><hr>' + x.d + (x.link ? reference(k) : '') + '</div>';
        return content;
      }, undefined, node.matches("button,a") || !!node.closest("button"), true);
    }
  }
  new MutationObserver(bindObjects).observe(root, {childList:true, subtree:true});
  let path = [],
    pos = 0,
    rank = 0,
    school = -1;
  function totals(prev) {
    let a = [S.culture, S.sub, ...S.soc, S.type, S.vision0, S.vision1, ...prev]
      .filter(Boolean)
      .flatMap(contribution);
    return A.map((_, i) => a.filter((j) => i == j).length);
  }
  function reason(k, prev) {
    let x = D[k],
      r = x.rank,
      t = totals(prev);
    if (prev.includes(k)) return tr("Уже выбрана", "Already selected");
    if (prev.length < 2 * (r - 1))
      return tr("Требуется книг · ", "Tomes required · ") + 2 * (r - 1);
    if (r == 5 && prev.some((j) => D[j].rank == 5))
      return tr(
        "Можно выбрать только одну книгу V ранга",
        "Only one tome of tier V allowed",
      );
    if (k == "tome_of_the_cosmos")
      return t.every((v) => v >= 2) || t.filter((v) => v >= 6).length >= 3
        ? ""
        : tr(
            "Нужно по 2 всех приверженностей или по 6 трёх любых",
            "Requires 2 of every affinity or 6 of any three",
          );
    if (
      r < 3 ||
      (S.soc.includes("empire_of_the_cosmos") && t.every((v) => v >= r - 2))
    )
      return "";
    let need = [0, 0, 0, 3, 6, 8][r],
      sum = [...new Set(x.a)].reduce((s, i) => s + t[i], 0);
    return sum >= need
      ? ""
      : tr("Приверженность · ", "Affinity · ") +
          sum +
          tr(" из ", " of ") +
          need;
  }
  function moveBook(i, d) {
    let j = i + d;
    if (j < 0 || j >= path.length) return;
    [path[i], path[j]] = [path[j], path[i]];
    pos = path.length;
    render();
  }
  function affinityFilters() {
    el("q").insertAdjacentHTML(
      "beforebegin",
      '<section class="affFilter">' +
        A.map(
          (v, i) =>
            '<button aria-label="' +
            N[i] +
            '" title="' +
            N[i] +
            '" class="' +
            (school === i ? "on" : "") +
            '" data-do="school" data-i="' +
            i +
            '">' +
            image(v) +
            "</button>",
        ).join("") +
        "</section>",
    );
  }
  function route() {
    if (!S.book) {
      work.innerHTML =
        '<button data-do="go" data-i="3">' +
        tr("Выбрать стартовую книгу", "Choose starting tome") +
        "</button>";
      info.hidden = true;
      return;
    }
    let seq = [S.book, ...path],
      prev = seq.slice(0, pos + 1),
      t = totals(prev);
    work.innerHTML =
      tr(
        '<section><h2>Путь книг</h2><button data-do="clear">Очистить путь</button></section><div class=route>',
        '<section><h2>Tome path</h2><button data-do="clear">Clear path</button></section><div class=route>',
      ) +
      seq
        .map((k, i) => {
          let err = reason(k, seq.slice(0, i));
          return (
            '<div class="node ' +
            (pos == i ? "on" : "") +
            (err ? " bad" : "") +
            '"><button data-k="' +
            k +
            '" data-do="insert" data-i="' +
            i +
            '">' +
            image(D[k].p) +
            "<small>" +
            (i ? i + 1 : tr("Старт", "Start")) +
            (err ? " ⚠" : "") +
            "</small>" +
            badge(D[k].a) +
            "</button>" +
            (i
              ? tr(
                  '<div><button aria-label="Раньше" data-do="earlier" data-i="',
                  '<div><button aria-label="Earlier" data-do="earlier" data-i="',
                ) +
                (i - 1) +
                tr(
                  '">‹</button><button aria-label="Позже" data-do="later" data-i="',
                  '">‹</button><button aria-label="Later" data-do="later" data-i="',
                ) +
                (i - 1) +
                tr(
                  '">›</button><button aria-label="Убрать" data-do="removeBook" data-i="',
                  '">›</button><button aria-label="Remove" data-do="removeBook" data-i="',
                ) +
                (i - 1) +
                '">×</button></div>'
              : "") +
            "</div>"
          );
        })
        .join("") +
      "</div>" +
      seq
        .map((k, i) => {
          let e = reason(k, seq.slice(0, i));
          return e
            ? '<small style="color:#ffa292">' + D[k].n + " · " + e + "</small>"
            : "";
        })
        .join("") +
      tr(
        "<small>Выберите книгу в пути, чтобы вставить следующую после неё.</small><h3>После книги «",
        "<small>Select a tome to insert the next one after it.</small><h3>After «",
      ) +
      D[seq[pos]].n +
      "»</h3><section>" +
      t
        .map((v, i) => "<div class=badge>" + image(A[i]) + v + "</div>")
        .join("") +
      "</section><section class=tabs>" +
      [tr("Все", "All"), "I", "II", "III", "IV", "V"]
        .map(
          (s, i) =>
            '<button class="' +
            (rank == i ? "on" : "") +
            '" data-do="rank" data-i="' +
            i +
            '">' +
            s +
            "</button>",
        )
        .join("") +
      tr(
        '</section><input id=q type=search placeholder="Поиск книги…" aria-label="Поиск книги" data-do="books"><div id=grid></div><footer><button data-do="ruler">К правителю</button><button class=gold data-do="hire">Герои для найма　›</button></footer>',
        '</section><input id=q type=search placeholder="Search tomes…" aria-label="Search tomes" data-do="books"><div id=grid></div><footer><button data-do="ruler">Back to ruler</button><button class=gold data-do="hire">Recruitable heroes　›</button></footer>',
      );
    affinityFilters();
    books();
  }
  function books() {
    let seq = [S.book, ...path],
      prev = seq.slice(0, pos + 1),
      a = all("book")
        .filter(
          (k) =>
            k !== S.book &&
            (school < 0 || D[k].a.includes(school)) &&
            (!rank || rank == D[k].rank) &&
            D[k].n.toLowerCase().includes(el("q").value.toLowerCase()),
        )
        .sort((k, j) => D[k].rank - D[j].rank);
    if (!a.includes(focusId)) focusId = a[0];
    el("grid").innerHTML =
      a
        .map(
          (k) =>
            '<button class="tile ' +
            (path.includes(k) ? "on" : reason(k, prev) ? "locked" : "") +
            '" data-k="' +
            k +
            '" data-do="previewBook">' +
            image(D[k].p) +
            "<span>" +
            D[k].n +
            "<small>" +
            ["", "I", "II", "III", "IV", "V"][D[k].rank] +
            "　" +
            badge(D[k].a) +
            "</small><small>" +
            (path.includes(k)
              ? tr("Выбрано ✓", "Selected ✓")
              : reason(k, prev)) +
            "</small></span></button>",
        )
        .join("") || tr("Нет совпадений", "No results");
    bookDetail(focusId, prev);
  }
  function bookDetail(focusId, prev) {
    let x = D[focusId];
    if (!x) {
      info.innerHTML = tr("Измените фильтр", "Change the filter");
      return;
    }
    let e = reason(focusId, prev);
    info.innerHTML =
      image(x.p) +
      "<h2>" +
      x.n +
      "</h2>" +
      reference(focusId) +
      badge(x.a) +
      "<div class=description>" +
      x.d +
      "</div>" +
      unlocks(focusId) +
      (!path.includes(focusId) && e
        ? "<small class=warning>" + e + "</small>"
        : "");
  }
  restore();
  go(step, field);

  function handle(event) {
    const btn = event.target.closest("[data-do]");
    if (
      !btn ||
      btn.disabled ||
      (event.type === "input") !== (btn.tagName === "INPUT")
    )
      return;
    const i = Number(btn.dataset.i),
      f = btn.dataset.f;
    closeTooltips();
    if (btn.dataset.do !== "share") {
      el("shareUrl").hidden = true;
      el("status").textContent = "";
    }
    switch (btn.dataset.do) {
      case "addHero":
        addHero();
        go(8);
        break;
      case "books":
        books();
        break;
      case "open": {
        const x = D[btn.dataset.k];
        if (x.link) window.open(x.link, "_blank", "noopener");
        else {
          info.hidden = false;
          work.classList.remove("wide");
          info.innerHTML =
            image(x.p) +
            "<h2>" +
            x.n +
            "</h2><div class=description>" +
            x.d +
            "</div>";
          info.scrollIntoView({ block: "nearest" });
        }
        break;
      }
      case "completeDestiny": {
        const k = S["vision" + branches().indexOf(focusId)];
        if (!D[k]?.destiny) break;
        if (S.completedDestiny === k) delete S.completedDestiny;
        else S.completedDestiny = k;
        side();
        detail();
        break;
      }
      case "variant": {
        const sub = field === "soc" ? "vision" + branches().indexOf(focusId) :
          field === "culture" ? "sub" : "type";
        const warning = candidate(btn.dataset.k, sub);
        if (warning) {
          el("status").textContent = warning;
          break;
        }
        S[sub] = field === "soc" && S[sub] === btn.dataset.k ? null : btn.dataset.k;
        fix(S);
        heroes.forEach(fix);
        side();
        detail();
        break;
      }
      case "school":
        school = school === i ? -1 : i;
        render();
        break;
      case "previewBook": {
        const k = btn.dataset.k,
          idx = path.indexOf(k),
          q = el("q").value,
          top = el("grid").scrollTop;
        focusId = k;
        if (idx >= 0) {
          path.splice(idx, 1);
          pos = Math.min(pos, path.length);
        } else if (!reason(k, [S.book, ...path].slice(0, pos + 1)))
          path.splice(pos++, 0, k);
        render();
        el("q").value = q;
        books();
        el("grid").scrollTop = top;
        break;
      }
      case "preview":
        if (blocked(btn.dataset.k)) {
          el("status").textContent = blocked(btn.dataset.k);
          break;
        }
        el("status").textContent = "";
        focusId = btn.dataset.k;
        choose();
        break;
      case "go": {
        const key = event.target.closest("[data-k]")?.dataset.k;
        go(i);
        if (i === 2 && key) {
          focusId = S.soc.find(k => k === key || D[k].e === D[key].req) || focusId;
          detail();
        }
        break;
      }
      case "path":
        go(10);
        break;
      case "ruler":
        go(7);
        break;
      case "hire":
        go(8);
        break;
      case "overview":
        go(9);
        break;
      case "back":
        go(step === 8 ? 10 : Math.max(0, step - 1));
        break;
      case "editor":
        go(last);
        break;
      case "tab":
        go(step, f);
        break;
      case "removeHero":
        heroes.splice(i, 1);
        hi = Math.max(0, heroes.length - 1);
        go(8);
        break;
      case "hero":
        hi = i;
        go(8, f);
        break;
      case "list":
        list();
        break;
      case "earlier":
        moveBook(i, -1);
        break;
      case "later":
        moveBook(i, 1);
        break;
      case "next":
        next();
        break;
      case "resetStars":
        stars.clear();
        only = false;
        overview();
        break;
      case "filter":
        only = !only;
        overview();
        break;
      case "removeBook":
        path.splice(i, 1);
        pos = path.length;
        render();
        break;

      case "clear":
        path = [];
        pos = 0;
        render();
        break;
      case "insert":
        pos = i;
        render();
        break;
      case "rank":
        rank = i;
        route();
        break;
      case "star":
        star(btn.dataset.k);
        break;
      case "share":
        share();
        break;
      case "random":
        randomize();
        break;
    }
    if (
      innerWidth <= 710 &&
      [
        "go",
        "hire",
        "overview",
        "path",
        "editor",
        "next",
        "back",
        "ruler",
        "random",
      ].includes(btn.dataset.do)
    )
      work.scrollIntoView({ block: "start" });
    if (
      innerWidth <= 710 &&
      ["preview", "previewBook"].includes(btn.dataset.do)
    )
      info.scrollIntoView({ block: "nearest" });
    if (btn.dataset.do !== "share" && location.hash.startsWith("#build="))
      saveLink();
  }
  let previewTimer, previewTile;
  function endPreview() {
    clearTimeout(previewTimer);
    if (!previewTile?.isConnected) return;
    previewTile = null;
    if (step === 10) bookDetail(focusId, [S.book, ...path].slice(0, pos + 1));
    else detail();
  }
  root.addEventListener("mouseover", event => {
    const tile = event.target.closest("#grid [data-k]");
    if (!tile || tile.contains(event.relatedTarget) || tile.dataset.k === focusId) return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      if (!tile.isConnected || !tile.matches(":hover")) return;
      previewTile = tile;
      if (step === 10) bookDetail(tile.dataset.k, [S.book, ...path].slice(0, pos + 1));
      else detail(tile.dataset.k);
    }, TOOLTIP_OPEN_DELAY);
  });
  root.addEventListener("mouseout", event => {
    const tile = event.target.closest("#grid [data-k]");
    if (tile && !tile.contains(event.relatedTarget)) endPreview();
  });
  root.addEventListener("click", endPreview);
  root.addEventListener("click", handle);
  root.addEventListener("input", handle);
}
