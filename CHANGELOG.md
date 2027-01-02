## v1.67.0 (02-01-2027) — The shop audit: search, counts, colours, addresses

The owner's list, in the order of what each one costs the shop.

- **Search.** "shawl" and "bawal" found nothing, because only names were read and
  a shawl's name is its colour. A search now reads the collection, the cloth and
  the size too, and every word counts: "shawl biru", "bawal merah jambu".
- **Payment.** Until the settings arrived, and in the page a search engine reads,
  the shop said "Bayar dengan pindahan bank". It says Bayarcash now. Bank
  transfer is offered only when the shop answers that online payment is off.
- **Counts.** The tabs on the home page counted what was in stock and everything
  else counted the range, so one sold-out shawl made it 21 and 11 beside 22 and
  12. There is one count now, and a sold-out shade comes last.
- **Collection links.** ?category=Shawl, ?kategori=, ?koleksi= and ?c=shawls were
  ignored and showed every shade. They open their collection, and a collection
  that is not in the shop is said so.
- **Colours.** Every shade was held against its photo. Eight tones on /catalog and
  seven descriptions say what the photo shows now (lib/shade-card.ts,
  lib/about.ts). Names, prices and the portal are untouched.
- **Photos.** A product has two views: worn, and the cloth up close. Both are the
  product's own photo; the portal keeps one a product.
- **Delivery.** The product page, the order page and /shipping say that the fee is
  the same for Sabah, Sarawak and Labuan. That is what the Worker has always
  charged: one fee, whatever the state.
- **Addresses.** /p/shawl-ash-blue in place of /p?id=24, each with its own name,
  description and preview, and all of them in the sitemap. Old links move on to
  the new ones. A product added in the portal opens at /p?id=N until
  scratch/make-photos.mjs is run (lib/known.json).
- **Titles.** The name on the tab, and the heading on /categories, follow BM | EN.
- **First load.** From 1 January the footer said 2026 in the file and 2027 in the
  browser, so React threw away every page it opened and drew it again. The
  product list is asked for before the page's code arrives and kept from one page
  to the next, and /shop is built as its own grid instead of a list of rows.
- scratch/search-check.mjs checks the search and the collection links.
  tests/skeleton-loading.mjs runs on Windows, and knows the pages that take
  their list from app/products.tsx.
- No database change.

## v1.66.2 (31-12-2026) — A quieter account page, and a shade that flies

The owner, of /account on a computer: "seem not so minimalist and too much
space gap in the web view".

- On a computer the account page is two columns: orders under a line of tabs,
  and the saved details beside them, closed until Ubah (Edit). Adding an earlier
  order opens on a press too.
- New collection, quick access and member benefits are left out there: the menu,
  the top bar and the footer already say them. The phone page is unchanged.
- The sign-in page sits higher and closer, and on a tall screen the footer ends
  at the bottom of the window.

The owner then drew the tap on Quick order: the shade "flying along a soft
dashed arc" with a "+1" into the gift box.

- That is what it does now, on /quick and /cart. The box gives and glows when it
  lands, and +1 stands beside the line it went to (over the box on a phone). The
  order still changes at the tap, so nothing waits for the picture.
- With "reduce motion" on, nothing flies, as before.
- ELFIA is printed on the circle behind each model on Quick order. The owner:
  "background seem not appear the Elfia."
- No database change.

## v1.66.1 (31-12-2026) — Product descriptions in Bahasa Malaysia

The owner: "write the product descriptions in BM for me."

- All 22 descriptions have a Bahasa Malaysia version (lib/about.ts), on the
  product page and in shared links. EN still shows the portal's own.
- LUMI CHAMPAGNE SAND and KHAKI are described as their photos show them, in both
  languages: soft lavender with copper and gold, and clean soft white.
- The menu says Penghantaran, not Penghantaran & pemulangan, which squeezed the
  search box down to its icon on a small laptop.
- The portal has the last word: change a description there and the shop shows it
  as typed.
- The two words under each shade in the palette are in Bahasa Malaysia too:
  Deep Navy is Navy Gelap.

## v1.66.0 (31-12-2026) — Bahasa Malaysia first

The owner: "I think this website require Bahasa Malaysia as a main since it is
a hijab."

- Every customer page now opens in Bahasa Malaysia, and so do page titles,
  Google and link previews, messages from the shop, and all emails.
- BM | EN sits at the top right of every page. The choice is remembered on that
  device. An order placed in English gets its emails in English.
- Both versions of a sentence sit side by side in the code: `t("Troli",
  "Cart")` (lib/lang.ts). There is no translation file to fall behind.
- The tagline has a Bahasa Malaysia version too, as the owner asked:
  Pandangan Pertama, Milikmu Selamanya. English keeps First Sight, Forever Yours.
- Left as they are: the shade, tone and collection names, product descriptions
  typed in the portal, the catalogue PDF, and /admin.
- Search understands colours in Malay: "biru" finds Ash Blue, Midnight,
  Luxe and Sky.
- The terms, shipping and refund policies have a Bahasa Malaysia version. The
  privacy policy still shows both languages, the reader's own first.
- The Bahasa Malaysia promotions tick box now says "melalui WhatsApp atau emel",
  as the English one always has.
- The portal still sees order history in English. No database change.

## v1.65.0 (31-12-2026) — Quick order, and add-ons

The owner sent a recording of another shop's order page: "I want to make the
order for ELFIA looks like this but not really looks like this. Identity must
ELFIA itself. But customer have the option to add on so that I can generate
further selling."

The owner then drew each screen, and this is those drawings.

- /quick, "Quick order": every shade on one page, in the catalogue's mauve
  circle. Tap a shade to add it and again for one more; it drops into a ribboned
  parcel that keeps the count. On a computer the order stands beside the shades
  on a torn receipt; on a phone it is a sheet, with Checkout held at its foot.
- Cart is now that same page. On a phone it opens with the order already up.
  "Save for later" is gone from it; the heart on a product still does that.
- Checkout is one receipt: the free-delivery line, the lines (still editable),
  the add-ons, the total, and "Continue to Payment". The first press opens the
  delivery details under the total, the second places the order. They are
  already open for a signed-in customer or a half-filled form. What is asked
  for, and how the order is priced and placed, has not changed.
- Beside it the order is a pile of folded scarves in their own colours. The
  cloth is real: two folds and two swatches taken from the owner's pictures,
  made grey (public/cloth) and coloured for each shade.
- The catalog lists the shades as a colour palette: photo, three swatches, a
  word for the tone, and still the live price. The colours and words are the
  owner's (lib/shade-card.ts), except Lumi Champagne Sand, Lime Solero and
  Khaki, which follow their product photos. A new shade gets them from its
  photo until it has a line there.
- Add-ons. Give a product the Collection "Add-on" in the portal and it stops
  being listed as a shade and is offered beside the order instead, on Quick
  order, the cart and checkout, one tap to add. It is priced and stocked like
  any other product.
- Until there are add-ons, the phone's order sheet and checkout offer other
  shades in that place, led by the cheapest one that makes delivery free.
- Reached from the Cart, a "Quick order" button on the shop page, and
  "Add more" on the receipt.

