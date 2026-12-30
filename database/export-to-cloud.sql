SET client_encoding = 'UTF8';

-- Prints the commands that fill the Cloudflare database (D1). They replace everything stored there.
-- Quotes inside texts are doubled by hand: quote_literal may add a prefix that D1 does not understand.
SELECT 'DELETE FROM booked_nights;'
UNION ALL SELECT 'DELETE FROM bookings;'
UNION ALL SELECT 'DELETE FROM price_periods;'
UNION ALL SELECT 'DELETE FROM houses;';

SELECT format(
    'INSERT INTO houses (id, name, rooms, capacity, price_per_night, block_reason, note) VALUES (%s, ''%s'', %s, %s, %s, %s, %s);',
    id, replace(name, '''', ''''''), rooms, capacity, price_per_night,
    coalesce('''' || replace(block_reason, '''', '''''') || '''', 'NULL'),
    coalesce('''' || replace(note, '''', '''''') || '''', 'NULL'))
FROM houses
ORDER BY id;

SELECT format(
    'INSERT INTO price_periods (id, house_id, first_day, last_day, price_per_night) VALUES (%s, %s, ''%s'', ''%s'', %s);',
    id, house_id, to_char(first_day, 'YYYY-MM-DD'), to_char(last_day, 'YYYY-MM-DD'), price_per_night)
FROM house_price_periods
ORDER BY id;

SELECT format(
    'INSERT INTO bookings (id, house_id, check_in, check_out, guest_name, guest_phone, prepayment) VALUES (%s, %s, ''%s'', ''%s'', ''%s'', ''%s'', %s);',
    id, house_id, to_char(check_in, 'YYYY-MM-DD'), to_char(check_out, 'YYYY-MM-DD'),
    replace(guest_name, '''', ''''''), replace(guest_phone, '''', ''''''), prepayment)
FROM bookings
ORDER BY id;

SELECT format(
    'INSERT INTO booked_nights (booking_id, house_id, night, price) VALUES (%s, %s, ''%s'', %s);',
    bookings.id, house_id, to_char(check_in + night.number::integer - 1, 'YYYY-MM-DD'), night.price)
FROM bookings
CROSS JOIN LATERAL unnest(night_prices) WITH ORDINALITY AS night (price, number)
ORDER BY bookings.id, night.number;
