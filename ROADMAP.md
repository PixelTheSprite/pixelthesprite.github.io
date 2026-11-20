# Roadmap

## Next up

- [ ] **Logo:** the spinning globe in `assets/js/desktop.js` is a placeholder; swap in a real pixel logo when there is one.
- [ ] Fill in the "Short one-liner here" descriptions in the projects table in `index.html` (or drop the column).
- [ ] Add the Instagram post links and missing alt text in `assets/data/photos.json`, then add more photos (see `test-harness/README.md`).

## Later

- [x] **404 page:** `404.html` is a Win95 error dialog. GitHub Pages shows it at any missing address, so its links all start with `/`.
- [x] **Favicon:** `favicon.ico`, `favicon.svg` and `apple-touch-icon.png`, a pixel portrait drawn in `scripts/make-favicon.mjs`.
- [x] **Custom styles:** `assets/css/style.css` holds the theme plus site-specific changes at the bottom.
- [x] **More 90s touches:** a visit counter on the home page (counts each visitor's own visits in their browser; a site-wide count would need a server or third-party service). Also: Win95 windows, taskbar footer with clock, under-construction banner, 404 error dialog.
- [ ] **Site-wide visit counter:** the home page odometer only counts each visitor's own visits. GitHub Pages can't store a shared total, so the count needs an outside service:
  - **GoatCounter (preferred):** free, cookie-free analytics. Add its script to each page, turn on "Allow public counter", and have `[data-visit-counter]` in `assets/js/desktop.js` read `https://<site-code>.goatcounter.com/counter/TOTAL.json`. Needs a GoatCounter sign-up first.
  - **Or a Cloudflare Worker + KV:** a small counter we own, on the free tier. Keep a once-per-browser guard so reloads don't inflate it.
  - Either way, fall back to the current per-browser count if the service is down or blocked.
- [ ] **Guestbook:** would need somewhere to store entries, e.g. GitHub Discussions on this repo (visitors need a GitHub account).
- [x] **Project data file:** projects live in `assets/data/projects.json` and `assets/js/projects.js` builds the cards.
