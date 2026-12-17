CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX users_email_unique ON users (LOWER(email));

CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(160) NOT NULL,
  job_title VARCHAR(160) NOT NULL,
  application_type VARCHAR(20) NOT NULL
    CHECK (application_type IN ('Internship', 'Full-time', 'Part-time')),
  location VARCHAR(160),
  work_mode VARCHAR(20)
    CHECK (work_mode IN ('Remote', 'Hybrid', 'On-site')),
  application_date DATE NOT NULL DEFAULT CURRENT_DATE,
  deadline DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'Applied'
    CHECK (status IN ('Applied', 'Assessment', 'Interview', 'Selected', 'Rejected')),
  compensation VARCHAR(120),
  job_description TEXT,
  application_url TEXT,
  personal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX applications_user_id_idx ON applications (user_id);
CREATE INDEX applications_user_status_idx ON applications (user_id, status);
CREATE INDEX applications_user_deadline_idx ON applications (user_id, deadline);

CREATE TABLE application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  previous_status VARCHAR(20)
    CHECK (previous_status IN ('Applied', 'Assessment', 'Interview', 'Selected', 'Rejected')),
  new_status VARCHAR(20) NOT NULL
    CHECK (new_status IN ('Applied', 'Assessment', 'Interview', 'Selected', 'Rejected')),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX application_status_history_application_idx
  ON application_status_history (application_id, changed_at DESC);
