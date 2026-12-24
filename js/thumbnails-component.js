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
// Bar Experience has two versions, a desk stamp and the badge itself: every page load picks one (barxp.html and about.html do it first, in the page).
window.BAR_XP ||= Math.random() < 0.5 ? "barstamp" : "barbadge";
const THEMED = ["shieldfont", "macbook", "pringheels", "barstamp", "barbadge"]; // these have a second picture and clip for dark mode
const STILLS = { shieldfont: "shieldfont",
  boringphone: "boringphone", macbook: "macbook-megatable", mysig: "iphone-mysig", ourice: "ourice", barstamp: "barstamp", barbadge: "barbadge",
  fridge: "heineken-fridge", feedpeek: "ipad-feedpeek", winepopper: "winepopper", fitting: "erasmus-fitting", vibe: "vibe-os", guapore: "guapore", pringheels: "pringheels",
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
    lab: "shieldfont",
  },
  {
    href: "phone.html",
    cssClass: "bphone",
    title: "HEINEKEN",
    // subtitle: "THE FRESHEST UPGRADE COMES STRAIGHT FROM 2005",
    subtitle: "WE MADE PHONES (REALLY) BORING AGAIN",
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
    lab: window.BAR_XP,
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
    href: "pringheels.html",
    cssClass: "pringheels",
    title: "PRINGLES",
    subtitle: "WE MADE PEOPLE TALLER TO SELL A TALLER CAN",
    tags: ["📐 STRAT", "✏️ CREAT"],
    // a sneaker with the red heel strapped on; on hover the heel comes off
    lab: "pringheels",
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

// Function to generate HTML for a single project
function generateProjectHTML(project) {
  const filteredTags = project.tags.filter((tag) => ALLOWED_BADGES.has(tag));
  const currentPage = getCurrentPage();
  const isActive = project.href === currentPage;
  const activeClass = isActive ? " active-thumb" : "";

  return `
    <a href="${project.href}" class="thumb ${project.cssClass}${activeClass}${project.lab ? " has-lab" : ""}"${
      project.lab ? ` data-lab="${project.lab}"` : ""
    }>
      ${THEMED.includes(project.lab) ? `<img class="lab-still only-dark" src="images/3d/${STILLS[project.lab]}-dark-still.webp" alt="" loading="lazy" decoding="async" draggable="false" />` : ""}
      ${project.lab ? `<img class="lab-still${THEMED.includes(project.lab) ? " only-light" : ""}"${THEMED.includes(project.lab) ? ' loading="lazy"' : ""} src="images/3d/${STILLS[project.lab]}-still.webp" alt="" decoding="async" draggable="false" />` : ""}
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
    </div>
    <div id="hover-box"></div>
  `;
}

// Auto-render when imported
document.addEventListener("DOMContentLoaded", () => {
  const placeholder = document.querySelector(".thumbnails-placeholder");
  if (placeholder) placeholder.innerHTML = renderTheSection();
  // plays the pre-rendered clips on hover; the 3D engine itself loads only on a click or drag on a project page
  if (document.querySelector("[data-lab]")) import("./lab3d/clips.js?v=7a303d9e").catch((e) => console.warn("3D", e));
});