The owner also asked that the shop "should auto create their account once they
insert the email when they want to purchase the product".

- An order placed with an email makes the account, from the name, phone and
  address on the order, and the order goes in it. Checkout says so under the
  email box. Without an email it is a guest order, as before.
- The account has no password until the customer picks one from a link in their
  order email (good for 7 days, used once). Nobody is signed in just for typing
  an address: that would let a stranger into somebody else's orders.
- An email that already has an account with a password changes nothing: the
  order goes through as a guest order, and joins if they sign in and add it.
- The sign-in page has "Forgot your password, or never set one?", which emails a
  new link. There was no way back in from a forgotten password before. Setting a
  password signs out every other device, and brings in guest orders placed with
  the same email.
- No database change. The privacy policy says all this, in both languages.
- `scratch/order-account-check.mjs` checks it against the real worker.

## v1.64.1 (30-12-2026) — A quicker headline

The owner asked for the headline to be faster. Both lines are now fully
visible in 1 second instead of 2, and the mauve light is done by 2.4 seconds.

## v1.64.0 (30-12-2026) — The headline moves

The owner asked for "First Sight, Forever Yours" to be nicely animated on web
and mobile. "First Sight," is uncovered by a soft sweep of light, "Forever
Yours" follows, and a mauve light crosses "Forever Yours" again each time the
hero changes shade. It stops when the shades stop. A device set to reduce
motion shows the plain headline straight away.

## v1.63.0 (28-12-2026) — A smaller footer

The owner: "minimize the footer". It is now the logo with "First Sight,
Forever Yours" under it, one set of links and the legal line, the same on
phone and web. The Shop column and the description are gone: the header and
the phone's tab bar already carry the shop links.
Every policy, About us, Contact us and Track my order are still there.

## v1.62.0 (28-12-2026) — About us, Contact us, and a tighter footer

The owner asked for "Contact Us (Company Contact Details) & About Us (Company
Information)", and for the big gap in the footer to go.

- /contact: a WhatsApp button, the business name, registration number and office
  address, and links to the three questions customers ask most.
- /about: what ELFIA sells, how ordering works, and the company behind it.
- Both are in the web and phone footers and the sitemap. The web footer has a
  fourth column, Company, and its columns sit closer together.
- The name and SSM number are still written once, in the footer's own line.

## v1.61.1 (27-12-2026) — orders are no longer listed on the device

The owner, of the list on Track order: "it will expose the data or order of the
customer am I right?" On a shared phone it did: whoever used that tab next could
open an order and read a name, phone and home address. Signing out did not clear
it either.

- The list is gone and the shop no longer remembers order links. Links kept by
  older versions are wiped the next time any page of the shop opens.
- Signing out also clears a half-filled checkout, which holds an address.
- The order page asks customers to keep their order number instead of
  bookmarking the page.

## v1.61.0 (27-12-2026) — order updates by email

The owner: "customer should be able to get notification of their order by email".
A customer who gives an email at checkout now hears when the order is placed,
paid, shipped (or its tracking number is corrected) and cancelled. Each email
carries the items, the total and a link to the order.

- Sent from orders@elfiaofficialstore.my through Cloudflare Email Sending,
  within about a minute. A failed send is tried again for a day.
- Email stays optional. A mistyped one is refused at checkout.
- An email problem never stops or delays an order.
- Needs, once: the domain onboarded under Email Sending in Cloudflare, and
  migration 0020 (PUSH.bat applies it).
## v1.60.1 (27-12-2026) — a simpler Track order page

The owner: "this one need to minimalist it". One phone box and one button, like
the login page. Orders from this device are plain rows on top, and the order
number box opens from a link. What each search shows is unchanged.

## v1.60.0 (27-12-2026) — a simpler login page

The owner: "make it minimalist and nice for them to login". One heading, email,
password and one button. Creating an account is a link underneath.

- A Show button on the password.
- Sign-up asks for the address only if the customer wants to add it.
- The shortcut tiles are gone from this page: the menu already has them.

## v1.59.0 (27-12-2026) — bank transfer is no longer offered

The owner: "remove Bank Transfer since there is a QR Payment". Customers pay by
FPX, DuitNow QR or Boost PayFlex. Every online payment confirms itself, so there
is no receipt to check by hand.

- Bank transfer still shows in two cases: an order whose receipt is already in,
  so it can be replaced, and when online payment is switched off altogether.
- Checkout, terms and the buying facts no longer offer it. Refunds are still
  paid by bank transfer.
- The warning inside apps such as TikTok now suggests DuitNow QR.

Nothing in `worker/` changed: receipts already sent work as before.

## v1.58.0 (27-12-2026) — a simpler order page

The owner asked for a minimal order page that suits web and mobile, is friendly,
and guides the customer. They approved a drawing of it first.

- **One job at a time.** The heading says what to do now, with the time left to
  pay under it. The total appears once, and progress is one slim line.
- **A guide for each way to pay.** Choosing one opens three short steps. On a
  phone the DuitNow QR steps explain how to pay from a picture of the code.
- **Web:** paying on the left, the order on the right. **Phone:** one column,
  with Pay always at the bottom of the screen.
- Address, cancel and WhatsApp are small links instead of large boxes.
- After a receipt is sent, bank transfer stays chosen, so nobody is invited to
  pay twice.
- After payment: what happens next, the tracking number with its button once
  shipped, and the order's history with times.

Payments, prices and order rules are unchanged: nothing in `worker/`.
`app/order/page.tsx`, `app/globals.css`.

## v1.57.0 (27-12-2026) — pay by DuitNow QR or Boost PayFlex

The owner saw more channels in the Bayarcash package than the shop offers. The
order page now has DuitNow QR and Boost PayFlex as choices of their own beside
FPX and bank transfer (Bayarcash channels 6 and 8). They use the same keys,
callback and settlement as FPX. No database change. The QR part was first
written as 1.50.0 and never published.

**Before publishing:** both channels must be switched on for the ELFIA portal
at Bayarcash. Until then, pressing one only shows "please choose another way to
pay".

- One channel per payment, as Bayarcash's guide asks, so each is its own row.
- The request key sent to Bayarcash now names the method, so switching within a
  minute never reopens the other method's page.
- A refused payment is recorded with its likely cause (channel not active).
- `payment_method` stays `fpx` for every online payment: the portal reads it as
  "paid through the gateway". The order's history now says "Paid online".

## v1.56.0 (27-12-2026) — an address that can be delivered to

The owner: each line must be filled in correctly so a parcel is not sent to the
wrong place, and customers can edit the address until the order is prepared.

- **Line by line.** Checkout and the account page ask for the unit, street,
  area, postcode, city and state separately. The page and the server check them
  with the same rules (`lib/address.ts`), and the page shows the finished label.
- **Postcode and state.** The postcode fills in the state. If they disagree the
  customer must fix one or tick to confirm, as some border towns do differ.
- **Change address** on the order page until payment is confirmed. After that
  the shop is packing, and the page points to WhatsApp.
- A phone number needs 9 to 15 digits.
- An address from the old single box is shown to copy from, never split by
  guesswork.

The order still stores one text, so the portal needs no change; an edit reaches
it with the next read. No database change.

