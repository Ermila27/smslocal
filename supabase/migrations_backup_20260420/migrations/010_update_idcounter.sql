-- Drop old PK and FK
ALTER TABLE id_counters 
DROP CONSTRAINT IF EXISTS id_counters_pkey CASCADE;

ALTER TABLE id_counters 
DROP CONSTRAINT IF EXISTS id_counters_year_id_fkey;

-- Remove old column
ALTER TABLE id_counters 
DROP COLUMN year_id;

-- Add new integer year column
ALTER TABLE id_counters 
ADD COLUMN year integer NOT NULL;

-- Recreate composite PK
ALTER TABLE id_counters 
ADD PRIMARY KEY (id_type, year);