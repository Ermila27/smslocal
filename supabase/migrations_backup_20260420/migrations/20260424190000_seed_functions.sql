-- ==========================================
-- Migration: 20260424190000_seed_functions.sql
-- Date: 2026-04-24
-- Description: Add seed functions for grades and subjects
-- ==========================================

-- 1. Seed default subjects
CREATE OR REPLACE FUNCTION seed_default_subjects()
RETURNS jsonb AS $$
DECLARE
  v_count INT;
  v_existing INT;
BEGIN
  SELECT COUNT(*) INTO v_existing FROM subjects;
  
  -- Languages
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('English', 'ENG', 'languages', true),
    ('Amharic', 'AMH', 'languages', true),
    ('Afan Oromo', 'ORO', 'languages', false),
    ('Somali', 'SOM', 'languages', false),
    ('Tigrinya', 'TGR', 'languages', false),
    ('French', 'FRN', 'languages', false)
  ON CONFLICT (name) DO NOTHING;

  -- Math & Sciences
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('Mathematics', 'MTH', 'mathematics', true),
    ('Environmental Science', 'ES', 'sciences', true),
    ('Physics', 'PHY', 'sciences', true),
    ('Chemistry', 'CHM', 'sciences', true),
    ('Biology', 'BIO', 'sciences', true)
  ON CONFLICT (name) DO NOTHING;

  -- Social Sciences
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('Social Studies', 'SS', 'social_sciences', true),
    ('History', 'HST', 'social_sciences', true),
    ('Geography', 'GEO', 'social_sciences', true),
    ('Civics', 'CVC', 'social_sciences', true),
    ('Economics', 'ECN', 'social_sciences', true)
  ON CONFLICT (name) DO NOTHING;

  -- Technical & Arts
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('Information Technology', 'IT', 'technical', false),
    ('Technical Drawing', 'TD', 'technical', false),
    ('Arts & Crafts', 'ART', 'arts', false),
    ('Music', 'MUS', 'arts', false),
    ('Physical Education', 'PE', 'other', true)
  ON CONFLICT (name) DO NOTHING;

  SELECT COUNT(*) INTO v_count FROM subjects;

  RETURN jsonb_build_object(
    'existing', v_existing,
    'total', v_count,
    'created', v_count - v_existing
  );
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION seed_default_subjects() TO service_role;
GRANT EXECUTE ON FUNCTION seed_default_subjects() TO authenticated;
GRANT EXECUTE ON FUNCTION seed_default_subjects() TO anon;

-- 2. Seed grade levels
CREATE OR REPLACE FUNCTION seed_grade_level(p_level text, p_dry_run boolean DEFAULT false)
RETURNS jsonb AS $$
DECLARE
  v_grades JSONB;
  v_level_display TEXT;
  v_created TEXT[] := '{}';
  v_skipped TEXT[] := '{}';
  v_total_created INT := 0;
  v_i INT;
  v_grade JSONB;
  v_name TEXT;
  v_ed_level TEXT;
  v_order INT;
