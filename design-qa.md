# Design QA — Aditya portfolio

Compared the reference at https://haoqi.design/ with the local build at desktop and 390 × 844 mobile sizes. Verified the mobile hero, one-page scroll travel, project grid, menu, Work jump, and browser console.

## Implemented

- The same TikTok Sans, Geist Mono, and Departure Mono font files used by the reference.
- The reference's hello, cursor, and footer 3D geometry, rendered in WebGL and animated with scroll and pointer movement.
- Lenis smooth scrolling with wheel travel tuned against the reference.
- Fixed grid and telemetry, mobile menu, scrolling narrative, color theme control, sound control with the reference music, and animated stickers.
- Real screenshots and direct links for Tally, Surge, and Klik.

## Observed limitation

The reference uses a custom refraction shader for its 3D objects. This build renders the same geometry with a tuned physical material, so highlight and glass details are close but not pixel identical. Project images and copy are Aditya's by design.
