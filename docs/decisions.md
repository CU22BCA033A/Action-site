# Decisions

Non-obvious choices, newest first.

## No demo data in the product
The owner wants the site ready for real use with no demo data. The home page no longer shows demo screenshots (with no public auction it says so plainly), the screenshot files are gone, `db:seed` adds only the sports and their presets, and the admin's "Rehearsal on demo data" option is removed: every auction starts empty. To practise, the admin creates a private test auction and deletes it. The demo-data module (`src/lib/demo`, `src/lib/domain/demo.ts`) stays only for the end-to-end tests, which create their own private auctions and hide them afterwards.

## Admin inbox and deletion requests
`/admin/inbox` lists contact messages (mark read, archive, delete) and `/admin/deletion-requests` lists data deletion requests with the matching player registration and a status and note that the requester sees on `/data-deletion/status`. Both list everything by default with open items first, so a card stays on screen after a change and shows its confirmation. Every change is written to the audit log.

## Console keyboard shortcuts
In the admin console S opens the Sold confirmation, U the Unsold confirmation and P pauses or resumes. They are ignored while typing, with a modifier key held, or while a dialog is open, and the keys are shown on the buttons and exposed through `aria-keyshortcuts`.

## Scroll areas contain absolutely positioned children
A global `:where(.overflow-x-auto, .overflow-auto)` rule makes scroll areas `position: relative`. Without it, screen-reader-only labels inside wide tables were laid out against the page and widened it on phones.

## Live page is an auction room on one screen
From 1280 px wide the live page is three full-height columns under one shared header row, modelled on the owner's crickauction.in screenshots: auction teams on the left (rank, logo, name, owner name, purse left, squad count), the player in the middle (base price and bidder in the header row; a card with a timer line along its top edge, portrait photo, role pills, large name, a four-stat strip, current bid with the bidding team's badge, a round countdown, and a read-only spectator bar), and live activity on the right (bids on this player, then each recent sale as a card with team, photo, name, role and price). Each column scrolls on its own, so purses stay visible. Viewers never bid here; the bar says so and links to the results. On phones the order is player, teams, activity, and base price and bidder move into the card.

## Unsold waits for the timer; sold and unsold are always the admin's call
Nothing sells or unsells a player automatically. `mark_unsold` (migration 0006) refuses with TIMER_RUNNING while the bid timer still has time left, live or paused, so a player is never dropped while owners may still bid. With no timer set, the admin decides. The console disables Unsold and shows the seconds left.

## Sale sound is the CPL gavel, off until switched on
The gavel hit is the Web Audio synth from the owner's CPL site (a low-passed thud plus a short noise burst), played twice on each sale. No sound file is shipped. Browsers refuse to play sound before a tap, so it is off until the viewer presses "Sale sound"; the choice is remembered in the browser and shared by the live page and the projector screen.

## Public pages show only the sport being auctioned
The organiser creates an auction for one sport (almost always cricket). The header, footer, home page and sitemap no longer list every sport; the home page names only the sports of published auctions, and `/sports` redirects to `/auctions`. The other sports still exist for the admin.

