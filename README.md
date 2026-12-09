# 6Flames (React Native + Expo + Node + MongoDB)

## Backend
cd backend && cp .env.example .env   # put your MongoDB URI in .env
npm install && npm start             # seeds demo events on first run. Without WhatsApp/email keys, the dev OTP is always 123456. `npm test` checks the login code limits and table seats (needs a local MongoDB).

## App (iOS, Android, web from one codebase)
cd app && cp .env.example .env
npm install && npx expo install --fix   # aligns package versions with your Expo SDK
npx expo start                          # press w (web), i (iOS), a (Android), or scan with Expo Go
# Android emulator: set EXPO_PUBLIC_API_URL=http://10.0.2.2:4000 ; physical phone: use your computer's LAN IP.

## Deploying to Vercel

Deploy as **two Vercel projects** from this repo: the API (`backend/`) and the web app (`app/`).

### 1. Services you need
- **MongoDB Atlas** cluster. In Network Access allow `0.0.0.0/0` (Vercel functions have no fixed IP). Copy the connection string.
- **Login codes** (at least one):
  - WhatsApp with **Twilio**: see "Log in with WhatsApp" below.
  - Email from your own address (recommended): `SMTP_USER` + `SMTP_PASS`. For Gmail/Google Workspace, `SMTP_PASS` is an
    App Password (Google account -> Security -> 2-Step Verification -> App passwords). Other providers also need `SMTP_HOST`/`SMTP_PORT`.
  - Or email with **Resend**: API key, and a verified sending domain for `MAIL_FROM`.

### 2. API project
- New Project -> import this repo -> **Root Directory: `backend`** -> Framework: Other.
- Environment variables:
  - `NODE_ENV=production`
  - `MONGODB_URI=<your Atlas connection string>`
  - `JWT_SECRET=<random 32+ characters>`
  - `CORS_ORIGIN=<the web app URL, e.g. https://6flames.vercel.app>` (you can add it after step 3)
  - SMTP (your email) and/or Twilio variables from `backend/.env.example`
- Deploy, then open the URL: it should return `{"ok":true,"service":"6flames-api"}`.

### 3. Web app project
- New Project -> same repo -> **Root Directory: `app`** -> Framework: Other (`vercel.json` sets the build).
- Environment variable: `EXPO_PUBLIC_API_URL=<the API URL from step 2>` (no trailing slash).
  It is baked in at build time, so redeploy after changing it.
- Deploy, then set `CORS_ORIGIN` on the API project to this URL and redeploy the API.

### Continue with Google
1. Google Cloud Console > APIs & Services > Credentials: create an OAuth client of type **Web application**. Add your web URL and `http://localhost:8081` to Authorized JavaScript origins and redirect URIs. For the phone apps, add iOS and Android clients too.
2. App: set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (and `_IOS_` / `_ANDROID_` if used). The button appears only on platforms whose id is set.
3. API: set `GOOGLE_CLIENT_IDS` to the same ids, comma-separated. The API checks each sign-in token with Google and refuses tokens issued to any other client.
4. A Google sign-in finds the account with that Google id or that email, or creates a new one (email marked verified).

### Log in with WhatsApp
- The login screen offers email or WhatsApp (and Google when set up). A phone number's code, and every resend, goes on WhatsApp.
- Needs `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_WHATSAPP_FROM`. Real users also need `TWILIO_CONTENT_SID`: an approved WhatsApp authentication template whose `{{1}}` is the code. `backend/scripts/create-twilio-template.ps1` creates the template content and prints its SID. It then has to be submitted for WhatsApp approval in the Twilio Console.
- Limits: 30 seconds between codes, 3 tries per code, and 10 codes to one email or phone number in 24 hours (`CODES_PER_DAY` in `backend/server.js`).
- Without WhatsApp set up, the API refuses WhatsApp login in production (503). Local dev uses the code 123456.

