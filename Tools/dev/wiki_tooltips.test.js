const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const builder = fs.readFileSync("Data/Builder.js", "utf8");
const loader = fs.readFileSync("Data/src/dataloader.js", "utf8");
const tooltips = fs.readFileSync("Data/src/tooltips.js", "utf8");
const context = vm.createContext({
    cleanTranslation: (text) => text,
    getUserSettings: () => ({}),
    jsonReferenceDescriptionsLocalized: {
        "Grants Bounty Hunter.": "Grants [hyperlink,GLOBAL.PROPERTIES.BOUNTY_HUNTER]Bounty Hunter[/hyperlink]."
    },
    jsonUnitAbilitiesLocalized: [{ name: "Bounty" }, { name: "Same Ability" }, { name: "Same Ability" }],
    jsonAllFromPOLocalized: []
});
context.window = context;
vm.runInContext(loader.slice(loader.indexOf("function sanitizeLocalizationMacros"), loader.indexOf("function SanitizeAllFromPO")), context);
assert.equal(context.sanitizeLocalizationMacros("<<c:<hyperlink>Империя</hyperlink>>>"),
    "<hyperlink>Империя</hyperlink>");
vm.runInContext(builder.slice(builder.indexOf("function highlightNumbersInDiv"), builder.indexOf("function lookupStatusEffect")), context);
assert.match(vm.runInContext('AddTagIconsForStatusEffects("<hr>Grants Bounty Hunter.")', context),
    /data-key="GLOBAL.PROPERTIES.BOUNTY_HUNTER">Bounty Hunter<\/hyperlink>/);
assert.equal(vm.runInContext('AddTagIconsForStatusEffects("Same Ability")', context), "Same Ability");
const link = vm.runInContext('AddTagIconsForStatusEffects("[spellref,GLOBAL.PROPERTIES.TEST_1.Hyperlink]Test[/spellref]")', context);
assert.match(link, /data-key="GLOBAL.PROPERTIES.TEST_1">Test/);
assert.equal(context.AddTagIconsForStatusEffects(link), link);
assert.equal(context.highlightNumbersInDiv(link + " 4"), link + ' <span class="number-highlight">[4]</span>');
assert.match(loader, /tooltipselectable:\s*true/);
assert.match(tooltips, /function settleTooltipChain/);
for (const language of ["EN", "RU"]) {
    const guide = JSON.parse(fs.readFileSync("Data/" + language + "/rbbp_guide_tooltips.json", "utf8"));
    for (const [name, entry] of Object.entries(guide)) {
        assert.ok(!Object.hasOwn(entry, "description"), name + " duplicates a wiki description");
    }
}
