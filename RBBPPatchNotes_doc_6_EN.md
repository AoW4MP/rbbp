# Mod fixes
- Fixed city defenses and tactical map selection for sieges on water.
- Fixed {{Siege Projects|Siege Project}} selection on water.
# Victory conditions
## [victorymagic] {{Magic Victory}}
- Strategic spell: {{Bind Gold Ancient Wonder}}
  - Reduced bonus
    - +50 -> +20 [knowledge]
# Realm traits
## {{Subdued Umbral Abyss}}
- Added rare regions with Umbral Dwellings
- Reduced the minimum number of Umbral Dwellings
  - 2 -> 1
## {{Crystal Dwelling}}
- Reduced the size of the {{Crystal Dwelling}} region on the world map
  - 279 → 55 hexes
## (New) {{Subdued Shrouded Isles}}
- Optional realm trait
- Incompatible with
  - {{Umbral Abyss}}
  - {{Subdued Umbral Abyss}}
  - {{Shrouded Isles}}
- There are no hidden Shrouded Isles regions
- There is no quest to activate Ancient Obelisks
- Removed Shrouded Isles regions containing more than one Magic Material
# Lords
## Created leaders
### Observer
- Fixed compatibility with certain Realm Traits
- Now appears on the map as an immobile, invulnerable unit
  - For compatibility with scripts and triggers
### The Grey Wizard
- Fixed compatibility with certain Realm Traits
- Now appears on the map as an immobile, invulnerable unit
  - For compatibility with scripts and triggers
# Actions on heroes
- Increased the cost of raising the hero cap
  - Cost per [turn] before the cap increases automatically
    - 30 -> 60 [influence]
# Hero classes
## [ritualist] Ritualist
- Removed access to Breachgun and Axe weapons
- Active ability - {{Hostile Wildgrowth}}
  - Reduced cooldown
    - 2 -> 1 [turn]
- Active ability: {{Rite of Restoration}}
  - Added effect
    - Removes 2 negative status effects
- Active ability: {{Rite of Vigil}}
  - Increased effect
    - Bolstered Defense
      - 1 -> 2
    - Bolstered Resistance
      - 1 -> 2
- Passive ability: {{Rite of Fury}}
  - Added effect
    - 1 Strengthened
## [battlesaint] Battlesaint
- Passive ability: {{Purifying Fervor}}
  - Added effect
    - Adjacent friendly units lose 2 negative status effects
- Active ability: {{Battlesaint Condemnation|Condemnation}}
  - Now always applies 2 stacks of Weakened
  - Added effect
    - Applies Mana Drained for 1 [turn]
    - Applies 5 stacks of Burning for 3 [turn]
## [deathknight] Death Knight
- Removed access to Breachgun and Axe weapons
## [defenderclass] Defender
- Passive ability: {{Sentinel}}
  - Increased effect
    - +20% -> +40%
- Passive ability: {{Defender Adaptive Armor|Adaptive Armor}}
  - Added effect
    - When this unit's [hp] drops to 33% or less, it gains Steadfast
- Active ability - {{Consolidating Push}}
  - Now a {{Free Action}}
  - No longer enters Defense Mode
