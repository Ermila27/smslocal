-- =========================================
-- 003_add_stream_to_grade_subject.sql
-- Adds stream support for Grade 11-12 without breaking lower grades
-- =========================================

-- Add stream_type column (NULL = applies to all grades/streams)
ALTER TABLE grade_subject_schemes 
ADD COLUMN IF NOT EXISTS stream_type VARCHAR(20) NULL 
CHECK (stream_type IN ('natural', 'social') OR stream_type IS NULL);

-- Index for better performance when querying by grade + stream
CREATE INDEX IF NOT EXISTS idx_grade_subject_stream 
ON grade_subject_schemes (grade_id, stream_type);

COMMENT ON COLUMN grade_subject_schemes.stream_type IS 'NULL = all streams, natural = Natural Science stream, social = Social Science stream';