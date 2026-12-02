# Portfolio

A responsive portfolio of Aditya Singh's selected work. Scrolling on desktop, tablet, or mobile moves from the three-floor studio overview through Tally, Surge, and Klik. Each project's real screen is placed inside its floor, alongside a short description and direct link. A project gallery keeps every link accessible below the tour.

## Projects

- **Tally:** React Native expense tracker. App screen from `E:\Projects\Tally\landing\assets\app-home.png`.
- **Surge:** Offline-first QR payments for live events. Website screenshot from the live Surge site.
- **Klik:** Electron app for installing MCP servers, skills, and plugins. Screenshot from `E:\Projects\Klik\docs\screenshot.png`.

The portfolio links to the live [Tally](https://adityasingh38.github.io/tally/index.html) and [Surge](https://trysurge.in/) sites. Tally and Klik also link to their public repositories. Surge's repository is private.

The original three-room `images/workspace-diorama.png` asset was created with the built-in imagegen tool for this portfolio. Prompt: an open-front miniature three-level software studio, with finance, event payments, and developer tools represented as distinct rooms; soft clay-render materials in lavender, peach, blue, and cream; no text or logos; transparent background.

## Run locally

Run `python -m http.server 3000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:3000/`.

The private hosted site uses the tracked `dist/` directory. Copy source HTML, CSS, JavaScript, and images into `dist/` before the next Sites deployment.