## v1.55.0 (27-12-2026) — an unpaid order can be corrected from the portal

The owner wants to see the website orders in the portal, adjust the postage
together with an edit, and cancel a dummy order.

- **Edit.** The portal can change the postage, name, phone and address of an
  unpaid order. The shop works out the new total, and the customer's order page
  shows it. Items stay as they are: cancel and order again.
- **Postage is locked** once a receipt is sent or an online payment page has
  been opened, since that page still charges the old total. Pay checks the
  total again, so nobody is sent to pay an old one.
- **Cancel from the portal** asks the bank first, as the customer's own cancel
  does. A paid order is still never cancelled; the owner chose to keep that.

No database change. Publish the shop before the portal.
`worker/src/index.ts`, `PORTAL-BRIDGE-SPEC.md`.

## v1.54.2 (27-12-2026) — a new flash sale tag

The owner found the red "FLASH" pill unattractive and picked a two-part tag
from three drawn on a real card: the saving ("-51%") in red, the time left in
white. The percentage comes from the two prices, rounded down. The product page
has a larger one. `app/ui.tsx`, `app/globals.css`.

## v1.54.1 (27-12-2026) — the Mocha card is no longer cut off

The owner: "cut off not properly". The close-up on the Mocha card cut through
the model's hand and the shawl's hem. That one card now shows more of the
photo; the others are unchanged. `lib/look.ts`, `app/ui.tsx`.

## v1.54.0 (27-12-2026) — customers can cancel, change and find an order

The owner: a customer who changes their mind could not get back to the order,
cancel it and place a new one.

- **Cancel or change.** Until the order is paid, its page offers "Cancel order"
  and "Cancel and edit in cart". The pieces go back on the shelf and the portal
  is told, as with a cancel from the shop. An online payment is checked with
  the bank first. Once a receipt is sent or the order is paid, the page points
  to WhatsApp instead.
- **Order again** on any cancelled order, for what is still in stock.
- **Phone number alone** on /track shows status, total and month for the last
  90 days. The owner chose this over opening the order, which shows a home
  address. Opening one still needs the order number.
- Five wrong order numbers a day for one phone number, then no more.
- Checkout's "you already have unpaid orders" message links to /track.

## v1.53.2 (26-12-2026) — the front photo is there at once

The owner saw the photo at the top of the home page load late on every
refresh. It waited for the page's code and the product list, behind a grey
block, and then faded in.

- The photo shown last time goes up while the page is still being read. Prices
  are never remembered; they come from the live list as before.
- The product list is asked for at once, which helps a first visit too.
- The first photo no longer fades in. The next shades still do.
- The photo no longer jumps down on a phone when the prices arrive.

`app/page.tsx`.

## v1.53.1 (26-12-2026) — Collections and Catalog match the new cards, bigger heart

The owner found the heart on the new cards too small. It is 26 px instead of
18, in the deep brand colour instead of the pale one, with a 48 px tap area.
The heart on the product page photo is 24 px. `app/ui.tsx`, `app/p/page.tsx`.

Collections and Catalog still had the old mauve circles. The owner chose to
have both match the product cards: close 3:4 photos on linen, with the
spotlight.

- **Collections** is a grid of large photos. No two collections show the same
  photo while there is another to use, and "All shades" is the last card in
  place of the "Browse everything" button.
- **Catalog** keeps its cover, PDF, codes and live prices.

## v1.53.0 (26-12-2026) — new product cards

The owner asked for product cards in the latest hijab and fashion shop style,
and picked this from three drawn with the shop's real products.

- **Closer photos.** The scarf fills a 3:4 card. When the spotlight comes on,
  the photo moves back to its full frame, which makes room for ELFIA above.
- **One background.** Every card and the product page use the same soft linen,
  without the mauve circle. A wall in each scarf's own colour was tried; the
  owner found it too colourful, and the scarf should be what stands out.
- **Quieter buying.** A bag button on the photo adds to the cart, and the heart
  sits beside the name. The "Sale" tag is gone: the old price is struck beside
  the new one. Sold out, low stock and flash sale tags stay.
- **New photos need nothing.** A photo added in the portal is measured by the
  browser (`lib/look.ts`). One with its own background is shown whole, as it is.

Nothing in `worker/`, the order page or payments changed.

## v1.52.1 (26-12-2026) — the Pay button cannot get stuck

If the browser did not leave for Bayarcash (an extension, a stalled network, or
Back restoring the page), the button stayed grey on "Opening secure payment…"
with no way forward but a reload.

- After six seconds it works again, with an "Open payment page" link beside it.
- Coming back with Back frees it at once, and first asks whether the payment
  has already landed.
- A request that gets no answer in 20 seconds now says so.

`app/order/page.tsx`.

## v1.52.0 (26-12-2026) — new product photos load fast by themselves

A photo added in the portal reached the shop at full size, about 900 KB, until
someone ran a script and committed the result. The shop now asks Cloudflare for
a light copy of any product photo that has none, so nobody has to do anything.

- **One switch, in Cloudflare.** Images, Transformations, on for the shop's
  zone. Free up to 5,000 resized pictures a month, with no charge above that.
- **Nothing can go blank.** With the switch off, or the free amount used up,
  the original photo is shown as before.
- The copies shipped with v1.51.0 are still used for the photos they match.

Only `Photo` in `app/ui.tsx` changed: nothing in `worker/`, and no payments.

## v1.51.0 (26-12-2026) — the shop looks like ELFIA

The owner asked for the shop to look like the ELFIA brand, a spotlight that
follows the cursor on product photos with the ELFIA name behind the model, and
an easier way to buy. They chose the "Catalogue" look from three previews.
(1.50.0 was the DuitNow QR change, published later as part of 1.57.0.)

- **Look.** The logo's oxblood, the printed catalogue's linen, mauve and circle
  behind each model, satin from its cover, and lettering close to the logo's.
  The colours are still the tokens in `app/globals.css`; the two open-licence
  fonts are in `app/fonts` and served by the shop.
- **Spotlight.** `Spotlight` in `app/ui.tsx`. The wall behind the model is the
  backdrop uploaded in the portal, so changing it there changes it here. A
  phone has no cursor, so there the photo nearest the middle of the screen
  lights by itself, one at a time, and a finger can still move the light.
  "Reduce motion" keeps the light still and turns the self-lighting off.
- **Buying.** Add to cart on every card, sold-out shades last, both collections
  on the first screen, and delivery, payment and returns facts on the home,
  product and cart pages. The product page shows cloth and size from the
  printed catalogue (`lib/fabric.ts`), for the 22 codes it covers.
- **Speed.** Product photos were about 900 KB each. The pages now ask for light
  copies in `public/photos`. After changing photos in the portal, run
  `node scratch/make-photos.mjs` and commit; until then the original is shown.
- **Being found.** Titles and descriptions per page, product details for search
  engines, a sitemap, and a branded picture for shared links.
- **Fixed on the way.** The chosen quantity went back to 1 every 90 seconds. The
  WhatsApp button covered Add to cart on phones. "Lightweight & opaque" is gone:
  the catalogue rates the shawl 7/10 for sheerness.

Prices, stock, orders and payments are untouched: nothing in `worker/` changed.

