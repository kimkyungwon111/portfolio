# Development Status

## Completed
- [x] Initial visual direction: white / silver / pink
- [x] Fixed left vertical navigation on desktop
- [x] Responsive compact navigation on mobile
- [x] Hero section and abstract visual composition
- [x] Selected works grid
- [x] Category filtering (Vanilla JavaScript)
- [x] Project detail dialog
- [x] About and Contact sections
- [x] README and starter folder structure
- [x] `main.js` loads projects from `data/projects.json` (single data source)
- [x] Cover images, detail galleries and Vimeo embeds supported via JSON fields
- [x] Dialog visual sizing, filter counts/`aria-pressed`, focus styles, contact links, small-text sizes fixed

- [x] 3-page structure: `index.html` (gallery), `project.html?id=` (detail), `about.html` (about + contact)
- [x] Detail templates A (visual gallery) / B (editorial) / C (case study), chosen per project via `layout`
- [x] Empty fields hidden; image lightbox (keyboard ← → Esc); lazy-loaded images; previous / next project
- [x] Data schema matches the course spec: process, role, images + captions (max 5), links, visibility, mediaType (image / video / mixed), vimeoUrl, videoRatio (16:9 / 9:16 / 1:1), videoDescription, createdAt / updatedAt
- [x] Private projects (`visibility: "private"`) never rendered — tested locally with a private entry (removed before publishing: the repo is public)
- [x] All project data rendered with textContent / setAttribute (no innerHTML with data); image paths and links validated
- [x] Vimeo: official hosts + numeric ID only, private hash kept, no autoplay — tested valid / hash / wrong host / javascript: URLs
- [x] Browser check (Playwright, 1440px + 390px): all pages, filters, lightbox, pager, not-found state

## To do
- [ ] Remove sample images in `assets/projects/` before submission
- [ ] Replace sample project titles, descriptions and years with final portfolio content
- [ ] Add original project cover images and detail images
- [ ] Add at least three real projects
- [ ] Add at least one real video or mixed-media project
- [ ] Add Vimeo embed and verify privacy/embed settings
- [x] Update email and Instagram destinations
- [x] Add GitHub link (github.com/kimkyungwon111)
- [ ] Connect Google Form and Google Sheet
- [ ] Implement and test Apps Script publishing to GitHub
- [ ] Keep GitHub token in Apps Script Script Properties only
- [x] Test mobile screenshots and responsive behavior (390px / 1440px checked)
- [ ] Deploy to GitHub Pages and verify the public URL
- [ ] Final accessibility, link and content review

## Current limitation
The project registration pipeline is not implemented. The website reads sample data from `data/projects.json`; the Apps Script pipeline would write to that same file.