## Look follows the owner's crickauction.in reference exactly
The owner asked for the exact look of their crickauction.in room screenshots: colours, fonts, sizes and backgrounds. So: Inter for all Latin text (the font that site uses; this overrides the owner's earlier ban on Inter, by their newer instruction), neutral near-black #0a0a0a background with #111/#171717 panels and #222 borders, rounded panels (up to 32 px), 64 px player names, 28 px stat values in white, green, cyan and amber, blue and purple tag pills, a solid green countdown ring and a green timer line. The live page is a full-screen room (no site header or footer) with a slim top bar. Gold stays the brand accent; the silver and gold AuctionX wordmark stays elsewhere on the site.

## Save player card
Each sale card on the live page can be downloaded as a 1080x1350 PNG from `/api/auctions/[slug]/card/[auctionPlayerId]`, rendered on the server with public data only (404 for unsold players or private profiles). Uploaded WebP photos are converted to PNG first, and the route ships its own two Inter WOFF files (`src/assets/card`).

## The owner's logo file is still needed
The owner shared an AuctionX logo image in chat, but no file reached the repository. Until it is added (for example as `public/brand/auctionx-logo.png`), the site uses an in-house gavel mark and a typeset AuctionX wordmark.

## Brand name is AuctionX
The owner named the product AuctionX. It is set once in `site.config.ts` (`brandName`) and flows into the header, footer, page titles, the share image and the web manifest.

## The owner's design guidelines tighten the CPL look
The owner's own list bans radial orbs, liquid glass, soft corner radius, drop shadows on everything and three feature cards in a row. So: the glow orbs behind the hero and the SOLD card are gone, the sticky headers are solid instead of blurred, corners are 4/6/8 px instead of 6/8/12 px, plain `.card` panels have no shadow (only `.card-gold`, the live spotlight, keeps its shadow and glow), and "how an auction runs" is a numbered list instead of three cards.

## Home page borrows the workflow of crickauction.in, not its look
That site (an IPL auction game) pairs its hero with a live panel of recent signings and a numbered "create, invite, bid" strip, and has a rulebook page with an "On this page" list. Those ideas are used here. Its look (Inter, orange, emoji, glow orbs) is not, because the owner banned all of those.

## Legal pages are in English only
Privacy, terms, refund and cookie pages are written in English, with a translated note at the top for Kannada and Hindi readers saying the English text applies. Legal wording that changes meaning in translation is a risk, and every statement in them is checked against what the code does (`src/lib/legal/content.ts`). Empty business details read "To be filled in by the organiser" and `npm run launch-check` fails until they are filled.

## Launch gate
`npm run launch-check` fails until the business details in `site.config.ts` are filled and a custom domain is connected (`useCustomDomain: true`). It also checks env names against `.env.example`, committed secrets, required pages and icons, page titles and descriptions, em dashes, emoji and "made with" builder tags.

## Visual style matches the original CPL site
The owner asked for the look of their earlier auction site (cpl-2megaaction): deep navy background with a vertical fade, gold (#FFBF00) as the main accent, royal blue (#4169E1) as the second, warm off-white text, Orbitron headings, Rajdhani body text, 12px corners, translucent cards with a soft shadow, gold glows on the live player and the leading team, gold gradient wordmarks and gold/royal gradient buttons. This overrides the original spec's ban on gradients and glows, but only in those places.

Kept from the spec, on purpose:
- The team stats carousel pages only when the viewer asks. The old site rotated every 4 seconds; autoplay moves content nobody asked to move (WCAG 2.2.2).
- Prices and timers use Oxanium for equal-width digits, so a ticking price never shifts sideways. Orbitron is used everywhere else.
- Every animation stops under `prefers-reduced-motion`.
- Dark is the default theme, as on the old site. A light theme stays available from the toggle.
- Gradient text falls back to a solid colour in the light theme and in forced-colours mode, so it never loses contrast.
- Role and status are shown with text and shapes, not emoji.

## The SOLD card plays on the live page too
The old live page showed a SOLD overlay with a gavel for about two seconds after each sale. The live page now does the same (2.3 s, click to dismiss); the projector screen holds it for 7 s and can add a gavel sound. A sale that was already on the floor when the page opened does not replay.

## Admin screens are English only
Viewer and team-manager screens are translated into English, Kannada and Hindi. The admin panel is English only: it is used by one person, and dense rule editors are easier to support in one language.

## Team owner screen keeps only what a bidder needs
The owner screen shows the team's purse and largest allowed bid, one line of squad counts and role needs, the player on the floor as a big photo card, and the bid button. The squad is folded away under "My squad". The bid history, shortlist and upcoming-player list were removed: the admin picks players in any order, so an "upcoming" list was misleading, and the extra panels made the phone screen hard to read.

## Theme is stored in a cookie, not set by a script
The root layout reads a `theme` cookie and sets `data-theme` on the server. An inline theme script caused a React warning on every page in development and was not needed once the server knows the choice. Dark is the default.

## The admin can delete anything, at any time
The owner asked for full admin control. Deletes are no longer refused to protect history; instead each delete cleans up after itself and is written to the audit log:
- **Player:** works in any state. A sold player's points go back to the team that bought them; a player on the floor is taken off it; bids on that player are removed with it. The audit entry keeps the names, the points refunded and the bid count.
- **Team:** works in any state. Its players go back to the pool so they can be auctioned again, its bids stay in the history marked void, its code and sessions stop working. If it is leading the player on the floor, that player goes back to the pool.
- **Auction:** works even while live (typed name to confirm). Bidding stops, codes are revoked, and the auction is hidden everywhere.
- Finished auctions can still be edited: teams, players and registrations stay editable after completion. Completing an auction with a player still on the floor returns that player to the pool instead of refusing.
These run as database functions (`admin_delete_players`, `admin_delete_team`) under the floor lock, so they never race a bid.

## First-run setup in the browser, database set up during the Vercel build
The owner deploys from Vercel without a terminal. Until the required settings exist, every page redirects to `/setup`, which lists what is missing, hashes the chosen admin password (only while `ADMIN_PASSWORD_HASH` is unset) and offers fresh random secrets. Once configured, `/setup` returns 404. On Vercel the build runs `scripts/predeploy.ts` first, which applies migrations and adds the sports when `DATABASE_URL` is set, so the database always matches the deployed code.

## Plus Jakarta Sans and a compact type scale
The owner found the text too big next to other auction sites and asked for a different font. Latin text now uses Plus Jakarta Sans (SIL OFL, self-hosted, has tabular figures for prices and timers) in place of Inter. The type scale is set once in `globals.css`: body text is 15px and every `text-*` size is smaller (for example `text-5xl` is 2.5rem instead of 3rem), so all pages shrink evenly without editing each component. Headings use weight 700, and the heaviest weight is 800 (the family has no 900). The projector screen, stream overlay and sold moment add `.screen-type`, which restores the larger scale, because they are read from across a hall. The player card PNG and share image use the same family.

## Role icons are data on the role
The owner asked for icons next to Batter, Bowler, All-rounder and Wicketkeeper. Each role in a sport's config has an optional `icon` (`bat`, `ball`, `all_rounder`, `gloves`), chosen by the admin in Admin > Sports; components never decide an icon from a role's name. A role without an icon keeps the plain shape marker. The icons are small flat SVGs drawn for this site in `src/components/auction/role-icon.tsx`, not the clip art the owner sent as a reference, because stock images are banned. Migration 0007 gives the built-in cricket roles their icons on databases set up before this change.

## Royal black, gold-orange and royal blue (premium look)
The owner asked for a premium, luxurious look in "royal black and orange, royal blue and gold", and found the buttons and fonts too ordinary. Within the existing rules (flat panels, no glows, gradients only for the page fade and the gold, royal and sold buttons):
- **Colours:** near-black surfaces with a faint cool tint, ivory text, a gold-to-orange accent (`#f5a524`, gradient `#ffdc85` to `#ee7a14`) and royal blue (`#2f5be0`). The page fade adds a faint orange light at the top right and a royal one at the top left.
- **Fonts:** headings use Sora (SIL OFL, self-hosted). Unbounded was tried first and the owner found it too wide and heavy in the hero. Body text stays Plus Jakarta Sans for readability. Prices and timers keep tabular figures.
- **Buttons:** pill-shaped and polished: gold-to-orange with a top highlight and bottom shade, royal blue with a gold edge, and dark glass with a gold hairline. Large buttons use small spaced capitals.
- **Detail:** thin gold rules under page titles (`.rule-gold`), a second inset gold hairline on featured panels (`.frame-gold`), a translucent header with a 1px gold edge.
The light theme uses ivory and warm greys with a darker orange for text. All text colours were rechecked for WCAG AA by the axe tests.

## Motion and the 3D hero
The owner asked for animations, including 3D. Everything is CSS, with no animation library and no WebGL, so it costs no extra JavaScript and works on low-end phones:
- **Hero:** text and buttons rise in on page load (staggered), the headline gold slowly shifts, two blurred lights (royal and orange) drift behind it, and the right side shows a 3D gold medallion (gavel on one face, trophy on the other, real edge thickness from stacked layers) spinning inside two tilted orbit rings, one carrying the role icons. When a public auction exists, that column shows the auction's live numbers instead.
- **Buttons:** gold, royal and sold buttons get a light sweep on hover and keyboard focus; the large gold call to action repeats a slow gleam; icons tip like a gavel on hover.
- **Limits kept:** nothing runs on scroll and nothing follows the pointer (both still banned). The global prefers-reduced-motion rule stops every animation and leaves the final state.

## Player numbers
The owner asked for a player number on each profile, with lists in that order. The existing per-auction lot number is that number: it is unique in an auction and assigned automatically (next free number). The admin can now set or change it in the player form; a duplicate is refused with the name of the player who has it, and changes are audited. The public Players list and the admin Players page show one list sorted by number, with each player's role on the card, instead of separate groups per role. The number appears as a gold badge on player cards and before the name on the player page.

## Registration link, window and photos
The owner reported that the player registration link did not work. Two likely causes were fixed:
- **Big phone photos.** The server refuses images over 3.5 MB and Vercel refuses requests over 4.5 MB, but phone cameras produce 5 to 12 MB pictures. Every photo and logo picker now shrinks the image in the browser first (longest side 1600 px, JPEG), so a 10 MB photo uploads as a few hundred KB. The server still checks and re-encodes every file. A test uploads a 10 MB photo through the public form.
- **Wrong site address in shared links.** Links the admin copies (registration, join, live room) were built from `SITE_URL`, so a missing `https://`, a typo or a preview address broke them. They are now built from the address the admin is actually using; `SITE_URL` is also normalised.
Registration now has an opening and closing date and time, editable at any time on the Registrations tab (with the switch, player types and the domestic/overseas option). The check runs in the database (`app.registration_is_open`) on page load and again on submit, so a form left open past the closing time is refused. Times are entered in the admin's own time zone and shown in Indian time.

## Player types instead of domestic/overseas
Most leagues using the site are local (colleges, offices, clubs), where domestic/overseas means nothing but groups such as Student, Teacher or Faculty do. Each auction now has its own optional list of player types; the player picks one when registering and it shows on cards in place of "Domestic". Domestic/overseas is off by default for new auctions and only asked when the admin turns it on (needed for an overseas limit). Existing auctions keep it on so their overseas rule keeps working.

## Erasing an auction
Delete (hide, revoke codes, stop bidding) stays as it was. Erase permanently also removes the auction's rows and every photo and logo from storage, after the admin types the auction name. Players who also appear in another auction are kept. The audit log is append-only by design, so its earlier entries for the auction remain and one final "auction.erase" entry records the counts.

## Home page without template sections
To look less like a generated template, the home page dropped the duplicated 1-2-3 strip under the hero buttons and the "Costs nothing to run" panel (it spoke to the organiser, not to visitors). The three steps became one plain row: organisers, team owners and viewers, each with a link to what they would do next.

## The site's own address comes from Vercel
A registration link opened with Vercel's "404 DEPLOYMENT_NOT_FOUND": the link's host was not one of the project's deployments. Shared links had been built from `SITE_URL`, a value typed by hand (and the setup guide's example address could be copied as is). On Vercel the site now uses `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets itself to the project's production address (its custom domain when there is one), for share links, canonical URLs and the sitemap. `SITE_URL` is only a fallback off Vercel. The admin dashboard warns when `SITE_URL` is set to a different address.

## Speed: server next to the database, one round trip per click
The owner found every button slow. Three causes, all fixed:
- **Region.** The Supabase project is in Mumbai (ap-south-1) but Vercel ran the server code in its default US region, so every database query crossed the world (about 230 ms each) and one click makes several. `vercel.json` now pins the functions to Mumbai (`bom1`). If the database is ever moved, change this region to match it.
- **Double reload.** Admin screens called `router.refresh()` after each save although the save already revalidates the page and returns the fresh content in the same response. Those extra reloads are gone; status changes now revalidate the whole auction layout so every tab updates.
- **Waiting for the live-update message.** The Supabase Realtime broadcast after each change now runs after the response is sent (`after()`), so the button never waits for it. Screens still poll, so a missed message costs only a few seconds.

## Accepting responses: Open now and Close now
The owner asked for form-style open and close buttons. The Registrations tab and the auction Overview show an "Accepting responses" bar with one-tap Open now or Close now (no Save needed) and a Responses button with the count waiting for review. Open now also clears an opening time still in the future and a closing time already passed, so the form is open the moment the button returns; the schedule fields remain for opening and closing automatically. Both taps are audited.

## Instant feedback on every tap
After moving the server next to the database, the owner still wanted taps and changes to feel faster:
- **Loading outlines.** `loading.tsx` for the public pages, the admin panel and each auction tab: a tap on a link shows the page outline at once (the auction header and tabs stay put) while data loads, instead of the old page sitting still.
- **One lookup per page.** The admin auction layout and its page shared no cache, so each admin page loaded the auction and its slabs twice, one query after the other. `getAdminAuction` and the list queries are now cached per request (React `cache`) and the two queries run in parallel: two fewer database trips on every admin page.
- **Open now / Close now flip at once** and only flip back if the server refuses.
- **Live screens without the realtime channel** poll every 2 seconds instead of 3. With the channel (the normal case) changes still arrive immediately.

## Draft auctions: preview for the admin, a clear message for everyone else
The owner's live room, projector and overlay links returned 404 because the auction was still a draft (drafts are not public). A 404 looks like a broken site, so: a signed-in admin can now open all three screens (and the public tabs, snapshot, downloads) for a draft as a preview, with a small notice saying only the admin can see it and a one-tap **Publish now** button, so the hall screen and OBS can be set up before publishing and opened for viewers in one tap. Everyone else gets a normal page saying the auction is not published yet (with its planned start time when set) instead of a 404. A published auction with no teams or players yet is covered by a test too.

## Keeping the free database awake
A month after launch the whole site showed "500, The page did not load": the free Supabase project had been paused for inactivity, so every page that reads the database failed. It was restored from the Supabase dashboard. To stop it happening again at no cost, `.github/workflows/keep-awake.yml` opens `/api/health` once a day; that endpoint runs a database query, which counts as activity. It uses the repository variable `SITE_URL` when set, otherwise the Vercel address. GitHub disables scheduled workflows in a repository with no commits for 60 days; re-enable it under Actions if that happens. If the site ever shows that 500 page again, open `/api/health` first: "The database cannot be reached" means the project is paused, and Restore in the Supabase dashboard brings it back.

## Photos of any type
Players were refused with "That file is not a photo we can read" when their picture was not JPEG, PNG or WebP, most often an iPhone HEIC photo. Uploads now accept any picture:
- **In the browser**, every photo is opened and saved as a JPEG before upload (logos as PNG, to keep transparency). That covers GIF, AVIF, BMP and anything else the browser reads. iPhone HEIC photos, which most browsers cannot open, go through `heic-to` (libheif compiled to JavaScript, the CSP-safe build, so the strict Content Security Policy is unchanged). It is downloaded only when a HEIC photo is picked, so other pages stay as fast as before.
- **On the server**, the check by file bytes now accepts JPEG, PNG, WebP, GIF, AVIF, TIFF, BMP and HEIC signatures, then sharp re-encodes to WebP as before. SVG stays refused because it can carry scripts. The prebuilt sharp cannot decode HEVC-based HEIC, which is why the browser converts it; if that ever fails the message tells the person to take a screenshot and upload that.

## Photo storage: create the bucket if missing, work with both key styles
Registrations failed and players saw "not a photo we can read": the live Supabase project had no `media` storage bucket, so every photo upload failed, and the form reported that as a bad photo. The bucket was created in the project, and the code now makes this self-healing and visible:
- Requests to Supabase send the service key correctly for both styles: the classic `service_role` JWT as `apikey` plus Bearer, the newer `sb_secret_` key as `apikey` only (Supabase refuses it as a Bearer token). This applies to uploads, deletes, realtime broadcasts and bucket setup.
- If an upload finds no bucket, the bucket is created and the upload retried once. The deploy step still creates it too.
- A storage failure is a `StorageError`: the player sees "could not be saved just now, try again" and keeps what they typed, and the server log records the status for the admin. A bad file is still an `UploadError` with its own message.
- `/api/health` has a "photoStorage" line: it says whether the bucket exists and whether Supabase accepts the key, and creates the bucket when it is missing.

## Calmer, more premium detailing
The owner felt the site looked beginner-level. The palette and fonts stayed; the amateur tells were in the details, so this pass removed them:
- **Fewer floating extras.** The floating Contact button, back-to-top button and reading-progress bar are gone (Contact stays in the header and footer).
- **Quieter type.** Letter-spaced capitals are kept for small status pills (LIVE, SPECTATING) and the page eyebrow only. Section headings, labels and stat captions are sentence case at normal spacing.
- **One colour for numbers.** Stats and totals are white with muted captions; gold marks the one figure that matters (points spent). Status colours appear only as small dots on neutral chips.
- **Footer.** Plain muted links that brighten on hover (no underlines in the link lists), no duplicated link row, a single quiet copyright line.
- **Home page.** The single-team carousel became a grid of every team with its purse left and a thin spend bar.
- **Fields.** Inputs sit on a soft surface with an inner shadow and a gold focus ring instead of a black box.
- **Background.** The royal and orange glows are softer and sit at the top of the page only (no longer fixed to the viewport).

## Supabase address cleaned up in code; clearer save failures
The live site sent every Supabase request to `https://<project>.supabase.co/rest/v1/...`: `NEXT_PUBLIC_SUPABASE_URL` had been set to the REST URL instead of the project URL. Storage answered 404 (no photo could be saved), the realtime socket was refused (live screens fell back to polling), and photo links would have been wrong. `supabaseOrigin()` now reduces whatever is pasted to the bare project address everywhere the site talks to Supabase (storage, broadcasts, realtime, photo URLs, CSP, setup), and `/api/health` says when the setting has extra text.
Admin saves that failed before reaching the server showed "Could not reach the server". Now photos in any admin form are shrunk again right before sending (Save could be pressed while the picked photo was still being shrunk), an oversize photo is stopped with a clear message, and the failure message names the likely cause: offline, the site was just updated (reload), or a server error. The public registration form waits for the photo to be ready before sending.

## Live room side panels can be closed
Viewers can close the Auction teams panel and the Live activity panel (a close button in each, and two toggles in the top bar) to watch the player card wider. The choice is remembered on that device only (localStorage, read with useSyncExternalStore so the server render matches), with both panels open by default.

## Button shape
The owner wanted more modern, premium buttons. The pills with big coloured glows and spaced capitals were replaced by softly rounded rectangles (8, 10, 11 and 12px for small to extra large) with a crisp 1px edge, a fine top highlight, a tight drop shadow and normal-case text, the way current product sites draw them. Gold-to-orange stays for the main action, royal blue with a faint gold inner edge for the second, and the outline and glass styles use tints of the text colour so they work in both themes.

## Glowing pill buttons are back
After trying softly rounded rectangles, the owner preferred the earlier buttons and asked for them back: pill-shaped, gold-to-orange with a warm glow, royal blue with a gold edge, a top highlight and bottom shade, a light sweep on hover and focus, a slow gleam on the big gold call to action, and spaced capitals on the extra-large size. The button component was restored to that version; the rectangle variant is in the git history (commit 9d907c5) if it is ever wanted again.

## Team owners get the room; the floor clears after a sale
Following the owner's screenshots of the reference room: on a computer or tablet a team owner now sees the same three-column room as viewers (auction teams, the player card, live activity) with a large green PLACE BID button inside the player card, where viewers see "Spectator view (read only)". On a phone the owner gets a compact card (photo, name, role, base price, stats, current bid and the bid button) that fits on one screen without scrolling. The room's stats show small capital labels and each number in its own colour, as in the reference.
After a sale or unsold, the live room, projector and team consoles clear the floor and show "Waiting for the next player" with the last result in one line (the SOLD animation plays first). The admin console still shows the finished player so a sale can be undone. A new player cannot be brought up while one is still being bid on (the engine already refused that with "Finish the current player first").

## 2026-12-18: The portfolio site is now the design source

The owner asked for the auction site to use the same look, effects and buttons as their portfolio site (CU22BCA033A/my-site). This replaces the earlier gold and royal-blue style and lifts the old bans on cursor effects and scroll animation.

- Colours come from the portfolio tokens (ink, indigo, violet, teal, mist, haze) mapped onto the existing CSS variables, so every screen changes at once. Green for sold and red for live stay, because they carry meaning in the room.
- Fonts are Michroma, Sora and Oxanium, self-hosted like the rest. Michroma has no Kannada or Devanagari glyphs, so lettered buttons and eyebrows switch to Sora at a readable size in those languages.
- Theme choice stays in the existing first-party cookie rather than localStorage: the server reads it, so there is never a flash. The circular reveal uses the View Transitions API from the toggle's position.
- Effects are written without GSAP and without Lenis: IntersectionObserver plus CSS transitions for reveals, requestAnimationFrame for counters. Only OGL (Unlicense) is added, for the hero light rays.
- The preloader is in the server HTML so content never flashes before it, and an inline nonce script hides it before paint for returning visitors, reduced motion and automated browsers (navigator.webdriver), so tests and Lighthouse never wait on it. It never takes clicks, and a CSS failsafe removes it after five seconds.
- Scramble text keeps the real words in the DOM and plays glyphs on an aria-hidden layer, so screen readers, search and tests always read the true text. Non-Latin text is not scrambled.
- Counting stats only count real numbers from the database (public auctions, teams, players sold, points spent).
- The effects live on the public pages (SiteChrome). The admin console, team console and live room get the new colours, fonts and buttons but not the cursor or preloader, so working screens stay calm.

## 2026-12-18: When the timer runs out, the admin decides

Superseded the same day by "Bidding stays open after the timer" below. Original: at zero the engine refused new bids ("Time is up for this player") but the player stayed on the floor: nothing is sold or marked unsold automatically, and no new player can be started until the admin presses Sold or Unsold (or Reset timer to reopen bidding). The admin console shows a time-up prompt naming the next step.

## 2026-12-18: The auction room follows the reference, not the portfolio type

The owner asked again for the room to look exactly like their crickauction.in screenshots. The live view, team console and projector carry a `.room-type` scope: neutral black surfaces in the dark theme and heavy mixed-case Sora for names, prices and buttons (Michroma stays on the public pages). Team rows on the left get a colour bar and a wash in the team's own colour; sold cards in Live activity are washed in the buying team's colours. After a sale or unsold, every screen, the admin console included, clears to "Waiting for the next player"; the result stays in Recent sales and the results list.

## 2026-12-18: Logo and role icons

The mark keeps the portfolio site's hexagon and puts a gavel striking its block inside, so it reads as an auction site at favicon size. Role icons were redrawn in one style (gradient fills, dark outline, highlight): willow bat, seamed ball with motion lines, bat and ball for all-rounders, keeper's glove.

## Auction intro and 4:5 player photos

The first-visit intro is now about the auction: the logo's gavel strikes its block three times while "Going once", "Going twice" and a green "Sold!" appear, then the curtain opens. It reuses the logo's own shapes (exported from `logo.tsx`) so the intro and the mark always match. It runs about 3.2 seconds, once per browser session, and is still skipped for returning visitors, reduced motion and automated browsers, with the CSS failsafe kept.

Player photos on the stage, the owner's phone card and the sold cards are always 4:5, at every width. On large screens the stage photo's width is capped from the viewport height so the 4:5 card still fits without scrolling.

The owner's bid button reads "Place bid: {amount} {unit}", as in the reference room. Stat values use the reference colours in order: white, amber, orange, purple (`STAT_TONES` in `room-stage.tsx`, shared with the owner's phone card).

