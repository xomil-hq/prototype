# Flames: set up and deploy

Flames is a single web page (`index.html`) that saves plans to your own Firebase database.
People open your link, sign in with their Google account and join. Their profile, bookings, chats, payments and membership are saved to that account, so they come back on any phone or laptop. Other people only ever see their first name.

Setup takes about 20 minutes, and you don't need to write code. It's free on Firebase's no-cost Spark plan, with no card required.

## What's in this folder

| File | What it is |
|---|---|
| `index.html` | The app |
| `config.js` | Where you paste your Firebase project settings (step 2) |
| `firestore.rules` | Security rules for the database (step 4) |
| `netlify/functions/pay.mjs` | The payment server for memberships and table payments (step 8). Optional: without it, guests pay hosts at the table. |
| `netlify.toml` | Tells Netlify where the payment server is |
| `README.md` | This guide. Netlify will publish it too; delete it from the folder before step 5 if you'd rather not. |

## 1. Create a Firebase project

1. Go to https://console.firebase.google.com and sign in with any Google account (only you need one).
2. Select **Create a project**, name it (for example `flames`) and finish the steps. Google Analytics is optional.

## 2. Register the web app and fill in config.js

1. In the project, open **Project settings** (gear icon) > **General** > **Your apps**, and select the web icon `</>`.
2. Give it a nickname, leave Firebase Hosting unticked, and select **Register app**.
3. Firebase shows a block of code containing `const firebaseConfig = { apiKey: "...", ... }`.
4. Open `config.js` in any text editor and copy each value into the matching line. Keep the quotes, then save.

These values are meant to be public. The rules in step 4 are what protect your data.

## 3. Turn on Google sign-in

