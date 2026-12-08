/* main.js — index.html gallery: renders public projects and the category filter. */

const grid = document.querySelector("#project-grid");
const filters = [...document.querySelectorAll(".filter-btn")];
let projects = [];

function card(p) {
  const visual = el("div", { class: "project-visual" }, coverVisual(p));
  if (p.mediaType !== "image") visual.append(el("span", { class: "video-badge", text: p.mediaType === "video" ? "▶ VIDEO" : "▶ IMAGE + VIDEO" }));
  return el("a", { class: "project-card", href: `project.html?id=${encodeURIComponent(p.id)}` },
    visual,
    el("div", { class: "project-info" },
      el("div", {},
        el("h3", { class: "project-title", text: p.title }),
        el("span", { class: "project-category", text: [p.category, p.subtitle].filter(Boolean).join(" — ") })),
      el("span", { class: "project-year", text: p.year })));
}

function message(textValue) {
  grid.replaceChildren(el("p", { class: "grid-message", text: textValue }));
}

function render(category = "ALL") {
  const visible = projects.filter(p => category === "ALL" || p.category === category);
  if (!visible.length) return message("No projects in this category yet.");
  grid.replaceChildren(...visible.map(card));
}

function updateCounts() {
  filters.forEach(button => {
    const cat = button.dataset.filter;
    const count = cat === "ALL" ? projects.length : projects.filter(p => p.category === cat).length;
    button.querySelector("span").textContent = String(count).padStart(2, "0");
    button.disabled = count === 0;
  });
}

filters.forEach(button => button.addEventListener("click", () => {
  filters.forEach(item => { item.classList.toggle("active", item === button); item.setAttribute("aria-pressed", String(item === button)); });
  render(button.dataset.filter);
}));

(async function init() {
  message("Loading projects…");
  try {
    projects = await loadProjects();
    updateCounts();
    render();
  } catch (error) {
    console.error("Could not load projects:", error);
    message(loadErrorMessage());
  }
})();
