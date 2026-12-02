# RITU — loose leaf tea for six seasons

Static site: no build step. Open `index.html` through any web server
(for example `python3 -m http.server` in this folder, then visit http://localhost:8000).
Opening the file directly from disk also works in most browsers.

## Pages (all connected)
Home (season slider) · Blends (filter, sort) · Blend detail · Our story · Find your season (quiz) ·
Gift boxes · Brewing guide + timer · Wishlist · Bag · Checkout · Orders · Help · Contact · Privacy · Search (press `/`)

## Slider controls
Scroll, drag or swipe, arrow keys, the side arrows, or click a season on the dial.

## Going live
- `js/config.js`: prices for delivery, contact email, and backend endpoints for orders, contact and newsletter.
  With endpoints left as `null` the site runs in demo mode and stores everything in the browser only.
- `js/data.js`: product names, prices, ingredients and brewing figures are sample content. Replace them.
- Payments are not integrated. Connect your payment provider on the server that receives `endpoints.order`,
  and recalculate prices there; never trust totals sent from a browser.
- `assets/img`: ingredient cut-outs made from your sheet (upscaled 4x). `assets/fonts`: Cormorant Garamond, Mukta,
  Tiro Devanagari Sanskrit (SIL Open Font License, licences included).
