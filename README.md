# MSA Audit (Expo + Supabase)

Mobile app for the Walk the Talk / MSA form (FPL/HSE/3.3/RF). Built with Expo (React Native), Supabase (Postgres + Auth), and GitHub for source control.

## 1. Supabase setup
1. Create a project at supabase.com.
2. Open **SQL Editor**, paste `supabase/schema.sql`, and run it.
3. Go to **Authentication > Users > Add user** and create the auditor logins (email + password). Sign-up is disabled in this app, so you create users here.
4. Copy the **Project URL** and the **anon public** key from **Project Settings > API**.

## 2. Local setup
```bash
npm install
cp .env.example .env      # then fill in your Supabase URL and anon key
npx expo start
```
Scan the QR code with the Expo Go app (Android or iPhone) to run it on your phone.

## 3. GitHub
```bash
git init
git add .
git commit -m "MSA audit app"
git remote add origin https://github.com/<you>/msa-audit.git
git push -u origin main
```
Never commit `.env`; it is already in `.gitignore`.

## 4. Build an installable APK/IPA (EAS)
```bash
npm install -g eas-cli
eas login                  # your Expo account
eas build:configure
eas build -p android --profile preview   # APK for testing
```
Change `android.package` and `ios.bundleIdentifier` in `app.json` to your own identifiers first.
