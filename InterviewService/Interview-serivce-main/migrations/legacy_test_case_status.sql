-- Run once on interviewdb after Hibernate has created the test_cases.status column.
-- Hibernate ddl-auto=update does not backfill existing rows reliably.
UPDATE test_cases SET status = 'APPROVED' WHERE status IS NULL OR status = '';
ALTER TABLE test_cases MODIFY COLUMN status VARCHAR(255) NOT NULL DEFAULT 'APPROVED';
