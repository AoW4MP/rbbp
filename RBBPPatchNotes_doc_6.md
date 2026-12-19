# Исправления мода (Mod fixes)
- Исправлены городские защитные строения и выбор тактической карты при осаде на воде.
- Исправлен выбор осадных проектов (Siege Projects) на воде.
# Условия победы (Victory conditions)
## [victorymagic] Магическая победа (Magic Victory)
- Стратегическое заклинание - Подчинить золотое древнее чудо (Bind Gold Ancient Wonder)
  - Уменьшен бонус
    - +50 -> +20 [knowledge]
# Особенности мира (Realm traits)
## Ослабленная пучина мрака (Subdued Umbral Abyss)
- Добавлены редкие регионы с Обиталищами Тьмы
- Уменьшено минимальное количество Обиталищ Тьмы
  - 2 -> 1
## Кристаллический чертог (Crystal Dwelling)
- Уменьшен размер региона Кристаллический чертог (Crystal Dwelling) на стратегической карте
  - 279 → 55 гексов
## (Создано) Ослабленные Омрачённые острова (Subdued Shrouded Isles)
- Особенность дополнительная
- Не совместима
  - Пучины мрака (Umbral Abyss)
  - Ослабленная пучина мрака (Subdued Umbral Abyss)
  - Омрачённые острова (Shrouded Isles)
- Нет скрытых регионов Омрачённых островов (Shrouded Isles)
- Нет квеста на активацию Древних обелисков (Ancient obelisk)
- Убраны регионы Омраченных островов (Shrouded Isles) содержащих более одного Магического ресурса (Magic Materials)
# Лидеры (Lords)
## Созданные лидеры (Created leaders)
### Наблюдатель (Observer)
- Исправлена совместимость с некоторыми Особенностями мира (Realm traits)
- Теперь имеет присутствие на карте в виде неподвижного и неуязвимого юнита
  - Для совместимости со скриптами и триггерами
### Серый маг (The Grey Wizard)
- Исправлена совместимость с некоторыми Особенностями мира (Realm traits)
- Теперь имеет присутствие на карте в виде неподвижного и неуязвимого юнита
  - Для совместимости со скриптами и триггерами
# Действия над героями (Actions on heroes)
- Увеличена цена повышения предела героев
  - Цена за каждый [turn] до автоматического увеличения предела
    - 30 -> 60 [influence]
# Классы героев (Hero classes)
## [ritualist] Ритуалист (Ritualist)
- Убран из доступа тип оружия - Громобой и топор (Breachgun and Axe)
- Активная способность - Враждебные заросли (Hostile Wildgrowth)
  - Уменьшена перезарядка (Cooldown)
    - 2 -> 1 [turn]
- Активная способность - Обряд восстановления (Rite of Restoration)
  - Добавлен эффект
    - Снимает 2 негативных эффекта (Negative Status Effects)
- Активная способность - Обряд дозора (Rite of Vigil)
  - Увеличен эффект
    - Усиленная защита (Bolstered Defense)
      - 1 -> 2
    - Усиленное сопротивление (Bolstered Resistance)
      - 1 -> 2
- Пассивная способность - Обряд ярости (Rite of Fury)
  -  Добавлен эффект
    - 1 Дополнительная сила (Strengthened)
## [battlesaint] Святой битвы (Battlesaint)
- Пассивная способность - Очистительный пыл (Purifying Fervor)
  -  Добавлен эффект
    - Дружественные воины по соседству избавляются от 2 негативных эффектов (Negative Status Effects)
- Активная способность - Осуждение ({{Battlesaint Condemnation|Condemnation}})
  - Теперь наложение эффекта 2 Слабость (Weakened) гарантированно
  - Добавлен эффект
    - На 1 [turn] применяется эффект Лишённый маны (Mana Drained)
    - На 3 [turn] применяется эффект 5 Горение (Burning)
## [deathknight] Рыцарь Смерти (Death Knight)
- Убран из доступа тип оружия - Громобой и топор (Breachgun and Axe)
## [defenderclass] Защитник (Defender)
- Пассивная способность - Страж (Sentinel)
  - Увеличен эффект
    - +20% -> +40%
- Пассивная способность - Адаптивная броня ({{Defender Adaptive Armor|Adaptive Armor}})
  - Добавлен эффект
    - Когда [hp] этого воина опускается до 33% и ниже, он получает способность Стойкость (Steadfast)
- Активная способность - Сосредоточенный толчок (Consolidating Push)
  - Теперь Бесплатное использование (Free Action)
  - Теперь не переводит в Защитную позицию (Defense Mode)
