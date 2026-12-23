# The 3D objects on the site

The objects are three.js scenes (`src/objects/`, one file each), but the site does not run them live. Every thumbnail, project page and About thumb marked `data-lab="name"` shows a still picture, and on hover plays a short clip rendered beforehand from the 3D object. On a project page, a click asks "activate 3D mode?"; only a yes loads the 3D engine.

- `src/clips.js`: the small player that loads with every page. Clips are fetched one by one, nearest first, after the page itself.
- `src/lab.js`: 3D mode. The object turns on its upright axis and is drawn only while something moves. `src/stage.js`: renderer, light, camera. `src/kit.js`: shared materials.
- `npm install`, then `node build.mjs`: writes `js/lab3d/`. The folder is emptied and rewritten, so never edit it by hand.
- `python3 serve.py`: the site on http://127.0.0.1:8931, without caching.

## Changing how an object looks or moves

    export LAB_WORK=/some/roomy/folder/            # lossless masters, about 1 GB in all
    node render.mjs look out.jpg fridge:card:0,1,2.4   # a quick look at some moments (seconds)
    node render.mjs clips fridge                   # its clips: card, mini, hero (no name: all, 30 to 40 minutes on the old Intel Mac)
    node render.mjs stills fridge                  # the resting pictures, so the swap from picture to clip stays invisible
    node encode.mjs                                # WebM + MOV into images/3d/clips, and src/clips.json (add names like fridge-card for some)
    node build.mjs

A clip is one file: opening (1.8 s), a loop, closing (1.8 s). Idle movement must repeat exactly within the loop: use whole multiples of `BEAT` (kit.js), or give the object its own `loop` length. WebM (VP9) is for Chrome, Edge and Firefox; MOV (HEVC) for Safari and every iPhone browser: both have real transparency, so light, dark and hover colours all work.

`measure.mjs` tests speed, hovering, touch, 3D mode and the About page in a hidden Chrome. `slim.mjs` shrinks original models into `images/3d/lab/*.glb`; the originals are too heavy for this repo and are kept outside it.

Credits (CC BY 4.0, also in the site footer): MacBook Pro by jackbaeten, iPad Pro by eltayerkebulan. The phone is described in `tools/boring-phone`.
