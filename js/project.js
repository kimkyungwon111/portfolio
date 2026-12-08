/* project.js — project.html?id=XX
   Renders one public project with its chosen template:
   A = visual gallery, B = editorial, C = case study.
   Empty fields are skipped. Images open in a lightbox. Prev / next link to neighbouring projects. */

const root = document.querySelector("#project-root");
const lightbox = document.querySelector("#lightbox");
const lbImage = lightbox.querySelector(".lb-image");
const lbCaption = lightbox.querySelector(".lb-caption");
const lbCount = lightbox.querySelector(".lb-count");
let lbItems = [];
let lbIndex = 0;
let lbReturnFocus = null;

/* ---------- Small builders ---------- */

// A labelled block; returns null when there is nothing to show.
function block(label, content, cls = "") {
  if (!content || (Array.isArray(content) && !content.length)) return null;
  const body = typeof content === "string" ? el("p", { text: content }) : content;
  return el("section", { class: `pd-block ${cls}`.trim() }, el("h2", { class: "pd-label", text: label }), body);
}

function tags(list) {
  return list.length ? el("div", { class: "pd-tags" }, list.map(t => el("span", { class: "pd-tag", text: t }))) : null;
}

function linkList(links) {
  if (!links.length) return null;
  return el("ul", { class: "pd-links" }, links.map(l => el("li", {},
    el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer", text: `${l.label || new URL(l.url).hostname} ↗` }))));
}

function facts(p) {
  const rows = [["CATEGORY", p.category], ["YEAR", p.year], ["ROLE", p.role], ["TOOLS", p.tools.join(" / ")]].filter(r => r[1]);
  return el("dl", { class: "pd-facts" }, rows.map(([k, v]) => el("div", {}, el("dt", { text: k }), el("dd", { text: v }))));
}

function processSteps(textValue) {
  if (!textValue) return null;
  const steps = textValue.split(/\s*(?:→|->|\n)\s*/).filter(Boolean);
  if (steps.length < 2) return el("p", { text: textValue });
  return el("ol", { class: "pd-steps" }, steps.map((s, i) => el("li", {}, el("span", { text: String(i + 1).padStart(2, "0") }), s)));
}

// Clickable figure that opens the lightbox at its index.
function figure(item, index, cls = "") {
  const button = el("button", { class: "pd-zoom", type: "button", "aria-label": `Enlarge image${item.caption ? `: ${item.caption}` : ""}`, onclick: () => openLightbox(index) },
    el("img", { src: item.src, alt: item.caption || "Project image", loading: index === 0 ? "eager" : "lazy", decoding: "async" }));
  return el("figure", { class: `pd-figure ${cls}`.trim() }, button, item.caption ? el("figcaption", { text: item.caption }) : null);
}

/* ---------- Media ---------- */

// Hero = video (video projects) or cover / first image. The rest go to the gallery.
function media(p) {
  const all = [];
  if (p.cover) all.push({ src: p.cover, caption: "" });
  all.push(...p.images);
  lbItems = all;
  const showVideo = p.mediaType !== "image";
  let hero;
  if (p.mediaType === "video") hero = videoFrame(p);
  else if (all.length) hero = figure(all[0], 0, "pd-hero");
  else hero = el("div", { class: "pd-hero pd-hero-placeholder" }, coverVisual(p, { eager: true }));
  const galleryStart = p.mediaType === "video" ? 0 : 1;
  const gallery = all.slice(galleryStart).map((item, i) => figure(item, i + galleryStart));
  const video = p.mediaType === "mixed" ? el("div", { class: "pd-video" }, videoFrame(p), p.videoDescription ? el("p", { class: "pd-caption", text: p.videoDescription }) : null) : null;
  const videoNote = p.mediaType === "video" && p.videoDescription ? el("p", { class: "pd-caption", text: p.videoDescription }) : null;
  return { hero, gallery, video, videoNote, showVideo };
}

function header(p) {
  return el("header", { class: "pd-header" },
    el("p", { class: "pd-meta", text: [p.id, p.category, p.year].filter(Boolean).join(" / ") }),
    el("h1", { class: "pd-title", text: p.title }),
    p.subtitle ? el("p", { class: "pd-subtitle", text: p.subtitle }) : null);
}

/* ---------- Templates ---------- */

// A — visual gallery: big images first, compact text.
function layoutVisual(p) {
  const m = media(p);
  return el("article", { class: "pd pd-visual" },
    header(p),
    m.hero, m.videoNote,
    el("div", { class: "pd-info" },
      el("div", { class: "pd-info-main" },
        block("OVERVIEW", p.description),
        block("DESIGN CONCEPT", p.concept),
        block("PROCESS", processSteps(p.process))),
      el("aside", { class: "pd-info-side" }, facts(p), block("LINKS", linkList(p.links)))),
    m.video,
    m.gallery.length ? el("div", { class: "pd-gallery" }, m.gallery) : null);
}

// B — editorial: sticky text column beside a column of images with captions.
function layoutEditorial(p) {
  const m = media(p);
  return el("article", { class: "pd pd-editorial" },
    el("div", { class: "pd-text-col" },
      header(p),
      p.description ? el("p", { class: "pd-lead", text: p.description }) : null,
      block("DESIGN CONCEPT", p.concept),
      block("PROCESS", processSteps(p.process)),
      facts(p),
      block("LINKS", linkList(p.links))),
    el("div", { class: "pd-image-col" }, m.hero, m.videoNote, m.video, m.gallery));
}

// C — case study: facts table, then numbered sections.
function layoutCase(p) {
  const m = media(p);
  const sections = [
    ["OVERVIEW", p.description ? el("p", { class: "pd-lead", text: p.description }) : null],
    ["DESIGN CONCEPT", p.concept],
    ["PROCESS", processSteps(p.process)],
    ["VIDEO", m.video],
    ["OUTCOME", m.gallery.length ? el("div", { class: "pd-gallery pd-gallery-even" }, m.gallery) : null],
    ["LINKS", linkList(p.links)]
  ].filter(([, content]) => content);
  return el("article", { class: "pd pd-case" },
    header(p),
    facts(p),
    m.hero, m.videoNote,
    sections.map(([label, content], i) => block(`${String(i + 1).padStart(2, "0")} — ${label}`, content, "pd-case-section")));
}

/* ---------- Prev / next ---------- */

function pager(list, index) {
  const item = (p, dir) => p
    ? el("a", { class: `pager-link pager-${dir}`, href: `project.html?id=${encodeURIComponent(p.id)}` },
        el("span", { class: "pager-dir", text: dir === "prev" ? "← PREVIOUS" : "NEXT →" }),
        el("span", { class: "pager-title", text: p.title }))
    : el("span", { class: `pager-link pager-${dir} is-empty`, "aria-hidden": "true" });
  return el("nav", { class: "pager", "aria-label": "Other projects" },
    item(list[index - 1], "prev"),
    el("a", { class: "pager-all", href: "index.html#works", text: "ALL WORKS" }),
    item(list[index + 1], "next"));
}

/* ---------- Lightbox ---------- */

function showLightbox(index) {
  lbIndex = (index + lbItems.length) % lbItems.length;
  const item = lbItems[lbIndex];
  lbImage.src = item.src;
  lbImage.alt = item.caption || "Project image";
  lbCaption.textContent = item.caption;
  lbCount.textContent = `${String(lbIndex + 1).padStart(2, "0")} / ${String(lbItems.length).padStart(2, "0")}`;
  lightbox.classList.toggle("single", lbItems.length < 2);
}
function openLightbox(index) {
  if (!lbItems.length) return;
  lbReturnFocus = document.activeElement;
  showLightbox(index);
  lightbox.showModal();
}
lightbox.querySelector(".lb-close").addEventListener("click", () => lightbox.close());
lightbox.querySelector(".lb-prev").addEventListener("click", () => showLightbox(lbIndex - 1));
lightbox.querySelector(".lb-next").addEventListener("click", () => showLightbox(lbIndex + 1));
lightbox.addEventListener("click", event => { if (event.target === lightbox) lightbox.close(); });
lightbox.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") showLightbox(lbIndex - 1);
  if (event.key === "ArrowRight") showLightbox(lbIndex + 1);
});
lightbox.addEventListener("close", () => { lbImage.removeAttribute("src"); if (lbReturnFocus) lbReturnFocus.focus(); });

/* ---------- Init ---------- */

function notFound(messageText) {
  root.replaceChildren(el("div", { class: "pd-empty" },
    el("p", { class: "pd-meta", text: "PROJECT NOT FOUND" }),
    el("h1", { class: "pd-title", text: messageText }),
    el("a", { class: "text-link", href: "index.html#works", text: "← BACK TO ALL WORKS" })));
}

(async function init() {
  const id = new URLSearchParams(location.search).get("id");
  try {
    const list = await loadProjects();
    const index = list.findIndex(p => p.id === id);
    if (index === -1) return notFound("This project doesn't exist or isn't public.");
    const p = list[index];
    document.title = `${p.title} — KIM KYUNGWON`;
    const description = document.querySelector('meta[name="description"]');
    if (description && p.description) description.setAttribute("content", p.description);
    const view = { visual: layoutVisual, editorial: layoutEditorial, case: layoutCase }[p.layout](p);
    root.replaceChildren(view, pager(list, index));
  } catch (error) {
    console.error("Could not load project:", error);
    notFound(loadErrorMessage());
  }
})();