## [warlock] Чернокнижник (Warlock)
- Убран из доступа тип оружия - Громобой и топор (Breachgun and Axe)
## [mage] Элементалист (Elementalist)
- Убран из доступа тип оружия - Громобой и топор (Breachgun and Axe)
# Кузница предметов (Item forge)
## Активные способности (Active abilities)
### Огненное дыхание ({{Forge Fire Breath|Fire Breath}})
- (Исправление) Убрано влияние способностей Повелителя драконов (Dragon Lord)
### Ледяное дыхание ({{Forge Frost Breath|Frost Breath}})
- (Исправление) Убрано влияние способностей Повелителя драконов (Dragon Lord)
### Зловонное дыхание ({{Forge Putrid Breath|Putrid Breath}})
- (Исправление) Теперь не применяются эффекты влияющие на [range]
### Плач проклятых (Dirge of the Damned)
- Теперь для открытия необходимо 2 Бледный волноцвет (Pale Tidebloom)
## Предметы в игре (Items in the game)
### Парламентер (Parley)
- Исправлены теги для типа оружия Громобой и топор (Breachgun and Axe)
# Культуры (Cultures)
## [culturefeudal] Феодалы (Feudal)
### [monarchy] Феодалы - Монархия (Feudal - Monarchy)
- Фракционное заклинание в бою - Монарший указ (Monarch's Decree)
  - Заменено на заклинание - Держать строй (Hold the Line)
### [aristocracysub] Феодалы - Аристократия (Feudal - Aristocracy)
- Фракционное заклинание в бою - Держать строй (Hold the Line)
  - Добавлен тип приверженности [materium]
## [culturedark] Тьма (Dark)
### [cultdeath] Тьма - Культ Смерти (Dark - Cult of Death)
- Фракционное стратегическое заклинание - Мрачное жертвоприношение (Morbid Sacrifice)
  - Уменьшен эффект
    - +20 -> +10 [hp]
## [reaverimperial] Корсары (Reaver)
### [reaverfederate] Корсары - Федерация (Reaver - Federate)
- Изменен стартовый набор Сбора сеньоров (Rally of the Lieges)
  - Убран один юнит - Пистольер Т1 (Pistoleer)
  - Убран один юнит - Наёмник Т1 (Mercenary)
- Городская постройка - Нексус извлечения (Extraction Nexus)
  - Добавлен эффект
    - К Сбору Сеньоров добавляется юнит
      - Громобой Т3 (Breacher)
## [cultureoathsworn] Присягнувшие (Oathsworn)
- Юнит - Хранительница клятвы Т2 (Vowkeeper)
  - Активная способность - Обет исцеления (Vow of Healing)
    - Откат к ваниле
## [mercantile] Торговцы (Mercantile)
### [mercantile_barony] Торговцы - Баронство (Mercantile - Barony)
- Юнит - Магодей Т2 (Magewright)
  - (Исправление) Добавлен тег
    - RacialUnit
# Особенности облика (Form Traits)
## Ездовые животные (Mounts)
### Верхом на гибельном жуке (Death Beetle Mounts)
- Откат к ваниле
## Недостатки (Flaws)
### Трусливость (Coward)
- Откат к ваниле
# Социальные особенности (Society Traits)
## [affinityorder] Порядок (Order)
### Приверженцы добра (Devotees of Good)
- Откат к ваниле
## [affinitychaos] Хаос (Chaos)
### Избранные разрушители (Chosen Destroyers)
- Уменьшен бонус
  - +3 -> +1 [traderoutetoken]
## [affinitymaterium] Материя (Materium)
### Торговое государство (Merchant State)
- Убран бонус за торговые пути с чужеземным городом
- Добавлен бонус
  - Город получает
    - +1 [guildslot]
    - +4 [traderoutetoken]
- Ко всем [traderoutetoken] добавлен бонус
  - +5 [influence]
# Книги (Tomes)
## [affinityorder] Порядок (Order)
### Книга маяка Т2 (Tome of the Beacon) [order] [order]
- Юнит - Капеллан Т3 (Chaplain)
  - Активная способность - Целительная молитва (Healing Prayer)
    - Увеличен эффект
      - 35 -> 60 [temphp]
### Книга архонтов Т4 (Tome of the Archon) [order] [order]
- Юнит - Астра Т5 (Astra)
  - Откат к ваниле
## [affinitychaos] Хаос (Chaos)
### Книга неразберихи Т2 (Tome of Mayhem) [chaos] [chaos]
- Заклинание в бою - Проклятие невезучести (Curse of Misfortune)
  - Теперь эффект 2x Невезение (Misfortune) накладывается с вероятностью 90%
### Книга уничтожения Т3 (Tome of Devastation) [chaos] [chaos]
- Юнит - Рождённый для войны Т4 (Warbreed)
  - Добавлена способность
    - Бег (Sprint)
## [affinitymaterium] Материя (Materium)
### Книга преобразования Т3 (Tome of Transmutation) [materium] [materium]
- Юнит - Преобразительница Т4 (Transmuter)
  - Активная способность - Трансмутация (Transmute)
    - Убран эффект
      - Пробитое сопротивление (Sundered Resistance)
      - Усиленное сопротивление (Bolstered Resistance)
    - Усилен эффект
      - Пробитая защита (Sundered Defense)
        - 1 -> 2
## Смешанные (Mixed)
### Книга эволюции Т1 (Tome of Evolution) [nature] [chaos]
- Чары для воинов - Чары ускоренной эволюции (Rapid Evolution Enchantment)
  - Теперь способность Исчезновение (Slip Away) получают юниты только с подтипом  Развитие (Evolve)
  - Юниты с подтипом Продукт эволюции (Product of Evolution) получают бонус
    - +10 [hp]
    - +1 [defense]
    - +1 [resistance]
### Книга Оплота Т3 (Tome of the Dreadnought) [materium] [chaos]
- Юнит - Броненосец Т4 (Ironclad)
  - Удалена пассивная способность - Дорогое обслуживание (High Maintenance)
### Книга драконов Т3 (Tome of Dragons) [nature] [chaos]
- Заклинание в бою - Очистительное пламя (Purifying Flame)
  - Откат к ваниле
- Стратегическое заклинание - Вызов молодого дракона (Call young Dragon)
  - Юнит - Молодой огненный дракон Т3 (Young Fire Dragon)
    - Удалена пассивная способность
      - Дорогое обслуживание (High Maintenance)
  - Юнит - Молодой ледяной дракон Т3 (Young Frost Dragon)
    - Удалена пассивная способность
      - Дорогое обслуживание (High Maintenance)
  - Юнит - Молодой золотой дракон Т3 (Young Golden Dragon)
    - Удалена пассивная способность
      - Дорогое обслуживание (High Maintenance)
  - Юнит - Молодой обсидиановый дракон Т3 (Young Obsidian Dragon)
    - Удалена пассивная способность
      - Дорогое обслуживание (High Maintenance)
### Книга космоса Т5 (Tome of the Cosmos) [astral] [shadow] [chaos] [nature] [materium] [order]
- Чары для воинов - Пробуждение космоса (Cosmos Awakening)
  - (Откат к ваниле)
  - (Исправление) Исправлен перевод на Русском языке
# Нейтральные юниты (Neutral units)
## Т4
### Юнит - Костяной дракон Т4 (Bone Dragon)
- Удалена пассивная способность
  - Дорогое обслуживание (High Maintenance)
## Т5
### Юнит - Обсидиановый дракон Т5 (Obsidian Dragon)
- Удалена пассивная способность
  - Дорогое обслуживание (High Maintenance)
- Добавлена пассивная способность
  - Невосприимчивость к эффекту: удар током (Status Effect Immunity: Electrified)
- Активная способность - Дыхание молнии (Lightning Breath)
  - Увеличена вероятность эффекта Оглушение (Stunned)
    - 60% -> 90%
### Юнит - Золотой дракон Т5 (Gold Dragon)
- Удалена пассивная способность
  - Дорогое обслуживание (High Maintenance)
- Добавлена пассивная способность
  - Невосприимчивость к эффекту: Слепота (Status Effect Immunity: Blinded)
### Юнит - Ледяной дракон Т5 (Frost Dragon)
- Удалена пассивная способность
  - Дорогое обслуживание (High Maintenance)
- Добавлена пассивная способность
  - Невосприимчивость к эффектам: озноб (Status Effect Immunity: Chilled)
  - Невосприимчивость: Заморозка (Status Effect Immunity: Frozen)
- Активная способность - Ледяное дыхание (Frost Breath)
  - Уменьшена вероятность эффекта Заморожен (Frozen)
    - 60% -> 30%
### Юнит - Огненный дракон Т5 (Fire Dragon)
- Удалена пассивная способность
  - Дорогое обслуживание (High Maintenance)
- Добавлена пассивная способность
  - Невосприимчивость: Горение (Status Effect Immunity: Burning)
- Активная способность - Огненное дыхание (Fire Breath)
  - Увеличено количество эффектов Горение (Burning)
    - 3 -> 5
