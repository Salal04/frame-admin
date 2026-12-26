-- reply time promised per plan, in hours
do $$ begin
  if not exists (select 1 from information_schema.columns where table_name='plans' and column_name='support_hours') then
    alter table plans add column support_hours int not null default 48;
    update plans set support_hours = case name when 'Starter' then 72 when 'Creator' then 24 when 'Pro' then 12 else 48 end;
  end if;
end $$;
create table if not exists tickets(id serial primary key, user_id int not null references users(id), message text not null, log_excerpt text,
  run_file text, status text not null default 'open' check(status in('open','solved')), reply text,
  due_at timestamptz not null, at timestamptz not null default now(), solved_at timestamptz);
create index if not exists tickets_open on tickets(status, due_at);