BEGIN
  -- Validate input
  IF p_level NOT IN ('kindergarten', 'primary', 'middle', 'highschool', 'kg-to-8', 'all') THEN
    RAISE EXCEPTION 'Invalid level: %. Valid options: kindergarten, primary, middle, highschool, kg-to-8, all', p_level;
  END IF;

  -- Map level to display name
  v_level_display := CASE p_level
    WHEN 'kindergarten' THEN 'Kindergarten (KG-1 to KG-3)'
    WHEN 'primary' THEN 'Primary (Grade 1 to Grade 5)'
    WHEN 'middle' THEN 'Middle (Grade 6 to Grade 8)'
    WHEN 'highschool' THEN 'High School (Grade 9 to Grade 12)'
    WHEN 'kg-to-8' THEN 'KG to Grade 8 (KG-1 to Grade 8)'
    WHEN 'all' THEN 'Full School (KG-1 to Grade 12)'
    ELSE p_level
  END;

  -- Define grades per level
  v_grades := CASE p_level
    WHEN 'kindergarten' THEN '[
      {"name": "KG-1", "level": "kindergarten", "order": 1},
      {"name": "KG-2", "level": "kindergarten", "order": 2},
      {"name": "KG-3", "level": "kindergarten", "order": 3}
    ]'::JSONB
    
    WHEN 'primary' THEN '[
      {"name": "Grade 1", "level": "primary", "order": 4},
      {"name": "Grade 2", "level": "primary", "order": 5},
      {"name": "Grade 3", "level": "primary", "order": 6},
      {"name": "Grade 4", "level": "primary", "order": 7},
      {"name": "Grade 5", "level": "primary", "order": 8}
    ]'::JSONB
    
    WHEN 'middle' THEN '[
      {"name": "Grade 6", "level": "primary", "order": 9},
      {"name": "Grade 7", "level": "primary", "order": 10},
      {"name": "Grade 8", "level": "primary", "order": 11}
    ]'::JSONB
    
    WHEN 'highschool' THEN '[
      {"name": "Grade 9", "level": "highschool", "order": 12},
      {"name": "Grade 10", "level": "highschool", "order": 13},
      {"name": "Grade 11", "level": "highschool", "order": 14},
      {"name": "Grade 12", "level": "highschool", "order": 15}
    ]'::JSONB
    
    WHEN 'kg-to-8' THEN '[
      {"name": "KG-1", "level": "kindergarten", "order": 1},
      {"name": "KG-2", "level": "kindergarten", "order": 2},
      {"name": "KG-3", "level": "kindergarten", "order": 3},
      {"name": "Grade 1", "level": "primary", "order": 4},
      {"name": "Grade 2", "level": "primary", "order": 5},
      {"name": "Grade 3", "level": "primary", "order": 6},
      {"name": "Grade 4", "level": "primary", "order": 7},
      {"name": "Grade 5", "level": "primary", "order": 8},
      {"name": "Grade 6", "level": "primary", "order": 9},
      {"name": "Grade 7", "level": "primary", "order": 10},
      {"name": "Grade 8", "level": "primary", "order": 11}
    ]'::JSONB
    
    WHEN 'all' THEN '[
      {"name": "KG-1", "level": "kindergarten", "order": 1},
      {"name": "KG-2", "level": "kindergarten", "order": 2},
      {"name": "KG-3", "level": "kindergarten", "order": 3},
      {"name": "Grade 1", "level": "primary", "order": 4},
      {"name": "Grade 2", "level": "primary", "order": 5},
      {"name": "Grade 3", "level": "primary", "order": 6},
      {"name": "Grade 4", "level": "primary", "order": 7},
      {"name": "Grade 5", "level": "primary", "order": 8},
      {"name": "Grade 6", "level": "primary", "order": 9},
      {"name": "Grade 7", "level": "primary", "order": 10},
      {"name": "Grade 8", "level": "primary", "order": 11},
      {"name": "Grade 9", "level": "highschool", "order": 12},
      {"name": "Grade 10", "level": "highschool", "order": 13},
      {"name": "Grade 11", "level": "highschool", "order": 14},
      {"name": "Grade 12", "level": "highschool", "order": 15}
    ]'::JSONB
  END;

  -- If dry run, return what would be created
  IF p_dry_run THEN
    RETURN jsonb_build_object(
      'level', v_level_display,
      'grades', v_grades,
      'total_grades', jsonb_array_length(v_grades),
      'total_created', 0,
      'created', '[]'::JSONB,
      'skipped', '[]'::JSONB,
      'dry_run', TRUE
    );
  END IF;

  -- Insert grades (skip existing)
  FOR v_i IN 0..jsonb_array_length(v_grades) - 1 LOOP
    v_grade := v_grades->v_i;
    v_name := v_grade->>'name';
    v_ed_level := v_grade->>'level';
    v_order := (v_grade->>'order')::INT;
    
    IF NOT EXISTS(SELECT 1 FROM grades WHERE level_name = v_name) THEN
      INSERT INTO grades (level_name, education_level, display_order)
      VALUES (v_name, v_ed_level, v_order);
      v_created := array_append(v_created, v_name);
      v_total_created := v_total_created + 1;
    ELSE
      v_skipped := array_append(v_skipped, v_name);
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'level', v_level_display,
    'total_created', v_total_created,
    'created', to_jsonb(v_created),
    'skipped', to_jsonb(v_skipped),
    'dry_run', FALSE
  );
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION seed_grade_level(text, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION seed_grade_level(text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION seed_grade_level(text, boolean) TO anon;

-- Verify
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'seed_default_subjects') THEN
    RAISE EXCEPTION 'Function seed_default_subjects was not created!';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'seed_grade_level') THEN
    RAISE EXCEPTION 'Function seed_grade_level was not created!';
  END IF;
  RAISE NOTICE 'Seed functions created successfully';
END $$;