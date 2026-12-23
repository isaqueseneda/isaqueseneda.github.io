// Allowed badges (whitelist)
const ALLOWED_BADGES = new Set([
  "🏆",
  "📐 STRAT",
  "✏️ CREAT",
  "📟 #####",
  "✨ NEW",
  "MORE",
]);

// Function to get current page URL without domain
function getCurrentPage() {
  const path = window.location.pathname;
  // Extract just the filename from the full path
  const filename = path.split("/").pop();
  console.log("Current page:", filename); // For debugging
  return filename;
}

// The 3D objects (js/lab3d, source in tools/lab3d). lab: the object's name; the still picture holds its place until the 3D is ready.
const STILLS = {
  boringphone: "boringphone", macbook: "macbook-megatable", mysig: "iphone-mysig", ourice: "ourice", barxp: "barxp",
  fridge: "heineken-fridge", feedpeek: "ipad-feedpeek", winepopper: "winepopper", fitting: "erasmus-fitting", vibe: "vibe-os", guapore: "guapore",
};

// Data object for projects with CSS classes
const projects = [
  // {
  //   href: "booking.html",
  //   cssClass: "booking",
  //   title: "BOOKING.COM",
  //   subtitle: "NOT THE BEST HOTELS",
  //   tags: ["📐 STRAT", "PRODUCT"],
  // },
  {
    href: "shieldfont.html",
    cssClass: "shieldfont",
    title: "SHIELDFONT",
    // subtitle: "THE FONT THAT PROTECTS HUMAN WRITING FROM AI",
    subtitle: "WE BUILT A TYPEFACE THAT POISONS AI SCRAPERS",
    tags: ["📐 STRAT", "✏️ CREAT", "📟 #####"],
    // The two 3D panels (glass sheet over the dark card), drawn by the browser: see .sf3d in the CSS
    scene: "shieldfont",
  },
  {
    href: "phone.html",
    cssClass: "bphone",
    title: "HEINEKEN",
    // subtitle: "THE FRESHEST UPGRADE COMES STRAIGHT FROM 2005",
    subtitle: "WE MADE SMARTPHONES OBSOLETE WITH 2005 TECH",
    tags: ["🏆", "📐 STRAT", "✏️ CREAT"],
    lab: "boringphone",
  },
  {
    href: "megatable.html",
    cssClass: "megatable",
    title: "MEGA TABLE",
    // subtitle: "A MODULAR EDUCATION PLATFORM FOR PROCRASTINATORS",
    subtitle: "WE BUILT A SCHOOL FOR PEOPLE WHO HATE STATS",
    tags: ["📐 STRAT", "📟 #####"],
    // The MEGA TABLE home page on a MacBook Pro model (CC BY, credited in the footer)
    lab: "macbook",
  },
  {
    href: "mysig.html",
    cssClass: "mysig",
    title: "MY-SIG",
    // subtitle: "A SMART DASHBOARD FOR A CAMP WITH LESS CLICKS",
    subtitle: "WE MADE AN APP THAT WANTS YOU GONE CAMPING",
    tags: ["📐 STRAT", "📟 #####"],
    // The MY-SIG app on the iPhone from the My Hangs film
    lab: "mysig",
  },

  {
    href: "ice.html",
    cssClass: "ice",
    title: "ROGERS",
    subtitle: "WE SMUGGLED CANADA'S ICE INTO THE NHL FINALS",
    tags: ["🏆", "📐 STRAT", "✏️ CREAT"],
    lab: "ourice",
  },

  {
    href: "barxp.html",
    cssClass: "barxp",
    title: "HEINEKEN",
    // subtitle: "MAKE BARTENDING A SEXY CAREER CHOICE",
    subtitle: "WE REBRANDED BARTENDING AS A SEXY CAREER CHOICE",
    tags: ["🏆", "📐 STRAT", "✏️ CREAT"],
    lab: "barxp",
  },

  // below is temporary

  {
    href: "fridge.html",
    cssClass: "fridge",
    title: "HEINEKEN",
    // subtitle: "COOL DOWN YOUR CPU WITH SOCIALIZATION",
    subtitle: "WE OPTIMIZED PCs FOR SOCIALIZATION",
    tags: ["🏆", "📐 STRAT"],
    lab: "fridge",
  },
  // below is temporary
  {
    href: "feed-peek.html",
    cssClass: "blei",
    title: "UNITED NATIONS",
    // subtitle: "DONATE YOUR ALGORITHM AGAINST STEREOTYPES",
    subtitle: "WE TURNED PERSONAL DATA INTO ACTIVISM CURRENCY",
    tags: ["🏆", "📐 STRAT", "✏️ CREAT", "📟 #####"],
    // Feed Peek on an iPad Pro model (CC BY, credited in the footer): front, then its back, on hover
    lab: "feedpeek",
  },
  // {
  //   href: "mysig.html",
  //   cssClass: "mysig",
  //   title: "MY-SIG",
  //   subtitle: "A SMART DASHBOARD FOR A CAMP WITH LESS CLICKS",
  //   tags: ["📟 #####"],
  // },
  {
    href: "open-wine-like-magic.html",
    cssClass: "wp",
    title: "WINEPOPPER",
    // subtitle: "WE MADE WINE OPENING FUN AND PISSED OFF TRADITION",
    subtitle: "WE MADE OPENING WINE LESS SACRED",
    tags: ["📐 STRAT", "📟 #####"],
    lab: "winepopper",
  },
  // {
  //   href: "megatable.html",
  //   cssClass: "megatable",
  //   title: "MEGA TABLE",
  //   subtitle: "A MODULAR STATS PLATFORM FOR PROCRASTINATORS",
  //   tags: ["📐 STRAT", "📟 #####"],
  // },
  {
    href: "evolutionary.html",
    cssClass: "evolutionary",
    title: "ERASMUS UNIVERSITY ROTTERDAM",
    // subtitle: "WE MADE WINE OPENING FUN AND PISSED OFF TRADITION",
    subtitle: "WE BURIED DON DRAPER AND REPLACED HIM WITH DATA ",
    tags: ["📐 STRAT"],
    lab: "fitting",
  },
  {
    href: "vibe.html",
    cssClass: "vibeapps",
    title: "VIBE CODED SANDBOX",
    subtitle: "WE PUT RANDOMNESS TO WORK",
    tags: ["📟 #####"],
    // the Vibe OS computer
    lab: "vibe",
  },
  {
    href: "journeys.html#1",
    cssClass: "comboakounb",
    title: "PROCESSO44",
    // subtitle: "FILMMAKING + MUSIC ENDEAVORS",
    subtitle: "WE TOLD GRAND STORIES WITH BROKE GEAR",
    tags: ["MORE"],
    lab: "guapore",
  },
  // {
  //   href: "the-tinnitus-earbuds.html",
  //   cssClass: "bose",
  //   title: "BOSE",
  //   subtitle: "FINDING A NEW DEMAND SEGMENT FOR SILENCE",
  //   tags: ["📐 STRAT", "✏️ CREAT"],
  // },
  // {
  //   href: "fairphone.html",
  //   cssClass: "tide",
  //   title: "FAIRPHONE",
  //   subtitle: "A LAUNCH TO HALT SALES",
  //   tags: ["🥇", "✏️ CREAT"],
  // },
  // {
  //   href: "ford.html",
  //   cssClass: "data",
  //   title: "FORD",
  //   subtitle: "YIELDING EV CONVERSION IN THE FINAL WEEK",
  //   tags: ["📐 STRAT"],
  // },
  // {
  //   href: "megafocus.html",
  //   cssClass: "kys",
  //   title: "MEGA TABLE",
  //   subtitle: "CREATING BRAND MEANIGFULNESS WITH A CHROME EXTENSION",
  //   tags: ["📐 STRAT"],
  // },
  // {
  //   href: "high-symphonies.html",
  //   cssClass: "highs",
  //   title: "CONCERTGEBOUW",
  //   subtitle: "BRINGING THE YOUTH TO CLASSICAL MUSIC",
  //   tags: ["🥉", "✏️ CREAT"],
  // },
  // {
  //   href: "forms.html",
  //   cssClass: "forms",
  //   title: "FORMS",
  //   subtitle: "A BRAND IDENTITY BASED ON ANTENNAE AND SPARKS",
  //   tags: ["✏️ CREAT"],
  // },
  // {
  //   href: "web3.html",
  //   cssClass: "web3",
  //   title: "TEZOS",
  //   subtitle: "WEB3 BY WEB3",
  //   tags: ["✏️ CREAT"],
  // },
  // {
  //   href: "mentelity.html",
  //   cssClass: "mentelity",
  //   title: "MENTELITY FOUNDATION",
  //   subtitle: "THE DRAMATIC LIVES OF PROSTHETIC LEGS",
  //   tags: ["🥈"],
  // },
  // {
  //   href: "gosh.html",
  //   cssClass: "gosh",
  //   title: "GREAT ORMOND STREET HOSPITAL",
  //   subtitle: "GOSH SPORTS, INC.",
  //   tags: [],
  // },
  // {
  //   href: "buma.html",
  //   cssClass: "buma",
  //   title: "BUMA",
  //   subtitle: "BLANK FILES: YOUR NEWEST POINT OF SALE",
  //   tags: ["🏅"],
  // },
  // {
  //   href: "blei.html",
  //   cssClass: "bleimag",
  //   title: "BLEI MAGAZINE",
  //   subtitle: "DOWNTOWN SÃO PAULO",
  //   tags: ["📸"],
  // },
];

