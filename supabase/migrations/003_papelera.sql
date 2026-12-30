-- Papelera: borrado lógico de piezas (se pueden restaurar).
alter table public.planner_pieces add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid references auth.users(id);
create index if not exists planner_pieces_deleted on public.planner_pieces(deleted_at);
