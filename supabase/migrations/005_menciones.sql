-- Menciones (@usuario) en comentarios.
alter table public.planner_comments add column if not exists mentions uuid[] not null default '{}';
