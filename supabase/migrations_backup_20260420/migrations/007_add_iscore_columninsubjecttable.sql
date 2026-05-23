-- This changes the existing table to match your new design
ALTER TABLE subjects 
    ALTER COLUMN id SET DEFAULT gen_random_uuid(),
    ALTER COLUMN name TYPE VARCHAR,
    ADD CONSTRAINT subjects_name_unique UNIQUE (name);

ALTER TABLE subjects 
    ADD COLUMN is_core BOOLEAN DEFAULT FALSE,
    ADD COLUMN is_active BOOLEAN DEFAULT TRUE;

-- Add the category list check
ALTER TABLE subjects 
    ADD CONSTRAINT subjects_category_check 
    CHECK (category IN ('languages','sciences','mathematics','social_sciences','arts','technical','other'));