alter table users add column if not exists consent_at timestamptz;
create unique index if not exists one_backend_per_user on users(backend_id);
create table if not exists notices(id serial primary key, user_id int references users(id), kind text not null, body text not null, at timestamptz default now());
create table if not exists videos(id serial primary key, user_id int not null references users(id), title text not null, status text, url text, minutes numeric, flagged boolean not null default false, at timestamptz default now(), unique(user_id,title));
create index if not exists events_user on events(user_id, at desc);
