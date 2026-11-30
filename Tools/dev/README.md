# Tools/dev — инструменты для работы со страницей RBBP

Не часть сайта (GitHub Pages отдаёт их как статику, но на них ничего не ссылается). Раньше всё это жило во
временной папке сессии и пропадало после каждого сброса контекста — теперь лежит в репозитории.
Работает на Linux/macOS/Windows (`python` вместо `python3` на Windows).

## Установка (один раз)

```bash
cd Tools/dev
npm install                      # puppeteer (скачивает свой Chrome) + docx
# если Chrome скачать нельзя: PUPPETEER_SKIP_DOWNLOAD=true npm install  и задать CHROME_PATH=путь/к/chrome(.exe)
```
Нужны: Python 3.9+, Node 18+, pandoc (только для `rbbp_clean_docx.py`).
На Windows перед работой: `set PYTHONUTF8=1` (иначе вывод кириллицы в консоль падает).

## Типовой цикл публикации нового черновика (подробности — CLAUDE.md, раздел 8)

```bash
# 1. docx мейнтейнера -> чистый RU markdown (все повторяющиеся правки автоматически)
python Tools/dev/rbbp_clean_docx.py RBBP_doc_DDMMYYYY.docx RBBP_doc_N.md
diff RBBP_doc_N-1.md RBBP_doc_N.md          # посмотреть, что реально нового — перевести это на EN вручную
# 2. после перевода: RBBP_doc_N_EN.md; сверка пары
python Tools/dev/rbbp_verify.py RBBP_doc_N.md RBBP_doc_N_EN.md RBBP_doc_N-1.md
# 3. сборка JSON
python Tools/rbbp_convert_doc.py RBBP_doc_N.md    Data/RU/RBBP.json
python Tools/rbbp_convert_doc.py RBBP_doc_N_EN.md Data/EN/RBBP.json
# 4. тест в браузере + скриншоты для владельца
python Tools/dev/serve.py 8811 &                  # http://localhost:8811/rbbp/HTML/RBBP.html
node Tools/dev/rbbp_check.js                      # 0 = чисто на RU и EN
node Tools/dev/rbbp_shot.js RU "Книга некромантии" shot.png
# 5. превью иконок: если в документе появились новые иконки (новые книги/способности/...)
node Tools/dev/rbbp_make_thumbs.js                # дописывает Icons/RbbpThumbs/** + manifest.json (коммитить вместе)
# 6. исправленный docx обратно мейнтейнеру (чтобы он влил правки в мастер-файл)
node Tools/dev/build_docx.js RBBP_doc_N.md RBBP_doc_N_fixed.docx
```

## Файлы

| Файл | Назначение |
|---|---|
| `serve.py` | статический сервер с префиксом `/rbbp/` без симлинков (порт 8811) |
| `rbbp_clean_docx.py` | docx -> markdown + ВСЕ повторяющиеся правки экспорта (коды иконок, опечатки имён, артефакты pandoc) |
| `rbbp_verify.py` | паритет RU/EN: уровни заголовков, последовательность `[код]`, резолв `{{}}`, нерезолвящиеся `(Name)` |
| `rbbp_check.js` | Puppeteer-регрессия страницы на RU и EN (код возврата 1 при проблемах) |
| `rbbp_shot.js` | скриншот места на странице по тексту заголовка |
| `rbbp_make_thumbs.js` | превью иконок 128px (`Icons/RbbpThumbs/**.webp` + `manifest.json`) для RBBP-страниц; без него иконки грузятся оригиналами |
| `build_docx.js` | markdown -> docx для мейнтейнера |
| `launch.js` | общий запуск браузера (`CHROME_PATH`, `RBBP_BASE`) |
| `fixtures/RBBP_doc_29092026.docx` | эталонный черновик: `rbbp_clean_docx.py` на нём должен воспроизвести `RBBP_doc_7.md` (проверяется `Tools/agent-bootstrap/install.py --smoke`) |