## v1.49.3 (26-12-2026) — a page for each policy

Bayarcash asks for a separate address for each policy. They were all on
/policies.

- New pages: /privacy, /terms, /refund and /shipping, linked from the footer.
  /policies stays and lists them, so old links still work.
- The delivery and return terms, and the bilingual privacy notice, are
  unchanged. New: the terms page; a full refund
  for a paid order cancelled within 24 hours and before it ships, paid within 3
  working days; and a choice of replacement, waiting or refund when a paid item
  cannot be supplied.
- Corrected: the old page promised 48 hours to pay when the shop holds an order
  for 12, and it listed bank transfer only. The hold time, delivery fee and
  WhatsApp number are now read from the shop's live settings.

## v1.49.2 (26-12-2026) — /admin can be signed in to

Since v1.4.0 the admin page has traded the passcode for a cookie at
`POST /admin/session`. The Worker never had that route, nor `/admin/logout`, so
every passcode was answered "Bad key". Nobody saw it because the live shop had
no ADMIN_KEY until today.

- Both routes exist. A session lasts 12 hours, and signing out or changing
  ADMIN_KEY ends it. The cookie is HttpOnly, SameSite=Strict and sent only to
  the admin API. Changes made with it must come from the shop's own pages.
- Opening /admin no longer uses up one of the ten tries.
- The ten-try lockout now refuses a correct passcode too. It was checked only
  after a wrong one, so it never stopped anyone who kept guessing.

`worker/src/auth.ts`, `worker/src/index.ts`, `scratch/admin-session-check.mjs`.

## v1.49.1 (26-12-2026) — a paid order must not depend on the shape of `attempts`

Bayarcash's API reference describes `attempts` on a payment intent as one
object. The shop read it as a list, so that shape threw, the intent counted as
"no answer", and a customer who had paid would have stayed on "Awaiting
payment". Found by reading their reference, before online payment was switched
on. Either shape is now accepted, and an unknown one is ignored.

`worker/src/bayarcash.ts`, `scratch/payment-settlement-check.mjs`.

## v1.49.0 (26-12-2026) — no online payment is lost, and none is overwritten

Three gaps, found by reading the code rather than from a customer report:

1. **Pay pressed twice.** `orders.bill_id` held only the newest payment intent,
   so money paid on the first page was never credited. Migration 0019 adds
   `payment_intents`, one row per intent, and all of an order's intents are
   re-read from Bayarcash. If an intent cannot be saved, the customer is not
   sent to pay.
2. **Money after a cancellation, or paid twice.** Both were ignored silently.
   The order now gets `[PAID AFTER CANCEL]` or `[POSSIBLE DOUBLE PAYMENT]` in
   its admin notes, shown in red in /admin. The order is not revived and nothing
   is refunded: that is a human decision. `/bridge/payment-check` also returns
   `last_payment_refusal`, which the portal must be changed to display.
3. **A manual move overwriting a payment.** Cancel (and every other move, from
   /admin or the portal) now claims the order before restocking, and answers 409
   if it changed meanwhile. A receipt upload has the same guard: it could drag a
   just-paid order back to unpaid.

The callback and verify-payment now share `settlePayment()`.
`tests/payment-integrity.mjs` follows the locks there, and
`scratch/payment-settlement-check.mjs` runs all of this against the real worker
with a pretend Bayarcash.

## v1.48.3 (09-09-2026) — a guard that had never run on Windows

The cleanup in v1.48.2 worked: `brand-isolation` passed for the first time in
five days. The next guard in line, `in-app-browser`, then failed on its first
ever run on the CEO's PC:

    npx esbuild \C:\Users\Alif\...\lib\in-app-browser.ts --outfile=/tmp/iab.mjs
    X [ERROR] Could not resolve "\\C:\\Users\\..."

PUSH.bat only began running the store's guards on 09-09 (v1.48.0). Before that
this file had only ever run in a Linux build container, where its three
shortcuts happen to work - the same three the portal's guards were fixed for in
v1.139.1 to v1.139.3:

1. `new URL(..).pathname` gives `/C:/Users/...` on Windows, a URL path, which
   `path.join` turns into `\C:\Users\...`. Now `fileURLToPath`.
2. `--outfile=/tmp/iab.mjs` names a POSIX temp directory. Now `os.tmpdir()`,
   per-process, removed afterwards.
3. `await import("/tmp/iab.mjs")` hands Node a bare path where Windows needs a
   `file://` URL. Now `pathToFileURL`.

Paths on the esbuild command line are quoted with forward slashes, so a folder
with a space in its name cannot split the argument. The verdict is set with
`process.exitCode` rather than `process.exit()`, for the loader-teardown abort
the portal hit in v1.148.1.

`tests/in-app-browser.mjs`, `package.json`.

## v1.48.2 (09-09-2026) — the cleanup runs inside the deploy, not beside it

Third run, same file. `CLEAN-STRAYS.bat` was the right operation in the wrong
place: a fix that lives in a file nobody runs is not a fix.

`PUSH.bat` (in the portal folder) now does it as step **[1b/6]** of the store
section, every run: anything git tracks that `.gitignore` says it should not is
untracked (`git ls-files --cached --ignored --exclude-standard`, then
`git rm --cached`), the known Windows copy collisions are deleted from disk,
and the commit step at the end records it. On a clean repository it touches
nothing. The portal section got the same step as **[3b/7]**.

The guard warning now says so, instead of pointing at a file to run by hand.

`tests/lib/tracked.mjs`, `package.json`; `PUSH.bat` in the portal folder.

## v1.48.1 (09-09-2026) — THE STRAYS WERE NOT IGNORED. THEY WERE TRACKED.

v1.48.0 taught the guards to scan what git would publish, and the very next run
proved the point by failing on something real:

    FAIL
     - CHANGELOG-1.md:3063: contains agency identity
     - CHANGELOG-1.md:3063: contains agency registration
     - CHANGELOG-1.md:3063: contains agency bank account
     ...105 lines

`CHANGELOG-1.md` is 895 KB of the A2Z **portal's** changelog sitting in the
shop's repository, carrying the agency's identity, registration number, bank
account and internal domains. Keeping the two brands apart is the entire job of
`brand-isolation`, and it did it. **The guard was not weakened.**

**Why `.gitignore` never stopped any of it.** The rules were all there — `*-1.md`,
`*-2.ts`, `out/`, the logs — and every one of those files was tracked anyway,
because they were committed *before* the rules were written. **A `.gitignore`
rule has no effect on a file git already tracks.** That is also why
`git check-ignore` reported them as not-ignored — which is correct, and reads
exactly like a clean bill of health.

Reading the repository's own git index confirms it. Tracked today:

    CHANGELOG-1.md   package-1.json   worker/src/index-1.ts   worker/src/index-2.ts
    out/ (44 files, including out/lookbook/elfia-catalog.pdf)
    deploy-log.txt   go-live-log.txt   push-log.txt

## The fix

**`CLEAN-STRAYS.bat`** — a double-click that stops git tracking each stray,
deletes the copies from disk, and makes one ordinary commit. No history
rewriting, no push. Verified end to end on a repository built to reproduce the
exact situation: strays committed first, ignore rules added afterwards. Every
stray untracked, real files untouched, and a rebuilt `out/` correctly ignored
from then on.

