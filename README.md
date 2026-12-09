# 6Flames

Find a table, meet new people. Book a seat at a small dinner or night out, bring one friend, and chat with your table before you meet.

**Try it:** https://xomil.vercel.app

## What it does
- Log in with email, WhatsApp or Google
- Browse tables and book a seat (payments are a demo, no money is taken)
- Invite one friend to your table
- Chat with your table, starting 3 hours before it begins
- See where you're going on a map
- Verify your ID to get a Verified badge

## Built with
React Native and Expo for iOS, Android and web (`app/`), and Node, Express and MongoDB for the API (`backend/`).

## Run it on your computer
You need Node.js and MongoDB.

```sh
# API
cd backend
cp .env.example .env
npm install
npm start

# App, in a second terminal
cd app
cp .env.example .env
npm install
npx expo start
```

Press `w` to open the app in your browser. The login code is `123456` while testing on your computer.

Run the API tests with `npm test` in `backend/`.
