# The 3D objects on the site

The objects are three.js scenes (`src/objects/`, one file each), but the site does not run them live. Every thumbnail, project page and About thumb marked `data-lab="name"` shows a still picture, and on hover plays a short clip rendered beforehand from the 3D object. On a project page, a click or a sideways drag (one or two fingers on a phone) loads the 3D engine at once.

- `src/clips.js`: the small player that loads with every page. Homepage cards must move the moment someone points at them, so after the pictures it fetches a tiny version of every card's clip (`clips/quick/`, 360 px high) and keeps it ready, then the sharp ones (`clips/light/`, 600 px high) one by one, nearest first; a sharp one takes over mid-movement. A project page does the same for its own object (tiny clip 432 px, sharp one 1080 px), then fetches the files for its 3D mode, so a click opens it without a wait; `FILES` in `stage.js` lists them. In Low Power Mode Safari refuses to play videos, so the tiny clip is moved along picture by picture.
- `src/film.js`: phones do not use `<video>`: an iPhone loads nothing of a video before it plays, refuses to play it in Low Power Mode and allows only a few at once. They get `clips/phone/` (made by `phone.py`, run it after `encode.mjs`), decoded with WebCodecs onto a canvas, only for cards near the screen. Without WebCodecs (older phones, or a test over plain http) the video player is used.
- `src/lab.js`: 3D mode. The object turns on its upright axis and is drawn only while something moves. A click makes it do its thing: lid off, door open, a class starts, a shot of gas (an object's `tap`: "shot" or "spin"; otherwise it opens and closes). `src/drag.js`: dragging. `src/stage.js`: renderer, light, camera. `src/kit.js`: shared materials.
- `npm install`, then `node build.mjs`: writes `js/lab3d/`. The folder is emptied and rewritten, so never edit it by hand. It also stamps the CSS and script addresses in every page, so run it after any CSS change too: that is what makes a normal reload show the new version.
- `python3 serve.py`: the site on http://127.0.0.1:8931, without caching.

## Changing how an object looks or moves

    export LAB_WORK=/some/roomy/folder/            # lossless masters, about 1 GB in all
    node render.mjs look out.jpg fridge:card:0,1,2.4   # a quick look at some moments (seconds)
    node render.mjs clips fridge                   # its clips: card, mini, hero (no name: all, 30 to 40 minutes on the old Intel Mac)
    node render.mjs stills fridge                  # the resting pictures, so the swap from picture to clip stays invisible
    node encode.mjs                                # WebM + MOV into images/3d/clips, and src/clips.json (add names like fridge-card for some)
    node build.mjs

A clip is one file: opening (1.8 s), a loop, closing (1.8 s). Idle movement must repeat exactly within the loop: use whole multiples of `BEAT` (kit.js), or give the object its own `loop` length. `blur: 8` averages 8 moments into each frame, for things that move fast. WebM (VP9) is for Chrome, Edge and Firefox; MOV (HEVC) for Safari and every iPhone browser: both have real transparency, so light, dark and hover colours all work. Run `encode.mjs` on the Intel Mac only: the MOV files made on the M1 Max (`isaque-mbp`) come out unreadable for Safari, and ffmpeg does not notice.

`src/objects/bottle.js` traces light through the glass itself. `src/objects/shieldfont.js` bends its front sheet with the curl of the ShieldFont Blender scene; the numbers were fitted to `images/shieldfont-thumb.jpg`, so change them together. It has two sets of clips and stills: a white sheet for light mode and see-through glass for dark mode (`shieldfont-dark`; render, encode and stills take that name). The player picks by the `dark-mode` class. Its text is drawn by `shieldfont-textures.py`, laid out like the film. The thin lines YOU READ and AI READS are not in the clips: `src/lines.js` draws them over the opened clip, at points measured on it, so measure again if the pose changes. The Boring Phone opens on the film's Quick Snake game (`src/objects/quicksnake.js` around `boringphone.js`; the pictures are pixels of the film, `images/3d/boring-phone/snake-*.png`). Bar Experience has two versions (`src/objects/barcv.js`): `barstamp`, a desk stamp that inks the badge onto a skeleton CV, and `barbadge`, the badge itself put onto it. The badge is the one on the thumbnails and at the top of the project page; the stamp has its own place lower on that page. The Erasmus antenna (`src/objects/fitting.js`) keeps its scanned foot and first shape; the wires it snaps into are random ones made in that file (change the number in `random(5)` for another set). The ice in `ourice.js` is path traced: `blender/ice.py` (about 12 minutes), then `blender/pack.py`. The MEGA TABLE class on the laptop is `images/3d/lab/megatable-class.webp` (a capture of the live site) with 40 pictures of the lesson video in `megatable-lesson.webp`.

`src/photo.js` is "photo mode", for the laptop, iPhones, iPad, fridge and Boring Phone (objects with a `photo` setting): each frame is drawn 32 times, each time lit by one light taken from the studio, with real shadows and a slightly moved lens, then averaged. Clips and stills only; the 3D mode in the browser uses the normal, fast drawing. `NOPHOTO=1` switches it off for a quick look. All of these together take about 45 minutes.

`src/objects/pringheels.js` is the sneaker with the red Pringles heel, built by hand from the turning shot in `videos/pringheels.mp4` (its points are pixels of that shot); white shoe in light mode, black in dark mode (`pringheels-dark`). The word on the back (`pringles-word.json`) is traced from the film's end card.

The laptop has light and dark clips too (`macbook-dark`): the MEGA TABLE pages are `megatable-screen(-dark).webp` and `megatable-class(-dark).webp`, captured from the live site at 1223 and 1280 px wide.

Two halves of the clips can render side by side if each has its own `LAB_WORK`.

`measure.mjs` tests speed, hovering, touch, two fingers, 3D mode and the About page in a hidden Chrome. `slim.mjs` shrinks original models into `images/3d/lab/*.glb`; the originals are too heavy for this repo and are kept outside it.

Credits (CC BY 4.0, also in tiny print at the bottom of the About page only): MacBook Pro by jackbaeten, iPad Pro by eltayerkebulan. The phone is described in `tools/boring-phone`.

**Path traced cards (Boring Phone, Our Ice, Bar Experience, Pringheels).** Their homepage clips, About thumbnails, project page clips and resting pictures come from the Blender renders made for s-a.website (`tools/thumbs3d` in that repo), without the studio backdrop. `python3 place.py <folder>` puts the frames where the old picture stood, then `encode.mjs` and `phone.py` as usual. Do not run `render.mjs clips` or `stills` for these objects: that would bring the old look back. Only the 3D mode (TURN IT IN 3D) still draws the old models. The project page frames are the `@hero` jobs in `tools/thumbs3d/render.mjs`.