## 2026-12-18: Bidding stays open after the timer

The owner asked that time running out should not stop the auction. Migration 0009 removes the "time is up" refusal from `place_bid`; a bid after zero is accepted and restarts the countdown (timer extension) as before. Nothing is ever sold or marked unsold automatically: the admin still presses Sold or Unsold, and Unsold still waits for the timer (0006).

The floor now records `lot_started_at`, set when bidding opens for a player (idle to live) and cleared when another player comes to the floor. It is set by a `before update` trigger on `floor_state` so every engine function stays in step without copying each one into the migration; it is still only written inside the engine (no app code touches `floor_state`). Pauses are not subtracted, so it is plain time under the hammer. Once the countdown reaches zero (or when there is no bid timer), every screen swaps the countdown for a count-up clock of that time ("4:25 on player").

## 2026-12-18: Compact player card and adjustable side panels

The room's player card had a fixed height on large screens, so on laptop-height windows the bottom bar (Place bid or the spectator note) was drawn over the photo and stats. The card now never shrinks below its content (the middle column scrolls instead), is capped at 56rem wide with a smaller photo column, and tightens its spacing on screens under 820px tall.

Viewers and owners can drag the edge of the teams panel and the activity panel to the width they want (272 to 640px, and never more than 32% of the window). The edge is a focusable separator, so the keyboard path is arrow keys (Shift for bigger steps), Home and End, and Enter to reset; double click also resets. Every visit opens at the default layout the owner chose from a screenshot (teams 26rem and activity 28rem on wide screens, 19.5rem each on laptops, so the whole card fits at 1280x720); an adjusted width lasts only for that browser tab (sessionStorage). The stats strip and Current bid box were made more compact at the same time.

