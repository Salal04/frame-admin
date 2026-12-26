alter table backends add column if not exists github_token text, add column if not exists last_run_at timestamptz, add column if not exists last_run_note text;
alter table users add column if not exists logs_consent_at timestamptz;
