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

// 3D turns: 60 frames of a real 3D render, in a 10 x 6 sheet, played at 20 frames a second on hover (one turn in 3 s).
// Used by the homepage grid (project.spin) and by the about page (data-spin on its small thumbs).
const SPINS = {
  vibe: { src: "images/3d/vibe-os-spin.webp", cols: 10, rows: 6, fps: 20 },
  mysig: { src: "images/3d/iphone-mysig-spin.webp", cols: 10, rows: 6, fps: 20 },
  myhangs: { src: "images/3d/iphone-myhangs-spin.webp", cols: 10, rows: 6, fps: 20 },
  megatable: { src: "images/3d/macbook-megatable-spin.webp", cols: 10, rows: 6, fps: 20 },
  feedpeek: { src: "images/3d/ipad-feedpeek-spin.webp", cols: 10, rows: 6, fps: 20 },
  // modelled by hand from the project pictures
  ourice: { src: "images/3d/ourice-spin.webp", cols: 10, rows: 6, fps: 20 },
  barxp: { src: "images/3d/barxp-spin.webp", cols: 10, rows: 6, fps: 20 },
  winepopper: { src: "images/3d/winepopper-spin.webp", cols: 10, rows: 6, fps: 20 },
  // made from the project picture with image-to-3D (fal Seed3D)
  fridge: { src: "images/3d/heineken-fridge-spin.webp", cols: 10, rows: 6, fps: 20 },
  fitting: { src: "images/3d/erasmus-fitting-spin.webp", cols: 10, rows: 6, fps: 20 },
  guapore: { src: "images/3d/guapore-spin.webp", cols: 10, rows: 6, fps: 20 },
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
  },
  {
    href: "megatable.html",
    cssClass: "megatable",
    title: "MEGA TABLE",
    // subtitle: "A MODULAR EDUCATION PLATFORM FOR PROCRASTINATORS",
    subtitle: "WE BUILT A SCHOOL FOR PEOPLE WHO HATE STATS",
    tags: ["📐 STRAT", "📟 #####"],
    // The MEGA TABLE home page on a MacBook Pro model (CC BY, credited in the footer), turning on hover
    spin: "megatable",
  },
  {
    href: "mysig.html",
    cssClass: "mysig",
    title: "MY-SIG",
    // subtitle: "A SMART DASHBOARD FOR A CAMP WITH LESS CLICKS",
    subtitle: "WE MADE AN APP THAT WANTS YOU GONE CAMPING",
    tags: ["📐 STRAT", "📟 #####"],
    // The MY-SIG app on the iPhone from the My Hangs film, turning on hover
    spin: "mysig",
  },

  {
    href: "ice.html",
    cssClass: "ice",
    title: "ROGERS",
    subtitle: "WE SMUGGLED CANADA'S ICE INTO THE NHL FINALS",
    tags: ["🏆", "📐 STRAT", "✏️ CREAT"],
    spin: "ourice",
  },

  {
    href: "barxp.html",
    cssClass: "barxp",
    title: "HEINEKEN",
    // subtitle: "MAKE BARTENDING A SEXY CAREER CHOICE",
    subtitle: "WE REBRANDED BARTENDING AS A SEXY CAREER CHOICE",
    tags: ["🏆", "📐 STRAT", "✏️ CREAT"],
    spin: "barxp",
  },

  // below is temporary

  {
    href: "fridge.html",
    cssClass: "fridge",
    title: "HEINEKEN",
    // subtitle: "COOL DOWN YOUR CPU WITH SOCIALIZATION",
    subtitle: "WE OPTIMIZED PCs FOR SOCIALIZATION",
    tags: ["🏆", "📐 STRAT"],
    spin: "fridge",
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
    spin: "feedpeek",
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
    spin: "winepopper",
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
    spin: "fitting",
  },
  {
    href: "vibe.html",
    cssClass: "vibeapps",
    title: "VIBE CODED SANDBOX",
    subtitle: "WE PUT RANDOMNESS TO WORK",
    tags: ["📟 #####"],
    // 3D turn on hover (see SPINS)
    spin: "vibe",
  },
  {
    href: "journeys.html#1",
    cssClass: "comboakounb",
    title: "PROCESSO44",
    // subtitle: "FILMMAKING + MUSIC ENDEAVORS",
    subtitle: "WE TOLD GRAND STORIES WITH BROKE GEAR",
    tags: ["MORE"],
    spin: "guapore",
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
    <a href="${project.href}" class="thumb ${project.cssClass}${activeClass}${sceneClass}${
      project.spin ? " has-spin" : ""
    }"${project.spin ? ` data-spin="${project.spin}"` : ""}>
      ${project.spin ? '<span class="thumb-spin" aria-hidden="true"></span>' : ""}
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

