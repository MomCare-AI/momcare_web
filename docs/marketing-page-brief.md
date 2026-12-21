# Marketing page brief

Given by the owner on 20 Dec 2026. Step 1 of `docs/redesign-rules.md`. Reference images 3 to 6 are in `Design References`,
outside this repository. Links to open for animation: https://pin.it/31MvORisM and https://pin.it/6jHAIQKSN

**Order:** the logo came first and was approved on 21 Dec. Then the opening screen, then the page.

## Logo

**Approved 21 Dec:** the first m is a mother beside her child, the child in green. "care" is ink on white and white on
blue. It lives in `src/core/brand/Logo.tsx`; every screen uses that component, never a copy or an image. What was asked for:

- A new logo. The mark has to work as a small icon and as the Play Store and App Store icon.
- The word MomCare with one letter (an m, an o, or the c of care) turned into a mother or child, so people see straight away
  that this is about maternal health.

## Opening screen

**Approved 21 Dec.** The name rises on blue and green water runs through its letters while the
page loads (the owner wants this water kept). Then the child bumps the o, the o goes to the middle of the screen, and the page
opens inside it. Turned down: water filling the whole screen, and opening from the o's place on the left. Replay it with
`/?opening=1`. What was asked for:

- When the site loads: the word MomCare very large with the icon, in white on blue (or on white if that works better), a
  green shimmer running through the letters while it loads, then a smooth move into the page. Lettering like the large
  "Healthcare" in reference 5.

## The page

**Built 21 Dec, waiting for the owner's review.** Top to bottom: menu, first screen (approved), the mother film, About,
the band film, the risk model, the escalation ladder, what changes, the platform (hospital, NGO and app screens),
testimonials (kept empty, see below), sources, questions, team, contact and footer. Parts live in
`src/app/components/hero`, `nav` and `site`. Owner's choices on the way: a light Medicom-like first screen instead of the
3D mother in the centre; the same Canva mother with her original anatomy half, in a navy shirt and jeans; little text on
the left; the system is for any country, not only Pakistan; the new band film (`Pulsara H1 Film.mp4`) replaces the old
prototype clip; the menu's highlight follows every part of the page.

What was asked for:

1. **Menu:** a fresh style in clear order, not the usual plain bar. References 3 and 6.
2. **Hero:** a 3D (or 2D) mother in the centre, standing on the bottom edge with no gap, with large text behind her. It
   should show at once how much the system matters, the way the body figures do in references 3 and 6.
3. **Longer page** that covers everything offered: the IoT band, the risk model, the software, the system for NGOs with
   screens, the system for hospitals with screens, and the mobile app for mothers with its screens.
4. **Video:** the IoT band video stays, and more like it.
5. **Testimonials.**
6. **Motion:** every section animates on scroll and flows into the next, with no jumps between sections.
7. **Type:** easy to read, like the type on iPhones. Sizes and colour balance like the references.

## Loading, for the whole system

- Replace the grey skeleton shimmer with one better idea: orbit, square morph or liquid fill, whichever suits the system.
- Typing dots in chat, notifications and similar places.

## To settle when the page starts

- **Testimonials** need real people and their permission. Until there are some, the section is designed but not filled with
  made-up quotes.
- **The mother image and new videos** have to be made or licensed. Ask before any paid generation.
- **Type:** Apple's own font may not be used on other devices' websites. Compare Outfit with the closest free match and let the
  owner choose.
- **The opening screen** must not slow people down: short, shown once per visit, skipped for reduced motion.
