from sqlalchemy import Connection, text

# Databases created before these columns were removed still require them; their old values are kept.
MAKE_REMOVED_COLUMNS_OPTIONAL = text("""
    DO $$
    DECLARE
        removed_column text;
    BEGIN
        FOR removed_column IN
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND table_name = 'bookings'
              AND column_name IN ('guests_count', 'total_price', 'price_per_night')
        LOOP
            EXECUTE 'ALTER TABLE bookings ALTER COLUMN ' || removed_column || ' DROP NOT NULL';
        END LOOP;
    END
    $$
""")

# Bookings used to have one price for all nights, and before that no payments at all.
ADD_PAYMENT_COLUMNS = text("""
    ALTER TABLE bookings
        ADD COLUMN IF NOT EXISTS prepayment integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS price_per_night integer DEFAULT 0,
        ADD COLUMN IF NOT EXISTS night_prices integer[] NOT NULL DEFAULT '{}'
""")
SPREAD_PRICE_OVER_NIGHTS = text("""
    UPDATE bookings
    SET night_prices = array_fill(price_per_night, ARRAY[check_out - check_in])
    WHERE night_prices = '{}'
""")

ADD_HOUSE_ISSUES = text("""
    ALTER TABLE houses
        ADD COLUMN IF NOT EXISTS block_reason varchar,
        ADD COLUMN IF NOT EXISTS note varchar
""")

# Price periods used to be common to all houses, with the prices in one JSON object.
MOVE_PRICE_PERIODS_TO_HOUSES = text("""
    DO $$
    BEGIN
        IF to_regclass('price_periods') IS NOT NULL THEN
            INSERT INTO house_price_periods (house_id, first_day, last_day, price_per_night)
            SELECT CAST(house_price.key AS integer), first_day, last_day, CAST(house_price.value AS integer)
            FROM price_periods
            CROSS JOIN LATERAL jsonb_each_text(prices_by_house_id) AS house_price;

            DROP TABLE price_periods;
        END IF;
    END
    $$
""")

# The first version called every room a house and gave rooms 1-8 four places instead of two.
# A capacity changed by hand is kept.
RENAME_HOUSES_TO_ROOM_NUMBERS = text("""
    UPDATE houses
    SET name = '№' || id,
        capacity = CASE WHEN id <= 8 AND capacity = 4 THEN 2 ELSE capacity END
    WHERE name = 'Домик ' || id
""")


def update_old_database(connection: Connection) -> None:
    connection.execute(MAKE_REMOVED_COLUMNS_OPTIONAL)
    connection.execute(ADD_PAYMENT_COLUMNS)
    connection.execute(SPREAD_PRICE_OVER_NIGHTS)
    connection.execute(ADD_HOUSE_ISSUES)
    connection.execute(MOVE_PRICE_PERIODS_TO_HOUSES)
    connection.execute(RENAME_HOUSES_TO_ROOM_NUMBERS)
