# PROJECT_STATUS.md
## 124. Корректное закрепление более тяжёлого профиля в силовом прогрессе

Что изменено:
* в `reference-analytics.js` резкий перепад повторов между соседними подходами больше не является самостоятельной причиной категории `Попытка веса не закрепилась`;
* если в более тяжёлом профиле все первые `plannedSets` подходов остались не ниже нижней границы диапазона, профиль закрепляется независимо от повторов выше верхней границы и формы распределения повторов по подходам;
* один подход ровно на один повтор ниже нижней границы также не считается провалом;
* не закрепившейся остаётся только явно тяжёлая попытка: есть подход ниже мягко допустимого порога, стало больше повторяющихся подходов ниже диапазона по сравнению с лучшим закреплённым профилем либо при уходе вниз сумма повторов стала меньше `60%` от лучшего профиля;
* сохранён существующий фактический сценарий диапазона `6-10`: одинаковые профили `6/5/5 → 6/5/5` при повышении веса продолжают считаться ростом веса;
* оба профиля из пользовательского AI-export теперь классифицируются как `Вес вырос`: тяга верхнего блока `80/85 кг → 90/95 кг` и рычажный жим `40 кг → 45 кг`; дополнительный четвёртый подход жима по-прежнему не участвует в сравнении при `plannedSets: 3`;
* AI-export получает ту же исправленную категорию через общий analytics path без изменения формата данных.

Что специально не менялось:
* `app.js`, HTML, CSS, DOM-структура, подписи и порядок блоков не менялись;
* `completedWorkouts`, localStorage keys, export/import schema, `activeCycle`, история, workout templates, `exerciseLibrary`, `plannedSets`, replacement logic и форма подхода не менялись;
* сохранённые тренировки не мигрируют и не переписываются: силовой прогресс пересчитывается из существующей истории;
* логика блока `Ориентир` и его `Текущей задачи` не менялась;
* визуальные и браузерные проверки по прямому указанию пользователя не запускались.

Тесты и документация:
* smoke-тест воспроизводит точные профили двух упражнений из пользовательского экспорта и проверяет для обоих `weight_up`, новую цепочку веса и отсутствие failed-маркера;
* boundary-матрица проверяет диапазоны `8-12`, `10-15` и `15-20`: профиль внутри/выше диапазона, один допустимый недобор, повторяющийся недобор, одиночный глубокий провал и резкое падение суммы повторов;
* существующие сценарии настоящей неудачной тяжёлой попытки, поздней неудачной попытки после прогресса и фактического профиля `6/5/5` сохранены;
* `README.md`, `docs/HYPERTROPHY_RULES.md` и `docs/MASTER_ARCHITECTURE.md` точечно синхронизированы с фактическим правилом;
* `service-worker.js` поднят до `hypertrophy-pwa-v40`, список assets не менялся.

Проверки:
* `node --check app.js` — пройдено;
* `node --check reference-analytics.js` — пройдено;
* `node --check ai-export.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node scripts/lint.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` — пройдено, source и `dist/` синхронизированы;
* `node --test` — пройдено, 269/269 тестов.

## 123. Фактические профили в Strength Progress без жёсткого фильтра repRange

Что изменено:
* `reference-analytics.js` разделяет фактическую валидность выполнения, статус относительно диапазона повторений и закреплённые профили для сравнения прогресса;
* профили выше диапазона и умеренно ниже диапазона теперь участвуют в `Силовом прогрессе`, если совпадает ключ `cycleId + templateId + slotId + selectedExerciseId` и есть валидные вес + повторы;
* явно проваленная тяжёлая попытка определяется отдельно и не заменяет `Лучший рабочий профиль`, но остаётся видна как `Предыдущий раз`;
* `app.js` использует закреплённые профили для `weight_up`, `reps_up`, цепочки повышения веса и `no_new_progress`;
* AI-export автоматически получает исправленные `category`, `weightProgressText`, `repsProgressText`, `bestProfile` и задачу через общий analytics path без новых полей экспорта.

Что специально не менялось:
* HTML, CSS, responsive design, DOM-структура, пользовательские подписи и порядок блоков не менялись;
* `completedWorkouts` schema, localStorage keys, export/import schema, `activeCycle`, `exerciseLibrary`, workout templates, `plannedSets` и replacement logic не менялись;
* внешний JSON из телефона использовался только как read-only пример и не добавлялся в проект.

Документация:
* `README.md` и `docs/MASTER_ARCHITECTURE.md` точечно уточняют, что repRange больше не является жёстким фильтром фактического прогресса;
* `service-worker.js` поднят до `hypertrophy-pwa-v39`, список assets не менялся.

Проверки:
* `node --check reference-analytics.js` — пройдено;
* `node --check app.js` — пройдено;
* `node --check ai-export.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `npm.cmd run lint` — пройдено;
* `npm.cmd test` — пройдено, 268 тестов;
* `npm.cmd run build` — пройдено;
* `npm.cmd run check:dist` — пройдено.

## 122. Display/comparable-профили в силовом прогрессе

Что изменено:
* общий источник `reference-analytics.js` теперь явно отдаёт display-профили (`displayEntries`, `firstDisplayEntry`, `previousDisplayEntry`, `bestDisplayEntry`) отдельно от strict comparable-профилей (`comparableEntries`, `startComparableEntry`, `bestComparableEntry`);
* строки `Старт цикла`, `Предыдущий раз` и `Лучший рабочий профиль` в `Силовом прогрессе` показывают доступные display-valid профили даже до появления двух comparable-профилей;
* категории `Вес вырос`, `Повторы выросли`, `Попытка веса не закрепилась`, `Без прогресса`, вторичный сигнал `Без нового прогресса`, а также строки `Прогресс веса` и `Прогресс по повторам` остаются strict comparable-аналитикой и требуют минимум два сопоставимых профиля;
* `Предыдущий раз` по-прежнему берётся из последнего display-valid профиля, а после появления comparable-базы `Старт цикла` и `Лучший рабочий профиль` переключаются на strict comparable-логику;
* smoke-тесты закрепляют матрицу: 0 профилей, 1 display-valid профиль, 2 display-valid без comparable-базы, смешанный display/comparable до базы, переключение после двух comparable-профилей и сохранение сценариев `failed_weight_attempt` / `no_new_progress`.

Что специально не менялось:
* `completedWorkouts`, storage keys, export/import, `activeCycle`, `plannedSets`, `exerciseLibrary`, названия упражнений, replacement logic, шаблоны тренировок и список service worker assets не менялись;
* UI-дизайн, CSS, пользовательские тексты и порядок блоков не менялись;
* `Текущая задача` осталась общей с блоком `Ориентир` и по-прежнему строится от последнего display-valid профиля.

Документация:
* `README.md` точечно уточняет, что display-строки могут появляться раньше strict comparable-прогресса;
* `docs/MASTER_ARCHITECTURE.md` точечно уточняет разделение display/comparable для `Ориентира` и `Силового прогресса`;
* `service-worker.js` поднят до `hypertrophy-pwa-v38`, чтобы опубликованная PWA получила обновлённые файлы после сборки.

Проверки:
* `node --check app.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `npm.cmd run lint` - пройдено;
* `npm.cmd test` - пройдено, 260/260 тестов;
* `npm.cmd run build` - пройдено, `dist/` пересобран;
* `npm.cmd run check:dist` - пройдено, source и `dist/` синхронизированы.

## 121. Синхронизация сравнительных строк силового прогресса

Что изменено:
* в `Силовом прогрессе` строки `Прогресс веса` и `Прогресс по повторам` теперь требуют минимум два сопоставимых comparable-профиля;
* при одном рабочем профиле эти строки показывают существующее состояние `недостаточно данных`, а не `без роста веса` / `без роста повторов`;
* `Текущая задача` не менялась: она по-прежнему может считаться от одного последнего профиля;
* сценарии одного working-профиля, одного heavy/non-working-профиля, первого completed workout в цикле и двух comparable-профилей закреплены smoke-тестами;
* `service-worker.js` поднят до `hypertrophy-pwa-v37`, чтобы опубликованная PWA получила обновлённый `app.js` после сборки.

Что специально не менялось:
* `completedWorkouts` schema, storage keys, export/import, `activeCycle`, `plannedSets`, `exerciseLibrary`, названия упражнений, replacement logic, `Ориентир` и current task logic не менялись;
* визуальный дизайн, CSS-классы, порядок блоков и список service worker assets не менялись.

Проверки:
* `node --check app.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check *.js scripts/*.js` в PowerShell не раскрыл wildcard для `node`, поэтому выполнена эквивалентная пофайловая проверка всех корневых `*.js` и `scripts/*.js` - пройдено;
* прямые `npm run lint`, `npm test`, `npm run build` и `npm run check:dist` через `npm.ps1` заблокированы локальной PowerShell execution policy, те же команды через `npm.cmd` выполнены успешно;
* `npm.cmd run lint` - пройдено;
* `npm.cmd test` - пройдено, 257/257 тестов;
* `npm.cmd run build` - пройдено, `dist/` пересобран;
* `npm.cmd run check:dist` - пройдено, source и `dist/` синхронизированы.

## 120. UX-чистка карточки упражнения на вкладке `Тренировка`

Что изменено:
* в раскрытой карточке упражнения на вкладке `Тренировка` скрыт UI-вывод строки `Рекомендованный отдых`;
* в той же карточке скрыта обучающая подсказка техники из `exerciseData.hint`;
* под кнопкой `Добавить подход` убрана статическая служебная подпись `Слот закреплён: упражнение меняется через кнопку “Заменить упражнение”.`;
* кнопки `Добавить подход` и `Заменить упражнение`, блок `Ориентир`, план подходов, диапазон повторений, целевая мышца и `Тип / акцент` сохранены;
* `service-worker.js` поднят до `hypertrophy-pwa-v36`, чтобы опубликованная PWA получила обновлённый shell после сборки.

Что специально не менялось:
* `exerciseLibrary`, поля `rest` и `hint`, названия упражнений, muscle group/subgroup/movement pattern, `plannedSets`, `activeCycle`, `completedWorkouts`, replacement logic, storage keys и export/import не менялись;
* экраны `Today`, `Progress`, `History`, `Library` и `Menu` не чистились в этом проходе.

Проверки:
* `node --check app.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check *.js scripts/*.js` в PowerShell не раскрыл wildcard для `node`, поэтому выполнена эквивалентная пофайловая проверка всех корневых `*.js` и `scripts/*.js` - пройдено;
* `npm run lint`, `npm test`, `npm run build` и `npm run check:dist` через `npm.ps1` заблокированы локальной PowerShell execution policy, те же команды через `npm.cmd` выполнены успешно;
* `npm.cmd run lint` - пройдено;
* `npm.cmd test` - пройдено, 254/254 тестов;
* `npm.cmd run build` - пройдено, `dist/` пересобран;
* `npm.cmd run check:dist` - пройдено, source и `dist/` синхронизированы.

## 119. PWA icon: PNG-набор подключен вместо старого SVG

Что изменено:
* `manifest.webmanifest` теперь объявляет PNG-иконки `icons/app/icon-192.png`, `icons/app/icon-512.png` и отдельные `maskable` PNG для Android/Chrome;
* `index.html` использует PNG favicon и `apple-touch-icon`, старый `icon.svg` больше не подключается как иконка приложения;
* `service-worker.js` кэширует новый PNG-набор и поднят до `hypertrophy-pwa-v35`, чтобы установленная PWA подтянула новые assets;
* `scripts/build.js` и `scripts/lint.js` больше не считают `icon.svg` обязательным/copied asset, сам файл оставлен в корне проекта как неиспользуемый fallback/архив.

Что специально не менялось:
* `app.js`, `styles.css`, бизнес-логика, storage, export/import, AI-flow, спортивная логика, структура экранов и тексты приложения не менялись.

## 118. PWA icon: подготовлен PNG-набор из мастер-изображения

Что изменено:
* из `Image.png` подготовлен asset-only набор launcher-иконок в `icons/app/`: `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`, `apple-touch-icon.png`;
* PNG-набор перегенерирован из внутреннего crop без нарисованной скругленной рамки: форму/скругления дальше должен задавать launcher/PWA-платформа, а не сама картинка;
* обычные иконки сохранены без внутреннего inset, maskable-версии получили безопасный отступ на темном фоне, чтобы Android/Chrome могли маскировать иконку без срезания важного силуэта;
* приложение пока не подключает новые PNG: `manifest.webmanifest`, `index.html`, `service-worker.js`, `app.js`, `styles.css`, бизнес-логика, storage, export/import, AI-flow и спортивная логика не менялись.

Проверки:
* размеры PNG проверены: `180x180`, `192x192`, `512x512`;
* визуально проверены `icon-512.png` и `icon-maskable-512.png` как обычная и safe-area версии.

## 117. UI-итерация 5: точечная polish аккордеонов

Что изменено:
* `styles.css` получил CSS-only polish аккордеонов как визуального паттерна: Workout exercise, Progress nested exercise и Progress metric groups получили декоративный caret через `::after`, привязанный только к существующим `.is-active`, `.is-expanded` и `[aria-expanded="true"]`;
* toggle labels для Workout / Progress / History стали чуть более едиными по `font-weight`, `line-height`, `gap`, open/hover color states и читаемости, без изменения текстов и разметки;
* открытые Workout / Progress / History поверхности получили более явное, но мягкое open-состояние через существующие background/border/ring-паттерны;
* details-содержимое внутри раскрытых Workout/Progress блоков стало спокойнее читать за счет внутренних row/panel разделителей, без изменения accordion content transition-механики.

Protected UI contracts после diff:
* `--accordion-duration`, `--accordion-easing`, `prefers-reduced-motion`, content transitions, `[hidden]`, `max-height`, `opacity`, `visibility`, `display`, `margin-top` у раскрываемых content-блоков не менялись;
* `transition: all`, `will-change: all` и глобальный `transition-duration: 1ms` через `*, *::before, *::after` не добавлялись;
* `app.js`, `index.html`, бизнес-логика, storage, export/import, AI-flow, спортивная логика, scroll/autoscroll behavior, структура экранов, тексты, зависимости и service-worker cache version не менялись.

Проверки:
* `node --check app.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 254/254 тестов;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено.

## 116. UI-итерация 4: empty states, длинные списки и служебные экраны

Что изменено:
* `styles.css` получил CSS-only polish для пустых состояний: `history-empty-state`, `set-empty-state`, `workout-empty-card`, `progress-strength-summary-empty`, `progress-strength-metric-empty` и no-results карточка библиотеки стали отдельными спокойными dashed/ring поверхностями;
* History получил более читаемые детали: вложенные exercise-блоки, списки подходов, пустые подписи и meta-текст визуально отделены, но accordion transitions не менялись;
* Library получила более собранные feedback banners, no-results card, result count с `tabular-nums`, читаемые chips и note card;
* Menu actions визуально разделены: навигация нейтральная, export/AI-export с золотым служебным акцентом, import/AI-import со спокойным зеленым акцентом, опасные reset/delete-подобные действия отделены red-tinted стилем.

Protected UI contracts после diff:
* accordion content transitions, `--accordion-duration`, `--accordion-easing` и fixed `prefers-reduced-motion` не менялись;
* глобальный `transition-duration: 1ms !important` через `*, *::before, *::after`, `transition: all` и `will-change: all` не появились;
* typography polish, surface/ring/shadow/radius/glow, spacing/rhythm, hit-area, нижняя навигация, формы и поля ввода остались на месте.

Что специально не менялось:
* `app.js`, `index.html`, бизнес-логика, storage, `activeCycle`, `completedWorkouts`, `currentWorkout`, `exerciseLibrary`, `workoutTemplates`, export/import contracts, AI-import/export contracts, спортивная логика, scroll/autoscroll behavior, структура экранов, тексты, зависимости и service-worker cache version не изменялись;
* browser/PWA/visual/manual проверки, `smoke:pwa`, Playwright и визуальные тесты не запускались.

Проверки:
* `node --check app.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - первый прогон до сборки показал ожидаемую рассинхронизацию `dist/` после CSS-правки, после `node scripts/build.js` повторный прогон пройден, 254/254 тестов;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено.

## 115. UI-итерация 3: плотность, вертикальный rhythm и визуальная иерархия

Что изменено:
* `styles.css` получил CSS-only выравнивание spacing: базовые карточки, заголовки, KPI/muscle rows, Today-пикеры, workout panels, set rows, Progress cards/metrics, History cards, Menu list и Library lists стали чуть плотнее и согласованнее по шагу `6/8/10/12/14px`;
* длинные списки History/Library и строки подходов уплотнены через `gap`, `margin-top` и `padding`, без уменьшения минимальных hit-area у кнопок/chips;
* визуальная иерархия между главным контентом, вложенными панелями и списками стала ровнее за счет более близких внутренних отступов, без изменения surface-токенов, радиусов, shadow/ring/glow.

Protected UI contracts после diff:
* accordion content transitions, `--accordion-duration`, `--accordion-easing` и исправленный `prefers-reduced-motion` не менялись;
* глобальный `transition-duration: 1ms !important` через `*, *::before, *::after` не возвращался;
* font smoothing, `text-wrap`, `tabular-nums`, focus/hover/active, hit-area, safe-area, surface tokens, ring/shadow, радиусы и glow остались на месте.

Что специально не менялось:
* `app.js`, `index.html`, бизнес-логика, storage, `activeCycle`, `completedWorkouts`, `currentWorkout`, `exerciseLibrary`, `workoutTemplates`, export/import, AI-import/export, спортивная логика, scroll/autoscroll behavior, структура экранов, тексты и зависимости не изменялись;
* browser/PWA/visual/manual проверки, `smoke:pwa`, Playwright и визуальные тесты не запускались.

Проверки:
* `node --check app.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено;
* `node --test` - пройдено, 254/254 тестов.

## 114. CSS-only фикс reduced-motion для плавности аккордеонов

Что изменено:
* в `styles.css` убран широкий `prefers-reduced-motion` reset, который через `*, *::before, *::after` принудительно ставил `transition-duration: 1ms !important` и мог перебивать раскрытие accordion/content-блоков;
* reduced-motion оставлен точечно для декоративного screen reveal и анимированного gauge path, без сокращения `max-height`/`opacity`/`visibility` transitions у аккордеонов;
* у `.progress-strength-exercise-details` transition-list возвращен ближе к старой рабочей версии: `margin-top` больше не анимируется в этом вложенном блоке.

Что специально не менялось:
* `app.js`, `index.html`, бизнес-логика, storage, export/import, AI-flow, спортивная логика, scroll/autoscroll behavior, структура экранов, тексты, surface-токены, shadow/ring/glow не изменялись.

Проверки:
* `node --check app.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено;
* `node --test` - пройдено, 254/254 тестов.

## 113. UI-итерация 2: поверхности, глубина и визуальная иерархия

Что изменено:
* `styles.css` получил системные surface-токены для радиусов, мягких рамок, ring, inset-light, depth-shadow и дозированного accent-ring;
* основные карточки, верхняя панель, нижняя навигация, history cards, modal panel, progress/gauge blocks, workout exercise cards, set rows, nested panels, filter chips, template rows и menu/library controls приведены к более согласованной dark PWA-иерархии;
* грубые одинаковые рамки смягчены: часть глубины перенесена в `box-shadow`/ring, а вложенные панели отделены от главных карточек более спокойным уровнем поверхности;
* золотой glow оставлен как акцент для активных/раскрытых/выбранных состояний, но переведен в более мягкий `accent-ring`, чтобы он не спорил с контентом;
* опасные действия получили отдельный red-tinted hover, чтобы delete/reset-подобные кнопки не становились золотыми на hover.

Что специально не менялось:
* `app.js`, `index.html`, тексты, структура экранов, storage, `activeCycle`, `completedWorkouts`, `currentWorkout`, `exerciseLibrary`, `workoutTemplates`, built-in/user programs, export/import, AI-import/export, спортивная логика, расчеты прогресса, логика аккордеонов и scroll/autoscroll behavior не изменялись;
* browser/PWA/visual/manual проверки, `smoke:pwa`, Playwright и визуальные тесты не запускались.

Проверки:
* `node --check app.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - первый прогон до сборки показал ожидаемую рассинхронизацию `dist/` после CSS-правки, после `node scripts/build.js` повторный прогон пройден, 254/254 тестов;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено.

## 112. UI-итерация 1: типографическая и интерактивная polish-гигиена

Что изменено:
* `styles.css` получил безопасную CSS-only полировку по навыку Make Interfaces Feel Better: сглаживание шрифтов, более стабильную базовую межстрочность, `text-wrap: balance/pretty` для заголовков и длинных пояснений;
* для динамических чисел в бейджах, gauge, счётчиках, строках подходов и метриках прогресса добавлен `font-variant-numeric: tabular-nums`, а отрицательный tracking в крупных счётчиках убран;
* вторичный текст стал немного читаемее за счёт мягкой корректировки muted/soft-тонов и line-height;
* интерактивные элементы получили более приятный tactile active через `scale(0.96)`, точечные transitions без `transition: all`, cursor-состояния, min hit-area около 40px для мелких кнопок/chips и safe-area padding для нижней навигации/PWA;
* `prefers-reduced-motion` расширен так, чтобы анимации и transition становились почти мгновенными без изменения логики интерфейса.

Что специально не менялось:
* `app.js`, `index.html`, storage, `activeCycle`, `completedWorkouts`, `currentWorkout`, `exerciseLibrary`, `workoutTemplates`, export/import, AI-import/export, спортивная логика, логика аккордеонов, scroll/autoscroll behavior и структура экранов не изменялись;
* browser/PWA/visual/manual проверки, `smoke:pwa`, Playwright и визуальные тесты не запускались.

Проверки:
* `node --check app.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - первый прогон показал ожидаемую рассинхронизацию `dist/` после CSS-правки, после `node scripts/build.js` повторный прогон пройден, 254/254 тестов;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено.

## 111. Итерации 3-6 AI-программ: runtime import, AI-planning export, UI и проверки

Что изменено по итерации 3:
* `app.js` подключает валидатор `ai-program-import.js` к runtime-flow импорта AI-программы;
* валидный AI-program JSON атомарно добавляется в `hypertrophy_pwa_user_training_programs_v1` как нормализованная пользовательская программа;
* после успешной записи приложение перечитывает пользовательские программы, пересобирает каталог `trainingPrograms` и перерисовывает связанные экраны;
* при ошибке validation/read состояние приложения, `activeCycle` и storage не меняются;
* runtime id генерируются приложением через безопасный seed и проверку конфликтов, id из AI-файла не используются.

Что изменено по итерации 4:
* добавлен runtime-файл `ai-planning-export.js` с pure-builder `createAiPlanningExportPayload()`;
* AI-planning export формирует read-only JSON-контекст с `exerciseLibrary`, текущим каталогом программ, правилами цикла и контрактом импортируемого AI-program JSON;
* AI-planning export не является backup, не содержит `storageKeys` / `values` и не пишет данные в storage.

Что изменено по итерации 5:
* в `Меню` добавлены кнопки `Экспорт AI-планирования` и `Импорт AI-программы`;
* добавлен отдельный скрытый input `#menu-ai-program-import-input` для выбора JSON AI-программы;
* обычные `Экспорт данных` / `Импорт данных` и текущий `Экспорт для ИИ-анализа` остались отдельными потоками.

Что изменено по итерации 6:
* `index.html`, `scripts/build.js`, `scripts/lint.js`, `service-worker.js`, `test/smoke.test.js` и `dist/` синхронизированы с новым runtime-файлом `ai-planning-export.js`;
* PWA cache version обновлена `hypertrophy-pwa-v31` -> `hypertrophy-pwa-v32`;
* добавлены тесты pure AI-planning export, UI-кнопок, read-only скачивания AI-planning JSON, атомарного успешного/неуспешного AI-import и безопасной генерации runtime id при повторном импорте.

Что специально не менялось:
* удаление пользовательских программ не реализовано;
* встроенные `Программа 1` / `Программа 2`, `exerciseLibrary`, спортивная логика, `plannedSets`, `currentWorkout`, `completedWorkouts`, ordinary export/import и существующий `Экспорт для ИИ-анализа` по смыслу не менялись;
* browser/PWA/visual/manual проверки не запускались.

Проверки:
* `node --check app.js` - пройдено;
* `node --check ai-program-import.js` - пройдено;
* `node --check ai-planning-export.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node --check scripts/build.js` - пройдено;
* `node --check scripts/lint.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 254/254 тестов;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено.

## 110. Итерация 2 AI-программ: pure-validator импорта AI-программы

Что изменено:
* добавлен новый runtime-файл `ai-program-import.js` с pure-helper-ами `parseAiProgramImportJson()`, `validateAiProgramImportJson()` и `validateAiProgramImportPayload()`;
* validator проверяет `type === "hypertrophy-ai-training-program"`, `schemaVersion === 1`, `program.name`, `templates[]`, `templates[].name`, `slots[]` / `exercises[]`, существование `selectedExerciseId` в `exerciseLibrary`, валидность `plannedSets`, дубли внутри тренировки и попытки создать новое упражнение;
* runtime `program.id`, `template.id`, `exercise.id` и `slotId` генерируются приложением из безопасного seed/prefix и не берутся из AI-файла;
* нормализованная структура совместима с пользовательскими программами из `user-training-programs.js` и `buildTrainingProgramsCatalog(...)`;
* `index.html`, `scripts/build.js`, `scripts/lint.js`, `service-worker.js` и `test/smoke.test.js` синхронизированы с новым runtime-файлом;
* `README.md`, `docs/MASTER_ARCHITECTURE.md` и `PROJECT_STATUS.md` обновлены под фактическое состояние.

Что специально не менялось:
* UI-кнопки, чтение файла пользователем, запись импортированной программы в storage, AI-planning export и удаление программ не реализовывались;
* `app.js` не подключает validator к runtime-flow импорта и не получил новую бизнес-логику AI-import;
* встроенные `Программа 1` / `Программа 2`, `exerciseLibrary`, спортивная логика, `plannedSets` встроенных шаблонов, `activeCycle`, `completedWorkouts`, ordinary export/import и текущий `Экспорт для ИИ-анализа` не менялись.

Проверки:
* `node --check ai-program-import.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node --check scripts/build.js` - пройдено;
* `node --check scripts/lint.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено;
* `node --test` - пройдено, 248/248 тестов;
* browser/PWA/visual/manual проверки не запускались по ограничению задачи.

## 109. Итерация 1 AI-программ: фундамент пользовательских тренировочных программ

Что изменено:
* добавлен новый runtime-файл `user-training-programs.js` для безопасного чтения и нормализации пользовательских тренировочных программ из `localStorage`;
* добавлен пользовательский storage-key `hypertrophy_pwa_user_training_programs_v1` в единый whitelist ordinary export/import;
* `app.js` теперь держит отдельный runtime-массив `userTrainingPrograms`, подмешивает его в каталог `trainingPrograms` через существующий `buildTrainingProgramsCatalog()` и загружает пользовательские программы до `loadActiveCycle()`;
* `reloadApplicationStateFromStorage()` тоже сначала перечитывает пользовательские программы, затем загружает `activeCycle`, чтобы цикл с пользовательской программой не откатывался к программе по умолчанию;
* runtime order синхронизирован: `user-training-programs.js` подключён после `today-utils.js` и до `active-cycle-utils.js`;
* обновлены `index.html`, `scripts/build.js`, `scripts/lint.js`, `service-worker.js`, `test/smoke.test.js` и пересобран `dist/`;
* `README.md`, `docs/MASTER_ARCHITECTURE.md` и `docs/DATA_STORAGE_AND_BACKUP.md` точечно обновлены под новый runtime-слой и новый пользовательский storage-key.

Что специально не менялось:
* AI-import, AI-planning export, новые кнопки меню и удаление программ не реализовывались;
* встроенные `Программа 1` / `Программа 2`, `exerciseLibrary`, `plannedSets`, спортивная логика, форма подхода, замены упражнений, `currentWorkout`, `completedWorkouts` и текущий `Экспорт для ИИ-анализа` не менялись;
* `app.js` не получил новую бизнес-логику импорта или экспорта AI-программ, только минимальную загрузку пользовательских программ в runtime-каталог.

Проверки:
* `node --check app.js` - пройдено;
* `node --check storage-utils.js` - пройдено;
* `node --check user-training-programs.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node --check scripts/build.js` - пройдено;
* `node --check scripts/lint.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node --test` - пройдено, 240/240 тестов;
* `node scripts/check-dist.js` - пройдено;
* browser/PWA/visual/manual проверки не запускались по ограничению задачи.

## 108. Микро-итерация рефакторинга: вынесены derived Today helpers для cycle card / template list

Что изменено:
* `today-utils.js` расширен безопасными UI-free helper-ами зоны `Сегодня`: `getTodayCycleLengthButtonStates()`, `getTodayCycleProgramOptionItems()`, `getTodayCycleCardViewModel()` и `getTodayTemplateListItemViewModels()`;
* в новый helper-слой вынесены derived-данные для состояния карточки активного цикла, кнопок длины цикла, списка программ, а также подготовка item-данных для списка шаблонов;
* `app.js` сохранён владельцем `renderTodayCycleCard()` и `renderTodayTemplateList()`, но теперь они читают вычисленные view-model/item-данные из `today-utils.js` вместо части встроенных расчётов;
* `test/smoke.test.js` усилен точечным invariant-тестом, что новые Today derived helpers находятся в `today-utils.js`, а render-функции и mutation-flow остаются в `app.js`;
* `dist/` пересобран обычной build-командой, чтобы runtime-файлы в `dist` остались синхронизированы с исходниками.

Что специально не менялось:
* поведение экрана `Сегодня`, activeCycle semantics, workoutState semantics, completedWorkouts shape, storage/import/export, AI export, training programs, exercise library, UI-тексты, дизайн и спортивная/математическая логика;
* `renderTodayCycleCard()`, `renderTodayTemplateList()`, DOM-операции, event handlers, start/reset/open cycle flow, save/load storage, mutation `activeCycle`, mutation `workoutState`, bootstrap/init и `window.__workoutDev` остались в `app.js`.

Проверки:
* `node --check today-utils.js` - пройдено;
* `node --check app.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 236/236 тестов;
* browser/PWA/visual/manual проверки не запускались по ограничению задачи.

## 107. Микро-итерация рефакторинга: вынесены safe Today/template selection helpers

Что изменено:
* создан новый runtime-файл `today-utils.js`;
* из `app.js` вынесены безопасные UI-free helpers зоны `Сегодня` / template selection: sanitizing training programs, построение каталога программ, нормализация `programId`, lookup программ и шаблонов, selectable/fallback logic, текущая программа для cycle/pending state, active-cycle program name helpers и нормализация активного template id;
* `app.js` оставлен владельцем runtime state mutation: `rebuildTrainingProgramsCatalog()`, `selectPendingTrainingProgram()`, `selectTodayWorkoutTemplate()`, `renderToday*`, event handlers, start/reset/open active cycle flow, save/load storage, bootstrap/init и `window.__workoutDev`;
* `index.html` подключает `today-utils.js` после `training-programs.js` и до `active-cycle-utils.js`;
* `scripts/build.js`, `scripts/lint.js`, `service-worker.js` и `test/smoke.test.js` обновлены под новый runtime-файл;
* PWA cache version обновлена `hypertrophy-pwa-v28` -> `hypertrophy-pwa-v29`;
* `README.md` и `docs/MASTER_ARCHITECTURE.md` точечно синхронизированы с новой runtime-картой;
* `dist/` пересобран обычной build-командой.

Что специально не менялось:
* поведение экрана `Сегодня`, выбор программы/шаблона, activeCycle semantics, workoutState semantics, completedWorkouts shape, storage schema, ordinary import/export, AI export, training programs, exercise library, UI-тексты, дизайн и спортивная/математическая логика;
* render-функции, DOM/event handlers, start/reset active cycle, open workout flow, save/load storage, mutation `activeCycle`, mutation `workoutState`, bootstrap/init и `window.__workoutDev` остались в `app.js`.

Проверки:
* `node --check today-utils.js` - пройдено;
* `node --check app.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 236/236 тестов;
* browser/PWA/visual/manual проверки не запускались по ограничению задачи.

## 106. Микро-итерация рефакторинга: вынесены pure storage/export/import helpers

Что изменено:
* создан новый runtime-файл `storage-utils.js`;
* из `app.js` вынесены безопасные helper-слои ordinary storage/export/import: storage keys, user-storage whitelist, legacy field mapping, backup snapshot shape, user storage snapshot, ordinary export payload, imported raw/json readers и validation для current/legacy import payload;
* `app.js` оставлен владельцем runtime storage access, import/export UI flow, alert/confirm, file input, download, фактической записи imported data в storage, reload/render после импорта, dev-demo restore/apply и bootstrap/init;
* `index.html` подключает `storage-utils.js` сразу после `utils-format.js` и до остальных runtime-файлов;
* `scripts/build.js`, `scripts/lint.js`, `service-worker.js` и `test/smoke.test.js` обновлены под новый runtime-файл;
* PWA cache version обновлена `hypertrophy-pwa-v27` -> `hypertrophy-pwa-v28`;
* `README.md` и `docs/MASTER_ARCHITECTURE.md` точечно синхронизированы с новой runtime-картой;
* `dist/` пересобран обычной build-командой.

Что специально не менялось:
* storage schema, `localStorage` keys, user-storage whitelist values, ordinary export format, ordinary import format, AI export schema/version/prefix/fields;
* `activeCycle`, `completedWorkouts`, `workoutState`, completed workout snapshot shape, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, спортивная/математическая логика, UI-тексты и дизайн;
* import/export handlers, confirm/alert/download/file-input flow, запись imported data в storage и bootstrap/init остались в `app.js`.

Проверки:
* `node --check storage-utils.js` - пройдено;
* `node --check app.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 235/235 тестов;
* browser/PWA/visual/manual проверки не запускались по ограничению задачи.

## 105. Тестовая микро-итерация: добавлены storage/export/import invariant-тесты для опасных зон

Что изменено:
* `test/smoke.test.js` получил только additive-тесты для storage/export/import без изменения runtime-поведения приложения;
* добавлены проверки, что ordinary export использует только whitelist пользовательских ключей и не включает dev/demo, AI-export, временные и browser/service worker ключи;
* добавлены negative-сценарии для invalid JSON и backup с неизвестными extra keys, чтобы зафиксировать отсутствие частично записанного состояния и отсутствие записи не-whitelist ключей;
* добавлен сценарий partial backup, который фиксирует текущее безопасное fallback-поведение: история импортируется, отсутствующие пользовательские ключи переводятся в обычное дефолтное состояние, `activeCycle` остаётся `null`;
* добавлены round-trip инварианты, что ordinary export/import сохраняет текущую форму `completedWorkouts` и `activeCycle`, включая nested set data, template snapshot и ключевые runtime-поля.

Что специально не менялось:
* `app.js`, runtime storage/export/import logic, whitelist пользовательских ключей, schema ordinary export/import и AI export;
* `activeCycle`, `completedWorkouts`, `workoutState`, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, спортивная логика, `dist/`, build/dist tooling и runtime script order;
* `ai-export.js`, `dev-demo.js`, `scripts/check-dist.js`, `service-worker.js`, UI-тексты и дизайн.

Проверки:
* `node --check app.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/check-dist.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 234/234 тестов.

## 104. Doc-only синхронизация архитектуры после выполненного runtime-рефакторинга

