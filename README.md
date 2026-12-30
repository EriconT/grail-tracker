# Grail Tracker 🧭⌚

A premium, glassmorphic single-page web application designed for watch enthusiasts to keep track of, admire, and daydream about their future acquisitions.

The application runs entirely in your web browser, and stores your watches in **Firebase Firestore**, so changes appear on all your devices (mobile, tablet, desktop) right away. It shares its Firebase project and sign-in with [Watch Collection](https://github.com/EriconT/watch-collection).

---

## 🌟 Key Features

- **Read-Only Exhibition Gallery & Owner Admin Modes**:
  - **Exhibition Gallery Mode**: A pristine, read-only mode for visitors and friends to explore and admire your collection without risk of editing or deleting entries.
  - **Owner Admin Mode**: Sign in from Settings to add, edit and delete watches. Deleted watches can be restored.
- **Refined Luxury Layout & Responsive Header**:
  - **Desktop Alignment**: Header action controls (Exhibition/Owner toggle pill, Add Watch button, Settings) are neatly aligned to the right underneath the summary stats pills (Total Value, Wishlist, Cloud Sync). Title and logo align seamlessly with the top pill row.
  - **Mobile Layout**: Optimized 2-row layout featuring a smooth, touch-friendly horizontal pill track for summary stats, guaranteeing all text and values stay perfectly contained without squishing or wrapping.
- **Smart Autocomplete & Wikipedia Integration**: Search inputs query iconic watch catalogs or Wikipedia's API to automatically populate brand, model, case size, movement, notes, and high-quality images.
- **Dynamic Stats Board**: Live summary indicators tracking Total Wishlist Estimated Value, Watch Count, and Cloud Sync status.
- **Live Sync**: Changes appear on every open device, and edits made offline sync when the connection returns.
- **Works Offline**: Opens without a connection, with the watches already seen on that device.
- **Data Portability & Porting**: Complete JSON backup export and import to preserve your data offline.

---

## 🚀 Free Hosting on GitHub Pages

You can host this app on GitHub for free in less than 2 minutes:

1. **Create a GitHub Repository**:
   - Go to your GitHub account and click **New Repository**.
   - Name it (e.g., `grail-tracker`). You can make it **Public** or **Private**.
   
2. **Upload the Code Files**:
   - Upload the project files to your repository:
     - `index.html`
     - `style.css`
     - `app.js`
     - `favicon.png`
     - `firebase-config.js`
     - `sw.js`
     - the `vendor` folder
     - `README.md`
   - Commit the changes to your `main` branch.

3. **Enable GitHub Pages**:
   - In your repository, go to **Settings** (tab at the top) -> **Pages** (in the sidebar).
   - Under **Build and deployment**:
     - **Source**: Select *Deploy from a branch*.
     - **Branch**: Select `main` and `/ (root)`.
     - Click **Save**.
   - Wait about 30 seconds. GitHub will display a message at the top of the Pages section: *"Your site is live at `https://<your-username>.github.io/grail-tracker/`"*.

---

## 🔥 Firebase Setup

Grail Tracker uses the same Firebase project as Watch Collection, so there is no new project or account to create.

1. **Publish the rules.** Open [console.firebase.google.com](https://console.firebase.google.com) > your project > **Firestore Database > Rules**. Copy your user ID from the rules that are there now, paste the contents of this repository's `firestore.rules`, replace `YOUR_USER_ID` with that ID, and click **Publish**.
2. **Sign in.** Open Grail Tracker > **Settings** and use your Watch Collection email and password.
3. **Import your watches.** In Settings, click **Import from Gist**. If the old version left watches in this browser, **Import from This Browser** adds any that never reached the Gist. Importing only adds missing watches, so it is safe to repeat.
4. **Clean up.** Once everything is there, delete the old token at [github.com/settings/tokens](https://github.com/settings/tokens). The app no longer needs it.

> ⚠️ Publishing rules replaces all of them. From now on publish only this repository's `firestore.rules`, which covers both apps. Publishing the one from Watch Collection would lock Grail Tracker out until this one is published again.

The values in `firebase-config.js` are not secret. The rules are what protect the data: anyone can view the gallery, only your account can change it. To make viewing private too, follow the comment in `firestore.rules`.

## 🗂 How the Data Is Stored

Each watch is a document in the `grails` collection. Names starting with `_` are internal; `_deletedAt` is set when a watch is deleted. Watch Collection's data (`watches`, `watchCosts`, `photos`) is separate and never touched.

---

## 🛠️ Technical Details & Stack
- Built with standard **HTML5**, **Vanilla CSS**, and **ES6 JavaScript**.
- Data and sign-in by **Firebase Firestore** and **Authentication**. `vendor/firebase.js` is the bundled SDK (v13.5.1), the same file as in Watch Collection. Keep the two on the same version: on the same site they share one offline cache.
- Icons powered by **Lucide Icons** (v1.97.0). `vendor/lucide.js` contains only the icons listed in `vendor/lucide-entry.js`. To rebuild it:

  ```bash
  npm install lucide@1.97.0 esbuild && npx esbuild vendor/lucide-entry.js --bundle --minify --format=esm --target=es2020 --legal-comments=eof --outfile=vendor/lucide.js
  ```

- Typography featuring **Bodoni Moda**, **Cinzel**, and **Inter** loaded via **Google Fonts**.
- `sw.js` keeps a copy of the app on the device. After a new version is published, the next launch still shows the old one, downloads the update and asks for a reload. If you add a new file the app needs, add it to `FILES` in `sw.js`.
- Cross-origin Wikipedia requests via `origin=*` search APIs.
