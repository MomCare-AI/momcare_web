# Redesign rules

Agreed on 20 Dec 2026, before any redesign work started. The owner asked for the whole interface to be redesigned one step
at a time. Read this before changing any screen. It adds to `CLAUDE.md`, `AGENTS.md` and `docs/conventions.md`; their rules
on clinical safety, the API client and committing still apply.

## 1. The order of work

One step at a time, in this order. The next step starts only when the owner has seen the current one and approved it.

| Step | What                | Where in the code                                                                           |
| ---- | ------------------- | ------------------------------------------------------------------------------------------- |
| 1    | Marketing page      | `/` (`src/app/components`, `landing.css`)                                                   |
| 2    | Sign in and sign up | `/login`, `/register`, forgot and reset password                                            |
| 3    | Clinical dashboard  | `/dashboard` (Overview) and the shell around it: sidebar, top bar, tabs                     |
| 4    | Patients            | The patient record, then its 22 pages group by group, in the order of `patientTabGroups.ts` |
| 5    | Quick lookup        | `/dashboard/lookup`, patients and staff                                                     |
| 6    | Everything else     | Order to be set by the owner: the other dashboard pages, the NGO portal, the admin console  |

- A big step is split into smaller parts, and each part is shown before the next one starts.
- Never redesign several steps in one go, and never start a later step early.
- What is learned in one step (colours, spacing, buttons, cards) is carried into the next, so the system ends up as one
  design. When a later step improves a shared part, the earlier pages that use it are checked again.

## 2. The owner watches the work live

- The site runs on this computer and stays open in the preview pane on the right for the whole of a step.
- Changes appear there as they are made. Every page is shown at the sizes in section 9.
- At the end of a part: say what changed, what moved and why, and what is worth looking at.

## 3. Nothing gets lost

Before touching a page, write down everything on it: every section, button, link, field, filter, count, message, dialog,
and what each role sees. That list is the checklist for the new design.

- Every item on the list is still there afterwards, unless the owner agreed to remove it.
- Things stay where they are when the place makes sense. When it does not, move them to a better place and say what moved,
  from where to where, and why.
- Loading, empty, error, "no permission" and "session expired" states are part of the page and are redesigned with it.
- Page addresses do not change, so links, notifications and bookmarks keep working.
- Use own judgement on layout, hierarchy and wording. Ask before removing a feature or changing how something works.

## 4. API calls

- List every request a page makes before changing it: method, address, what it fills on the page.
- Remove a request from a page when nothing on that page uses its data. Remove duplicate requests for the same data.
- Delete the function itself only when no other page, test or background refresh uses it. Search first.
- Some requests show nothing on screen but matter (session refresh, permissions, unread counts, audit). Those are not extra.
- All requests go through `authFetch` / `authJson` and TanStack Query. No second API client, no direct `fetch`.
- Never replace real data with sample data to make a design look complete.
- If the backend is missing something, write it down for the backend. Do not fake it in the frontend.

## 5. Speed

- Each page loads only the code, images and data it needs. Heavy parts (charts, maps, video) load when they are needed.
- Lists are searched and paged on the server.
- Animations move only `transform` and `opacity`, and stop for people who ask for reduced motion.
- Compare before and after: download size, number of requests, and time until the main content shows. A redesign does not
  ship slower than the page it replaces.

## 6. Testing after every change

- The backend is the live one on Railway (`https://api.momcare.solutions`), for the live site and for the preview on this
  computer. Decided by the owner on 20 Dec 2026.
- Before and after each page, use it in the browser against that backend, not only in automated tests.
- Check every request on the page: reading data (GET) and every action that saves, edits or deletes (POST, PUT, PATCH,
  DELETE). Confirm the change was really saved by reloading.
- Check the failure cases too: wrong input, no permission, server error, empty data.
- Check each role that can open the page.
- Run the type check, lint and the tests for what changed, then the full suite before a commit.
- The preview changes the data on the live server. That is fine: the owner confirmed on 20 Dec 2026 that the one or two
  hospitals in the system are fake. Adding, editing and deleting patients, readings, notes and so on is part of testing.
