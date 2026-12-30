# Бронирование номеров

Программа работает на бесплатном тарифе Cloudflare: серверная часть в Workers (папка `server`), брони в базе D1 (`migrations`), интерфейс в папке `frontend`. Прежняя версия на Python и PostgreSQL (`backend`, `docker-compose.yml`) нужна только до переноса броней.

## Развернуть в Cloudflare

Все команды выполняются в папке проекта. Окончание `.cmd` нужно потому, что PowerShell по умолчанию не запускает `npm` без него.

1. Установите Node.js, затем закройте и снова откройте PowerShell:

   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```

2. Скачайте зависимости и войдите в Cloudflare (откроется браузер):

   ```powershell
   npm.cmd install
   ```

   ```powershell
   npx.cmd wrangler login
   ```

3. Создайте базу. Команда покажет `database_id`: впишите его в `wrangler.jsonc` вместо `DATABASE_ID`. На вопрос, добавить ли базу в файл автоматически, ответьте «нет».

   ```powershell
   npx.cmd wrangler d1 create resort-booking --location eeur
   ```

4. Опубликуйте программу. В конце появится её адрес вида `https://resort-booking.….workers.dev`:

   ```powershell
   npm.cmd run deploy
   ```

5. Задайте логин и пароль. Команды сами спросят значение. Пароль нужен длинный, от 16 знаков. Пока их нет, программа никого не впускает.

   ```powershell
   npx.cmd wrangler secret put LOGIN
   ```

   ```powershell
   npx.cmd wrangler secret put PASSWORD
   ```

6. Перенесите брони из программы на компьютере. Она должна быть запущена в Docker. Последняя команда заменяет всё, что уже есть в облачной базе, поэтому после начала работы в облаке её не повторяйте.

   ```powershell
   docker compose cp database/export-to-cloud.sql database:/tmp/export-to-cloud.sql
   ```

   ```powershell
   docker compose exec database psql --username resort --set ON_ERROR_STOP=1 --quiet --tuples-only --no-align --file /tmp/export-to-cloud.sql --output /tmp/bookings.sql resort
   ```

   ```powershell
   docker compose cp database:/tmp/bookings.sql bookings.sql
   ```

   ```powershell
   npx.cmd wrangler d1 execute resort-booking --remote --file bookings.sql
   ```

   Сверьте брони в облаке и удалите `bookings.sql`: в нём контакты клиентов. Дальше работайте только в облачной программе, базы не связаны.

## Свой домен

1. В [панели Cloudflare](https://dash.cloudflare.com) добавьте домен на тарифе Free. Проверьте, что в список записей попали все нынешние: сайт и почта (MX, TXT). Чего нет в списке, перестанет работать.
2. В кабинете [cctld.kg](https://www.cctld.kg) выключите DNSSEC, если он включён, и платную «Услугу DNS», если она подключена. Затем откройте «Доменные имена», «Мои доменные имена», «Редактировать» и впишите в NS1 и NS2 два сервера, которые показал Cloudflare. Менять их может только владелец домена.
3. Дождитесь статуса Active в Cloudflare. Обычно это до 24 часов, cctld.kg предупреждает о сроке до 72.
4. Добавьте в `wrangler.jsonc` свой адрес и повторите `npm.cmd run deploy`. Запись и сертификат HTTPS Cloudflare создаст сам.

   ```jsonc
   "routes": [{ "pattern": "booking.ваш-домен.kg", "custom_domain": true }],
   ```

5. В Cloudflare у домена включите «Always Use HTTPS» (SSL/TLS, Edge Certificates), чтобы пароль не передавался открыто.

## Копии и обновление

Cloudflare позволяет вернуть базу на любой момент за последние 7 дней (время по Гринвичу):

```powershell
npx.cmd wrangler d1 time-travel restore resort-booking --timestamp 2027-01-15T09:00:00Z
```

Скачать копию на компьютер (делайте это время от времени, в ней контакты клиентов):

```powershell
npx.cmd wrangler d1 export resort-booking --remote --output backup.sql
```

После изменений в коде повторите `npm.cmd run deploy`. Брони, логин и пароль сохранятся.

## Прежняя версия в Docker

```powershell
docker compose up --build --detach
```

Интерфейс: http://127.0.0.1:8080, только с этого компьютера. Брони хранятся в томе `resort-booking_bookings`, команда `docker compose down --volumes` удаляет их безвозвратно.

## Что где менять

- Обычная цена номера, цены на отдельные даты и число мест: в интерфейсе, вкладка «Цены».
- Перенос брони в другой номер: перетащите её мышью на плане или в шахматке. Если там есть бронь на эти даты, они поменяются местами.
- День выезда выделен оранжевым на плане, в календаре номера и в шахматке: гость уезжает, номер можно сдать следующему в тот же день.
- «Написать в WhatsApp» в открытой брони: чат по телефону гостя. Программа проверяет, что номер полный, а есть ли он в WhatsApp, покажет сам WhatsApp.
- Комментарий к номеру без блокировки (мелочи вроде лампочки): правая кнопка мыши на номере на плане.
- Блокировка номера с причиной (например, на время ремонта): правая кнопка мыши на номере на плане. Готовые причины: `commonBlockReasons` в `frontend/src/texts.ts`.
- Цвета интерфейса: начало файла `frontend/src/styles.css`, тексты: `frontend/src/texts.ts`. Интерфейс рассчитан на ноутбуки и компьютеры.
- Расположение номеров на плане: `frontend/src/resortPlanLayout.ts`, стены и дорожки: `frontend/src/ResortPlanDrawing.tsx`. Исходный чертёж: `docs/resort-plan.svg`.
- Начальный список номеров: `migrations/0001_initial.sql`. Новые изменения базы добавляйте следующим файлом (`0002_….sql`), а не правкой этого.