The public header now switches to the menu button below 1280px instead of 1024px, because the wide display face squeezed the links ("AUCTIO NS") at tablet-landscape widths. The scroll-reveal stagger moved from an inline style set by JavaScript to CSS `:nth-child` rules, which removes a React hydration warning on the home page.

## 2026-12-18: Student or Staff, capped or uncapped, no domestic/overseas

The owner's leagues do not use domestic/overseas. Migration 0010 switches it off for every auction (use_nationality false, max_overseas 0) and resets every player and registration to the default, so the overseas limit can never block a bid; the column and engine check stay so older data and exports still load, and a CSV with a `nationality` column still imports (the column is ignored). The question is gone from the registration form, the player editor, the review screen, the sport editor and every card.

Player types now default to Student and Staff (any auction with an empty list was given them); the admin can still edit the list per auction, and a list an admin already set is kept. Players and registrations get an optional `capped` flag (true capped, false uncapped, null not set), asked in the registration form and the player editor, importable as a `capped` CSV column, and shown as a pill on the live card next to the player type. Both choices are shown as chip buttons (radio inputs), each with a "Not set" option so they stay optional.

## 2026-12-18: The owner's AuctionX logo and a new intro

The owner supplied their own logo (an X lit in blue and red with a gavel, "AUCTIONX / ACTION & BIDS") and asked for it to replace the in-house hexagon mark. It is the owner's brand asset, so the "no stock or AI images" rule (which is about content imagery) does not apply to it. The source is kept at `src/assets/brand/auctionx-logo-source.webp`; `scripts/generate-icons.ts` cuts the square emblem (the X and gavel, without the words) for the header, footer, admin, CTA band, share image and every favicon, and a 640px full logo for the intro. The emblem has its own dark disc behind it, so on the light theme it reads as a dark rounded tile, like an app icon.