**`warnTrackedButIgnored()`** in `tests/lib/tracked.mjs` — one command that
names this class exactly (`git ls-files --cached --ignored --exclude-standard`),
printed on every `no-secrets` run. It would have caught this four days ago. It
is a **warning, not a failure**: whether a tracked file should be removed is a
decision with history attached, not something a build gate should force at 2am.

**What this does not fix.** Those files remain in the repository's past commits.
The cleanup stops them going forward; it does not erase what is already there.
If that repository is public or shared outside the company, the bank account and
registration number in `CHANGELOG-1.md` should be treated as exposed.

`CLEAN-STRAYS.bat`, `tests/lib/tracked.mjs`, `tests/no-secrets.mjs`.

# ELFIA OFFICIAL STORE — v1.48.0 (09-09-2026) — A GUARD THAT STOPS A DEPLOY OVER A FILE THAT CANNOT SHIP

The 09-09 deploy reached the store for the first time in days and stopped here:

    FAIL - something that looks like a credential is committed:
     - worker/src/index-2.ts:162 - a secret assigned a literal value: pbkdf2$...

Neither half of that sentence was true.

**It is not committed, and it cannot be.** `index-2.ts` was a Windows copy
collision: 274 KB of the A2Z *portal's* worker entry point, written into this
folder while the desktop bridge was reconnecting, importing `./staff`,
`./watchers` and `./enquiries` — none of which exist in this project.
`.gitignore` has banned `*-2.ts` since v1.46.3 and `worker/tsconfig.json` has
excluded it from the compile gate since v1.46.2.

**It is not a credential.** The line defines a constant named
`DUMMY_PASSWORD_HASH`: a stored-format string whose salt and digest are both
runs of literal zero characters, so that signing in as an account that does not
exist burns the same CPU time as a real one and cannot be told apart with a
stopwatch. The opposite of a secret.

(Deliberately described rather than quoted here. Reproducing that line in this
file would trip the very guard this release is about — `CHANGELOG.md` is
tracked, and the gate cannot tell a documentation quote from real code. Adding
the file to the allow-list instead would have blinded the guard to an entire
tracked file for ever, which is a far worse trade than a paragraph of prose.)

**This is the second time the same stray has stopped a deploy.** `index-1.ts`
carries a note saying so, dated 05-09-2026, in the same words. That fix taught
`tsconfig.json` to skip duplicate names — but the guards were never told. They
walked the whole filesystem while their own headers said *"in any TRACKED
file"*.

## The fix

`tests/lib/tracked.mjs` asks git, once per run, which of the files a guard is
about to read it would actually publish. `no-secrets.mjs` and
`brand-isolation.mjs` — the two that walk the tree — now scan that set.

It does not check less. It checks the right things:

- A file git ignores **cannot reach GitHub**, which is the entire thing these
  guards protect. A secret in a tracked file still fails, exactly as before.
- Skipped files are **named, not silently dropped**. The run prints what it
  skipped and why, so a 274 KB stray in `src/` stays visible without blocking a
  deploy. A guard that goes red on a file that cannot ship is a guard that gets
  ignored — and the next red one, the real one, gets waved through with it.
- **Fail-safe.** No git, not a repository, or any error at all: nothing is
  treated as ignored and every file is scanned, exactly as before. The only way
  the scan narrows is positive proof from git itself.

Verified four ways: the stray skipped and named (passes); a real bridge key
added to a tracked file (still fails); the same key in an ignored file (passes,
noted); and with `git` replaced by a stub that exits 127 (scans everything and
fails on the stray).

`worker/src/index-2.ts` is emptied to `export {};` with a note, the way
`index-1.ts` already was. **Both should be deleted by hand** — nothing here can
delete a file on the CEO's machine.

Also in this release: `PUSH.bat` (in the portal folder) now runs all seven of
this project's guards instead of only the compile gate, and a portal guard
failure no longer ends the script before the store section is reached.

`tests/lib/tracked.mjs`, `tests/no-secrets.mjs`, `tests/brand-isolation.mjs`,
`worker/src/index-2.ts`, `package.json`.

# ELFIA OFFICIAL STORE — v1.47.0 (09-09-2026) — HER PRICE IS REMOVED, NOT PAINTED OVER

The CEO, on the two Product Detail pages of the live-priced catalog: *"Still can
see there is a color attached on the prices!! This one you hardcoded!!"*

He was right, and the colour was not the fault — the SHAPE was. To show a live
price we covered her printed one with a rectangle in her pill's colour. A
rectangle has square corners and was sized from the width of the NEW text; her
price sits in a rounded pill with a drop shadow. Measured against her own file:

| | her pill | the rectangle we painted | overshoot |
| --- | --- | --- | --- |
| page 2 · Mahogany | x 22.5–174.5 | x 11.3–149.0 | **11.2 pt past her left cap** |
| page 4 · Soft Pink | x 23.0–152.0 | x 22.8–160.4 | **8.4 pt past her right cap** |

That overshoot is mauve on her cream. No colour constant could have hidden it.

**So nothing is painted there any more.** On both detail pages her price is one
plain text operator — `23.3566 0 0 23.3566 29.5381 197.0059 Tm (RM 36.00) Tj` —
so it is deleted from the page's content stream and the live price is set at
the matrix she used: her x, her baseline, her size. Her pill, its rounded ends
and its shadow are untouched ink, because nothing touches them.

It is anchored by the text matrix's x against the site's own x0 — the same
number to four decimals, both taken from her file — never by the price text, so
a repriced catalog cannot make it strike the wrong operator. If a future file
hides its price somewhere this cannot find, the old cover still runs, but it is
now **clamped inside her pill** and can never reach her cream again.

Two things fall out of it:

- **The old number is genuinely gone on those pages.** Covering ink left the
  text object underneath, so select-all-and-copy in a PDF viewer still surfaced
  the printed price. That known limit now applies to the grid pages only.
- **The struck-out sale price was never meant to be there.** Her pill was drawn
  for one number; two need a wider slab, which is how the overshoot got as far
  as it did. The sale pair belongs on the 3×3 grid, where there is room, and
  that is where it stays.

The grid pages are untouched by this change: their nine prices share one text
matrix and are placed by relative offsets, so there is no per-price anchor to
match on — and cream on cream was never the complaint.

Verified by rendering her actual 5.2 MB file at 144 dpi, before and after, on
both pages.

`worker/src/catalog-pdf.ts`. All 7 store gates pass.

# ELFIA OFFICIAL STORE — v1.46.2 (05-09-2026) — A STRAY COPY STOPPED THE DEPLOY

The store half of DEPLOY.bat failed at the compile gate:

```
src/index-1.ts(4,53): error TS2307: Cannot find module './staff'
src/index-1.ts(6,38): error TS2307: Cannot find module './shared'
...
```

**Nothing was wrong with the store.** `src/index-1.ts` was a 274 KB copy of the
A2Z PORTAL's worker entry point, written into this folder by accident while the
desktop bridge was reconnecting; Windows would not overwrite the store's own
`src/index.ts`, so it kept the copy beside it under a `-1` name. The gate read
it and failed on imports that only resolve in the other project.

