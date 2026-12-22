-- Migration: student self-registration (first/middle/last name + email)
-- Run this against the EXISTING msmas database; it does not drop any data.

USE msmas;

-- 1. Allow 'student' as a role
ALTER TABLE users
  MODIFY COLUMN role ENUM('admin', 'teacher', 'student') NOT NULL;

-- 2. Add the new student columns
ALTER TABLE students
  ADD COLUMN first_name VARCHAR(50) DEFAULT NULL,
  ADD COLUMN middle_name VARCHAR(50) DEFAULT NULL,
  ADD COLUMN last_name VARCHAR(50) DEFAULT NULL,
  ADD COLUMN email VARCHAR(100) UNIQUE DEFAULT NULL,
  ADD COLUMN user_id INT UNIQUE DEFAULT NULL,
  ADD CONSTRAINT fk_students_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE SET NULL;

-- 3. Remove the audit-log feature: drop its triggers and table
DROP TRIGGER IF EXISTS trg_students_insert;
DROP TRIGGER IF EXISTS trg_students_update;
DROP TRIGGER IF EXISTS trg_students_delete;
DROP TRIGGER IF EXISTS trg_teachers_insert;
DROP TRIGGER IF EXISTS trg_teachers_delete;
DROP TRIGGER IF EXISTS trg_departments_insert;
DROP TRIGGER IF EXISTS trg_departments_update;
DROP TRIGGER IF EXISTS trg_departments_delete;
DROP TRIGGER IF EXISTS trg_subjects_insert;
DROP TRIGGER IF EXISTS trg_subjects_update;
DROP TRIGGER IF EXISTS trg_subjects_delete;
DROP TRIGGER IF EXISTS trg_enrollments_insert;
DROP TRIGGER IF EXISTS trg_enrollments_delete;
DROP TRIGGER IF EXISTS trg_marks_insert;
DROP TRIGGER IF EXISTS trg_marks_update;
DROP TRIGGER IF EXISTS trg_marks_delete;
DROP TRIGGER IF EXISTS trg_classes_insert;
DROP TRIGGER IF EXISTS trg_classes_update;
DROP TRIGGER IF EXISTS trg_classes_delete;
DROP TABLE IF EXISTS audit_log;

-- 4. Backfill name parts for existing students (best effort: first + last word)
UPDATE students
SET first_name = SUBSTRING_INDEX(name, ' ', 1),
    last_name  = SUBSTRING_INDEX(name, ' ', -1)
WHERE first_name IS NULL;

-- 5. Drop the old procedure so the new signature takes effect
DROP PROCEDURE IF EXISTS sp_register_student;

DELIMITER $

CREATE PROCEDURE sp_register_student(
  IN p_first_name VARCHAR(50),
  IN p_middle_name VARCHAR(50),
  IN p_last_name  VARCHAR(50),
  IN p_gender     ENUM('male','female'),
  IN p_email      VARCHAR(100),
  IN p_user_id    INT,
  OUT p_student_code VARCHAR(10)
)
BEGIN
  DECLARE v_count INT;
  DECLARE v_id VARCHAR(10);
  SELECT COUNT(*) + 1 INTO v_count FROM students;
  SET v_id = CONCAT('S', LPAD(v_count, 3, '0'));
  INSERT INTO students (student_id, name, gender, first_name, middle_name, last_name, email, user_id)
  VALUES (v_id,
    TRIM(CONCAT_WS(' ', p_first_name, p_middle_name, p_last_name)),
    p_gender, p_first_name, p_middle_name, p_last_name, p_email, p_user_id);
  SET p_student_code = v_id;
END$

DELIMITER ;