The intro was rebuilt around it: a blue and a red beam streak in and cross into an X (the logo's colours), a flash, shockwave and sparks mark the strike, the full logo lands with a glow, a shine runs across it (masked to the logo) while a blue-to-red line fills, and the curtain opens. About 3.3 seconds, once per session, CSS keyframes only (transform and opacity, no animated blur), skipped for returning visitors, reduced motion and automated browsers, with the CSS failsafe kept. The "going once / twice / sold" captions were removed with it.

## 2026-12-18: Audit log screens removed, visitor counter, team-graded stage card

- The owner asked to remove the audit log. The admin audit pages, the CSV export and the console's audit query are gone. The database still writes `app.audit_log` rows from the RPC functions (removing those writes would mean rewriting the bid engine), so nothing is lost if the screen is wanted back.
- The WebGL light rays on the home hero are removed, with the OGL dependency.
- Visitor counter in the header: each browser keeps a random id in localStorage and sends a heartbeat every 30 s while the tab is visible. Only an HMAC of the id is stored (`app.site_visitors`, RLS on, no IP). Total = distinct browsers ever seen, live = heartbeats in the last 75 s. WebDriver browsers read the counts without being counted. The Ctrl+K button left the header to make room; the shortcut still works.
- The stage card is graded in the leading team's primary and secondary colours (the buyer's once sold), with jersey stripes, a watermark of the team logo (the AuctionX emblem before any bid), an AuctionX strip with the auction name and lot, and a SOLD or UNSOLD stamp.
- The builder credit is `builtByName` / `builtByEmail` in site.config.ts (optional keys).

