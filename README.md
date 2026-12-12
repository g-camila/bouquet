# Flores Procedurales (WebGL + GLSL)

Sitio estático mínimo que ejecuta el shader de raymarching de flores directamente en WebGL, sin modificar la lógica actual de [fragment.glsl](shaders/fragment.glsl).

El control **Pixelado y cuantización** ajusta el acabado y reduce la resolución interna para disminuir el trabajo del raymarching; el nivel elegido se conserva al compartir el ramo.

## Cómo correrlo en tu PC

Abrí una terminal dentro de esta carpeta y ejecutá cualquiera de estas opciones:

- **Con Python:** `python -m http.server 8000` (y abrí `http://localhost:8000`)
- **Con Node:** `npx serve`
- **Con VS Code:** instalá la extensión **Live Server** y hacé clic en **Go Live** sobre `index.html`.