// ShieldFont's two panels (also in shieldfont.html's hero and about.html)
const SHIELDFONT_3D =
  '<span class="sf3d" aria-hidden="true"><span class="sf3d-back"></span>' +
  '<span class="sf3d-front"><span class="sf3d-ink"></span></span></span>';

// Function to generate HTML for a single project
function generateProjectHTML(project) {
  const filteredTags = project.tags.filter((tag) => ALLOWED_BADGES.has(tag));
  const currentPage = getCurrentPage();
  const isActive = project.href === currentPage;
  const activeClass = isActive ? " active-thumb" : "";
  const sceneClass = project.scene ? " has-3d" : "";

  return `
    <a href="${project.href}" class="thumb ${project.cssClass}${activeClass}${sceneClass}${project.lab ? " has-lab" : ""}"${
      project.lab ? ` data-lab="${project.lab}"` : ""
    }>
      ${project.lab ? `<img class="lab-still" src="images/3d/${STILLS[project.lab]}-still.webp" alt="" decoding="async" draggable="false" />` : ""}
      ${project.scene === "shieldfont" ? SHIELDFONT_3D : ""}
      <div class="title">
        <div class="thumbtitletext">
          <strong>${project.title}<br />‍</strong>${project.subtitle}
        </div>
      </div>
      ${
        filteredTags.length
          ? `
          <div class="thumbtagcontainer">
            ${filteredTags
              .map((tag) => `<div class="thumbtag">${tag}</div>`)
              .join("")}
          </div>`
          : ""
      }
    </a>
  `;
}

