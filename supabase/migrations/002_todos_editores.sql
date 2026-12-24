-- Todo el equipo es editor: las cuentas nuevas entran como editor (ya no "sin acceso").
-- Cualquier editor puede borrar comentarios y notas. El rol 'admin' queda solo para gestionar el equipo.
alter table public.planner_members alter column role set default 'editor';

create or replace function public.planner_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.planner_members(id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'editor')
  on conflict (id) do nothing;
  return new;
end; $$;

drop policy if exists planner_comments_delete on public.planner_comments;
create policy planner_comments_delete on public.planner_comments for delete to authenticated
  using (public.planner_can_write());
drop policy if exists planner_notes_delete on public.planner_notes;
create policy planner_notes_delete on public.planner_notes for delete to authenticated
  using (public.planner_can_write());
