
-- MSMAS PostgreSQL Database
-- Fresh installation

CREATE TYPE user_role AS ENUM ('admin', 'teacher', 'student');
CREATE TYPE student_gender AS ENUM ('male', 'female');

CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role user_role NOT NULL
);

CREATE TABLE departments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE subjects (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments(id)
);

CREATE TABLE teachers (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id),
    name VARCHAR(100) NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments(id)
);

CREATE TABLE classes (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    grade_name VARCHAR(50) UNIQUE NOT NULL,
    homeroom_teacher_id INTEGER UNIQUE NOT NULL REFERENCES teachers(id)
);

CREATE TABLE students (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    gender student_gender NOT NULL,
    first_name VARCHAR(50),
    middle_name VARCHAR(50),
    last_name VARCHAR(50),
    email VARCHAR(100) UNIQUE,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE enrollments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id),
    grade INTEGER NOT NULL CHECK (grade IN (9, 10, 11, 12)),
    academic_year INTEGER NOT NULL CHECK (academic_year IN (2026, 2027)),
    semester VARCHAR(1) NOT NULL CHECK (semester IN ('1', '2')),
    CONSTRAINT unique_enrollment
        UNIQUE (student_id, class_id, academic_year, semester)
);

CREATE TABLE marks (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id),
    score DECIMAL(5,2) NOT NULL CHECK (score >= 0 AND score <= 100),
    CONSTRAINT unique_mark UNIQUE (enrollment_id, subject_id)
);

CREATE TABLE teaching_assignments (
    teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    PRIMARY KEY (teacher_id, subject_id, class_id)
);

CREATE INDEX idx_marks_enrollment ON marks(enrollment_id);
CREATE INDEX idx_marks_subject ON marks(subject_id);
CREATE INDEX idx_enrollments_class ON enrollments(class_id);
CREATE INDEX idx_enrollments_student ON enrollments(student_id);

-- Student report view

CREATE VIEW student_report AS
SELECT
    enrollment_id,
    class_id,
    grade,
    academic_year,
    semester,
    student_id,
    student_code,
    student_name,
    gender,
    subject_count,
    total,
    average,
    CASE
        WHEN average >= 50 THEN 'PASS'
        ELSE 'FAIL'
    END AS status,
    RANK() OVER (
        PARTITION BY class_id, academic_year, semester
        ORDER BY average DESC
    ) AS rank_position
FROM (
    SELECT
        e.id AS enrollment_id,
        e.class_id,
        e.grade,
        e.academic_year,
        e.semester,
        s.id AS student_id,
        s.student_id AS student_code,
        s.name AS student_name,
        s.gender,
        COUNT(m.id)::INTEGER AS subject_count,
        SUM(m.score)::DECIMAL(8,2) AS total,
        ROUND(AVG(m.score), 2)::DECIMAL(5,2) AS average
    FROM enrollments e
    JOIN students s ON e.student_id = s.id
    JOIN marks m ON m.enrollment_id = e.id
    GROUP BY
        e.id, e.class_id, e.grade, e.academic_year,
        e.semester, s.id, s.student_id, s.name, s.gender
) AS aggregated;

-- Reporting functions

CREATE FUNCTION fn_get_total(p_enrollment_id INTEGER)
RETURNS DECIMAL(8,2)
LANGUAGE SQL
STABLE
AS $$
    SELECT COALESCE(SUM(score), 0)::DECIMAL(8,2)
    FROM marks
    WHERE enrollment_id = p_enrollment_id;
$$;

CREATE FUNCTION fn_get_average(p_enrollment_id INTEGER)
RETURNS DECIMAL(5,2)
LANGUAGE SQL
STABLE
AS $$
    SELECT COALESCE(ROUND(AVG(score), 2), 0)::DECIMAL(5,2)
    FROM marks
    WHERE enrollment_id = p_enrollment_id;
$$;

CREATE FUNCTION fn_get_rank(p_enrollment_id INTEGER)
RETURNS INTEGER
LANGUAGE SQL
STABLE
AS $$
    SELECT COALESCE(
        (SELECT rank_position::INTEGER
         FROM student_report
         WHERE enrollment_id = p_enrollment_id),
        0
    );
$$;

-- Initial departments

INSERT INTO departments (name) VALUES
    ('Biology'),
    ('Chemistry'),
    ('Maths'),
    ('English'),
    ('Physics');

-- Initial subjects

INSERT INTO subjects (name, department_id)
SELECT name, id
FROM departments
WHERE name IN ('Biology', 'Chemistry', 'Maths', 'English', 'Physics');