## [warlock] Warlock
- Removed access to Breachgun and Axe weapons
## [mage] Elementalist
- Removed access to Breachgun and Axe weapons
# Item forge
## Active abilities
### {{Forge Fire Breath|Fire Breath}}
- Fixed an issue where Dragon Lord abilities affected this infusion
### {{Forge Frost Breath|Frost Breath}}
- Fixed an issue where Dragon Lord abilities affected this infusion
### {{Forge Putrid Breath|Putrid Breath}}
- Fixed an issue where effects that modify [range] applied to this ability
### Dirge of the Damned
- Now requires 2 {{Pale Tidebloom}} to unlock
## Items in the game
### {{Parley}}
- Fixed the tags for the Breachgun and Axe weapon type
# Cultures
## [culturefeudal] {{Feudal}}
### [monarchy] {{Feudal - Monarchy}}
- Faction combat spell: {{Monarch's Decree}}
  - Replaced with {{Hold the Line}}
### [aristocracysub] {{Feudal - Aristocracy}}
- Faction combat spell - {{Hold the Line}}
  - Added [materium] affinity
## [culturedark] {{Dark}}
### [cultdeath] {{Dark - Cult of Death}}
- Faction strategic spell - {{Morbid Sacrifice}}
  - Reduced effect
    - +20 -> +10 [hp]
## [reaverimperial] Reaver
### [reaverfederate] Reaver - Federate
- Changed the starting Rally of the Lieges roster
  - Removed one Tier I {{Pistoleer}}
  - Removed one Tier I {{Mercenary}}
- City structure: {{Extraction Nexus}}
  - Added effect
    - Adds the following unit to the Rally of the Lieges
      - Tier III {{Breacher}}
## [cultureoathsworn] {{Oathsworn}}
- Unit - {{Vowkeeper}} T2
  - Active ability - {{Vow of Healing}}
    - Reverted to the base game behavior
## [mercantile] {{Mercantile}}
### [mercantile_barony] {{Mercantile - Barony}}
- Tier II unit: {{Magewright}}
  - Fixed a missing tag
    - RacialUnit
# Form Traits
## Mounts
### {{Death Beetle Mounts}}
- Reverted to the base game behavior
## Flaws
### {{Coward}}
- Reverted to the base game behavior
# Society Traits
## [affinityorder] Order
### {{Devotees of Good}}
- Reverted to the base game behavior
## [affinitychaos] Chaos
### {{Chosen Destroyers}}
- Reduced bonus
  - +3 -> +1 [traderoutetoken]
## [affinitymaterium] Materium
### {{Merchant State}}
- Removed the bonus for trade routes with foreign cities
- Added a bonus
  - The city gains
    - +1 [guildslot]
    - +4 [traderoutetoken]
- Added a bonus to all [traderoutetoken] Trade Routes
  - +5 [influence]
# Tomes
## [affinityorder] Order
### Tier II {{Tome of the Beacon}} [order] [order]
- Tier III unit: {{Chaplain}}
  - Active ability: {{Healing Prayer}}
    - Increased effect
      - 35 -> 60 [temphp]
### {{Tome of the Archon}} T4 [order] [order]
- Unit - {{Astra}} T5
  - Reverted to the base game behavior
## [affinitychaos] Chaos
### {{Tome of Mayhem}} T2 [chaos] [chaos]
- Combat spell: {{Curse of Misfortune}}
  - Now has a 90% chance to apply 2 stacks of Misfortune
### Tier III {{Tome of Devastation}} [chaos] [chaos]
- Tier IV unit: {{Warbreed}}
  - Added ability
    - {{Sprint}}
## [affinitymaterium] Materium
### {{Tome of Transmutation}} T3 [materium] [materium]
- Tier IV unit: {{Transmuter}}
  - Active ability: {{Transmute}}
    - Removed effects
      - Sundered Resistance
      - Bolstered Resistance
    - Increased effect
      - Sundered Defense
        - 1 -> 2
## Mixed
### {{Tome of Evolution}} T1 [nature] [chaos]
- Unit enchantment: {{Rapid Evolution Enchantment}}
  - Only units with Evolve now gain {{Slip Away}}
  - Units with Product of Evolution gain
    - +10 [hp]
    - +1 [defense]
    - +1 [resistance]
### {{Tome of the Dreadnought}} T3 [materium] [chaos]
- Unit - {{Ironclad}} T4
  - Removed the High Maintenance passive ability
### {{Tome of Dragons}} T3 [nature] [chaos]
- Combat spell - {{Purifying Flame}}
  - Reverted to the base game behavior
- Strategic spell: {{Call young Dragon|Call Young Dragon}}
  - Tier III unit: {{Young Fire Dragon}}
    - Removed passive ability
      - High Maintenance
  - Tier III unit: {{Young Frost Dragon}}
    - Removed passive ability
      - High Maintenance
  - Tier III unit: {{Young Golden Dragon}}
    - Removed passive ability
      - High Maintenance
  - Tier III unit: {{Young Obsidian Dragon}}
    - Removed passive ability
      - High Maintenance
### {{Tome of the Cosmos}} T5 [astral] [shadow] [chaos] [nature] [materium] [order]
- Warrior enchantment - {{Cosmos Awakening}}
  - Reverted to the base game behavior
  - Fixed the Russian translation
# Neutral units
## Tier IV
### Tier IV unit: {{Bone Dragon}}
- Removed passive ability
  - High Maintenance
## Tier V
### Tier V unit: {{Obsidian Dragon}}
- Removed passive ability
  - High Maintenance
- Added a passive ability
  - Status Effect Immunity: Electrified
- Active ability: {{Lightning Breath}}
  - Increased the chance to apply Stunned
    - 60% -> 90%
### Tier V unit: {{Golden Dragon}}
- Removed passive ability
  - High Maintenance
- Added a passive ability
  - Status Effect Immunity: Blinded
### Tier V unit: {{Frost Dragon}}
- Removed passive ability
  - High Maintenance
- Added a passive ability
  - Status Effect Immunity: Chilled
  - Status Effect Immunity: Frozen
- Active ability: {{Frost Breath}}
  - Reduced the chance to apply Frozen
    - 60% -> 30%
### Tier V unit: {{Fire Dragon}}
- Removed passive ability
  - High Maintenance
- Added a passive ability
  - Status Effect Immunity: Burning
- Active ability: {{Fire Breath}}
  - Increased the number of Burning stacks applied
    - 3 -> 5
