# Rincy & Jobin — engagement invitation

A responsive, mobile-first Christian engagement invitation made with plain HTML, CSS, and JavaScript, ready to deploy to Vercel as a static site.

**Opening:** guests see a gatefold card with floral line art from the printed invitation. The RJ monogram writes itself into a gold medallion across the seam. Tapping it makes the two panels swing open, rose petals drift down, and the wedding song starts (mute or unmute with the headphone button).

**Page:** hosts and family details from the printed card, a scratch card that reveals the date and starts the countdown, ceremony and reception cards with map links and an "Add to calendar" button, a save-the-date for the wedding on 30 January 2027, and a closing "Joined in love" section. Two gold rings rest on the sides of the screen and drift as guests scroll, then interlock in that section. Right under the joined rings, a framed save-the-date poster card plays in a double-exposure style: one photo of the couple large and softly faded in the background, a cut-out of the couple from the other photo standing in front, a warm light leak and rising golden dust. The names blur into focus, the couple rises into place and "Together forever" settles in.

Reduced-motion preferences are respected, and the date can also be revealed with a button or keyboard.

## Details in the code

- Countdown date: `wedding.date` at the top of `script.js` (2 January 2027, 11:30 AM IST)
- Wording, venues and map links: `index.html`
- Logo: `asset/rj-logo.svg` (also inlined in `index.html` as the `#rj-logo` symbol)
- Poster images: `asset/poster-bg.jpg` (background) and `asset/poster-couple.webp` (cut-out with transparent background)
- Floral art: `asset/floral-top-right.png`, `asset/floral-bottom-left.png`

## Deploy to Vercel

Import this folder as a project in Vercel. No build command or framework preset is needed. The reference videos and palette image in `asset/` are kept for design reference only; `.vercelignore` keeps them out of the deployed site.