## 2026-12-18: Live viewers counted per tab, on every page

- The owner wants every open tab counted, and live auction viewers, team owners and admins included. The heartbeat (`PresenceBeat`) now sits in the root layout, so it runs on public pages, live rooms, the projector, the team console and admin.
- Live = tabs, total = browsers. Each tab has a random id held only in memory (`app.site_presence`, HMAC only); the browser's localStorage id still feeds the total. A tab sends a `leave` beacon on pagehide so closing it drops the count at once; a tab restored from the back/forward cache beats again.
- Background tabs keep beating (browsers slow them to about once a minute), so the live window is 90 s.
- The per-address limit is 1200 heartbeats a minute, because a whole college on one Wi-Fi shares an address.

## 2026-12-18: Room defaults follow the screen, 3 latest activity items, counter everywhere

- Side panels open at clamp(19.5rem, 20.75vw, 26rem): the owner's preferred look (about 316px on a 1522px-wide screen) on every screen, never narrower than the laptop width. The photo height cap moved onto the photo frame, because the container-query `max-w-none` overrode it on wide stages.
- Live activity shows only the latest 3 bids for the player and the latest 3 sales.
- The visitor count is shown in the live room bar, the team console, admin and the projector, as well as the site header.
- The stage card no longer has a logo watermark (owner request); the team colour grade and stripes stay.
- The downloadable player card is graded in the buying team's colours, with the team logo, a SOLD tag and the price box in team colours. Satori ignores `inset`, so the layers use explicit top/left/width/height.

