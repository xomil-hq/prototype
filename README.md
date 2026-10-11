<<<<<<< HEAD
# 6Flames (React Native + Expo + Node + MongoDB)

## Backend
cd backend && cp .env.example .env   # put your MongoDB Atlas URI in .env
npm install && npm start             # seeds 4 demo events on first run. Dev OTP is always 1234.

## App (iOS, Android, web from one codebase)
cd app && cp .env.example .env
npm install && npx expo install --fix   # aligns package versions with your Expo SDK
npx expo start                          # press w (web), i (iOS), a (Android), or scan with Expo Go
# Android emulator: set EXPO_PUBLIC_API_URL=http://10.0.2.2:4000 ; physical phone: use your computer's LAN IP.
