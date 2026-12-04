# ShopPilot — Small Shop Management Website

A browser-based shop management app for small shop owners. The app uses Firebase Authentication (Google sign-in) and Cloud Firestore to sync each owner's shop data across devices. Netlify hosts the static app.

## Set up Firebase

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. In **Project settings → General**, register a Web app and copy its Firebase configuration into `firebase-config.js`.
3. In **Authentication → Sign-in method**, enable **Google**.
4. In **Firestore Database**, create a database. Choose a location appropriate for your users.
5. In **Firestore → Rules**, publish the rules from `firestore.rules`.

The app stores records under `users/{your-uid}/products`, `customers`, `sales` and `settings`. The rules restrict each account to its own data.

## Deploy on Netlify

1. Publish the project folder using Netlify's **Add new site → Deploy manually**, or connect its Git repository.
2. In Firebase **Authentication → Settings → Authorized domains**, add your Netlify site hostname (for example, `your-site.netlify.app`).
3. Open the deployed site and sign in with Google.

`firebase-config.js` contains public web-app identifiers, not server credentials. Never put service-account keys or other private credentials in this static app. Firestore Security Rules—not hiding the web config—protect user data.

## Run locally

Firebase Auth popups and ES modules require serving the files over HTTP; opening `index.html` directly as a `file://` URL is not supported.

```bash
python -m http.server 8000
```

Open `http://localhost:8000` and add `localhost` to Firebase's authorized domains if needed.

## Existing browser data

If Firestore is empty for the signed-in account, the app imports any existing ShopPilot data in this browser on the first sign-in. Otherwise Firestore is loaded as the source of truth. Keep using the **download backup** button as an additional backup.

## Features and limitations

- Inventory management, customers, daily sales, stock tracking, reconciliation, dashboard and rule-based insights.
- Each Google account has a separate shop workspace. Sharing a single shop between multiple accounts is not enabled.
- The app syncs changes to Firestore after local saves. Other devices load the saved data when they open or reload the app; simultaneous edits are not merged. An offline edit stays in this browser and is retried at the next sign-in; check the sync notification if a save fails.
- Gross profit is estimated as (selling price − purchase cost) × quantity. It excludes rent, wages, taxes and other overheads.
- No payment gateway or card data collection.

## Project structure

```text
shopkeeper-pro/
├── index.html          # App structure and pages
├── styles.css          # Responsive styling
├── auth.css            # Sign-in page styling
├── app.js              # Inventory, customers, sales and insights
├── firebase-client.js  # Google sign-in and Firestore synchronization
├── firebase-config.js  # Firebase web-app configuration
├── firestore.rules     # Per-user Firestore access rules
├── netlify.toml        # Static hosting configuration
└── README.md           # Setup and deployment instructions
```
