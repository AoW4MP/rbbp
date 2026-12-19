const assert = require("node:assert/strict");
const path = require("node:path");
const puppeteer = require(process.env.RBBP_PUPPETEER || "puppeteer");
const base = process.env.RBBP_URL || "http://127.0.0.1:8817/rbbp";
const pagePath = "/HTML/GeneralCultureTomes.html?type=mercantile_barony&.html=";
const origin = '[data-key="GLOBAL.PROPERTIES.BOUNTY_HUNTER"][data-tooltip-bound="true"]';
const bounty = 'dialog[open] [data-key="GLOBAL.PROPERTIES.BOUNTY"][data-tooltip-bound="true"]';
const tier = 'dialog[open] [data-key="GLOBAL.UnitTierConcept"][data-tooltip-bound="true"]';

async function run() {
    const browser = await puppeteer.launch({
        executablePath: process.env.RBBP_CHROME || undefined,
        headless: true
    });
    try {
        for (const language of ["EN", "RU"]) {
            const context = await browser.createBrowserContext();
            const page = await context.newPage();
            await page.setViewport({ width: 1500, height: 1000 });
            if (language === "RU") {
                await page.evaluateOnNewDocument(() => {
                    if (!localStorage.getItem("userSettings")) localStorage.setItem("userSettings", '{"language":"RU"}');
                });
            }
            await page.goto(base + pagePath, { waitUntil: "networkidle0" });
            await page.waitForSelector(origin, { timeout: 12000 });
            assert.equal(await page.$eval("#tooltipCheckbox", (el) => el.checked), true);
            assert.equal(await page.$eval(origin, (el) => el.textContent),
                language === "RU" ? "Охотник за головами" : "Bounty Hunter");

            for (const selector of [origin, bounty, tier]) {
                await page.waitForSelector(selector, { visible: true, timeout: 5000 });
                await page.hover(selector);
            }
            await page.waitForFunction(() => document.querySelectorAll("dialog[open]").length === 3, { timeout: 5000 });
            await page.waitForSelector('dialog[open] [data-key="GLOBAL.StatusResistanceConcept"][data-tooltip-bound="true"]');
            await new Promise((resolve) => setTimeout(resolve, 220));
            assert.equal(await page.$$eval("dialog[open]", (els) => els.length), 3);
            if (process.env.RBBP_SCREENSHOTS) {
                await page.screenshot({ path: path.join(process.env.RBBP_SCREENSHOTS, "rbbp-tooltips-" + language + ".png") });
            }
            if (language === "RU") {
                const upkeep = 'dialog[open] [data-key="GLOBAL.UnitUpkeepConcept"][data-tooltip-bound="true"]';
                await page.hover(upkeep);
                await page.waitForFunction(() => [...document.querySelectorAll("dialog[open]")]
                    .some((dialog) => dialog.innerText.includes("Стоимость содержания зависит")));
                const description = await page.$$eval("dialog[open]", (dialogs) =>
                    dialogs.find((dialog) => dialog.innerText.includes("Стоимость содержания зависит")).innerText);
                assert.match(description, /Каждый ход на глобальной карте воины/);
                assert.match(description, /в золоте и мане/);
                assert.doesNotMatch(description, /[A-Za-z]{2}/);
                if (process.env.RBBP_SCREENSHOTS) {
                    await page.screenshot({ path: path.join(process.env.RBBP_SCREENSHOTS, "rbbp-upkeep-RU.png") });
                }
            }
            await page.mouse.move(1485, 985);
            await page.waitForFunction(() => document.querySelectorAll("dialog[open]").length === 0, { timeout: 3000 });
            await page.hover(origin);
            await page.waitForSelector("dialog[open]", { timeout: 3000 });
            await page.keyboard.press("Escape");
            assert.equal(await page.$$eval("dialog[open]", (els) => els.length), 0);
            await page.$eval("#tooltipCheckbox", (el) => el.click());
            await page.reload({ waitUntil: "networkidle0" });
            await page.waitForSelector(origin, { timeout: 12000 });
            assert.equal(await page.$eval("#tooltipCheckbox", (el) => el.checked), false);
            console.log(language + " tooltip chain, Escape and saved opt-out passed");
            await context.close();
        }
        for (const language of ["EN", "RU"]) {
            const context = await browser.createBrowserContext();
            const page = await context.newPage();
            await page.goto(base + "/HTML/RBBP.html");
            await page.evaluate((lang) => localStorage.setItem("userSettings", JSON.stringify({ language: lang })), language);
            await page.reload();
            await page.waitForFunction(() => Object.values(window.__rbbpEntityData || {})
                .some(({ obj }) => obj.id === "collector"));
            const descriptions = await page.evaluate(async (lang) => {
                const index = await BuildRbbpEntityIndexByEnglishName(lang);
                const collector = index.get("Collector");
                const defense = index.get("Indestructible Defense");
                return {
                    collectorType: collector.type,
                    push: BuildRbbpEntityTooltip(index.get("Consolidating Push")),
                    phaseI: BuildRbbpEntityTooltip(index.get("Eldritch Phase I")),
                    phaseII: BuildRbbpEntityTooltip(index.get("Eldritch Phase II")),
                    sharedDefense: (defense.loc || defense.obj).description ===
                        tooltipReference("GLOBAL.PROPERTIES.INDESTRUCTIBLE_DEFENSE").description
                };
            }, language);
            assert.equal(descriptions.collectorType, "structure");
            assert.match(descriptions.push, /20/);
            assert.doesNotMatch(descriptions.push, /\{[^{}]+\}/);
            assert.match(descriptions.phaseI, /2<range><\/range>/);
            assert.match(descriptions.phaseII, /4<range><\/range>/);
            assert.ok(descriptions.sharedDefense);
            await context.close();
        }
        const magewright = await browser.newPage();
        await magewright.setViewport({ width: 1282, height: 783 });
        await magewright.goto(base + "/HTML/MercantileUnits.html?type=magewrightBarony", { waitUntil: "networkidle0" });
        await magewright.waitForFunction(() => document.body.innerText.includes("Assign Bounty"));
        const ability = await magewright.evaluateHandle(() => [...document.querySelectorAll("body *")]
            .find((element) => element.childElementCount === 0 && element.textContent.trim() === "Assign Bounty"
                && element.getBoundingClientRect().width));
        await ability.asElement().hover();
        await magewright.waitForFunction(() =>
            document.querySelector("dialog[open]")?.innerText.startsWith("Assign Bounty"));
        const crossing = await magewright.evaluate(() => {
            const dialog = document.querySelector("dialog[open]");
            const box = dialog.getBoundingClientRect();
            const origin = tooltipOrigins.get(dialog).getBoundingClientRect();
            return {
                x: Math.max(box.left + 12, origin.left + 12),
                gap: (box.bottom + origin.top) / 2,
                inside: box.bottom - 12
            };
        });
        await magewright.mouse.move(crossing.x, crossing.gap);
        await magewright.mouse.move(crossing.x, crossing.inside);
        assert.match(await magewright.$eval("dialog[open]", (dialog) => dialog.innerText), /Assign Bounty/);
        await magewright.hover('dialog[open] [data-key="GLOBAL.PROPERTIES.BOUNTY"]');
        await magewright.waitForFunction(() => document.querySelectorAll("dialog[open]").length === 2);
        await magewright.keyboard.press("Escape");
        await magewright.mouse.move(0, 0);
        await ability.asElement().hover();
        await magewright.waitForFunction(() =>
            document.querySelector("dialog[open]")?.innerText.startsWith("Assign Bounty"));
        await magewright.mouse.move(crossing.x, crossing.gap);
        await magewright.waitForFunction(() =>
            document.querySelector("dialog[open]")?.innerText.startsWith("Steel Blast"));
        console.log("Magewright pointer crossing, intentional switching and nested Bounty tooltip passed");
        const catalogContext = await browser.createBrowserContext();
        const catalog = await catalogContext.newPage();
        await catalog.setViewport({ width: 1500, height: 1000 });
        await catalog.evaluateOnNewDocument(() => {
            if (!localStorage.getItem("userSettings")) localStorage.setItem("userSettings", '{"language":"RU"}');
        });
        const catalogCases = [
            ["/HTML/FactionCreation.html?type=Ruler+Origins", "Герой", "GLOBAL.ExperienceConcept"],
            ["/HTML/FactionCreation.html?type=Society+Traits", "Аскеты трансформации", "GLOBAL.UnitConcept"],
            ["/HTML/AstralTomes.html?type=tome_of_the_astral_mirror", "Зеркальный трон", "GLOBAL.ExperienceConcept"]
        ];
        for (const [url, title, key] of catalogCases) {
            await catalog.goto(base + url, { waitUntil: "networkidle0" });
            await catalog.waitForFunction((title, key) => [...document.querySelectorAll(".mod_card")].some((card) =>
                card.querySelector("#modname")?.textContent.trim().startsWith(title)
                && card.querySelector(`[data-key="${key}"][data-tooltip-bound="true"]`)), {}, title, key);
        }
        await catalog.goto(base + "/HTML/Units.html?unit=constrictor", { waitUntil: "networkidle0" });
        await catalog.waitForSelector('.unit-lore:not([hidden]) [data-key="GLOBAL.PROPERTIES.POLEARM_UNIT"][data-tooltip-bound="true"]', { visible: true });
        await catalog.hover('.unit-lore:not([hidden]) [data-key="GLOBAL.PROPERTIES.POLEARM_UNIT"][data-tooltip-bound="true"]');
        await catalog.waitForSelector("dialog[open]");
        await catalog.keyboard.press("Escape");
        await catalog.evaluate(() => {
            const description = document.createElement("p");
            description.id = "test-dynamic-game-reference";
            description.innerHTML = "[hyperlink,GLOBAL.ExperienceConcept]<xp></xp>опыт[/hyperlink]";
            document.body.append(description);
        });
        await catalog.waitForSelector("#test-dynamic-game-reference hyperlink[data-tooltip-bound='true'] xp");
        await catalogContext.close();
        console.log("Ruler origins, society traits, structures, unit lore and dynamic game links passed");

        const skillsContext = await browser.createBrowserContext();
        const skills = await skillsContext.newPage();
        await skills.setViewport({ width: 1500, height: 1000 });
        await skills.evaluateOnNewDocument(() => localStorage.setItem("userSettings", '{"language":"RU"}'));
        const skillsUrl = base + "/HTML/HeroSkillsList.html";
        await skills.goto(skillsUrl + "?source=Dragon+Lord&type=affinity");
        await skills.waitForSelector(".hero-skills[aria-busy=false]");
        assert.equal(await skills.$eval("thead .hero-skill-rulers", (heading) => heading.innerText), "Типы правителей");
        assert.equal(await skills.$(".hero-skill-affinity-requirement"), null);
        for (const name of ["Оберегающая аура", "Электрические атаки"]) {
            const trigger = (await skills.evaluateHandle((name) => [...document.querySelectorAll("button.hero-skill-linked-name")]
                .find((button) => button.textContent === name), name)).asElement();
            assert.ok(trigger, name);
            await trigger.hover();
            await skills.waitForFunction((name) => document.querySelector("#hoverDiv2[open] .hero-skill-content")
                ?.innerText.trim().startsWith(name), {}, name);
            assert.ok(await skills.$eval("#hoverDiv2[open]", (tooltip) => tooltip.innerText.trim().length) > name.length + 20);
            await trigger.click();
            assert.equal(skills.url(), skillsUrl + "?source=Dragon+Lord&type=affinity");
            await skills.keyboard.press("Escape");
        }
        await skills.goto(skillsUrl + "?type=spell");
        const spell = '.hero-skill-spell-unlock a[href$="articas_ice_age"]';
        await skills.waitForSelector(spell);
        assert.equal(await skills.$$eval(".hero-skill-spell-meta", (entries) => entries.length), 14);
        await skills.hover(spell);
        await skills.waitForSelector("#hoverDiv2[open] .hero-skill-spell-cost > span > caststrategic");
        assert.match((await skills.$eval("#hoverDiv2[open]", (tooltip) => tooltip.innerText)).replace(/\s+/g, " "),
            /Глобальное заклинание Стоимость применения · 100 100/);
        await skillsContext.close();
        console.log("Hero skills, linked previews and spell type and cost passed");

        const phone = await browser.newPage();
        await phone.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
        await phone.goto(base + pagePath, { waitUntil: "networkidle0" });
        await phone.waitForSelector(origin, { timeout: 12000 });
        await phone.tap(origin);
        await phone.waitForSelector(bounty, { visible: true, timeout: 5000 });
        await phone.tap(bounty);
        await phone.waitForSelector(tier, { visible: true, timeout: 5000 });
        await phone.tap(tier);
        assert.equal(await phone.$$eval("dialog[open]", (els) => els.length), 3);
        await phone.tap("dialog[open]:last-of-type .tooltip-close");
        assert.equal(await phone.$$eval("dialog[open]", (els) => els.length), 2);
        console.log("Touch tooltip chain and closing the top layer passed");
        const units = await browser.newPage();
        await units.setViewport({ width: 1500, height: 1000 });
        await units.goto(base + "/HTML/Units.html?unit=hoarfrost_manta", { waitUntil: "networkidle0" });
        const extra = "div#hp_tt";
        await units.waitForSelector(extra, { visible: true, timeout: 12000 });
        await units.hover(extra);
        await units.waitForSelector("dialog[open]", { timeout: 5000 });
        console.log("Unit ability tooltip passed");

        const modes = await browser.newPage();
        await modes.setViewport({ width: 1282, height: 783 });
        await modes.goto(base + pagePath, { waitUntil: "networkidle0" });
        await modes.waitForSelector(origin);
        await modes.hover(origin);
        await modes.waitForSelector("#hoverDiv2[open]");
        await modes.evaluate(() => {
            const dialog = document.querySelector("#hoverDiv2[open]");
            const box = dialog.getBoundingClientRect();
            const current = tooltipOrigins.get(dialog);
            const trigger = document.createElement("span");
            trigger.id = "test-adjacent-tooltip";
            trigger.style.cssText = "position:fixed;z-index:9999;width:20px;height:20px";
            const x = box.left + 20;
            const y = box.top > current.getBoundingClientRect().bottom ? box.top - 20 : box.bottom;
            trigger.style.left = x + "px";
            trigger.style.top = y + "px";
            document.body.append(trigger);
            const content = document.createElement("span");
            content.textContent = "Neighbor tooltip";
            addTooltipListeners(trigger, content);
            window.testPopupCrossing = { x: x + 10, y: y + 10, inside: box.top > y ? box.top + 10 : box.bottom - 10 };
        });
        const secondary = await modes.evaluate(() => window.testPopupCrossing);
        await modes.mouse.move(secondary.x, secondary.y);
        await modes.mouse.move(secondary.x, secondary.inside);
        await new Promise((resolve) => setTimeout(resolve, 200));
        assert.match(await modes.$eval("#hoverDiv2[open]", (dialog) => dialog.innerText), /Bounty Hunter/);
        assert.equal(await modes.$("#hoverDiv[open]"), null);
        await modes.keyboard.press("Escape");
        await modes.$eval("#tooltipCheckbox", (checkbox) => checkbox.click());
        await modes.hover(origin);
        await modes.waitForSelector("#hoverDiv2[open]");
        assert.equal(await modes.$eval("#hoverDiv2", (dialog) => getComputedStyle(dialog).pointerEvents), "none");
        await modes.mouse.move(0, 0);
        await modes.waitForFunction(() => !document.querySelector("#hoverDiv2").open);
        console.log("Secondary tooltip crossing and non-selectable hover passed");
    } finally {
        await browser.close();
    }
}

run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
