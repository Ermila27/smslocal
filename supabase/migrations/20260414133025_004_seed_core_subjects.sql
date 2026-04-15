-- =========================================
-- 004_seed_core_subjects.sql
-- Seed common MoE subjects for Ethiopian schools (KG to Grade 12)
-- =========================================

DO $$
BEGIN
  -- Use DO NOTHING on conflict with name (primary constraint)
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Mother Tongue', 'MT', 'languages', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('English', 'ENG', 'languages', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Mathematics', 'MTH', 'mathematics', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Environmental Science', 'ENV', 'sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Health and Physical Education', 'HPE', 'other', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Arts and Music', 'AMS', 'arts', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Amharic', 'AMH', 'languages', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Social Studies', 'SST', 'social_sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Civics and Ethical Education', 'CIV', 'social_sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('General Science', 'GSCI', 'sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Information Technology', 'IT', 'technical', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Physics', 'PHY', 'sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Chemistry', 'CHE', 'sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Biology', 'BIO', 'sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Geography', 'GEO', 'social_sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('History', 'HIS', 'social_sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Physical Education', 'PE', 'other', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Advanced Mathematics', 'AMTH', 'mathematics', FALSE, TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  INSERT INTO subjects (name, code, category, is_core, is_active) 
  VALUES ('Economics', 'ECO', 'social_sciences', TRUE, TRUE)
  ON CONFLICT (name) DO NOTHING;

END $$;

COMMENT ON TABLE subjects IS 'Master list of subjects. Admin can add custom subjects. Assignment to grades is done via grade_subject_schemes table.';