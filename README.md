<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/9d8d91d4-ee28-4844-a9c0-f4aac91e6fdb

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

For the map and address lookup, also set `VITE_GOOGLE_MAPS_API_KEY` in `.env.local`.
Enable the Maps JavaScript API and Geocoding API for that key. Restrict it to your
app's allowed website origins and those APIs in Google Cloud Console.

## Install on Android or desktop

The app is a Progressive Web App (PWA). After it is deployed to an HTTPS address,
open it in Chrome on Android and choose **Install app** from the browser menu or
the app's **Settings**. Supported desktop browsers also offer an install option.
On iPhone or iPad, open the site in Safari and use **Share → Add to Home Screen**.

The app shell and any map areas explicitly saved on the device can open offline.
Sign-in, community readings, AI features, and map areas that have not been saved
still require an internet connection.

## Offline maps

Open the map while online and choose **Save this area for offline use**. The app
uses OpenFreeMap through a same-origin server proxy, and the offline download is
limited to 3,000 map resources and an estimated 50 MB per save, in line with the
provider's published limits. Actual storage is capped at 50 MB and older map
resources may be removed after 30 days. View usage or delete saved map data in
**Settings → Offline map storage**. Map attribution is shown on the map.

Set `APP_URL` to the deployed HTTPS origin so the proxy can identify the app in
its OpenFreeMap requests. Do not configure offline downloads through the public
OpenStreetMap tile server; its tile policy prohibits bulk/offline prefetching.

## Google accounts, cloud sync, and public readings

Google sign-in is required to use the app. Each account stores its readings,
farm profile, farm diary, and Imvura AI chat privately in Cloud Firestore;
reading photos are stored in the account owner's Firebase Storage area. Data
from an existing browser is merged into the first Google account used there.

Every new rain reading is automatically published on the public community map.
Public records include rainfall, location, date, and the contributor's phone
number. The contributor may also opt to publish their Google account email.
Users must enter a valid phone number and explicitly consent in Settings before
they can save readings. Anyone who can access the public map can see this
contact information; it is not restricted to investors. Photos, crop details,
notes, farm diary, and AI chat are never included in public reading records.

Before deploying:

1. In the Firebase project configured by `firebase-applet-config.json`, enable
   Google under **Authentication → Sign-in method** and add the local/deployed
   website hostnames under **Authentication → Settings → Authorized domains**
   (for example, add `localhost`, not `localhost:3000`).
2. Create the Cloud Firestore database and enable Firebase Storage.
3. Deploy the included owner-only private-data and public-reading rules:
   `firebase deploy --only firestore:rules,storage --project <your-project-id>`