It would have failed the NEXT gate too, which is worth writing down: `no-secrets`
found a password-hash template inside that copy and refused the build. So
excluding it from the typechecker alone would have moved the failure one step
along rather than fixing it.

- `src/index-1.ts` is now an empty, commented stub explaining what it was. It is
  safe to delete; nothing imports it and wrangler never bundled it.
- `worker/tsconfig.json` excludes duplicate names — `*-1.ts` through `*-9.ts`
  and `*copy*.ts`. Listed one by one because TypeScript globs understand `*` and
  `?` but not `[0-9]`, and `*-?.ts` would also swallow a real file named
  something like `feature-v2.ts`.

Verified by putting the real 274 KB copy back in place and running the gates:
`no-secrets`, the compile gate and `payment-integrity` all pass with it there.

---

# ELFIA OFFICIAL STORE — v1.46.1 (05-09-2026) — CHECKED AGAINST BAYARCASH'S OWN DOCS

The CEO sent the reference: `api.webimpian.support/bayarcash`. v1.46.0 was
built from the same pages; this pass read the ones I had not, and fixed what
they disagreed with.

## Confirmed as built
- `POST /v3/payment-intents` returns exactly `{type, id: "pi_…", payer_name,
  payer_email, order_number, amount, url}` — the shop reads `id` and `url`,
  which is what it does.
- Required headers are `Content-Type: application/json` and
  `Authorization: Bearer <PAT>`, with `Idempotency-Key` optional — all three
  are what the shop sends.
- The payment-intent checksum covers `amount | order_number | payer_email |
  payer_name | payment_channel` (keys sorted, values joined with `|`,
  HMAC-SHA256 with the API Secret Key) — as implemented.
- The v3 callback checksum covers the nine transaction fields, excluding
  `payer_name`, `payer_email` and `datetime` — as implemented.

## Corrected
- **`GET /v3/transactions` has no `limit` parameter.** It pages with `page`
  (15 per page) and filters by `order_number`, `status`, `payment_channel`,
  `exchange_reference_number`, `payer_email`. The admin credential check now
  asks for `?page=1`. The old `?limit=1` was ignored rather than harmful, but
  a call that quietly does something other than what it says is a call nobody
  can reason about later.
- **The callback now accepts the older v2 checksum as a fallback.** v3 signs
  nine fields; the v2 shape signs thirteen (the same plus `record_type`,
  `payer_name`, `payer_email`, `datetime`). Both are HMAC-SHA256 with OUR API
  Secret Key, so accepting either is still proof Bayarcash sent it — and a
  merchant account still emitting the v2 shape does not spend a day answering
  403s at the door. `payment-integrity` now requires BOTH comparisons to be
  constant time and fails on any `===` against the given checksum.

## Still not documented by Bayarcash
Which query parameters it appends to `return_url` on the v3 GET redirect. The
docs say only "GET {return_url}". The shop therefore marks its own return with
`back=1` and treats anything Bayarcash adds (`status`, `transaction_id`) as a
CLAIM; what settles an order is the authenticated re-read of that payment
intent. That was already the design, and it is now written down beside the
line that builds the URL.

---

# ELFIA OFFICIAL STORE — v1.46.0 (05-09-2026) — BAYARCASH REPLACES BILLPLZ

## What the CEO asked for

*"I want to use BayarCash for my payment gateway, you have to remove Billplz
inside ELFIA."* (A Portal Key was pasted with the request. It is not in this
repo and never will be — see "Keys" below.)

## What changed

**`worker/src/bayarcash.ts` replaces `worker/src/billplz.ts`** and keeps its
shape, so every route in `index.ts` kept its reasoning and changed its names:

| Billplz | Bayarcash |
|---|---|
| POST /api/v3/bills → bill id + URL | POST /v3/payment-intents → intent id (`pi_…`) + URL |
| GET /api/v3/bills/{id} (paid, paid_amount, collection_id, reference_1) | GET /v3/payment-intents/{id} (status "paid", amount, order_number) |
| X-Signature over `key+value` pairs | HMAC-SHA256 checksum over sorted VALUES, joined with `\|` |
| amount in **sen** | amount in **ringgit with two decimals** (`"39.00"`) — converted in one function, `ringgit()` |
| `BILLPLZ_SECRET`, `BILLPLZ_COLLECTION`, `BILLPLZ_XSIGN` | `BAYARCASH_PAT`, `BAYARCASH_PORTAL`, `BAYARCASH_SECRET` |
| `/payments/billplz/callback` (GET or POST) | `/payments/bayarcash/callback` (POST only) |
| `/admin/billplz-test` | `/admin/gateway-test` |

**The three locks are the same three.** (1) The callback's checksum must
verify with the API Secret Key — required, not preferred: `bayarcashReady()`
includes the secret, so a shop that could not verify a callback never raises a
payment. (2) The callback's `order_number` only LOCATES the order row; what
settles it is the payment intent the shop itself created for that row
(`orders.bill_id`, which now holds the intent id), re-read over our token, and
that record's own `order_number` and `amount`. (3) Paid, in full, to the sen.
The customer's own `/verify-payment` route asks the same three questions.

**Return journey.** The return URL we hand Bayarcash carries `back=1`;
Bayarcash appends its fields (`transaction_id`, `status` …). The order page
treats any of those as "returned", reads `status === "3"` as the gateway's own
claim (never as proof), and strips everything but `t=` from the address bar.

**Deploy.** `DEPLOY.bat gateway` asks for the three Bayarcash values one at a
time (nothing is written to a file) and deletes the three Billplz secrets from
the worker. The normal `DEPLOY.bat` now checks which gateway's secrets the
worker holds at step 3b and says plainly if Bayarcash is incomplete or Billplz
remnants remain. `wrangler.toml` and `README.md` describe the new setup;
`BAYARCASH_SANDBOX = "1"` points the shop at the sandbox account.

## Keys

The `no-secrets` guard gained two shapes: a Personal Access Token
(`<digits>|<random>`) and a 32-hex value assigned as a literal (a Portal Key).
Typing the pasted key into any file fails the build — verified by doing it.
Any key that has been in a chat or a screenshot should be regenerated in the
Bayarcash console before it is entered with `DEPLOY.bat gateway`.

## Verified

Worker and changed pages typecheck. `payment-integrity` rewritten for the new
names (18 checks, each negative-tested: a callback reading `status` from the
request, `bayarcashReady()` without the secret, and `ringgit()` sending sen
all fail it). `no-secrets`, `in-app-browser` pass. The portal's ELFIA tab
card reads "Online payment (Bayarcash FPX)".

## Still to do on the Bayarcash side

Run `DEPLOY.bat gateway` with the three values, then `DEPLOY.bat`, then the
admin test. The first real payment (sandbox first, if you can) is the proof of
the Portal Key and the checksum; if Bayarcash refuses it, the reason lands in
the ELFIA tab's payment check in their own words.

---

# ELFIA OFFICIAL STORE — v1.45.0 (05-09-2026) — THE SHOP FILLS THE SCREEN

## What the CEO asked for