Что изменено:
* обновлены `README.md`, `PROJECT_STATUS.md` и `docs/MASTER_ARCHITECTURE.md` без изменения runtime-кода;
* в документации закреплено текущее разбиение runtime-слоёв: data/config/helpers/analytics/dev вынесены в отдельные файлы, а `app.js` остаётся orchestration/UI/render/state/storage/bootstrap/test API слоем;
* добавлено явное описание read-only `check:dist` и того, что `scripts/build.js` остаётся destructive build-командой;
* зафиксировано, что проект не переходит на ES modules, что runtime order через `<script defer>` критичен, а browser/PWA/visual/manual checks не являются стандартной частью обычных Codex-итераций;
* `AUDIT_REPORT.md` помечен как исторический контекст, а не как актуальная карта проекта без сверки с кодом.

Что специально не менялось:
* `app.js`, runtime-файлы, `index.html`, `service-worker.js`, `scripts/build.js`, `scripts/check-dist.js`, `scripts/lint.js`, `test/smoke.test.js`, `package.json` и `dist/`;
* спортивная логика, storage/export/import, `activeCycle`, `completedWorkouts`, `workoutState`, AI export, runtime order и пользовательское поведение.

Проверки:
* `node --check app.js` - пройдено;
* `node scripts/check-dist.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 228/228 тестов;
* browser/PWA/visual/manual проверки не запускались по ограничению задачи.

## 103. Инфраструктурная микро-итерация: добавлена read-only проверка синхронизации source/dist

Что изменено:
* `scripts/build.js` сохранён как обычная destructive build-команда, но теперь экспортирует reuse-friendly metadata и не запускает сборку при `require()`;
* создан новый read-only скрипт `scripts/check-dist.js`;
* `package.json` получил npm-script `check:dist`;
* новый dist-check проверяет:
  * наличие ожидаемых copied files в root и `dist`;
  * совпадение содержимого source-файлов и их копий в `dist`;
  * совпадение runtime script order между root `index.html` и `dist/index.html`;
  * наличие лишних top-level JS-файлов в `dist`, которые не входят в build manifest;
* `test/smoke.test.js` получил additive-тесты на наличие команды `check:dist`, read-only характер скрипта и негативный сценарий с временной test-структурой без модификации реального `dist`.

Что специально не менялось:
* `app.js`, runtime-поведение приложения, спортивная логика, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, `plannedSets`, `workoutState`, `activeCycle`, `completedWorkouts`, storage/export/import, AI export schema/payload/version/prefix/fields и `window.__workoutDev`;
* runtime script order в root и `dist`;
* `service-worker.js`, cache list и обычная build-логика копирования файлов;
* `dist/` не пересобирался и не менялся вручную.

Проверки:
* `node --check scripts/build.js` - пройдено;
* `node --check scripts/check-dist.js` - пройдено;
* `node --check scripts/lint.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node --check app.js` - пройдено;
* `node scripts/check-dist.js` - пройдено;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 228/228 тестов;
* browser/PWA/visual/manual проверки не запускались по ограничению задачи.

## 102. Микро-итерация рефакторинга: вынесены read-only active cycle analytics helpers

Что изменено:
* создан новый runtime-файл `active-cycle-analytics.js`;
* из `app.js` вынесены read-only helpers active cycle analytics слоя: `getCompletedWorkoutCountForCycle()`, `getCompletedWorkoutCountForCycleTemplate()`, `getActiveCycleExpectedTemplateCount()`, `getActiveCycleTemplateOrder()`, `getActiveCyclePlannedSlots()`, `getSortedCompletedCycleWorkouts()`, `getActiveCycleSlotAssignmentState()`, `getActiveCycleTemplateProgressItems()`, `getCompletedWorkoutCreditCountForCycleTemplate()`, `getActiveCycleProgress()` и `getProgressCycleSummary()`;
* `index.html` подключает `active-cycle-analytics.js` после `reference-analytics.js` и до `ai-export.js`;
* `scripts/build.js` копирует `active-cycle-analytics.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `active-cycle-analytics.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./active-cycle-analytics.js`, cache version обновлена `hypertrophy-pwa-v26` -> `hypertrophy-pwa-v27`;
* `test/smoke.test.js` исполняет `active-cycle-analytics.js` в VM harness перед `ai-export.js`, проверяет runtime order, границу выноса и invariant-сценарии для 6/7/8 cycle progress, planned slots и template order;
* `dist/` должен пересобираться через `node scripts/build.js` после правки.

Что специально не менялось:
* `getActiveCycleWorkoutCreditDecision()`, `getCompletedWorkoutCycleContext()`, `startActiveCycle()`, `resetActiveCycle()`, save/load activeCycle, render/event handlers, storage/import/export, completedWorkouts mutation, AI export builders, dev demo backup/restore, `window.__workoutDev` и bootstrap/init остались в `app.js`;
* activeCycle/completedWorkouts/workoutState semantics, 6/7/8 cycle logic, planned slots / assignment results, progress/history behavior, AI export payload, export/import, localStorage keys, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms` и спортивная логика не менялись.

## 101. Микро-итерация рефакторинга: вынесены read-only reference/profile analytics helpers

Что изменено:
* создан новый runtime-файл `reference-analytics.js`;
* из `app.js` вынесены read-only helpers reference/profile analytics слоя: `getSetProfileAnalysisSets()`, `hasSharpSetProfileDrop()`, `analyzeSetProfile()`, `isReadyForSmallWeightStep()`, `getReferenceTaskText()`, `compareWorkingProfileEntries()`, `getWorkoutTimestamp()`, `createExerciseReferenceContext()`, `getExerciseReferenceEntriesForContext()`, `getComparableReferenceEntries()`, `getExerciseReferenceAnalytics()` и `getExerciseReferenceEntries()`;
* `index.html` подключает `reference-analytics.js` после `workout-state-utils.js` и до `ai-export.js`;
* `scripts/build.js` копирует `reference-analytics.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `reference-analytics.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./reference-analytics.js`, cache version обновлена `hypertrophy-pwa-v25` -> `hypertrophy-pwa-v26`;
* `test/smoke.test.js` исполняет `reference-analytics.js` в VM harness перед `ai-export.js`, проверяет runtime order, границу выноса и invariant-сценарии для set profile / cycle reference analytics;
* `dist/` должен пересобираться через `node scripts/build.js` после правки.

Что специально не менялось:
* `getExerciseReferenceState()` и `renderExerciseReferenceHtml()` остались в `app.js`, потому что это уже UI-oriented слой с label/text-представлением для рендера, а не чистая analytics-граница;
* mutation/render/completion/replacement/storage, `completeWorkout()`, replacement flow, modal state, completed workout snapshot builders, activeCycle start/reset/save/load/crediting, AI export schema/payload builders, dev demo backup/restore, `window.__workoutDev` и bootstrap/init не переносились;
* AI export format/schema/version/prefix/fields, progress/reference results, `workoutState`, `activeCycle`, `completedWorkouts`, localStorage keys, export/import, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms` и спортивная логика не менялись.

## 99. Микро-итерация рефакторинга: вынесены safe read-only history helpers

Что изменено:
* создан новый runtime-файл `history-utils.js`;
* из `app.js` вынесены safe read-only history helpers: `getHistorySetText()`, `getHistoryFilterOptions()`, `normalizeHistoryFilterId()`, `getSortedCompletedWorkouts()`, `getFilteredCompletedWorkouts()`; дополнительно рядом собраны read-only derived helpers `getVisibleHistoryState()`, `getHistoryEmptyStateMessage()`, `getHistoryMuscleBlockSummaryText()` и `getHistoryWorkoutSummary()`;
* `renderHistory()` и `syncHistoryWorkoutDomState()` в `app.js` теперь читают вынесенные derived helpers, но render/DOM/delete/mutation/storage logic осталась в `app.js`;
* `index.html` подключает `history-utils.js` после `progress-analytics.js` и до `ai-export.js`;
* `scripts/build.js` копирует `history-utils.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `history-utils.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./history-utils.js`, cache version обновлена `hypertrophy-pwa-v23` -> `hypertrophy-pwa-v24`;
* `test/smoke.test.js` исполняет `history-utils.js` в VM harness перед `ai-export.js`, проверяет runtime order и добавляет invariant-тесты для sort/filter/paging/history summary;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* `renderHistory`, `renderHistoryFilterButtons`, `syncHistoryWorkoutDomState`, `toggleHistoryWorkoutDetails`, history event handlers, `deleteCompletedWorkoutById`, `saveCompletedWorkouts`, load/reload history, bootstrap/init и `window.__workoutDev` остались в `app.js`;
* localStorage keys, ordinary export/import, AI export format/schema/version/prefix/fields, dev demo backup semantics, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, `selectedExerciseId`, `activeCycle`, `workoutState`, `completedWorkouts` semantics и спортивная логика не менялись;
* newest-first sorting, history filtering, paging, expanded/collapsed behavior, delete behavior и history card summaries сохранены без изменения поведения.

Проверки:
* `node --check app.js` - пройдено;
* `node --check history-utils.js` - пройдено;
* `node --check utils-format.js` - пройдено;
* `node --check app-config.js` - пройдено;
* `node --check exercise-library.js` - пройдено;
* `node --check training-programs.js` - пройдено;
* `node --check active-cycle-utils.js` - пройдено;
* `node --check library-utils.js` - пройдено;
* `node --check progress-analytics.js` - пройдено;
* `node --check ai-export.js` - пройдено;
* `node --check dev-demo.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check server.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 220/220 тестов.

Проверка `dist/`:
* `dist/app.js` побайтно совпадает с `app.js`, SHA-256: `527ca000c72bb3d88350ab26b53488bdaec17b81fa87ad82b4924b081113efc0`;
* `dist/history-utils.js` побайтно совпадает с `history-utils.js`, SHA-256: `2f1538b66fe5ec7446ae76192e5535c042aaad623515aa4e39fd477551026243`;
* root `index.html` и `dist/index.html` имеют одинаковый runtime script order;
* mojibake-паттерны в `app.js`, `history-utils.js`, `dist/app.js`, `dist/history-utils.js`, `index.html` и `dist/index.html` не найдены.

Browser/PWA/visual/manual проверки:
* не запускались по ограничению задачи.

## 98. Микро-итерация рефакторинга: вынесены progress/history analytics helpers

Что изменено:
* создан новый runtime-файл `progress-analytics.js`;
* из `app.js` вынесены read-only progress/history helpers и связанные константы: `PROGRESS_WINDOW_DAYS`, `PROGRESS_MUSCLE_ATTENTION_DAYS`, `PROGRESS_MUSCLE_GROUPS`, `STRENGTH_PROGRESS_CATEGORY_ORDER`, `STRENGTH_PROGRESS_SUMMARY_DISPLAY_ORDER`, `getValidCompletedWorkoutDate()`, `getCalendarDayStart()`, `getCalendarDayDiff()`, `isDateInsideProgressWindow()`, `formatProgressLastText()`, `getDayWord()`, `getTouchCounterText()`, `normalizeProgressMonitorView()`, `getProgressStrengthMetricDefinitions()`, `getProgressMonitorStrengthMetricDefinitions()`, `getProgressStrengthMetricDefinition()`, `getFlattenedStrengthProgressExercises()`, `doesProgressStrengthExerciseMatchMetric()`, `calculateProgressStrengthMetricSummary()`, `getProgressStrengthMetricExercises()`, `getCompletedWorkoutExercises()`, `getCompletedWorkoutExerciseTotal()`, `getCompletedWorkoutRecordedExerciseCount()`, `getCompletedWorkoutRecordedSetCount()`, `getCompletedWorkoutPlannedSetCount()` и `getCompletedWorkoutMuscleBlocks()`;
* `index.html` подключает `progress-analytics.js` после `library-utils.js` и до `ai-export.js`, `dev-demo.js`, `app.js`;
* `scripts/build.js` копирует `progress-analytics.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `progress-analytics.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./progress-analytics.js`, cache version обновлена `hypertrophy-pwa-v22` -> `hypertrophy-pwa-v23`;
* `test/smoke.test.js` исполняет `progress-analytics.js` в VM harness перед `ai-export.js` и `app.js`, проверяет границы выноса и invariant-сценарии helpers;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* progress overview, active-cycle crediting/assignment, history sorting/filtering/grouping, render/event handlers, storage/import/export, AI export, dev demo side effects, guarded `window.__workoutDev` и bootstrap/init остались в прежних файлах;
* `calculateProgressPlannedRound()`, `calculateProgressTenDayMuscles()`, `calculateProgressOverview()`, `calculateProgressStrengthOverview()`, `getProgressCycleSummary()`, `getStrengthProgressExerciseItem()` и DOM/stateful helpers оставлены в `app.js`, потому что они читают mutable globals, runtime catalog, active cycle state или связаны с UI/render state;
* `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, `activeCycle`, `workoutState`, `completedWorkouts`, localStorage keys, export/import format и AI export format не менялись.

Проверки:
* `node --check app.js` - пройдено;
* `node --check progress-analytics.js` - пройдено;
* `node --check utils-format.js` - пройдено;
* `node --check app-config.js` - пройдено;
* `node --check exercise-library.js` - пройдено;
* `node --check training-programs.js` - пройдено;
* `node --check active-cycle-utils.js` - пройдено;
* `node --check library-utils.js` - пройдено;
* `node --check ai-export.js` - пройдено;
* `node --check dev-demo.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check server.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 218/218 тестов.

Проверка `dist/`:
* `dist/app.js` побайтно совпадает с `app.js`;
* `dist/progress-analytics.js` побайтно совпадает с `progress-analytics.js`;
* mojibake-паттерны в `app.js`, `progress-analytics.js`, `dist/app.js` и `dist/progress-analytics.js` не найдены.

Browser/PWA/visual/manual проверки:
* не запускались по ограничению задачи.

## 97. Микро-итерация рефакторинга: вынесены pure/read-only helpers активного цикла

Что изменено:
* создан новый runtime-файл `active-cycle-utils.js`;
* из `app.js` вынесены только pure/read-only active cycle helpers и связанные константы: `ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS`, `ACTIVE_CYCLE_TOTAL_ROTATIONS`, `ACTIVE_CYCLE_WORKOUTS_PER_ROTATION`, `ACTIVE_CYCLE_NAME`, `ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS`, `ACTIVE_CYCLE_UI_TITLE`, `normalizeActiveCycleRotationCount()`, `getActiveCycleTotalTargetWorkouts()`, `getActiveCycleName()`, `getRussianCountLabel()`, `getActiveCycleWeekCountLabel()`, `getActiveCycleWorkoutCountLabel()`, `getWorkoutTemplateCountLabel()`, `getActiveCycleUiTitle()`, `getActiveCycleTodayTitle()` и `getActiveCycleParametersTitle()`;
* в `app.js` оставлены helpers, которые читают mutable globals или runtime catalog: `getDefaultActiveCycleWorkoutsPerRotation()`, `resolveStoredActiveCycleRotations()`, `getSanitizedActiveCycleMetrics()`, `getActiveCycleTemplates()`, `createActiveCycleState()`, `sanitizeActiveCycle()`, load/save/reset/start/switch logic, progress/history analytics, DOM render/event handlers, storage/import/export, dev demo side effects и guarded `window.__workoutDev`;
* `index.html` подключает `active-cycle-utils.js` после `training-programs.js` и до `library-utils.js`;
* `scripts/build.js` копирует `active-cycle-utils.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `active-cycle-utils.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./active-cycle-utils.js`, cache version обновлена `hypertrophy-pwa-v21` -> `hypertrophy-pwa-v22`;
* `test/smoke.test.js` исполняет `active-cycle-utils.js` в VM harness перед `library-utils.js`, проверяет runtime order и добавляет invariant-тесты pure helpers;
* `dist/` пересобран через `node scripts/build.js`.

Почему порядок runtime безопасен:
* `active-cycle-utils.js` не читает DOM, storage, active state, `activeCycle`, `workoutState`, `completedWorkouts`, export/import, bootstrap или dev API;
* файл строит только глобальные constants/function declarations, которые затем читают `app.js`, `dev-demo.js`, AI export и test harness;
* итоговый порядок: `utils-format.js` -> `app-config.js` -> `exercise-library.js` -> `training-programs.js` -> `active-cycle-utils.js` -> `library-utils.js` -> `ai-export.js` -> `dev-demo.js` -> `app.js`.

Инвентаризация до/после:
* allowed rotations: `[6, 7, 8]` -> `[6, 7, 8]`;
* default total rotations: `6` -> `6`;
* workouts per rotation: `4` -> `4`;
* total target workouts: `6 -> 24`, `7 -> 28`, `8 -> 32`, без изменений;
* active cycle names: `Гипертрофия · 6 ротаций`, `Гипертрофия · 7 ротаций`, `Гипертрофия · 8 ротаций`, без изменений;
* UI titles: `Гипертрофия · 24 тренировки`, `Гипертрофия · 28 тренировок`, `Гипертрофия · 32 тренировки`, без изменений;
* today titles: `Гипертрофия · 6 недель · 24 тренировки`, `Гипертрофия · 7 недель · 28 тренировок`, `Гипертрофия · 8 недель · 32 тренировки`, без изменений;
* params titles: `6 недель · 24 тренировки`, `7 недель · 28 тренировок`, `8 недель · 32 тренировки`, без изменений;
* invalid/legacy fallback: invalid rotations -> `6`, invalid workoutsPerRotation -> `4`, invalid total label -> `24 тренировки`, invalid template count -> `4 шаблона`, без изменений.

Что специально не менялось:
* activeCycle state object, lifecycle, persistence, start/reset/switch logic;
* localStorage keys, обычный export/import, AI export format/schema/version/prefix/fields;
* dev/demo backup key `hypertrophyPwaDevDemoBackup` и backup/restore semantics;
* `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, `selectedExerciseId`;
* today/workout/library/progress/history behavior;
* guarded `window.__workoutDev`, dev API guard и bootstrap/init;
* спортивная/гипертрофическая логика.

Проверки:
* `node --check app.js` - пройдено;
* `node --check active-cycle-utils.js` - пройдено;
* `node --check utils-format.js` - пройдено;
* `node --check app-config.js` - пройдено;
* `node --check exercise-library.js` - пройдено;
* `node --check training-programs.js` - пройдено;
* `node --check library-utils.js` - пройдено;
* `node --check ai-export.js` - пройдено;
* `node --check dev-demo.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check server.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 216/216 тестов.

Проверка `dist/`:
* `dist/app.js` побайтно совпадает с `app.js`;
* `dist/active-cycle-utils.js` существует и побайтно совпадает с `active-cycle-utils.js`;
* mojibake-паттерны в `app.js`, `active-cycle-utils.js`, `dist/app.js` и `dist/active-cycle-utils.js` не найдены;
* русские строки active cycle labels сохранены в корректном UTF-8.

Визуальные/browser/PWA/manual проверки:
* не запускались по ограничению задачи.

## 96. Микро-итерация рефакторинга: вынесены данные `workoutTemplates` и built-in `trainingPrograms`

Что изменено:
* создан новый runtime-файл `training-programs.js`;
* из `app.js` вынесен data-only блок шаблонов тренировок и встроенных программ: `workoutTemplates`, `programTwoWorkoutTemplates`, объекты 8 шаблонов, `defaultTrainingProgram`, `secondTrainingProgram` и `builtInTrainingPrograms`;
* вместе с data-only блоком перенесены необходимые глобальные ID-константы `DEFAULT_WORKOUT_TEMPLATE_ID`, `BACK_CHEST_TRICEPS_TEMPLATE_ID`, `DEFAULT_TRAINING_PROGRAM_ID`, `SECOND_TRAINING_PROGRAM_ID`, `LEGACY_DEFAULT_TRAINING_PROGRAM_NAME`, `DEFAULT_TRAINING_PROGRAM_NAME` и чистый helper `getTrainingProgramCatalogFallbackName()`, потому что данные программ строятся через эти имена до загрузки `app.js`;
* mutable-каталог и runtime-логика остались в `app.js`: `additionalTrainingProgramsForTest`, `trainingPrograms`, `trainingProgramById`, `workoutTemplateById`, `trainingProgramIdByTemplateId`, sanitize/rebuild функции и все функции active cycle/workout/storage/export/import/bootstrap/dev API;
* `index.html` подключает `training-programs.js` после `exercise-library.js` и до `library-utils.js`;
* `scripts/build.js` копирует `training-programs.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `training-programs.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./training-programs.js`, cache version обновлена `hypertrophy-pwa-v20` -> `hypertrophy-pwa-v21`;
* `test/smoke.test.js` исполняет `training-programs.js` в VM harness перед `library-utils.js`, проверяет runtime order и добавляет invariant-тесты данных программ;
* `dist/` пересобран через `node scripts/build.js`.

Почему порядок runtime безопасен:
* `training-programs.js` не читает DOM, storage, active state, export/import, bootstrap или dev API;
* файл строит только глобальные data-only объявления, которые затем читают `app.js`, `dev-demo.js`, AI export и тестовый harness;
* итоговый порядок: `utils-format.js` -> `app-config.js` -> `exercise-library.js` -> `training-programs.js` -> `library-utils.js` -> `ai-export.js` -> `dev-demo.js` -> `app.js`.

Инвентаризация данных до/после:
* total templates: 8 -> 8;
* ordered template IDs: `chest-back-biceps`, `legs-shoulders`, `back-chest-triceps`, `arms-side-rear-delt`, `program-2-chest-biceps`, `program-2-back-triceps`, `program-2-legs-shoulders`, `program-2-arms-side-delt` -> совпадают;
* total built-in programs: 2 -> 2;
* ordered program IDs: `hypertrophy-default`, `hypertrophy-program-2` -> совпадают;
* `selectedExerciseId`: 48 ссылок, 26 уникальных, все найдены в `exerciseLibrary`;
* plannedSets totals: `chest-back-biceps` 20, `legs-shoulders` 22, `back-chest-triceps` 20, `arms-side-rear-delt` 24, `program-2-chest-biceps` 24, `program-2-back-triceps` 24, `program-2-legs-shoulders` 24, `program-2-arms-side-delt` 24 -> совпадают;
* SHA-256 `JSON.stringify(workoutTemplates)`: `fa0bfa0bf36c5a61010e5ae6713bb14975c6cef473b3cc2963e76587fc460862` -> совпадает;
* SHA-256 `JSON.stringify(programTwoWorkoutTemplates)`: `85e22e15118b3cb52682de3d300f4fb1d65b8950fe11111c286b54328a7125aa` -> совпадает;
* SHA-256 `JSON.stringify(builtInTrainingPrograms)`: `1e13a8cadc3991e670054638d3ef440882999bf85dccdc54be0420453cd2b221` -> совпадает.

Что специально не менялось:
* `exerciseLibrary`, ID упражнений, названия упражнений, поля и порядок упражнений;
* template/program IDs, названия, порядок, `slotId`, `slotName`, `slotRole`, `slotMuscleSubgroups`, `movementPattern`, `selectedExerciseId`, `plannedSets`;
* `activeCycle`, `workoutState`, `completedWorkouts`;
* localStorage keys, обычный export/import, AI export format/schema/version/prefix/fields;
* dev/demo backup key `hypertrophyPwaDevDemoBackup` и backup/restore semantics;
* filter/sort/replacement behavior, today/workout/library/progress/history behavior;
* guarded `window.__workoutDev`, dev API guard и bootstrap/init.

Проверки:
* `node --check app.js` - пройдено;
* `node --check training-programs.js` - пройдено;
* `node --check utils-format.js` - пройдено;
* `node --check app-config.js` - пройдено;
* `node --check exercise-library.js` - пройдено;
* `node --check library-utils.js` - пройдено;
* `node --check ai-export.js` - пройдено;
* `node --check dev-demo.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check server.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 214/214 тестов.

Проверка `dist/`:
* `dist/app.js` побайтно совпадает с `app.js`;
* `dist/training-programs.js` существует и побайтно совпадает с `training-programs.js`;
* mojibake-паттерны в `app.js`, `training-programs.js`, `dist/app.js` и `dist/training-programs.js` не найдены;
* русские строки в вынесенном data-файле сохранены в корректном UTF-8.

Визуальные/browser/PWA/manual проверки:
* не запускались по ограничению задачи.

## 95. Микро-итерация рефакторинга: вынесены данные `exerciseLibrary`

Что изменено:
* создан новый runtime-файл `exercise-library.js`;
* из `app.js` удалён блок построения `exerciseLibrary`, чтобы не было дубля данных;
* в `exercise-library.js` перенесён прежний блок построения библиотеки упражнений с тем же global name `const exerciseLibrary`;
* вместе с объявлением перенесены существующие локальные factory helpers `createChestLibraryExercise()`, `createShoulderLibraryExercise()`, `createBackLibraryExercise()`, `createBicepsLibraryExercise()`, `createTricepsLibraryExercise()` и `createLegLibraryExercise()`, потому что текущий `exerciseLibrary` вычислялся через них; данные не разворачивались и не нормализовывались;
* `index.html` подключает `exercise-library.js` после `app-config.js` и до `library-utils.js`;
* `scripts/build.js` копирует `exercise-library.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `exercise-library.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./exercise-library.js`, cache version обновлена `hypertrophy-pwa-v19` -> `hypertrophy-pwa-v20`;
* `test/smoke.test.js` исполняет `exercise-library.js` перед `library-utils.js`, проверяет порядок runtime-скриптов и фиксирует invariant'ы библиотеки;
* `dist/` пересобран через `node scripts/build.js`.

Почему порядок runtime безопасен:
* `library-utils.js` содержит функции, которые читают `exerciseLibrary`, а `app.js` на top-level строит `libraryExerciseOrderById` через `createLibraryExerciseOrderById(exerciseLibrary)`;
* поэтому `exercise-library.js` должен загружаться до `library-utils.js` и `app.js`;
* итоговый порядок: `utils-format.js` -> `app-config.js` -> `exercise-library.js` -> `library-utils.js` -> `ai-export.js` -> `dev-demo.js` -> `app.js`.

Инвентаризация данных до/после:
* total count: 127 -> 127;
* counts по `muscleGroup`: chest 20, biceps 17, triceps 17, back 18, shoulders 30, legs 25 -> совпадают;
* ordered IDs SHA-256: `1592e6bcd9c04d87a47702939d0daac11629a7d7058bad7d69299c6c4b679b56` -> совпадает;
* `JSON.stringify(exerciseLibrary)` SHA-256: `555883b86787cd849bc43e60379bf529355ec9e1b96d6cc217ab202ab0fa6a76` -> совпадает;
* duplicate IDs: нет;
* `selectedExerciseId` из шаблонов: 48 ссылок, 26 уникальных, все найдены в `exerciseLibrary`;
* обязательные поля упражнений: пропусков нет.

Что специально не менялось:
* данные упражнений: ID, названия, поля, порядок, группы, подгруппы, роли, типы движений, приоритеты, повторы, отдых, строки на русском и порядок массивов внутри упражнений;
* `workoutTemplates`, `trainingPrograms`, `selectedExerciseId`, `slotId`, `slotName`, `slotRole`, `plannedSets`;
* `activeCycle`, `workoutState`, `completedWorkouts`;
* localStorage keys, обычный export/import, AI export format/schema/version/prefix/fields;
* dev/demo backup key `hypertrophyPwaDevDemoBackup` и backup/restore semantics;
* filter/sort/replacement behavior, today/workout/library/progress/history behavior;
* guarded `window.__workoutDev`, dev API guard и bootstrap/init.

Проверки:
* `node --check app.js` - пройдено;
* `node --check exercise-library.js` - пройдено;
* `node --check utils-format.js` - пройдено;
* `node --check app-config.js` - пройдено;
* `node --check library-utils.js` - пройдено;
* `node --check ai-export.js` - пройдено;
* `node --check dev-demo.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check server.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 212/212 тестов.

Проверка `dist/`:
* `dist/app.js` побайтно совпадает с `app.js`;
* `dist/exercise-library.js` побайтно совпадает с `exercise-library.js`;
* mojibake-паттерны в `app.js`, `exercise-library.js`, `dist/app.js` и `dist/exercise-library.js` не найдены;
* русские строки библиотеки упражнений сохранены в корректном UTF-8.

Визуальные/browser/PWA/manual проверки:
* не запускались по ограничению задачи.

## 94. Микро-итерация рефакторинга: вынесены безопасные dev/demo state helpers

Что изменено:
* создан новый runtime-файл `dev-demo.js` с безопасными helper-функциями генерации dev/demo state;
* из `app.js` вынесены только dev/demo helpers без прямой записи в storage, DOM, alert/confirm/reload: `getDevDemoDateIso()`, `getDevDemoBaseWeight()`, `getDevDemoWeightStep()`, `getDevDemoWeightForOccurrence()`, `getDevDemoFirstSetReps()`, `getDevDemoRepsProfile()`, `shouldCreateDevDemoShortfall()`, `createDevDemoSets()`, `createDevDemoExerciseSnapshot()`, `createDevDemoCompletedWorkout()` и `createDevDemoState()`;
* в `app.js` оставлены side-effect части dev/demo: `saveDevDemoBackup()`, `getDevDemoBackupSnapshot()`, `setDevDemoFeedback()`, `reloadApplicationStateFromStorage()`, `applyDevDemoState()`, `loadDevDemoCycle()`, `restoreDevDemoBackup()`, render/setup dev demo controls и guarded `window.__workoutDev`;
* `index.html` подключает `dev-demo.js` после `ai-export.js` и до `app.js`;
* `scripts/build.js` копирует `dev-demo.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `dev-demo.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./dev-demo.js`, cache version обновлена `hypertrophy-pwa-v18` -> `hypertrophy-pwa-v19`;
* `test/smoke.test.js` исполняет `dev-demo.js` перед `app.js`, проверяет порядок runtime-скриптов и фиксирует, что dev/demo state helpers вынесены, а side-effect handlers остались в `app.js`;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* ключ `hypertrophyPwaDevDemoBackup`;
* localStorage keys, обычный export/import формат, AI export формат и AI export schema/version/prefix/fields;
* backup/restore semantics dev demo;
* `exerciseLibrary`, ID, названия, поля, порядок, группы, подгруппы, роли, типы движений, приоритеты, повторы и отдых;
* `workoutTemplates`, `trainingPrograms`, `activeCycle`, `workoutState`, `completedWorkouts`;
* фильтрация, сортировка, replacement flow, progress/history, workout screen, today screen и library screen;
* спортивная/гипертрофическая логика;
* guarded `window.__workoutDev`, dev API guard и bootstrap/init.

Сознательно оставлено в `app.js`:
* `saveDevDemoBackup()` и `getDevDemoBackupSnapshot()`, потому что они связаны с localStorage и backup semantics;
* `setDevDemoFeedback()`, `renderDevDemoControls()` и `setupDevDemoEvents()`, потому что они связаны с DOM/UI;
* `reloadApplicationStateFromStorage()` и `applyDevDemoState()`, потому что они мутируют runtime state и storage;
* `loadDevDemoCycle()` и `restoreDevDemoBackup()`, потому что это handlers с confirm, storage side effects, reload и feedback;
* guarded publication `window.__workoutDev`, потому что guard/dev API не должен менять смысл в этой итерации.

Проверки:
* `node --check app.js` - пройдено;
* `node --check utils-format.js` - пройдено;
* `node --check app-config.js` - пройдено;
* `node --check library-utils.js` - пройдено;
* `node --check ai-export.js` - пройдено;
* `node --check dev-demo.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check server.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 210/210 тестов.

Проверка `dist/`:
* `dist/app.js` побайтно совпадает с `app.js`;
* `dist/dev-demo.js` побайтно совпадает с `dev-demo.js`;
* mojibake-паттерны в `app.js`, `dev-demo.js`, `dist/app.js` и `dist/dev-demo.js` не найдены;
* русские строки dev/demo сохранены в корректном UTF-8.

Визуальные/browser/PWA/manual проверки:
* не запускались по ограничению задачи.

## 93. Микро-итерация рефакторинга: вынесены read-only AI export helpers

Что изменено:
* создан новый runtime-файл `ai-export.js` с helper-функциями подготовки read-only JSON-отчёта для ИИ-анализа;
* из `app.js` вынесены только AI export helpers: `createAiAnalysisExportFileName()`, `getAiAnalysisBaseTemplate()`, `getAiAnalysisBaseTemplateExercise()`, `createAiAnalysisMuscleInfo()`, `createAiAnalysisPlanExercise()`, `createAiAnalysisCyclePlan()`, `createAiAnalysisWorkoutAssignmentState()`, `createAiAnalysisPlannedTimeline()`, `createAiAnalysisSetEntry()`, `createAiAnalysisCompletedExercise()`, `createAiAnalysisCompletedWorkoutEntry()`, `createAiAnalysisCompletedTimeline()`, `getAiAnalysisEntryReference()`, `createAiAnalysisExerciseDynamics()`, `getAiAnalysisMuscleBucket()`, `createAiAnalysisMuscleSummary()`, `createAiAnalysisDeviations()`, `getAiAnalysisLimitations()` и `createAiCycleAnalysisExportPayload()`;
* в `app.js` оставлены runtime-обработчик `exportAiCycleAnalysisData()`, общий downloader `downloadJsonPayloadFile()`, обычный export/import, storage, bootstrap и guarded dev API;
* `index.html` подключает `ai-export.js` после `library-utils.js` и до `app.js`;
* `scripts/build.js` копирует `ai-export.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `ai-export.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./ai-export.js`, cache version обновлена `hypertrophy-pwa-v17` -> `hypertrophy-pwa-v18`;
* `test/smoke.test.js` исполняет `ai-export.js` перед `app.js`, проверяет порядок runtime-скриптов и фиксирует, что AI helpers вынесены, а handler остался в `app.js`;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* схема, версия, filename prefix, JSON-структура, поля, значения и сообщение no-cycle для AI export;
* localStorage keys, обычный export/import формат и whitelist пользовательских storage-ключей;
* `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`;
* `activeCycle`, `workoutState`, `completedWorkouts` и логика их сохранения/загрузки;
* спортивная/гипертрофическая логика, plannedSets, повторы, отдых, приоритеты, replacement flow, progress/history, workout screen и library screen;
* `window.__workoutDev`, guard dev API и bootstrap.

Сознательно оставлено в `app.js`:
* `exportAiCycleAnalysisData()`, потому что это не pure helper, а runtime-обработчик с alert и скачиванием файла;
* `downloadJsonPayloadFile()`, потому что это общий DOM/download helper для обычного export и AI export;
* `formatDataExportFilePart()`, потому что он общий для обычного export filename и AI export filename;
* константы AI export, чтобы не менять публичные значения схемы, префикса и no-cycle сообщения.

Проверки:
* `node --check app.js` - пройдено;
* `node --check ai-export.js` - пройдено;
* `node --check utils-format.js` - пройдено;
* `node --check app-config.js` - пройдено;
* `node --check library-utils.js` - пройдено;
* `node --check service-worker.js` - пройдено;
* `node --check server.js` - пройдено;
* `node --check test/smoke.test.js` - пройдено;
* `node scripts/build.js` - пройдено, `dist/` пересобран;
* `node scripts/lint.js` - пройдено;
* `node --test` - пройдено, 209/209 тестов.

Проверка `dist/`:
* `dist/app.js` побайтно совпадает с `app.js`;
* `dist/ai-export.js` побайтно совпадает с `ai-export.js`;
* mojibake-паттерны в `app.js`, `ai-export.js`, `dist/app.js` и `dist/ai-export.js` не найдены;
* русские строки AI export сохранены в корректном UTF-8.

Визуальные/browser/PWA/manual проверки:
* не запускались по ограничению задачи.

## 92. Проверена и восстановлена синхронизация `dist/app.js` после cleanup

Что изменено:
* проверено, что исходный `app.js` читается как корректный UTF-8 и не содержит mojibake;
* подтверждено, что до пересборки `dist/app.js` не совпадал с текущим `app.js` по размеру и SHA-256, а также содержал mojibake-строки вместо нормальной кириллицы;
* повторный `node scripts/build.js` пересобрал `dist/`, после чего `dist/app.js` стал байт-в-байт копией текущего `app.js` с корректными русскими строками;
* `scripts/build.js` не менялся: проблема была не в copy/build-логике, а в несинхронизированном состоянии `dist/`.