// Function to render all projects
function renderTheSection() {
  const thesectionContent = projects.map(generateProjectHTML).join("");
  return `
    <div class="thesection wf-section">
      ${thesectionContent}
    </div>
    <div class="footer wf-section">
      <div class="contactbye respiro">
        <div class="acabou">##</div>
        <img
          src="images/thumbs/profile.webp"
          loading="lazy"
          alt=""
          class="image-4"
        />
      </div>
      <div class="contactbye about">
        <div class="me">
          <span>CURRENTLY AT SENEDA & ABRUCIO</span>
        </div>
        <div class="contactblock">
          <div class="linkmesmobox">
            <span class="contact">HELLO@ISAQUE.ME</span>

            <a href="about.html" class="contact">ABOUT</a>

          </div>
        </div>
      </div>
      <div class="contactbye about"><div class="model-credits">3D models: <a href="https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4">MacBook Pro 16&quot; M3</a> by <a href="https://sketchfab.com/jackbaeten">jackbaeten</a> and <a href="https://sketchfab.com/3d-models/apple-pencil-ipad-pro-405089fc7b7d4509a6e1d35b185db384">iPad Pro</a> by <a href="https://sketchfab.com/eltayerkebulan">eltayerkebulan</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>; screens replaced, pencil removed, colours and finishes changed.</div></div>
    </div>
    <div id="hover-box"></div>
  `;
}