- Still ask first before deleting a whole hospital or a user account, because that could lock the team out, and before
  sending an email or invitation to an address the owner has not given.
- If a real hospital ever joins, this section has to change before any more testing.
- The owner signs in to the test accounts. Passwords are never asked for or written down.
- Write the result in `docs/verification-log.md`. Anything not tested is said plainly.

## 7. Rules the new design must still follow

- No invented clinical data. Missing data looks missing, and an error never looks like "nothing to show".
- The four risk colours (stable, moderate, high, critical) keep their meaning and always come with a text label.
- AI output is always labelled as decision support.
- One patient's, hospital's or user's data never appears for another.
- Text is readable (contrast at least 4.5 to 1), everything works with a keyboard, and nothing depends on colour alone.

## 8. Colours and font

Set by the owner on 20 Dec 2026 from two reference images, kept in `Design References` beside the frontend and backend
folders. They are other people's designs, so they are not added to this public repository, and their text, names and
pictures are not copied. This replaces the palettes and the "two design systems" in `CLAUDE.md`: the whole system now has
one look.

**The five colours**

| Colour | Code      | Used for                                                                                          |
| ------ | --------- | ------------------------------------------------------------------------------------------------- |
| White  | `#FFFFFF` | Cards and surfaces                                                                                |
| Ink    | `#040A0A` | Text, icons, the odd dark button                                                                  |
| Blue   | `#0358FF` | The main colour: main button, links, selected item, the one feature card that matters on a screen |
| Green  | `#84F75E` | Progress, positive results, small confirmations                                                   |
| Lime   | `#BCF74F` | Highlights and chart fills, next to green                                                         |

- The blue circle in the reference is labelled `#C923F8`, but that code is a purple. The circle itself measures `#0358FF`,
  and the dashboard reference is blue too, so blue is used unless the owner says otherwise.
- The dark blue gradient behind the palette is not part of the scheme.
- Only lighter and darker steps of these five are added: a light grey page background (about `#F4F6F6`, as in the dashboard
  reference), greys from ink for borders and secondary text, softer blues for hover and quiet fills.

**How much of each, so it looks designed and not generated**

- Roughly 75% white and light grey, 15% ink, 8% blue, 2% green and lime together.
- One blue area leads on each screen. If everything is blue, nothing stands out.
- Flat colour. No purple, glows, coloured shadows, glossy balls, blurred blobs, glass effects, or gradient backgrounds and
  text. The one exception is a lime to green fill inside a progress bar or chart, as in the reference.
- No emoji as icons. One line icon set, one size, one stroke.

**Where each colour goes, on every page** (added 22 Dec 2026, after the owner found pages such as System governance
mixing blue, lime, green and ink fills so the eye could not tell what mattered)

- **One lead:** at most one blue filled card per page, the thing that matters most (the hospital card on governance,
  the day band on the Overview). Everything else is white on the grey page.
- **Icon circles:** one style per page: soft blue circle with a blue icon. On the blue lead card: lime circle, ink icon.
  No ink, green or lime circles on white cards.
- **Small figures inside a card** (14 patients, 3 staff): light grey fill with an ink number and grey label. No blue or
  lime fills for ordinary numbers; colour is kept for state.
- **Lime only for:** where you are (the sidebar, the chosen filter tile), today or a countdown, and the circle on the
  blue lead card. Never a large fill behind ordinary content.
- **Selected:** a hub's page tabs and a record's sub-tabs in blue; a page's own tabs and toggles (Active / Inactive) in
  ink, so they read as the second level. Counts are small blue bubbles, white on a selected tab.
- **State chips** (Active, Done, Approved): quiet text chips: soft blue for normal and done, grey for inactive or not yet,
  ink for missed. Risk colours only for clinical risk and errors, always with words.
