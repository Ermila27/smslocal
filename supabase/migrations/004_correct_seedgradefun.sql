-- ============================================
-- MIGRATION: Fix seed_grade_level function
-- Replace incorrect version with correct version
-- ============================================

-- Step 1: Drop the existing (wrong) function
DROP FUNCTION IF EXISTS public.seed_grade_level(text, boolean);

-- Step 2: Create the correct function
CREATE OR REPLACE FUNCTION public.seed_grade_level(
    p_level TEXT,
    p_dry_run BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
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
        WHEN 'primary' THEN 'Primary (Grade 1 to Grade 8)'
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
        
        -- Check if exists
        IF NOT EXISTS(SELECT 1 FROM grades WHERE level_name = v_name) THEN
            INSERT INTO grades (level_name, education_level, display_order)
            VALUES (v_name, v_ed_level, v_order);
            
            v_created := array_append(v_created, v_name);
            v_total_created := v_total_created + 1;
        ELSE
            v_skipped := array_append(v_skipped, v_name);
        END IF;
    END LOOP;

    -- Return result
    RETURN jsonb_build_object(
        'level', v_level_display,
        'total_created', v_total_created,
        'created', to_jsonb(v_created),
        'skipped', to_jsonb(v_skipped),
        'dry_run', FALSE
    );
END;
$$;

-- Step 3: Grant execute permissions
GRANT EXECUTE ON FUNCTION public.seed_grade_level TO authenticated, service_role;

-- Step 4: Verify the function exists and works
SELECT public.seed_grade_level('primary', true);