Что специально не менялось:
* active runtime logic;
* `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`;
* `activeCycle`, `workoutState`, `completedWorkouts`;
* localStorage keys, export/import формат, AI export формат;
* фильтрация, сортировка, replacement flow, progress/history, workout screen, library screen;
* `window.__workoutDev`, guard dev API и bootstrap.

Проверки:
* `node --check app.js` — пройдено;
* `node --check dist/app.js` — пройдено;
* `node --check utils-format.js` — пройдено;
* `node --check app-config.js` — пройдено;
* `node --check library-utils.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 208/208 тестов.

Визуальные/browser-проверки:
* не запускались по ограничению задачи.

## 91. Cleanup после третьей микро-итерации: удалён legacy-комментарий library helpers

Что изменено:
* из `app.js` удалён только неисполняемый legacy-комментарий с прежним дублирующим блоком library helpers, оставшийся после выноса логики в `library-utils.js`;
* активный runtime-код, структура runtime-файлов, порядок `<script>` и test harness не менялись;
* `PROJECT_STATUS.md` обновлён под эту cleanup-итерацию.

Что специально не менялось:
* `library-utils.js`, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`;
* `activeCycle`, `workoutState`, `completedWorkouts`;
* ID упражнений, названия, поля, порядок, группы, подгруппы, роли, типы движений, приоритеты, повторы, отдых, `selectedExerciseId` и связи между шаблонами и библиотекой;
* localStorage keys, export/import формат, AI export формат;
* фильтрация, сортировка, replacement flow, progress/history, workout screen, library screen;
* `window.__workoutDev`, guard dev API и bootstrap.

Проверки:
* `node --check app.js` — пройдено;
* `node --check utils-format.js` — пройдено;
* `node --check app-config.js` — пройдено;
* `node --check library-utils.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено.

Визуальные/browser-проверки:
* не запускались по ограничению задачи.

## 90. Третья микро-итерация рефакторинга: вынесены library utility helpers

Что изменено:
* создан новый runtime-файл `library-utils.js` с нейтральными helper-функциями библиотеки упражнений;
* из активного runtime `app.js` вынесены helper’ы фильтрации, сортировки, валидации, отображаемых тегов библиотеки и безопасного поиска упражнения по id;
* глобальные имена сохранены без переименований: `library-utils.js` подключается после `app-config.js` и перед `app.js`;
* `index.html` теперь подключает `utils-format.js`, затем `app-config.js`, затем `library-utils.js`, затем `app.js`;
* `scripts/build.js` копирует `library-utils.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `library-utils.js` и учитывает связку `library-utils.js` + `app.js` при проверке runtime-логики;
* `service-worker.js` кеширует `./library-utils.js`, версия cache обновлена `hypertrophy-pwa-v16` -> `hypertrophy-pwa-v17`;
* `test/smoke.test.js` исполняет `library-utils.js` перед `app.js` в VM harness и проверяет порядок runtime-скриптов в `index.html`;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* `localStorage`-ключи, export/import формат и AI export формат;
* `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`;
* `activeCycle`, `workoutState`, `completedWorkouts` и логика их загрузки/сохранения;
* спортивная/гипертрофическая логика, `plannedSets`, повторы, отдых, приоритеты, фильтры и смысл сортировки;
* replacement flow, template-slot связи, `selectedExerciseId`, workout screen, progress/history и guarded `window.__workoutDev`.

Сознательно оставлены в `app.js`:
* `toNormalizedStringArray()` и `hasStringIntersection()`, потому что они используются не только библиотекой, но и workout/replacement/AI/export-adjacent логикой;
* `replacementMovementFamilies`, `getReplacementMovementFamily()`, `isMovementPatternCompatible()` и `sortReplacementCandidatesByPriority()`, потому что это чувствительная логика замен;
* `getTemplateExerciseById()`, `isSlotExercise()` и `isLibraryExerciseAllowedForSlot()`, потому что они завязаны на template/workout slot flow;
* сами каталоги `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, состояние и storage/export/import/bootstrap/dev API.

Проверки:
* `node --check app.js` — пройдено;
* `node --check utils-format.js` — пройдено;
* `node --check app-config.js` — пройдено;
* `node --check library-utils.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 208/208 тестов.

Визуальные/browser-проверки:
* не запускались по ограничению задачи: browser smoke, Playwright, Chrome, Edge, mobile emulator, CDP и ручные визуальные проверки не выполнялись.

## 89. Вторая микро-итерация рефакторинга: вынесены read-only UI/config constants

Что изменено:
* создан новый runtime-файл `app-config.js` с безопасными read-only UI/config constants;
* из `app.js` вынесены `TOPBAR_HERO_IMAGE_BY_SCREEN`, `TOPBAR_HERO_SCREEN_BY_TAB`, `GLOBAL_SCROLL_TOP_BUTTON_ID`, `GLOBAL_SCROLL_TOP_SHOW_OFFSET`, `STRENGTH_PROGRESS_CATEGORY_LABELS`, `libraryAccentLabels`, `libraryCompactAccentLabels` и `libraryMovementLabels`;
* глобальные имена сохранены без переименований: `app-config.js` подключается после `utils-format.js` и перед `app.js`;
* `index.html` теперь подключает `utils-format.js`, затем `app-config.js`, затем `app.js`;
* `scripts/build.js` копирует `app-config.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `app-config.js` как обязательного runtime-файла;
* `service-worker.js` кеширует `./app-config.js`, версия cache обновлена `hypertrophy-pwa-v15` -> `hypertrophy-pwa-v16`;
* `test/smoke.test.js` исполняет `app-config.js` перед `app.js` в VM harness и проверяет порядок runtime-скриптов в `index.html`;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* `localStorage`-ключи, export/import формат и AI export формат;
* `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`;
* `activeCycle`, `workoutState`, `completedWorkouts` и логика их загрузки/сохранения;
* спортивная/гипертрофическая логика, `plannedSets`, формы подходов, замены, история и прогресс;
* `window.__workoutDev`, dev API guard и bootstrap, кроме загрузки вынесенного config-файла перед `app.js`.

Сознательно оставлены в `app.js`:
* `HISTORY_PAGE_SIZE`, `PROGRESS_WINDOW_DAYS`, `PROGRESS_MUSCLE_ATTENTION_DAYS`, `DEV_DEMO_COMPLETED_WORKOUT_COUNT`, потому что они влияют на сценарии истории, прогресса или demo-данных;
* `PROGRESS_MUSCLE_GROUPS`, `STRENGTH_PROGRESS_CATEGORY_ORDER`, `STRENGTH_PROGRESS_SUMMARY_DISPLAY_ORDER`, потому что они участвуют в расчётах/сводках прогресса;
* `libraryFilterOptions`, `librarySubgroupFilterOptions`, потому что они управляют фильтрацией библиотеки, а не только отображаемыми подписями;
* storage/export/import/cycle constants, шаблоны, программы и библиотека упражнений не переносились.

Какие файлы изменены:
* `app-config.js`;
* `app.js`;
* `index.html`;
* `scripts/build.js`;
* `scripts/lint.js`;
* `service-worker.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* `node --check app.js` — пройдено;
* `node --check utils-format.js` — пройдено;
* `node --check app-config.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 208/208 тестов.

Визуальные/browser-проверки:
* не запускались по ограничению задачи: browser smoke, Playwright, Chrome, Edge, mobile emulator, CDP и ручные визуальные проверки не выполнялись.

## 88. Первая микро-итерация рефакторинга: вынесены format/security utils

Что изменено:
* создан новый runtime-файл `utils-format.js` с нейтральными helpers форматирования и escaping;
* из `app.js` вынесены `formatWeight()`, `escapeHtml()`, `escapeAttr()`, `escapeCssIdent()`, `padNumber()`, `formatCompletedWorkoutDate()` и `formatCompletedWorkoutShortDate()`;
* глобальные имена функций сохранены через обычные function declarations и загрузку `utils-format.js` перед `app.js`;
* `index.html` теперь подключает `utils-format.js` перед `app.js`;
* `scripts/build.js` копирует `utils-format.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `utils-format.js` как обязательного runtime-файла;
* `service-worker.js` кеширует `./utils-format.js`, версия cache обновлена `hypertrophy-pwa-v14` -> `hypertrophy-pwa-v15`;
* `test/smoke.test.js` исполняет `utils-format.js` перед `app.js` в VM harness и проверяет порядок runtime-скриптов в `index.html`;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* `localStorage`-ключи, export/import формат и AI export формат;
* `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`;
* `activeCycle`, `workoutState`, `completedWorkouts` и логика их загрузки/сохранения;
* спортивная/гипертрофическая логика, `plannedSets`, формы подходов, замены, история и прогресс;
* `window.__workoutDev`, dev API guard и bootstrap, кроме загрузки вынесенных утилит перед `app.js`.

Сознательно оставлены в `app.js`:
* `getSetCounterText()`, `getPlannedSetsText()`, `getRepCounterText()`, `getWorkoutPlanText()` и `getExerciseCounterText()`, потому что они ближе к доменному тексту тренировки и часть из них зависит от `normalizePlannedSetsValue()` или `calculateWorkoutSummaryV2()`;
* `getStringValue()`, потому что это широко используемый общий helper, а не только format/security utility.

Какие файлы изменены:
* `utils-format.js`;
* `app.js`;
* `index.html`;
* `scripts/build.js`;
* `scripts/lint.js`;
* `service-worker.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* `node --check app.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 208/208 тестов.

Визуальные/browser-проверки:
* не запускались по ограничению задачи: browser smoke, Playwright, Chrome, Edge, mobile emulator, CDP и ручные визуальные проверки не выполнялись.

## 87. Закрыт безусловный production-доступ к window.__workoutDev

Что изменено:
* в `app.js` добавлен helper `isWorkoutDevApiEnabled()`, который разрешает публикацию `window.__workoutDev` только в двух режимах: при явном `?dev=1` и при явном test-harness marker `__WORKOUT_TEST_MODE__`;
* без dev/test guard обычный runtime больше не создаёт `window.__workoutDev`, при этом обычная инициализация приложения остаётся прежней;
* в `test/smoke.test.js` test harness теперь явно выставляет `__WORKOUT_TEST_MODE__`, чтобы существующие node-тесты по-прежнему имели доступ к dev/test API без изменения спортивной логики;
* добавлены smoke-тесты на три режима: test harness без `?dev=1`, ordinary runtime без guard и explicit dev mode с `?dev=1`;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* спортивная/гипертрофическая логика, упражнения, программы, шаблоны, мышцы, объёмы, повторы, отдых, приоритеты и `plannedSets`;
* структура пользовательских данных, формат `localStorage`, экспорт, импорт, backup и история;
* визуальный дизайн, UX, структура экранов, browser/PWA smoke и разбиение `app.js`.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* `node --check app.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 208/208 тестов.

Визуальные/browser-проверки:
* не запускались по ограничению задачи: browser smoke, Playwright, Chrome, Edge и mobile emulator не выполнялись.

## 86. Закрыт риск небезопасных runtime CSS-селекторов

Что изменено:
* в `app.js` добавлен отдельный helper `escapeCssIdent(value)` для безопасной вставки runtime-значений в CSS-селекторы;
* helper использует нативный `CSS.escape`, когда он доступен в браузере, и имеет fallback для Node/test-окружения;
* динамические selector-строки для scroll-to-card сценариев переведены на `escapeCssIdent()`;
* `scrollElementIntoView(selector)` теперь безопасно возвращает `false`, если передан невалидный CSS-селектор и `querySelector` бросает исключение;
* в `test/smoke.test.js` добавлен сценарий с malicious id истории `bad-id"] * bad.id#x`, который проверяет, что runtime id не попадает в selector raw-строкой и scroll выполняется по escaped selector;
* `dist/` пересобран через `node scripts/build.js`.

Какие selector/querySelector места защищены:
* `[data-progress-strength-metric-group-id="${...}"]` при раскрытии группы метрики силового прогресса;
* `[data-progress-strength-card-id="${...}"]` при раскрытии карточки шаблона силового прогресса;
* `[data-progress-strength-card-id="${...}"]` при раскрытии карточки упражнения в силовом прогрессе;
* `[data-history-workout-id="${...}"]` при раскрытии карточки тренировки в истории;
* `[data-exercise-card-id="${...}"]` при раскрытии карточки упражнения в тренировке;
* общий `document.querySelector(...)` внутри `scrollElementIntoView()` защищён от падения на невалидном selector input.

Что специально не менялось:
* `escapeHtml()` и `escapeAttr()` не заменялись и не смешивались с CSS escaping;
* спортивная/гипертрофическая логика, упражнения, шаблоны, `plannedSets`, `activeCycle`, история и пользовательские данные;
* формат `localStorage`, экспорт, импорт, backup и whitelist storage-ключей;
* UX, визуальный дизайн, DOM-структура экранов и PWA/browser smoke-сценарии.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* `node --check app.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 205/205 тестов.

Визуальные/browser-проверки:
* не запускались по ограничению задачи: browser smoke, Playwright, Chrome, Edge и mobile emulator не выполнялись.

## 85. Закрыт риск unsafe HTML attribute injection в строковом рендере

Что изменено:
* в `app.js` добавлен отдельный helper `escapeAttr(value)` для безопасной вставки runtime-значений в HTML-атрибуты;
* значения `data-*` и динамические фрагменты атрибутов в строковом рендере переведены с raw-вставок или текстового `escapeHtml()` на `escapeAttr()`;
* защищены атрибуты в рендерах `Сегодня`, `Тренировка`, `Прогресс`, `История`, `Библиотека`, включая id текущих упражнений, подходов, замен, шаблонов, метрик прогресса и завершённых тренировок;
* в `test/smoke.test.js` добавлен сценарий импорта malicious `completedWorkouts[].id` с кавычками, inline-handler фрагментом и HTML-тегом; тест проверяет, что история отображается, а вредная строка не закрывает атрибут и не создаёт `<img>`, `<script>` или raw inline handler;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* спортивная/гипертрофическая логика, упражнения, программы, шаблоны, мышцы, `plannedSets`, повторы, отдых и приоритеты;
* формат пользовательских данных, whitelist storage-ключей, обычный экспорт/импорт, AI-экспорт и dev/demo backup;
* визуальный дизайн, UX, структура экранов и разбиение `app.js` на модули.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* `node --check app.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check test\smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 204/204 теста.

Визуальные/browser-проверки:
* не запускались по ограничению задачи: browser smoke, Playwright, Chrome, Edge и mobile emulator не выполнялись.

## 84. Добавлен read-only экспорт текущего цикла для ИИ-анализа

Что изменено:
* во вкладке `Меню` добавлена последняя кнопка `Экспорт для ИИ-анализа` на существующих классах `secondary-action-btn menu-nav-btn`, без нового визуального паттерна;
* в `app.js` добавлен отдельный read-only сборщик `createAiCycleAnalysisExportPayload()`, который формирует самодостаточный JSON-отчёт текущего активного цикла: `report`, `cycle`, `cyclePlan`, `plannedTimeline`, `completedTimeline`, `exerciseDynamics`, `muscleSummary`, `deviations`, `notes`, `limitations`;
* AI-отчёт собирается из существующих источников `activeCycle`, `completedWorkouts`, текущих шаблонов и `exerciseLibrary`, а скачивание переиспользует существующую безопасную download-логику;
* если активный цикл не начат, AI-файл не скачивается и показывается понятное сообщение;
* завершённые тренировки в `completedTimeline` сортируются по порядку прохождения цикла, а не по newest-first порядку хранения `completedWorkouts`;
* обычный экспорт/импорт данных приложения не менялся: AI-отчёт не содержит `storageKeys` / `values` и не принимается обычным импортом;
* версия PWA-кэша обновлена `hypertrophy-pwa-v13` → `hypertrophy-pwa-v14`, чтобы установленное приложение получило новые `index.html`, `app.js` и `service-worker.js`;
* `dist/` пересобран через `node scripts/build.js`.

Что специально не менялось:
* `localStorage`-ключи, whitelist пользовательских storage-ключей, формат обычного бэкапа, импорт, восстановление и dev/demo backup;
* спортивная/гипертрофическая логика, расчёты прогресса, `Ориентир`, `Силовой прогресс`, логика завершения тренировки, логика замен упражнений;
* `activeCycle`, `completedWorkouts`, `workoutTemplates`, `plannedSets`, `exerciseLibrary` как источники правды и формат постоянного хранения.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `service-worker.js`;
* `test/smoke.test.js`;
* `README.md`;
* `docs/DATA_STORAGE_AND_BACKUP.md`;
* `docs/MASTER_ARCHITECTURE.md`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* `node --check app.js` — пройдено;
* `node --check test/smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 203/203 тестов.

Визуальные/browser-проверки:
* не запускались по ограничению задачи: Playwright/Chrome/Edge, screenshot-проверки и ручная браузерная проверка не выполнялись.

## 83. Верхний quick details «Силового прогресса» стал компактнее без изменения расчётов

Что изменено:
* `getProgressStrengthQuickDetailRows()` теперь для согласованных метрик `Вес вырос`, `Повторы выросли`, `Без прогресса` и `Без нового прогресса` отдаёт короткий набор строк для верхней быстрой расшифровки: основной summary-ряд, `Лучший` и `Задача`; для `Повторы выросли` используется существующий `repsProgressText` после снятия префикса, без новой формулировки;
* для `Без нового прогресса` быстрый summary показывает текущий прогресс и факт, что лучший профиль сейчас не обновлён, без старых архивных строк `Текущая динамика` и `Предыдущий раз`;
* `Попытка веса не закрепилась` и `Недостаточно данных` не перепридумывались: их источники строк и смысл сохранены, затронут только общий вертикальный layout карточки;
* `renderProgressStrengthMetricQuickDetails()` оставлен в существующей двухступенчатой структуре `метрика → тренировка → упражнения`, но заголовок quick details укорочен до названия выбранной метрики;
* локальные CSS-классы `progress-strength-metric-*` перевели строки упражнения в компактный вертикальный список с лёгким акцентом на summary-строке.

Что специально не менялось:
* спортивные расчёты, метрики, `calculateProgressOverview()`, `calculateProgressStrengthOverview()`, `completedWorkouts`, `activeCycle`, storage, import/export;
* нижняя `Силовая динамика`, её фильтрация, state и внутренняя механика раскрытия;
* источники текстов `categoryLabel`, `weightProgressText`, `repsProgressText`, `bestText`, `taskText`, `startText`, `previousText`, `failedAttemptText`.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.

Проверки:
* `node --check app.js` — пройдено;
* `node --check test/smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 200/200 тестов.

## 82. Нижняя «Силовая динамика» снова открывается как чистый архив без обрезания и залипания

Что изменено:
* для нижнего архивного блока `Силовая динамика` scoped-правкой ослаблена только внешняя оболочка: карточка `.progress-strength-legacy-card` больше не клипует длинное содержимое, а раскрытый `#progress-strength-details-content` больше не зажат жёстким `max-height` generic-аккордеона, поэтому длинный архив и глубокие раскрытия упражнений не упираются в короткий wrapper;
* `toggleProgressStrengthDetails()` теперь при закрытии всего нижнего архива сбрасывает только вложенный UI-state `expandedProgressStrengthTemplateId` и `expandedProgressStrengthExerciseKey`, поэтому повторное открытие всегда начинается с чистого списка тренировок без ранее раскрытых шаблонов и упражнений;
* `test/smoke.test.js` дополнен сценарием `открыть архив → раскрыть тренировку → раскрыть упражнение → свернуть весь архив → открыть снова`, который ловит регрессию по сбросу вложенных раскрытий и отдельно проверяет, что верхние метрики и quick details при этом не затронуты.

Что специально не менялось:
* спортивные расчёты, метрики, `calculateProgressOverview()`, `calculateProgressStrengthOverview()`, `completedWorkouts`, `activeCycle`, storage, import/export;
* верхний `Силовой прогресс`, `activeProgressStrengthMetricId`, quick details и развязка верхних метрик от нижнего архива;
* ключ контекста упражнения `templateId + slotId + selectedExerciseId + orderIndex` и старая внутренняя логика раскрытия шаблонов и упражнений.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.
## 81. Quick details во вкладке «Прогресс» облегчён визуально

Что изменено:
* для блока `Быстрая расшифровка · <метрика>` основным shell-контейнером сохранён `.progress-strength-metric-details`, а промежуточная обёртка `.progress-strength-metric-group` ослаблена до структурного уровня без тяжёлой отдельной карточки;
* список тренировок внутри quick details теперь опирается на основной кликабельный ряд `.progress-strength-metric-row.progress-strength-metric-group-toggle`, поэтому исчез эффект `рамка в рамке`, а внутренняя ширина и отступы стали ближе к остальным блокам вкладки `Прогресс`;
* раскрытая зона `.progress-strength-metric-group-details` выровнена по основной сетке без лишнего внутреннего inset’а, а карточки упражнений `.progress-strength-metric-exercise` переведены в более лёгкий третичный уровень;
* правка выполнена только в `styles.css`, без изменения `app.js`, `index.html`, логики раскрытия, метрик, данных цикла и нижней `Силовой динамики`.

Что специально не менялось:
* `app.js`, `index.html`, state и логика quick details;
* нижняя `Силовая динамика`, спортивные расчёты, storage, импорт/экспорт и тексты карточек упражнений.

Какие файлы изменены:
* `styles.css`;
* `PROJECT_STATUS.md`.

## 80. Верхние метрики отвязаны от нижней «Силовой динамики»

Что изменено:
* `activeProgressStrengthMetricId` ограничен верхним quick details-блоком `Быстрая расшифровка`: выбор метрики по-прежнему управляет только активной верхней кнопкой, списком тренировок и раскрытием релевантных упражнений в верхней расшифровке;
* нижний архив `Силовая динамика` больше не использует выбранную верхнюю метрику для заголовка, фильтрации, авто-раскрытия шаблонов или авто-раскрытия упражнений;
* заголовок нижнего архива стабилизирован и всегда остаётся `Силовая динамика`, а состояние нижних аккордеонов сохраняется независимо от кликов по верхним метрикам;
* smoke-тесты дополнены проверками изоляции: выбор верхней метрики не меняет заголовок, HTML и раскрытое состояние нижнего архива.

Что специально не менялось:
* спортивные расчёты, метрики, derived-аналитика, `completedWorkouts`, `activeCycle`, `localStorage`, импорт/экспорт;
* визуальная чистка quick details, рамки и отступы верхней расшифровки.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.

## 79. UX-унификация аккордеонов во вкладке "Прогресс"

Что изменено:
* в раскрытии `Выполнение цикла` убран внутренний дубль заголовка и счётчика: внутри карточки остались только список тренировок текущего цикла и их прогресс-бары, а отступы поджаты под текущую геометрию приложения;
* быстрая расшифровка метрик в `Силовом прогрессе` приведена к уже существующему паттерну аккордеонов приложения: одновременно раскрыта только одна тренировка выбранной метрики, состояние хранится только в памяти, используются `aria-expanded`, `hidden`, автопрокрутка к открытому блоку и активная золотая подсветка;
* нижний архив `Силовая динамика` сохранён без побочного влияния: его фильтрация и раскрытия по `activeProgressStrengthMetricId` не менялись;
* smoke-тесты вкладки `Прогресс` обновлены под новую UX-логику quick details и отсутствие внутреннего дубля в `Выполнении цикла`.

Что специально не менялось:
* спортивная логика прогресса, расчёты метрик, фильтрация аналитики, `activeCycle`, `completedWorkouts`, `localStorage`, импорт/экспорт;
* тексты карточек упражнений, блок `Детали по мышцам` и нижний блок `Силовая динамика`, кроме проверки отсутствия регресса.

Какие файлы изменены:
* `app.js`;
* `index.html`;
* `styles.css`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.


## 78. Точечная чистка поясняющих надписей во вкладке "Прогресс"

Что изменено:
* во вкладке `Прогресс` убраны лишние служебные подписи под `Выполнением цикла`, верхним блоком `Силовой прогресс`, быстрой расшифровкой метрик и нижним архивом `Силовая динамика`;
* функция `renderProgressStrengthFilterNote()` удалена как больше не используемая: заголовок `Силовая динамика · <метрика>` сохранён, логика фильтрации по `activeProgressStrengthMetricId` не менялась;
* сохранены все оговорённые empty-state тексты: `Начните цикл...`, `Начните активный цикл...`, `Динамика появится после повторного касания упражнений.`, `Нет данных для отображения`, `По выбранной метрике пока нечего показывать.` и `По выбранному фильтру пока нечего показывать.`

Что специально не менялось:
* расчёты прогресса, storage, метрики, спортивная логика, поведение аккордеонов и раскрытие карточек;
* тексты кнопок действий `Скрыть`, `Подробнее`, `Скрыть подробности` и строки блока `Детали по мышцам`.

Какие файлы изменены:
* `app.js`;
* `PROJECT_STATUS.md`.

## 77. Двухшаговая быстрая расшифровка метрик в "Силовом прогрессе"

Что изменено:
* во вкладке `Прогресс` быстрая расшифровка по клику на метрику в блоке `Силовой прогресс` стала двухступенчатой: сначала показывается компактный список тренировок текущего цикла с количеством релевантных упражнений, а упражнения открываются только после второго клика по конкретной тренировке;
* для quick details добавлен отдельный временный UI-state в памяти: он хранит только раскрытую тренировку внутри верхней расшифровки и не пишет ничего в `localStorage`;
* нижний архив `Силовая динамика` сохранён как отдельный блок: он по-прежнему живёт на существующем `activeProgressStrengthMetricId`, а новый state верхней расшифровки на него не влияет;
* в `test/smoke.test.js` обновлены проверки: сначала метрика раскрывает только тренировку и счётчик, затем отдельный клик по тренировке показывает упражнения и при этом не меняет HTML нижнего архива.

Что специально не менялось:
* спортивная логика `вес + повторы`, derived-аналитика, `Ориентир`, `Текущая задача` и текущие тексты карточек упражнений;
* `localStorage`, `completedWorkouts`, `activeCycle`, `workoutTemplates`, `exerciseLibrary`, импорт/экспорт и логика завершения тренировки;
* поведение нижнего блока `Силовая динамика`, кроме подтверждённого отсутствия побочного эффекта от нового верхнего UI-state.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.

## 76. Режим "Текущий блок" ограничен верхним счётчиком выполнения

Что изменено:
* во вкладке `Прогресс` переключатель `За цикл / Текущий блок` теперь влияет только на верхний спидометр и строку `Выполнено`, не затрагивая нижнюю силовую аналитику за цикл;
* знаменатель режима `Текущий блок` больше не завязан на захардкоженное `4`: он берётся из уже существующего порядка шаблонов текущей программы/активного цикла;
* нижние блоки `Силовой прогресс`, быстрая расшифровка метрик и архив `Силовая динамика` снова всегда работают по данным всего текущего цикла, даже если наверху выбран режим `Текущий блок`;
* в smoke-тестах добавлены проверки для блока из `5` тренировок и для сохранения цикловой силовой аналитики в режиме `Текущий блок`;
* версия PWA-кэша обновлена `hypertrophy-pwa-v12` → `hypertrophy-pwa-v13`, чтобы обновлённый `app.js` гарантированно попал в установленное приложение.

Что специально не менялось:
* формат `localStorage`, `completedWorkouts`, `activeCycle`, `workoutTemplates`, `exerciseLibrary`, импорт/экспорт и логика завершения тренировки;
* спортивная модель прогресса и тексты `Текущая задача`;
* логика раскрытия быстрой расшифровки метрик.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `service-worker.js`;
* `PROJECT_STATUS.md`.

## 75. Перестановка архивного блока под мышечные детали

Что изменено:
* во вкладке `Прогресс` изменён только порядок статических карточек ниже верхнего блока `Силовой прогресс`: теперь сначала идёт `Детали по мышцам`, а уже под ним — архивный аккордеон `Силовая динамика`;
* разметка `index.html` переставлена без изменений логики, storage, расчётов, текстов интерфейса и существующих CSS-классов;
* в `README.md` обновлено описание порядка блоков и шагов ручной проверки;
* в `test/smoke.test.js` добавлена явная проверка DOM-порядка `Детали по мышцам` → `Силовая динамика`;
* версия PWA-кэша обновлена `hypertrophy-pwa-v11` → `hypertrophy-pwa-v12`, чтобы перестановка `index.html` гарантированно приехала в установленное приложение.

Что специально не менялось:
* `app.js`, расчёты прогресса, мышечная аналитика, `activeCycle`, `completedWorkouts`, `plannedSets`, export/import и любые пользовательские тексты карточек;
* содержимое и логика блока `Детали по мышцам`;
* содержимое и логика архивного блока `Силовая динамика`.

Какие файлы изменены:
* `index.html`;
* `README.md`;
* `test/smoke.test.js`;
* `service-worker.js`;
* `PROJECT_STATUS.md`.

## 74. Быстрая расшифровка метрик прогресса и скрытый UI-блок контроля мышц

Что изменено:
* во вкладке `Прогресс` под верхним блоком `Силовой прогресс` подключён уже существующий визуальный паттерн `progress-strength-metric-details`: по нажатию на метрику теперь открывается быстрая расшифровка прямо на месте, без автопрыжка в нижний архив;
* быстрая расшифровка строится в формате `метрика → тренировки → упражнения`, без третьего уровня раскрытия у упражнений; для строк используются текущие пользовательские формулировки `Динамика цикла`, `Текущая динамика`, `Старт цикла`, `Предыдущий раз`, `Лучший рабочий профиль`, `Прогресс веса`, `Последняя попытка`, `Прогресс по повторам`, `Текущая задача`;
* добавлен derived-сигнал `Без нового прогресса`: он считается только на лету из уже существующей аналитики упражнения по текущему циклу, не меняет основную категорию `Вес вырос` / `Повторы выросли` и не пишет ничего в storage;
* для `Прогресс веса` добавлена цепочка закреплённых рабочих весов вида `1 повышение · 30 → 32 кг`, если её можно надёжно восстановить из сравнимых рабочих касаний текущего цикла; неудачные попытки веса по-прежнему остаются отдельной строкой `Последняя попытка`;
* словарь метрик в интерфейсе выровнен: `Без явного прогресса` → `Без прогресса`, `Не закрепился` → `Попытка веса не закрепилась`, `Мало данных` → `Недостаточно данных`, `Задача сегодня` → `Текущая задача`;
* отдельная карточка `Контроль мышц` скрыта через `hidden`, но её внутренний расчёт и DOM-элементы оставлены, чтобы не ломать существующую логику и тестовые сценарии;
* блок `Детали по мышцам` не менялся по содержимому и логике;
* версия PWA-кэша обновлена `hypertrophy-pwa-v10` → `hypertrophy-pwa-v11`.

Что специально не менялось:
* спортивная логика `вес + повторы`, `Ориентир`, сравнение по `cycleId + templateId + slotId + selectedExerciseId`, `activeCycle`, `completedWorkouts`, `plannedSets`, библиотека упражнений, завершение тренировки, export/import и формат storage;
* содержимое и расчёт блока `Детали по мышцам`;
* `styles.css` не менялся: для нового блока переиспользованы уже существующие стили и визуальные паттерны приложения.

Какие файлы изменены:
* `app.js`;
* `index.html`;
* `README.md`;
* `service-worker.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.

Проверки:
* `node --check app.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node --check test/smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `197` из `197` тестов;
* браузерные, визуальные и smoke/PWA-проверки не запускались по прямому ограничению задачи.

## 73. Верхний блок «Прогресс» приведён к стилю «Сегодня / Активный цикл»

Что изменено:
* точечно пересобран только верхний визуальный блок вкладки `Прогресс`;
* структура блока приведена к логике карточки `Активный цикл` на вкладке `Сегодня`: компактный ряд `гейдж + краткая информация`, а следующая тренировка вынесена в отдельную плашку ниже;
* гейдж уменьшен до размера, близкого к `today-cycle-visual-gauge` (`160px`, на очень узких экранах `145px`), чтобы он не выталкивал текст за пределы карточки;
* крупные заголовки и «таблетки» в верхнем блоке заменены на более компактные размеры шрифтов и мета-строки в стиле Today visual block;
* удалено десктопное двухколоночное правило для всего hero-блока, которое включалось по ширине окна и ломало мобильную карточку;
* для очень узких экранов добавлен безопасный fallback: гейдж и текст становятся вертикально, чтобы карточка не съезжала;
* версия PWA-кэша обновлена `v7` → `v8`.

Что специально не менялось:
* блоки ниже верхнего монитора (`Текущий блок`, `Силовой прогресс`, раскрывающаяся подробная динамика, контроль мышц) не перерабатывались;
* спортивная логика, `activeCycle`, `completedWorkouts`, `plannedSets`, библиотека упражнений, export/import и история не менялись;
* логика текущего блока из одной ротации, добавленная ранее, не менялась.

Какие файлы изменены:
* `index.html`;
* `styles.css`;
* `service-worker.js`;
* `PROJECT_STATUS.md`.

Проверки:
* `node --check app.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check scripts/build.js` — пройдено;
* `node --check scripts/lint.js` — пройдено;
* `node --check scripts/mobile-pwa-smoke.js` — пройдено;
* `node --check test/smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `196` из `196` тестов;
* `node scripts/mobile-pwa-smoke.js` без `CHROME_PATH` не нашёл Chrome/Edge;
* `CHROME_PATH=/usr/bin/chromium node scripts/mobile-pwa-smoke.js` в контейнере снова упал по `ECONNRESET`, как и раньше. Нужна ручная визуальная проверка в браузере.

## 71. Вкладка «Прогресс» упорядочена в вертикальный монитор без визуального фарша

Что изменено:
* вкладка `Прогресс` переделана из наложенного прототипа в вертикальную структуру из понятных блоков: верхний гейдж, текущий блок, компактный силовой прогресс, подробная силовая динамика, контроль мышц и детали по мышцам;
* верхний блок теперь показывает только главный статус: переключатель `За цикл / Текущий блок`, SVG-гейдж, строку выполненных тренировок, следующую тренировку, программу и мета-информацию;
* режим `Текущий блок` считает строго одну текущую ротацию из 4 тренировок через planned slots и `rotationNumber`, а не последние 4 тренировки и не скользящее окно из прошлой и новой ротации;
* блок `Текущий блок` показывает 4 тренировки именно текущей ротации, счётчик `0/1` или `1/1` по каждой тренировке, progress bar и подсветку следующей тренировки;
* блок `Силовой прогресс` вынесен в отдельную компактную карточку со строками-метриками: `С прогрессом`, `Вес вырос`, `Повторы выросли`, `Не закрепился`, `Без роста`, `Мало данных`;
* по нажатию на силовую метрику открывается отдельная расшифровка по конкретным упражнениям без наложения на верхний гейдж;
* подробная силовая динамика по шаблонам и упражнениям сохранена ниже в раскрывающемся блоке, чтобы не встречать пользователя простынёй данных при входе на экран;
* для PWA обновлена версия кэша `hypertrophy-pwa-v6` → `hypertrophy-pwa-v7`, чтобы изменения интерфейса не застревали в старом кэше.

Что специально не менялось:
* спортивная логика прогрессии, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms`, `plannedSets`, `activeCycle`, `completedWorkouts`, export/import, история и правила замен не менялись;
* внутренние поля с `rotation` не переименовывались, чтобы не ломать модель данных; в интерфейсе используется пользовательское название `Текущий блок`;
* расчёты `weight_up`, `reps_up`, `failed_weight_attempt`, `no_clear_progress`, `insufficient_data` не переписывались — добавлена только компактная витрина уже существующих данных.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `styles.css`;
* `service-worker.js`;
* `PROJECT_STATUS.md`.

