CREATE OR REPLACE FUNCTION set_current_academic_year(p_year_id uuid)
RETURNS void AS $$
BEGIN
  -- unset all
  UPDATE academic_years SET is_current = false WHERE is_current = true;

  -- set selected
  UPDATE academic_years SET is_current = true WHERE id = p_year_id;
END;
$$ LANGUAGE plpgsql;