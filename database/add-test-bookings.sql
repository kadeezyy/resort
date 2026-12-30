SET client_encoding = 'UTF8';

-- Test guests are recognised by phones starting with +996 000. Dates are counted from today.
-- Bookings that would cross existing ones are skipped. Room prices are not changed:
-- a room without a price gets a sample price in its test booking only,
-- and prices of periods are not taken into account.
INSERT INTO bookings (house_id, check_in, check_out, guest_name, guest_phone, night_prices, prepayment)
SELECT houses.id,
       current_date + guest.days_until_check_in,
       current_date + guest.days_until_check_in + guest.nights,
       guest.name,
       guest.phone,
       array_fill(price.per_night, ARRAY[guest.nights]),
       round(price.per_night * guest.nights * guest.paid_share)
FROM (VALUES
    (3,  -27, 4, 'Прошлова Анна',      '+996 000 000 001', 0.5),
    (2,  -4,  4, 'Белов Игорь',        '+996 000 000 002', 1.0),
    (8,  -1,  4, 'Токтосунова Жылдыз', '+996 000 000 003', 1.0),
    (5,  0,   6, 'Ким Елена',          '+996 000 000 004', 1.0),
    (9,  0,   5, 'Петренко Олег',      '+996 000 000 005', 0.4),
    (1,  2,   5, 'Садыкова Айгуль',    '+996 000 000 006', 0.0),
    (10, 3,   3, 'Джумабаев Нурлан',   '+996 000 000 007', 1.0),
    (4,  5,   4, 'Исаков Бакыт',       '+996 000 000 008', 0.3),
    (7,  5,   5, 'Орлова Марина',      '+996 000 000 009', 0.5),
    (6,  8,   4, 'Ли Виктор',          '+996 000 000 010', 0.0)
) AS guest (house_id, days_until_check_in, nights, name, phone, paid_share)
JOIN houses ON houses.id = guest.house_id
CROSS JOIN LATERAL (
    SELECT CASE WHEN houses.price_per_night > 0 THEN houses.price_per_night ELSE 3500 END AS per_night
) AS price
ON CONFLICT DO NOTHING
RETURNING house_id, check_in, check_out, guest_name, prepayment, night_prices;
