-- Editar comentarios: solo el autor, solo comment/change; el resto de las columnas queda protegido por trigger.
alter table public.planner_comments add column if not exists edited_at timestamptz;
drop policy if exists planner_comments_update on public.planner_comments;
create policy planner_comments_update on public.planner_comments for update to authenticated
  using (public.planner_can_write() and author_id = auth.uid() and kind in ('comment','change'))
  with check (public.planner_can_write() and author_id = auth.uid() and kind in ('comment','change'));
create or replace function public.planner_comments_guard() returns trigger
language plpgsql as $$
begin
  new.id := old.id; new.piece_id := old.piece_id; new.kind := old.kind;
  new.author_id := old.author_id; new.created_at := old.created_at; new.images := old.images;
  new.edited_at := now();
  return new;
end; $$;
drop trigger if exists planner_comments_guard on public.planner_comments;
create trigger planner_comments_guard before update on public.planner_comments
  for each row execute function public.planner_comments_guard();
