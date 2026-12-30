# Бронирование номеров

Нужен Docker с Linux-контейнерами.

## Запуск

```powershell
docker compose up --build --detach
```

Интерфейс: http://127.0.0.1:8080. Он открывается только с этого компьютера, потому что входа по паролю нет, а в бронях хранятся контакты клиентов.

Брони хранятся в томе `resort-booking_bookings` и переживают перезапуск. Команда `docker compose down --volumes` удаляет их безвозвратно.

## Облако

Нужен сервер с Ubuntu (от 2 ГБ памяти), открытыми портами 22, 80 и 443 и домен, который указывает на адрес сервера. Без своего домена подойдёт `203-0-113-5.sslip.io`, где вместо `203-0-113-5` адрес сервера через дефисы.

На сервере перед программой стоит Caddy: он сам получает сертификат HTTPS и спрашивает логин и пароль. Напрямую программа и база из интернета недоступны.

1. На компьютере, в папке проекта, сохраните текущие брони в файл `bookings.sql`:

   ```powershell
   docker compose exec database pg_dump --username resort --clean --if-exists --file /tmp/bookings.sql resort
   docker compose cp database:/tmp/bookings.sql bookings.sql
   ```

2. Скопируйте программу на сервер:

   ```powershell
   ssh root@АДРЕС "mkdir -p /opt/booking"
   scp -r backend frontend Dockerfile .dockerignore docker-compose.yml docker-compose.cloud.yml Caddyfile cloud.env.example bookings.sql root@АДРЕС:/opt/booking/
   ```

3. На сервере установите Docker и получите хеш пароля. Пароль при вводе не виден, нужен длинный, от 16 знаков:

   ```bash
   curl -fsSL https://get.docker.com | sh
   cd /opt/booking
   docker run --rm -it caddy:2-alpine caddy hash-password
   ```

4. Впишите в `.env` домен, логин и хеш, затем запустите программу:

   ```bash
   cp cloud.env.example .env
   nano .env
   docker compose up --build --detach
   ```

5. Перенесите брони. Эта команда заменяет всё, что уже есть в базе на сервере, поэтому выполняйте её один раз:

   ```bash
   docker compose cp bookings.sql database:/tmp/bookings.sql
   docker compose exec database psql --username resort --single-transaction --set ON_ERROR_STOP=1 --file /tmp/bookings.sql resort
   rm bookings.sql
   ```

После переноса работайте только с облачной программой: базы на компьютере и на сервере не связаны.

Обновление: повторите `scp` из шага 2 без `bookings.sql`, затем на сервере `docker compose up --build --detach`.

Резервная копия на сервере (храните её и вне сервера):

```bash
docker compose exec -T database pg_dump --username resort --clean --if-exists resort > "backup-$(date +%F).sql"
```

## Что где менять

- Обычная цена номера, цены на отдельные даты и число мест: в интерфейсе, вкладка «Цены».
- Перенос брони в другой номер: перетащите её мышью на плане или в шахматке. Если там есть бронь на эти даты, они поменяются местами.
- День выезда выделен оранжевым на плане, в календаре номера и в шахматке: гость уезжает, номер можно сдать следующему в тот же день.
- «Написать в WhatsApp» в открытой брони: чат по телефону гостя. Программа проверяет, что номер полный, а есть ли он в WhatsApp, покажет сам WhatsApp.
- Комментарий к номеру без блокировки (мелочи вроде лампочки): правая кнопка мыши на номере на плане.
- Блокировка номера с причиной (например, на время ремонта): правая кнопка мыши на номере на плане. Готовые причины: `commonBlockReasons` в `frontend/src/texts.ts`.
- Цвета интерфейса: начало файла `frontend/src/styles.css`, тексты: `frontend/src/texts.ts`. Интерфейс рассчитан на ноутбуки и компьютеры.
- Расположение номеров на плане: `frontend/src/resortPlanLayout.ts`, стены и дорожки: `frontend/src/ResortPlanDrawing.tsx`. Исходный чертёж: `docs/resort-plan.svg`.
- Начальный список номеров: `backend/resort/initial_houses.py`, применяется только к пустой базе.