Проверки:
* `node --check app.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check scripts/build.js` — пройдено;
* `node --check scripts/lint.js` — пройдено;
* `node --check scripts/mobile-pwa-smoke.js` — пройдено;
* `node --check test/smoke.test.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `196` из `196` тестов;
* `npm run smoke:pwa` без `CHROME_PATH` не стартует, потому что скрипт не находит Chrome/Edge в контейнере;
* `CHROME_PATH=/usr/bin/chromium npm run smoke:pwa` в контейнере падает по `ECONNRESET`, это прежнее ограничение browser smoke в текущей среде, не результат этой правки.

## 70. Smoke-тесты синхронизированы с актуальным Today visual block

Что изменено:
* в `test/smoke.test.js` mock DOM обновлён под текущую разметку блока `Активный цикл`: добавлены `#today-cycle-visual`, `#today-cycle-gauge-container`, `#today-cycle-visual-program-name`, `#today-cycle-visual-meta`, `#today-cycle-visual-completed`, `#today-cycle-visual-planned-label`, `#today-cycle-visual-planned-name`;
* тестовая среда теперь поддерживает `document.createElementNS(...)`, чтобы рабочий SVG-гейдж из `renderTodayCycleCard()` создавался в smoke-тестах так же, как в реальном UI;
* проверки карточки `Активный цикл` переведены со старых скрытых текстовых полей на актуальный visual-блок: проверяются имя программы, строка `N недель · X тренировок`, счётчик `Выполнено: ...` и актуальная подпись/название следующей тренировки;
* старые элементы `#today-cycle-title`, `#today-cycle-program-name`, `#today-cycle-primary`, `#today-cycle-secondary`, `#today-cycle-tertiary` сохранены в тестах только как hidden-совместимость, а не как главный источник UI-проверок;
* в `.gitignore` добавлены исключения `.tmp-ui-capture/` и `.tmp-ui-capture*/` для временных UI/browser capture-папок;
* в `app.js` исправлен один безопасный fallback-текст: битая строка `"РўСЂРµРЅРёСЂРѕРІРєР°"` заменена на `"Тренировка"`.

Что специально не менялось:
* бизнес-логика тренировок, `activeCycle`, `completedWorkouts`, `trainingPrograms`, `workoutTemplates`, `exerciseLibrary`, `plannedSets`, export/import и правила replacement не менялись;
* алгоритм выбора следующей тренировки не менялся;
* browser/PWA/visual smoke не запускался по прямому ограничению задачи.

Какие файлы изменены:
* `test/smoke.test.js`;
* `.gitignore`;
* `app.js` — только текстовый fallback без изменения логики;
* `PROJECT_STATUS.md`.

Проверки:
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `196` из `196` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* визуально вручную ещё стоит проверить реальный Today visual block в браузере: SVG-гейдж, счётчик, planned-state, состояние завершённого цикла и мобильную вёрстку.

## 69. Визуальный SVG-гейдж блока «Активный цикл» на вкладке «Сегодня»

Что изменено:
* в `index.html` внутри карточки «Активный цикл» добавлен скрытый wrapper `#today-cycle-visual` с SVG-гейджем, счётчиком, названием программы, мета-информацией и рамкой «Тренировка по плану»; wrapper показывается только при наличии `activeCycle`;
* старые текстовые элементы (`#today-cycle-primary`, `#today-cycle-secondary`, `#today-cycle-tertiary`) по умолчанию скрыты (`hidden`), так как их роль полностью заменена визуальным блоком; при этом элементы сохранены для обратной совместимости;
* в `app.js` добавлена функция `createTodayCycleGaugeSvg(totalTargetWorkouts, completedCount, workoutsPerRotation)`, которая генерирует полукруглый SVG-гейдж с динамическими засечками; недельные/ротационные маркеры рассчитываются через `workoutsPerRotation` из `getActiveCycleProgress()`;
* функция `renderTodayCycleCard()` обновлена: при наличии `activeCycle` рендерит SVG-гейдж и заполняет визуальные поля данными из `getActiveCycleProgress()`, `getActiveCycleProgramName()`, `getActiveCycleWeekCountLabel()`, `getActiveCycleWorkoutCountLabel()`; при завершённом цикле рамка «Тренировка по плану» показывает «Цикл завершён»; при отсутствии цикла визуальный блок скрыт и работает прежний flow выбора программы / длительности / старта;
* в `styles.css` добавлены scoped-стили `today-cycle-visual-*` для гейджа, информации и рамки; используются существующие CSS-переменные проекта; добавлена поддержка `prefers-reduced-motion`;
* в `service-worker.js` версия кэша обновлена с `v5` на `v6`.

Что специально не менялось:
* кнопки «Открыть тренировку» (`#today-cycle-open-next-btn`) и «Сбросить цикл» (`#today-cycle-reset-btn`) — ID, обработчики, классы и логика не изменены;
* бизнес-логика `activeCycle`, `completedWorkouts`, `trainingPrograms`, `workoutTemplates` не затронута;
* спортивная логика, библиотека упражнений, `plannedSets`, порядок тренировок не изменены;
* моковые/захардкоженные значения из прототипа не перенесены в рабочий код.

Какие файлы изменены:
* `index.html` — добавлен HTML-wrapper визуального блока;
* `app.js` — добавлена `createTodayCycleGaugeSvg()`, обновлена `renderTodayCycleCard()`;
* `styles.css` — добавлены scoped-стили `today-cycle-visual-*`;
* `service-worker.js` — версия кэша `v5` → `v6`;
* `PROJECT_STATUS.md` — запись #69.

Проверки:
* терминальные команды (`node --check`, `node scripts/lint.js`, `node --test`, `node scripts/build.js`) не удалось выполнить из-за системной ошибки доступа (`Access is denied` при открытии NUL); ручная ревизия синтаксиса выполнена визуально по коду;
* визуальная проверка в браузере не выполнялась по требованию пользователя — оставлена для ручной проверки.

## 68. Подсветка `Выбор тренировки` синхронизирована со следующей тренировкой активного цикла

Что изменено:
* в `app.js` список карточек `Выбор тренировки` на экране `Сегодня` теперь выбирает `templateId` для визуальной подсветки через общий приоритет `nextTemplateId || activeWorkoutTemplateId`;
* если активный цикл уже запущен и progress-логика возвращает следующую тренировку по плану, именно она получает существующий selected-state `Выбран` и рамочную подсветку в нижнем списке;
* без активного цикла список сохраняет прежнее поведение ручного выбора тренировки, потому что fallback остаётся на `activeWorkoutTemplateId`;
* в `test/smoke.test.js` добавлены проверки перехода подсветки после сохранения тренировок, сценарий для `Программа 2`, повторный переход после следующего сохранения и отдельная проверка, что без активного цикла ручной выбор работает как раньше.

Что специально не менялось:
* `trainingPrograms`, `Программа 1`, `Программа 2`, `exerciseLibrary`, `plannedSets`, структура хранения `activeCycle`, смысл `completedWorkouts`/history, progress-логика, prestart-selector программы и порядок тренировок;
* browser/mobile visual smoke намеренно не запускался по прямому требованию пользователя.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe`;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `196` из `196` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* browser/mobile visual smoke не запускался, визуальная проверка оставлена пользователю.

## 67. Вторая встроенная тренировочная программа `Программа 2`

Что изменено:
* в `app.js` каталог `trainingPrograms` расширен второй встроенной программой `hypertrophy-program-2` с пользовательским именем `Программа 2`; `Программа 1` и существующая спортивная логика не менялись;
* для `Программа 2` добавлены 4 реальные шаблона с уникальными `template.id`: `program-2-chest-biceps`, `program-2-back-triceps`, `program-2-legs-shoulders`, `program-2-arms-side-delt`;
* все 24 slot-упражнения `Программа 2` ссылаются только на уже существующие `selectedExerciseId` из `exerciseLibrary`; новые упражнения и новые library-метрики не добавлялись;
* во всех 4 тренировках `Программа 2` каждое упражнение получает `plannedSets: 4`, поэтому объём подтверждён как `24 / 24 / 24 / 24`, а полный проход программы составляет `96` плановых подходов;
* встроенный каталог программ теперь собирается из `Программа 1` и `Программа 2`, а fallback-нумерация дополнительных безымянных программ идёт по полному порядку каталога: следующий безымянный элемент получает `Программа 3`, затем `Программа 4` и далее;
* prestart-selector на экране `Сегодня` теперь реально переключает список тренировок между `Программа 1` и `Программа 2`, а старт цикла с `Программа 2` сохраняет корректные `programId/programName`, скрывает selector и после сброса возвращает выбор к `Программа 1`;
* в `test/smoke.test.js` обновлены проверки каталога программ, fallback-нумерации, состава `Программа 2`, объёма `24 / 24 / 24 / 24` и `96`, переключения prestart-списка, старта цикла на `Программа 2` и возврата к `Программа 1`;
* в `README.md` и `docs/MASTER_ARCHITECTURE.md` обновлено описание экрана `Сегодня`: теперь документация явно фиксирует две встроенные программы и зависимость списка шаблонов от выбранной программы.

Что специально не менялось:
* `Программа 1`, `exerciseLibrary`, спортивная логика, упражнения по смыслу, `plannedSets` вне новых шаблонов `Программа 2`, export/import, demo-режим и структура `app.js` на модули;
* browser/mobile visual smoke намеренно не запускался по прямому требованию пользователя.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `README.md`;
* `docs/MASTER_ARCHITECTURE.md`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe`;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `193` из `193` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* browser/mobile visual smoke не запускался, визуальная проверка оставлена пользователю.

## 66. Разделение prestart-label и started-state title в карточке `Активный цикл`

Что изменено:
* в `index.html` внутри карточки `Активный цикл` разнесены два разных UI-слоя: `#today-cycle-title` больше не используется как prestart-подпись `Выбрать цикл`, а отдельный label `Выбрать цикл` теперь находится прямо внутри блока выбора длины цикла над кнопками `6 / 7 / 8 недель`;
* DOM-порядок карточки выровнен под желаемую иерархию: в started-state сначала идёт имя выбранной программы, затем отдельной строкой параметры цикла, а уже после них `Выполнено...` и `Тренировка по плану`;
* в `app.js` для started-state добавлена отдельная UI-сборка строки параметров цикла в формате `N недель · X тренировок`; эта строка живёт только на уровне карточки `Сегодня` и не меняет `activeCycle.name`, `getActiveCycleName()`, `createActiveCycleState()` или `sanitizeActiveCycle()`;
* пользовательский started-state карточки больше не показывает строку вида `Гипертрофия · 6 недель · 24 тренировки`: `Программа 1` остаётся отдельной основной строкой, а `Гипертрофия` не попадает в title карточки;
* компактный dropdown программы, стрелка, accordion-поведение, существующие отступы, радиусы, рамки и золотая подсветка сохранены без ввода нового визуального паттерна;
* в `test/smoke.test.js` обновлены проверки prestart/start-state, порядок label-блоков, сценарии `6 / 7 / 8 недель`, альтернативная mock-программа и отсутствие `Гипертрофия` в UI-title карточки.

Что специально не менялось:
* `activeCycle.name`, `getActiveCycleName()`, `createActiveCycleState()`, `sanitizeActiveCycle()`, storage-данные цикла, история completed workouts, progress по смыслу, спортивная логика, упражнения, `plannedSets`, export/import и demo-режим не менялись;
* selector программы остался в существующем визуальном стиле приложения и не получил новый отдельный дизайн.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `test/smoke.test.js`;
* `docs/MASTER_ARCHITECTURE.md`;
* `PROJECT_STATUS.md`.

Проверки:
* актуальный сводный прогон по текущему состоянию зафиксирован в разделе `67`.

## 65. Выбор тренировочной программы до старта цикла

Что изменено:
* в `index.html` карточка `Активный цикл` на экране `Сегодня` получила компактный блок `Выбрать программу` с раскрывающимся списком в том же визуальном стиле приложения; отдельно добавлена строка для имени уже запущенной программы и id для динамического счётчика шаблонов в карточке `Выбор тренировки`;
* в `styles.css` добавлены стили для компактного selector/accordion программы: кнопка выбора, список вариантов, активное золотое состояние, стрелка раскрытия и спокойная анимация в общей логике существующих аккордеонов;
* в `app.js` добавлено только in-memory prestart-состояние выбора программы без нового `localStorage`-ключа: до старта можно выбрать программу, после старта selector скрывается, при сбросе цикла и при refresh без активного цикла выбор возвращается к дефолтной программе;
* `startActiveCycle()` теперь стартует цикл с текущей выбранной программой, а карточка `Сегодня` после старта компактно показывает имя программы, сохраняя существующую структуру started-state без крупной перестройки;
* список тренировок и бейдж `N шаблонов` на `Сегодня` теперь берутся из текущей выбранной программы, поэтому UI уже готов к будущим программам на `3 / 4 / 5` тренировок в ротации;
* в `test/smoke.test.js` расширен mock DOM под новый selector и добавлен отдельный smoke-сценарий: выбор программы работает только до старта, корректно сочетается с длиной цикла, после старта скрывается, а после сброса возвращается к дефолту;
* после `node scripts/build.js` обновлён `dist/*`.

Что специально не менялось:
* спортивная логика, библиотека упражнений, текущие 4 тренировки, `plannedSets`, история, export/import и demo-режим;
* структура данных `activeCycle` и `completedWorkouts` по смыслу не переписывалась; использована уже подготовленная program-aware модель.