With the home page open on a 1920px monitor: *"for ELFIA webpage, I want full
view which is make it looks nice on webpage view!"* The screenshot showed the
shop as a 1152px column down the middle of the screen with a third of the
width empty on each side — a laptop measure on a desktop monitor.

## What changed

**One width, one token.** `--container-shop: 96rem` (1536px) in globals.css,
used as `max-w-shop` by every browsing surface: the desktop header, the home
page, Shop, Wishlist, the Catalog, and the footer. It was `max-w-6xl` (72rem)
written six times; now it is one number, and the gutter grows to `px-10` from
`lg` so the wider page still has a margin.

**Grids grow instead of stretching.** Every product grid gains
`xl:grid-cols-5 2xl:grid-cols-6`, so a 1536px page shows five or six cards of
the size a card was designed at, rather than four cards inflated to fill it.
The New Arrivals / Best Sellers rail renders six tiles and hides the fifth and
sixth below their breakpoint, keeping one list in the markup. The collections
strip goes to six columns from `xl`; the trust strip gets a little more
padding and a 14px title at desktop width.

**What did not change.** Reading pages keep their narrow measure — a policy,
an order, a receipt, the account, checkout, tracking. Width is for browsing;
a receipt at 1536px is worse, not better. The phone layout is untouched: every
change sits behind `lg`, `xl` or `2xl`.

## Verified

Changed files typecheck; no `max-w-6xl` remains in app/. `no-secrets` passes.
Files touched: app/globals.css, app/page.tsx, app/chrome.tsx, app/shop/page.tsx,
app/wishlist/page.tsx, app/catalog/page.tsx, package.json.

---

# ELFIA OFFICIAL STORE — v1.44.2 (04-09-2026) — THE COUNTER THAT NEVER COUNTED

## What happened

The portal's `PUSH.bat` gained a compile gate today — each engine is typechecked
before it is published, the check the 19-08 outage taught. On its first run it
refused to publish this store's engine:

```
src/index.ts(428,40): error TS2339: Property 'tracking_courier' does not exist on type 'OrderRow'.
src/index.ts(488,44): error TS2339: Property 'tracking_courier' does not exist on type 'OrderRow'.
src/index.ts(1647,30): error TS2552: Cannot find name 'body'. Did you mean 'Body'?
src/index.ts(1647,58): error TS2552: Cannot find name 'body'. Did you mean 'Body'?
```

The store's own `DEPLOY.bat` has run this same gate since v1.29; the combined
deploy script had not, and these two slipped through it.

## What was wrong

**Line 1647 was a real bug, hidden by its own safety net.** v1.42.0 added the
in-app-browser tally on the pay route: the shop tells the worker when a
customer is paying from inside TikTok's browser, and the worker counts it, so
the "logged out. Access denied" reports could be measured instead of argued
about. The route never read the request body. `body?.in_app` threw a
ReferenceError on every payment — and the `try/catch` around the counter
swallowed it, exactly as designed ("a counter must never stop a payment"). So
payments went through, nobody noticed, and both tallies read zero for a week,
which on the payment check looks like "no in-app payers", the opposite of the
truth. The route now reads the body (a missing body is the ordinary-browser
case, not an error).

**Lines 428 and 488 were type-only.** `OrderRow` never gained the
`tracking_courier` column that migration 0009 added; `SELECT *` returned it
and the code used it, so nothing broke at runtime. The field is on the type
now, optional, because a row read before 0009 has no such column.

## Verified

Reproduced the four errors on the shipped file, then `tsc --noEmit` clean on
the fixed one. brand-isolation, no-secrets, order-tracking, payment-integrity
and bank-line all pass. The next `PUSH.bat` publishes it.

# ELFIA OFFICIAL STORE — v1.44.1 (31-08-2026) — THE FOOTER NAMES THE OPERATOR

## What the CEO asked for

**A2Z CEO:** *"elfia footer need to add A 2 Z Creative SSM since this is
handle by A 2 Z Creative."*

## What changed

Both footers — the phone one and the desktop one — now end with one muted
line under the copyright:

> ELFIA is a brand operated by A2Z CREATIVE MARKETING · SSM 202603003468 (CA0414729-A)

The wording and the number come from the agency's own issuer record in the
portal (`lib/issuers.ts`, facts supplied by the CEO on 19-08-2026), not
retyped from memory — a wrong SSM number on a storefront is worse than none.

## The part that needed care

This repo has a **brand-isolation guard** whose whole job is to fail the
build if the agency's name, SSM number, bank account or domain appears
anywhere in ELFIA's code — ELFIA is a client brand and must not wear the
agency's identity. This request is the owner of that policy adding a legal
disclosure, so the guard gained its SECOND deliberate exemption (the payee
`BANK_LINE` was the first, 26-08): the agency's name and registration are
allowed **only on the single line that defines `OPERATOR_LINE`** in
`app/chrome.tsx`. Both footers render that constant. The same identity on
any other line — including elsewhere in the same file — still fails the
build, so a disclosure cannot quietly grow into co-branding.

Negative-tested both ways: the identity pasted anywhere else in the repo
fails; the operator line itself passes.

# ELFIA OFFICIAL STORE — v1.44.0 (31-08-2026) — NOTHING LOADS IN WORDS

## What the CEO asked for

**A2Z CEO:** *"I want no loading without skeleton loading react … audit all
the files to ensure that no loading leak without skeleton loading react either
in web or mobile view apps for both my web."*

## What the audit found

The shop had one skeleton — `CardSkeleton`, the grey product tiles — and used
it on three pages (home, shop, wishlist). Everywhere else, loading was either
a sentence or a blank:

- **"Loading…" in words, ten times.** The account page while it checked who
  you were; the order and product pages while they fetched; the three
  `<Suspense>` fallbacks on `/p`, `/order` and `/shop` (the very first thing
  a customer sees on a static page that reads its query string); the count
  lines on the cart, shop and wishlist; and the catalog's *"Loading the
  collection…"*.
- **One spinner**, on the order page while a payment was being confirmed.
- **Nine of the twelve pages that fetch on mount drew nothing — or worse, an
  empty state — until the data arrived.** The account page said *"No orders
  on this account yet"* while the orders were still on their way. Checkout's
  summary read **RM 0.00** for a full cart and *"Ordering as a guest"* to a
  customer about to turn out to be signed in. The admin showed the passcode
  form to someone whose cookie was a moment from signing them in. Collections
  had a placeholder, but it sat above an empty list whose margin made the
  page jump 20px when the rows landed.

## What changed

**Four primitives in `app/ui.tsx`**, in CardSkeleton's own style
(`animate-pulse`, `bg-elfia-blush/70`): `Skel` (one block), `SkelText`
(lines, the last one shorter), `SkelRows` (thumbnail, two lines, chip — the
shape of every list on the shop) and `PageSkeleton` (a whole page, for
Suspense fallbacks). A caller's `rounded-full` or `space-y-3` replaces the
default instead of fighting it.

**Every fetch-on-mount page now draws the shape of what is coming**, on the
same `<main>`, the same column width and the same grid breakpoints as the
real thing, phone and desktop, so nothing moves when the data lands:

- `/account` — greeting card, the four order tiles, order rows; and the
  orders list itself shows rows, not *"No orders yet"*, until it has an
  answer.