## Что нужно обновлять вручную

- `rbbp_verify.py` держит Python-реплику индекса сущностей из `HTML/RBBP.html` (`BuildRbbpEntityIndexByEnglishName`).
  Если в JS добавляется категория / меняется `RBBP_EXCLUDED_EN_NAMES` / `RBBP_ITEM_NAMES` /
  `RBBP_UNIT_TYPE_ICONS` / `RBBP_CITY_TIER_STRUCTURES` — обновить константы и `build_index()` здесь.
- `rbbp_clean_docx.py`: новые повторяющиеся ошибки мейнтейнера дописывать в `NAME_FIXES` / `HEADING_CODES`.


### Проверка игровых ссылок и вложенных подсказок

`node Tools/dev/wiki_tooltips.test.js` проверяет обработчик ссылок.
Для браузерной проверки запустите `python Tools/dev/serve.py 8817`, затем
`node Tools/dev/wiki_tooltips_browser.cjs`. Переменная `RBBP_CHROME`
позволяет указать установленный Chrome.

Для прогона только по игровым данным используйте команду

```powershell
python Tools/dev/restore_wiki_references.py GAME_LANGUAGE_DIR --game-dumps GAME_DOCUMENTS_DIR --live BRIDGE_JSON --output CHECK_DIR
```

- `GAME_LANGUAGE_DIR` содержит `EN/EN.MO` и `RU/RU.MO`.
- В `GAME_DOCUMENTS_DIR` лежат игровые `JSONDumpEN`, `JSONDumpRU` и `HyperlinkDump.txt`.
- Необязательный `--live BRIDGE_JSON` подставляет значения, разрешённые
  запущенной игрой. Например, диапазоны стабильности города и бонусы
  «Охотника за головами».
- `CHECK_DIR` содержит `EN/reference_*.json`, `RU/reference_*.json` и отчёты
  `wiki-unresolved-*.json` с ключами, частотой и примерами. Сравните их с
  текущими данными Wiki перед заменой.

Старый позиционный аргумент с экспортом Evolved доступен для сравнения
с ранее сгенерированными данными. Игровому режиму он не нужен.

Для добавления подтверждённых целей к текущим данным передайте
`--merge-existing` вместо `--output`. Генератор сохраняет прежние записи
и добавляет новые варианты описаний, если каждая их ссылка разрешается
в справочнике с учётом пополнения.

Если в папке игровых документов есть `TextDumps`, генератор читает
`DataStoreTagsDump.txt` и `TextVariableResults.txt`. Первый связывает
тег с внутренним именем ресурса из выгрузки моста, второй даёт русское
имя по ключу локализации, если его нет в выгрузке моста. При нескольких
ресурсах на один тег автоматическое сопоставление пропускается.

После обновления RU-дампа проверьте подписи концептов. Скрипт ниже
использует русскую локализацию игры и дополняет её ручными переводами
фрагментов, для которых в дампе остался английский текст. Без `--apply`
он выводит число исправлений без записи файлов.

```powershell
python Tools/dev/localize_ru_tooltips.py GAME_LANGUAGE_DIR HYPERLINK_DUMP --live BRIDGE_JSON --apply
```
### Описания из активного RbBP

`python Tools/dev/import_mod_descriptions.py <bridge-export.json>` показывает
расхождения и строки с неразрешёнными параметрами. Запуск с `--write` обновляет
справочники EN и RU по ID ресурсов. Если параметр отсутствует в экспорте или
ссылка не разрешается, скрипт оставляет исходную запись и выводит её ID.
Передайте `--dump-root` с каталогом игры, содержащим `JSONDumpEN` и
`JSONDumpRU`, чтобы сверить сохранённые описания с готовым игровым экспортом.

Статья мода и новые страницы патчей читают те же справочники, что и карточки
вики. Для подтипов великанов вложенные подсказки указывают на запись
`all.json` через `descriptionId`. При обновлении справочников описания
подхватываются при следующей загрузке страницы.
