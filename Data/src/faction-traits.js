function getFactionTraitCatalog() {
    const traits = new Map([...jsonFactionCreation2, ...jsonFactionCreation].filter(trait => trait.id)
        .map(trait => [trait.id, trait]));
    const prophecies = [...new Set(findTraitsWithArgument("Visions", ""))]
        .filter(id => traits.get(id)?.type !== "SubSociety");
    const prophecyIds = new Set(prophecies);
    const sections = new Map([
        ["Form Trait", findTraitsWithArgument("Form", "")],
        ["Society Traits", [...new Set(findTraitsWithArgument("society", ""))].filter(id => !prophecyIds.has(id))],
        ["Cultures", findTraitsWithArgument("Culture", "")],
        ["Ruler Origins", findTraitsWithArgument("Ruler Origin", "")]
    ]);
    const variants = new Map();
    for (const trait of traits.values()) {
        const type = trait.type === "Culture" ? "SubCulture" : trait.id === "giant_king" ? "SubType" :
            prophecyIds.has(trait.id) ? "SubSociety" : "";
        if (type) variants.set(trait.id, jsonFactionCreation.filter(child =>
            child.type === type && child.requirement === trait.name));
    }
    return { traits, sections, prophecies, variants };
}
