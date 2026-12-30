# Family Games — семейные игры
Это неофициальный семейный фан-проект. Иллюстрации созданы специально для игр; узнаваемые имена и образы персонажей принадлежат соответствующим правообладателям. Проект не связан с ними, не одобрен ими и не заявляет лицензию на сторонние произведения.

Локальный самостоятельный проект объединяет три ранее отдельные игры:
- **Тихое бинго** — оригинальный React/Vite проект из BingoGame, коммит `6af217b`.
- **Морской бой** — оригинальный Angular 2D проект из battleship, коммит `d7440f1`.
- **Угадай персонажа** — замороженная локальная версия GuessWizard от 30.12.2026.

Игровые движки, протоколы, проверки и внешний вид сохранены. Изменения копий — только пути размещения, подключение к тому же сервису и ссылка «Все игры» на главных экранах. Исходные отдельные проекты и их LIVE не изменялись.

## Запуск

Node.js 24.24.0 (поддерживается Node 22.18+ / 24.11+). Из корня этого проекта:

```powershell
npm ci --include=dev
npm run setup
npm run build
npm start
```

Открыть **http://localhost:3000/**. Чтобы установить другой порт, в PowerShell:
```powershell
$env:PORT='3111'
npm start
```

Локально сервер по умолчанию слушает только `127.0.0.1`. Для доступа с телефона в той же доверенной сети задайте LAN-адрес ПК и порт (пример — адрес 192.168.1.10 в вашей локальной сети):

```powershell
$env:HOST='0.0.0.0'
$env:PORT='3010'
$env:ALLOWED_ORIGINS='http://127.0.0.1:3010,http://localhost:3010,http://192.168.1.10:3010'
npm start
```

Откройте `http://192.168.1.10:3010/` с устройства в той же сети. При смене IP обновите allowlist. Windows Firewall может блокировать входящие соединения; не пробрасывайте порт в Интернет. Проект не меняет правила сети или роутера. Production Render слушает `0.0.0.0` по умолчанию.

### Команды
- `npm run setup` — установки по отдельным lockfiles; без смешивания Angular и React/npm-версий.
- `npm run build` — сборка всех трёх frontend и двух серверных фабрик. Battleship Node server запускается напрямую.
- `npm test` — typecheck, все unit/integration suites игр и тест общего порта (нужна предварительная сборка).
- `npm run test:integration` — реальные одновременные партии в трёх играх, HTTP/upgrade маршрутизация, polling, origin, deep links, восстановление, завершение и cleanup. Запуск на случайном loopback-порту.

## Как устроен один сервис

```
Browser / HTTPS (one public port)
       |
Family Games (Node HTTP + Express)
       |-- /                         Hub (html/css/js, artwork, local fonts)
       |-- /bingo/                   Bingo React
       |-- /bingo/room/:code         deep invite
       |-- /bingo/socket.io/         Engine.IO -> Bingo room module
       |-- /battleship/              Angular 2D
       |-- /battleship/?room=CODE    deep invite; /game/CODE also accepted
       |-- /battleship/socket        native WebSocket -> Battleship room module
       |-- /wizard/                  Wizard React
       |-- /wizard/#/room/CODE      deep invite
       |-- /wizard/socket.io/        Engine.IO -> Wizard room module
       |-- /health                   readiness, no private room data
```

У каждого модуля собственный реестр комнат, сессии, лимиты и типы сообщений. Socket.IO handlers получают исходные HTTP request/socket напрямую, WebSocket Battleship работает в режиме `noServer`. Нет дочерних процессов, дополнительных открытых портов, проксирования или доверия к произвольным forwarded-заголовкам. Для неизвестных путей/upgrade — 404. В исходных game modules режим standalone по-прежнему поддерживается.

Все клиенты в Family mode подключаются к **тому же origin** через отдельный scoped path, HTTPS автоматически использует WSS. Ключи локального хранения префиксованы каждой игрой. Переключение между играми не переносит комнату или настройки в другую игру.

## Перенос на один Render

Файл `render.yaml` описывает один бесплатный Node web service. Build: `npm ci --include=dev --no-fund && npm run setup && npm run build`; start: `npm start`; health: `/health`; `NODE_VERSION=24.24.0`; `NODE_ENV=production`. Render задаёт `PORT` и `RENDER_EXTERNAL_URL`. Для другого хостинга явно задайте `ALLOWED_ORIGINS=https://your-domain.example` (список точных HTTP(S) origins через запятую; без пути). Production запускается только с конфигурацией доверенного origin.

Перед отключением прежних серверов:
1. Создать новый сервис и полностью проверить его URL, ассеты, приглашения и партии всех трёх игр. Использовать один инстанс: комнаты хранятся в памяти; при cold start или рестарте они не переживают перезапуск. Бесплатный Render может засыпать и иметь общий лимит CPU/RAM.
2. Сохранить публичные адреса старых GitHub Pages как страницы-переходники на соответствующую игру нового сервиса: Bingo `/BingoGame/#/room/CODE` → `/bingo/room/CODE`; Battleship `/battleship/?room=CODE` или `/battleship/game/CODE` → `/battleship/?room=CODE`. Передавать только проверенный код комнаты, без произвольных query/hash, localStorage или токенов. Ссылки на главные страницы ведут к соответствующей игре, не на общую главную. Использовать фиксированный проверенный HTTPS origin.
3. Проверить реальные приглашения по старым и новым URL. Коды ранее созданных комнат в памяти другого сервера мигрировать нельзя; завершить активные партии до переключения. Старые серверы оставить доступными до успешной проверки, затем отключать отдельно после разрешения владельца.

Вложенные standalone README/конфиги относятся к исходным проектам; для хаба использовать только корневые команды и корневой blueprint.

## Дизайн

Хаб использует существующие авторские иллюстрации игр, локальные файлы Nunito (лицензия сохранена в `public/assets/hub/NUNITO-LICENSE.txt`), сезонные картинки с 1 декабря по 14 января. Каждый game сохраняет собственную тему, настройки и сессию. Переключить тему можно внутри Bingo и Battleship.