// ShieldFont's two panels are drawn by the browser itself (see .sf3d in the CSS). On its project page, dragging turns them around a shared upright axis.
function setupPanels(root) {
  root.querySelectorAll(".cover.has-3d").forEach((el) => {
    const panels = el.querySelector(".sf3d"); if (!panels || el.dataset.panelsReady) return; el.dataset.panelsReady = "1";
    const free = el.classList.contains("cover"); let id = null, x = 0, far = 0, yaw = 0, speed = 0, t = 0, raf = 0, last = 0, home = false;
    const draw = () => {
      const a = ((yaw - 28) * Math.PI) / 180, a0 = (-28 * Math.PI) / 180, at = (px, pz) => [px * Math.cos(a - a0) + pz * Math.sin(a - a0) - px, pz * Math.cos(a - a0) - px * Math.sin(a - a0) - pz], b = at(8.5, -16), f = at(-8.5, 16);
      const s = panels.style; s.setProperty("--yaw", yaw + "deg"); s.setProperty("--bx", b[0] + "cqw"); s.setProperty("--bz", b[1] + "cqw"); s.setProperty("--fx", f[0] + "cqw"); s.setProperty("--fz", f[1] + "cqw");
      panels.classList.toggle("sf3d-turned", Math.cos(a) < 0); // seen from behind: the dark card is in front, and its back is blank
    };
    const tick = (now) => {
      raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      if (home) { yaw = ((((yaw + 180) % 360) + 360) % 360) - 180; yaw *= Math.exp(-5.5 * dt); if (Math.abs(yaw) < 0.15) { yaw = 0; home = false; } } else { yaw += speed * dt; speed *= Math.exp(-2.4 * dt); }
      draw(); if (home || Math.abs(speed) > 2) raf = requestAnimationFrame(tick);
    };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, leave = () => { if (!free) { home = true; speed = 0; go(); } };
    el.addEventListener("dragstart", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => { if (e.button || id !== null) return; id = e.pointerId; x = e.clientX; t = e.timeStamp; far = speed = 0; home = false; });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return; const dx = e.clientX - x, dt = Math.max(8, e.timeStamp - t) / 1000, was = far; far += Math.abs(dx); if (far < 6) return; if (was < 6) { try { el.setPointerCapture(id); } catch {} }
      x = e.clientX; t = e.timeStamp; const k = 320 / Math.max(240, Math.min(el.clientWidth, 700)); yaw += dx * k; speed += ((dx * k) / dt - speed) * 0.4; draw();
    });
    const up = (e) => { if (e.pointerId !== id) return; id = null; if (e.timeStamp - t > 90) speed = 0; if (far >= 6) { const stop = (c) => { c.preventDefault(); c.stopPropagation(); }; el.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener("click", stop, true), 60); } el.matches(":hover") && e.pointerType === "mouse" ? go() : leave(); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", () => id === null && leave());
  });
}

// Auto-render when imported
document.addEventListener("DOMContentLoaded", () => {
  const placeholder = document.querySelector(".thumbnails-placeholder");
  if (placeholder) placeholder.innerHTML = renderTheSection();
  setupPanels(document);
  // plays the pre-rendered clips on hover; the 3D engine itself loads only when a visitor asks for it on a project page
  if (document.querySelector("[data-lab]")) import("./lab3d/clips.js").catch((e) => console.warn("3D", e));
});
