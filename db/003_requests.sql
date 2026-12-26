alter table users drop constraint if exists users_status_check;
alter table users add constraint users_status_check check(status in('requested','rejected','invited','active','blocked'));
alter table users add column if not exists request_note text, add column if not exists requested_at timestamptz, add column if not exists reject_reason text;
