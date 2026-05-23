INSERT INTO subjects (name, code, category, is_core, is_active) 
VALUES 
  ('Mother Tongue', 'MT', 'languages', TRUE, TRUE),
  ('English', 'ENG', 'languages', TRUE, TRUE),
  ('Mathematics', 'MATH', 'mathematics', TRUE, TRUE),
  ('Environmental Science', 'ENV', 'sciences', TRUE, TRUE),
  ('Health and Physical Education', 'HPE', 'arts', TRUE, TRUE),
  ('Arts and Music', 'ART', 'arts', TRUE, TRUE),
  ('Amharic', 'AMH', 'languages', TRUE, TRUE),
  ('Social Studies', 'SST', 'social_sciences', TRUE, TRUE),
  ('Civics and Ethical Education', 'CIV', 'social_sciences', TRUE, TRUE),
  ('General Science', 'GSCI', 'sciences', TRUE, TRUE),
  ('Information Technology', 'IT', 'technical', TRUE, TRUE),
  ('Physics', 'PHY', 'sciences', TRUE, TRUE),
  ('Chemistry', 'CHE', 'sciences', TRUE, TRUE),
  ('Biology', 'BIO', 'sciences', TRUE, TRUE),
  ('Geography', 'GEO', 'social_sciences', TRUE, TRUE),
  ('History', 'HIS', 'social_sciences', TRUE, TRUE),
  ('Physical Education', 'PE', 'arts', TRUE, TRUE),
  ('Advanced Mathematics', 'AMTH', 'mathematics', FALSE, TRUE),
  ('Economics', 'ECO', 'social_sciences', TRUE, TRUE)
ON CONFLICT (name) DO NOTHING; 