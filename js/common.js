/* KIM KYUNGWON — Portfolio
   common.js: shared helpers for every page.
   - Loads data/projects.json and keeps only public projects.
   - Builds DOM with textContent / setAttribute only (no innerHTML with data).
   - Validates image paths, external links and Vimeo URLs before use. */

const DATA_URL = "data/projects.json";
const CATEGORIES = ["GRAPHIC", "ILLUSTRATION", "BRANDING", "EDITORIAL", "MOTION"];
const LAYOUTS = { A: "visual", B: "editorial", C: "case", visual: "visual", editorial: "editorial", case: "case", image: "visual", video: "visual" };
const RATIOS = ["16:9", "9:16", "1:1"];
const THEMES = ["silver", "pink", "lilac", "cream", "dark"];

/* ---------- DOM builder ---------- */

// el("p", {class: "x"}, "text", childNode, ...) — strings become text nodes, never HTML.
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false || child === "") continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/* ---------- Validation ---------- */

// Images: relative paths inside assets/, or https URLs.
function safeImage(src) {
  const value = String(src || "").trim();
  if (!value) return "";
  if (/^assets\/[\w\-./]+\.(jpe?g|png|gif|webp|avif|svg)$/i.test(value) && !value.includes("..")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch { return ""; }
}

// External links: http(s) or mailto only.
function safeLink(href) {
  try {
    const url = new URL(String(href || "").trim());
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

// Vimeo: official hosts and numeric IDs only; keeps the private-link hash. No autoplay.
function vimeoEmbed(raw) {
  try {
    const u = new URL(String(raw || "").trim());
    if (u.protocol !== "https:" || u.username || u.password || u.port) return "";
    let m;
    if (u.hostname === "vimeo.com" || u.hostname === "www.vimeo.com") m = u.pathname.match(/^\/(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
    else if (u.hostname === "player.vimeo.com") m = u.pathname.match(/^\/video\/(\d+)\/?$/);
    if (!m) return "";
    const h = m[2] || u.searchParams.get("h");
    if (h && !/^[a-zA-Z0-9]+$/.test(h)) return "";
    return "https://player.vimeo.com/video/" + m[1] + (h ? "?h=" + h : "");
  } catch { return ""; }
}

/* ---------- Data ---------- */

function text(value) { return String(value ?? "").trim(); }

function normalize(raw, index) {
  const tools = Array.isArray(raw.tools) ? raw.tools : String(raw.tools || "").split(/[,/]/);
  const images = (Array.isArray(raw.images) ? raw.images : [])
    .map(item => (typeof item === "string" ? { src: item, caption: "" } : item || {}))
    .map(item => ({ src: safeImage(item.src), caption: text(item.caption) }))
    .filter(item => item.src)
    .slice(0, 5);
  const links = (Array.isArray(raw.links) ? raw.links : [])
    .map(item => (typeof item === "string" ? { label: "", url: item } : item || {}))
    .map(item => ({ url: safeLink(item.url), label: text(item.label) }))
    .filter(item => item.url);
  const vimeoUrl = text(raw.vimeoUrl || raw.video);
  let mediaType = ["image", "video", "mixed"].includes(raw.mediaType) ? raw.mediaType : (raw.layout === "video" || vimeoUrl ? "video" : "image");

  return {
    id: text(raw.id || index + 1).padStart(2, "0"),
    title: text(raw.title) || "Untitled",
    subtitle: text(raw.subtitle),
    category: text(raw.category).toUpperCase(),
    year: text(raw.year),
    description: text(raw.description),
    concept: text(raw.concept),
    process: text(raw.process),
    tools: tools.map(text).filter(Boolean),
    role: text(raw.role),
    cover: safeImage(raw.cover),
    images,
    links,
    layout: LAYOUTS[text(raw.layout)] || "visual",
    visibility: text(raw.visibility || "public").toLowerCase(),
    mediaType,
    vimeoEmbed: mediaType === "image" ? "" : vimeoEmbed(vimeoUrl),
    videoRatio: RATIOS.includes(raw.videoRatio) ? raw.videoRatio : "16:9",
    videoDescription: text(raw.videoDescription),
    theme: THEMES.includes(raw.theme) ? raw.theme : "silver"
  };
}

// Returns public projects only. Private entries never reach the page.
async function loadProjects() {
  const response = await fetch(DATA_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("projects.json must be an array");
  return data.map(normalize).filter(p => p.visibility === "public");
}

function loadErrorMessage() {
  return location.protocol === "file:"
    ? "Projects could not be loaded. Open the site through a local server (see README) — browsers block loading JSON from a file:// page."
    : "Projects could not be loaded. Please try again later.";
}

/* ---------- Shared visuals ---------- */

// Card / hero visual: cover image if there is one, otherwise the first detail image, otherwise a CSS placeholder.
function coverVisual(p, { eager = false } = {}) {
  const src = p.cover || (p.images[0] && p.images[0].src);
  if (src) return el("img", { src, alt: `${p.title} cover`, loading: eager ? "eager" : "lazy", decoding: "async" });
  return el("div", { class: `visual-placeholder ${p.theme}`, "aria-hidden": "true" },
    el("span", { class: "placeholder-no", text: p.id }),
    el("span", { class: "placeholder-tag", text: `${p.category} / ${p.year}` }));
}

function videoFrame(p) {
  const ratio = p.videoRatio.replace(":", " / ");
  const frame = el("div", { class: `video-frame ratio-${p.videoRatio.replace(":", "x")}`, style: `aspect-ratio: ${ratio}` });
  if (p.vimeoEmbed) {
    frame.append(el("iframe", {
      src: p.vimeoEmbed, title: `${p.title} — video`, loading: "lazy",
      allow: "fullscreen; picture-in-picture", allowfullscreen: true
    }));
  } else {
    frame.append(el("div", { class: "video-placeholder" },
      el("span", { text: "▶" }), el("span", { text: "VIDEO COMING SOON" })));
  }
  return frame;
}

/* ---------- Sidebar navigation ---------- */

function initNav() {
  const links = [...document.querySelectorAll(".nav-link[data-section]")];
  const setActive = id => links.forEach(link => {
    const on = link.dataset.section === id;
    link.classList.toggle("active", on);
    if (on) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
  });
  setActive(document.body.dataset.section || "");

  // On pages with several sections, follow the scroll position.
  const sections = links.map(link => document.getElementById(link.dataset.section)).filter(Boolean);
  if (sections.length < 2) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) setActive(entry.target.id); });
  }, { rootMargin: "-35% 0px -55% 0px" });
  sections.forEach(section => observer.observe(section));
  window.addEventListener("scroll", () => {
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) setActive(sections.at(-1).id);
  }, { passive: true });
}

document.addEventListener("DOMContentLoaded", initNav);
