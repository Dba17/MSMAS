
DROP DATABASE IF EXISTS msmas;
CREATE DATABASE msmas;
USE msmas;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'teacher', 'student') NOT NULL
);

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  department_id INT NOT NULL,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  department_id INT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  grade_name VARCHAR(50) UNIQUE NOT NULL,
  homeroom_teacher_id INT UNIQUE NOT NULL,
  FOREIGN KEY (homeroom_teacher_id) REFERENCES teachers(id)
);

CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id VARCHAR(10) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  gender ENUM('male', 'female') NOT NULL,
  first_name VARCHAR(50) DEFAULT NULL,
  middle_name VARCHAR(50) DEFAULT NULL,
  last_name VARCHAR(50) DEFAULT NULL,
  email VARCHAR(100) UNIQUE DEFAULT NULL,
  user_id INT UNIQUE DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  class_id INT NOT NULL,
  grade INT NOT NULL CHECK(grade IN(9, 10, 11, 12)),
  academic_year INT NOT NULL CHECK (academic_year IN (2026, 2027)),
  semester ENUM('1', '2') NOT NULL,
  UNIQUE KEY unique_enrollment (student_id, class_id, academic_year, semester),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id)
);

CREATE TABLE marks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  enrollment_id INT NOT NULL,
  subject_id INT NOT NULL,
  score DECIMAL(5,2) NOT NULL,
  CONSTRAINT chk_score CHECK (score >= 0 AND score <= 100),
  UNIQUE KEY unique_mark (enrollment_id, subject_id),
  FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id)
);

CREATE TABLE teaching_assignments (
  teacher_id INT NOT NULL,
  subject_id INT NOT NULL,
  class_id INT NOT NULL,
  PRIMARY KEY (teacher_id, subject_id, class_id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

CREATE INDEX idx_marks_enrollment ON marks(enrollment_id);
CREATE INDEX idx_marks_subject ON marks(subject_id);
CREATE INDEX idx_enrollments_class ON enrollments(class_id);
CREATE INDEX idx_enrollments_student ON enrollments(student_id);


CREATE VIEW student_report AS
SELECT
  enrollment_id, class_id, grade, academic_year, semester,
  student_id, student_code, student_name, gender,
  subject_count, total, average,
  CASE WHEN average >= 50 THEN 'PASS' ELSE 'FAIL' END AS status,
  RANK() OVER (
    PARTITION BY class_id, academic_year, semester
    ORDER BY average DESC
  ) AS rank_position
FROM (
  SELECT
    e.id AS enrollment_id, e.class_id, e.grade, e.academic_year, e.semester,
    s.id AS student_id, s.student_id AS student_code, s.name AS student_name, s.gender,
    COUNT(m.id) AS subject_count,
    SUM(m.score) AS total,
    ROUND(SUM(m.score) / COUNT(m.id), 2) AS average
  FROM enrollments e
  JOIN students s ON e.student_id = s.id
  JOIN marks m ON m.enrollment_id = e.id
  GROUP BY e.id, e.class_id, e.grade, e.academic_year, e.semester,
           s.id, s.student_id, s.name, s.gender
) AS aggregated;


INSERT INTO departments (name) VALUES
('Biology'), ('Chemistry'), ('Maths'), ('English'), ('Physics');

INSERT INTO subjects (name, department_id) VALUES
('Biology',   (SELECT id FROM departments WHERE name='Biology')),
('Chemistry', (SELECT id FROM departments WHERE name='Chemistry')),
('Maths',     (SELECT id FROM departments WHERE name='Maths')),
('English',   (SELECT id FROM departments WHERE name='English')),
('Physics',   (SELECT id FROM departments WHERE name='Physics'));

INSERT INTO users (username, password, role) VALUES
('admin', '1737', 'admin')
ON DUPLICATE KEY UPDATE password = VALUES(password);


DELIMITER $

CREATE FUNCTION fn_get_total(p_enrollment_id INT)
RETURNS DECIMAL(8,2)
DETERMINISTIC READS SQL DATA
BEGIN
  DECLARE v_total DECIMAL(8,2);
  SELECT COALESCE(SUM(score), 0) INTO v_total FROM marks WHERE enrollment_id = p_enrollment_id;
  RETURN v_total;
END$

CREATE FUNCTION fn_get_average(p_enrollment_id INT)
RETURNS DECIMAL(5,2)
DETERMINISTIC READS SQL DATA
BEGIN
  DECLARE v_avg DECIMAL(5,2);
  SELECT COALESCE(ROUND(AVG(score), 2), 0) INTO v_avg FROM marks WHERE enrollment_id = p_enrollment_id;
  RETURN v_avg;
END$

CREATE FUNCTION fn_get_rank(p_enrollment_id INT)
RETURNS INT
DETERMINISTIC READS SQL DATA
BEGIN
  DECLARE v_rank INT;
  SELECT rank_position INTO v_rank FROM student_report WHERE enrollment_id = p_enrollment_id LIMIT 1;
  RETURN COALESCE(v_rank, 0);
END$

DELIMITER ;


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

CREATE PROCEDURE sp_register_teacher(
  IN  p_first_name VARCHAR(50),
  IN  p_last_name VARCHAR(50),
  IN  p_department_id INT,
  IN  p_username  VARCHAR(50),
  IN  p_password  VARCHAR(255),
  OUT p_teacher_id INT
)
BEGIN
  DECLARE v_user_id INT;
  INSERT INTO users (username, password, role) VALUES (p_username, p_password, 'teacher');
  SET v_user_id = LAST_INSERT_ID();
  INSERT INTO teachers (user_id, name, department_id)
  VALUES (v_user_id, CONCAT(p_first_name, ' ', p_last_name), p_department_id);
  SET p_teacher_id = LAST_INSERT_ID();
END$

CREATE PROCEDURE sp_add_subject(
  IN  p_name VARCHAR(100),
  IN  p_department_id INT,
  OUT p_subject_id INT
)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM departments WHERE id = p_department_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Department does not exist.';
  END IF;
  IF EXISTS (SELECT 1 FROM subjects WHERE name = p_name) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Subject with this name already exists.';
  END IF;
  INSERT INTO subjects (name, department_id) VALUES (p_name, p_department_id);
  SET p_subject_id = LAST_INSERT_ID();
END$

CREATE PROCEDURE sp_delete_subject(IN p_subject_id INT)
BEGIN
  IF EXISTS (SELECT 1 FROM marks WHERE subject_id = p_subject_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot delete subject: marks exist for this subject.';
  END IF;
  DELETE FROM teaching_assignments WHERE subject_id = p_subject_id;
  DELETE FROM subjects WHERE id = p_subject_id;
END$

DELIMITER ;