- `/order` and `/p` — a page-shaped skeleton (status header, summary, payment
  rows, progress, items, address; photo frame, title, price, buttons, the
  "You may also like" rail) used for **both** the Suspense fallback and the
  fetch, so the customer sees one shape from first paint to real page. The
  payment-confirming spinner is a pulsing dot on the same beat as every
  skeleton.
- `/cart` and `/checkout` — one skeleton row per line already in the cart,
  and skeleton totals, until the prices are in. Checkout's *"Ordering as…"*
  line waits for `/auth/me` to answer.
- `/catalog` — a collection section with its round tiles; `/categories` —
  rows inside the list they stand in for; `/shop` and `/wishlist` — the count
  line is a block, not a word; `/track` — the WhatsApp line waits for the
  store config; `/admin` — the dashboard's tab row, filter chips and order
  rows until the cookie probe answers, and rows (not *"No orders here"*)
  while a filter change is in flight.

Every empty-state message is kept, and every one is now gated on the data
having arrived, so none can flash while loading. No request, price or layout
changed.

## Guard

`tests/skeleton-loading.mjs` (16 checks, negative-tested both ways), wired
into DEPLOY.bat: no loading state in words anywhere in `app/` (comments
stripped; `loading="lazy"` and the `"loading"` state literal ignored), no
`animate-spin`, every function component with a `useEffect` and a `fetch`
references a `Skel`/`*Skeleton`, nothing returns `null` on a loading flag,
every `<Suspense fallback>` is a skeleton, and the primitives exist in the
house style. The deploy stops with *"A page loads without a skeleton"* if any
of it regresses.

---

# ELFIA OFFICIAL STORE — v1.43.0 (30-08-2026) — THE TRACKING LINK, AND FIXING A TYPO

## What the portal asked for

**A2Z CEO:** *"on the web order, I want to add their tracking number and also
how to make sure that they able to tracking their order based on the tracking
number provided? I want to use J&T service or Ninjavan service."*

Most of this shop already did it. Since v1.12.0 the portal can enter a courier
and a tracking number over the bridge, and since v0.9.0 the customer's order
page turns them into a **track parcel** link — J&T Express and Ninja Van have
been in the courier map from the start, alongside Pos Laju, Flash, City-Link
and DHL. Two things were genuinely missing.

## 1. A typo was permanent

A tracking number is typed by a human off a parcel label, and `ship` was the
only way it could ever be set — an action that is legal only from `paid`. Get
a digit wrong and the customer sat on a courier page following somebody else's
parcel, with nobody able to correct it.

**New action `update_tracking`**, allowed only from `shipped`: the status does
not move, the number and courier change, `updated_at` bumps so the portal's
feed re-sends it, and the correction is written into the order's own history —
*"Tracking number updated — now …"* — so the customer sees a number change
rather than quietly finding a different one than the one they were given.

Deliberately not allowed after delivery: at that point the number is history,
and editing it rewrites what the customer was told at the time.

Both callers — the bridge and the shop's own `/admin` — now gate on one
`ORDER_ACTIONS` set instead of on `ORDER_MOVES`, so neither can forget an
action that is not a status move.

## 2. The portal had a number but no link

**Feed C now carries `tracking_url`**, built here, and the action response
carries it too so the portal has the link the instant a parcel is marked
shipped rather than after its next five-minute poll.

The portal holds the courier key and could assemble the URL itself. That is
exactly what must not happen: this shop keeps one map of six couriers and the
shape of each one's tracking URL, and the day J&T changes its URL the fix has
to be one edit, not two repositories with the forgotten one sending customers
to a dead page for months. The spec now says so in as many words, and
`tests/order-tracking.mjs` fails the build if anything here builds a link
outside the single `trackingUrl()` function.

## Guard

`tests/order-tracking.mjs` (23 checks, five ways negative-tested), wired into
DEPLOY.bat: J&T and Ninja Van are still in the map, every link is https and
encodes the number, one builder feeds the order page, the feed and the action
response, `update_tracking` stays shipped-only and bumps `updated_at`, and an
unrecognised courier key is dropped rather than stored.

---

# ELFIA OFFICIAL STORE — v1.42.0 (29-08-2026) — THE BANK SAID "ACCESS DENIED"

## What happened to a customer

A customer reached Maybank2u through Billplz and was told:

> **You have been logged out. Access denied.**

Nothing was wrong with the order, the bill, the redirect or the callback. The
gateway did its job. The bank refused the session.

## Why

**Malaysian bank logins will not run inside an app's embedded browser** — the
webview that opens when somebody taps a link in TikTok, Instagram or Facebook
instead of in Chrome or Safari. The bank sees a session it will not trust and
ends it before the password is even typed.

That lands on this shop harder than on most, because **most ELFIA customers
arrive by tapping a link in TikTok**. They never chose an in-app browser. They
tapped a video.

A shop cannot change a bank's policy. It can stop letting a customer spend two
minutes typing credentials into a page that was always going to refuse them.

## What the shop does now

**Before the Pay button**, when the page is running inside an app:

> **You are browsing inside TikTok**
> Banks block online banking inside app browsers, so the payment page may say
> "access denied" however carefully you type. Tap the ⋮ menu at the corner of
> this page and choose "Open in browser" (Chrome), then pay from there.
> Or use bank transfer below — it works from here and we confirm it the same day.

The instruction is written per platform, because "Open in Safari" on Android is
worse than no instruction at all.

**It warns; it never blocks.** User-agent detection is guesswork — apps change
their strings and some webviews do complete a payment. A false positive costs
one sentence. Blocking on a guess costs a sale.

## And it counts, so this stops being a guess

Two tallies in `sync_state`, reported by `/bridge/payment-check`:
`pay_attempts_in_app` and `pay_attempts_browser`.

A broken gateway and a bank refusing webviews look identical from the admin
screen, and they need completely different responses. One screenshot was enough
to form a theory; it is not enough to act on for weeks. Now the shop knows what
proportion of its payers are standing inside another app — an app name and a
number, no personal data.

## Tested against real user agents

`tests/in-app-browser.mjs`. The TikTok and Instagram strings both contain
"Safari" and "Chrome" — a naive check calls them ordinary browsers and the
customer gets no warning at all. Five in-app agents are caught and named
correctly; four real browsers (Chrome, Safari, Samsung Internet, desktop) are
left alone, because a warning everyone sees is a warning nobody reads. The
guard also asserts the pay button is never disabled by the detection.

---

# ELFIA OFFICIAL STORE — v1.41.0 (28-08-2026) — FLASH SALES

Red ⚡ Flash Sale pill with a live countdown on the product card and the
product page, driven by `flash_until` from the portal (migration 0018). The
portal owns the deadline, so the price reverts by itself on the next sync and
nobody has to remember to end a sale.

---

# ELFIA OFFICIAL STORE — v1.40.0 (27-08-2026) — SECURITY + THE CATALOG 404

See the portal's CHANGELOG for the full security remediation; the store's half
was the payment path (authenticated bill binding, mandatory signature, amount
and collection checks), the admin session cookie, the receipt byte cap and the
bridge rate limits.
