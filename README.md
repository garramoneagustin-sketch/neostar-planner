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

## Acceso

El equipo entra con **una sola cuenta compartida**, creada en Supabase (Authentication → Users → Add user).
Esa cuenta tiene que quedar como `admin` (o `editor`) una vez, desde el SQL Editor:

`update planner_members set role='admin' where email='MAIL_DE_LA_CUENTA';`

Conviene desactivar el registro libre (Authentication → Sign In / Providers → «Allow new users to sign up»).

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


## Idea, referencias y COPY OK
- **Borrador:** se ve la *Idea* (bajada/desarrollo) y las *Referencias* (enlace externo + cómo ajustarlo a Neostar, o enlace a un doc de Drive).
- **Revisión en adelante:** el espacio principal es el *Copy*, con botón **COPY OK** (verde con tilde). Si se edita el copy después del OK, vuelve a pendiente.
- Las tarjetas y el calendario marcan las piezas con Copy OK.
- Migración: `supabase/migrations/002_idea_y_copy.sql`. Guía para agentes: `AGENTES.md`.