Изменённые файлы:
* `index.html`
* `styles.css`
* `app.js`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`
* `dist/*` после сборки

Проверки после изменения:
* системный `node` в окружении недоступен, поэтому все проверки запущены через bundled Node `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe`;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `187` из `187` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/mobile-pwa-smoke.js` — пройдено, mobile/PWA smoke passed, viewport `390x844 @3`, service worker cache `hypertrophy-pwa-v5`.

## 64. Внутренний program-aware слой для выбора и открытия шаблонов тренировки

Что изменено:
* в `app.js` текущий каталог тренировочных шаблонов для вкладок `Сегодня` и `Тренировка` переведён на внутреннюю привязку к программе активного цикла: если `activeCycle` запущен с `programId`, выбор шаблонов теперь идёт из этой программы, а не из глобального дефолтного каталога;
* добавлены helper-функции для текущего program-aware контекста тренировки: определение текущей программы для workout-flow, список её шаблонов, fallback на первый допустимый шаблон и строгий поиск шаблона только внутри текущей программы;
* `activeWorkoutTemplateId` теперь нормализуется относительно программы активного цикла: при старте цикла с другой программой он автоматически переключается на первый допустимый шаблон этой программы, а после `Сбросить цикл` безопасно возвращается к дефолтному каталогу;
* `renderTodayTemplateList()`, `selectWorkoutTemplate()`, `selectTodayWorkoutTemplate()`, `openNextPlannedWorkout()` и `getCycleAwareTemplate()` теперь используют program-aware слой, поэтому нельзя случайно открыть или выбрать шаблон из чужой программы, если активный цикл уже зафиксировал другую программу;
* dev/test helper `getWorkoutTemplates()` тоже переведён на текущий program-aware каталог, чтобы smoke-тесты проверяли фактическое поведение приложения, а не только дефолтный глобальный список.

Что изменено в тестах:
* в `test/smoke.test.js` добавлен тест, что альтернативная test-only программа на `3` шаблона после старта цикла подменяет видимый каталог тренировок и после сброса цикла приложение возвращается к дефолтным `4` шаблонам;
* добавлен тест, что при активном цикле на альтернативной программе нельзя выбрать чужой шаблон из дефолтной программы и что `openNextPlannedWorkout()` использует именно порядок шаблонов активной программы;
* все прежние тесты на дефолтную программу, прогресс, историю, замену упражнений и export/import сохранены и продолжают проходить.

Что специально не менялось:
* пользовательский UI выбора программы по-прежнему не добавлялся;
* реальные новые программы в интерфейс не добавлялись;
* export/import, спортивная логика, библиотека упражнений, `workoutTemplates`, `plannedSets`, история по смыслу и выбор длины цикла `6 / 7 / 8` не менялись по пользовательскому сценарию.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `186` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.

Следующий логичный шаг по этой итерации:
* следующим отдельным шагом уже можно добавлять prestart-выбор программы на экране `Сегодня`, потому что данные цикла, история и внутренний workout-flow теперь понимают `programId` согласованно и без привязки только к одному глобальному каталогу шаблонов.

## 63. `programId` / `programName` в истории завершённых тренировок + legacy-fallback для старых записей

Что изменено:
* в `app.js` записи `completedWorkouts` теперь сохраняют `programId` и `programName` вместе с уже существующими полями `cycleId`, `cycleName`, `templateId`, `templateName` и snapshot упражнений;
* метадата программы теперь попадает в историю и для завершения тренировки внутри активного цикла, и для обычного сохранения тренировки вне цикла через fallback по `templateId` на дефолтную программу;
* `sanitizeCompletedWorkoutSnapshot()` переведён на legacy-safe нормализацию: старые записи без `programId` / `programName` поднимаются как дефолтная программа, а записи с битым или неизвестным `programId` тоже не оставляют смешанное состояние и откатываются на `hypertrophy-default`;
* для внутренней связки шаблонов и программ в helper-слое добавлена карта `templateId -> programId`, чтобы completed-history могла восстанавливать программу по шаблону из единого каталога `trainingPrograms`;
* dev/demo completed-workout snapshot тоже получает `programId` / `programName`, чтобы форма истории оставалась согласованной по модели данных.

Что изменено в тестах:
* в `test/smoke.test.js` расширены проверки сохранения истории: обычная завершённая тренировка и завершённая тренировка внутри активного цикла теперь явно проверяют `programId` / `programName`;
* добавлен отдельный legacy-тест на completed-history с неизвестным `programId`;
* расширен progress-сценарий со старой историей без program-метадаты: теперь он дополнительно подтверждает, что старая запись при загрузке получает корректную дефолтную программу и при этом не ломает подсчёт прогресса цикла.

Что специально не менялось:
* UI выбора программы по-прежнему не добавлялся;
* реальные новые программы в интерфейс не добавлялись;
* export/import, спортивная логика, библиотека упражнений, `workoutTemplates`, `plannedSets`, история по смыслу и выбор длины цикла `6 / 7 / 8` не менялись по поведению.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `184` теста;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.

Следующий логичный шаг по этой итерации:
* сделать внутренний program-aware слой для выбора и открытия шаблонов тренировки: чтобы экран `Сегодня`, открытие тренировки и `activeWorkoutTemplateId` умели работать не только с дефолтным каталогом, а с шаблонами программы, зафиксированной в `activeCycle`, но пока ещё без пользовательского UI выбора программы.

## 62. `programId` / `programName` внутри `activeCycle` + legacy-sanitize для старых данных

Что изменено:
* в `app.js` создание `activeCycle` теперь сохраняет `programId` и `programName` рядом с уже существующими полями цикла, не меняя спортивную логику, шаблоны тренировок и `plannedSets`;
* `sanitizeActiveCycle()` теперь согласованно нормализует программу цикла: если `programId` валидный, сохраняется его собственная метадата, а если в старом или битом storage лежит неизвестный `programId`, цикл безопасно откатывается на дефолтную программу `hypertrophy-default`;
* при fallback на дефолтную программу санитайзер больше не оставляет чужой `programName` из старого storage, чтобы `programId`, `programName`, `templateIds`, `templateSnapshot`, `workoutsPerRotation` и `totalTargetWorkouts` не расходились между собой;
* в `test/smoke.test.js` добавлены и обновлены точечные проверки на сохранение `programId` / `programName` при создании цикла, на открытие legacy-данных без новых полей и на fallback со старого или неизвестного `programId` на дефолтную программу;
* дополнительно восстановлены корректные строковые значения в `app.js` и `test/smoke.test.js`, чтобы smoke-тесты снова проверяли реальный UI и реальные названия цикла/программы.

Что специально не менялось:
* UI выбора программы по-прежнему не добавлялся;
* реальные новые программы в интерфейс не добавлялись;
* export/import, история, demo-режим, библиотека упражнений, `workoutTemplates`, `plannedSets`, спортивная логика и выбор длины цикла `6 / 7 / 8` не менялись по смыслу.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `183` теста;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.

Следующий логичный шаг по этой итерации:
* отдельным небольшим шагом добавить сохранение `programId` / `programName` в историю завершённых тренировок и добрать tests на историю/прогресс, чтобы будущий UI выбора программы уже опирался на полностью согласованную метадату программы по всему жизненному циклу.

## 61. Внутренний каталог `trainingPrograms` и helper-слой без UI выбора программы

Что изменено:
* в `app.js` добавлен внутренний каталог `trainingPrograms` с одной дефолтной программой `hypertrophy-default`, которая оборачивает текущие `4` `workoutTemplates` без изменения их состава;
* добавлен минимальный program-aware helper-слой: `getTrainingPrograms()`, `getTrainingProgramById()`, `getTrainingProgramTemplates()`, `getTrainingProgramWorkoutsPerRotation()` и `getTrainingProgramTemplateIds()`;
* `getWorkoutTemplateById()`, `getActiveCycleTemplates()`, список тренировок на экране `Сегодня`, фильтры истории и test/dev getter `getWorkoutTemplates()` переведены на чтение шаблонов через дефолтную программу, чтобы приложение внутренне меньше зависело от одного глобального каталога;
* в `window.__workoutDev` добавлены test-only helper-методы для чтения каталога программ и временного подключения mock-программ внутри тестов;
* в `test/smoke.test.js` добавлены точечные тесты helper-слоя: проверка дефолтной программы, fallback по неизвестному `programId`, mock-программы на `3` и `5` шаблонов и гарантия, что они не попадают в обычный каталог тренировок интерфейса.

Что специально не менялось:
* UI выбора программы пока не добавлялся;
* `activeCycle` пока не сохраняет `programId` и `programName` — это следующий отдельный шаг;
* реальные новые программы в интерфейс не добавлялись;
* import/export, demo-режим, спортивная логика, библиотека упражнений, состав `workoutTemplates`, `plannedSets` и выбор длины цикла `6 / 7 / 8` не менялись.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `181` тест;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.

## 61. Компактный selector программы в карточке `Активный цикл`

Что изменено:
* в `index.html` и `styles.css` selector программы в карточке `Активный цикл` упрощён до однострочного компактного dropdown без второй строки `4 тренировки`, при этом сам accordion, стрелка и раскрытие сохранены даже когда программа пока одна;
* дефолтное пользовательское имя программы в `app.js` заменено с `Гипертрофия` на `Программа 1`, а fallback-имена для будущих программ теперь назначаются по общему порядку каталога: `Программа 1`, `Программа 2`, `Программа 3`;
* раскрытый список программ тоже стал компактнее: в нём остались только названия программ без вторичной мета-строки про количество тренировок;
* для уже сохранённых `activeCycle` и `completedWorkouts` добавлена безопасная нормализация пользовательского `programName`: legacy-подпись `Гипертрофия` для дефолтной программы теперь автоматически показывается как `Программа 1`, чтобы после старта цикла и в истории не возникал смешанный UI;
* внутреннее имя цикла `Гипертрофия · N ротаций` и UI-title цикла не переименовывались в этой задаче: нейтральная нумерация касается именно пользовательского имени программы;
* в `test/smoke.test.js` обновлены ожидания по selector, `programName` и legacy-fallback, а также добавлен отдельный тест на будущую нумерацию программ по полному порядку каталога.

Что специально не менялось:
* механика выбора программы, выбор длины цикла `6 / 7 / 8 недель`, спортивная логика, упражнения, `plannedSets`, история по смыслу, export/import, demo-режим и структура `app.js` на модули не менялись;
* количество тренировок в ротации, порядок шаблонов и расчёт прогресса цикла не менялись.

Какие файлы изменены:
* `app.js`;
* `index.html`;
* `styles.css`;
* `test/smoke.test.js`;
* `docs/MASTER_ARCHITECTURE.md`;
* `PROJECT_STATUS.md`;

Проверки:
* системный `node` в окружении недоступен, поэтому все проверки выполнены через bundled Node `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe`;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `190` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/mobile-pwa-smoke.js` — пройдено после повторного запуска вне sandbox: headless Chrome открыл приложение с viewport `390x844 @3`, service worker cache `hypertrophy-pwa-v5`, cached assets `10`.

## 60. UI выбора длины цикла 6 / 7 / 8 недель на экране «Сегодня»

Что изменено:
* в `index.html` внутри карточки `Активный цикл` добавлен компактный selector длины цикла `6 недель / 7 недель / 8 недель`, который показывается только до старта цикла;
* карточка `Текущая тренировка` на экране `Сегодня` не удалялась из DOM, но теперь скрывается и до старта, и после старта цикла через текущую логику рендера;
* в `app.js` добавлен локальный prestart-state выбранной длины цикла без отдельного `localStorage`-ключа: по умолчанию активны `6 недель`, выбор `7` или `8` живёт только до старта, а после refresh до старта и после `Сбросить цикл` возвращается к `6`;
* кнопка `Начать цикл` теперь передаёт выбранную длину в `startActiveCycle({ totalRotations })`, не меняя внутреннее поле `activeCycle.name`;
* started-state карточки `Активный цикл` не перестраивался по структуре: сохранены статус, title, строка `Выполнено: X из Y`, `Тренировка по плану`, кнопки `Открыть тренировку` и `Сбросить цикл`; изменён только динамический UI-title;
* UI-title на экране `Сегодня` теперь формируется отдельно от внутреннего имени цикла в формате `Гипертрофия · N недель · X тренировок`;
* добавлено корректное склонение `тренировка / тренировки / тренировок`, чтобы больше не было строк вида `28 тренировки`;
* в `styles.css` selector длины цикла оформлен в существующем визуальном языке приложения через компактные золотые/тёмные pill-кнопки без нового отдельного UI-паттерна;
* в `test/smoke.test.js` обновлены ожидания not-started/start-state и добавлен новый smoke-тест на поведение selector до старта, его скрытие после старта и сброс обратно на `6 недель` после `Сбросить цикл`.

Что специально не менялось:
* `workoutTemplates`, библиотека упражнений, `plannedSets`, спортивная логика, история, export/import, demo-режим, `Ориентир`, `Задача сегодня`, `Силовой прогресс`, окно последних 10 дней и логика внеплановой тренировки не менялись;
* `activeCycle.name` внутри данных остался в формате через `ротации`;
* `app.js` не разделялся на модули.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `styles.css`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому все проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `179` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/mobile-pwa-smoke.js` — пройдено в headless Chrome вне sandbox: `Viewport: 390x844 @3`, горизонтального overflow и проблем PWA-оболочки не обнаружено.

## 59. Согласованная sanitizeActiveCycle и legacy-совместимость для длины цикла

Что изменено:
* в `app.js` санитизация `activeCycle` переведена на согласованный расчёт метрик цикла через общий слой: `totalRotations`, `workoutsPerRotation`, `totalTargetWorkouts` и `name` теперь собираются как связанный набор, а не подставляются независимо друг от друга;
* для старых или неполных данных `localStorage` добавлен безопасный fallback: если в сохранённом цикле нет новых полей длины цикла, приложение поднимает корректное состояние по умолчанию `6 / 24`;
* если в сохранённом цикле есть только `totalTargetWorkouts`, санитизация может восстановить длину цикла из этого значения, когда оно попадает в поддерживаемые варианты `24 / 28 / 32`;
* `workoutsPerRotation` теперь нормализуется от фактического числа шаблонов активного цикла, чтобы `totalTargetWorkouts` и счётчики по шаблонам не расходились;
* `getActiveCycleExpectedTemplateCount()` тоже использует нормализацию допустимой длины цикла, поэтому прогресс по шаблонам и общий progress остаются согласованными;
* в `test/smoke.test.js` добавлены legacy-проверки на старые сохранённые данные: неполный цикл без вычисляемых полей, цикл с устаревшими несогласованными полями для `7` ротаций и цикл, где `8` ротаций восстанавливаются только из `totalTargetWorkouts`.

Что специально не менялось:
* UI выбора длины цикла `6 / 7 / 8` до старта цикла в этой итерации не добавлялся;
* `workoutTemplates`, библиотека упражнений, `plannedSets`, спортивная логика, история, export/import, demo-режим и PWA-логика не менялись;
* отдельные новые storage-ключи и новая логика старта/сброса цикла пока не добавлялись.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `178` тестов;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.


## 58. Внутренняя параметризация длины цикла 6 / 7 / 8 без UI

Что изменено:
* в `app.js` создание активного цикла параметризовано по числу ротаций через `createActiveCycleState(options)` и `startActiveCycle(options)`;
* текущая итерация поддерживает длины `6`, `7` и `8` ротаций как внутренний слой без пользовательского выбора в интерфейсе;
* `totalTargetWorkouts` теперь вычисляется как `totalRotations * workoutsPerRotation`, а не задаётся только жёсткой константой при создании нового цикла;
* название цикла `Гипертрофия · N ротаций` и UI-заголовок `Гипертрофия · X тренировки` теперь вычисляются от выбранной длины цикла;
* дефолтное поведение не изменилось: обычный запуск без параметров по-прежнему создаёт цикл `6 / 24`;
* в `test/smoke.test.js` добавлены минимальные проверки на создание цикла для `6 / 7 / 8`, согласованность `totalRotations / workoutsPerRotation / totalTargetWorkouts` и базовый progress total для `24 / 28 / 32`.

Что специально не менялось:
* UI выбора длины цикла до старта пока не добавлялся;
* `sanitizeActiveCycle` в этой итерации не перерабатывался;
* `workoutTemplates`, библиотека упражнений, `plannedSets`, спортивная логика, история, export/import и demo-режим не менялись;
* новые программы тренировок не добавлялись.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `175` тестов.

## 57. Единый whitelist storage-ключей для экспорта и импорта

Что изменено:
* в `app.js` экспорт и импорт пользовательских данных переведены с ручной схемы из 4 friendly-полей на единый централизованный whitelist пользовательских storage-ключей приложения;
* новый экспорт сохраняет `version`, `exportedAt`, `storageKeys` и `values`, где `values` содержит raw-снимок только пользовательских storage-ключей из общего списка;
* `hypertrophyPwaDevDemoBackup` и другие служебные ключи не входят в whitelist и не попадают в экспорт;
* импорт использует тот же whitelist storage-ключей, что и экспорт, и полностью заменяет только эти ключи;
* если в импортируемом файле какого-то ключа из whitelist нет, импорт не падает: отсутствующий ключ удаляется из `localStorage`, а приложение после перезагрузки поднимает обычное значение по умолчанию;
* сохранена совместимость со старым экспортом предыдущей версии, где данные лежали в `data.currentWorkout / selectedTemplateId / completedWorkouts / activeCycle`;
* `docs/DATA_STORAGE_AND_BACKUP.md` создан как отдельный справочник по пользовательским storage-ключам, запрещённым служебным ключам и правилам сопровождения export/import;
* `AGENTS.md` обновлён короткой ссылкой на новый документ, а `README.md` — кратким пользовательским объяснением меню `Экспорт данных / Импорт данных`;
* `test/smoke.test.js` обновлён проверками нового формата экспорта, исключения dev/demo backup-ключа, совместимости legacy-импорта и сценария отсутствующего ключа в старом экспорте.

Что специально не менялось:
* backup перед импортом не добавлялся;
* merge-импорт не добавлялся;
* кнопка `Отменить последний импорт` не добавлялась;
* спортивная логика, прогресс, история, `Ориентир`, `Задача сегодня`, `Силовой прогресс`, замены упражнений и PWA-логика не менялись;
* визуальная структура `Меню` не менялась, кроме уже существующих кнопок `Экспорт данных` и `Импорт данных`.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `docs/DATA_STORAGE_AND_BACKUP.md`;
* `AGENTS.md`;
* `README.md`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Проверки:
* системный `node` в окружении недоступен, поэтому все проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `173` теста;
* дополнительно прогнан браузерный сценарий export/import на локальном приложении: экспорт текущих данных, проверка отсутствия `hypertrophyPwaDevDemoBackup` в JSON, импорт экспортированного файла с preview/подтверждением, отмена на preview без изменения данных, проверка невалидного файла без изменения данных и импорт старого JSON без одного whitelist-ключа с корректным fallback на значение по умолчанию.

## 56. Импорт пользовательских данных из JSON-экспорта

Что изменено:
* в `index.html` в экран `Меню` добавлен пункт `Импорт данных` рядом с `Экспорт данных` и скрытый `input[type="file"]` для выбора JSON-файла;
* в `app.js` добавлена строгая проверка формата импортируемого файла: принимается только экспорт приложения со структурой верхнего уровня `version`, `exportedAt`, `data`;
* перед применением импорта показывается короткое preview/подтверждение через системный диалог: дата экспорта, наличие текущей тренировки, выбранный шаблон, количество тренировок в истории и наличие активного цикла;
* в подтверждении явно указано, что импорт полностью заменит текущие пользовательские данные и перед импортом рекомендуется сделать экспорт;
* после подтверждения импорт полностью заменяет только пользовательские данные: `currentWorkout`, `selectedTemplateId`, `completedWorkouts`, `activeCycle`;
* после импорта состояние приложения перезагружается из `localStorage`, чтобы вкладки `Сегодня`, `Тренировка`, `История`, `Прогресс` и `Библиотека` сразу увидели восстановленные данные;
* в `test/smoke.test.js` добавлены проверки, что экспорт реально формирует скачиваемый JSON, импорт принимает экспортированный файл, успешно восстанавливает состояние, невалидный файл не меняет текущие данные, а отмена preview ничего не меняет.

Что специально не менялось:
* backup перед импортом не добавлялся;
* merge-импорт не добавлялся;
* кнопка `Отменить последний импорт` не добавлялась;
* спортивная логика, прогресс, история, `Ориентир`, `Задача сегодня`, `Силовой прогресс`, замены упражнений и PWA-логика не менялись;
* статические данные `exerciseLibrary`, `workoutTemplates`, `plannedSets` не импортируются и не экспортируются как пользовательский файл.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Документация:
* обновлён `PROJECT_STATUS.md`;
* `README.md`, `docs/HYPERTROPHY_RULES.md` и `docs/MASTER_ARCHITECTURE.md` не менялись, потому что задача добавила локальный import/export workflow для пользовательских данных без изменения спортивной модели и без изменения архитектуры шаблонов, упражнений или прогресса.

Проверки:
* системный `node` в окружении недоступен, поэтому все проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `171` тест.

## 55. Экспорт пользовательских данных из Меню

Что изменено:
* в `index.html` в экран `Меню` добавлена третья кнопка `Экспорт данных` в том же визуальном стиле, что и `История` / `Библиотека`, без дополнительных поясняющих подписей;
* в `app.js` добавлен точечный helper экспорта JSON со структурой верхнего уровня `version`, `exportedAt` и `data`;
* в `data` экспортируются только пользовательские данные из `localStorage`: `currentWorkout`, `selectedTemplateId`, `completedWorkouts`, `activeCycle`;
* если соответствующего ключа в `localStorage` нет, в экспорт попадает `null`;
* имя файла формируется как `hypertrophy-pwa-export-YYYY-MM-DD-HH-mm-ss.json`, скачивание запускается по нажатию кнопки;
* в `test/smoke.test.js` добавлен минимальный тест на структуру экспортируемого объекта, порядок пунктов меню и отсутствие лишних статических данных в payload.

Что специально не менялось:
* импорт данных не добавлялся;
* спортивная логика, прогресс, история, `Ориентир`, `Задача сегодня`, `Силовой прогресс`, замены упражнений и PWA-логика не менялись;
* `exerciseLibrary`, `workoutTemplates`, `plannedSets`, структура активного цикла и шаблоны тренировок не менялись и не экспортируются как статические данные.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Документация:
* обновлён `PROJECT_STATUS.md`;
* `README.md`, `docs/HYPERTROPHY_RULES.md` и `docs/MASTER_ARCHITECTURE.md` не менялись, потому что задача добавила локальный UI-экшен и export user-data без изменения спортивной модели, структуры тренировок или архитектуры прогресса.

Проверки:
* системный `node` в окружении недоступен, поэтому все проверки выполнены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `166` тестов.

## 54. Реальный mobile/PWA smoke для layout, manifest, service worker и cache

Что изменено:
* добавлен `scripts/mobile-pwa-smoke.js` — отдельный browser-smoke без npm-зависимостей, который поднимает временный локальный сервер, запускает установленный Chrome/Edge в headless-режиме через Chrome DevTools Protocol pipe transport и проверяет приложение на мобильном viewport `390x844`;
* smoke проверяет мобильный layout основных экранов, отсутствие горизонтального overflow, размеры видимых touch-целей, отрисовку hero-изображений, переходы `Меню -> История / Библиотека`, раскрытие `Детали по мышцам`;
* smoke проверяет `manifest.webmanifest`, регистрацию service worker, наличие ожидаемого cache `CACHE_NAME`, попадание всех `CORE_ASSETS` в Cache Storage и удаление заранее созданного старого smoke-cache при `activate`;
* в `package.json` добавлена команда `npm run smoke:pwa`;
* в `test/smoke.test.js` добавлена проверка, что команда и smoke-скрипт остаются в проекте;
* `README.md` обновлён списком команд.

Какие файлы изменены:
* `scripts/mobile-pwa-smoke.js`;
* `package.json`;
* `test/smoke.test.js`;
* `README.md`;
* `.gitignore`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* `app.js`, `styles.css`, `index.html`, `service-worker.js`, `manifest.webmanifest`, библиотека упражнений, шаблоны тренировок, `plannedSets`, `activeCycle`, история, форма подхода, `Ориентир`, `Задача сегодня` и `Силовой прогресс`;
* спортивная логика, расчёты, данные и пользовательский `localStorage`.

Документация:
* обновлены `PROJECT_STATUS.md` и `README.md`;
* `docs/HYPERTROPHY_RULES.md` и `docs/MASTER_ARCHITECTURE.md` не менялись, потому что задача добавила инфраструктурную проверку, а не изменила спортивную модель, архитектуру данных или интерфейс приложения.

Проверки:
* `node --check app.js` — пройдено через bundled Node;
* `node --check scripts/mobile-pwa-smoke.js` — пройдено через bundled Node;
* `node scripts/mobile-pwa-smoke.js` — пройдено в реальном headless Chrome вне sandbox: viewport `390x844 @3`, service worker cache `hypertrophy-pwa-v5`, cached assets `10`;
* `node scripts/build.js` — пройдено через bundled Node;
* `node scripts/lint.js` — пройдено через bundled Node;
* `node --test` — пройдено через bundled Node, `165` тестов.

## 53. Фикс очереди следующей плановой тренировки в активном цикле

Что изменено:
* в `app.js` расчёт следующей тренировки активного цикла переведён с модели `первый шаблон с недобором` на модель `первый незакрытый слот` в существующем порядке `workoutTemplates / templateSnapshot`;
* завершённая тренировка теперь закрывает слот цикла по очереди, а внеплановая тренировка засчитывается в ближайший незакрытый слот того же `templateId` без переписывания текущих предупреждений и подтверждений;
* если все слоты выбранного шаблона уже закрыты, тренировка по-прежнему сохраняется в историю, но больше не увеличивает прогресс цикла сверх плана;
* `test/smoke.test.js` обновлён проверками для последовательности `1 -> 2 -> 3 -> 4 -> 1`, внепланового зачёта в будущий слот и защиты от переполнения плана;
* `README.md` синхронизирован с актуальной slot-based логикой следующей плановой тренировки.

Какие файлы изменены:
* `app.js`;
* `test/smoke.test.js`;
* `README.md`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* названия тренировок, упражнений, мышечных групп, `template.id`, `template.name` и порядок карточек во вкладке `Сегодня`;
* календарная логика, окно последних 10 дней, старт/сброс цикла, хранение истории, `Ориентир`, `Задача сегодня`, `Силовой прогресс`, якоря цикла, сравнение веса/повторов, накопленные приросты и маркер `вес не закрепился`.

## 52. Синхронизация документации с простой моделью учёта

Что изменено:
* документация приведена к текущей модели `вес + повторы`;
* в `README.md`, `docs/HYPERTROPHY_RULES.md`, `docs/CODEX_RULES.md` и `docs/MASTER_ARCHITECTURE.md` убраны или переобозначены противоречивые формулировки, где расширенная модель могла читаться как актуальная;
* зафиксировано, что текущая версия считает прогресс только по весу и повторам, прямой объём — по целевой мышце, а касание мышцы — по минимум одному рабочему подходу в целевом упражнении.

Какие файлы изменены:
* `README.md`;
* `PROJECT_STATUS.md`;
* `docs/CODEX_RULES.md`;
* `docs/HYPERTROPHY_RULES.md`;
* `docs/MASTER_ARCHITECTURE.md`.

Что специально не менялось:
* `app.js`, `styles.css`, `index.html`, `service-worker.js`, `dist/*`, тесты, библиотека упражнений и шаблоны тренировок;
* логика `Ориентир`, `Задача сегодня`, `Силовой прогресс`, якоря цикла, сравнение веса/повторов, накопленные приросты и маркер `вес не закрепился`.

## 46. Hero-изображения в верхнем блоке основных экранов

Что изменено:
* в `index.html` внутрь существующего `header.topbar` добавлен один декоративный слой `.topbar-hero` с `img#topbar-hero-image`; картинка остаётся внутри текущего блока и не создаёт отдельный баннер;
* в `styles.css` `topbar` получил только безопасные технические свойства `position: relative`, `overflow: hidden` и `isolation: isolate`, а текстовый контейнер поднят выше изображения через `z-index`;
* в `styles.css` добавлен общий контейнер `.topbar-hero` с абсолютным позиционированием справа, `pointer-events: none`, `object-fit: contain` и маской по левому краю, чтобы картинка не заходила на текст;
* в `styles.css` заданы индивидуальные CSS-переменные выравнивания:
  `today` — `scale: 1.04`, `translateX: 10px`, `translateY: 6px`;
  `workout` — `scale: 0.98`, `translateX: 16px`, `translateY: 4px`;
  `progress` — `scale: 1`, `translateX: 14px`, `translateY: 2px`;
  `menu` — `scale: 0.88`, `translateX: 18px`, `translateY: 2px`;
* в `app.js` добавлено соответствие экранов и hero-изображений через `TOPBAR_HERO_SCREEN_BY_TAB` и `TOPBAR_HERO_IMAGE_BY_SCREEN`, а helper `syncTopbarHero()` переключает картинку и `data-hero-screen` при смене вкладки;
* соответствие экранов задано так: `Сегодня -> today`, `Тренировка -> workout`, `Прогресс -> progress`, `Меню / История / Библиотека -> menu`;
* использованы фактические имена файлов из проекта: `hero-today.png .png`, `hero-workout.png.png`, `hero-progress.png.png`, `hero-menu.png .png`;
* в `service-worker.js` версия кэша повышена до `hypertrophy-pwa-v3`, а все 4 hero-файла добавлены в `CORE_ASSETS`;
* в `scripts/build.js` заменён `fs.cpSync()` для опциональных директорий на ручное рекурсивное копирование через `readdirSync()`, `mkdirSync()` и `copyFileSync()`, потому что bundled Node в этой среде падал с `Access is denied` при копировании `icons/`;
* после сборки `dist/icons/hero/*` успешно появился в `dist`, вместе с обновлёнными `dist/index.html`, `dist/styles.css`, `dist/app.js` и `dist/service-worker.js`.

Какие файлы изменены:
* `index.html`;
* `styles.css`;
* `app.js`;
* `service-worker.js`;
* `scripts/build.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Что специально не менялось:
* высота, padding, margin и border-radius верхнего блока не менялись;
* положение текста слева и сам layout верхнего блока не менялись;
* спортивная логика, библиотека упражнений, шаблоны тренировок, `plannedSets`, `activeCycle`, расчёты прогресса, подходов, касаний и истории, форма подхода и `localStorage` не менялись.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что задача затронула только декоративный UI-слой верхнего блока, кэширование статических hero-ассетов и техническую сборку копирования `icons/`.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, проверки и сборка запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`);
* `dist/icons/hero/*` после сборки присутствует;
* в ручной browser-проверке на мобильной ширине `390x844` высота `topbar` и координаты текста остались неизменными на `Сегодня`, `Тренировка`, `Прогресс`, `Меню`, `История` и `Библиотека`.

## 45. Реальная плавность карточки упражнения во вкладке Тренировка

Что изменено:
* в `app.js` точечно доработан `setActiveExercise()`: обычный клик по `Подробнее / Свернуть` больше не вызывает полный `renderWorkout()`, если карточки упражнений уже присутствуют в DOM;
* рядом добавлен маленький helper `syncWorkoutExerciseCardDomState()`, который локально переключает состояние существующих карточек: `.workout-exercise-card.is-active`, текст кнопки `Подробнее / Свернуть`, `aria-expanded` у `.exercise-select-btn` и визуальный статус `.status-pill`;
* сохранено текущее поведение интерфейса: повторный клик по активной карточке сворачивает её, при открытии другой карточки предыдущая закрывается;
* fallback на полный `renderWorkout()` сохранён для безопасных случаев, когда нужный DOM не найден или когда открыта панель замен `.replacement-panel`, чтобы не ломать механику замен упражнений;
* `styles.css` для этой итерации дополнительно не менялся: ранее добавленная анимация `.workout-exercise-card .exercise-details` начала работать за счёт того, что карточки больше не пересоздаются при обычном переключении.

Какие файлы изменены:
* `app.js`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* спортивная логика, расчёты, данные, подходы, история и `localStorage`;
* логика добавления подходов;
* логика замен упражнений;
* тесты;
* `styles.css`, `index.html` и `service-worker.js`;
* другие аккордеоны, включая `Прогресс` и `Историю`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что задача затронула только локальную механику DOM-переключения карточек во вкладке `Тренировка`.

Последние подтверждённые проверки:
* системный `node` в окружении не использовался, проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 44. Плавное раскрытие карточки упражнения во вкладке Тренировка

Что изменено:
* в `styles.css` добавлена локальная CSS-анимация для `.workout-exercise-card .exercise-details` во вкладке `Тренировка`;
* раскрытие и сворачивание карточки упражнения теперь используют текущие переменные `--accordion-duration` и `--accordion-easing`, без изменения `app.js` и без вмешательства в спортивную логику;
* закрытое состояние больше не использует жёсткое `display: none`: блок деталей остаётся без большого пустого зазора за счёт анимации `max-height`, `margin-top`, `opacity` и `visibility`;
* текущее правило состояний сохранено: золотая подсветка `.workout-exercise-card.is-active` и активный стиль кнопки работают как раньше.

Какие файлы изменены:
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* `app.js`;
* спортивная логика, расчёты, данные и `localStorage`;
* тесты;
* `index.html`;
* `service-worker.js`;
* другие аккордеоны, включая `Прогресс` и `Историю`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что задача затронула только локальную CSS-анимацию карточки упражнения.

Последние подтверждённые проверки:
* системный `node` в окружении не использовался, проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 43. Безопасная плавность верхней карточки Силового прогресса

Что изменено:
* в `app.js` верхняя карточка `Прогресс → Силовой прогресс` переведена на безопасный паттерн с единым источником HTML: `renderProgress()` теперь всегда рендерит `.progress-strength-details` внутри каждой `.progress-strength-template-card`, а в закрытом состоянии блок остаётся в DOM с `hidden`;
* `toggleProgressStrengthTemplate()` больше не пересоздаёт HTML деталей и не использует второй источник разметки: он переключает только UI-состояние текущих карточек через `syncProgressStrengthTemplateDomState()`, синхронизирует вложенные упражнения через уже существующий `syncProgressStrengthExerciseDomState()` и сохраняет fallback на полный `renderProgress()`, если нужный DOM не найден;
* из `app.js` удалён отдельный helper `getProgressStrengthTemplateDetailsHtml()`, чтобы список упражнений верхней карточки больше не имел дублирующего источника разметки;
* в `styles.css` сохранена локальная CSS-анимация только для `.progress-strength-details` верхней карточки с использованием текущего стандарта `--accordion-duration: 500ms` и `--accordion-easing`, без глобального переопределения `[hidden]`;
* в `test/smoke.test.js` обновлён DOM-контракт smoke-тестов: теперь они ожидают, что `.progress-strength-details` остаются в DOM в закрытом состоянии, а раскрытие определяется через `hidden` и `aria-expanded`, без изменения спортивных ожиданий и расчётов.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* спортивная логика, расчёты, данные, `localStorage` и структура данных;
* `index.html`;
* `service-worker.js`;
* `История`, `Детали по мышцам`, вложенные упражнения и другие аккордеоны вне верхней карточки `Силового прогресса`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что задача затронула только безопасную механику UI-раскрытия верхней карточки и соответствующий DOM-контракт тестов.

Последние подтверждённые проверки:
* системный `node` в окружении не использовался, проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 42. Исправлен регресс раскрытия верхней карточки Силового прогресса

Что изменено:
* после ручной проверки выявлен регресс: верхняя карточка `Прогресс → Силовой прогресс` перестала раскрываться после последней попытки добавить ей плавность;
* причина была в новой helper-механике вокруг `toggleProgressStrengthTemplate()`, которая пыталась локально достраивать и раскрывать `.progress-strength-details` без полного `renderProgress()`;
* для быстрого и безопасного восстановления поведения верхняя карточка откатена к прежнему рабочему сценарию: `toggleProgressStrengthTemplate()` снова использует полный `renderProgress()` при раскрытии/сворачивании;
* CSS для `.progress-strength-details` верхней карточки тоже возвращён к простому рабочему виду без новой анимации;
* уже работающая плавность вложенных упражнений в `Силовом прогрессе` и плавность карточек `Истории` сохранены.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* спортивная логика, расчёты, данные, `localStorage` и структура данных;
* тесты;
* `index.html`;
* `service-worker.js`;
* другие аккордеоны вне верхней карточки `Силового прогресса`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что правка затронула только восстановление рабочего UI-поведения верхней карточки.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 41. Плавное раскрытие верхней карточки Силового прогресса

Что изменено:
* в `app.js` точечно доработан `toggleProgressStrengthTemplate()`: обычное раскрытие/сворачивание верхней карточки `Силового прогресса` больше не требует полного `renderProgress()`, если нужный DOM карточки уже существует;
* добавлен маленький helper `syncProgressStrengthTemplateDomState()`, который обновляет только DOM-состояние верхних карточек: `.is-expanded`, текст кнопки и `hidden` у `.progress-strength-details`;
* добавлен helper `getProgressStrengthTemplateDetailsHtml()`, который безопасно достраивает список упражнений только для раскрываемой карточки, чтобы первая анимация тоже была плавной без вмешательства в спортивную логику;
* в `styles.css` добавлена плавность только для `.progress-strength-details` верхней карточки с использованием `--accordion-duration` и `--accordion-easing`;
* уже работающая плавность вложенных упражнений внутри `Силового прогресса`, `Деталей по мышцам` и карточек `Истории` сохранена без изменения.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* спортивная логика, расчёты, данные, `localStorage` и структура данных;
* тесты;
* `index.html`;
* `service-worker.js`;
* другие аккордеоны вне верхней карточки `Силового прогресса`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что правка затронула только UI-переключение и CSS-анимацию одной зоны `Прогресса`.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 40. Детерминированные DOM-тесты Прогресса по дате

Что изменено:
* в `test/smoke.test.js` добавлен маленький тестовый helper для фиксированной даты, который подменяет `Date` только внутри sandbox-контекста `bootApp()` по опции `now`;
* два падавших DOM-теста `Прогресса` теперь запускаются с фиксированным временем `2026-06-08T12:00:00.000Z`, чтобы экран `Прогресс` рендерился с детерминированным значением "сегодня";
* ожидание `Покрытие по плану` в тестах сохранено без изменения, потому что проблема была не в логике приложения, а в зависимости DOM-тестов от текущей календарной даты окружения;
* дата вне этих тестов не фиксируется, поэтому остальные проверки продолжают работать в обычном режиме.

Какие файлы изменены:
* `test/smoke.test.js`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* `app.js`;
* спортивная логика, расчёты Прогресса и поведение приложения;
* `styles.css`;
* `index.html`;
* `service-worker.js`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что исправление затронуло только тестовую инфраструктуру.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 39. Плавное раскрытие карточек Истории

Что изменено:
* в `app.js` точечно доработан `toggleHistoryWorkoutDetails()`: обычное раскрытие/сворачивание карточки завершённой тренировки больше не пересоздаёт весь экран `История`, если нужный DOM уже существует;
* рядом добавлен маленький helper `syncHistoryWorkoutDomState()`, который обновляет только текущие DOM-состояния карточек `Истории`: `.history-card.is-expanded`, `aria-expanded`, текст кнопки, `hidden` и локальное открытие/закрытие `.history-details`;
* для отсутствующего DOM деталей helper безопасно достраивает только блок `.history-details` текущей карточки без изменения спортивной логики, данных и `localStorage`;
* в `styles.css` добавлена плавность только для `.history-details` с использованием текущих переменных `--accordion-duration` и `--accordion-easing`;
* стандарт анимации для карточек `Истории` использует текущую длительность `500ms`;
* fallback на полный `renderHistory()` сохранён только для случая, если нужный DOM карточки не найден.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* спортивная логика, расчёты, данные, история завершённых тренировок, `localStorage` и структура данных;
* тесты;
* `index.html`;
* `service-worker.js`;
* другие аккордеоны, включая `Прогресс → Силовой прогресс`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что правка затронула только локальное DOM-переключение и CSS-анимацию карточек `Истории`.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — не пройдено: `162` из `164`, упали две существующие проверки в `Прогрессе` с ожиданием `Покрытие по плану` вместо фактического `Требует внимания:` на текущей дате;
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 38. Реальная плавность вложенного упражнения в Силовом прогрессе

Что изменено:
* стандарт плавных аккордеонов в `styles.css` изменён с `400ms` на `500ms` через переменную `--accordion-duration`;
* в `app.js` точечно изменён `toggleProgressStrengthExercise()`: обычное открытие/закрытие вложенного упражнения в `Силовом прогрессе` больше не пересоздаёт весь экран `Прогресс` через полный `renderProgress()`;
* добавлен маленький helper `syncProgressStrengthExerciseDomState()`, который обновляет уже отрисованные DOM-элементы упражнения: `.is-expanded`, `aria-expanded`, текст кнопки и `hidden` у `.progress-strength-exercise-details`;
* сохранено правило, что одновременно раскрыто максимум одно упражнение внутри раскрытой тренировки;
* сохранена автопрокрутка к раскрытому упражнению;
* fallback на `renderProgress()` оставлен только для случая, если нужные DOM-элементы не найдены.

Какие файлы изменены:
* `app.js`;
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* спортивная логика, расчёты прогресса, данные, история, упражнения, циклы, `localStorage`, шаблоны тренировок и структура данных;
* тесты;
* `index.html`;
* `service-worker.js`;
* верхняя карточка `Силового прогресса`, `История`, панель замен, карточки `Тренировки` и `Библиотека`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что правка затронула только визуальное переключение уже существующих DOM-элементов и общий CSS-стандарт длительности аккордеонов.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 37. Первая безопасная волна плавных аккордеонов в Прогрессе

Что изменено:
* в `styles.css` добавлена первая CSS-only волна плавного раскрытия/сворачивания аккордеонов с общей длительностью `400ms`;
* добавлены переменные `--accordion-duration: 400ms;` и `--accordion-easing: cubic-bezier(0.22, 1, 0.36, 1);`;
* плавность применена только к двум разрешённым зонам во вкладке `Прогресс`:
  `Детали по мышцам` через `.progress-window-content` и связанную кнопку `.progress-window-toggle`;
  деталям упражнения внутри `Силового прогресса` через `.progress-strength-exercise-details`, `.progress-strength-exercise-block` и `.progress-strength-exercise-toggle-btn`;
* активная золотая подсветка раскрытых состояний сохранена как раньше, без изменения логики переключения.

Какие файлы изменены:
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* `app.js`;
* `index.html`;
* `service-worker.js`;
* тесты;
* спортивная логика, расчёты, данные, циклы, прогресс, история, упражнения, замены и структура данных;
* функции раскрытия/сворачивания и логика рендера;
* другие аккордеоны вне двух разрешённых блоков в `Прогрессе`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* остальные документы не менялись, потому что итерация затронула только CSS-анимацию двух UI-блоков.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 36. CSS-only правка визуальной логики закрытых и раскрытых кнопок

Что изменено:
* в `styles.css` доведена до единого правила визуальная логика кнопок раскрытия без изменения `app.js` и разметки;
* закрытая кнопка `Подробнее` в `Истории` больше не выглядит золотой активной по умолчанию: для неё возвращён нейтральный стиль закрытого состояния;
* золотой активный стиль для `Истории` теперь применяется только внутри `.history-card.is-expanded`, когда карточка действительно раскрыта;
* сохранена текущая CSS-only логика активных состояний для `Тренировки`, блока `Детали по мышцам` и `Силового прогресса`, где золото означает именно раскрытое состояние;
* спортивная логика, данные, история, прогресс, циклы и поведение раскрытия/сворачивания не менялись.

Какие файлы изменены:
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* `app.js`;
* `index.html`;
* спортивная логика, расчёты, данные, циклы, прогресс, история, упражнения, замены и структура данных;
* тесты;
* `service-worker.js`;
* поведение раскрываемых блоков.

Документация:
* обновлён `PROJECT_STATUS.md`;
* остальные документы не менялись, потому что итерация затронула только визуальную CSS-логику состояний.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 35. Исправлена единая визуальная логика закрытых и раскрытых блоков

Что изменено:
* в `styles.css` выровнена визуальная логика состояний для раскрываемых блоков во вкладке `Прогресс`;
* для блока `Детали по мышцам` закрытая кнопка `Развернуть` теперь выглядит нейтрально, без золотого активного акцента, а при раскрытии золотой акцент получают и сам контейнер, и кнопка;
* для верхних карточек в блоке `Силовой прогресс` раскрытое состояние теперь подчёркивается золотой рамкой/мягким свечением у всей карточки, а кнопка внутри раскрытого состояния получает активный золотой стиль;
* для вложенных упражнений в `Силовом прогрессе` активный стиль кнопки открытия/скрытия синхронизирован с уже существующим раскрытым состоянием карточки упражнения;
* изменение выполнено только на уровне CSS-состояний через существующие классы `.is-expanded` и `aria-expanded`, без изменения поведения интерфейса.

Какие файлы изменены:
* `styles.css`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* `app.js`;
* логика приложения, расчёты, данные, циклы, прогресс, история, упражнения, замены и структура данных;
* тесты;
* `service-worker.js`;
* поведение раскрытия и сворачивания блоков.

Документация:
* обновлён `PROJECT_STATUS.md`;
* другие документы не менялись, потому что итерация затронула только визуальную консистентность состояний.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 34. Тёмная премиальная дизайн-итерация всей темы приложения

Что изменено:
* обновлён общий визуальный стиль приложения через `styles.css` без изменения логики: введена системная тёмно-золотая тема с графитовым фоном, золотыми акцентами, более читаемыми карточками, заметными рамками и аккуратными кнопками;
* тема собрана через общие CSS-переменные и общие состояния компонентов, чтобы единообразно перекрасить `body`, `app-shell`, `topbar`, карточки, плашки статусов, кнопки, поля ввода, модальные окна, нижнюю навигацию и активные состояния;
* улучшена визуальная читаемость на мобильной ширине: сохранены комфортные размеры текста, отступы, контраст текста и видимые границы элементов;
* добавлены безопасные состояния `hover` / `active` / `focus-visible` только через `border-color`, `background`, `box-shadow`, `transform` и `opacity`;
* раскрытие и сворачивание блоков, логика вкладок, тренировки, прогресса, истории и данных не менялись.

Что специально не менялось:
* `app.js`;
* спортивная логика, расчёты, циклы, история, упражнения, замены и структура данных;
* тесты;
* `service-worker.js`;
* поведение аккордеонов и их логика раскрытия.

Документация:
* обновлён `PROJECT_STATUS.md`;
* `README.md`, `docs/HYPERTROPHY_RULES.md` и `docs/MASTER_ARCHITECTURE.md` не менялись, потому что эта итерация затронула только визуальную тему без изменения поведения приложения.

Последние подтверждённые проверки:
* системный `node` в окружении недоступен, поэтому проверки запускались через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 33. Визуальная правка вкладки "Меню" и кнопки раскрытия упражнения

Что изменено:
* во вкладке `Меню` убран дублирующий внутренний заголовок `Меню` внутри карточки, поэтому экран больше не повторяет один и тот же заголовок дважды;
* во вкладке `Тренировка` подписи `Подробнее` / `Свернуть` внутри карточки упражнения оформлены как спокойная вторичная кнопка через `.exercise-toggle-btn`, а не как простой текст;
* это только визуальная UI-правка: поведение раскрытия карточки упражнения, переходы из `Меню`, автопрокрутка и остальная логика остались прежними.

Что специально не менялось:
* спортивная логика;
* расчёты прогресса;
* данные, шаблоны и библиотека упражнений;
* вкладки и логика аккордеонов;
* `localStorage` и структура данных;
* кнопка `Добавить подход`.

Документация:
* обновлён `PROJECT_STATUS.md`;
* `README.md` и `docs/HYPERTROPHY_RULES.md` не менялись, потому что их текущее описание после этой правки остаётся актуальным.

Последние подтверждённые проверки:
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 32. Точечная чистка интерфейсного текста

Что изменено:
* в `topbar` удалена верхняя подпись `Локальный дневник тренировок на гипертрофию`;
* на экране `Сегодня` удалена подпись под блоком `Выбор тренировки`;
* на экране `Меню` удалено пояснение `Здесь собраны дополнительные разделы приложения.`;
* на экране `Библиотека` удалена подпись `Подборка тестовых упражнений по мышечным группам.`;
* внизу экрана `Библиотека` полностью удалён блок `Что дальше` вместе с пунктами `История тренировок`, `Реальный прогресс`, `Экспорт данных`;
* во вкладке `Тренировка` длинный текст раскрытия карточки упражнения заменён на короткие подписи `Подробнее` и `Свернуть`.

Что специально не менялось:
* спортивная логика;
* расчёты прогресса;
* данные библиотеки и шаблонов;
* вкладки, аккордеоны и автопрокрутка;
* `localStorage`-ключи и структура данных.

Документация:
* обновлён `README.md` под текущее раскрытие карточек упражнения через `Подробнее` / `Свернуть`;
* `docs/HYPERTROPHY_RULES.md` и `docs/MASTER_ARCHITECTURE.md` не менялись, потому что их описания после этой правки не устарели.

Последние подтверждённые проверки:
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`164` из `164`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 31. Улучшена читаемость заголовков карточек в "Силовом прогрессе"

Что изменено:
* у карточек тренировок в блоке `Силовой прогресс` усилен общий заголовок тренировки через `.progress-strength-template-title`;
* заголовок стал чуть крупнее и заметно жирнее, при этом общий стиль и мобильная вёрстка сохранены;
* изменено только визуальное оформление, без правок спортивной логики, расчётов, данных, аккордеонов и кнопок.

Что считать актуальной версией проекта для этой правки:
* логика приложения, расчёты прогресса, данные и внутренние аккордеоны не менялись;
* правка затронула только читаемость заголовка карточки тренировки в `Силовом прогрессе`.

Последние подтверждённые проверки:
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`163` из `163`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`).

## 0. Актуальное состояние

Это мобильное PWA-приложение для локального учёта тренировок на гипертрофию. Приложение работает как фронтенд/PWA без backend, а пользовательские данные хранятся локально через `localStorage`.

Актуальная структура интерфейса:

* 4 основные вкладки нижней навигации: `Сегодня`, `Тренировка`, `Прогресс`, `Меню`;
* `История` и `Библиотека` открываются через `Меню`;
* текущая тренировка, `completedWorkouts`, активный цикл и шаблонные снимки цикла хранятся локально;
* форма подхода использует только `вес` и `повторы`.

Актуальная техническая структура runtime:

* `utils-format.js` и `app-config.js` — format/security helpers и config;
* `exercise-library.js` и `training-programs.js` — data sources;
* `active-cycle-utils.js`, `library-utils.js`, `history-utils.js`, `workout-state-utils.js` — pure/read-only helpers;
* `progress-analytics.js`, `reference-analytics.js`, `active-cycle-analytics.js`, `ai-export.js` — read-only analytics/derived data;
* `dev-demo.js` — pure dev/demo helpers;
* `app.js` — orchestration, UI/render, state mutation, storage, bootstrap и guarded test/dev API.

Что считать актуальными инфраструктурными правилами:

* проект не переходит на ES modules;
* runtime order через `<script defer>` критичен;
* global names сохраняются;
* `scripts/build.js` остаётся destructive build-командой;
* для read-only проверки синхронизации source/dist используется `node scripts/check-dist.js`;
* `AUDIT_REPORT.md` — исторический документ, не актуальная карта проекта без сверки с кодом.

Что подтверждено по текущему коду и smoke-тестам:

* `История` и `Библиотека` открываются через `Меню`;
* вкладка `Прогресс` рабочая и больше не является заглушкой;
* блок `Силовой прогресс` работает как аккордеон по тренировкам;
* в свёрнутых карточках `Силового прогресса` показываются только ненулевые категории в UI-порядке: `Вес вырос`, `Повторы выросли`, `Попытка веса не закрепилась`, `Без явного прогресса`, `Недостаточно данных`;
* после раскрытия тренировки в `Силовом прогрессе` сначала показывается только список упражнений, а подробности открываются отдельной кнопкой `Подробнее`;
* внутри одной раскрытой тренировки одновременно может быть раскрыто максимум одно упражнение;
* главный статус в `Силовом прогрессе` теперь сохраняет уже закреплённый рост рабочего веса или повторов и не даёт последней `heavy`-попытке большего веса перебивать такой прогресс;
* в подробностях упражнения подпись `Категория` заменена на `Динамика цикла`, а неудачная последняя попытка при необходимости показывается отдельной строкой `Последняя попытка`;
* блок `Ориентир` по смыслу не менялся: он по-прежнему строит `Задачу сегодня` по последней попытке в том же контексте упражнения;
* состояние раскрытия аккордеонов не сохраняется в `localStorage`;
* блок `Детали по мышцам` упрощён и показывает только последнее касание мышцы;
* форма подхода использует только `вес` и `повторы`;
* шаблоны тренировок, текущая тренировка, история завершённых тренировок и `activeCycle` сохраняются через `localStorage`;
* диапазоны повторений в библиотеке уже актуализированы;
* рабочий код приложения и smoke-тесты отражают актуальную логику `Силового прогресса`, где закреплённый рост не перебивается последней неудачной `heavy`-попыткой большего веса.

Что считать актуальной версией проекта для документации:

* 4 основные вкладки в нижней навигации;
* `История` и `Библиотека` через `Меню`;
* рабочий `Прогресс`;
* аккордеон `Силовой прогресс`;
* внутренний аккордеон упражнений в `Силовом прогрессе`;
* скрытие нулевых категорий в свёрнутых карточках `Силового прогресса`;
* скорректированный главный статус `Силового прогресса`, где последняя неудачная попытка большего веса не перебивает уже закреплённый рост рабочего веса или повторов;
* упрощённые `Детали по мышцам`;
* актуализированные диапазоны повторений;
* успешные проверки проекта.

Последние подтверждённые проверки:

* `node --check app.js` — пройдено;
* `node scripts/check-dist.js` — пройдено;
* `lint` — пройдено (`Lint passed.`);
* `tests` — пройдено (`228` из `228`);

Как читать остальной файл:

* разделы `1-12` содержат общее описание и текущие технические правила проекта;
* разделы начиная с `13` — это сохранённая история прошлых изменений, поэтому их нужно читать как журнал, а не как верхний актуальный статус.

## 30. Глобальная кнопка "наверх"

Что изменено:
* добавлена одна общая плавающая кнопка `↑` для возврата к началу текущего экрана;
* кнопка не добавляет новую навигацию и не меняет логику экранов, а использует общий скролл страницы;
* кнопка расположена справа снизу над нижней навигацией, использует `aria-label="Наверх"` и появляется только после заметной прокрутки вниз;
* по нажатию используется плавная прокрутка наверх без сброса активной вкладки или раскрытых блоков.

Что специально не менялось:
* спортивная логика;
* расчёты прогресса;
* блок `Ориентир`;
* блок `Силовой прогресс`;
* история тренировок, библиотека упражнений и шаблоны;
* логика вкладок, внутренние аккордеоны и существующая автопрокрутка к раскрытым блокам;
* `localStorage`-ключи и структура данных.

Изменённые файлы:
* `app.js`
* `styles.css`
* `PROJECT_STATUS.md`
* `test/smoke.test.js`

Проверки после изменения:
* системные `node` и `npm` в окружении недоступны, поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено (`Lint passed.`);
* `node --test` — пройдено (`163` из `163`);
* `node scripts/build.js` — пройдено (`Build completed: dist/`);

## 1. Что это за проект

Мобильное PWA-приложение для учёта тренировок на гипертрофию.

Приложение должно работать так:

1. локально в браузере;
2. позже загружаться на GitHub;
3. публиковаться через GitHub Pages или похожий хостинг;
4. открываться по ссылке в Chrome на телефоне;
5. добавляться на главный экран телефона как PWA;
6. работать с локальным хранением данных и позже с офлайн-режимом.

Внутри приложения не будет нейросети. Все расчёты и рекомендации должны быть реализованы через правила, алгоритмы и заранее заданные данные.

## 2. Главная продуктовая идея

Приложение должно быть не просто списком тренировок, а дневником/конструктором тренировок для гипертрофии.

Главные принципы:

* пользователь записывает упражнения и подходы;
* текущий подход содержит только вес и повторы;
* прогресс считается только по весу и повторам;
* приложение считает прямые рабочие подходы по целевым мышцам;
* касание мышцы считается только по упражнению, где эта мышца является целевой;
* приложение не должно использовать тоннаж в килограммах как главный показатель гипертрофии;
* приложение не должно показывать дробные эффективные подходы вроде 2.75.

## 3. Что уже сделано

На текущий момент сделано:

1. Создан визуальный каркас приложения.
2. Есть нижнее меню:

   * Сегодня
   * Тренировка
   * Прогресс
   * Меню
3. Создана тёмная мобильная тема.
4. На вкладке “Тренировка” по умолчанию открывается шаблон “Грудь основная + Спина дополнительная + Бицепс”, а через вкладку “Сегодня” доступны 4 текущих активных тренировочных шаблона.
5. В текущем шаблоне по умолчанию есть 6 слот-упражнений:

   * Жим гантелей на наклонной скамье
   * Жим штанги лёжа на горизонтальной скамье
   * Сведение рук в кроссовере снизу вверх
   * Прямая тяга верхнего блока на широчайшие
   * Горизонтальная тяга нижнего блока сидя средним нейтральным хватом
   * Сгибание рук на бицепс в тренажёре Скотта
6. У каждого упражнения есть отдельные подходы.
7. Подходы не смешиваются между упражнениями.
8. Можно добавлять подход через общее короткое окно: только вес и повторы.
9. Можно удалять подход.
10. Можно очистить всю тестовую тренировку.
11. Подходы сохраняются в localStorage.
12. После перезагрузки страницы подходы восстанавливаются.
13. Есть сводка текущей тренировки.
14. Исправлено поведение карточек упражнений:

* при входе на экран тренировки все карточки упражнений свёрнуты по умолчанию;
* клик по свернутой карточке раскрывает её;
* повторный клик по раскрытой карточке сворачивает её;
* клик по другой карточке раскрывает новую и сворачивает предыдущую.

15. Создан AGENTS.md с правилами проекта.
16. Создан README.md с инструкциями для новичка.
17. Создана резервная ZIP-копия стабильной версии проекта.
18. Создан первый слой экрана “Библиотека”.
19. Библиотека сейчас расширена до 127 упражнений.
20. На экране “Библиотека” работает фильтр по мышечной группе.
21. На экране “Библиотека” работает поиск по названию упражнения.
22. Карточки библиотеки показывают: название, целевую мышцу, диапазон повторений, отдых, строку `Тип / акцент` и подсказку.
23. Библиотека связана с тренировкой через слотную модель: упражнение выбирается заменой внутри подходящего слота.
24. Для уже выбранного в текущем слоте упражнения библиотека показывает состояние, что оно уже используется в тренировке.
25. Выбранные слот-упражнения, их замены и фактические подходы сохраняются в localStorage и остаются после перезагрузки.
26. Очистка тестовой тренировки теперь очищает подходы, но оставляет список упражнений.
27. В проект добавлен исходный мастер-документ: docs/MASTER_ARCHITECTURE.md.
28. Этот файл используется как полный справочник по исходной архитектуре проекта.
29. Документ помогает Codex и будущим ИИ-чатам быстро понимать общую задумку приложения.
30. MASTER_ARCHITECTURE.md не означает “сделать всё сразу”: разработка продолжается поэтапно, маленькими безопасными шагами.
31. В пользовательском режиме свободное удаление слот-упражнений на вкладке “Тренировка” отключено.
32. Слот-упражнение меняется через замену внутри слота, а подходы и выбор упражнения сохраняются в localStorage.
33. Если упражнение уже выбрано в одном из текущих слотов, библиотека может пометить его как уже используемое.
34. Если в старом localStorage сохранён пустой список упражнений, экран тренировки автоматически восстанавливает слотный шаблон после перезагрузки.
35. README.md синхронизирован с текущей слотной логикой тренировки.
36. Свободные кнопки “Выше” и “Ниже” убраны, чтобы не ломать научную структуру тренировки.
37. Добавлен первый слой слотной модели тренировки.
38. Технические поля слота сохраняются в данных тренировки, но строка “Слот тренировки” больше не показывается в раскрытой карточке упражнения на вкладке “Тренировка”.
39. Добавлена кнопка “Заменить упражнение”.
40. Замена показывает только подходящие аналоги для конкретного слота.
41. Замена сохраняется в localStorage и восстанавливается после перезагрузки.
42. README.md обновлён: добавлена инструкция по замене упражнения внутри слота.
43. Добавлен `docs/HYPERTROPHY_RULES.md` — короткий обязательный спортивный справочник для текущего и будущих агентов.
44. `docs/HYPERTROPHY_RULES.md` фиксирует правила текущей простой модели учёта, которые нельзя ломать при изменениях тренировок, упражнений, подходов, прогресса, истории и библиотеки.
45. `AGENTS.md` обновлён: перед изменениями спортивной логики агент обязан сверяться с `docs/HYPERTROPHY_RULES.md`.
46. `AGENTS.md` обновлён: если технически удобная функция может ломать гипертрофическую логику, агент должен явно указать конфликт в отчёте до реализации.
47. Добавлена первая спортивная классификация библиотеки для упражнений груди и бицепса.
48. У упражнений груди и бицепса теперь есть подгруппы мышц, тип движения, подходящие слоты, подходящие роли, прямые мышцы, косвенные мышцы и отметка нагрузки в растянутой позиции.
49. Замены внутри слотов теперь опираются на метаданные самого упражнения в библиотеке, а не на отдельный дублирующий список правил.
50. Добавлены тесты, которые проверяют спортивную разметку груди/бицепса и допустимые аналоги для слотов.
51. В библиотеку добавлены 30 упражнений на плечи из списка пользователя.
52. Упражнения плеч размечены по акцентам: жимовой блок, средняя дельта, задняя дельта, передняя дельта, трапеции.
53. Для средней дельты заложена гибкая логика: махи и отведения могут быть главным целевым упражнением плечевого блока, вторым рабочим упражнением, изоляцией или добивкой.
54. На экране “Библиотека” добавлен дополнительный фильтр “Акцент” для выбранной группы мышц. Сейчас он работает для плеч.
55. README.md обновлён: добавлена простая инструкция по дополнительному фильтру в библиотеке.
56. Карточки упражнений в библиотеке приведены к единому формату меток: `Акцент`, `Роль`, `Тип`.
57. Особенности вроде “стабильность”, “контроль” и “контроль темпа” больше не показываются как главные метки карточки.
58. Библиотека груди расширена до 18 упражнений из списка пользователя.
59. Для груди добавлен фильтр `Акцент`: `Верх груди`, `Средняя грудь`, `Низ груди`.
60. Упражнения груди размечены по слотам, ролям, прямым мышцам, косвенным мышцам и нагрузке в растянутой позиции.
61. README.md обновлён: добавлена инструкция по акцентам груди в библиотеке.
62. Формат груди упрощён без дублей: отдельный фильтр `Жимы` и пересекающаяся метка `Сведения` убраны.
63. Теперь каждое упражнение груди относится только к одному акценту фильтра: `Верх груди`, `Средняя грудь` или `Низ груди`.
64. Библиотека спины расширена до 17 упражнений из списка пользователя.
65. Для спины добавлен фильтр `Акцент`: `Широчайшие`, `Средняя спина`, `Разгибатели спины`.
66. Для спины тоже включено правило без дублей: упражнение относится только к одному акценту.
67. Добавлены тесты на разметку спины и работу фильтра акцентов по спине.
68. Для плеч убран отдельный акцент `Жимы`, чтобы не дублировать `Передняя дельта`.
69. Жимовые упражнения плеч перенесены в акцент `Передняя дельта` с сохранением ролей: основное, второе рабочее, изоляция/добивка.
70. Формат плеч приведён к правилу без дублей: одно упражнение = один акцент фильтра.
71. В библиотеку спины точечно добавлено упражнение: `Вертикальная тяга в тренажёре с упором грудью`.
72. Для вертикальной тяги в тренажёре теперь есть оба варианта: с упором спиной и с упором грудью.
73. Упражнение `Тяга верхнего блока к груди` заменено на 3 отдельных варианта хвата: средний, узкий нейтральный и широкий.
74. В раздел ног точечно добавлено упражнение `Приседания со штангой на спине` с метаданными под гипертрофическую логику (`акцент`, `роль`, `тип`).
75. Старый короткий блок ног удалён и полностью заменён на полный список из 25 упражнений пользователя.
76. Упражнения ног приведены к единому спортивному формату: `акцент`, `роль`, `тип`, слоты, прямые/косвенные мышцы, растянутая позиция.
77. Для ног добавлен фильтр `Акцент`: квадрицепс, задняя поверхность бедра, ягодицы, приводящие, отводящие, икры и задняя цепь.
78. Добавлены тесты на разметку и фильтрацию блока ног.
79. Блок ног пересобран повторно по новому эталонному списку пользователя, чтобы метки `Акцент / Роль / Тип` в карточках точно совпадали с согласованным форматом.
80. Блок бицепса расширен до полного списка из 17 упражнений и приведён к единому формату `Акцент / Роль / Тип`.
81. Для бицепса обновлены акценты и типы (штанга, изогнутый гриф, гантели, блок, тренажёр) с сохранением слотной совместимости.
82. Для бицепса добавлен акцент-фильтр по функции: `Общая масса бицепса`, `Брахиалис / плечелучевая`, `Растянутая позиция`, `Постоянное натяжение / пик`.
83. Для бицепса закреплена логика отдыха по роли: основное и второе рабочее — в основном `90-120 секунд`, изоляция/добивка — `60-90 секунд`.
84. Раздел трицепса расширен с 3 до 15 упражнений по списку пользователя и переведён в единый формат `Акцент / Роль / Тип`.
85. Для трицепса добавлен акцент-фильтр: `Общая масса`, `Длинная головка`, `Латеральная и медиальная`, `Односторонний акцент`, `Медиальная головка`, `Добивка`.
86. Трицепс приведён к той же структуре, что остальные группы: `muscleSubgroups`, `movementPattern`, `suitableSlots`, `suitableRoles`, `primary/secondary muscles`.
87. Добавлена спортивная сортировка библиотеки по гипертрофической логике: `группа → акцент → роль → priority`.
88. Для одинаковых роли и `priority` сохранён текущий ручной порядок упражнений как запасной (fallback), без новых сущностей и без визуальных изменений карточек.
89. Эта же сортировка применена к списку кандидатов на замену упражнения внутри слота тренировки.
90. Добавлен встроенный отчёт валидации библиотеки (`getLibraryValidationReport`), который проверяет обязательные поля и корректность метаданных; текущий отчёт: 127 из 127 упражнений валидны.
91. Свободное добавление упражнений из экрана “Библиотека” отключено в пользовательском интерфейсе.
92. Библиотека теперь работает как справочник и точка выбора для замены в слоте, а не как источник хаотичного расширения тренировки.
93. Слот-упражнения в тренировке защищены от удаления: вместо удаления пользователь должен использовать замену внутри слота.
94. Если в старом localStorage сохранён пустой список упражнений, приложение автоматически восстанавливает шаблон из 6 слот-упражнений.
95. Добавлено ручное восстановление слотной тренировки в UI: кнопка “Восстановить слотную тренировку” в пустом состоянии.
96. Тесты обновлены под слотный сценарий: проверяется блокировка свободного добавления, защита слотов от удаления и автовосстановление слотного шаблона.
97. Экран “Сегодня” очищен от демо-KPI, каркасной сводки по мышцам и статического блока цикла.
98. Экран “Сегодня” теперь используется как простой вход в выбор тренировки без аналитики и без рекомендационного каркаса.
99. На вкладке “Сегодня” сохранён нейтральный блок “Выбор тренировки” с 4 активными шаблонами: грудь основная + спина дополнительная + бицепс, ноги + плечи, спина основная + грудь дополнительная + трицепс, руки + средняя/задняя дельта.
100. На вкладке “Сегодня” сохранена кнопка “Перейти к тренировке”, которая открывает вкладку “Тренировка” с текущим выбранным шаблоном.
101. По умолчанию активен шаблон “Грудь основная + Спина дополнительная + Бицепс” с планом 20 подходов.
102. Текущие активные шаблоны в интерфейсе имеют планы 20, 22, 20 и 24 подхода.
103. В модель упражнения добавлено минимальное поле `plannedSets` с безопасной миграцией из старого localStorage.
104. В карточке упражнения на вкладке “Тренировка” план показывается отдельной строкой: `План: X подходов` (если план задан).
105. Замена упражнения внутри грудных слотов сохраняет слотную модель и не открывает свободное добавление из библиотеки.
106. Подбор замен внутри слота стал строгим: теперь учитываются мышечная группа, акцент/подгруппа, роль и близкий тип движения.
107. Для слотов добавлено минимальное поле `slotMuscleSubgroups`, чтобы акцент слота был явно зафиксирован и не терялся при восстановлении.
108. Текущее уже выбранное упражнение больше не предлагается как замена самому себе.
109. В библиотеку точечно добавлено упражнение `Жим штанги на наклонной скамье` (`incline-barbell-press`) для корректной верхнегрудной жимовой замены.
110. Зафиксировано архитектурное правило: `exerciseLibrary` — единственный источник правды для данных упражнения; слот тренировки хранит только данные слота и `selectedExerciseId`.
111. Карточка на вкладке “Тренировка” подтягивает данные упражнения из `exerciseLibrary`, но в рабочем UI показывает только компактный набор: название, целевую мышцу, `Тип / акцент`, диапазон повторений, план, `Ориентир`, подходы и действия.
112. На вкладке “Тренировка” добавлена кнопка `Завершить тренировку`.
113. Завершённая тренировка теперь сохраняется в отдельную историю `localStorage` как снимок на момент завершения.
114. Пустая тренировка без фактических подходов не сохраняется в историю.
115. После успешного сохранения текущая тренировка сбрасывается в новую пустую запись по активному шаблону.
116. Вкладка “Прогресс” показывает первый рабочий слой аналитики: текущий цикл и сводку по мышечным группам за последние 10 календарных дней.
117. История завершённых тренировок живёт в отдельном экране “История”, который открывается через раздел “Меню”.
118. В `AGENTS.md` внесено обязательное правило: после любого изменения проекта агент должен обновлять актуальную документацию, чтобы следующий чат Codex понимал состояние проекта без контекста предыдущих чатов.
119. На вкладке “Сегодня” добавлен MVP-блок `Активный цикл` с кнопкой `Начать цикл`.
120. Активный цикл сохраняется отдельно в localStorage по ключу `hypertrophy_pwa_active_cycle_v1`.
121. Текущий MVP цикла фиксирует модель `Гипертрофия · 6 ротаций`: 4 тренировки в ротации и 24 целевые тренировки в цикле.
122. После запуска цикл показывает прогресс как сумму 4 шаблонов текущего `cycleId`: `Выполнено: X из 24`, подпись `Тренировка по плану:` и название первого незакрытого шаблона без технических номеров.
123. Старая история без `cycleId` не считается частью активного цикла и не ломает новый расчёт прогресса.
124. При завершении тренировки история теперь сохраняет cycle-контекст: `cycleId`, `cycleName`, `cycleWorkoutIndex`, `rotationNumber`, `workoutNumberInRotation`.
125. Снимок каждого упражнения в завершённой тренировке теперь также сохраняет контекст для будущей прогрессии внутри цикла: `cycleId`, `templateId`, `slotId`, `selectedExerciseId`, `exerciseName`, `plannedSets` и фактические `sets`.
126. В раскрытой карточке упражнения на вкладке `Тренировка` компактный блок `Ориентир` расположен сразу после диапазона повторений.
127. Блок `Активный цикл` на вкладке `Сегодня` упрощён: из интерфейса убраны строки `Ротация: ...` и `Следующая зачётная: ...`.
128. Активный цикл теперь показывает следующую тренировку по названию шаблона, а не техническим форматом `1.1` или `2.3`.
129. На вкладке `Сегодня` кнопка активного цикла называется `Открыть тренировку`.
130. Кнопка `Открыть тренировку` выбирает шаблон по плану и открывает вкладку `Тренировка`, используя уже существующее подтверждение при переключении тренировки с незавершёнными подходами.
131. На вкладке `Сегодня` добавлена кнопка `Сбросить цикл`.
132. Сброс цикла удаляет только `activeCycle`, текущую незавершённую тренировку и завершённые тренировки с этим `cycleId`, но не удаляет старую историю без `cycleId`.
133. Для каждой из 4 плиток тренировки на вкладке `Сегодня` теперь показывается: `Тренировка по плану` и `Выполнено в цикле: N из 6` для текущего `cycleId`; счётчик считается по своему `templateId` и не растёт выше `6 / 6`.
134. Замены упражнений внутри активного цикла теперь блокируются отдельно по каждому `templateId` после первого завершения именно этого шаблона в текущем цикле.
135. Замены, сделанные до первого завершения конкретного `templateId`, сохраняются в `activeCycle.templateSnapshot` и применяются дальше только внутри текущего активного цикла.
136. Если активный цикл запущен, отдельная верхняя карточка `Текущая тренировка` на вкладке `Сегодня` скрывается, чтобы не дублировать основной блок `Активный цикл`.
137. Плитки 4 тренировок на вкладке `Сегодня` больше не показывают описания шаблонов; остаются название, статус, отметка плана, счётчик `Выполнено в цикле: N из 6` и кнопка выбора.
138. При ручном выборе тренировки не по плану активного цикла показывается компактное подтверждение `Не по плану` с плановой и выбранной тренировкой; отмена не меняет выбранный шаблон и не открывает вкладку `Тренировка`, а актуальная версия дополнительно засчитывает подтверждённое завершение в ближайший незакрытый слот того же шаблона.
139. Вкладка `Тренировка` больше не показывает строку `Активный шаблон текущей ротации: ...`; вместо неё отображается общий план выбранной тренировки: `План: N подходов`.
140. В библиотеку точечно добавлено упражнение `Жим в грузоблочном тренажёре сидя на среднюю грудь` (`selectorized-seated-chest-press-mid`) для слотов `chest-main-press` и `chest-second-press`; существующее `machine-chest-press-mid` не удалялось и не переименовывалось.
141. Блок `Ориентир` показывает `Предыдущий раз`, `Лучший рабочий профиль` и `Задача сегодня` по завершённым тренировкам текущего активного цикла.
142. Сравнение для блока `Ориентир` идёт строго по ключу `cycleId + templateId + slotId + selectedExerciseId`; одинаковые упражнения из разных шаблонов или слотов не смешиваются.
143. Старые завершённые записи без `cycleId` игнорируются блоком `Ориентир` и не ломают отображение.
144. Если активный цикл не начат, блок `Ориентир` показывает `Начните цикл, чтобы видеть прошлые результаты.`; если цикл есть, но совпадений нет, показывает `Прошлых данных пока нет`.
145. Логика `Лучший рабочий профиль` в блоке `Ориентир` использует стабильное ранжирование display-профилей по рабочему весу, сумме повторов в первых `plannedSets` подходах и свежести записи, а не общий тоннаж.
146. Дополнительные подходы в блоке `Ориентир` отображаются как `+N доп.`, сохраняются в истории, но не усиливают выбор лучшего рабочего профиля.
147. Неполные профили в блоке `Ориентир` отображаются как `N из plannedSets`; strict comparable-сравнение в `Силовом прогрессе` использует сопоставимые профили и включается только после минимум двух comparable-записей.
148. На вкладке `Прогресс` добавлен блок `Текущий цикл`: если активный цикл запущен, он показывает `Выполнено: X / 24 тренировок` как сумму capped-счётчиков по 4 шаблонам и следующую тренировку по плану как первый незакрытый слот в очереди цикла; если цикла нет, показывает `Активный цикл не запущен`.
149. На вкладке `Прогресс` добавлен блок `Последние 10 дней` по группам: грудь, спина, плечи, ноги, бицепс, трицепс.
150. Для каждой мышцы на вкладке `Прогресс` показываются `Подходы: факт / план`, `Касания: факт / план` и `Последний раз`.
151. Старая декоративная карточка `12 дней серии` убрана из верхней шапки приложения.
152. Блок `Текущий цикл` на вкладке `Прогресс` переведён в компактный вертикальный формат без правого выравнивания длинного названия тренировки.
153. Блок `Последние 10 дней` на вкладке `Прогресс` стал сворачиваемым: по умолчанию список мышц скрыт и раскрывается кнопкой `Развернуть`.
154. На вкладке `Прогресс` добавлен новый блок `Силовой прогресс` между `Выполнением цикла` и `Контролем мышц`.
155. `Силовой прогресс` показывает 4 карточки текущих шаблонов и считает категории по слотам упражнений внутри активного цикла, а не по сетам или тоннажу.
156. Сравнение упражнений в `Силовом прогрессе` идёт строго по ключу `cycleId + templateId + slotId + selectedExerciseId`; одинаковое упражнение в другом шаблоне или слоте не смешивается.
157. Для `Силового прогресса` переиспользуется та же логика рабочего профиля, что и в блоке `Ориентир`, включая общий текст текущей задачи.
158. В деталях упражнения `Силовой прогресс` показывает `Категория`, `Старт цикла`, `Предыдущий раз`, `Лучший рабочий профиль`, `Прогресс веса`, `Прогресс по повторам` и `Текущую задачу`.
159. Логика блока `Ориентир` доработана: добавлено консервативное правило для зрелого рабочего профиля. Если первый подход достиг `maxReps - 1` и среднее повторов по рабочим подходам не ниже порога зрелости (`minReps + floor((maxReps - minReps) * 0.6)`), Ориентир выдаёт существующую формулировку «можно попробовать небольшой шаг вверх.» — даже если первый подход ещё не достиг `maxReps`. Существующие формулировки не изменены. `Силовой прогресс` продолжает брать `Текущую задачу` из той же функции `getReferenceTaskText`.


## 4. Текущая структура данных

Текущая модель:

activeCycle:

* localStorage key: `hypertrophy_pwa_active_cycle_v1`
* id
* name
* status
* startedAt
* totalRotations
* workoutsPerRotation
* totalTargetWorkouts
* templateIds
* templateSnapshot

activeCycle.templateSnapshot:

* templateId
* templateName
* orderIndex
* exercises

activeCycle.templateSnapshot.exercise:

* slotId
* slotName
* selectedExerciseId
* plannedSets

`activeCycle.templateSnapshot` хранит состав каждой из 4 тренировок отдельно внутри текущего цикла и обновляется точечно при замене упражнения до первого завершения соответствующего `templateId`.

workout:

* id
* name
* status
* exercises

exercise:

* id
* slotId
* slotName
* slotRole
* slotMuscleSubgroups (опционально, целевой акцент/подгруппа мышцы для строгой замены в этом слоте)
* movementPattern
* selectedExerciseId
* plannedSets (опционально, план подходов на слот; только число, например 3 или 4)
* sets
* sourceLibraryExerciseId (опционально, только временный fallback для старых сохранений)
* fallbackName / fallbackTargetMuscle / fallbackTargetMuscleLabel / fallbackRole / fallbackRepRange / fallbackRest / fallbackHint (опционально, только для совместимости со старыми данными, если запись библиотеки недоступна)

set:

* id
* setNumber
* weight
* reps
* createdAt

completedWorkoutHistory:

* localStorage key: `hypertrophy_pwa_completed_workouts_v1`
* хранит массив завершённых тренировок

completedWorkout:

* id
* completedAt
* cycleId
* cycleName
* cycleWorkoutIndex
* rotationNumber
* workoutNumberInRotation
* templateId
* templateName
* sourceWorkoutId
* exercises
* summary

completedWorkoutExercise:

* id
* cycleId
* templateId
* slotId
* slotName
* slotRole
* selectedExerciseId
* exerciseName
* targetMuscle
* targetMuscleLabel
* muscleSubgroups
* plannedSets
* sets

completedWorkoutSet:

* setNumber
* weight
* reps

completedWorkout.summary:

* exerciseCount
* recordedSetCount

Подходы хранятся внутри конкретного упражнения в exercise.sets.
В текущей слотной версии exercise хранит данные слота и ссылку на упражнение (`selectedExerciseId`), а данные самого упражнения берутся из `exerciseLibrary`.
В штатном пользовательском режиме список workout.exercises не должен быть пустым: если в хранилище сохранено пустое состояние, слотный шаблон восстанавливается автоматически.

Библиотека упражнений хранится отдельно в виде массива exerciseLibrary.

libraryExercise:

* id
* name
* targetMuscle
* targetMuscleLabel
* muscleGroup
* roleTags
* muscleSubgroups
* movementPattern
* suitableSlots
* suitableRoles
* primaryMuscles
* secondaryMuscles
* lengthenedPositionLoad
* roleLabel
* repRange
* rest
* hint
* priority
* availableInGym

Для упражнений груди, бицепса, трицепса, плеч, спины и ног слотная логика уже хранится прямо внутри `exerciseLibrary`.
Это нужно, чтобы будущее приложение могло подбирать аналоги по спортивной роли упражнения: основное, второе рабочее, изоляция, добивка.

## 5. Текущая модель подхода

В текущем основном пользовательском сценарии новый подход состоит только из:

* веса;
* повторов.

RIR, отказ, техника подхода, дроп-сеты и косвенная нагрузка не считаются актуальной логикой текущей версии и не должны описываться как действующие поля формы или как активные расчёты интерфейса.

## 6. Текущая сводка тренировки

Сводка считает по всей тренировке:

* Выполнено подходов: факт / план
* Осталось по плану: X
* По мышцам: прямые рабочие подходы по основным мышцам текущего шаблона в формате `факт / план`

Правила:

* `факт` считается по реально записанным подходам во всей текущей тренировке;
* `план` считается по сумме `plannedSets` всех слотов текущего шаблона;
* `осталось` считается как `план - факт`, но не меньше нуля;
* по мышцам считаются только основные целевые мышцы текущего шаблона;
* дробные значения не используются.

## 7. Что специально НЕ сделано

Пока не сделано:

* продвинутый 10-дневный цикл восстановления и рекомендаций;
* экран “Сегодня” с реальными рекомендациями по мышцам и следующей тренировке;
* автоподбор следующей тренировки;
* прогрессия веса;
* рекомендации веса на основе блока `Ориентир`;
* графики и “лучшее за всё время”;
* экспорт JSON;
* импорт JSON;
* экспорт CSV;
* полноценный PWA-слой;
* полный набор PWA-иконок приложения;
* красивая заставка при запуске;
* офлайн-режим через service worker;
* публикация на GitHub;
* GitHub Pages;
* установка на телефон;
* улучшенный финальный визуальный дизайн.

## 8. Что нельзя добавлять без отдельной команды

Не добавлять без отдельного указания:

* backend;
* авторизацию;
* облачную синхронизацию;
* платные сервисы;
* внешние базы данных;
* питание;
* вес тела;
* обхваты;
* фото прогресса;
* кардио;
* пресс/корпус как отдельный блок;
* боль и дискомфорт;
* медицинские предупреждения;
* социальные функции;
* интеграции с часами или датчиками;
* видеоаналитику техники;
* сложные графики.

## 9. Важные проектные правила

1. Не переписывать проект с нуля.
2. Менять только то, что относится к текущей задаче.
3. После каждой задачи запускать проверки.
4. После любого изменения проекта обновлять PROJECT_STATUS.md, а при изменениях спортивной логики также обновлять связанные документы в `docs/`.
5. Не использовать тоннаж как главный показатель гипертрофии.
6. Не показывать дробные подходы.
7. Главный показатель первой версии — прямые рабочие подходы по целевой мышце.
8. Интерфейс и инструкции для пользователя должны быть на русском языке.
9. Пользователь не разработчик, поэтому инструкции должны быть простыми и пошаговыми.
10. После изменений всегда писать, как вручную проверить результат.
11. Перед изменениями спортивной логики обязательно сверяться с `docs/HYPERTROPHY_RULES.md`.
12. Каждое изменение спортивной логики должно отвечать на вопрос: “Не ломает ли это гипертрофическую логику приложения?”.

## 10. Стандартные проверки

После изменений запускать:

* node --check app.js
* node scripts/build.js
* node scripts/lint.js
* node --test

Если npm недоступен, не считать это ошибкой кода.

## 11. Отложенные задачи

Отложенные задачи:

1. Углубить экран “Сегодня” на реальных данных поверх уже существующего active cycle MVP.
2. Расширить вкладку “Прогресс” после первого слоя: добавить более глубокую аналитику без графиков и без рекомендаций веса.
3. Реализовать продвинутый 10-дневный цикл восстановления и рекомендаций.
4. Добавить экспорт/импорт данных.
5. Добавить PWA-слой.
6. Подготовить Git/GitHub/GitHub Pages.
7. Улучшить визуальный стиль ближе к референсу:

    * атмосферная заставка;
    * иконка с мощным атлетом;
    * более премиальные карточки;
    * эффекты свечения;
    * плавные анимации.

## 12. Следующий логичный этап

Следующий логичный этап:

Продолжать использовать уже накопленную историю тренировок глубже внутри активного цикла, но без сложных графиков, рекомендаций веса и изменения спортивной логики.

Предпочтительный порядок:

1. сначала свериться с `docs/HYPERTROPHY_RULES.md`;
2. блок `Ориентир` уже показан в карточке упражнения и читает историю по совпадению `cycleId + templateId + slotId + selectedExerciseId`;
3. использовать первый слой вкладки `Прогресс` как проверочную основу: целые рабочие подходы, касания и последний раз по мышцам;
4. затем переходить к более глубокому прогрессу и аналитике только отдельными задачами.

## 13. Историческая запись изменения

На вкладке `Прогресс` добавлен блок `Силовой прогресс`, который показывает динамику упражнений внутри текущего активного цикла по 4 шаблонам и использует ту же аналитику рабочего профиля, что и `Ориентир`.

Что изменено:

* на экран `Прогресс` добавлен отдельный блок `Силовой прогресс` с 4 карточками текущих шаблонов;
* каждая карточка показывает сводку по 5 категориям: `Вес вырос`, `Повторы выросли`, `Попытка веса не закрепилась`, `Без явного прогресса`, `Недостаточно данных`;
* сводка считается по слотам упражнений внутри шаблона, а не по тренировкам, сетам, тоннажу или общему счётчику цикла;
* сравнение идёт только по завершённым тренировкам текущего `activeCycle` и строго по ключу `cycleId + templateId + slotId + selectedExerciseId`;
* одинаковое упражнение из другого `templateId`, другого `slotId` или другого цикла не попадает в тот же расчёт;
* при развороте карточки упражнения идут в порядке слотов шаблона и показывают `Категория`, `Старт цикла`, `Предыдущий раз`, `Лучший рабочий профиль`, `Прогресс веса`, `Прогресс по повторам` и `Текущую задачу`;
* `Текущая задача` в `Силовом прогрессе` берётся из той же логики и тех же формулировок, что и в блоке `Ориентир`;
* аналитика рабочего профиля вынесена в общий расчёт и повторно используется и для `Ориентира`, и для `Силового прогресса`;
* если активный цикл не запущен, блок показывает спокойное состояние без карточек и без новых сущностей хранения;
* добавлены категории приоритета для спорных случаев: `Недостаточно данных` → `Попытка веса не закрепилась` → `Вес вырос` → `Повторы выросли` → `Без явного прогресса`.

Что специально не менялось:

* `workoutTemplates` не менялись;
* `exerciseLibrary` не менялась;
* `plannedSets` не менялся;
* структура `activeCycle` не менялась;
* структура `completedWorkouts` не менялась;
* текущие 4 тренировки и их названия не менялись;
* блок `Ориентир` не переносился и не заменялся новым интерфейсом; его место и смысл сохранены;
* форма подхода, RIR, отказ, техника и разминка не менялись;
* новый рекомендательный движок, графики, календарь, экспорт и отдельная вкладка не добавлялись;
* dev-only демо-режим не менялся как механизм загрузки данных;
* библиотека, история, замены упражнений и спортивная логика шаблонов не менялись.

Тесты:

* обновлены smoke-тесты разметки вкладки `Прогресс` и её пустого состояния без активного цикла;
* обновлены проверки dev-only DOM, чтобы новый блок `Силовой прогресс` присутствовал в разметке;
* добавлен хелпер тестовых завершённых тренировок для сценариев прогресса упражнений внутри цикла;
* добавлен тест на 4 карточки `Силового прогресса` и подсчёт категорий по слотам, а не по сетам;
* добавлен тест на строгий контекст `cycleId + templateId + slotId + selectedExerciseId`;
* добавлен тест на синхронизацию `Текущей задачи` с логикой `Ориентира`;
* добавлен тест на приоритет категории `Попытка веса не закрепилась` над более ранним ростом рабочего веса;
* общий прогон `node --test` теперь даёт `150` тестов, `150` успешных, ошибок `0`.

Проверенные документы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`
* `dist/app.js` — через `node scripts/build.js`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `README.md`

Документы, которые изменены:

* `README.md` — добавлено описание блока `Силовой прогресс`, его связи с `Ориентиром` и ручной проверки;
* `docs/HYPERTROPHY_RULES.md` — зафиксировано, что `Силовой прогресс` использует ту же рабочую аналитику и тот же контекст сравнения;
* `docs/MASTER_ARCHITECTURE.md` — синхронизировано фактическое описание текущей вкладки `Прогресс` и общей логики с `Ориентиром`;
* `PROJECT_STATUS.md` — обновлено описание последнего изменения и результаты проверок.

Документы, которые не менялись:

* `AGENTS.md` — постоянные правила проекта не менялись;
* `docs/CODEX_RULES.md` — правила работы Codex не менялись, потому что задача была про интерфейс и аналитику прогресса.

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Отказано в доступе`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe --check app.js` — пройдено;
* bundled Node: `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `C:\Users\Stas\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe --test` — пройдено, `150` тестов, `150` успешных, ошибок `0`.

Как визуально проверить:

1. Открыть локальный проект с параметром `?dev=1`, например `index.html?dev=1` или `http://127.0.0.1:5173/index.html?dev=1`.
2. Перейти во вкладку `Меню`.
3. Нажать `Загрузить демо-цикл` и подтвердить действие.
4. Открыть вкладку `Прогресс` и проверить, что показан цикл `20 / 24`.
5. Проверить, что ниже блока `Выполнение цикла` появился блок `Силовой прогресс` с 4 карточками текущих шаблонов.
6. Развернуть карточку `Грудь основная + Спина дополнительная + Бицепс` и убедиться, что упражнения идут по порядку слотов шаблона.
7. Проверить, что внутри карточки видны категории `Вес вырос`, `Повторы выросли`, `Попытка веса не закрепилась`, `Без явного прогресса`, `Недостаточно данных`.
8. Открыть то же упражнение на вкладке `Тренировка` и сверить, что строка `Текущая задача` в `Силовом прогрессе` совпадает по смыслу с `Ориентиром`.
9. Убедиться, что блок `Контроль мышц` и `Последние 10 дней` продолжают работать как раньше.
10. Вернуться в `Меню` и нажать `Восстановить данные до демо`.

Следующий логичный шаг:

Отдельно вручную проверить `Силовой прогресс` на реальной истории пользователя: посмотреть 2-3 упражнения, где уже было несколько завершений в одном и том же слоте, и убедиться, что категория и `Текущая задача` совпадают с ожидаемым ходом цикла.

## 14. Предыдущее значимое изменение

Исправлен dev-only демо-генератор тренировок для `index.html?dev=1`.

Что изменено:

* демо-повторы больше не строятся по универсальной схеме под `8-12`;
* генератор демо-подходов теперь берёт `plannedSets` из конкретного слота тренировки;
* генератор берёт `repRange` выбранного упражнения из `exerciseLibrary`;
* для каждого упражнения строится рабочий профиль внутри его диапазона повторов;
* для диапазона `8-12` демо-профили остаются в рабочей логике `8-12`;
* для диапазонов `10-15`, `12-20`, `15-20` и других профиль строится от фактических границ диапазона;
* один последний подход на `minReps - 1` допустим, но массового падения ниже диапазона нет;
* короткие демо-недоборы одного подхода сохранены, но их повторы остаются рабочими для своего `repRange`;
* демо-вес внутри одного упражнения не снижается от подхода к подходу, прежняя плавная прогрессия веса между повторениями упражнения сохранена.

Почему это сделано:

* после обновления `Ориентира` демо-история с универсальными повторами могла давать `Недостаточно рабочего профиля для сравнения` на упражнениях с диапазонами выше `8-12`;
* проблема была в демо-данных, а не в логике `Ориентира`.

Затронутые файлы:

* `app.js`
* `test/smoke.test.js`
* `README.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `dist/app.js`

Что специально не менялось:

* логика блока `Ориентир` не менялась;
* `analyzeSetProfile` не менялся;
* алгоритм `Лучший рабочий профиль` не менялся;
* текст `Задача сегодня` не менялся;
* вкладка `Прогресс` не менялась;
* библиотека упражнений не менялась;
* шаблоны тренировок не менялись;
* `activeCycle` model не менялась;
* `completedWorkouts` model не менялась;
* форма подхода не менялась;
* RIR, отказ, техника, разминки, новые поля ввода и графики не добавлялись.

Тесты:

* добавлена проверка helper-генерации демо-повторов для `8-12`, `10-15`, `12-20`, `15-20`;
* добавлена проверка, что реальные demo completedWorkouts используют `repRange` и `plannedSets` конкретного упражнения;
* добавлена проверка, что в демо `Лучший рабочий профиль` появляется для упражнения с диапазоном `10-15`, а не только для `8-12`;
* существующие проверки dev-only режима, production-режима без `?dev=1`, вкладки `Прогресс`, формы подхода, замен и блока `Ориентир` сохранены.

Проверенные документы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `README.md`

Документы, которые изменены:

* `PROJECT_STATUS.md` — зафиксировано текущее изменение;
* `README.md` — обновлена ручная проверка dev-only демо-режима;
* `docs/MASTER_ARCHITECTURE.md` — уточнено, что демо-подходы строятся от `plannedSets` и `repRange`;
* `docs/HYPERTROPHY_RULES.md` — уточнена связь demo-подходов, `repRange` и проверочного блока `Ориентир`.

Документы, которые не менялись:

* `AGENTS.md` — постоянные правила не менялись;
* `docs/CODEX_RULES.md` — правила Codex не менялись.

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `143` теста, `143` успешных, ошибок `0`.

Как визуально проверить:

1. Открыть локальный проект с параметром `?dev=1`, например `http://127.0.0.1:5173/index.html?dev=1`.
2. Перейти во вкладку `Меню`.
3. Нажать `Загрузить демо-цикл` и подтвердить действие.
4. Открыть вкладку `Тренировка`.
5. Раскрыть упражнения с разными диапазонами повторов.
6. Проверить, что `Лучший рабочий профиль` появляется не только у `8-12`, но и у упражнений с `10-15` и `12-20`.
7. Проверить, что `Недостаточно рабочего профиля для сравнения` не появляется массово там, где у упражнения есть демо-история.
8. Вернуться в `Меню` и нажать `Восстановить данные до демо`.

Следующий логичный шаг:

Вручную пройти dev-demo на вкладке `Тренировка` по нескольким упражнениям из разных шаблонов и убедиться, что профили выглядят естественно для их диапазонов повторов.

## 15. Предыдущее значимое изменение

Доработан блок `Ориентир` в карточке упражнения на вкладке `Тренировка`.

Что изменено:

* старый текст `Лучшее в цикле` заменён на `Лучший рабочий профиль`;
* лучший профиль больше не выбирается по общему тоннажу `weight × reps`;
* главный критерий прогрессии внутри текущего контекста — больший рабочий вес в диапазоне повторов без развала профиля;
* при одинаковом рабочем весе выигрывает профиль с большей суммой повторов в первых `plannedSets` подходах;
* при одинаковом весе и повторах выигрывает более свежий профиль;
* профиль с первым подходом выше верхней границы диапазона считается лёгким и не участвует в выборе лучшего рабочего профиля;
* профиль с первым подходом ниже диапазона, двумя и более подходами ниже диапазона или подходом ниже `minReps - 1` считается тяжёлым и не участвует в выборе лучшего рабочего профиля;
* для диапазона `8-12` один последний подход на `7` повторов допустим, если профиль в целом остаётся рабочим;
* диапазон повторов берётся из фактического `repRange` упражнения, без хардкода только `8-12`;
* дополнительные подходы по-прежнему показываются как `+N доп.`, но не используются для выбора лучшего рабочего профиля;
* добавлена строка `Задача сегодня` с мягкой подсказкой: подобрать вес при отсутствии истории, держать вес и добирать повторы, попробовать небольшой шаг вверх или закрепить/снизить вес;
* `Предыдущий раз` продолжает показывать самое свежее завершённое выполнение в том же контексте `cycleId + templateId + slotId + selectedExerciseId`.

Затронутые файлы:

* `app.js`
* `test/smoke.test.js`
* `README.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `dist/app.js`

Что специально не менялось:

* вкладка `Прогресс` не менялась;
* библиотека упражнений не менялась;
* шаблоны тренировок не менялись;
* `plannedSets` не менялся;
* `activeCycle` model не менялась;
* `completedWorkouts` model не менялась;
* localStorage-ключи не менялись;
* форма подхода не менялась;
* логика замен упражнений не менялась;
* RIR, отказ, техника, разминки, новые поля ввода, графики и рекомендации на весь цикл не добавлялись;
* dev-only демо-режим `index.html?dev=1` сохранён.

Текущее состояние после изменения:

* блок `Ориентир` помогает выбрать рабочий вес на основе прошлого выполнения и лучшего рабочего профиля в текущем цикле;
* тоннаж не используется как главный критерий прогрессии;
* если рабочих профилей для сравнения нет, блок спокойно показывает `Недостаточно рабочего профиля для сравнения`;
* подсказка `Задача сегодня` строится по последнему профилю или по середине диапазона повторов, если истории нет.

Проверенные документы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `README.md`

Документы, которые изменены:

* `PROJECT_STATUS.md` — зафиксировано текущее изменение;
* `README.md` — обновлено описание блока `Ориентир` и ручная проверка dev-демо;
* `docs/MASTER_ARCHITECTURE.md` — обновлено описание текущей реализации `Ориентира`;
* `docs/HYPERTROPHY_RULES.md` — описан рабочий профиль и правило, что тоннаж не главный критерий.

Документы, которые не менялись:

* `AGENTS.md` — постоянные правила не менялись;
* `docs/CODEX_RULES.md` — правила Codex не менялись.

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `140` тестов, `140` успешных, ошибок `0`.

Как визуально проверить:

1. Открыть локальный проект с параметром `?dev=1`, например `http://127.0.0.1:5173/index.html?dev=1`.
2. Перейти во вкладку `Меню`.
3. Нажать `Загрузить демо-цикл` и подтвердить действие.
4. Открыть вкладку `Тренировка`.
5. Раскрыть упражнение с историей.
6. Проверить, что в блоке `Ориентир` есть `Предыдущий раз`, `Лучший рабочий профиль` и `Задача сегодня`.
7. Проверить, что старого текста `Лучшее в цикле` больше нет.
8. Вернуться в `Меню` и нажать `Восстановить данные до демо`.

Следующий логичный шаг:

Вручную проверить `Ориентир` на реальной истории пользователя в активном цикле: открыть упражнение, которое уже выполнялось несколько раз в том же слоте, и убедиться, что подсказка совпадает с ожидаемой тренировочной задачей.

## 16. Предыдущее значимое изменение

Вкладка `Прогресс` переделана в понятную панель прохождения тренировочного цикла.

Что изменено:

* главный смысл вкладки `Прогресс` смещён с таблицы мышечных цифр на прохождение активного цикла;
* верхний блок `Текущий цикл` оставлен компактным: `Выполнено: X / 24 тренировок` и следующая тренировка по плану;
* строка `Осталось: Y` специально не добавлялась, чтобы не перегружать интерфейс;
* добавлен блок `Выполнение цикла`;
* блок `Выполнение цикла` показывает 4 текущих шаблона и счётчик выполнения каждого шаблона в формате `X / 6`;
* названия тренировок не хардкодятся, а берутся из текущих `workoutTemplates` / снимка `activeCycle`;
* добавлен блок `Контроль мышц`;
* `Контроль мышц` работает как режим исключений: если мышц с давним прямым касанием нет, показывается `Покрытие по плану`;
* если последнее прямое касание мышцы было 9 или больше календарных дней назад, выводится компактное предупреждение вида `Ноги — последнее касание 9 дней назад`;
* предупреждения вычисляются из истории и исчезают автоматически после новой завершённой тренировки с прямым стимулом этой мышцы;
* старый блок `Последние 10 дней` убран с главного уровня;
* вместо него есть свернутый по умолчанию блок `Детали по мышцам`;
* `Детали по мышцам` показывают справочные данные за последние 10 календарных дней: прямые подходы, касания и последнее касание;
* старый формат `Подходы: факт / план`, `Касания: факт / план`, `19 / 12`, `3 / 2` убран из пользовательского рендера вкладки `Прогресс`;
* dev-only демо-режим `index.html?dev=1` сохранён и теперь показывает новую структуру вкладки `Прогресс`.

Затронутые файлы:

* `index.html`
* `styles.css`
* `app.js`
* `test/smoke.test.js`
* `README.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `dist/index.html`
* `dist/styles.css`
* `dist/app.js`

Что специально не менялось:

* спортивная логика тренировок не менялась;
* библиотека упражнений не менялась;
* текущие 4 шаблона тренировок не менялись;
* `plannedSets` не менялся;
* `activeCycle` model не менялась;
* `completedWorkouts` model не менялась;
* блок `Ориентир` не менялся;
* логика замен упражнений не менялась;
* форма подхода не менялась;
* RIR, отказ, техника, разминки, внешние тренировки, болезни, паузы и причины пропусков не добавлялись;
* графики и рекомендации веса не добавлялись;
* отдельное хранилище `progress` не создавалось;
* dev-бэкап и восстановление демо-режима не менялись по смыслу.

Текущее состояние после изменения:

* вкладка `Прогресс` разделяет два уровня контроля: выполнение цикла по тренировкам и контроль исключений по мышцам;
* если пользователь проходит 4 тренировки цикла ровно, главный экран остаётся спокойным и не показывает лишнюю таблицу мышц;
* мышечные детали доступны по нажатию `Детали по мышцам`;
* предупреждения по мышцам строятся по прямому `targetMuscle` из истории/библиотеки, а не по названию тренировки.

Проверенные документы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `README.md`

Документы, которые изменены:

* `PROJECT_STATUS.md` — зафиксировано текущее изменение;
* `README.md` — обновлено описание вкладки `Прогресс` и ручная проверка dev-демо;
* `docs/MASTER_ARCHITECTURE.md` — обновлено описание текущей вкладки `Прогресс`;
* `docs/HYPERTROPHY_RULES.md` — уточнено разделение выполнения цикла и мышечного контроля.

Документы, которые не менялись:

* `AGENTS.md` — постоянные правила не менялись;
* `docs/CODEX_RULES.md` — правила Codex не менялись.

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Отказано в доступе`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `136` тестов, `136` успешных, ошибок `0`.

Как визуально проверить:

1. Открыть локальный проект с параметром `?dev=1`, например `http://127.0.0.1:5173/index.html?dev=1`.
2. Перейти во вкладку `Меню`.
3. Нажать `Загрузить демо-цикл` и подтвердить действие.
4. Перейти во вкладку `Прогресс`.
5. Убедиться, что видны блоки `Текущий цикл`, `Выполнение цикла`, `Контроль мышц`, `Детали по мышцам`.
6. Убедиться, что `Текущий цикл` показывает `Выполнено: 20 / 24 тренировок` и следующую тренировку.
7. Убедиться, что `Выполнение цикла` показывает 4 шаблона по `5 / 6`.
8. Убедиться, что `Контроль мышц` не показывает большую таблицу всех мышц.
9. Развернуть `Детали по мышцам` и проверить строки вида `Грудь — N подходов, N касаний, последнее ...`.
10. Вернуться в `Меню` и нажать `Восстановить данные до демо`.
11. Открыть приложение без `?dev=1` и убедиться, что блок `Демо-данные` не отображается.

Следующий логичный шаг:

Вручную проверить новую вкладку `Прогресс` на телефоне или в узком окне браузера после загрузки демо-цикла, затем отдельной задачей можно улучшать экран `Сегодня` поверх этой же логики цикла.

## 17. Предыдущее значимое изменение

Добавлен безопасный dev-only демо-режим для визуальной проверки вкладки `Прогресс` на реалистичной истории тренировок.

Что изменено:

* демо-режим включается только при открытии приложения с параметром `index.html?dev=1`;
* в обычном режиме без `?dev=1` блок `Демо-данные` не рендерит пользовательские элементы, демо-кнопки не видны и демо-функции не запускаются;
* во вкладке `Меню` в dev-режиме появляется служебный блок `Демо-данные`;
* добавлены кнопки `Загрузить демо-цикл` и `Восстановить данные до демо`;
* кнопка восстановления доступна только при наличии dev-бэкапа;
* перед загрузкой демо-цикла текущее состояние приложения сохраняется в dev-бэкап `hypertrophyPwaDevDemoBackup`;
* если dev-бэкап уже существует, он не перезаписывается без отдельного подтверждения;
* при восстановлении данные возвращаются из dev-бэкапа, после успешного восстановления dev-бэкап удаляется;
* демо-цикл создаёт 20 завершённых тренировок из 24;
* 4 текущих шаблона выполняются по 5 раз, а следующая тренировка по плану остаётся доступной;
* демо-история использует существующие `workoutTemplates`, `exerciseLibrary`, `plannedSets`, `selectedExerciseId`, `activeCycle` и `completedWorkouts`;
* даты демо-тренировок распределены назад от текущего дня, последние 5 тренировок попадают в последние 10 календарных дней;
* демо-подходы используют текущую модель подхода истории: `setNumber`, `weight`, `reps`;
* веса в демо-истории реалистичные для визуальной проверки и не являются персональными рекомендациями пользователя;
* в нескольких упражнениях есть намеренный недобор 1 подхода, чтобы факт / план не всегда был идеальным;
* отдельное хранилище `progress` или модель `demoProgress` не создавались;
* расчётная логика вкладки `Прогресс` не менялась.

Затронутые файлы:

* `index.html`
* `styles.css`
* `app.js`
* `test/smoke.test.js`
* `README.md`
* `PROJECT_STATUS.md`
* `docs/CODEX_RULES.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `dist/index.html`
* `dist/styles.css`
* `dist/app.js`

Что специально не менялось:

* спортивная логика приложения не менялась;
* расчёты вкладки `Прогресс` не менялись;
* `exerciseLibrary` не менялась;
* текущие 4 тренировки не менялись;
* `plannedSets` не менялся;
* `activeCycle` model не менялась;
* `completedWorkouts` model не менялась;
* блок `Ориентир` не менялся;
* логика замен упражнений не менялась;
* форма подхода не менялась;
* RIR, отказ, техника, разминка / рабочий подход не добавлялись;
* графики и рекомендации веса не добавлялись;
* production-интерфейс без `?dev=1` не получил новых пользовательских блоков.

Текущее состояние после изменения:

* пользователь может открыть `index.html?dev=1`, зайти в `Меню`, загрузить демо-цикл и визуально проверить `Прогресс`;
* перед заменой данных создаётся dev-бэкап текущих localStorage-ключей приложения;
* восстановление возвращает состояние до демо и удаляет dev-бэкап;
* вкладка `Прогресс` по-прежнему считает данные из обычной истории завершённых тренировок, а не из отдельного demo/progress-хранилища;
* обычный сценарий пользователя без `?dev=1` остаётся прежним.

Проверенные документы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `README.md`

Документы, которые изменены:

* `PROJECT_STATUS.md` — зафиксировано текущее изменение;
* `README.md` — добавлена ручная проверка dev-режима и исправлен путь локального запуска на текущую папку проекта;
* `docs/CODEX_RULES.md` — добавлено требование раздела `Как визуально проверить` в финальном отчёте;
* `docs/MASTER_ARCHITECTURE.md` — описан dev-only демо-режим как не-production инструмент визуальной проверки;
* `docs/HYPERTROPHY_RULES.md` — уточнено, что демо-веса не являются спортивной рекомендацией.

Документы, которые не менялись:

* `AGENTS.md` — уже отсылает к `docs/CODEX_RULES.md`, отдельного раздела финального отчёта в нём нет.

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Отказано в доступе`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `134` теста, `134` успешных, ошибок `0`.

Как визуально проверить:

1. Открыть локальный проект с параметром `?dev=1`, например `http://127.0.0.1:5173/index.html?dev=1`.
2. Перейти во вкладку `Меню`.
3. Убедиться, что виден блок `Демо-данные`.
4. Нажать `Загрузить демо-цикл` и подтвердить действие.
5. Перейти во вкладку `Прогресс`.
6. Убедиться, что показано `Выполнено: 20 / 24 тренировок`, видна следующая тренировка по плану, а блок `Последние 10 дней` после раскрытия содержит фактические подходы, касания и `Последний раз`.
7. Вернуться в `Меню` и нажать `Восстановить данные до демо`, чтобы вернуть сохранённое состояние.
8. Открыть приложение без `?dev=1` и убедиться, что блок `Демо-данные` не отображается.

Следующий логичный шаг:

Визуально проверить `Прогресс` и блок `Ориентир` на загруженной демо-истории в браузере, затем отдельной задачей можно улучшать экран `Сегодня` поверх уже существующих расчётов без изменения спортивной модели.

## 18. Предыдущее значимое изменение

Улучшено визуальное отображение вкладки `Прогресс` без изменения расчётной логики.

Что изменено:

* убрана старая декоративная карточка `12 дней серии` из верхней шапки приложения;
* блок `Текущий цикл` стал компактнее: статус остался бейджем, а строки `Выполнено` и `Следующая по плану` выровнены по левому краю;
* длинное название следующей тренировки теперь переносится в вертикальном блоке и не уезжает вправо;
* блок `Последние 10 дней` стал сворачиваемым целиком;
* по умолчанию список мышц в `Последние 10 дней` скрыт;
* кнопка `Развернуть ▼` раскрывает список мышц, повторное нажатие `Свернуть ▲` скрывает список обратно;
* состояние раскрытия хранится только в UI-памяти текущей сессии и не сохраняется в `localStorage`.

Затронутые файлы:

* `index.html`
* `styles.css`
* `app.js`
* `test/smoke.test.js`
* `dist/index.html`
* `dist/styles.css`
* `dist/app.js`
* `README.md`
* `PROJECT_STATUS.md`

Что не трогалось:

* расчёт подходов факт / план не менялся;
* расчёт касаний факт / план не менялся;
* расчёт `Последний раз` не менялся;
* окно 10 дней не менялось;
* отдельное хранилище `progress` не создавалось;
* `activeCycle` model не менялась;
* `completedWorkouts` model не менялась;
* `workoutTemplates` не менялись;
* `exerciseLibrary` не менялась;
* `plannedSets` не менялся;
* библиотека упражнений не менялась;
* текущие 4 тренировки не менялись;
* блок `Ориентир` не менялся;
* логика замен упражнений не менялась;
* форма подхода и поля подхода не менялись;
* RIR, отказ, техника, разминка, графики и рекомендации веса не добавлялись.

Текущее состояние после изменения:

* вкладка `Прогресс` стала короче по умолчанию на мобильном экране;
* блок `Текущий цикл` читается слева направо без перекоса;
* список мышц остаётся доступным по нажатию на `Последние 10 дней`;
* все расчётные значения берутся из прежних источников данных.

Проверенные документы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`
* `README.md`

Документы, которые не менялись:

* `docs/MASTER_ARCHITECTURE.md` — расчёты, архитектура данных, история и `activeCycle` не менялись;
* `docs/HYPERTROPHY_RULES.md` — спортивная логика, правила объёма, касаний и подходов не менялись.

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Отказано в доступе`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `126` тестов, `126` успешных, ошибок `0`.

Следующий логичный шаг:

Вручную проверить вкладку `Прогресс` на телефоне или в узком окне браузера: убедиться, что `Текущий цикл` читается компактно, а блок `Последние 10 дней` раскрывается и сворачивается без изменения значений.

## 19. Предыдущее значимое изменение

Реализована первая рабочая версия вкладки `Прогресс`.

Что изменено:

* вкладка `Прогресс` больше не является заглушкой;
* добавлен блок `Текущий цикл`;
* добавлен блок `Последние 10 дней`;
* для мышц `Грудь`, `Спина`, `Плечи`, `Ноги`, `Бицепс`, `Трицепс` отображаются `Подходы: факт / план`, `Касания: факт / план`, `Последний раз`;
* расчёт текущего цикла использует существующую функцию `getActiveCycleProgress()` и завершённые тренировки текущего `activeCycle.id`;
* следующая тренировка по плану берётся из существующей логики активного цикла;
* факт подходов считается из `completedWorkouts[].exercises[].sets.length`;
* план подходов считается из одного полного круга текущих `workoutTemplates` и `plannedSets`;
* фактическое касание мышцы считается как одна завершённая тренировка в 10-дневном окне, где у этой мышцы есть хотя бы один записанный подход;
* план касаний считается из одного полного круга текущих `workoutTemplates`: одна тренировка с `plannedSets > 0` по мышце даёт одно плановое касание;
* окно `Последние 10 дней` считается по календарным дням: сегодня и предыдущие 9 календарных дней;
* `Последний раз` считается по всей доступной истории завершённых тренировок, а не только по 10-дневному окну;
* старые или неполные записи истории без безопасно определяемой даты, мышцы или подходов пропускаются для расчёта и не ломают вкладку.

Затронутые файлы:

* `index.html`
* `styles.css`
* `app.js`
* `scripts/lint.js`
* `test/smoke.test.js`
* `dist/index.html`
* `dist/styles.css`
* `dist/app.js`
* `README.md`
* `PROJECT_STATUS.md`
* `docs/HYPERTROPHY_RULES.md`
* `docs/MASTER_ARCHITECTURE.md`

Что не трогалось:

* отдельное хранилище `progress` не создавалось;
* данные подходов, касаний и плана не дублировались в новом хранилище;
* библиотека упражнений не менялась;
* текущие 4 активные тренировки не менялись;
* `plannedSets` не менялся;
* `activeCycle` model не менялась;
* модель истории и localStorage-ключи не менялись;
* блок `Ориентир` не менялся;
* логика замен упражнений не менялась;
* форма подхода не менялась;
* RIR, отказ, техника, разминка / рабочий подход не добавлялись;
* графики и рекомендации веса не добавлялись.

Текущее состояние после изменения:

* вкладка `Прогресс` читает данные из существующих `workoutTemplates`, `completedWorkouts`, `exerciseLibrary` и `activeCycle`;
* экран остаётся компактным и мобильным;
* значения выводятся целыми числами, без тоннажа и дробных эффективных подходов;
* история по-прежнему открывается через `Меню` → `История`.

Проверенные документы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `README.md`

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Отказано в доступе`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `124` теста, `124` успешных, ошибок `0`.

Следующий логичный шаг:

Вручную проверить вкладку `Прогресс` на данных реальной истории и затем отдельной задачей углублять экран `Сегодня` на основе уже посчитанных подходов, касаний и последней даты по мышцам.

## 20. Более раннее значимое изменение

Обновлены постоянные инструкции Codex для проекта.

Что изменено:

* корневой `AGENTS.md` сокращён до главного файла правил Codex для этого проекта;
* создан `docs/CODEX_RULES.md` с подробными правилами работы Codex;
* в правилах закреплены ограничения рабочей области, запрет изменений "заодно", обязательная проверка текущей документации перед правкой и запрет крупных рефакторингов без прямого задания;
* в правилах закреплены источники данных: `exerciseLibrary`, `workoutTemplates`, `completedWorkouts`, `activeCycle`;
* в правилах отдельно зафиксировано, что вкладка `Прогресс` должна считать данные из существующих шаблонов, истории, библиотеки и `activeCycle`, без отдельного хранилища `progress`;
* в правилах закреплено, что после любой правки нужно обновлять `PROJECT_STATUS.md` и проверять, какие документы нужно точечно обновить.

Затронутые файлы:

* `AGENTS.md`
* `docs/CODEX_RULES.md`
* `PROJECT_STATUS.md`

Что не трогалось:

* код приложения не менялся;
* `app.js`, `styles.css`, `index.html`, `service-worker.js`, `manifest.webmanifest`, `dist/*`, `test/*` не менялись;
* спортивная логика не менялась;
* библиотека упражнений не менялась;
* текущие 4 активные тренировки не менялись;
* `plannedSets` не менялся;
* `activeCycle` не менялся;
* история и пользовательские данные не менялись;
* блок `Ориентир` не менялся;
* логика замен упражнений не менялась;
* форма подхода не менялась.

Текущее состояние после изменения:

* у проекта есть короткий корневой файл правил `AGENTS.md`;
* подробные постоянные правила Codex вынесены в `docs/CODEX_RULES.md`;
* документационная настройка Codex не меняет пользовательский интерфейс приложения;
* после текущего этапа экран `Прогресс` уже реализует первый рабочий слой аналитики по циклу и мышцам за последние 10 календарных дней.

Проверенные документы:

* `AGENTS.md`
* `PROJECT_STATUS.md`
* `docs/CODEX_RULES.md`
* `docs/MASTER_ARCHITECTURE.md`
* `docs/HYPERTROPHY_RULES.md`
* `README.md`

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Отказано в доступе`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `121` тест, `121` успешный, ошибок `0`.

Следующий логичный шаг:

Первый рабочий слой вкладки `Прогресс` уже реализован; следующий шаг — вручную проверить его на реальной истории и затем отдельной задачей углублять экран `Сегодня`.

## 21. Более раннее значимое изменение

Точечно исправлена логика блока `Ориентир`: `Лучшее в цикле` теперь выбирается по сопоставимым плановым профилям, а дополнительные и неполные подходы отображаются компактными метками без изменения шаблонов тренировок, `plannedSets`, библиотеки упражнений, `activeCycle`, ключей localStorage, истории, сброса цикла, выбора тренировки по плану и вкладки `Прогресс`.

Что изменено:

* `Лучшее в цикле` теперь считает score только по первым `plannedSets` подходам;
* если есть хотя бы один полный профиль (`sets.length >= plannedSets`), неполные профили не конкурируют с полными;
* если полных профилей нет, выбирается лучший доступный неполный профиль;
* дополнительные подходы не дают автоматического преимущества при выборе `Лучшее в цикле`;
* дополнительные подходы отображаются в профиле как `+N доп.`;
* неполные профили отображаются в профиле как `N из plannedSets`;
* `Предыдущий раз` по-прежнему выбирается как самое свежее завершённое выполнение в том же контексте и тоже показывает `+N доп.` или `N из plannedSets` при необходимости;
* после UX-чистки блока тренировки `Ориентир` расположен сразу после диапазона повторений, а строка отдыха и подсказка техники больше не выводятся в рабочей карточке;
* тесты расширены под плановые профили, дополнительные подходы, неполные профили и строгий ключ сравнения.

Затронутые файлы:

* `app.js`
* `dist/app.js`
* `dist/styles.css`
* `test/smoke.test.js`
* `README.md`
* `PROJECT_STATUS.md`
* `docs/HYPERTROPHY_RULES.md`
* `docs/MASTER_ARCHITECTURE.md`

Что теперь работает:

* `Ориентир` читает только массив завершённых тренировок, а не визуальный экран `История`;
* сравнение идёт строго по ключу `cycleId + templateId + slotId + selectedExerciseId`;
* score для `Лучшее в цикле` не учитывает подходы сверх `plannedSets`;
* старые записи без `cycleId` безопасно игнорируются;
* одинаковые упражнения из разных `templateId` или разных `slotId` не смешиваются;
* текущая незавершённая тренировка и добавленные прямо сейчас подходы не учитываются до завершения тренировки;
* дополнительные подходы сохраняются в истории и видны в `Ориентир` как компактная метка, но не усиливают score;
* экран `История` сохранил прежний формат отображения подходов `кг × повторы`.

Что не трогалось:

* текущие 4 активные тренировки не менялись;
* плановые подходы не менялись;
* порядок и состав упражнений в шаблонах не менялись;
* модель сохранения завершённых тренировок не менялась;
* `activeCycle` model не менялась;
* `templateSnapshot` model не менялась;
* существующий ключ истории `hypertrophy_pwa_completed_workouts_v1` сохранён;
* библиотека упражнений не менялась;
* логика прямого и косвенного объёма не менялась;
* механика замены упражнения внутри слота не менялась;
* логика сброса цикла, выбора тренировки по плану, предупреждения `Не по плану` и фиксации замен по `templateId` не менялась;
* форма записи подхода, веса, повторы, вкладка `Прогресс`, графики и рекомендации веса не добавлялись и не менялись.

Что осталось не сделано:

* экран `Сегодня` по-прежнему не строит автоматическую рекомендацию следующей тренировки;
* 10-дневный цикл объёма и продвинутая аналитика пока не реализованы;
* блок `Ориентир` не является рекомендацией веса и не показывает “лучшее за всё время” или сравнение между циклами.

Проверки после изменения:

* `node --check app.js` — не запустилось через системный `node`: `Access is denied`;
* `node scripts/build.js` — не запустилось через системный `node`: `Отказано в доступе`;
* `node scripts/lint.js` — не запустилось через системный `node`: `Access is denied`;
* `node --test` — не запустилось через системный `node`: `Access is denied`;
* bundled Node: `node --check app.js` — пройдено;
* bundled Node: `node scripts/build.js` — пройдено, `Build completed: dist/`;
* bundled Node: `node scripts/lint.js` — пройдено, `Lint passed.`;
* bundled Node: `node --test` — пройдено, `121` тест, `121` успешный, ошибок `0`.

Следующий логичный шаг:

Вручную проверить в активном цикле два завершённых результата одного `templateId + slotId + selectedExerciseId`: один полный плановый профиль и один с дополнительными подходами, чтобы убедиться, что `Лучшее в цикле` не получает преимущество от подходов сверх `plannedSets`.

## 22. Унификация диапазонов повторений

В библиотеке упражнений проведена точечная унификация `repRange`, чтобы убрать избыточные пересекающиеся диапазоны (12-20 и 10-20), оставив более собранные профили для не-икровых мышц.

Что изменено:
* 31 упражнение (грудь, спина, плечи, бицепс, квадрицепс, задняя поверхность бедра, ягодицы) с `12-20` или `10-20` переведены на `10-15`.
* 2 упражнения на икры (`seated-calf-raise`, `leg-press-calf-raise`) переведены с `10-20` на `15-20`.
* В `test/smoke.test.js` обновлены ожидаемые демо-данные и добавлены 2 новых теста, проверяющих, что в библиотеке больше нет не-икровых упражнений с `12-20` или `10-20`, а у икр установлен `15-20`.

Затронутые файлы:
* `app.js`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`

Что специально не трогалось:
* логика "Ориентира" и "Силового прогресса";
* алгоритмы проверки `isReadyForSmallWeightStep(...)` и `getReferenceTaskText(...)`;
* названия упражнений и их `id`;
* `workoutTemplates`;
* структура `completedWorkouts`.

Проверки после изменения:
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, обновлён `dist/app.js`;
* `node scripts/lint.js` — пройдено;
* `node --test` — пройдено, 156 из 156 тестов, 0 ошибок.

Примечание:
* Новый тест проверки отсутствия `12-20` и `10-20` у не-икровых упражнений использует `JSON.stringify` / `JSON.parse`, чтобы массивы из VM-контекста корректно сравнивались в `node:assert/strict`.

## 23. Аккордеон в блоке "Силовой прогресс"

Что изменено:
* блок `Силовой прогресс` на вкладке `Прогресс` теперь работает как аккордеон;
* по умолчанию все карточки тренировок свернуты;
* клик по карточке раскрывает только её одну и автоматически сворачивает ранее открытую;
* повторный клик по уже раскрытой карточке снова сворачивает её;
* состояние раскрытия не сохраняется в `localStorage`.

Изменённые файлы:
* `app.js`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`
* `dist/app.js` — обновлён сборкой

Что специально не трогалось:
* расчёты блока `Силовой прогресс`;
* блок `Ориентир`;
* `activeCycle`;
* `completedWorkouts`;
* `workoutTemplates`;
* `exerciseLibrary`;
* dev-demo режим;
* диапазоны повторов;
* тексты категорий;
* другие вкладки.

Тесты:
* добавлен smoke-тест на аккордеон блока `Силовой прогресс`;
* проверяются стартовое свёрнутое состояние, раскрытие первой карточки, переключение на вторую, повторный клик по раскрытой карточке, ограничение максимум одной раскрытой карточкой и отсутствие сохранения UI-состояния между перезапусками.

Проверки после изменения:
* системный `node` в окружении недоступен (`CommandNotFoundException`), поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `157` из `157` тестов, `0` ошибок.

## 24. Упрощение блока "Детали по мышцам"

Что изменено:
* блок `Детали по мышцам` на вкладке `Прогресс` упрощён;
* в строках мышц теперь показывается только последнее касание мышцы;
* количество подходов и количество касаний убраны из отображения;
* текст `Справка за последние 10 календарных дней: сегодня и предыдущие 9 дней.` убран из интерфейса блока.

Изменённые файлы:
* `app.js`
* `index.html`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`
* `dist/app.js` — обновлён сборкой
* `dist/index.html` — обновлён сборкой

Что специально не трогалось:
* логика расчёта последнего касания;
* порядок мышц;
* поведение раскрытия и сворачивания блока;
* блок `Контроль мышц`;
* блок `Силовой прогресс`;
* блок `Ориентир`;
* `activeCycle`, `completedWorkouts`, `workoutTemplates`, `exerciseLibrary`;
* dev-demo режим.

Тесты:
* обновлены проверки блока `Детали по мышцам`;
* подтверждено, что строки показывают последнее касание мышцы;
* подтверждено, что строки больше не показывают подходы и количество касаний;
* подтверждено, что старый текст про справку за 10 дней больше не отображается;
* подтверждено, что блоки `Контроль мышц` и `Силовой прогресс` продолжают работать как раньше.

Проверки после изменения:
* системный `node` в окружении недоступен, поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `157` из `157` тестов, `0` ошибок.

## 25. Автопрокрутка к раскрываемым блокам

Что изменено:
* добавлена автопрокрутка к началу карточки упражнения при раскрытии на вкладке `Тренировка`;
* добавлена автопрокрутка к началу карточки тренировки при раскрытии в блоке `Силовой прогресс`;
* добавлена автопрокрутка к началу блока `Детали по мышцам` при раскрытии;
* при сворачивании карточек и блока автопрокрутка не выполняется.

Изменённые файлы:
* `app.js`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`
* `dist/app.js` — обновлён сборкой

Что специально не трогалось:
* расчёты `Силового прогресса`;
* блок `Ориентир`;
* `activeCycle`;
* `completedWorkouts`;
* `workoutTemplates`;
* `exerciseLibrary`;
* dev-demo режим;
* диапазоны повторов;
* тексты категорий;
* логика раскрытия, кроме добавления прокрутки после раскрытия;
* `localStorage` и сохранение состояния прокрутки.

Тесты:
* добавлены проверки автопрокрутки для раскрытия карточки упражнения;
* добавлены проверки автопрокрутки для раскрытия карточки в `Силовом прогрессе`;
* добавлены проверки автопрокрутки для раскрытия блока `Детали по мышцам`;
* подтверждено, что при сворачивании автопрокрутка не вызывается;
* подтверждено, что данные и расчёты `Силового прогресса` не меняются.

Проверки после изменения:
* системный `node` в окружении недоступен, поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/build.js` — пройдено, `Build completed: dist/`;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `160` из `160` тестов, `0` ошибок.

## 26. Внутренний аккордеон упражнений в `Силовом прогрессе`

Что изменено:
* верхний уровень вкладки `Прогресс` и карточек тренировок остался прежним: по умолчанию карточки свёрнуты, краткая сводка до раскрытия не менялась;
* после нажатия `Развернуть` в карточке тренировки теперь открывается список упражнений, а не мгновенная полная длинная раскладка по всем упражнениям;
* для каждого упражнения показываются номер, название и кнопка `Подробнее`;
* внутри одной раскрытой тренировки одновременно может быть раскрыто максимум одно упражнение; повторное нажатие его сворачивает, а открытие другого автоматически закрывает предыдущее;
* полная раскладка упражнения сохранена на тех же данных и в том же порядке, но подпись `Категория` переименована в `Динамика цикла`;
* для внутреннего раскрытия использован тот же подход автопрокрутки, что и у внешнего аккордеона карточек тренировок;
* добавлено минимальное визуальное разделение блоков упражнений без радикального изменения общего дизайна.

Что специально не менялось:
* расчёты `Силового прогресса`;
* спортивная логика приложения;
* категории прогресса, ключи `localStorage`, структура `completedWorkouts` и `activeCycle`.

Изменённые файлы:
* `app.js`
* `styles.css`
* `PROJECT_STATUS.md`

Проверки после изменения:
* системные `node` и `npm` в окружении недоступны, поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `160` из `160` тестов, `0` ошибок;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.

## 29. Логика главного статуса в `Силовом прогрессе`

Что изменено:
* исправлен приоритет главного статуса в `Силовом прогрессе`: если в текущем цикле уже есть закреплённый рост рабочего веса, последняя `heavy`-попытка большего веса больше не перебивает статус `Вес вырос`;
* тот же принцип теперь распространяется и на сценарий роста повторов при том же рабочем весе: `Повторы выросли` тоже не перебиваются одной последней неудачной попыткой большего веса;
* в деталях упражнения `Прогресс веса` снова показывает прирост лучшего рабочего профиля от старта, если такой прирост уже закреплён;
* для случаев, где главный статус остаётся `Вес вырос` или `Повторы выросли`, но последняя попытка большего веса была неудачной, добавлена отдельная поясняющая строка `Последняя попытка`;
* `Ориентир` по смыслу не менялся и по-прежнему строит `Задачу сегодня` по последней попытке через существующую общую аналитику.

Что специально не менялось:
* общий аналитический слой `analyzeSetProfile`, `getComparableReferenceEntries`, `getExerciseReferenceAnalytics`, `getReferenceTaskText`;
* смысл и поведение блока `Ориентир` во вкладке `Тренировка`;
* структура `completedWorkouts`, `activeCycle`, `localStorage`-ключи, библиотека упражнений и шаблоны тренировок.

Изменённые файлы:
* `app.js`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`

Тесты:
* обновлён сценарий, где уже есть закреплённый рост рабочего веса и после него идёт последняя `heavy`-попытка большего веса: теперь ожидается `weight_up`, сохранение `bestText`, последней `heavy`-попытки в `previousText` и отдельной строки `Последняя попытка`;
* добавлен сценарий, где есть только стартовый рабочий профиль и затем неудачная попытка большего веса: статус остаётся `failed_weight_attempt`;
* добавлен сценарий, где при том же весе улучшились повторы, а затем была последняя `heavy`-попытка большего веса: статус остаётся `reps_up`.

Проверки после изменения:
* системные `node` и `npm` в окружении недоступны, поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `162` из `162` тестов, `0` ошибок;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.

## 28. Свернутые карточки `Силового прогресса` скрывают нулевые категории

Что изменено:
* в свернутых карточках тренировок блока `Силовой прогресс` теперь показываются только те категории, у которых значение больше `0`;
* порядок отображения ненулевых категорий приведён к отдельному UI-порядку: `Вес вырос`, `Повторы выросли`, `Попытка веса не закрепилась`, `Без явного прогресса`, `Недостаточно данных`;
* если у карточки остаётся только одна ненулевая категория, показывается только она;
* добавлен нейтральный fallback `Нет данных для отображения` на случай карточки без ненулевых значений;
* кнопка `Развернуть`, внутренний аккордеон упражнений, `Подробнее` и автопрокрутка остались без изменений.

Что специально не менялось:
* расчёты `Силового прогресса`;
* спортивная логика приложения;
* категории прогресса как сущности, `localStorage`-ключи, структура `completedWorkouts`, `activeCycle`, библиотека упражнений и шаблоны тренировок.

Изменённые файлы:
* `app.js`
* `styles.css`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`

Проверки после изменения:
* системные `node` и `npm` в окружении недоступны, поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `160` из `160` тестов, `0` ошибок;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.

## 27. Исправление верстки и скрытия внутреннего аккордеона упражнений в `Прогрессе`

Что исправлено:
* устранена визуальная ошибка, из-за которой подробности упражнений внутри раскрытой карточки `Силового прогресса` были видны сразу после нажатия `Развернуть`;
* причина была в сочетании атрибута `hidden` и CSS-правила `display: grid` у блока подробностей: скрытие размечалось корректно, но стиль перебивал его в браузере;
* добавлено явное правило `.progress-strength-exercise-details[hidden] { display: none; }`, поэтому после раскрытия тренировки сначала виден только список упражнений и кнопки `Подробнее`;
* исправлена мобильная раскладка шапки упражнения: название теперь идёт отдельной строкой, кнопка располагается ниже и не выталкивает карточку за пределы экрана;
* сохранено текущее поведение внутреннего аккордеона: одновременно раскрывается максимум одно упражнение, повторное нажатие снова сворачивает его;
* сохранены подпись `Динамика цикла`, текущая автопрокрутка и порядок данных в подробной раскладке.

Что специально не менялось:
* спортивная логика приложения;
* расчёты `Силового прогресса`;
* категории прогресса, `localStorage`-ключи, структура `completedWorkouts`, `activeCycle`, библиотека упражнений и шаблоны тренировок.

Изменённые файлы:
* `app.js`
* `styles.css`
* `test/smoke.test.js`
* `PROJECT_STATUS.md`

Проверки после изменения:
* системные `node` и `npm` в окружении недоступны, поэтому проверки запущены через bundled Node;
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено, `Lint passed.`;
* `node --test` — пройдено, `160` из `160` тестов, `0` ошибок;
* `node scripts/build.js` — пройдено, `Build completed: dist/`.
# 46. История: синхронизация открытого состояния и сброс кэша

Что изменено:
* в `service-worker.js` увеличена версия кэша с `hypertrophy-pwa-v1` до `hypertrophy-pwa-v2`, чтобы браузер не продолжал отдавать старые `app.js` и `styles.css` после обновления дизайна;
* в `app.js` для `renderHistory()` у уже раскрытой карточки сразу рендерится `.history-details.is-open`, чтобы визуальное состояние совпадало с состоянием раскрытия сразу после полного рендера;
* после сборки обновился `dist/app.js`, чтобы в собранной версии тоже применился тот же UI-фикс;
* логика раскрытия через DOM-синхронизацию и существующий accordion-переход не менялись.

Какие файлы изменены:
* `service-worker.js`;
* `app.js`;
* `PROJECT_STATUS.md`.

Что специально не менялось:
* спортивная логика, расчёты, история и пользовательские данные;
* библиотека упражнений, шаблоны тренировок, `plannedSets`, `activeCycle`;
* форма подхода;
* `localStorage`;
* другие файлы проекта.
## 47. Выравнивание общей геометрии экранов и hero-иконок

Что изменено:
* в `styles.css` общая ширина контейнера `.app-shell` переведена с `min(440px, 100vw)` на `min(440px, 100%)` с `max-width: 440px`, чтобы экраны больше не меняли рабочую ширину из-за разницы между `vw` и клиентской шириной документа;
* в `styles.css` для `html` добавлен `scrollbar-gutter: stable`, поэтому ширина layout не прыгает между экранами с прокруткой и без неё, а `Меню`, `История` и остальные вкладки используют один и тот же горизонтальный размер;
* в `styles.css` удалено мобильное `flex-direction: column` у `.topbar`, которое больше не нужно после перехода hero-слоя на абсолютное позиционирование и могло вносить лишнюю screen-specific разницу;
* в `styles.css` для `.topbar-hero` задана единая правая hero-зона: `right: 10px`, `width: 42%`, `max-width: 146px`; высота, `padding`, `margin` и `border-radius` самого верхнего блока не менялись;
* в `styles.css` hero-изображение оставлено декоративным слоем внутри существующей карточки, но выровнено по общему стандарту: `width: 100%`, `height: 88%`, `object-fit: contain`, `object-position: right center`, `pointer-events: none`;
* в `styles.css` обновлены индивидуальные CSS-переменные выравнивания hero-иконок:
  `today` — `scale: 1.06`, `translateX: 0`, `translateY: 6px`;
  `workout` — `scale: 1`, `translateX: 0`, `translateY: 4px`;
  `progress` — `scale: 0.92`, `translateX: 0`, `translateY: 2px`;
  `menu` — `scale: 0.84`, `translateX: 0`, `translateY: 2px`;
* в `service-worker.js` версия кэша повышена до `hypertrophy-pwa-v4`, чтобы браузер забрал обновлённые `styles.css` и hero-настройки вместо старой закэшированной версии;
* соответствие экранов hero-картинкам не менялось: `Сегодня -> hero-today`, `Тренировка -> hero-workout`, `Прогресс -> hero-progress`, `Меню / История / Библиотека -> hero-menu`.

Какие файлы изменены:
* `styles.css`;
* `service-worker.js`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Что специально не менялось:
* высота, `padding`, `margin` и `border-radius` верхнего блока;
* спортивная логика, библиотека упражнений, шаблоны тренировок, `plannedSets`, `activeCycle`, расчёты прогресса, подходов, касаний и истории;
* форма подхода, `localStorage` и пользовательские данные;
* `app.js`, потому что соответствие экранов и hero-изображений уже было задано корректно.
## 48. РђРІС‚РѕРїСЂРѕРєСЂСѓС‚РєР° Р°РєРєРѕСЂРґРµРѕРЅР° "Р”РµС‚Р°Р»Рё РїРѕ РјС‹С€С†Р°Рј"

Р§С‚Рѕ РёР·РјРµРЅРµРЅРѕ:
* РІ `app.js` РґР»СЏ Р±Р»РѕРєР° `Р”РµС‚Р°Р»Рё РїРѕ РјС‹С€С†Р°Рј` РїРµСЂРµРёСЃРїРѕР»СЊР·РѕРІР°РЅР° СЃСѓС‰РµСЃС‚РІСѓСЋС‰Р°СЏ РѕР±С‰Р°СЏ Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєР° `scrollElementIntoView(selector)`, РєРѕС‚РѕСЂР°СЏ СѓР¶Рµ РёСЃРїРѕР»СЊР·СѓРµС‚СЃСЏ РІ РґСЂСѓРіРёС… Р°РєРєРѕСЂРґРµРѕРЅР°С….
* Р’ `renderProgress()` РІРЅРµС€РЅСЏСЏ РєР°СЂС‚РѕС‡РєР° СЌС‚РѕРіРѕ Р±Р»РѕРєР° РїРѕРјРµС‡Р°РµС‚СЃСЏ Р°С‚СЂРёР±СѓС‚РѕРј `data-progress-window-card="true"`, Р° РІ `toggleProgressWindow()` РїСЂРё СЂР°СЃРєСЂС‹С‚РёРё РІС‹Р·С‹РІР°РµС‚СЃСЏ С‚РѕС‚ Р¶Рµ helper СЃ РїСЂРѕРєСЂСѓС‚РєРѕР№ Рє СЌС‚РѕР№ РІРЅРµС€РЅРµР№ РєР°СЂС‚РѕС‡РєРµ, Р° РЅРµ Рє РІРЅСѓС‚СЂРµРЅРЅРµРјСѓ `#progress-window-content`.
* РђРІС‚РѕРїСЂРѕРєСЂСѓС‚РєР° РїРѕ-РїСЂРµР¶РЅРµРјСѓ СЃСЂР°Р±Р°С‚С‹РІР°РµС‚ С‚РѕР»СЊРєРѕ РїСЂРё СЂР°СЃРєСЂС‹С‚РёРё; РїСЂРё СЃРІРѕСЂР°С‡РёРІР°РЅРёРё РїРѕРІРµРґРµРЅРёРµ РЅРµ РјРµРЅСЏР»РѕСЃСЊ.

РљР°РєРёРµ С„Р°Р№Р»С‹ РёР·РјРµРЅРµРЅС‹:
* `app.js`;
* `PROJECT_STATUS.md`;
* `dist/app.js` РїРѕСЃР»Рµ СЃР±РѕСЂРєРё.

Р§С‚Рѕ СЃРїРµС†РёР°Р»СЊРЅРѕ РЅРµ РјРµРЅСЏР»РѕСЃСЊ:
* РЅРѕРІР°СЏ РѕС‚РґРµР»СЊРЅР°СЏ СЃРёСЃС‚РµРјР° Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєРё РЅРµ РґРѕР±Р°РІР»СЏР»Р°СЃСЊ;
* `styles.css`, РІРёР·СѓР°Р»СЊРЅС‹Р№ РґРёР·Р°Р№РЅ Р±Р»РѕРєР°, СЃРїРѕСЂС‚РёРІРЅР°СЏ Р»РѕРіРёРєР°, СЂР°СЃС‡С‘С‚С‹ РїСЂРѕРіСЂРµСЃСЃР° Рё РїРѕР»СЊР·РѕРІР°С‚РµР»СЊСЃРєРёРµ РґР°РЅРЅС‹Рµ РЅРµ С‚СЂРѕРіР°Р»РёСЃСЊ.
РЈС‚РѕС‡РЅРµРЅРёРµ Рє `## 48`: С„РёРЅР°Р»СЊРЅРѕРµ РїРѕРґРєР»СЋС‡РµРЅРёРµ РІ `app.js` РѕСЃС‚Р°РІР»СЏРµС‚ РІС‹Р·РѕРІ СѓР¶Рµ СЃСѓС‰РµСЃС‚РІСѓСЋС‰РµРіРѕ `scrollElementIntoView(selector)` РґР»СЏ `#progress-window-content` РїРѕСЃР»Рµ `renderProgress()` Рё СЃСЂР°Р±Р°С‚С‹РІР°РµС‚ С‚РѕР»СЊРєРѕ РїСЂРё СЂР°СЃРєСЂС‹С‚РёРё.
РЈС‚РѕС‡РЅРµРЅРёРµ Рє `## 48`: РґР»СЏ Р±Р»РѕРєР° `Р”РµС‚Р°Р»Рё РїРѕ РјС‹С€С†Р°Рј` target Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєРё РІ `app.js` Р·Р°РјРµРЅС‘РЅ СЃ `#progress-window-content` РЅР° СЃС‚Р°Р±РёР»СЊРЅС‹Р№ РІРЅРµС€РЅРёР№ `#progress-window-toggle-btn`, С‡С‚РѕР±С‹ РїСЂРё СЂР°СЃРєСЂС‹С‚РёРё РїРѕРґС‚СЏРіРёРІР°Р»СЃСЏ Рє РІРµСЂС…Сѓ СЌРєСЂР°РЅР° РЅР°С‡Р°Р»Рѕ Р°РєРєРѕСЂРґРµРѕРЅР°, Р° РЅРµ РІРЅСѓС‚СЂРµРЅРЅРёР№ Р°РЅРёРјРёСЂСѓРµРјС‹Р№ РєРѕРЅС‚РµРЅС‚.
## 49. РќРѕСЂРјР°Р»РёР·Р°С†РёСЏ Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєРё "Р”РµС‚Р°Р»Рё РїРѕ РјС‹С€С†Р°Рј"

Р§С‚Рѕ РёР·РјРµРЅРµРЅРѕ:
* РІ `app.js` РґР»СЏ Р°РєРєРѕСЂРґРµРѕРЅР° `РџСЂРѕРіСЂРµСЃСЃ -> Р”РµС‚Р°Р»Рё РїРѕ РјС‹С€С†Р°Рј` СѓР±СЂР°РЅ РЅРµСѓРґР°С‡РЅС‹Р№ target `#progress-window-toggle-btn`.
* Р’ `renderProgress()` РІРЅРµС€РЅСЏСЏ РєР°СЂС‚РѕС‡РєР° Р°РєРєРѕСЂРґРµРѕРЅР° РїРѕРјРµС‡Р°РµС‚СЃСЏ `data-progress-window-card="true"`.
* Р’ `toggleProgressWindow()` РїРѕСЃР»Рµ `renderProgress()` РїСЂРё СЂР°СЃРєСЂС‹С‚РёРё РїРµСЂРµРёСЃРїРѕР»СЊР·СѓРµС‚СЃСЏ СЃСѓС‰РµСЃС‚РІСѓСЋС‰РёР№ `scrollElementIntoView(selector)` СЃ selector `[data-progress-window-card="true"]`.
* РџР°С‚С‚РµСЂРЅ С‚РµРїРµСЂСЊ С‚Р°РєРѕР№ Р¶Рµ, РєР°Рє Сѓ СЂР°Р±РѕС‡РёС… Р°РєРєРѕСЂРґРµРѕРЅРѕРІ `РЎРёР»РѕРІРѕРіРѕ РїСЂРѕРіСЂРµСЃСЃР°`: РїРѕСЃР»Рµ РѕР±РЅРѕРІР»РµРЅРёСЏ DOM СЃРєСЂРѕР»Р» РёРґС‘С‚ Рє СЃС‚Р°Р±РёР»СЊРЅРѕРјСѓ РІРЅРµС€РЅРµРјСѓ `data-*`-СЏРєРѕСЂСЋ.
* `test/smoke.test.js` РѕР±РЅРѕРІР»С‘РЅ С‚РѕР»СЊРєРѕ РґР»СЏ СѓСЃС‚Р°СЂРµРІС€РµРіРѕ РѕР¶РёРґР°РЅРёСЏ: РѕРЅ Р±РѕР»СЊС€Рµ РЅРµ РїСЂРѕРІРµСЂСЏРµС‚ СЃРєСЂРѕР»Р» Рє РІРЅСѓС‚СЂРµРЅРЅРµРјСѓ `#progress-window-content`, Р° РїСЂРѕРІРµСЂСЏРµС‚ СЃРєСЂРѕР»Р» Рє РІРЅРµС€РЅРµР№ РєР°СЂС‚РѕС‡РєРµ.

Р§С‚Рѕ РЅРµ РјРµРЅСЏР»РѕСЃСЊ:
* РЅРѕРІР°СЏ СЃРёСЃС‚РµРјР° Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєРё РЅРµ СЃРѕР·РґР°РІР°Р»Р°СЃСЊ;
* `styles.css`, РґРёР·Р°Р№РЅ, РґСЂСѓРіРёРµ Р°РєРєРѕСЂРґРµРѕРЅС‹, СЃРїРѕСЂС‚РёРІРЅР°СЏ Р»РѕРіРёРєР°, СЂР°СЃС‡С‘С‚С‹, РґР°РЅРЅС‹Рµ Рё `localStorage` РЅРµ С‚СЂРѕРіР°Р»РёСЃСЊ.
## 50. РћС‚Р»РѕР¶РµРЅРЅР°СЏ Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєР° "Р”РµС‚Р°Р»Рё РїРѕ РјС‹С€С†Р°Рј"

Р§С‚Рѕ РёР·РјРµРЅРµРЅРѕ:
* Р’ `app.js` СЃРѕС…СЂР°РЅС‘РЅ СЃС‚Р°Р±РёР»СЊРЅС‹Р№ РІРЅРµС€РЅРёР№ target `[data-progress-window-card="true"]` РґР»СЏ Р°РєРєРѕСЂРґРµРѕРЅР° `РџСЂРѕРіСЂРµСЃСЃ -> Р”РµС‚Р°Р»Рё РїРѕ РјС‹С€С†Р°Рј`.
* Р’ `toggleProgressWindow()` РІС‹Р·РѕРІ `scrollElementIntoView(selector)` РїРµСЂРµРЅРµСЃС‘РЅ РїРѕСЃР»Рµ `renderProgress()` РЅР° РґРІР° `requestAnimationFrame`, С‡С‚РѕР±С‹ Р±СЂР°СѓР·РµСЂ СѓСЃРїРµР» РїСЂРёРјРµРЅРёС‚СЊ РёР·РјРµРЅРµРЅРёСЏ DOM/layout РґР»СЏ CSS-Р°РєРєРѕСЂРґРµРѕРЅР° СЃ `max-height`.
* РџСЂРё СЃРІРѕСЂР°С‡РёРІР°РЅРёРё Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєР° РЅРµ РІС‹Р·С‹РІР°РµС‚СЃСЏ; РґР»СЏ СЃСЂРµРґ Р±РµР· `requestAnimationFrame` РѕСЃС‚Р°РІР»РµРЅ СЃРёРЅС…СЂРѕРЅРЅС‹Р№ fallback.

Р§С‚Рѕ РЅРµ РјРµРЅСЏР»РѕСЃСЊ:
* РЅРѕРІР°СЏ СЃРёСЃС‚РµРјР° Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєРё РЅРµ СЃРѕР·РґР°РІР°Р»Р°СЃСЊ;
* `test/smoke.test.js` РІ СЌС‚РѕРј С€Р°РіРµ РЅРµ РјРµРЅСЏР»СЃСЏ, С‚Р°Рє РєР°Рє СѓР¶Рµ РїСЂРѕРІРµСЂСЏРµС‚ РїСЂР°РІРёР»СЊРЅС‹Р№ РІРЅРµС€РЅРёР№ target;
* `styles.css`, РґРёР·Р°Р№РЅ, РґСЂСѓРіРёРµ Р°РєРєРѕСЂРґРµРѕРЅС‹, СЃРїРѕСЂС‚РёРІРЅР°СЏ Р»РѕРіРёРєР°, СЂР°СЃС‡С‘С‚С‹, РґР°РЅРЅС‹Рµ Рё `localStorage` РЅРµ С‚СЂРѕРіР°Р»РёСЃСЊ.
## 51. РћР±РЅРѕРІР»РµРЅРёРµ hero-РёРєРѕРЅРѕРє СЃ С‚РµРјРё Р¶Рµ РёРјРµРЅР°РјРё

Р§С‚Рѕ РїСЂРѕРІРµСЂРµРЅРѕ:
* РќРѕРІС‹Рµ hero-РёРєРѕРЅРєРё Р»РµР¶Р°С‚ РІ `icons/hero/` СЃ С‚РµРјРё Р¶Рµ РёРјРµРЅР°РјРё, РєРѕС‚РѕСЂС‹Рµ СѓР¶Рµ РёСЃРїРѕР»СЊР·СѓСЋС‚СЃСЏ РІ РїСЂРёР»РѕР¶РµРЅРёРё: `hero-today.png .png`, `hero-workout.png.png`, `hero-progress.png.png`, `hero-menu.png .png`.
* РўРµРєСѓС‰РёРµ РїСѓС‚Рё РІ `app.js`, `index.html` Рё `service-worker.js` СѓР¶Рµ СЃРѕРІРїР°РґР°СЋС‚ СЃ СЌС‚РёРјРё С„Р°Р№Р»Р°РјРё, РїРѕСЌС‚РѕРјСѓ СЃРёСЃС‚РµРјР° РїРѕРґРєР»СЋС‡РµРЅРёСЏ hero-РёРєРѕРЅРѕРє РЅРµ РјРµРЅСЏР»Р°СЃСЊ.
* `service-worker.js` РѕР±РЅРѕРІР»С‘РЅ С‚РѕР»СЊРєРѕ РІ С‡Р°СЃС‚Рё РІРµСЂСЃРёРё РєСЌС€Р°: `hypertrophy-pwa-v4` -> `hypertrophy-pwa-v5`, С‡С‚РѕР±С‹ PWA РЅРµ РґРµСЂР¶Р°Р»Р° СЃС‚Р°СЂС‹Рµ hero-РёР·РѕР±СЂР°Р¶РµРЅРёСЏ.

Р§С‚Рѕ РЅРµ РјРµРЅСЏР»РѕСЃСЊ:
* `app.js`, `index.html`, `styles.css`, layout, СЂР°Р·РјРµСЂС‹, РїРѕР·РёС†РёРѕРЅРёСЂРѕРІР°РЅРёРµ, РјР°СЃС€С‚Р°Р±С‹ hero-РёРєРѕРЅРѕРє Рё РёС… Р»РѕРіРёРєР° РїРѕРґРєР»СЋС‡РµРЅРёСЏ.
* РЎРїРѕСЂС‚РёРІРЅР°СЏ Р»РѕРіРёРєР°, СЂР°СЃС‡С‘С‚С‹, РґР°РЅРЅС‹Рµ, `localStorage`, Р°РєРєРѕСЂРґРµРѕРЅС‹ Рё Р°РІС‚РѕРїСЂРѕРєСЂСѓС‚РєР° РЅРµ С‚СЂРѕРіР°Р»РёСЃСЊ.

## 72. Верхний монитор прогресса как главный пульт

Что изменено:
* во вкладке `Прогресс` верхняя карточка больше не дублирует заголовок вкладки, описание, программу и следующую тренировку;
* переключатель `За цикл / Текущий блок` оставлен наверху карточки;
* гейдж выполнения периода перенесён в центр и увеличен, при этом использует существующий SVG-гейдж приложения;
* под гейджем размещены основные метрики силовой динамики: `Вес вырос`, `Повторы выросли`, `Без прогресса`; `Не закрепился` выводится только если таких упражнений больше нуля;
* строка `Мало данных` не выводится в главный блок, вместо неё используется краткое пустое состояние;
* отдельная карточка с большими метриками `Силовой прогресс` удалена как дублирующая;
* карточка текущего блока `Блок N из ...` теперь скрыта по умолчанию и открывается через гейдж/подсказку, чтобы не дублировать число на спидометре;
* клики по метрикам верхнего блока открывают существующий аккордеон `Подробная силовая динамика`, прокручивают к нему и применяют фильтр по выбранной метрике;
* подробная динамика продолжает показывать упражнения в контексте тренировочного шаблона, а не как отдельные упражнения в вакууме;
* для режима `Текущий блок` силовые метрики берутся только по уже закрытым тренировкам текущего блока, а расчёт прогресса сам использует существующую историю упражнения в текущем цикле.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `styles.css`;
* `service-worker.js` — версия кэша обновлена до `hypertrophy-pwa-v9`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Что специально не менялось:
* спортивная логика расчёта прогресса: первичным остаётся рост веса, вторичным рост повторов, затем не закрепившаяся попытка веса и отсутствие явного прогресса;
* библиотека упражнений, тренировочные шаблоны, `plannedSets`, `activeCycle`, `completedWorkouts`, экспорт/импорт и `localStorage`;
* форма подходов, история тренировок и логика завершения тренировки.

Проверки:
* `node --check app.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check scripts/build.js` — пройдено;
* `node --check scripts/lint.js` — пройдено;
* `node --check scripts/mobile-pwa-smoke.js` — пройдено;
* `node --check test/smoke.test.js` — пройдено;
* `npm run lint` — пройдено;
* `npm run build` — пройдено;
* `npm test` — 196/196 пройдено;
* `npm run smoke:pwa` без `CHROME_PATH` не выполнен из-за отсутствия Chrome/Edge в контейнере;
* `CHROME_PATH=/usr/bin/chromium npm run smoke:pwa` не выполнен из-за прежнего `ECONNRESET` в среде контейнера.

## 73. Финализация верхнего блока прогресса и выполнения цикла

Что изменено:
* верхний гейдж во вкладке `Прогресс` больше не является кнопкой и не раскрывает список 4 тренировок текущего блока;
* под гейджем добавлена кнопка-аккордеон `Выполнение цикла`, которая плавно раскрывает расшифровку прямо внутри верхней карточки;
* `Выполнение цикла` показывает 4 шаблона активной программы с прогрессом `X / 6`, `X / 7` или `X / 8` в зависимости от длины текущего цикла;
* список текущего блока из 4 тренировок удалён из этого места как лишнее дублирование плановой информации;
* верхняя сводка переименована в `Силовой прогресс`;
* нижний подробный аккордеон переименован в `Силовая динамика`;
* исправлен вывод `undefined` в метриках верхнего блока: счётчики теперь получают значения из рассчитанной сводки и показывают числа;
* клики по метрикам `Вес вырос`, `Повторы выросли`, `Без прогресса` продолжают открывать `Силовую динамику`, включать фильтр и оставлять упражнения в контексте их тренировочных шаблонов;
* стили верхнего блока приведены к уже существующим компонентам приложения: `progress-window-toggle`, плавное `progress-window-content`, общие цвета, рамки, отступы и золотой акцент.

Какие файлы изменены:
* `index.html`;
* `app.js`;
* `styles.css`;
* `service-worker.js` — версия кэша обновлена до `hypertrophy-pwa-v10`;
* `PROJECT_STATUS.md`;
* `dist/*` после сборки.

Что специально не менялось:
* спортивная логика расчёта прогресса, библиотека упражнений, шаблоны тренировок, `plannedSets`, `activeCycle`, `completedWorkouts`, история, экспорт/импорт и `localStorage`;
* названия тренировок и упражнений не дублировались вручную: UI использует существующие данные активной программы, шаблонов, библиотеки и snapshot-истории;
* поддержка циклов 6/7/8 недель и обеих программ сохранена через существующие функции активного цикла.

Проверки:
* `node --check app.js` — пройдено;
* `node --check server.js` — пройдено;
* `node --check scripts/build.js` — пройдено;
* `node --check scripts/lint.js` — пройдено;
* `node --check scripts/mobile-pwa-smoke.js` — пройдено;
* `node --check test/smoke.test.js` — пройдено;
* `npm run lint` — пройдено;
* `npm run build` — пройдено;
* `npm test` — 196/196 пройдено;
* `npm run smoke:pwa` без `CHROME_PATH` не выполнен из-за отсутствия Chrome/Edge в контейнере;
* `CHROME_PATH=/usr/bin/chromium npm run smoke:pwa` не выполнен из-за прежнего `ECONNRESET` среды контейнера.
## 100. Микро-итерация рефакторинга: вынесены safe read-only helpers текущей тренировки

Что изменено:
* создан новый runtime-файл `workout-state-utils.js`;
* из `app.js` вынесены safe pure/read-only helpers текущей тренировки: `getSetCounterText()`, `getPlannedSetsText()`, `getRepCounterText()`, `getWorkoutPlanText()`, `getWorkoutExerciseSelectedId()`, `getWorkoutExerciseLibrarySource()`, `getWorkoutExerciseDisplayData()`, `getSetProfileItemText()`, `getReferencePlannedSets()`, `getAdditionalSetCounterText()`, `formatSetProfile()`, `getExerciseReferenceRepRange()`, `getRepRangeBounds()`, `calculateWorkoutSummary()`, `getWorkoutWarnings()`, `calculateWorkoutSummaryV2()`, `getWorkoutWarningsV2()` и `getSetById()`;
* `renderWorkoutSummaryV2()`, workout render/event handlers, replacement/completion/storage logic и reference analytics flow остались в `app.js`, но теперь читают вынесенные derived helpers;
* `index.html` подключает `workout-state-utils.js` после `history-utils.js` и до `ai-export.js`;
* `scripts/build.js` копирует `workout-state-utils.js` в `dist/`;
* `scripts/lint.js` проверяет наличие `workout-state-utils.js` и учитывает его в runtime-связке;
* `service-worker.js` кеширует `./workout-state-utils.js`, cache version обновлена `hypertrophy-pwa-v24` -> `hypertrophy-pwa-v25`;
* `test/smoke.test.js` исполняет `workout-state-utils.js` в VM harness перед `ai-export.js`, проверяет runtime order, границу выноса и invariant-сценарии для display/summary/set helpers;
* `dist/` должен пересобираться через `node scripts/build.js` после правки.

Что специально не менялось:
* `createWorkoutExercise()`, `createEmptyWorkoutState()`, `sanitizeWorkoutState()`, load/save workout state, replacement flow, `completeWorkout()`, completed workout snapshot helpers, active-cycle crediting, modal state, render functions, event handlers, `window.__workoutDev` и bootstrap/init остались в `app.js`;
* `workoutState`, `activeCycle`, `completedWorkouts`, replacement behavior, completion/snapshot semantics, localStorage keys, ordinary export/import, AI export format/schema/version/prefix/fields, dev demo semantics, `exerciseLibrary`, `workoutTemplates`, `trainingPrograms` и спортивная логика не менялись;
* `getSetProfileAnalysisSets()`, `hasSharpSetProfileDrop()`, `analyzeSetProfile()` и связанная task/reference-логика пока оставлены в `app.js`, потому что они плотнее связаны с active-cycle reference flow и эту границу безопаснее выносить отдельной итерацией.

## 101. CSS-only фикс тактильного состояния accordion-кнопок

Что изменено:
* в `styles.css` добавлен точечный override для accordion-toggle кнопок: `.exercise-toggle-btn`, `.progress-strength-toggle-btn`, `.progress-strength-exercise-toggle-btn`, `.progress-strength-details-toggle`, `.progress-window-toggle` и `.history-toggle-btn` больше не получают `scale: 0.96` при `:active`;
* для этих кнопок возвращено старое мягкое нажатие через `transform: translateY(1px)`, чтобы раскрытие аккордеонов не воспринималось как резкий визуальный скачок;
* общий `scale: var(--press-scale)` для остальных кнопок сохранён.

Что специально не менялось:
* `app.js`, `index.html`, логика `hidden/display`, scroll/autoscroll behavior, storage, export/import, AI-flow, спортивная логика и данные не менялись;
* surface-токены второй UI-итерации, карточки, рамки, glow, радиусы и тени не откатывались.

Проверки:
* `node --check app.js` — пройдено;
* `node scripts/lint.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` — пройдено;
* `node --test` — 254/254 пройдено после пересборки `dist/`.

## 102. CSS-only диагностика рывка аккордеонов: убрана анимация shadow у parent-карточек

Что изменено:
* в `styles.css` у родительских accordion-поверхностей `.workout-exercise-card`, `.progress-strength-template-card`, `.progress-strength-exercise-block`, `.card:has(> .progress-window-toggle)` и `.history-card` из `transition` убран `box-shadow`;
* сами `box-shadow`, surface-токены, glow, рамки и финальные active/expanded состояния сохранены;
* `border-color` и `background` продолжают синхронизироваться с `var(--accordion-duration)` и `var(--accordion-easing)`.

Зачем:
* это точечная проверка гипотезы, что рывок раскрытия создавался не `max-height`, а тяжёлой интерполяцией многослойных теней parent-карточек в тот же момент, когда раскрывается содержимое.

Что специально не менялось:
* `app.js`, `index.html`, логика аккордеонов, `hidden/display`, scroll/autoscroll behavior, storage, export/import, AI-flow, спортивная логика и данные не менялись;
* визуальная полировка второй UI-итерации не откатывалась: карточки остаются с теми же surface/ring/glow состояниями.

## 103. CSS-only нормализация shadow-стэков accordion-поверхностей

Что изменено:
* в `styles.css` добавлены accordion-only токены `--accordion-surface-shadow`, `--accordion-surface-shadow-active`, `--accordion-panel-shadow` и `--accordion-panel-shadow-active`;
* у `.workout-exercise-card`, `.progress-strength-template-card`, `.card:has(> .progress-window-toggle)` и `.history-card` base/active shadow приведены к одинаковым 4 слоям в одном порядке: ring, depth, glow, inset;
* у вложенной `.progress-strength-exercise-block` base/expanded shadow также приведены к одинаковым 4 слоям через panel-токены;
* `box-shadow` возвращён в transition этих accordion-поверхностей уже после нормализации стэков, чтобы браузер не снапал разные по форме shadow-списки;
* `service-worker.js` cache version обновлена `hypertrophy-pwa-v32` -> `hypertrophy-pwa-v33`, чтобы установленная PWA запросила новый `styles.css`.

Что специально не менялось:
* `app.js`, `index.html`, логика аккордеонов, `hidden/display`, scroll/autoscroll behavior, storage, export/import, AI-flow, спортивная логика и данные не менялись;
* общая визуальная полировка не откатывалась: менялись только shadow-стэки accordion-related поверхностей.

Проверки:
* `node --check app.js` — пройдено;
* `node --check service-worker.js` — пройдено;
* `node scripts/lint.js` — пройдено;
* `node scripts/build.js` — пройдено, `dist/` пересобран;
* `node scripts/check-dist.js` — пройдено;
* `node --test` — 254/254 пройдено.
