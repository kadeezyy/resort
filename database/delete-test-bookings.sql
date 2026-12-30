SET client_encoding = 'UTF8';

DELETE FROM bookings
WHERE guest_phone LIKE '+996 000 %'
RETURNING house_id, check_in, check_out, guest_name;
