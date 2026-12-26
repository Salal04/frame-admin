-- many users per backend
drop index if exists one_backend_per_user;
create index if not exists users_backend on users(backend_id);
alter table backends add column if not exists max_users int not null default 1, add column if not exists run_user int, add column if not exists run_user_at timestamptz;

-- NULL in a limit = unlimited
create table if not exists plans(id serial primary key, name text unique not null, daily_builds int, monthly_builds int,
  daily_adds int, daily_uploads int, max_minutes int, is_default boolean not null default false);
insert into plans(name,daily_builds,monthly_builds,daily_adds,daily_uploads,max_minutes,is_default) values
  ('Free Unlimited',null,null,null,null,null,false),
  ('Starter',1,20,2,1,3,true),
  ('Creator',2,45,4,2,8,false),
  ('Pro',5,100,10,5,15,false)
on conflict (name) do nothing;

-- users who exist today keep unlimited access; this runs only the first time
do $$ begin
  if not exists (select 1 from information_schema.columns where table_name='users' and column_name='plan_id') then
    alter table users add column plan_id int references plans(id), add column plan_expires date, add column bonus int not null default 0;
    update users set plan_id = (select id from plans where name='Free Unlimited');
  end if;
end $$;

create table if not exists usage(id bigserial primary key, user_id int not null references users(id), kind text not null,
  key text not null default '', done boolean not null default false, bonus boolean not null default false, at timestamptz not null default now());
create index if not exists usage_user on usage(user_id, kind, at);
