# The 3D objects on the site

Every thumbnail, project page and About thumb marked `data-lab="name"` becomes a live three.js object. One renderer draws them all; each picture is copied onto the card.

- `npm install`, then `npm run build` (or `node build.mjs`): writes `js/lab3d/`. The folder is emptied and rewritten, so never edit it by hand.
- `python3 serve.py`: the site on http://127.0.0.1:8931, without caching. `tools/lab3d/preview.html` shows the objects alone.
- `src/lab.js`: finds the cards, loads the objects, and handles hover, dragging and touch. `src/stage.js`: renderer, light and camera. `src/kit.js`: shared materials. `src/objects/`: one file per object.

How it loads: the still picture shows at once, then the engine, then one object at a time starting nearest the middle of the screen. The still leaves when the first 3D frame is ready. With reduced motion or data saving, an object loads only when touched.

How it turns: cards spin on the upright axis and return to the front; project pages turn any way round. On a phone, a sideways swipe turns and an up or down swipe scrolls. The canvas ignores the pointer, so the site's own cursor picture stays on.

After changing how an object looks at rest, render the stills again with `stills.js` on the preview page, or the swap from picture to 3D will show.

`slim.mjs` shrinks the original models into `images/3d/lab/*.glb`. The originals are too heavy for this repo and are kept outside it. `measure.mjs` tests speed, dragging and touch in a hidden Chrome.

Credits (CC BY 4.0, also in the site footer): MacBook Pro by jackbaeten, iPad Pro by eltayerkebulan. The phone is described in `tools/boring-phone`.
