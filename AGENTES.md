# Cómo cargar piezas en el planner (para los agentes)

Tabla: `public.planner_pieces` (proyecto Supabase `hrhmxqghtaukkwmedwza`). **Solo insertar piezas nuevas. No borrar ni recrear piezas existentes**: tienen comentarios del equipo.

| Campo | Qué poner |
|---|---|
| `brand` | cuenta: `neostarok`, `bydneostar`, `jeepneostar`, `nissanenostar`, `neostar_honda`, `neostarusados` |
| `type` | `feed` o `story` |
| `format` | Reel, Carrusel, Placa, Story… |
| `category` | opcional |
| `title` | título interno corto |
| `date` | fecha de publicación `YYYY-MM-DD` (lun–vie) |
| `idea` | **bajada / desarrollo de la idea** (gancho, qué se ve, ejecución). Sin el "por qué elegimos esta" |
| `links` | JSON, lista de `{ "type": "ref"\|"drive", "url": "https://…", "page": "pág. 4", "note": "…" }`. `ref` = referencia externa + en `note` cómo ajustarla a Neostar. `drive` = documento ya redactado, para ir a leerlo. **Siempre enlace + `page` (página o sección) cuando la idea sale de un PDF o doc** |
| `caption` | **copy final de la publicación**. Dejarlo vacío si no está redactado |
| `stage` | `0` Borrador (default). `1` Revisión si ya viene con el copy escrito |
| `created_by` | id del usuario compartido (`mktneostar.op@gmail.com`) |

`copy_ok`, `copy_ok_by` y `copy_ok_at` los maneja el equipo con el botón **COPY OK**. No los cargues.

Si el redactor ya entrega el copy de cada pieza: `caption` completo y `stage = 1`, así se aprueba todo junto en Revisión.
