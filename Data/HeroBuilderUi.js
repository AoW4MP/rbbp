const heroCompact = matchMedia("(max-width: 1000px)");
const heroTouch = matchMedia("(hover: none)");
let heroReferences;

const heroStrings = {
    title: ["Hero Builder", "Конструктор героя"],
    treeView: ["Skill tree", "Дерево навыков"],
    skillList: ["Skill list", "Список навыков"],
    loading: ["Loading skill trees…", "Загрузка деревьев навыков…"],
    loadError: ["Could not load the skill trees. Refresh the page to try again.", "Не удалось загрузить деревья навыков. Обновите страницу, чтобы повторить попытку."],
    origin: ["Ruler type", "Тип правителя"],
    dragon: ["Dragon type", "Тип дракона"],
    giant: ["Giant type", "Тип великана"],
    class: ["Class", "Класс"],
    buildName: ["Build name", "Название билда"],
    defaultBuild: ["My Build", "Мой билд"],
    spentPoints: ["Points spent", "Потрачено очков"],
    minimumLevel: ["Minimum level", "Мин. уровень"],
    heroLevel: ["Level", "Уровень"],
    heroLevelShort: ["Lvl.", "Ур."],
    bonusPoints: ["Bonus points", "Бонусные очки"],
    bonusPointsOrder: ["Spent / earned", "Использовано / получено"],
    reset: ["Reset skills", "Сбросить навыки"],
    share: ["Share build", "Поделиться"],
    link: ["Build link", "Ссылка на билд"],
    copy: ["Copy", "Копировать"],
    copied: ["Link copied", "Ссылка скопирована"],
    copyManual: ["The link is selected. Copy it manually.", "Ссылка выделена. Скопируйте её вручную."],
    trees: ["Skill trees", "Деревья навыков"],
    originTab: ["Ruler", "Правитель"],
    affinityTab: ["Affinity", "Приверженность"],
    originTree: ["Ruler skills", "Навыки правителя"],
    classTree: ["Class skills", "Навыки класса"],
    affinityTree: ["Affinity skills", "Приверженность"],
    scroll: ["Scroll sideways to see the full tree.", "Листайте вбок, чтобы увидеть всё дерево."],
    affinityChoose: ["Choose an affinity skill", "Выбор навыка приверженности"],
    affinitySlot: ["Affinity skill", "Навык приверженности"],
    signatureRequiresLevel: ["Opens at level", "Откроется на уровне"],
    signatureRequiresPrevious: ["Choose the earlier affinity skills first", "Сначала выберите навыки приверженности выше"],
    close: ["Close", "Закрыть"],
    learn: ["Learn · 1 point", "Изучить · 1 очко"],
    remove: ["Remove skill", "Убрать навык"],
    skillInfo: ["Skill description", "Описание навыка"],
    locked: ["Locked", "Недоступен"],
    cannotRemove: ["This skill cannot be removed while it is required by the build.", "Этот навык нужен для текущего билда."],
    requires: ["Prerequisites", "Предыдущие навыки"]
};

const heroOptions = {
    actionDropdownOrigin: {
        Champion: ["Champion", "Герой", "champion"], Wizard: ["Wizard King", "Король-волшебник", "wizard_king"],
        Dragon: ["Dragon Lord", "Повелитель драконов", "dragon_lord"], Eldritch: ["Eldritch Sovereign", "Тёмный повелитель", "eldritch_sovereign"],
        Giant: ["Giant King", "Король великанов", "giant_king"], Vampire: ["Elder Vampire", "Старший вампир", "elder_vampire"]
    },
    actionDropdownOriginDragon: {
        OrderDragon: ["Order Dragon", "Дракон порядка"], AstralDragon: ["Astral Dragon", "Дракон астрала"],
        NatureDragon: ["Nature Dragon", "Дракон природы"], ChaosDragon: ["Chaos Dragon", "Дракон хаоса"],
        MateriumDragon: ["Materium Dragon", "Дракон материи"], ShadowDragon: ["Shadow Dragon", "Дракон тени"]
    },
    actionDropdownOriginGiant: {
        GiantFire: ["Fire Giant King", "Король огненных великанов"], GiantFrost: ["Frost Giant King", "Король ледяных великанов"],
        GiantStorm: ["Storm Giant King", "Король штормовых великанов"], GiantRock: ["Rock Giant King", "Король каменных великанов"]
    },
    actionDropdownClass: {
        Warrior: ["Warrior", "Воин", "warrior"], Defender: ["Defender", "Защитник", "defender"], Ranger: ["Ranger", "Охотник", "ranger"],
        Elementalist: ["Elementalist", "Элементалист", "mage"], Ritualist: ["Ritualist", "Жрец", "ritualist"], Warlock: ["Warlock", "Чернокнижник", "warlock"],
        Spellblade: ["Spellblade", "Боевой маг", "spellblade"], "Death Knight": ["Death Knight", "Рыцарь смерти", "death_knight"],
        Battlesaint: ["Battlesaint", "Святой битвы", "battlesaint"]
    }
};