1. **Build** > **Authentication** > **Get started** (skip if you see it already set up) > **Sign-in method**.
2. **Add new provider** > **Google** > **Enable**. Choose your email as the **Project support email** (people see it on Google's sign-in screen), then **Save**.
3. Leave **Anonymous** switched on if it already is. Anyone who used Flames as a guest before sign-in was required can then sign in and keep everything they did. Guests can't read or save anything any more; the rules in step 4 make sure of that.

Each person gets one Flames ID tied to their Google account. Signing in with the same account on another phone brings everything back. People see their own email under **You** > **Account**; nobody else does.

## 4. Create the database and publish the rules

1. In the left menu, open **Databases & Storage** (called **Build** in older layouts) > **Firestore** > **Create database**.
2. Location: choose **asia-south1 (Mumbai)**. This can't be changed later.
3. Choose **Start in production mode** and create it.
4. Open the **Rules** tab (along the top of the Firestore page, next to **Data**; direct link: https://console.firebase.google.com/project/_/firestore/rules), replace everything with the contents of `firestore.rules`, and select **Publish**.

## 5. Put it online with Netlify Drop

1. Go to https://app.netlify.com/drop and drag this whole folder onto the page.
2. You get a live address ending in `.netlify.app`. **Sign up or log in to claim the site**, otherwise Netlify deletes it within about an hour.
3. Optional: rename it under **Project configuration** > **General** > **Project details** > **Manage project name and cover image**, for example `flames-blr`, which gives `flames-blr.netlify.app`. Do this before step 6 and before sharing links, because renaming changes the address.

## 6. Allow your address in Firebase

**Authentication** > **Settings** > **Authorized domains** > **Add domain**, then enter your Netlify address without `https://`, for example `flames-blr.netlify.app`. Google sign-in only works on addresses listed here. If you rename the site, add the new address too.

## 7. Share it

Send the link. When someone hosts a table, **Copy invite message** gives a link like
`https://flames-blr.netlify.app/#invite-ab12cd` that opens that table directly. Invite-only tables can only be found this way, or with the code.

People can add it to their home screen from the browser menu (Add to Home screen / Add to Dock), and it opens like an app.

## 8. Membership and table payments with Razorpay (optional)

Once this is on, people choose how they join, on a page after sign-up and before the home screen:
- **Membership:** a monthly subscription that renews automatically. Members book every table free, whatever its price, and can cancel any time from **You**.
- **Pay per table:** skip the membership and pay each table's price when they book it. The host sets the price when they set the table (for example ₹699). Free tables stay free.

Hosts never pay to sit at their own table.

**Where the money goes:** every payment lands in *your* Razorpay account, not the host's. Each receipt in Firestore (`payments`) records the host (`hostUid`) and the amount, so you can see what each host's bookings brought in and pay them yourself (bank transfer or UPI). Members' seats bring in no per-table money, so decide how you'll pay hosts for those. Paying hosts automatically needs Razorpay Route, where each host does their own KYC; that can be added later.

Payments go through Razorpay (UPI, UPI AutoPay, cards, netbanking). A seat or membership is saved only after Razorpay confirms the payment, and if the last seat goes while someone is paying, they're refunded automatically.

The app can't safely check payments by itself, so a small server, `netlify/functions/pay.mjs`, does it on Netlify. Until it's set up, there's no membership page and every table is free to book, as before.

Start in **test mode**: no documents needed, and no real money moves.

**A. Get Razorpay test keys**
1. Sign up at https://dashboard.razorpay.com and switch the dashboard to **Test Mode**.
2. **Account & Settings** > **API Keys** > **Generate Key**. Copy the **Key Id** (starts with `rzp_test_`) and the **Key Secret**. The secret is shown only once.

**B. Create the monthly membership plan**
1. Still in Test Mode, open **Subscriptions** > **Plans** > **Create Plan**.
2. Name it (for example *Flames membership*), set billing to **every 1 month**, and enter the monthly price you want to charge.
3. Copy the **Plan ID** (starts with `plan_`). To change the price later, create a new plan and swap the ID. People already subscribed keep their old plan.

**C. Let the payment server save seats and memberships in your database**
1. Firebase console > **Project settings** (gear) > **Service accounts** > **Generate new private key** > **Generate key**. A `.json` file downloads.
2. Treat this file like a password: it can change anything in your database. Don't put it in the Flames folder, and don't send it to anyone.

**D. Add the settings in Netlify.** Do this before publishing, because Netlify only reads new settings when you publish.
**Project configuration** > **Environment variables** > **Add a variable** > **Add a single variable**, once for each:

| Key | Value |
|---|---|
| `RAZORPAY_KEY_ID` | your Key Id (`rzp_test_...`) |
| `RAZORPAY_KEY_SECRET` | your Key Secret. Tick **Contains secret values**. |
| `FIREBASE_SERVICE_ACCOUNT` | open the `.json` file in a text editor and paste all of it. Tick **Contains secret values**. |
| `RAZORPAY_PLAN_ID` | your Plan ID (`plan_...`). Leave it out to offer only pay-per-table. |

Leave the scope set to all scopes (it must include **Functions**).

**E. Publish the folder with the payment server.** The `netlify` folder and `netlify.toml` must go up with `index.html`. Either:
- In the **Agent** box, attach `index.html`, `netlify.toml` and `pay.mjs` and ask: *"Replace index.html with the attached file, add netlify.toml at the root and pay.mjs at netlify/functions/pay.mjs exactly as attached. Don't change config.js."* Then select **Publish**. Or
- While logged in, drag the whole folder onto **Deploys**. Make sure `config.js` in the folder has your filled-in settings first.

**F. Check it.** Open `https://YOUR-SITE.netlify.app/api/pay`. You should see `"ready":true`, `"mode":"test"`, `"membership":true` and your plan's price.
- **Page not found:** the payment server didn't go up. Publish again with the `netlify` folder and `netlify.toml`.
- **`"ready":false`:** the `missing` or `problem` line names what to fix. Fix it in Netlify, then publish again.

Opening that address (or the app) also saves the fee and plan to Firestore at `config/pricing`. That's what the app and the database rules read.

**G. Try it.** Open Flames on a fresh browser or a private window, so you sign up as someone new:
1. **Membership page:** after the quiz you should see it. Try **Subscribe**, or **Skip**.
2. **Pay per table:** from a second Google account, open a paid table you host (set a price like ₹699 when you set it) and select **Reserve for ₹699** > **Book**. Pay with the UPI ID `success@razorpay`, or the card `4100 2800 0000 1007` with any future expiry date, any CVV and any 4-digit OTP.
3. **Membership:** use a test card from Razorpay's [test subscriptions page](https://razorpay.com/docs/payments/subscriptions/test/). To simulate a monthly renewal, open the subscription in the Razorpay dashboard and select **Charge this now**.

Payments show in Razorpay under **Transactions**, and subscriptions under **Subscriptions**. In Firestore, booking receipts are saved in `payments` and memberships in `subscriptions`. People see both under **You**.

**H. Strongly recommended: add a webhook.** Without it, Flames only learns about renewals and failed renewals when the person opens the app. It also confirms a seat if someone closes the app halfway through paying.
1. Razorpay > **Account & Settings** > **Webhooks** > **Add New Webhook**.
2. URL: `https://YOUR-SITE.netlify.app/api/pay`. Secret: make up a long random phrase.
3. Events: tick `payment.captured`, `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled` and `subscription.completed`.
4. In Netlify, add `RAZORPAY_WEBHOOK_SECRET` with the same phrase, then publish again.

**How memberships behave:**
- **Cancelling** stops the renewal. The person stays a member until the end of the month they paid for.
- **If a renewal fails,** they stay a member for 3 more days while Razorpay retries. If every retry fails, the membership ends, and they can subscribe again.
- **Ending one yourself:** Razorpay > **Subscriptions**, open it, then **Cancel Subscription**. With the webhook on, Flames updates on its own.

**Refunds:** payments are refunded automatically when the host cancels the table, when the table filled up or was removed during payment, or if someone paid twice. If an automatic refund fails, the receipt says `refund_failed`; issue it from the Razorpay dashboard. When someone gives up a paid seat, the app tells them the payment isn't refunded automatically and that they can ask from **You** > **Suggest a change**. To refund:
1. In Razorpay, open the payment under **Transactions** > **Payments** and select **Issue Refund**.
2. In Firestore, open `payments`, find that receipt, and change `status` to `refunded`. This removes their free rejoin.

**Going live:**
1. Finish Razorpay's account activation (KYC). Individuals can sign up with a personal PAN and a bank account. Razorpay may ask for your website's contact, terms, privacy and refund pages. It may also need to approve Subscriptions on your live account.
2. Switch to Live Mode. Generate live keys and create the plan again there; test plans don't carry over.
3. Put the live values into `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_PLAN_ID` in Netlify.
4. Add the webhook again in live mode, then publish again.

Razorpay's standard plan charges 2% + GST per successful payment: about ₹16.50 on a ₹699 table, and about ₹7 on a ₹299 membership. Ask an accountant about GST or tax on what you collect. Each payment uses a few calls to the payment server, a tiny fraction of Netlify's free monthly credits.

**Switching payments off:** delete the Razorpay settings in Netlify and publish again, then delete `config/pricing` in Firestore. Every table becomes free to book.

---

## Going tab: check in and ice breakers

The **Going** tab lists every table you have a seat at (and the ones you host), with the ones happening now at the top.

- **More than 30 minutes before the start:** the table shows when check-in opens. **Check in** is greyed out, and **Cancel** gives up your seat.
- **From 30 minutes before until an hour after the table ends:** you get two buttons, **Check in** and **Cancel**. Hosts see **Cancel table** instead.
- **Check in** asks the phone for its location once, then compares it with the venue.
  - If the host pinned the venue, you need to be within about 250 m of the pin.
  - Without a pin, Flames looks up the venue by name on OpenStreetMap and allows about 400 m. If that fails, it uses the neighbourhood and allows about 2.5 km.
  - The phone's GPS accuracy (up to 250 m) is added on top, so a weak signal indoors doesn't lock people out.
- **Once you're checked in:** the table's ice breaker questions unlock. The host's own conversation starters come first, then the Flames deck. Everyone at the table gets them in the same order, so you can go round together. **Who's here** shows who has checked in.
- **Pinning the venue (hosts):** when you set or edit a table, use **Venue location for check-in** under the venue. Choose **Find the venue** to search by name and pick the right place, or **Use where I am** when you're standing at the venue. It's optional, but it makes check-in much more accurate.

Good to know:
- Location only works on a secure address (`https://`), which Netlify gives you. The first time, each phone asks the person to allow location for the site. If they said no, the app explains how to turn it back on.
- The location check happens on the person's phone, and their position is never saved. Only the check-in time, roughly how far away they were, and how the venue was found (pin, venue name or neighbourhood) are saved. Someone determined to fake their phone's location could still check in from elsewhere, so treat check-in as a friendly confirmation, not proof.
- The venue lookup uses OpenStreetMap's free search service. It's fine for a growing app; if you ever get thousands of check-ins a day, switch to a paid map search.

## Updating the app

Edit the files, then open your site in Netlify, go to **Deploys**, and drag the updated folder onto the drop area. Saved data in Firebase isn't touched.

## Managing it day to day

- **See everything people saved:** Firebase console > **Databases & Storage** > **Firestore** > **Data** tab.

  | Collection | One document per | What's in it |
  |---|---|---|
  | `members` | person | first name, city, flavour, quiz answers, safety settings |
  | `tables` | table someone hosts | title, date, place, seats, price, vibe, host, invite code, and the plan (steps, what's included, what to bring, conversation starters) |
  | `seats` | table | who's seated (`uids`), who gave up their seat (`left`), the waitlist (`wait`) |
  | `rsvps` | person | that person's own seats and waitlist spots (private to them) |
  | `codes` | invite code | which table the code opens (each code can only ever be used once) |
  | `pods` | table | a `messages` list inside each one: the table's chat |
  | `limits` | person | when they last posted, hosted or sent a suggestion (for the speed bumps) |
  | `checkins` | table, then one per person under `people` | when they checked in, roughly how far from the venue, and how the venue was found |
  | `suggestions` | suggestion | ideas and problems sent from the app (only you can read these) |
  | `payments` | person per paid table | receipts saved by the payment server: amount, host (`hostUid`), status (`paid` or `refunded`), Razorpay payment ID |
  | `subscriptions` | member | each person's membership: status, `activeUntil`, whether it renews (private to them) |
  | `config` | setting | `pricing`: switches payments on and holds the membership plan, saved by the payment server |
  | `curated` | table you run | optional: your own official tables (see below) |
  | `activities` | plan in the library | optional: your own ready-made plans for hosts (see below) |
  | `myactivities` | person | the plans that host saved to **My plans** (private to them) |

  `hosted` and `chat` came from the first version and aren't used any more. You can delete them.
- **Remove something:**
  - **A table:** delete its document in `tables` (and its code in `codes`).
  - **A message:** open `pods` > the table > `messages` and delete it.
  - **A person:** delete their document in `members`.

  Deleting in the console always works. The rules only limit what the app can do.
- **Read suggestions:** people can send ideas and problems from **You** > **Suggest a change**. They arrive in **Firestore** > **Data** > **`suggestions`**, one document each, with:
  - `text`: what they wrote
  - `kind`: `idea`, `bug`, `design` or `other`
  - `name`, `city`: who sent it
  - `sent`: when they sent it

  Nobody can read these from the app, only you from the console. Copy the ones you want into a chat with Claude to have them made, and delete them once they're done.
- **What people see:** Discover lists the tables real people host in each city. A city with no tables invites people to host the first one. You can also add official Flames tables of your own: add documents to a collection called `curated` in the console, one per table, with these fields:

  | Field | Type | Example |
  |---|---|---|
  | `title` | string | `Cutting Chai & Strangers` |
  | `code` | string | `CHAI28` |
  | `kind` | string | one of `chai`, `brunch`, `supper`, `workshop`, `games`, `walk`, `music`, `culture`, `sport` |
  | `city` | string | `Bengaluru` |
  | `area` | string | `Basavanagudi` |
  | `venue` | string | `Heritage tiffin room` |
  | `date` | string | `2026-12-05` |
  | `time` | string | `17:30` |
  | `seats` | number | `6` |
  | `taken` | number | `0` |
  | `price` | number | what guests pay when they book (or at the table, if payments aren't set up). `0` means free |
  | `women` | boolean | `true` / `false` |
  | `vis` | string | `public` or `private` |
  | `flavour` | string | `paprika`, `smoked`, `honey`, `caramel`, `citrus`, `biscuit` or `crumpet` |
  | `vibe` | map | `e`, `d`, `s`: numbers from 0 to 1 for pace, depth of talk and how planned it is |
  | `host` | string | `Flames Curators` |
  | `verified` | boolean | `true` |
  | `desc` | string | a short description |
  | `activityId` | string | optional: the id of a library plan, e.g. `pottery-dinner`, to show its steps |

- **The plan library:** when someone taps **Host**, they first pick a ready-made plan (like *Pickleball & lunch* or *Dinner & a comedy show*), pick one they saved, or build their own from up to 4 parts. The app ships with 18 plans. To add your own, create documents in a collection called `activities`. They appear at the top of the library for everyone. Use one document per plan; the document ID is the plan's id (e.g. `kayak-breakfast`):

  | Field | Type | Example |
  |---|---|---|
  | `name` | string | `Kayaking & breakfast` |
  | `tagline` | string | `Paddle the lake at sunrise, then eat like you earned it.` |
  | `kind` | string | same choices as `kind` above |
  | `seats` | number | `6` |
  | `time` | string | optional usual start time, e.g. `06:30` |
  | `vibe` | map | `e`, `d`, `s`: numbers from 0 to 1 |
  | `parts` | array of maps | each with `what` (`Kayaking`), `mins` (`90`), `where` (`Lake club`) |
  | `included` | array of strings | `Kayak and life jacket` |
  | `bring` | array of strings | `A change of clothes` |
  | `prompts` | array of strings | conversation starters shown in the table chat |

  A plan needs a `name` and at least one part, or the app skips it.

## Limits of this version

**Free-plan limits.** Firestore's free plan covers 50,000 reads and 20,000 writes a day. Flames only loads what each person needs: tables in their city, their own seats and chats, and the names of people at their tables. Opening the app costs a few dozen reads however many people use it, so the free plan covers a few hundred daily users. If you go over, saving and loading stop until the daily quota resets. Upgrading to Blaze (pay as you go) removes the cap.

**Built in now:**
- **No double-booked last seat:** seats are taken in one all-or-nothing step, and the database refuses any booking beyond the table's size.
- **Unique invite codes:** a code can only ever belong to one table.
- **Speed bumps enforced by the database:** one message every 2 seconds, one new table every 5 minutes, one suggestion every 20 seconds.
- **Chat in the right order:** messages are stamped with the database's clock, not each phone's.
- **Read-only chat for people who give up their seat:** they can read but not post.
- **Plans stay tidy:** a table's plan has 1 to 4 parts, and each person can save up to 50 plans.
- **Hosts can edit their tables** (open the table › **Edit table**): plan, name, time, place, seats, price, who can find it, vibe and description. They can't shrink a table below the people already seated, and past tables can't be edited. If the time or place changes, Flames posts the new details in the table chat. A new price applies to new bookings only; people who already paid keep their seats.
- **Check-ins:** only people seated at a table (or its host) can check in there, once each, and only they can see who's checked in.
- **Hosts can cancel their tables** (open the table › **Cancel this table**), with an optional message for guests. Flames posts it in the table chat, takes the table off Discover, and stops new bookings. With payments on, everyone who paid is refunded automatically through Razorpay (the payment server does this; the app can't cancel on its own, so refunds can't be skipped). Guests see "Cancelled by the host" and their refund under **You** › **Payments**. A cancelled table can't be edited or brought back.

**Fine for a pilot, needed before a public launch:**
- **Google accounts only.** Phone-number sign-in (OTP, as in the Figma design) can be added later, but Firebase only sends SMS codes on the paid Blaze plan, charged per SMS.
- **Google sign-in doesn't work inside some apps' built-in browsers** (Instagram, for example). Flames notices and asks people to open the link in Chrome or Safari. Links opened from WhatsApp usually open in the normal browser and work fine.
- **No account deletion in the app yet.** To remove someone, delete their user in **Authentication** > **Users** and their documents in Firestore.
- **Everyone signed in can technically read all saved data**, including venues and invite-only tables. The app hides them on screen, but before opening to strangers, move venue reveals and seat booking into Cloud Functions so the server enforces them.
- **The waitlist doesn't move on its own.** When a seat frees up, the next person isn't moved in automatically. That needs server code (Cloud Functions, paid plan).
- **No report or block button yet.** You moderate from the console.