## 2026-12-21: Every sale in Recent sales; larger team logo on the download card

- Recent sales lists every sold player again (owner request). Migration 0013 raises the snapshot's sales list from 12 to 300 (newest first); "Bids for this player" stays at the latest 3.
- The downloaded card's team logo badge is larger (170px) and the watermark stronger. Logo and photo fetches now check the HTTP status, time out after 8 s and log a short error without the URL. The card is served with `no-store`, so a download is never an older design.

## Revoke a sale, sale corrections from the player list, exports, pointer ring

- **Revoke** reuses `app.correct_sale(..., 'return')` (migration 0014). It now also voids the player's earlier bids (`void_reason = 'sale_revoked'`), so when the player goes back on the floor the bid history and next-bid maths start clean. The team gets the points back in the same transaction. The admin re-auctions the player from the console as usual. No new path updates bids or the floor directly.
- The correction dialog (price, team, revoke; reason required) is one shared hook, `useSaleCorrection`, used by both the Results tab and every sold or retained row of the admin player list.
- **Player list in the room**: spectators and team owners open the full list in a dialog (`PlayerListButton`), fed by `GET /api/auctions/[slug]/players`. The data is public-safe and the same as the public players page. It loads when opened, so the live room does not pay for it up front.
- **PDF exports** use `@react-pdf/renderer` (MIT, renders on the server, no paid service). Squads PDF: a cover, then one page per team in its colours (`?team=` gives one team). Results PDF: the sold list. Photos and logos go through sharp to PNG (react-pdf cannot read WebP); a picture that fails to load is skipped, so the export never fails. A full-page SVG background makes react-pdf push the content onto a new page, so the cover uses a plain background colour.
- **Squad image** (`/api/auctions/[slug]/squad-image/[teamId]`): a 1080-wide PNG for social media made with `next/og`. The height grows with the squad, and it uses the team's colours, logo and player tiles.
- **Cursor**: the custom dot and the hidden system cursor felt laggy. The system cursor now always stays visible and only a light ring follows it (transform only, faster easing, no blend mode, hover lookup only when the target changes). Tilt cards batch pointer moves to one update per frame and read their size once per hover.

