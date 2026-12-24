# NEOSTAR PLANNER — Planner de contenido para redes

Plataforma donde el equipo de marketing planifica, produce y aprueba el contenido de redes de cada marca.
Modelada sobre la plataforma de aprobación de contenido de TEP.

Stack: Vite + Supabase (base de datos, usuarios, imágenes). Se publica en Vercel desde la rama `main`.
Comparte el proyecto de Supabase, los usuarios y la tabla `profiles` con **neostar-stock**: se entra con la misma cuenta.

## Qué hace

- **Marcas:** Neostar General, Nissan, Jeep / RAM, KIA, Subaru, Suzuki, Honda y BYD, cada una con su feed, stories y calendario.
- **Vistas del mes:** Feed, Grilla de stories y Calendario. Resumen con % de aprobación, aprobadas, pendientes y cambios pedidos.
- **Pieza:** título, copy, fecha, categoría, imágenes. Estado de producción (Borrador → Revisión → Producción → Check final → Programado → Publicado), aprobar / pedir cambios / volver a pendiente, y comentarios con imágenes adjuntas. Cada movimiento queda registrado con quién y cuándo.
- **Comentarios generales** del mes por marca.
- **Tiempo real:** lo que carga o aprueba un compañero aparece sin recargar.

## Roles (los de `profiles.role`, los mismos que en stock)

| Rol | En el planner |
|---|---|
| `admin`, `editor` | Ven y cargan todo: crear piezas, aprobar, comentar, subir imágenes, eliminar |
| `viewer` | Solo lectura |
| `punto`, `none` | Sin acceso |

Los roles se cambian en la plataforma de stock (Usuarios) o desde el SQL Editor de Supabase.

## Base de datos

- `supabase/migrations/001_planner.sql`: tablas `planner_pieces`, `planner_comments`, `planner_notes`, función `planner_names()`, bucket `planner-media` y políticas RLS. Solo agrega objetos con prefijo `planner_`; no toca el stock.
- Los permisos se aplican en la base (RLS), no en la pantalla: aunque alguien llame a la API a mano, un `viewer` no puede escribir.

## Desarrollo

```
npm install
npm run dev      # desarrollo
npm run build    # build de producción
```

Variables de entorno (Vercel): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

## Autenticación

Recuperar contraseña usa el correo de Supabase. En Supabase → Authentication → URL Configuration, agregar la URL
de este sitio (`https://TU-DOMINIO.vercel.app/**`) a *Redirect URLs*. Sin eso, el enlace de «Olvidé mi contraseña»
cae en la *Site URL* de stock.
