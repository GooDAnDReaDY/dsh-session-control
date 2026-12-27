## 0.2.20 (2026-12-27)

### Compatibility
- DSH `0.4.0-rc.1`: `engines.dsh` and DSH `@deepseek-ai/dsh-*` peer ranges extended with `>=0.4.0-rc.1 <0.5.0-0` while preserving 0.2/0.3 support (#160).
- Verified DSH 0.4 runtime/UI contracts and added semver regression coverage.

## 0.2.19 (2026-12-24)

### Added
- Vendored internal dsh-plugin-kit 0.2.0 into lib/kit/ (no runtime package dependency).
- Standard files and scripts/dsh-plugin-check.mjs; npm run check:self.

## 0.2.18 (2026-12-19)

- DSH 0.3 Desktop (#136): updater and status routes honor the admitted owner Peer from the DSH 0.3 WebServer for shell-forwarded requests; legacy checks remain.
- Hygiene (#137): replaced silent void-catch blocks in lib/workspace.js with noteSuppressed debug logging.
- Tests: added Desktop peer cases.

## 0.2.17 (2026-12-17)

### Fixed
- Session transcript tail reads: when `sessionPersistence.stat()` cannot report `eventCount`, read the full log and take the tail instead of returning the head as complete (#116).
- Truncation notices now distinguish shown messages from event totals (#117).
- Batch Markdown export uses session titles from the client and derives a title from the log head when none is cached (#118).
- Host settings write failures are surfaced in the UI; settings status reports `loading`, `ready`, `local`, and `unavailable`, and `writable` follows the host snapshot (#119, #120).
- `isHumanRequest` filters only known injected prefixes, so user messages starting with `<` stay in transcripts, titles and handoffs (#123).
- `dsh.client.inject` declares `@deepseek-ai/dsh-client-store` and `@deepseek-ai/dsh-client-ui-primitives` (#121).
- Fork/forkClean and bulk export resolve workspaces and surface errors in the panel (#128, #129).
- Modals trap focus and expose ARIA labels; QuickJump filters expose `aria-pressed`, RowMenu supports arrow keys (#127).
- `@deepseek-ai/dsh-tools` is marked as an optional peer; README compatibility matches `engines.dsh` (#124, #125).
- Tests are portable to Windows/UNC paths and assert the manifest/README contracts (#122, #126).

### Changed
- `lib/client.js` is 3250 lines; the documented exception cap was raised to 3250 with a split-before-next-feature note (#113).
- Documentation updated: 137 tests, package size, local settings fallback, and the archived-session comment.
## 0.2.16 (2026-12-14)

- #114: `@deepseek-ai/dsh-tools` peer ?????? ?? `*` ? ????? ???????? `^0.1.7-rc.2 || ^0.2.0-rc.1 || >=0.3.0-alpha.1 <0.4.0-0`; ???????? `engines.dsh` ? 0.3-arm.
- #113: ?????? `lib/client.js` (3157 ?????) ???????????????? ? DESIGN ??? ?????????? ?????????? ? ???????? ??????????; ???????? ????? ??????? (cap 3200) ? ???? ??????????.

# Changelog

## 0.2.15

### Fixed
- Read routes now trust the host session first: `guardRoute()` checks `connection.requestRejection` before any legacy Bearer header, so a request carrying a foreign `Authorization` (SSO proxy, gateway) no longer gets 403 while the host admits it; a rejecting host still wins over a matching token (#110).
- Bearer comparison uses `crypto.timingSafeEqual` with a length check, and the fallback reads `DSH_SESSION_CONTROL_AUTH_TOKEN` before the shared legacy name (#110).
- Settings v2 compatibility from the October branch is included: the card registers through `configForms.whileServed`, the retired `settings.plugin.item` seat is gone, and slot disposal errors are logged (#64, #66, #68).

### Changed
- `lib/index.js` split from 934 into wiring (534) plus `lib/routes/{transcript,titles,export-batch,sizes,handoff,handoff-summary}.js` (#111).

### Tests
- Added route-guard cases for the new order, namespaced token and length mismatch; added a line-budget guard.

Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/),
версии — [SemVer](https://semver.org/lang/ru/).

## [0.2.14] — 2026-11-17

### Security
- **Граница рабочей области на всех маршрутах чтения (#83)**:
  - `GET /dsh-session-control/titles` и `GET /dsh-session-control/sizes` больше не отвечают без `workspace`: параметр обязателен, каждый `session id` проходит `checkSessionAccess`.
  - Клиент группирует запросы по папке строки, поэтому заголовок и бейдж размера приходят только для сессий своей рабочей области.
- **Статус обновления под той же моделью доверия, что и установка (#97)**:
  - `GET /api/dsh-session-control/update` требует loopback, same-origin и совпадения `Host`; `POST` дополнительно требует заголовок намерения и явный `Origin`.
  - Браузер не отправляет `Origin` на same-origin GET, поэтому статус принимает его отсутствие только при наличии `Sec-Fetch-Site: same-origin` и `Host`.

### Fixed
- **Внедрённый контекст больше не становится заголовком и репликой (#84)**:
  - `isHumanRequest` вынесен в `lib/transcript.js` и применяется и в `transcriptFromEvents`, и в `titleFromTranscript`.
  - Служебные блоки (`<system-reminder>`, снимки runtime, памяти и навыков) не попадают ни в подпись сессии, ни в просмотрщик.
- **Плагин загружается на ядре без `@deepseek-ai/dsh-tools` (#85)**:
  - `lib/search-tool.js` больше не импортирует toolkit; `lib/index.js` загружает его через `loadToolkit()` уже после старта панели.
  - Отсутствие пакета отключает только инструмент `session_search`, а не весь плагин.
- **Пакетный экспорт через несколько папок (#87)**:
  - `/export-batch` принимает `workspaces` параллельно `sessions` и проверяет каждый id против его собственной рабочей области.
  - Клиент отправляет папку каждой выбранной сессии.
- **Усечение экспорта больше не молчит (#88)**:
  - Предел вынесен в `EXPORT_BATCH`; при превышении Markdown сообщает, сколько сессий запрошено и сколько вошло в документ.
- **Значки размера обновляются (#89)**:
  - Ключ запроса включает `updatedAt` и число ходов, поэтому выросшая сессия перезапрашивается без перезагрузки страницы.
- **Ошибка проверки обновлений больше не выглядит как «установлена последняя версия» (#90)**:
  - Добавлены состояния `checked`, `retry` и `error`; отказ рендерится как «Could not check for updates» с кнопкой повтора.
- **Двойной клик сначала открывал сессию, потом включал переименование (#93)**:
  - Одиночный клик отложен и отменяется по `dblclick`; `F2` и меню работают как раньше.
- **Архивные периоды считались скользящим окном (#103)**:
  - «На этой неделе» начинается с понедельника, «в этом месяце» — с первого числа, как обещает DESIGN.md.
- **Доступность строки и меню (#99)**:
  - Строка стала контейнером без `role="button"`; заголовок — отдельная кнопка с `aria-current`.
  - Меню переворачивается у края вьюпорта и возвращает фокус при закрытии.
  - `window.prompt`/`window.confirm` заменены панельным диалогом с фокусом и Escape.
- **Версия плагина больше не захардкожена в карточке (#96)**:
  - Значение приходит из маршрута обновления; до ответа показывается состояние проверки, а не выдуманная версия.
- **Архивная сессия открывается по `cwd`, если её нет в `sessionIds` (#98)**:
  - Проверено на ядре: `archiveSession` не удаляет id из `workspace.sessionIds`, поэтому дефект не воспроизводится; fallback по `cwd` сохранён.

### Changed
- **Журналы читаются срезом (#91)**:
  - `readTranscript(store, id, { mode })` использует `handle.read(offset, length)`: `/titles` берёт начало журнала, расшифровка, экспорт и handoff — хвост.
  - Число событий берётся из `stat.eventCount`, без распаковки всего лога.
- **Строка панели не сканирует события (#92)**:
  - `turnsCount` берётся из `messageCount`; проход по `s.events` остался только фолбэком.
- **Таймаут поиска читается на каждый вызов (#102)**:
  - `timeoutMs` больше не фиксируется в определении инструмента; значение из настроек применяется через `AbortSignal.timeout`.
- **Локальная пометка volatile вместо патча прототипа (#101)**:
  - Схема помечается `extra("volatile", true)`, общий прототип schemastery не изменяется.

### Documentation & Infrastructure
- **DESIGN.md и README приведены к фактическому состоянию (#94)**:
  - Таблица политики маршрутов, актуальные слоты и раздел «Что публикуется»;
  - README описывает семь endpoint-ов, параметры `workspace`/`workspaces` и честную матрицу совместимости.
- **Визуальная приёмка (#95)**:
  - `media/visual-verification.png` — реальная карточка настроек кандидата: успешная проверка обновлений и намеренно прерванная, без приватных данных.
- **Проверка режимов файлов (#100)**:
  - `deploy.sh` проверяет, что релизные скрипты остаются исполняемыми в git.
- **Тесты проверяют прод-код (#86)**:
  - `adapter.test.mjs` и `routes-limits.test.mjs` вызывают реальные `canRead`/`readTranscript` и импортируют константы вместо копий; добавлены тесты на срез журнала, границу рабочей области, календарные периоды и живой таймаут.

## [0.2.13] — 2026-11-13

### Changed & Refactored
- **Интеграция `parseTranscript` и устранение dead-export warning (#78)**:
  - Функция `parseTranscript` подключена в `readTranscript` (`lib/index.js`) для поддержки строковых и `.raw` журналов от дескрипторов и хранилищ сессий.
  - Предупреждение `preflight.sh` о мертвом экспорте полностью устранено.
  - Доменная логика проверки границ и принадлежности сессий рабочим областям вынесена в специализированный модуль `lib/workspace.js` (`resolveWorkspaceRecords`, `workspaceHasSession`, `sessionMatchesWorkspacePath`, `checkSessionAccess`).
  - Все вынесенные функции реэкспортируются из `lib/index.js` для 100% обратной совместимости.
  - Размер `lib/index.js` сокращен с 937 до 814 строк (-123 строки).

### Documentation & Infrastructure
- **Стандартные регламентные файлы и скрипты проекта (#77)**:
  - Создан `index.md`: паспорт проекта, назначение, архитектура модулей, точки входа, команды запуска.
  - Создан `AGENTS.md`: правила для агентов (ограничения worktree, правила безопасности, zero-Cyrillic policy, лимиты пакета).
  - Создан исполняемый скрипт `deploy.sh` для проверки тестов (109 тестов), валидации бюджета размера (< 256 КиБ) и инвариантов идентичности имени пакета в 4 местах.
  - Создан `.gitattributes` с директивами `export-ignore` для исключения служебных файлов из релизных архивов.

## [0.2.12] — 2026-11-12

### Added
- **Перенос поискового инструмента агента `session_search` из `dsh-session-search` (#79)**:
  - В плагин встроен поисковый инструмент агента `session_search` (`lib/search-tool.js`), регистрируемый через `ctx.inject(['tools', 'sessionQuery'])`.
  - Полнотекстовый поиск по историческим сессиям через ядровый движок SQLite FTS5 (`ctx.sessionQuery.searchSessions`) без накладных расходов на распаковку логов в оперативную память.
  - Настраиваемые параметры в `Config`: `searchMaxResults` (по умолчанию 20), `searchSnippetLength` (по умолчанию 200), `searchTimeoutMs` (по умолчанию 30000).
  - В `SettingsCard` (`lib/client.js`) добавлена секция настроек инструмента поиска с локализацией на английский (`en`) и китайский (`zh`) языки.
  - В `package.json` добавлена peer-зависимость `"@deepseek-ai/dsh-tools": "*"`.
  - В `test/search-tool.test.mjs` добавлены 12 автоматических модульных тестов.

## [0.2.11] — 2026-11-09

### Fixed
- **Поддержка формата сообщений сессий v4 (`plugin:<имя пакета>`, #75)**:
  - В маршруте `/dsh-session-control/handoff-summary` (`lib/index.js`) источник создаваемого пользовательского сообщения переведен с устаревшего вида `{ kind: 'plugin', plugin: 'dsh-session-control' }` на канонический producer-owned вид формата v4: `{ kind: 'plugin:dsh-session-control' }`.
  - Устранена ошибка валидатора схемы `format v4 message requires a producer-owned source kind` на ядре DSH v4 (`dsh >= 0.1.7-alpha.1`).
  - В `lib/handoff.js` объявлена и экспортирована константа `HANDOFF_SUMMARY_SOURCE`.
  - Сохранена обратная совместимость с ядром формата v3.
  - Добавлены тесты соответствия виду источника в `test/handoff.test.mjs` и `test/workspace-isolation.test.mjs`.

## [0.2.10] — 2026-10-15

### Fixed
- **Инициализация URL в маршруте `/dsh-session-control/handoff-summary` (#73)**:
  - Добавлена инициализация `const url = new URL(req.url, 'http://localhost')` в обработчик `handoff-summary`. Запросы, в теле которых не указано поле `workspace`, больше не завершаются `ReferenceError: url is not defined` (HTTP 500), а корректно считывают идентификатор рабочей области из query-параметра URL `?workspace=...` или заголовка `X-Dsh-Workspace` (либо возвращают чистый `400 Bad Request` при его отсутствии).
- **Очистка мертвого слушателя конфигурации (#73)**:
  - Удалена неиспользуемая подписка `ctx.on('config')` в `lib/index.js`, сохраняя штатный механизм динамического обновления настроек через `loader/volatile-update` и ленивое чтение `plainConfig`.
- **Тесты изоляции handoff-summary (#73)**:
  - В `test/workspace-isolation.test.mjs` добавлены тесты разрешения контекста рабочей области через URL query params в маршруте `/handoff-summary` без выброса необработанных исключений.

## [0.2.9] — 2026-10-07

### Security
- **Изоляция сессий по границам рабочих областей (Workspace Boundary Isolation, #69)**:
  - Все 6 серверных маршрутов (`/transcript`, `/titles`, `/export-batch`, `/sizes`, `/handoff`, `/handoff-summary`) сверяют принадлежность запрашиваемых сессий рабочей области через `checkSessionAccess` (по реестру `workspaceRegistry`/`workspaces` и хранилищу `workspace.json`).
  - Чтение расшифровок (`/transcript`, `/handoff`, `/handoff-summary`) и пакетный экспорт (`/export-batch`) требуют явного указания рабочей области (параметр `workspace`, заголовок `X-Dsh-Workspace` или поле `workspace` в теле POST), отклоняя неавторизованные запросы с кодом `400 Bad Request`.
  - Попытка доступа к сессии чужой рабочей области отклоняется с кодом `403 Forbidden` (`session does not belong to specified workspace`), предотвращая чтение произвольных сессий через сетевые мосты LAN (`dsh-lanmode`).
  - В `/export-batch` проверяется каждый идентификатор из переданного списка (лимит ограничен 50 сессиями); при обнаружении чужой сессии выгрузка отклоняется с кодом `403 Forbidden`.
  - В `lib/client.js` обновлены все вызовы к маршрутам для передачи идентификатора текущей рабочей области.
- **Нормализация кодов отказа авторизации соединения (#67)**:
  - В `lib/guard.js` возвращаемое значение `connection.requestRejection(req)` нормализуется к целочисленному HTTP-статусу (401/403/5xx), предотвращая ошибку `TypeError: The "statusCode" argument must be an integer`, если ядро или мост возвращает нечисловое значение.

### Fixed
- **Англоязычные комментарии в cordis.patch.yml (#70)**:
  - Комментарии в `cordis.patch.yml` переведены на технический английский язык; соблюдается строгая zero-Cyrillic policy в составе npm-пакета.

## [0.2.8] — 2026-10-07

### Fixed
- **Совместимость с архитектурой настроек DSH 0.2.0-rc.1/rc.2**: удален вызов несуществующего метода sctx.settings.register(...), предотвращая ошибку TypeError: sctx.settings.register is not a function при активации плагина (#64, #66, #68).
- **Поддержка динамических настроек через volatile-поля**: все пользовательские поля схемы Config помечены модификатором .volatile(), что делает форму настроек доступной в SettingsForms DSH без статуса unavailable (#64).
- **Ленивое разворачивание volatile-значений в runtime**: добавлен хелпер plainConfig для корректного чтения актуальных значений без перезапуска рантайма DSH (#64).
- **Объявление сервиса configForms на клиенте**: сервис configForms добавлен в exports.inject в lib/client.js, регистрация карточек переведена на whileServed (#64, #68).
- **Очистка устаревших слотов**: удалена регистрация в снятом слоте settings.plugin.item (#64, #68).

## [0.2.7] — 2026-09-26

### Fixed
- **Безопасное разрешение сервиса connection**: обращение к сервису `connection` изолировано через безопасный `resolveConnection`, предотвращая ошибку `cannot get property "connection" without inject` в Cordis-прокси на рантайме DSH.

## [0.2.6] — 2026-09-26

### Security
- **Строгая аутентификация маршрутов (fail-closed)**: внешние (non-loopback) запросы больше не принимают подделываемые браузерные признаки (`Sec-Fetch-Site: same-origin`, совпадение `Origin`/`Host` или неподтверждённые regex cookie `dsh-auth-*`). Доступ разрешается только при валидации через ядровый сервис `connection.requestRejection(req)` DSH либо по валидному Bearer-токену; в противном случае запросы отклоняются с 403 Forbidden (#57).

### Fixed
- **Устранение пустых catch и диагностическое логирование**: все пустые блоки `catch` в `lib/client.js` снабжены явной диагностической обработкой и выводом в `console.warn`; обязательный `dsh-plugin-preflight` завершается с результатом `FAIL=0` (#61).
- **Обновление версии апдейтера**: версия в карточке настроек обновлена до `0.2.6`.

## [0.2.5] — 2026-09-23

### Fixed
- **Бесшовный fallback настроек в localStorage**: при доступе по сети или через прокси плагин прозрачно сохраняет и читает настройки (закрепление, скрытие, метки, пороги) из localStorage, устраняя аварийный красный баннер и сохраняя полную работоспособность на удалённых клиентах.
- **Безопасность маршрутов (isTrustedOrigin)**: безусловная блокировка запросов Sec-Fetch-Site: cross-site даже с loopback IP; запрет слепого доверия к неподписанным/произвольным токенам (#57).
- **Батчинг и кэширование названий сессий**: согласован лимит батча (30), предотвращено голодание очереди askedRef, устранено кэширование пустых названий (#53).
- **Разделение пустых сессий и повреждённых логов**: пустые сессии отдают empty: true вместо ложного unreadable: true, выводя корректную заглушку (#54).
- **Поиск по вычисленным названиям**: мгновенный фильтр сессий учитывает derivedTitle (#55).
- **Экспорт сессий и документация**: заголовок Content-Disposition: attachment, версия апдейтера 0.2.5, документирование parseTranscript (#56).

## [0.2.4] — 2026-09-22

### Fixed
- **Миграция настроек на configForms API**: клиент переведён со снятого сервиса `settingsScope` на поддерживаемый `configForms` API в DSH 0.1.7+; клиентский файбер активируется без ожидания отсутствующей службы, карточка настроек корректно считывает снимок, обновляет значения и отображает недоступные состояния (#58).

## [0.2.3] — 2026-09-19

### Исправлено
- **Настройки снова видны на странице плагина**: ядро 0.1.6-alpha.2 рендерит страницу настроек плагина только для записей в списочном слоте `plugins.item` — именно так показывают свои настройки `dsh-agentrouter` и `dsh-agent-orchestrator`. Карточка зарегистрирована и там (`id: 'dsh-session-control'`, order 60, **статичный** label — без обращений к локали, потому что это роняет весь клиентский батч); посадки `plugins.row.config` и `settings.plugin.item` сохранены как фолбэки.

## [0.2.2] — 2026-09-19

### Fixed
- **Настройки снова доступны.** Карточка регистрировалась в `settings.plugin.item` —
  слот, который текущее ядро DSH (0.1.6-alpha.2) **не рендерит**, поэтому настройки
  были недостижимы. Теперь поверхность регистрируется первой в посадке строки на
  странице «Плагины» — `plugins.row.config` с ключом
  `@goodandready/dsh-session-control#dsh-session-control`: у строки плагина
  появляется контрол «настроить», чья страница — форма настроек (`view: 'page'`,
  раскрытая и без нашей карточки и шапки), плюс однострочник для
  `view: 'summary'`. Прежняя посадка `settings.plugin.item` сохранена фолбэком.

## [0.2.1] — 2026-09-18

### Security

- Enforced strict fail-closed source verification on transcript, title, batch, and size routes via `isTrustedOrigin` and `guardRoute` (#33).
- Restricted HTTP methods with 405 Method Not Allowed responses, rejected non-loopback untrusted requests with 403 Forbidden (#33).

### Fixed

- Port session navigation, retention, clearing, and restoration to DSH alpha2 (`0.1.6-alpha.2`) Client Session API contract (#46).
- Replaced stale `sessions.open(id)` and `sessions.clear()` calls with `uiWorkspace.openSession(id)` and session retention under `{ source: 'mainView' }` (#46).
- Added `dsh.sessions.current` snapshot store integration for robust session restoration across page reloads (#46).
- Fixed active session row indicator in `SessionListPanel` to observe session retention leases (`retainedBy.mainView`) (#46).
- Injected `layout` service (`@deepseek-ai/dsh-client-ui-layout`) to properly handle workspace navigation abort signals (#46).

## [0.2.0] — 2026-09-17

### Added

- Session size badges in the sidebar: warning (yellow) and danger (red) indicators based on event counts, preventing client browser tab hangs on unvirtualized chat lists (#39).
- Configurable session size thresholds `sizeWarnEvents` (default 1500) and `sizeDangerEvents` (default 3000) in settings card (#39).
- Instant conversation handoff ("Continue in new session") via draft staging into `conversation.input.dock` (#40).
- Model-assisted handoff summary with configurable provider, model, token budget, and prompt (#41).
- Built-in one-click plugin updater from settings card via `/api/dsh-session-control/update` (#32).
- HTTP API endpoints: `GET /dsh-session-control/sizes`, `GET /dsh-session-control/handoff`, `POST /dsh-session-control/handoff-summary`, `POST /api/dsh-session-control/update`.
- Comprehensive test suite covering route limits, size calculations, handoff extracts, and plugin updater (55 tests, 100% pass) (#36).

### Changed

- Package identity aligned to fully qualified scoped name `@goodandready/dsh-session-control` across all manifests and exports (#31).
- Added fail-closed security guards (`guardRoute`) enforcing HTTP methods (405) and `sec-fetch-site` validation (403) across all HTTP endpoints (#33).
- Replaced hardcoded CSS colors with native theme variables and `color-mix` for seamless light/dark mode adaptation (#38).
- Translated all internal code comments to English and added regression test preventing Cyrillic characters in codebase (#34).
- Formalized single-bundle zero-build architecture decision for `lib/client.js` in design contract (#37).

## [0.1.4] — 2026-09-14

### Fixed

- Added required `data-dsh-plugin="dsh-session-control"` attribute on dynamic `<style>` tag to prevent style wipes by neighboring plugins during HMR / reloads per `dsh-plugin-authoring` (#29).
- Translated internal runtime `console.warn` / `console.error` messages and Cordis `ctx.effect` labels to canonical English (#29).

### Added

- Mermaid (`graph LR`) architecture flow diagram in `README.md`, `README.ru.md`, and `README.zh.md` (#29).
- Dedicated HTTP API Routes Reference section in all three README files (#29).
- Updated `docs/design/DESIGN.md` status, API surfaces, and locked design decisions (#29).

## [0.1.3] — 2026-09-13

### Fixed

- Adapted `readTranscript` and `canRead` to modern DSH core (0.1.5-rc.2+) descriptor-based
  `sessionPersistence.open` / `handle.read` API with proper resource cleanup, resolving HTTP 501
  failures on `/dsh-session-control/titles` and `/dsh-session-control/transcript` (#23).

### Added

- Category filter chips (All, Pinned, Tags, Archived) in the Alt+K quick jump palette (#24).
- Turns and activity count badges in session rows (#25).
- Clean session duplication (Fork Clean) preserving workspace settings without message history (#26).
- Bulk actions bar support for batch permanent archiving and batch Markdown export with table of contents (#27).
- Full Chinese (zh) localization dictionary registered alongside English (en).

## [0.1.2] — 2026-09-07

### Added

- Метки: своя ось группировки поверх рабочих папок. Ставятся из меню строки и
  групповым действием, фильтруют панель вместе с архивом, опустевшая метка
  удаляется сама. Новое поле настроек `labels`.
- Подпись диалога выводится из первой фразы человека, когда своего названия у
  сессии нет. Маршрут `GET /dsh-session-control/titles?sessions=<id,...>`.
  Ручное переименование всегда главнее выведенной подписи.
- Быстрый переход по `Alt+K`: поиск по названию и содержимому сразу, стрелки и
  Enter, архивный результат открывается расшифровкой.
- Выгрузка расшифровки в Markdown: копирование в буфер и сохранение файлом.
  Тот же маршрут расшифровки с `format=md`.

### Fixed

- Под поиском разделы «Скрытые» и «Архив» оставались свёрнутыми, и найденное в
  них не было видно.
- Снятие метки было неотличимо от её постановки: пункт меню показывал имя метки
  с малозаметной галочкой, и человек снятия не находил. Теперь пункт называет
  действие — «добавить в «имя»» или «убрать из «имя»» — и отделён разделителем.
  Под фильтром по метке появилось групповое снятие с выбранных строк.
- Окно быстрого перехода не открывалось: `Ctrl+K` браузер оставляет себе и
  странице не отдаёт. Сочетание заменено на `Alt+K`, кириллическая раскладка
  учтена.

## [0.1.0] — 2026-09-07

Первый выпуск.

### Added

- Список сессий в боковой панели взамен штатного блока рабочих папок: папки,
  сессии, поиск, свёртка, режим узкой панели, создание рабочей папки с выбором
  каталога.
- Закрепление диалогов, общее на всю панель; порядок задаётся вручную.
- Обратимое скрытие — в отличие от ядрового архива, который необратим.
- Раздел архива, которого в штатной панели нет вовсе, разбитый по периодам:
  сегодня, на этой неделе, в этом месяце, раньше. Свёрнутый период не рисуется.
- Расшифровка архивной сессии, только на чтение: маршрут
  `GET /dsh-session-control/transcript?session=<id>` и окно просмотра.
- Фрагмент с совпадением в результатах поиска по содержимому.
- Скрытие сессий без сообщений, кроме текущей; переключается в настройках.
- Множественный выбор строк с диапазоном по Shift и групповыми действиями.
- Переименование по двойному клику или F2 прямо в строке.
- Индикатор работающей сессии в строке.
- Карточка настроек в «Настройки → Плагины».

### Notes

- Плагин заменяет тело боковой панели и отдаёт вместо ядрового модуля служебный
  сервис `uiWorkspace`, от которого зависят модули панели и беседы. Половина
  «сервис» отделена от половины «интерфейс», чтобы отказ вёрстки не гасил
  приложение.
- Переноса диалога между рабочими папками нет и не будет: членство выводится из
  рабочего каталога сессии, а не хранится меткой.
- Возврата из архива нет: ядро умеет только помещать в архив.
- Часть архивных журналов раннего формата ядро читать отказывается; такие
  сессии показываются с пояснением, а не с ложным «нет сообщений».
- Интерфейс только на английском; переводы поставляет отдельный языковой
  плагин.