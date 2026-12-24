# NEOSTAR PLANNER — Planner de contenido para redes

Plataforma donde el equipo de marketing planifica, produce y aprueba el contenido de redes de cada marca.
Modelada sobre la plataforma de aprobación de contenido de TEP.

Stack: Vite + Supabase (base de datos, usuarios, imágenes). Se publica en Vercel desde la rama `main`.
Es un proyecto independiente: repo, proyecto de Vercel y proyecto de Supabase propios, con sus propios usuarios y roles.

## Qué hace

- **Marcas:** Neostar General, Nissan, Jeep / RAM, KIA, Subaru, Suzuki, Honda y BYD, cada una con su feed, stories y calendario.
- **Vistas del mes:** Feed, Grilla de stories y Calendario. Resumen con % de aprobación, aprobadas, pendientes y cambios pedidos.
- **Pieza:** título, copy, fecha, categoría, imágenes. Estado de producción (Borrador → Revisión → Producción → Check final → Programado → Publicado), aprobar / pedir cambios / volver a pendiente, y comentarios con imágenes adjuntas. Cada movimiento queda registrado con quién y cuándo.
- **Comentarios generales** del mes por marca.
- **Tiempo real:** lo que carga o aprueba un compañero aparece sin recargar.

## Accesos y roles

Las cuentas se crean en Supabase (Authentication → Users → Add user, o Invite). Cada cuenta nueva entra
como `editor` (todo el equipo puede hacer todo). El botón **Equipo** lo ve solo un `admin` y sirve para quitarle el acceso a alguien (`Sin acceso`).

| Rol | En el planner |
|---|---|
| `admin` | Todo, y además cambia los roles desde «Equipo» |
| `editor` | Ve y carga todo: crear piezas, aprobar, comentar, subir imágenes, eliminar |
| `viewer` | Solo lectura |
| `none` | Sin acceso |

El primer administrador se asigna una vez desde el SQL Editor: `update planner_members set role='admin' where email='...';`

## Base de datos

- `supabase/migrations/001_planner.sql`: tablas `planner_members`, `planner_pieces`, `planner_comments` y `planner_notes`, bucket `planner-media` y políticas RLS.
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
de este sitio (`https://TU-DOMINIO.vercel.app/**`) a *Redirect URLs*. Poné también esa URL como *Site URL*. Conviene desactivar el registro libre
(Authentication → Sign In / Providers → «Allow new users to sign up») para que solo entre quien invitás.
