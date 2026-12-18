# Lumen camera

A phone-first camera web app with 24 live film-style filters, rendered in WebGL.
Installable from Safari (Share, then Add to Home Screen) and works offline.

- `filters.js` holds every look as plain data. Tune numbers there, no shader changes needed.
- `app.js` is the camera, renderer and roll. `sw.js` caches the app for offline use.

Served with GitHub Pages straight from the `main` branch. No build step.