### Pods (table chats)
- Every event has a group chat for everyone with a seat (their own booking or an invite). Open it from the **Pods** tab or **Open table chat** on a booked event.
- People see first names only. Someone who cancels their booking, or leaves as a guest, can still read the chat but can't post. Messages are up to 500 characters, at most one every 2 seconds.
- A chat opens 3 hours before its table starts. Until then the pod shows who's seated and the plan, the Pods list says when the chat opens, and posting is refused (`CHAT_OPENS_BEFORE_MS` in `backend/server.js`). Seat notes written earlier appear once it opens.
- The app checks for new messages every 4 seconds while a chat is open (no websockets needed on Vercel).
- Set an event's `prompts` (a list of short questions) to show conversation starters; events without them show three default questions.

### ID verification (DigiLocker)
Profile -> Start Verification -> choose Aadhaar (or PAN card / driving licence, since Aadhaar can't be compulsory) ->
agree to share -> DigiLocker opens -> the person logs in with their Aadhaar number and the OTP sent to their phone and
approves sharing -> back in 6Flames the check finishes by itself. The API checks that the name roughly matches the
profile, the date of birth matches and is 18+, and that the ID isn't already linked to another account. It keeps only
`verifiedAt`, the method, the provider reference, the last 4 characters and a one-way hash of the ID; the document,
photo and XML are never stored or logged. Others see a Verified badge (profile, Flames, invites, table chat).
- **Try it now**: in development without Cashfree keys, a simulated DigiLocker page lets you share, share with a
  different name (to see a failure) or refuse.
- **Sandbox**: sign up at Cashfree, activate Secure ID + DigiLocker, and set `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET`,
  `CASHFREE_ENV=sandbox`, and `CASHFREE_PUBLIC_KEY` (needed on Vercel, which has no fixed IP). See `backend/.env.example`.
- **Live**: production keys and `CASHFREE_ENV=production` (paid per check). Each person can start 5 checks a day.
  The privacy notice (Privacy Policy -> Identity Verification) explains why and what is kept, per the DPDP Act, 2023.

### Table invites
Each booking can bring **one** person. Inviting a Flame asks them first: they see the invite on Home (and in
Notifications -> Table Invites) and accept or decline. Their seat is held while they decide; declining, you taking the
invite back, or you giving up your own seat returns it, and then you can invite someone else. Once your guest has
accepted, your invite is used, unless they leave the table (event -> **Leave table**): their seat goes back and you can
invite someone else. Accepting seats them and opens the table chat. Someone who has blocked you never
receives your invite (and it doesn't use up yours). Change `INVITES_PER_BOOKING` in `backend/server.js` to allow more.

### Maps (where you're going)
The location screen (event -> tap a stop's pin) shows a real map. People seated at the table (booked, or joined
through an invite) see the exact place with **Directions** and **Open in Google Maps**; everyone else sees only the
neighbourhood until they reserve. Stops marked "Revealed at check-in" stay hidden.
- **No setup needed**: the web app shows OpenStreetMap. Places are looked up once with OSM's free Nominatim geocoder
  (max 1 lookup a second, results saved on the event, see its [usage policy](https://operations.osmfoundation.org/policies/nominatim/))
  and set `GEOCODER_USER_AGENT` on the API to your app name and contact. If a place isn't found, the neighbourhood is shown.
  For heavier use, switch to a paid geocoder or the OSM tile policy's recommended providers.
- **Google Maps**: set `EXPO_PUBLIC_GOOGLE_MAPS_KEY` on the web app project with the **Maps Embed API** enabled (free,
  unlimited) and, for phones, the **Maps Static API**. Restrict the key to your domain. Redeploy the app after setting it.
- **Exact pins**: add `address`, `lat` and `lng` to a stop in the event data; they're used as-is.
- Coordinates are never included in `/events` or `/events/:id`; only `/events/:id/places` returns them, to seated people.

### Notes
- Payments are still a demo (no money is taken). Wire a real gateway in `POST /events/:id/book` before charging anyone.
- Demo people and extra demo events are only seeded when `NODE_ENV` is not `production`.