- **Charts** (changed 22 Dec 2026 after the owner called the calm chart colours "dull" three times): graphs use the
  vivid `--chart-*` tokens in `portal.css`, never the calm `--risk-*` ones. One series: blue bars with rounded tops, no
  empty grey tracks, one highlighted bar (lime) with a dark value tag. Several series: each its own lively colour (blue,
  ink, red, orange, teal, pink, violet), checked with the dataviz validator. Risk levels in a graph use chart red, orange,
  green and crimson, always with their words. Text badges and chips keep the calm `--risk-*` tokens. Small counts are
  rows or tiles, not a chart (Patients enrolled is one row per month).

**Readable (contrast measured; text needs 4.5)**

- White on blue 5.5 and blue on the light grey 5.0: fine.
- Ink on green 14.7, ink on lime 15.7: fine. Text on green and lime is always ink.
- Green on white 1.4, lime on white 1.3: cannot be read. Never text, thin lines or icons in green or lime on white.
- Ink on blue 3.7: not for text. Text on blue is white.

**Patient risk colours** stay separate, because the five colours have no amber or red and a clinician must be able to spot
danger. Amber and red appear only for moderate, high and critical risk and for errors, never as decoration, and always with
a text label. They are retuned to sit well beside the new palette.

**Font.** Outfit everywhere, in Regular, Medium and Semibold only. The site loads four font families today (Inter, Outfit,
Fraunces, Familjen Grotesk); the other three go as each page is redone. Check that figures line up in tables.

**Style taken from the dashboard reference:** white rounded cards on a light grey page, a pill shaped menu, plenty of space,
large calm headings, small line icons, one strong real picture or chart, cards of different sizes.

## 9. Every screen size

- The layout grows and shrinks with the screen. No fixed-width container that leaves empty white margins at the sides on a
  big screen. Side spacing is small, equal left and right, and scales with the width.
- On wider screens the space is used: more columns, wider charts, larger cards, pictures and headings. On narrower ones
  columns stack in reading order. Nothing is just zoomed.
- Paragraphs keep a readable line length inside their column; the rest of the row is filled by other content, not left blank.
- Sizes, spacing and type scale smoothly between sizes instead of jumping.
- One shared set of breakpoints for the whole system. The CSS has 19 different ones today.
- No sideways scrolling at any width. Wide tables become cards or scroll inside their own box.
- Phones: touch targets at least 44px, form fields at least 16px text so iPhones do not zoom in, room for the notch and the
  home bar, nothing that only works on hover.

Every part is checked at these widths before it is shown:

| Screen         | Widths checked                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| Phones         | 360 (Samsung, small Android), 375 (iPhone SE), 393 (iPhone), 412 (Samsung, Pixel), 440 (iPhone Pro Max) |
| Tablets        | 768, 820 and 1024, upright and sideways                                                                 |
| Small desktop  | 1280 and 1366                                                                                           |
| Medium desktop | 1440 and 1536                                                                                           |
| Large desktop  | 1920 and 2560                                                                                           |

The preview copies screen sizes, not real phones. Safari on an iPhone can behave differently, so the owner or the team opens
each finished step on a real iPhone and a real Android phone.

## 10. Saving and going live

- Each step has its own branch. Nothing is committed or pushed without the owner saying so in that message.
- `main` deploys to the live site, so only an approved and tested step goes there.
- Frontend and backend changes are never mixed in one commit.

## 11. A step is done when

- [ ] Every item on the page's list is present, or its removal was agreed
- [ ] Anything moved was pointed out
- [ ] Requests nobody uses are gone, and the rest return the right data
- [ ] Every save, edit and delete was tried with test data
- [ ] Every width in section 9, and every role, was looked at
- [ ] Only the colours and font in section 8 are used, and all text is readable
- [ ] It is not slower than before
- [ ] Type check, lint and tests pass, and the verification log is updated
- [ ] The owner has seen it and approved it

## 12. To settle before starting

- **Sign-in.** From step 2 the owner signs in to the preview, with each role that needs checking.