const heroOriginClasses = {
    Dragon: ["Ranger"], Giant: ["Ranger"], Eldritch: ["Warrior", "Defender", "Spellblade", "Death Knight", "Ranger"]
};

function heroText(key) {
    return heroStrings[key][document.documentElement.lang === "ru" ? 1 : 0];
}

function LocalizeHeroBuilder() {
    const russian = document.documentElement.lang === "ru";
    document.title = `AoW4 RbbP - ${heroText("title")}`;
    for (const element of document.querySelectorAll("[data-hero-text]")) element.textContent = heroText(element.dataset.heroText);
    for (const element of document.querySelectorAll("[data-hero-label]")) element.setAttribute("aria-label", heroText(element.dataset.heroLabel));
    for (const [id, options] of Object.entries(heroOptions)) {
        const select = document.getElementById(id);
        for (const [value, [english, translated]] of Object.entries(options)) {
            select.add(new Option(russian ? translated : english, value));
        }
        if (select.dataset.heroPicker) buildHeroPicker(select, options);
    }
    document.getElementById("buildNameInput").placeholder = heroText("defaultBuild");

}

function buildHeroPicker(select, options) {
    const picker = document.createElement("details");
    const summary = document.createElement("summary");
    const selection = document.createElement("span");
    const list = document.createElement("div");
    const label = select.labels[0];
    label.id = `${select.id}-label`;
    selection.id = `${select.id}-selection`;
    picker.className = "catalog-picker";
    summary.className = "catalog-control";
    summary.setAttribute("aria-labelledby", `${label.id} ${selection.id}`);
    list.className = "catalog-picker-options hero-picker-options";
    for (const option of select.options) {
        const button = document.createElement("button");
        const content = document.createElement("span");
        const image = document.createElement("img");
        const text = document.createElement("span");
        button.type = "button";
        button.className = "catalog-control";
        button.dataset.heroOption = option.value;
        content.className = "catalog-option-label";
        image.src = `/rbbp/Icons/FactionCreation/${options[option.value][2]}.png`;
        image.alt = "";
        image.width = image.height = 24;
        text.className = "catalog-option-text";
        text.textContent = option.textContent;
        content.append(image, text);
        button.append(content);
        button.addEventListener("click", () => {
            select.value = option.value;
            picker.open = false;
            select.dispatchEvent(new Event("change", { bubbles: true }));
            syncHeroPicker(select);
            summary.focus();
        });
        list.append(button);
    }
    summary.append(selection);
    picker.append(summary, list);
    select.after(picker);
    select.hidden = true;
    label.addEventListener("click", (event) => {
        event.preventDefault();
        summary.focus();
        picker.open = true;
    });
    document.addEventListener("pointerdown", (event) => {
        if (picker.open && !picker.contains(event.target)) picker.open = false;
    });
    picker.addEventListener("keydown", (event) => {
        if (!picker.open) return;
        if (event.key === "Escape") {
            picker.open = false;
            summary.focus();
            return;
        }
        const buttons = [...list.querySelectorAll("button:enabled")];
        const index = buttons.indexOf(document.activeElement);
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const next = index < 0 && event.key === "ArrowUp" ? buttons.length - 1 :
                (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
            buttons[next]?.focus();
        }
    });
    syncHeroPicker(select);
}

