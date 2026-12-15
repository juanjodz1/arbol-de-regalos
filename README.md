# Árbol de regalos

Un árbol de Navidad donde tus amigos y familia te dejan regalos con un mensaje dentro, **sin límite de palabras** y **sin necesidad de cuenta**. Los mensajes se abren el 25 de diciembre con tu código de acceso.

- `index.html`: la web (estática, se sirve con GitHub Pages).
- `supabase.sql`: el esquema de la base de datos. Pégalo una vez en Supabase → SQL Editor → Run.

## Cómo funciona

1. Abre la web y crea tu árbol. Te da un **código de acceso**: guárdalo, no se puede recuperar.
2. Comparte el link del árbol (`?a=…`). Cualquiera puede dejarte un regalo: elige la caja y escribe su mensaje.
3. El 25 de diciembre entras con tu código y abres los regalos. Antes de esa fecha, el servidor no entrega los mensajes a nadie.

Las tablas tienen RLS activado y no se pueden leer directamente: todo pasa por funciones (`create_tree`, `get_tree`, `leave_gift`, `delete_gift`, `check_owner`, `rename_tree`, `open_gifts`). La clave publicable de Supabase en `index.html` es pública por diseño.
