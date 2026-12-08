# KIM KYUNGWON — Portfolio

A responsive visual-design portfolio starter built with HTML, CSS and Vanilla JavaScript.

## Design direction
- Concept: **A COLLECTION OF EXPERIMENTS.**
- Palette: white / silver / pink
- Navigation: fixed vertical sidebar on desktop, compact horizontal navigation on mobile
- Layout: editorial typography, asymmetric project grid, generous whitespace

## Run locally
Project data is loaded from `data/projects.json`, so the site must be served over HTTP —
opening `index.html` directly (file://) will show a "Projects could not be loaded" message.
Use VS Code Live Server or run:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Customize your portfolio
1. Edit `data/projects.json` — it is the single source of project data (`js/main.js` no longer contains any).
2. Put images in `assets/projects/<id>/` and reference them with `cover` and `images`. Projects without a `cover` use the CSS placeholder for their `theme`.
3. Email, Instagram and GitHub links are set in the contact section of `about.html`.
4. Add a real Vimeo embed for your motion project after confirming the video privacy and embed settings.
5. Keep private information and API tokens out of the public repository.

## Project fields (`data/projects.json`)

| Field | Notes |
|---|---|
| `id` | `"01"` … — used in `project.html?id=01` |
| `title`, `subtitle`, `category`, `year` | `category`: GRAPHIC / ILLUSTRATION / BRANDING / EDITORIAL / MOTION |
| `description`, `concept`, `process`, `role` | `process` steps can be split with `→` |
| `tools` | Array of strings |
| `cover` | Thumbnail / hero image, e.g. `assets/projects/01/cover.jpg` (falls back to the first image, then a CSS placeholder) |
| `images` | Up to 5: `[{ "src": "assets/projects/01/1.jpg", "caption": "…" }]` |
| `links` | `[{ "label": "Behance", "url": "https://…" }]` |
| `layout` | `A` visual gallery · `B` editorial · `C` case study |
| `visibility` | `public` or `private` (private entries are never shown) |
| `mediaType` | `image` · `video` · `mixed` |
| `vimeoUrl`, `videoRatio`, `videoDescription` | `videoRatio`: `16:9` · `9:16` · `1:1` |
| `theme` | Placeholder colour: silver / pink / lilac / cream / dark |
| `createdAt`, `updatedAt` | Written by Apps Script |

## Project structure

```text
.
├── index.html          # gallery
├── project.html        # project detail (A/B/C)
├── about.html          # about + contact
├── css/style.css
├── js/common.js        # shared helpers, validation, data loading
├── js/main.js          # gallery + filter
├── js/project.js       # detail templates, lightbox, prev/next
├── data/projects.json
├── assets/
│   ├── images/
│   └── projects/
├── scripts/Code.gs
├── .nojekyll
├── README.md
└── Dev_status.md
```

## GitHub Pages
Push this folder to a GitHub repository, then open **Settings → Pages** and deploy from the `main` branch, root folder. The site URL will be shown in the Pages settings after deployment.

## Note
This is a front-end starter prototype. The Google Forms → Sheets → Apps Script → GitHub publishing workflow is not connected yet. Configure and test that separately before describing the site as an automated publishing system.
