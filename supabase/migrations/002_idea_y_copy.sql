-- Bajada de la idea + copy con "COPY OK".
-- idea     : bajada / desarrollo de la idea (lo que se ve en Borrador)
-- links    : referencias [{ "type": "ref"|"drive", "url": "...", "note": "cómo lo ajustamos a Neostar" }]
-- caption  : el COPY de la publicación (se redacta en Revisión)
-- copy_ok  : el copy está aprobado y listo para programar

-- copia de seguridad de lo cargado hasta hoy (sin acceso desde la API: RLS activado y sin políticas)
create table if not exists public.planner_pieces_backup_20261228 as select * from public.planner_pieces;
alter table public.planner_pieces_backup_20261228 enable row level security;

alter table public.planner_pieces
  add column if not exists idea        text    not null default '',
  add column if not exists links       jsonb   not null default '[]'::jsonb,
  add column if not exists copy_ok     boolean not null default false,
  add column if not exists copy_ok_by  uuid references auth.users(id),
  add column if not exists copy_ok_at  timestamptz;

-- Lo que hoy está en "caption" (carga de los agentes) es la bajada de la idea: pasa a "idea" sin el "POR QUÉ ESTA";
-- "caption" queda en blanco para redactar el copy.
update public.planner_pieces
set idea = btrim(regexp_replace(regexp_replace(caption, E'(^|\\n)POR QUÉ ESTA:[^\\n]*', '', 'g'), E'\\n{3,}', E'\n\n', 'g'), E' \n'),
    caption = ''
where idea = '' and caption like '%BORRADOR IA%';   -- solo lo cargado por los agentes; no toca copys escritos por el equipo
