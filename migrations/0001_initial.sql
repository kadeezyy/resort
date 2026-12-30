CREATE TABLE houses (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    rooms INTEGER NOT NULL,
    capacity INTEGER NOT NULL,
    price_per_night INTEGER NOT NULL DEFAULT 0,
    -- A house with a reason is blocked: it takes no new bookings until the reason is removed.
    block_reason TEXT,
    -- Minor things that do not prevent new bookings.
    note TEXT
);

-- Dates when a house has a special price, both ends included.
CREATE TABLE price_periods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    house_id INTEGER NOT NULL REFERENCES houses (id),
    first_day TEXT NOT NULL,
    last_day TEXT NOT NULL,
    price_per_night INTEGER NOT NULL
);

CREATE TABLE bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    house_id INTEGER NOT NULL REFERENCES houses (id),
    check_in TEXT NOT NULL,
    check_out TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    guest_phone TEXT NOT NULL,
    prepayment INTEGER NOT NULL
);

-- One row per night, without the day of departure. The unique pair keeps two bookings out of one house on the same night.
CREATE TABLE booked_nights (
    booking_id INTEGER NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    night TEXT NOT NULL,
    -- Empty only while two bookings are swapping their houses.
    house_id INTEGER,
    -- Zero until the house gets a price.
    price INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (booking_id, night),
    UNIQUE (house_id, night)
) WITHOUT ROWID;

INSERT INTO houses (id, name, rooms, capacity)
VALUES (1, '№1', 2, 2),
       (2, '№2', 2, 2),
       (3, '№3', 2, 2),
       (4, '№4', 2, 2),
       (5, '№5', 2, 2),
       (6, '№6', 2, 2),
       (7, '№7', 2, 2),
       (8, '№8', 2, 2),
       (9, '№9', 3, 6),
       (10, 'VIP', 1, 2);
