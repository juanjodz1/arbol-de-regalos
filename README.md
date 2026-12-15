# Árbol de regalos

Un árbol de Navidad en 3D donde tus amigos y familia te dejan regalos con un mensaje dentro, **sin límite de palabras**, con **foto** o **mensaje de voz**, y **sin necesidad de cuenta**. Se abren el 25 de diciembre con tu código de acceso.

Web: https://juanjodz1.github.io/arbol-de-regalos/

## Archivos

- `index.html`: estructura y estilos.
- `app.js`: lógica (crear árbol, dejar regalos, abrirlos, personalizar, ajustes).
- `scene3d.js`: escena 3D con three.js (árbol personalizable, regalos, animación de apertura).
- `common.js`: datos compartidos (cajas, colores, estilos del árbol).
- `music.js`: «Noche de paz» (dominio público) como caja de música, sintetizada en el navegador.
- `og.jpg`: imagen que aparece al compartir el link.
- `supabase.sql`: base de datos. Pégalo en Supabase → SQL Editor → Run cada vez que cambie (se puede repetir sin perder datos).

## Seguridad

- Las tablas tienen RLS y no se leen directamente: todo pasa por funciones.
- Los mensajes, fotos y audios solo se entregan con el código del dueño y a partir del 25 (lo comprueba el servidor).
- «No soy un robot»: prueba de trabajo SHA-256 verificada en el servidor, un reto por regalo.
- Límite de 5 regalos por hora por persona (IP real vía `cf-connecting-ip`), 20 por minuto por árbol y 1.000 por árbol.
- Filtro básico de insultos fuertes y amenazas; el dueño puede quitar cualquier regalo.
- Avisos opcionales al teléfono con [ntfy](https://ntfy.sh) (sin el contenido del mensaje).
