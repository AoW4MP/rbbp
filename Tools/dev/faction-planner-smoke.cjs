// Start Tools/dev/serve.py 8815, then run with playwright-core available.
// node Tools/dev/faction-planner-smoke.cjs RU   (or EN)
const { chromium } = require("playwright-core");
const failures = [];
(async () => {
  let b = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  try {
    let p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
    const base = process.env.RBBP_BASE || "http://127.0.0.1:8815/rbbp";
    p.on("pageerror", (e) => failures.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400 && r.url().startsWith(base + "/"))
        failures.push(r.url());
    });
    await p.addInitScript(
      (language) => (localStorage.userSettings = JSON.stringify({ language })),
      process.argv[2] || "RU",
    );
    await p.goto(base + "/HTML/FactionCreator.html");
    p.setDefaultTimeout(12000);
    await p.waitForSelector("#planner .step");
    let click = (s) => p.click("#planner " + s);
    const assert = require("assert/strict");
    const action = (a) => click("[data-do=" + a + "]"),
      step = (i) => click('[data-do=go][data-i="' + i + '"]'),
      select = async (k) => {
        await click('#grid [data-k="' + k + '"]');
      };
    await click("[data-f=traits]");
    assert.equal(await p.locator(".traitGroup").count(), 6);
    await select("coward");
    assert.equal(await p.locator(".formBudget").innerText(), "5/6");
    assert.match(await p.locator("#info .level").first().innerText(), /5\/6/);
    await select("coward");
    assert.equal(await p.locator(".formBudget").innerText(), "5/5");
    await click("#grid [data-k=ferocious]");
    assert.equal(await p.locator("#grid .locked[data-k=ferocious]").count(), 1);
    await select("strong");
    await select("ferocious");
    await step(6);
    assert.equal(await p.locator("#grid button").count(), 2);
    assert.match(await p.locator("#info .forge-types-ability").first().innerText(), /16/);
    const heading = p.locator("#info h2");
    const chosen = await heading.innerText();
    await p.hover("#grid .tile:not(.on)");
    await p.waitForTimeout(440);
    assert.notEqual(await heading.innerText(), chosen);
    await p.mouse.move(1,1);
    await p.waitForTimeout(60);
    assert.equal(await heading.innerText(), chosen);
    await step(5);
    await select("warrior");
    await step(6);
    assert.equal(await p.locator("#grid button").count(), 3);
    await step(1);
    await select("feudal");
    assert.equal(await p.locator("#info .variants .on").count(), 1);
    await click("#info [data-k=feudal_monarchy]");
    await step(2);
    await click("#grid [data-k=vision_of_promise]");
    assert.equal(await p.locator("#grid .on").count(), 2);
    await select("adept_settlers");
    await select("vision_of_promise");
    assert.equal(await p.locator("#info .variants button").count(), 3);
    assert.equal(await p.locator("#info .variants .on").count(), 0);
    await click("#info .variants button");
    assert.equal(await p.locator("#info .variants .on").count(), 1);
    await click("#info .variants .on");
    assert.equal(await p.locator("#info .variants .on").count(), 0);
    await click('#info [data-k=vision_of_promise_materium]');
    const city = await p.locator("#info .description").first().innerText();
    assert.match(city, /IV/);
    assert.match(city, /10[\s\S]*80\+/);
    await select("vision_of_promise");
    await select("vision_of_destiny");
    const order = async () => Number(await p.locator("#nav .line .badge").nth(2).innerText());
    const baseOrder = await order();
    await click("#info [data-k=vision_of_destiny_order]");
    assert.equal(await order(), baseOrder + 1);
    await action("completeDestiny");
    assert.equal(await order(), baseOrder + 2);
    await action("share");
    await p.reload();
    await p.waitForSelector("#planner .step");
    assert.equal(await order(), baseOrder + 2);
    await click("#info [data-k=vision_of_destiny_nature]");
    assert.equal(await order(), baseOrder);
    assert.equal(await p.locator(".questProgress").getAttribute("aria-pressed"), "false");
    await select("vision_of_destiny");
    await select("vision_of_promise");
    await click("#info [data-k=vision_of_promise_materium]");
    await step(3);
    assert(await p.locator("#info .unlock .objectRow").count() > 0);
    await step(4);
    await select("giant_king");
    assert.equal(await p.locator("#info .variants button").count(), 4);
    await select("elder_vampire");
    await step(6);

    let pure = await p.locator("#grid").innerText();
    await step(4);
    await click("#info [data-k=elder_vampire_hybrid]");
    await step(6);

    assert.equal(pure, await p.locator("#grid").innerText());
    await step(7);
    assert.equal(await p.locator("#grid button").count(), 18);
    await select("ambgloryseeker");
    assert.equal(await p.locator("#info .level").count(), 2);
    assert.match(await p.locator("#info").innerText(), /100/);
    await click("#hire");
    await action("addHero");
    await action("addHero");
    await select("ranger");
    await click("[data-do=tab][data-f=weapon]");
    const loadoutIds = () => p.locator("#grid .tile").evaluateAll(nodes =>
      nodes.map(node => node.dataset.k.split(":")[1]).sort());
    assert.deepEqual(await loadoutIds(), ["0000041B00000CEC", "0000048D000010E1", "0000048D0000113E", "0000048D0000113F"]);
    await step(1);
    await select("industrious");
    await click("#hire");
    await click("[data-do=tab][data-f=weapon]");
    assert.deepEqual(await loadoutIds(), ["0000041B00000CEB", "0000048D0000113F"]);
    await step(1);
    await select("feudal");
    await click("#hire");
    await click("[data-do=tab][data-f=amb]");
    assert.equal(await p.locator("#grid button").count(), 20);
    await click("[data-do=tab][data-f=weapon]");
    assert(!(await p.locator("#grid").innerText()).includes("★"));
    await click("[data-do=tab][data-f=gov]");
    assert.equal(await p.locator("#grid .tile").count(), 10);
    await select("govtrollkin_governor");
    assert.equal(await p.locator("#info .level").count(), 4);
    await select("govspecialist_governor");
    assert.equal(await p.locator("#info .level").count(), 4);
    await click("#booksTab");
    await click('[data-do=school][data-i="0"]');
    assert.equal(await p.locator("#grid [data-k=tome_of_beasts]").count(), 0);
    await click('[data-do=school][data-i="0"]');
    assert.equal(
      await p.locator("#grid .locked[data-k=tome_of_artificing]").count(),
      1,
    );
    const start = await p.locator("#nav .line").innerText();
    for (const k of ["tome_of_rock", "tome_of_artificing"]) {
      await click('#grid [data-k="' + k + '"]');
    }
    assert.notEqual(await p.locator("#nav .line").innerText(), start);
    await click('[data-do=later][data-i="0"]');
    assert.equal(await p.locator(".bad").count(), 1);
    await click('[data-do=later][data-i="0"]');
    await click("#review");
    await p.locator("[data-do=star]").first().click();
    await action("filter");
    assert.equal(await p.locator("[data-do=star]").count(), 1);
    await action("share");
    let url = p.url();
    await p.reload();
    await p.waitForSelector("#planner .cols");
    await action("share");
    assert.equal(url, p.url());
    await action("resetStars");
    await click("#hire");
    assert.equal(await p.locator("#work .row").count(), 2);
    for (let i = 0; i < 8; i++) await action("random");
    for (const width of [1440, 960, 390]) {
      await p.setViewportSize({ width, height: 920 });
      for (const selector of ["#editor", "#hire", "#review", "#booksTab"]) {
        await click(selector);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    }
    assert.deepEqual(failures, []);
    console.log("pass", process.argv[2] || "RU");
  } finally {
    await b.close();
  }
})();