function syncHeroPicker(select) {
    const picker = select.nextElementSibling;
    for (const [index, button] of [...picker.querySelectorAll("[data-hero-option]")].entries()) {
        const option = select.options[index];
        button.disabled = option.disabled;
        button.setAttribute("aria-pressed", String(option.selected));
        if (option.selected) picker.querySelector("summary > span").replaceChildren(button.firstElementChild.cloneNode(true));
    }
}

function updateHeroControls() {
    const origin = document.getElementById("actionDropdownOrigin");
    const dragon = document.getElementById("actionDropdownOriginDragon");
    const giant = document.getElementById("actionDropdownOriginGiant");
    const classes = document.getElementById("actionDropdownClass");
    origin.value = rulerOrigin;
    dragon.parentElement.hidden = rulerOrigin !== "Dragon";
    giant.parentElement.hidden = rulerOrigin !== "Giant";
    if (rulerOrigin === "Dragon") dragon.value = rulerSubType;
    if (rulerOrigin === "Giant") giant.value = rulerSubType;
    const disabled = heroOriginClasses[rulerOrigin] ?? [];
    for (const option of classes.options) option.disabled = disabled.includes(option.value);
    classes.value = rulerClass;
    syncHeroPicker(origin);
    syncHeroPicker(classes);
}

function HandlePage() {
    const workspace = document.getElementById("hero-workspace");
    heroBonusSkillPoints = parseHeroBonusPoints(searchParams.get("bonus"));
    workspace.hidden = false;
    document.getElementById("hero-loading").remove();
    document.getElementById("actionDropdownOrigin").addEventListener("change", (event) => {
        rulerOrigin = event.target.value;
        rulerSubType = { Dragon: "OrderDragon", Giant: "GiantFire" }[rulerOrigin] ?? "";
        if (heroOriginClasses[rulerOrigin]?.includes(rulerClass)) rulerClass = rulerOrigin === "Eldritch" ? "Ritualist" : "Warrior";
        updateHeroControls();
        ResetAll();
    });
    for (const id of ["actionDropdownOriginDragon", "actionDropdownOriginGiant"]) {
        document.getElementById(id).addEventListener("change", (event) => {
            rulerSubType = event.target.value;
            ResetAll();
        });
    }
    document.getElementById("actionDropdownClass").addEventListener("change", (event) => {
        rulerClass = event.target.value;
        ResetAll();
    });
    document.getElementById("reset").addEventListener("click", ResetAll);
    document.getElementById("hero-share-button").setAttribute("aria-controls", "hero-share");
    document.getElementById("hero-share-button").setAttribute("aria-expanded", "false");
    document.getElementById("hero-share-button").addEventListener("click", (event) => {
        const panel = document.getElementById("hero-share");
        panel.hidden = !panel.hidden;
        event.currentTarget.setAttribute("aria-expanded", String(!panel.hidden));
        if (!panel.hidden) {
            GetQuickLinkHero();
            document.getElementById("hero-copy-status").textContent = "";
            document.getElementById("shareLink").select();
        }
    });
    document.getElementById("buildNameInput").addEventListener("input", GetQuickLinkHero);
    for (const id of ["hero-skill-detail", "selectionsHolder"]) {
        document.getElementById(id).addEventListener("close", closeTooltips);
    }
    document.getElementById("copyButton").addEventListener("click", async () => {
        GetQuickLinkHero();
        const field = document.getElementById("shareLink");
        const status = document.getElementById("hero-copy-status");
        try {
            await navigator.clipboard.writeText(field.value);
            status.textContent = heroText("copied");
        } catch {
            field.select();
            status.textContent = heroText("copyManual");
        }
    });
    const trees = workspace.querySelector(".hero-trees");
    for (const button of workspace.querySelectorAll("[data-hero-section-button]")) {
        button.addEventListener("click", () => {
            trees.dataset.heroActive = button.dataset.heroSectionButton;
            fitHeroTrees();
            for (const item of workspace.querySelectorAll("[data-hero-section-button]")) {
                item.setAttribute("aria-pressed", String(item === button));
            }
        });
    }
    new ResizeObserver(fitHeroTrees).observe(trees);
    if (searchKeyword) TestLoad(searchKeyword);
    else ResetAll();
    updateHeroControls();
}

