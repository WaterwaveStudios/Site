# Waterwave Studios site

One static page. There is no build step: GitHub Pages serves `docs/` from `main`, so a push publishes the site.

- `docs/water.js` moves the water and the boat. The colours are at the top of `docs/style.css`.
- `brand/` holds the logo: the name for dark and light backgrounds, and the icon.
- `npm start` serves it at http://localhost:8170. `npm test` runs the tests (Node 22).

Fonts: Gabarito, under the licence in `docs/fonts/OFL.txt`.
