# Feed

Lični "brainrot" feed za učenje logopedije i opuštanje. Expo (React Native, TypeScript, Expo Router). UI je na srpskom.

## Pokretanje na telefonu (Expo Go)

1. Na računaru: `cd feed && npm install`
2. `npx expo start`
3. Na telefonu instaliraj **Expo Go** (Google Play / App Store) i skeniraj QR kod iz terminala
   (Android: iz same Expo Go aplikacije, iPhone: iz kamere). Telefon i računar moraju biti na istoj Wi-Fi mreži;
   ako ne rade, pokreni `npx expo start --tunnel`.
4. U aplikaciji otvori **Podešavanja**, nalepi Anthropic API ključ i sačuvaj ga (čuva se u `expo-secure-store`, nije u kodu).

## Instalacioni fajl (APK) preko EAS Build

1. `npm install -g eas-cli` i `eas login` (besplatan Expo nalog).
2. U folderu `feed`: `eas build:configure` (ako zatraži, potvrdi Android).
3. `eas build --platform android --profile preview` — profil `preview` pravi `.apk` koji se instalira direktno.
4. Kad build završi, EAS ispiše link i QR kod: otvori ga na telefonu, preuzmi APK i instaliraj
   (dozvoli "instalaciju iz nepoznatih izvora").

## Provera

- `npx tsc --noEmit` — TypeScript
- `npx tsx scripts/check-logic.ts` — provera težina, režima, spaced repetition-a, streak-a i parsiranja AI odgovora