// 3D thumbnails: the card shows a still front view; on hover (or keyboard focus) it loads its frames and turns,
// and when the pointer leaves it finishes the turn and stops facing front again.
// Phones, tablets and "reduce motion" keep the still and never download the frames.
function setupSpinThumbs(root) {
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  root.querySelectorAll("[data-spin]").forEach((card) => {
    const spin = SPINS[card.dataset.spin];
    const layer = card.querySelector(".thumb-spin");
    if (!spin || !layer || card.dataset.spinReady) return;
    card.dataset.spinReady = "1";
    const { cols, rows, fps } = spin;
    // the about page's thumbs are about 60 px tall: they use the small copy (tools/make_small_spins.py)
    const src = card.classList.contains("cv-thumb") ? spin.src.replace("-spin.webp", "-spin-sm.webp") : spin.src;
    const total = cols * rows;
    const frameMs = 1000 / fps;
    let sheet = null; // promise: true when the frames are loaded
    let frame = 0;
    let wanted = false;
    let raf = 0;
    let last = 0;

    const allowed = () => canHover.matches && !reduceMotion.matches;
    const load = () => {
      if (!sheet) {
        sheet = new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            layer.style.backgroundImage = `url("${src}")`;
            card.classList.add("spin-ready");
            resolve(true);
          };
          img.onerror = () => {
            sheet = null;
            resolve(false);
          };
          img.src = src;
        });
      }
      return sheet;
    };
    const show = (i) => {
      const x = ((i % cols) / (cols - 1)) * 100;
      const y = (Math.floor(i / cols) / (rows - 1)) * 100;
      layer.style.backgroundPosition = `${x}% ${y}%`;
    };
    const tick = (now) => {
      if (!last) last = now;
      const steps = Math.floor((now - last) / frameMs);
      if (steps > 0) {
        last += steps * frameMs;
        const toFront = (total - frame) % total;
        if ((!wanted || !allowed()) && steps >= toFront) {
          frame = 0;
          show(0);
          raf = 0;
          last = 0;
          return;
        }
        frame = (frame + steps) % total;
        show(frame);
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!allowed()) return;
      wanted = true;
      load().then((ok) => {
        if (ok && wanted && !raf) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      });
    };
    const stop = () => {
      wanted = false;
    };

    card.addEventListener("mouseenter", start);
    card.addEventListener("mouseleave", stop);
    card.addEventListener("focus", start);
    card.addEventListener("blur", stop);

    // Frames load on the first hover or focus only (about 0.5 to 0.8 MB a card), so a visitor who never points at
    // a card downloads none of them. Until they arrive the card keeps its still.
  });
}

// Project page heroes ([data-hero-turn]): the still shows at once; the turning version (an animated WebP, about
// 0.5 to 1 MB) loads only after the page itself has loaded and the hero is on screen, then loops. Reduced motion and
// Save-Data keep the still and never download it.
function setupHeroTurns(root) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const saveData = navigator.connection && navigator.connection.saveData;
  root.querySelectorAll("[data-hero-turn]").forEach((hero) => {
    if (saveData || hero.dataset.heroReady) return;
    hero.dataset.heroReady = "1";
    let img = null;
    const start = () => {
      if (reduce.matches || img) return;
      img = new Image();
      img.className = "hero-turn";
      img.alt = "";
      img.decoding = "async";
      img.onload = () => {
        if (!reduce.matches) hero.classList.add("hero-turning");
      };
      img.src = hero.dataset.heroTurn;
      hero.appendChild(img);
    };
    if (reduce.addEventListener) {
      reduce.addEventListener("change", () => {
        if (reduce.matches) hero.classList.remove("hero-turning");
        else if (img && img.complete) hero.classList.add("hero-turning");
        else start();
      });
    }
    const go = () => {
      if (!("IntersectionObserver" in window)) return start();
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      });
      io.observe(hero);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  });
}

// Auto-render when imported
document.addEventListener("DOMContentLoaded", () => {
  const placeholder = document.querySelector(".thumbnails-placeholder");
  if (placeholder) placeholder.innerHTML = renderTheSection();
  setupSpinThumbs(document);
  setupHeroTurns(document);
});
