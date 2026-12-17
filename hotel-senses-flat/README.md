# Hotel Senses · web para GitHub Pages

Sitio estático (HTML, CSS y JavaScript sin compilar). Pasos para publicarlo gratis:

1. Entra en GitHub con tu cuenta y pulsa **New** (o **+ → New repository**).
2. Ponle de nombre **hotel-senses**, márcalo como **Public** y pulsa **Create repository**.
3. En el repositorio pulsa **uploading an existing file**, arrastra **todo el contenido** de esta carpeta (index.html, css/, js/, img/, video/, README.md) y pulsa **Commit changes**.
4. Ve a **Settings → Pages**.
5. En *Build and deployment* elige **Deploy from a branch**, rama **main** y carpeta **/ (root)**, y pulsa **Save**.
6. Espera uno o dos minutos y abre **https://<usuario>.github.io/hotel-senses/** (cambia `<usuario>` por tu nombre de usuario de GitHub).

Antes de publicar, sustituye los marcadores de borde dorado discontinuo: `[Teléfono]`, `[Dirección]`, `[correo del hotel]` y `[Insertar mapa de Google Maps]` en `index.html` (busca la clase `ph`). El formulario abre el correo con la solicitud dirigida a `CORREO_HOTEL` en `js/site.js`.
