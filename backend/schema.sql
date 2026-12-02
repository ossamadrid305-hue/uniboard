-- UniBoard schema. Safe to run on every start: creates tables only if missing
-- and seeds fictional sample data only when the tables are empty.

CREATE TABLE IF NOT EXISTS departments (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(120) NOT NULL UNIQUE,
    head        VARCHAR(120),
    building    VARCHAR(60),
    email       VARCHAR(120),
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS announcements (
    id            SERIAL PRIMARY KEY,
    title         VARCHAR(200) NOT NULL,
    body          TEXT NOT NULL,
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ
);

-- Administrator accounts. Passwords are stored only as salted scrypt hashes.
-- The first admin is created by the app at start-up from ADMIN_USERNAME / ADMIN_PASSWORD
-- when this table is empty; more admins are added from the Admins page.
CREATE TABLE IF NOT EXISTS admins (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(60) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_announcements_created ON announcements (created_at DESC);

INSERT INTO departments (name, head, building, email, description)
SELECT * FROM (VALUES
  ('Computer Science', 'Prof. Amina Belkacem', 'Block A', 'cs@uhp.example',
   'Undergraduate and master programmes in software engineering, networks, artificial intelligence and cloud computing.'),
  ('Mathematics', 'Prof. Karim Haddad', 'Block B', 'maths@uhp.example',
   'Pure and applied mathematics, statistics and operations research, with a strong link to data science.'),
  ('Electrical Engineering', 'Dr. Leila Meziane', 'Block C', 'ee@uhp.example',
   'Power systems, telecommunications, embedded systems and renewable energy laboratories.'),
  ('Economics and Management', 'Dr. Yacine Rahmani', 'Block D', 'eco@uhp.example',
   'Economics, finance, accounting and business management degrees, including an entrepreneurship track.'),
  ('Foreign Languages', 'Dr. Sarah Bouzid', 'Block E', 'lang@uhp.example',
   'English, French and Spanish studies, translation and a self-access language centre open to all students.')
) AS v(name, head, building, email, description)
WHERE NOT EXISTS (SELECT 1 FROM departments);

INSERT INTO announcements (title, body, department_id, created_at)
SELECT v.title, v.body, d.id, v.created_at
FROM (VALUES
  ('Semester 1 exam timetable published',
   'The final exam timetable for Semester 1 is now available at the registrar office and on department boards. Exams start on 11 January.',
   'Computer Science', NOW() - INTERVAL '1 day'),
  ('Cloud Computing guest lecture',
   'A guest lecture on containers and Platform-as-a-Service will take place on Wednesday at 10:00 in Amphitheatre 2. Open to all students.',
   'Computer Science', NOW() - INTERVAL '3 days'),
  ('Library extended opening hours',
   'During the exam period the central library will stay open until 22:00 from Sunday to Thursday.',
   NULL, NOW() - INTERVAL '5 days'),
  ('Statistics tutoring sessions',
   'Free tutoring sessions for first-year statistics run every Tuesday afternoon in room B-12.',
   'Mathematics', NOW() - INTERVAL '8 days')
) AS v(title, body, dept_name, created_at)
LEFT JOIN departments d ON d.name = v.dept_name
WHERE NOT EXISTS (SELECT 1 FROM announcements);
