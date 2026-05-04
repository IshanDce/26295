-- ============================================================
-- Campus Notification System - PostgreSQL Schema
-- ============================================================

-- Create extension for UUID support
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- NOTIFICATIONS TABLE
-- ============================================================
-- Core table for storing student notifications

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id INT NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('Placement', 'Event', 'Result')),
  title VARCHAR(255),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign key constraint (assuming students table exists)
  -- CONSTRAINT fk_student FOREIGN KEY (student_id) REFERENCES students(id)
);

-- ============================================================
-- INDEXES FOR PERFORMANCE OPTIMIZATION
-- ============================================================
-- Index 1: Primary lookup - find unread notifications for a student
-- Query: SELECT * FROM notifications WHERE student_id = ? AND is_read = false
-- WITHOUT THIS: Full table scan on millions of records (SLOW)
-- WITH THIS: Direct access to student's unread notifications (FAST)
CREATE INDEX IF NOT EXISTS idx_notifications_student_is_read 
ON notifications(student_id, is_read, created_at DESC);

-- Index 2: Faster unread count queries
-- Query: SELECT COUNT(*) FROM notifications WHERE student_id = ? AND is_read = false
-- Partial index only on unread records (smaller, faster)
CREATE INDEX IF NOT EXISTS idx_notifications_student_unread 
ON notifications(student_id) WHERE is_read = FALSE;

-- Index 3: Find recent notifications by type
-- Query: SELECT * FROM notifications WHERE student_id = ? AND type = ?
CREATE INDEX IF NOT EXISTS idx_notifications_student_type 
ON notifications(student_id, type, created_at DESC);

-- Index 4: Global queries for analytics
-- Query: SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100
CREATE INDEX IF NOT EXISTS idx_notifications_created_at 
ON notifications(created_at DESC);

-- Index 5: GIN index for JSONB metadata searches
-- Useful if we need to query metadata fields
CREATE INDEX IF NOT EXISTS idx_notifications_metadata 
ON notifications USING GIN(metadata);

-- ============================================================
-- SCALING STRATEGY (for comments)
-- ============================================================
-- HORIZONTAL SCALING:
--   1. For millions of rows, consider table partitioning by date:
--      CREATE TABLE notifications_2024_q1 PARTITION OF notifications
--      FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
--   2. Archive old notifications (>90 days) to separate storage
--   3. Use read replicas for SELECT queries
--
-- VERTICAL SCALING:
--   1. Increase PostgreSQL shared_buffers
--   2. Increase work_mem for query optimization
--   3. Use SSD storage for indexes
--
-- CACHING STRATEGY:
--   1. Cache unread count in Redis (5 min TTL)
--   2. Cache notification lists (10 min TTL)
--   3. Invalidate cache on INSERT/UPDATE/DELETE
--
-- QUERY OPTIMIZATION:
--   1. Always use indexes (defined above)
--   2. Use LIMIT for pagination (never fetch all)
--   3. Avoid SELECT * (fetch only needed columns)
--   4. Use connection pooling (min 5, max 20 connections)

-- ============================================================
-- VIEWS FOR COMMON QUERIES (optional)
-- ============================================================

-- View: Unread notifications count by student
CREATE OR REPLACE VIEW v_unread_count_by_student AS
SELECT 
  student_id,
  COUNT(*) as unread_count
FROM notifications
WHERE is_read = FALSE
GROUP BY student_id;

-- View: Recent notifications (last 24 hours)
CREATE OR REPLACE VIEW v_recent_notifications AS
SELECT 
  *
FROM notifications
WHERE created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- ============================================================
-- SAMPLE DATA FOR TESTING
-- ============================================================

-- Insert sample students and notifications for testing
INSERT INTO notifications (student_id, type, title, message, is_read)
VALUES 
  (101, 'Placement', 'Google Hiring', 'Google is hiring Software Engineers', FALSE),
  (101, 'Event', 'Tech Conference', 'Annual tech conference on May 10', FALSE),
  (101, 'Result', 'Exam Results Published', 'Your exam results are now available', TRUE),
  (102, 'Placement', 'Microsoft Interview', 'You have an interview scheduled for May 8', FALSE),
  (102, 'Result', 'Assignment Grades', 'Your assignment has been graded', FALSE),
  (103, 'Event', 'Hackathon 2024', 'Campus-wide hackathon starting May 15', FALSE),
  (103, 'Placement', 'Internship Opportunity', 'Internship positions now open', FALSE)
ON CONFLICT DO NOTHING;

-- ============================================================
-- USEFUL QUERIES FOR REFERENCE
-- ============================================================

-- Get unread notifications for a student (OPTIMIZED)
-- SELECT id, type, title, message, created_at
-- FROM notifications
-- WHERE student_id = $1 AND is_read = FALSE
-- ORDER BY created_at DESC
-- LIMIT $2 OFFSET $3;

-- Get unread count for a student (CACHED in Redis)
-- SELECT COUNT(*) FROM notifications 
-- WHERE student_id = $1 AND is_read = FALSE;

-- Mark notification as read
-- UPDATE notifications SET is_read = TRUE, updated_at = NOW()
-- WHERE id = $1;

-- Get notifications by type
-- SELECT * FROM notifications
-- WHERE student_id = $1 AND type = $2
-- ORDER BY created_at DESC
-- LIMIT 20;