function fitHeroTrees() {
    const trees = document.querySelector(".hero-trees");
    const cards = [...trees.children];
    const stages = cards.map((card) => card.querySelector(".hero-tree-scroll"));
    const widths = stages.map((stage) => Number(stage.firstElementChild.dataset.width || 235));
    const compact = heroCompact.matches;
    const style = getComputedStyle(cards[0]);
    const inset = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) +
        parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    const gap = compact ? 0 : parseFloat(getComputedStyle(trees).columnGap) * (cards.length - 1);
    const count = compact ? 1 : cards.length;
    const available = trees.clientWidth - gap - inset * count;
    const natural = compact ? Math.max(...widths) : widths.reduce((total, width) => total + width, 0);
    const fitted = Math.min(1, (available - 2 * count) / natural);
    // Keep touch targets readable when the widest tree genuinely needs horizontal panning.
    const scale = compact && natural * 0.67 - available > 24 ? 0.67 : fitted;
    trees.style.setProperty("--hero-tree-scale", scale);
    if (compact) trees.style.removeProperty("grid-template-columns");
    else {
        const spare = (available - natural * scale) / count;
        trees.style.gridTemplateColumns = widths.map((width) => `${width * scale + inset + spare}px`).join(" ");
    }
    for (const [index, stage] of stages.entries()) {
        const overflow = widths[index] * scale - stage.clientWidth;
        const canPan = compact && stage.clientWidth > 0 && overflow > 1;
        stage.toggleAttribute("data-can-pan", canPan);
        stage.tabIndex = canPan ? 0 : -1;
        stage.previousElementSibling.hidden = !canPan;
        if (canPan && cards[index].dataset.heroSection === "class") {
            const key = `${widths[index]}:${stage.clientWidth}:${scale}`;
            if (stage.dataset.centered !== key) {
                stage.scrollLeft = overflow / 2;
                stage.dataset.centered = key;
            }
        }
    }
}

function heroSkillNeedsDetails(event) {
    return heroTouch.matches || heroCompact.matches || event.detail === 0;
}

function ShowHeroSkillDetails(skill, subtype, node) {
    const dialog = document.getElementById("hero-skill-detail");
    const skillLoc = getLocalizedHeroSkill(skill);
    const content = document.getElementById("hero-skill-content");
    const state = document.getElementById("hero-skill-state");
    const button = document.getElementById("hero-skill-action");
    const active = node.classList.contains("activated");
    const locked = !active && (node.classList.contains("blocked") ||
        (!node.classList.contains("selectable") && skill.group_name !== "Affinity Hero Skill Group"));
    document.getElementById("hero-skill-title").textContent = heroSkillName(skillLoc);
    state.textContent = locked ? heroText("locked") : "";
    button.disabled = locked;
    button.textContent = heroText(active ? "remove" : "learn");
    button.onclick = () => {
        toggleNodeSelection(skill, node, skill.group_name === "Affinity Hero Skill Group");
        if (node.classList.contains("activated") !== active) dialog.close();
        else state.textContent = heroText(active ? "cannotRemove" : "locked");
    };
    closeTooltips();
    const initial = CreateHeroSkillTooltip(skillLoc, subtype, false, false);
    content.replaceChildren(initial);
    dialog.showModal();
    heroReferences.then(() => {
        if (!initial.isConnected || !dialog.open) return;
        initial.replaceWith(CreateHeroSkillTooltip(skillLoc, subtype, false));
        if (locked && skill.required_skills?.length) {
            const prerequisites = skill.required_skills.map(({ resid }) => {
                const required = ReturnHeroSkillItself(null, resid);
                return required && heroSkillName(getLocalizedHeroSkill(required));
            }).filter(Boolean);
            if (prerequisites.length) {
                const hint = document.createElement("p");
                hint.textContent = `${heroText("requires")} · ${prerequisites.join(" / ")}`;
                content.append(hint);
            }
        }
        HandleExtraTooltips(content);
    });
}