## Contract signings and download feedback

- **Contract flow** (migration 0015): owner asks from the player's profile (`contract_request`, needs a live team session) → admin sets the amount and opens it (`contract_open`, which checks the requesting team's purse and squad rules with `_eligibility` and puts the player on the floor in the idle phase) → every *other* team taps "I agree" (`contract_agree`; the requester counts as agreed) → admin completes (`contract_complete`, sells through `_sell` with `via = 'contract'`, so the sold moment, purses and results work as for a normal sale). The admin can decline a request or cancel an open contract at any time; cancelling returns the player to the pool.
- There is no "disagree" button, as asked. A team that objects simply does not agree, and the admin cancels.
- While a contract is on the floor the floor is held for it: `move_to_floor` and `start_bidding` are wrapped (the originals are renamed `_move_to_floor` / `_start_bidding`) and refuse with `CONTRACT_OPEN`. That keeps the rule in the database, not the UI.
- One open request per player and one contract on the floor per auction, enforced by partial unique indexes.
- Spectators see only the player and the contracting team (its logo and name replace the current bid, and the card takes its colours); the agreement progress is shown to owners and the admin only.
- Pending requests are private to the admin (console data and a badge on the Console tab). Only the contract on the floor is public, through `app.contract_json`, which `getSnapshot` adds to every snapshot (spectators, owners, admin), so no change to `public_snapshot` was needed.
- **Download feedback**: PDFs and images take seconds to build, and people clicked again. `DownloadLink` fetches the file itself, shows a "Downloading" popup, ignores repeat clicks until the file is saved, then says it is ready (or failed). Without JavaScript it is still a plain download link.

## Contract on the floor: "I agree" replaces "Place bid"

When a contract player is on the floor, the owner's main button is the agreement button (no bidding is possible on a contract player). The requesting team sees it disabled as "Your contract request"; a team that has agreed sees "You have agreed." Normal lots keep "Place bid". The request on a player's profile answers with a short popup message instead of text under the button.

## Text wrapping: overflow-wrap break-word, not anywhere

The body used `overflow-wrap: anywhere`, which lets flex and grid children shrink to one letter wide, so names stacked letter by letter in tight rows. It is now `break-word`; rows that wrap give their text column a minimum width, and long names on sold cards and the admin console step down in size so a word stays on one line.
