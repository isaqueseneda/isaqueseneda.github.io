# The Boring Phone in 3D

A three.js model, 108 x 55 x 18.9 mm closed (Nokia 2660 Flip body). Everything is modelled in `src/phone.js`, in millimetres.

- `npm install`, then `npm run build`: writes `boring-phone-3d.js` and `preview-standalone.html` (one file, opens anywhere). Both are only for looking at the phone by itself and are not committed.
- `python3 make_textures.py <references folder>`: rebuilds `images/3d/boring-phone/*.webp`.
- `python3 make_keys.py`: the numbers on the keys, laid out as on the campaign picture.
- The website itself shows the phone through `tools/lab3d`, which imports `src/phone.js`.

References: `images/phone-board.webp` (measurements, 8.25 px per mm), `videos/boring_phone.mp4` (turnaround at 10 to 16 s, cover art at 65.5 s, back at 11.35 s), HMD's user guide (names and places of the keys and sockets), and the 2024 press photos (menu, keys, macro shots of the plastic).
Fonts in `fonts/` are from Google Fonts (OFL).
