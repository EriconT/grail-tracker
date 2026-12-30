/* ==========================================================================
   GRAIL TRACKER APPLICATION LOGIC
   ========================================================================== */

import {
  initializeApp, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  signInWithEmailAndPassword, sendPasswordResetEmail, signOut, connectAuthEmulator,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  collection, doc, query, where, onSnapshot, updateDoc, serverTimestamp, writeBatch, getDocFromServer
} from "./vendor/firebase.js";
import { firebaseConfig } from "./firebase-config.js";
import { createIcons } from "./vendor/lucide.js";

// Capture Console Logs for On-Device Debugging
const DEBUG_LOGS = [];
const originalLog = console.log;
const originalError = console.error;
const originalWarn = console.warn;

function addDebugLog(type, ...args) {
  const msg = args.map(arg => {
    if (arg instanceof Error) return `${arg.message}\n${arg.stack}`;
    try {
      return typeof arg === 'object' ? JSON.stringify(arg) : String(arg);
    } catch (e) {
      return String(arg); // circular objects
    }
  }).join(' ');
  DEBUG_LOGS.push(`[${type}] ${new Date().toLocaleTimeString()}: ${msg}`);
  if (DEBUG_LOGS.length > 50) DEBUG_LOGS.shift();
  
  const logViewer = document.getElementById("debug-log-viewer");
  if (logViewer) {
    logViewer.textContent = DEBUG_LOGS.join('\n');
  }
}

console.log = (...args) => {
  originalLog.apply(console, args);
  addDebugLog('INFO', ...args);
};
console.error = (...args) => {
  originalError.apply(console, args);
  addDebugLog('ERROR', ...args);
};
console.warn = (...args) => {
  originalWarn.apply(console, args);
  addDebugLog('WARN', ...args);
};

window.onerror = function(message, source, lineno, colno, error) {
  console.error(`Uncaught: ${message} at ${source}:${lineno}:${colno}`);
  return false;
};
window.onunhandledrejection = function(event) {
  console.error(`Promise Rejection: ${event.reason}`);
};

// 1. Curated Watch Catalog (Autopopulate Database)
const CURATED_CATALOG = [
  {
    brand: "Rolex",
    model: "Submariner",
    ref: "124060",
    price: 9100,
    dial: "41mm",
    lug: "47.6mm",
    movement: "Automatic (Caliber 3230)",
    strap: "Oyster Steel Bracelet",
    image: "https://images.unsplash.com/photo-1622434641406-a158123450f9?w=800&auto=format&fit=crop&q=80",
    notes: "The quintessential luxury dive watch. Created in 1953, it sets the standard for all divers. Timeless design, perfect dimensions, and unmatched versatility.",
    status: "wished"
  },
  {
    brand: "Omega",
    model: "Speedmaster Professional Moonwatch",
    ref: "310.30.42.50.01.002",
    price: 7600,
    dial: "42mm",
    lug: "47.2mm",
    movement: "Manual Wind (Caliber 3861 Co-Axial)",
    strap: "Nixon-style Steel Bracelet",
    image: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=800&auto=format&fit=crop&q=80",
    notes: "The legendary Moonwatch. Manual wind, Hesalite/Sapphire glass, and historical pedigree. It represents human adventure and precision engineering.",
    status: "wished"
  },
  {
    brand: "Tissot",
    model: "PRX Powermatic 80",
    ref: "T137.407.11.051.00",
    price: 675,
    dial: "40mm",
    lug: "44.6mm",
    movement: "Automatic (Powermatic 80)",
    strap: "Integrated Steel Bracelet",
    image: "https://images.unsplash.com/photo-1629581678313-36cf745a9af9?w=800&auto=format&fit=crop&q=80",
    notes: "Outstanding modern re-issue of a 1978 design. The integrated bracelet catch the light beautifully, and the waffle dial punches way above its price point.",
    status: "wished"
  },
  {
    brand: "Seiko",
    model: "Alpinist",
    ref: "SPB121",
    price: 725,
    dial: "39.5mm",
    lug: "46.4mm",
    movement: "Automatic (Caliber 6R35)",
    strap: "Brown Grained Leather Strap",
    image: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=800&auto=format&fit=crop&q=80",
    notes: "A beautiful adventure watch with an inner rotating compass ring, forest green dial, and gold hands. Rich character and excellent water resistance.",
    status: "wished"
  },
  {
    brand: "Tudor",
    model: "Black Bay 58",
    ref: "M79030N-0001",
    price: 3900,
    dial: "39mm",
    lug: "47.0mm",
    movement: "Automatic (Manufacture MT5402)",
    strap: "Rivet Steel Bracelet",
    image: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&auto=format&fit=crop&q=80",
    notes: "A tribute to the brand's first divers' watches. Its proportions are a dream for smaller wrists. The gilt accents and matte dial give it a gorgeous vintage feel.",
    status: "wished"
  },
  {
    brand: "Casio",
    model: "G-Shock 'CasiOak'",
    ref: "GA-2100-1A",
    price: 99,
    dial: "45.4mm",
    lug: "48.5mm",
    movement: "Quartz (Module 5611)",
    strap: "Black Resin Strap",
    image: "https://images.unsplash.com/photo-1608962247090-7e824901e14f?w=800&auto=format&fit=crop&q=80",
    notes: "Indestructible structure meets luxury-styled octagonal bezel. Incredibly slim, lightweight, and perfect for hiking, chores, or sport activities.",
    status: "acquired"
  },
  {
    brand: "Cartier",
    model: "Tank Must Large",
    ref: "WSTA0041",
    price: 3100,
    dial: "33.7mm x 25.5mm",
    lug: "33.7mm",
    movement: "High Autonomy Quartz",
    strap: "Black Grained Calfskin Strap",
    image: "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?w=800&auto=format&fit=crop&q=80",
    notes: "The epitome of dress elegance since 1917. Worn by royalty and artists alike. A rectangular masterpiece that fits perfectly under any formal cuff.",
    status: "wished"
  },
  {
    brand: "Audemars Piguet",
    model: "Royal Oak 'Jumbo' Extra-Thin",
    ref: "16202ST.OO.1240ST.01",
    price: 33000,
    dial: "39mm",
    lug: "48.6mm",
    movement: "Automatic (Caliber 7121)",
    strap: "Integrated Steel Bracelet",
    image: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800&auto=format&fit=crop&q=80",
    notes: "Gérald Genta's 1972 chef-d'œuvre. The octagonal bezel with exposed hexagonal screws and Tapisserie dial defined the luxury sports watch category.",
    status: "wished"
  },
  {
    brand: "Hamilton",
    model: "Khaki Field Mechanical",
    ref: "H69439931",
    price: 575,
    dial: "38mm",
    lug: "47.0mm",
    movement: "Manual (Caliber H-50)",
    strap: "Green Canvas NATO Strap",
    image: "https://images.unsplash.com/photo-1619134778706-7015533a6150?w=800&auto=format&fit=crop&q=80",
    notes: "Classic military design that dates back to the mid-20th century. Rugged sandblasted steel case, clean numerals, and a robust 80-hour power reserve.",
    status: "wished"
  }
];

// The Gist that held the collection before Firebase. Only used to prefill the import field.
const OLD_GIST_ID = "a23fffd73a6dab23120b53edf0fe14bf";
const OLD_GIST_FILE = "grail_tracker_watches.json";
const OLD_STORAGE_KEY = "grail_tracker_state";

const VIEW_MODE_KEY = "grail_tracker_view";

const NO_IMAGE = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect width="600" height="400" fill="#0d111c"/><text x="300" y="208" fill="#8d8878" font-family="sans-serif" font-size="26" text-anchor="middle">No image</text></svg>');

// 2. Application State
// Each watch is one Firestore document in "grails". Names starting with "_" are internal.
const TEXT_FIELDS = ["brand", "model", "ref", "dial", "lug", "movement", "strap", "image", "status", "website", "notes"];

const STATE = {
  watches: [],       // everything not deleted
  deleted: [],       // owner only
  isOwner: false,
  hasLoaded: false,
  fromServer: false, // false while only the copy on this device is known
  loadError: "",
  viewMode: "grid"   // 'grid' or 'list'
};

let auth = null;
let db = null;
let unsubscribe = null;
let authRun = 0;
let inspectedId = null;
let editOriginal = null; // the watch as it was when the edit form opened

// 3. UI Selectors
const DOM = {
  appLayout: document.querySelector(".app-layout"),
  watchesContainer: document.getElementById("watches-container"),
  emptyState: document.getElementById("empty-state"),
  
  // Headers Stats
  statTotalValue: document.getElementById("stat-total-value"),
  statCount: document.getElementById("stat-count"),
  
  // Controls
  searchFilter: document.getElementById("search-filter"),
  sortBy: document.getElementById("sort-by"),
  viewGrid: document.getElementById("view-grid"),
  viewList: document.getElementById("view-list"),
  
  // Buttons
  btnAddWatch: document.getElementById("btn-add-watch"),
  btnEmptyAdd: document.getElementById("btn-empty-add"),
  btnLoadDemo: document.getElementById("btn-load-demo"),
  btnSettings: document.getElementById("btn-settings"),
  btnCancelWatch: document.getElementById("btn-cancel-watch"),
  btnCloseWatchModal: document.getElementById("btn-close-watch-modal"),
  btnCloseSettingsModal: document.getElementById("btn-close-settings-modal"),
  btnCloseInspect: document.getElementById("btn-close-inspect"),
  
  // Modals & Forms
  modalWatch: document.getElementById("modal-watch"),
  modalWatchTitle: document.getElementById("modal-watch-title"),
  modalSettings: document.getElementById("modal-settings"),
  modalInspect: document.getElementById("modal-inspect"),
  
  watchForm: document.getElementById("watch-form"),
  autocompleteDropdown: document.getElementById("autocomplete-dropdown"),
  watchSearchInput: document.getElementById("watch-search-input"),
  searchSpinner: document.getElementById("search-spinner"),
  imagePreviewContainer: document.getElementById("image-preview-container"),
  imagePreview: document.getElementById("image-preview"),
  
  // Form fields
  watchId: document.getElementById("watch-id"),
  watchBrand: document.getElementById("watch-brand"),
  watchModel: document.getElementById("watch-model"),
  watchRef: document.getElementById("watch-ref"),
  watchPrice: document.getElementById("watch-price"),
  watchDial: document.getElementById("watch-dial"),
  watchLug: document.getElementById("watch-lug"),
  watchMovement: document.getElementById("watch-movement"),
  watchStrap: document.getElementById("watch-strap"),
  watchImage: document.getElementById("watch-image"),
  watchStatus: document.getElementById("watch-status"),
  watchWebsite: document.getElementById("watch-website"),
  watchNotes: document.getElementById("watch-notes"),
  
  // Settings fields
  btnExportJson: document.getElementById("btn-export-json"),
  
  // Inspect details
  inspectBrand: document.getElementById("inspect-brand"),
  inspectModel: document.getElementById("inspect-model"),
  inspectRef: document.getElementById("inspect-ref"),
  inspectImage: document.getElementById("inspect-image"),
  inspectPrice: document.getElementById("inspect-price"),
  inspectNotes: document.getElementById("inspect-notes"),
  
  inspectSpecBrand: document.getElementById("inspect-spec-brand"),
  inspectSpecModel: document.getElementById("inspect-spec-model"),
  inspectSpecRef: document.getElementById("inspect-spec-ref"),
  inspectSpecDial: document.getElementById("inspect-spec-dial"),
  inspectSpecLug: document.getElementById("inspect-spec-lug"),
  inspectSpecMovement: document.getElementById("inspect-spec-movement"),
  inspectSpecStrap: document.getElementById("inspect-spec-strap"),
  inspectSpecStatus: document.getElementById("inspect-spec-status"),
  inspectSpecWebsite: document.getElementById("inspect-spec-website"),
  
  btnInspectEdit: document.getElementById("btn-inspect-edit"),
  btnInspectDelete: document.getElementById("btn-inspect-delete"),
  
  // Indicators
  syncStatusBar: document.getElementById("sync-status-bar"),
  syncStatusText: document.getElementById("sync-status-text"),
  syncDot: document.getElementById("sync-dot"),
  footerSyncMsg: document.getElementById("footer-sync-msg"),
  toastContainer: document.getElementById("toast-container"),

  // Account
  signInForm: document.getElementById("sign-in-form"),
  signInEmail: document.getElementById("sign-in-email"),
  signInPassword: document.getElementById("sign-in-password"),
  signInMessage: document.getElementById("sign-in-message"),
  btnSignIn: document.getElementById("btn-sign-in"),
  btnResetPassword: document.getElementById("btn-reset-password"),
  signedInPanel: document.getElementById("signed-in-panel"),
  accountEmail: document.getElementById("account-email"),
  notOwnerMessage: document.getElementById("not-owner-message"),
  accountUid: document.getElementById("account-uid"),
  btnSignOut: document.getElementById("btn-sign-out"),

  // Import & recently deleted
  importGistId: document.getElementById("import-gist-id"),
  btnImportGist: document.getElementById("btn-import-gist"),
  importJsonFile: document.getElementById("import-json-file"),
  btnImportDevice: document.getElementById("btn-import-device"),
  importDeviceInfo: document.getElementById("import-device-info"),
  trashList: document.getElementById("trash-list"),

  emptyTitle: document.getElementById("empty-title"),
  emptyMessage: document.getElementById("empty-message"),
  emptyActions: document.getElementById("empty-actions"),
  btnToggleDebug: document.getElementById("btn-toggle-debug")
};

// 4. Initialize App
window.addEventListener("DOMContentLoaded", () => {
  console.log("App starting up...");
  forgetOldCredentials();

  applyViewMode(localStorage.getItem(VIEW_MODE_KEY) === "list" ? "list" : "grid");
  updateSyncUIStatus("syncing");
  updateAccountUI(null);
  setupEventListeners();
  createIcons();

  if (!firebaseConfig.apiKey) {
    showLoadError("Firebase is not set up yet. Follow the steps in README.md.");
    return;
  }
  // The default app name lets this app share its sign-in with Watch Collection when both are on the same site.
  const app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (firebaseConfig.useEmulators) { // local testing only
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  onAuthStateChanged(auth, onUserChanged);
});

// Earlier versions kept a GitHub token in local storage and in "sync links". Remove both.
// The watches stored next to it stay, so the owner can still import them.
function forgetOldCredentials() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("pat") || params.has("gist")) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }
  const old = readOldState();
  if (old?.settings?.githubPat) {
    delete old.settings.githubPat;
    localStorage.setItem(OLD_STORAGE_KEY, JSON.stringify(old));
  }
}

function readOldState() {
  try {
    return JSON.parse(localStorage.getItem(OLD_STORAGE_KEY));
  } catch (e) {
    localStorage.removeItem(OLD_STORAGE_KEY); // unreadable, and it may contain a token
    return null;
  }
}

function applyViewMode(mode) {
  STATE.viewMode = mode;
  DOM.watchesContainer.className = `watches-container ${mode}-view`;
  DOM.viewGrid.classList.toggle("active", mode === "grid");
  DOM.viewList.classList.toggle("active", mode === "list");
  DOM.viewGrid.setAttribute("aria-pressed", mode === "grid");
  DOM.viewList.setAttribute("aria-pressed", mode === "list");
}

// 5. Live Database (Firestore)
const grailsRef = () => collection(db, "grails");
const grailRef = id => doc(db, "grails", id);
const findWatch = id => STATE.watches.find(w => w.id === id);

function subscribe() {
  unsubscribe?.();
  STATE.hasLoaded = false;
  STATE.fromServer = false;
  STATE.loadError = "";
  // The rules let visitors read only watches that are not deleted, so their query must say so.
  const source = STATE.isOwner ? grailsRef() : query(grailsRef(), where("_deletedAt", "==", null));

  unsubscribe = onSnapshot(source, { includeMetadataChanges: true }, snap => {
    const { fromCache, hasPendingWrites } = snap.metadata;
    if (snap.empty && fromCache) {
      if (!STATE.hasLoaded && !navigator.onLine) {
        updateSyncUIStatus("offline");
        showLoadError("You appear to be offline, and no copy is saved on this device yet.");
      }
      return;
    }
    if (fromCache) updateSyncUIStatus(navigator.onLine ? "syncing" : "offline");
    else updateSyncUIStatus(hasPendingWrites ? "saving" : "online");

    STATE.fromServer = !fromCache;
    if (STATE.hasLoaded && !STATE.loadError && snap.docChanges().length === 0) return;
    const docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    STATE.watches = docs.filter(w => !w._deletedAt);
    STATE.deleted = docs.filter(w => w._deletedAt);
    STATE.hasLoaded = true;
    STATE.loadError = "";
    renderWatches();
    renderTrash();
    refreshInspected();
  }, err => {
    updateSyncUIStatus("error");
    const isPrivate = err.code === "permission-denied" && !STATE.isOwner;
    showLoadError(isPrivate ? "This gallery is private. Sign in from Settings to view it." : `Could not load the collection: ${describeError(err)}`);
  });
}

function showLoadError(message) {
  STATE.loadError = message;
  STATE.hasLoaded = true;
  renderWatches();
}

function describeError(err) {
  console.error(err);
  return {
    "permission-denied": "this account is not allowed to do that. Check the published Firestore rules.",
    "not-found": "that watch no longer exists.",
    "unavailable": "the database cannot be reached.",
    "resource-exhausted": "today's free Firebase quota is used up."
  }[err.code] || err.message;
}

// Offline, a write only finishes once the connection returns, so don't wait for it forever.
async function confirmSave(write, title, message) {
  const wait = navigator.onLine ? 6000 : 300;
  try {
    const result = await Promise.race([write.then(() => "saved"), new Promise(done => setTimeout(done, wait, "pending"))]);
    if (result === "saved") {
      showToast(title, message, "success");
    } else {
      showToast("Saved on This Device", "It will sync when the connection returns.", "info");
      write.catch(err => showToast("Change Rejected", `A change was undone: ${describeError(err)}`, "error"));
    }
    return true;
  } catch (err) {
    showToast("Not Saved", describeError(err), "error");
    return false;
  }
}

const SYNC_STATUS = {
  online: { text: "Live", footer: "Synced Cloud Database", icon: "cloud-lightning", dot: "online", border: "hsla(142, 60%, 40%, 0.4)" },
  saving: { text: "Saving...", footer: "Saving...", icon: "refresh-cw", dot: "syncing" },
  syncing: { text: "Syncing...", footer: "Synchronizing...", icon: "refresh-cw", dot: "syncing" },
  offline: { text: "Offline", footer: "Offline, showing the copy on this device", icon: "cloud-off", dot: "" },
  error: { text: "Connection Error", footer: "Sync Connection Error", icon: "alert-triangle", dot: "offline", border: "hsla(350, 75%, 50%, 0.4)" }
};

function updateSyncUIStatus(status) {
  const { text, footer, icon, dot, border } = SYNC_STATUS[status];
  DOM.syncStatusBar.style.borderColor = border || "var(--border-color)";
  DOM.syncStatusText.textContent = text;
  DOM.footerSyncMsg.textContent = footer;
  DOM.syncDot.className = `sync-indicator-dot ${dot}`;
  setIcon("sync-badge-icon", icon);
}

// Lucide replaces the <i> with an <svg>, so put a fresh <i> back before changing an icon.
function setIcon(id, name) {
  const icon = document.createElement("i");
  icon.id = id;
  icon.setAttribute("data-lucide", name);
  document.getElementById(id).replaceWith(icon);
  createIcons();
}

// 6. Account
async function checkOwner(user) {
  if (!user) return false;
  try {
    await getDocFromServer(doc(db, "private", "access")); // the rules allow only the owner to read this
    localStorage.setItem("ownerUid", user.uid);
    return true;
  } catch (err) {
    if (err.code === "permission-denied") {
      localStorage.removeItem("ownerUid");
      return false;
    }
    return localStorage.getItem("ownerUid") === user.uid; // offline: use the last known answer
  }
}

async function onUserChanged(user) {
  const run = ++authRun;
  // Known owner on this device: show everything now and confirm in the background.
  const known = !!user && localStorage.getItem("ownerUid") === user.uid;
  if (known) applyUser(user, true);
  const owner = await checkOwner(user);
  if (run === authRun && !(known && owner)) applyUser(user, owner);
}

function applyUser(user, owner) {
  STATE.isOwner = owner;
  STATE.watches = [];
  STATE.deleted = [];
  renderTrash();
  updateAccountUI(user);
  if (!owner) closeModal(DOM.modalWatch);
  subscribe();
}

function updateAccountUI(user) {
  const owner = STATE.isOwner;
  document.body.classList.toggle("is-admin", owner);
  document.body.classList.toggle("is-exhibition", !owner);
  document.getElementById("admin-status-text").textContent = owner ? "Owner Admin Mode" : "Exhibition Gallery";
  setIcon("admin-status-icon", owner ? "shield-check" : "globe");

  const badge = document.getElementById("settings-mode-badge");
  badge.className = `settings-mode-pill ${owner ? "admin" : "exhibition"}`;
  badge.innerHTML = owner
    ? `<i data-lucide="shield-check"></i><span>Mode: <strong>Owner Admin Mode</strong> (Full Edit Access)</span>`
    : `<i data-lucide="globe"></i><span>Mode: <strong>Exhibition Mode</strong> (Read-Only Gallery)</span>`;

  DOM.signInForm.hidden = !!user;
  DOM.signedInPanel.hidden = !user;
  DOM.notOwnerMessage.hidden = !user || owner;
  DOM.accountEmail.textContent = user?.email || "";
  DOM.accountUid.textContent = user?.uid || "";
  createIcons();
}

function showSignInMessage(text) {
  DOM.signInMessage.textContent = text;
  DOM.signInMessage.hidden = !text;
}

async function handleSignIn(e) {
  e.preventDefault();
  if (!auth) return showSignInMessage("Firebase is not set up yet. See README.md.");
  DOM.btnSignIn.disabled = true;
  showSignInMessage("");
  try {
    await signInWithEmailAndPassword(auth, DOM.signInEmail.value.trim(), DOM.signInPassword.value);
    DOM.signInPassword.value = "";
  } catch (err) {
    showSignInMessage({
      "auth/invalid-credential": "Wrong email or password.",
      "auth/wrong-password": "Wrong email or password.",
      "auth/user-not-found": "Wrong email or password.",
      "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
      "auth/network-request-failed": "No connection. Try again when you are online."
    }[err.code] || err.message);
  } finally {
    DOM.btnSignIn.disabled = false;
  }
}

async function handleResetPassword() {
  const email = DOM.signInEmail.value.trim();
  if (!auth || !email) return showSignInMessage("Enter your email first.");
  try {
    await sendPasswordResetEmail(auth, email);
    showSignInMessage("If that account exists, a reset email is on its way.");
  } catch (err) {
    showSignInMessage(err.message);
  }
}

// 8. Search Autocomplete Logic (Wikipedia + Curated Catalog)
let autocompleteTimeout = null;

function handleWatchSearchInput(e) {
  const query = e.target.value.trim();
  
  if (autocompleteTimeout) clearTimeout(autocompleteTimeout);
  
  if (query.length < 2) {
    DOM.autocompleteDropdown.style.display = "none";
    DOM.searchSpinner.style.display = "none";
    return;
  }

  DOM.searchSpinner.style.display = "block";
  
  autocompleteTimeout = setTimeout(() => {
    performAutocompleteSearch(query);
  }, 400); // Debounce autocomplete
}

async function performAutocompleteSearch(query) {
  const matches = [];

  // 1. Check local Curated Catalog
  const lowerQuery = query.toLowerCase();
  CURATED_CATALOG.forEach(watch => {
    if (watch.brand.toLowerCase().includes(lowerQuery) || 
        watch.model.toLowerCase().includes(lowerQuery) ||
        (watch.ref && watch.ref.toLowerCase().includes(lowerQuery))) {
      matches.push({
        type: "catalog",
        title: `${watch.brand} ${watch.model}`,
        subtitle: watch.ref ? `Ref: ${watch.ref} (Curated)` : "Curated Watch Data",
        data: watch
      });
    }
  });

  // 2. Query Wikipedia API as a fallback/addition (using the generator for full-text and immediate properties)
  if (matches.length < 5) {
    try {
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(query)}&prop=pageimages|extracts&piprop=original|thumbnail&pithumbsize=800&pilimit=5&exintro=1&explaintext=1&exlimit=5&formatversion=2`;
      const response = await fetch(wikiUrl);
      if (response.ok) {
        const data = await response.json();
        const pages = data.query?.pages || [];
        
        pages.forEach(page => {
          // Exclude duplicate titles
          const alreadyMatched = matches.some(m => m.title.toLowerCase() === page.title.toLowerCase());
          if (!alreadyMatched) {
            const brand = guessBrandFromTitle(page.title);
            const model = guessModelFromTitle(page.title, brand);
            const specs = parseWikiExtract(page.extract || "");
            const image = page.original?.source || page.thumbnail?.source || "";
            
            matches.push({
              type: "wiki",
              title: page.title,
              subtitle: page.extract ? page.extract.substring(0, 70) + "..." : "Wikipedia Article",
              data: {
                brand: brand,
                model: model,
                ref: "",
                price: "",
                dial: specs.dial,
                lug: specs.lug,
                movement: specs.movement,
                strap: specs.strap,
                image: image,
                notes: page.extract ? page.extract.substring(0, 300) + "... (Source: Wikipedia)" : "",
                status: "wished"
              }
            });
          }
        });
      }
    } catch (error) {
      console.error("Wikipedia search failed:", error);
    }
  }

  DOM.searchSpinner.style.display = "none";
  displayAutocompleteResults(matches);
}

// Helper utilities for autocomplete matching & text scraping
function guessBrandFromTitle(title) {
  const brands = ["Rolex", "Omega", "Seiko", "Tudor", "Casio", "Cartier", "Audemars Piguet", "Hamilton", "Tissot", "Patek Philippe", "Citizen", "IWC", "Breitling", "Longines", "Panerai", "Oris", "Sinn", "Nomos", "Grand Seiko", "Bulova", "Timex", "Orient", "Zenith", "TAG Heuer"];
  const lowerTitle = title.toLowerCase();
  for (const brand of brands) {
    if (lowerTitle.includes(brand.toLowerCase())) {
      return brand;
    }
  }
  return title.split(" ")[0] || "";
}

function guessModelFromTitle(title, brand) {
  if (!brand) return title;
  const regex = new RegExp(`\\b${brand}\\b`, "gi");
  let model = title.replace(regex, "").trim();
  model = model.replace(/^\s*[-:|]\s*/, "").replace(/\s+/g, " ");
  // Truncate typical trailing seller details
  const cleanRegex = /\b(buy|price|specs|review|for sale|authorized dealer|shop)\b.*/i;
  model = model.replace(cleanRegex, "").trim();
  return model;
}

function parseWikiExtract(extract) {
  const data = { dial: "", lug: "", movement: "", strap: "" };
  if (!extract) return data;
  
  const dialRegex = /\b(\d{2}(?:\.\d)?)\s*(?:mm|millimeter)/i;
  const dialMatch = extract.match(dialRegex);
  if (dialMatch) data.dial = `${dialMatch[1]}mm`;
  
  const lugRegex = /(?:lug-to-lug|lug width|distance between lugs|lugs)\s*(?:of\s*)?(\d{2}(?:\.\d)?)\s*(?:mm|millimeter)/i;
  const lugMatch = extract.match(lugRegex);
  if (lugMatch) data.lug = `${lugMatch[1]}mm`;
  
  if (/automatic|self-winding|co-axial/i.test(extract)) {
    data.movement = "Automatic";
  } else if (/quartz/i.test(extract)) {
    data.movement = "Quartz";
  } else if (/manual-wind|hand-wound|chronograph manual/i.test(extract)) {
    data.movement = "Manual Wind";
  }
  
  return data;
}

function displayAutocompleteResults(results) {
  if (results.length === 0) {
    DOM.autocompleteDropdown.innerHTML = `<div class="autocomplete-item"><div class="autocomplete-item-text"><span class="autocomplete-item-title">No matches found</span><span class="autocomplete-item-source">Manually enter your watch specs below</span></div></div>`;
    DOM.autocompleteDropdown.style.display = "block";
    return;
  }

  DOM.autocompleteDropdown.innerHTML = "";
  
  results.forEach(res => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "autocomplete-item";
    
    let imageHtml = "";
    if (res.data && res.data.image) {
      imageHtml = `<img src="${escapeHtml(imageUrl(res.data.image))}" class="autocomplete-item-img" alt="">`;
    } else {
      imageHtml = `<span class="autocomplete-item-img" style="display:flex;align-items:center;justify-content:center;background:var(--border-color)"><i data-lucide="search" style="width:16px;height:16px;color:var(--text-tertiary);"></i></span>`;
    }

    item.innerHTML = `
      ${imageHtml}
      <span class="autocomplete-item-text">
        <span class="autocomplete-item-title">${escapeHtml(res.title)}</span>
        <span class="autocomplete-item-source">${escapeHtml(res.subtitle)}</span>
      </span>
    `;
    
    item.addEventListener("click", () => selectAutocompleteItem(res));
    DOM.autocompleteDropdown.appendChild(item);
  });

  createIcons();
  DOM.autocompleteDropdown.style.display = "block";
}

async function selectAutocompleteItem(res) {
  DOM.autocompleteDropdown.style.display = "none";
  DOM.watchSearchInput.value = res.title;
  DOM.watchBrand.focus(); // the chosen button is gone now
  
  const w = res.data;
  DOM.watchBrand.value = w.brand || "";
  DOM.watchModel.value = w.model || "";
  DOM.watchRef.value = w.ref || "";
  DOM.watchPrice.value = w.price || "";
  DOM.watchDial.value = w.dial || "";
  DOM.watchLug.value = w.lug || "";
  DOM.watchMovement.value = w.movement || "";
  DOM.watchStrap.value = w.strap || "";
  DOM.watchImage.value = w.image || "";
  DOM.watchNotes.value = w.notes || "";
  
  updateImagePreview(w.image);
  showToast("Watch Auto-Filled", `Specs loaded for ${w.brand || res.title}.`, "success");
}

// 9. Watch Card Rendering Engine
function renderWatches() {
  if (!STATE.hasLoaded) return; // keep the loading placeholders
  const query = DOM.searchFilter.value.toLowerCase().trim();
  const sort = DOM.sortBy.value;
  
  // 1. Filter watches
  let filtered = STATE.watches.filter(w => {
    return [w.brand, w.model, w.ref, w.notes].some(text => String(text ?? "").toLowerCase().includes(query));
  });

  // 2. Sort watches
  filtered.sort((a, b) => {
    if (sort === "price-asc") {
      return (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0);
    } else if (sort === "price-desc") {
      return (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0);
    } else if (sort === "brand-asc") {
      return String(a.brand ?? "").localeCompare(String(b.brand ?? ""));
    } else if (sort === "date-added") {
      return (b.createdAt || 0) - (a.createdAt || 0);
    }
    return 0;
  });

  // 3. Clear container
  const focused = cardButton(document.activeElement);
  DOM.watchesContainer.innerHTML = "";
  
  if (filtered.length === 0) {
    showEmptyState(query);
    DOM.emptyState.style.display = "flex";
    DOM.watchesContainer.style.display = "none";
    updateStatsBar();
    return;
  }
  
  DOM.emptyState.style.display = "none";
  DOM.watchesContainer.style.display = STATE.viewMode === "grid" ? "grid" : "block";

  // 4. Render cards
  filtered.forEach(watch => {
    const card = document.createElement("div");
    card.className = "watch-card";
    card.setAttribute("data-id", watch.id);
    
    const statusPill = watch.status === "acquired" 
      ? `<span class="card-status-pill status-acquired">Acquired</span>` 
      : "";

    card.innerHTML = `
      <div class="card-img-wrapper">
        ${statusPill}
        <img src="${escapeHtml(imageUrl(watch.image))}" alt="${escapeHtml(watch.brand)} ${escapeHtml(watch.model)}" loading="lazy">
      </div>
      
      <div class="card-content">
        <div class="card-header-info">
          <span class="card-brand">${escapeHtml(watch.brand)}</span>
          <h3 class="card-model"><button type="button" class="card-open">${escapeHtml(watch.model)}</button></h3>
          <span class="card-ref">${watch.ref ? "Ref. " + escapeHtml(watch.ref) : "&nbsp;"}</span>
        </div>
        
        <div class="card-specs-mini">
          <div class="spec-mini-item">
            <span class="spec-mini-label">Dial</span>
            <span class="spec-mini-val">${watch.dial ? escapeHtml(watch.dial) : "-"}</span>
          </div>
          <div class="spec-mini-item">
            <span class="spec-mini-label">Lug-to-Lug</span>
            <span class="spec-mini-val">${watch.lug ? escapeHtml(watch.lug) : "-"}</span>
          </div>
          <div class="spec-mini-item">
            <span class="spec-mini-label">Movement</span>
            <span class="spec-mini-val">${watch.movement ? escapeHtml(watch.movement) : "-"}</span>
          </div>
          <div class="spec-mini-item">
            <span class="spec-mini-label">Strap</span>
            <span class="spec-mini-val">${watch.strap ? escapeHtml(watch.strap) : "-"}</span>
          </div>
        </div>
        
        <div class="card-journal">
          <div class="card-journal-header">
            <i data-lucide="book-open"></i>
            <span>Daydream Journal</span>
          </div>
          <p class="card-journal-text">${String(watch.notes ?? "").trim() ? escapeHtml(watch.notes) : '<span class="card-journal-empty">No journal notes added yet.</span>'}</p>
        </div>
        
        <div class="card-footer">
          <span class="card-price">$${formatCurrency(watch.price)}</span>
          <div class="card-actions admin-only">
            <button class="btn-icon btn-card-edit" title="Edit Specs" aria-label="Edit ${escapeHtml(watch.brand)} ${escapeHtml(watch.model)}">
              <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
            </button>
            <button class="btn-icon delete btn-card-delete" title="Remove" aria-label="Remove ${escapeHtml(watch.brand)} ${escapeHtml(watch.model)}">
              <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
            </button>
          </div>
        </div>
      </div>
    `;

    // A click anywhere on the card opens it. Keyboards use the name, which is a button.
    card.addEventListener("click", (e) => {
      if (!e.target.closest(".card-actions")) {
        inspectWatch(watch.id);
      }
    });

    // Sub-buttons inside card (guarded for admin mode)
    const editBtn = card.querySelector(".btn-card-edit");
    if (editBtn) {
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openWatchModal(watch.id);
      });
    }

    const deleteBtn = card.querySelector(".btn-card-delete");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteWatch(watch.id);
      });
    }

    DOM.watchesContainer.appendChild(card);
  });

  // Init newly added Lucide icons
  createIcons();
  focusCardButton(focused);
  
  // Refresh header stats counters
  updateStatsBar();
}

// Cards are rebuilt on every change, so remember a focused button by its watch, not by its element.
function cardButton(element) {
  const card = element?.closest?.(".watch-card[data-id]");
  const type = [".card-open", ".btn-card-edit", ".btn-card-delete"].find(selector => element?.matches?.(selector));
  return card && type ? { id: card.dataset.id, type } : null;
}

function focusCardButton(target) {
  if (target) DOM.watchesContainer.querySelector(`.watch-card[data-id="${CSS.escape(target.id)}"] ${target.type}`)?.focus();
}

function showEmptyState(query) {
  let title = "Start Your Horological Journey";
  let message = "Your wishlist is currently empty. Add watches you dream of owning one day and admire them here.";
  if (STATE.loadError) {
    title = "Collection Unavailable";
    message = STATE.loadError;
  } else if (query && STATE.watches.length > 0) {
    title = "No Matches";
    message = "No watch matches your search.";
  } else if (!STATE.isOwner) {
    title = "Gallery Opening Soon";
    message = "There are no watches on display yet.";
  }
  DOM.emptyTitle.textContent = title;
  DOM.emptyMessage.textContent = message;
  DOM.emptyActions.hidden = !!STATE.loadError || STATE.watches.length > 0;
}

function updateStatsBar() {
  // 1. Total Price
  const totalVal = STATE.watches.reduce((sum, w) => sum + (parseFloat(w.price) || 0), 0);
  DOM.statTotalValue.textContent = `$${formatCurrency(totalVal)}`;

  // 2. Count
  const wishCount = STATE.watches.filter(w => w.status === "wished").length;
  DOM.statCount.textContent = `${wishCount} Wishlisted`;

}

// 10. CRUD Operations
function openWatchModal(watchId = null) {
  if (!STATE.isOwner) {
    showToast("Exhibition Mode", "Editing is disabled in Exhibition Mode. Sign in to manage the collection.", "warning");
    openSettingsModal();
    return;
  }

  DOM.watchForm.reset();
  DOM.watchId.value = "";
  editOriginal = null;
  DOM.watchSearchInput.value = "";
  DOM.autocompleteDropdown.style.display = "none";
  
  if (watchId) {
    // Edit Mode
    const watch = findWatch(watchId);
    if (!watch) {
      console.warn("openWatchModal: Watch not found with ID", watchId);
      return;
    }
    
    DOM.modalWatchTitle.textContent = "Edit Watch Specifications";
    DOM.watchId.value = watch.id;
    editOriginal = watch;
    DOM.watchBrand.value = watch.brand || "";
    DOM.watchModel.value = watch.model || "";
    DOM.watchRef.value = watch.ref || "";
    DOM.watchPrice.value = watch.price ?? "";
    DOM.watchDial.value = watch.dial || "";
    DOM.watchLug.value = watch.lug || "";
    DOM.watchMovement.value = watch.movement || "";
    DOM.watchStrap.value = watch.strap || "";
    DOM.watchImage.value = watch.image || "";
    DOM.watchStatus.value = watch.status || "wished";
    DOM.watchWebsite.value = watch.website || "";
    DOM.watchNotes.value = watch.notes || "";
    
    updateImagePreview(watch.image);
  } else {
    // Create Mode
    DOM.modalWatchTitle.textContent = "Add Dream Watch";
    updateImagePreview("");
  }
  
  openModal(DOM.modalWatch, DOM.watchSearchInput);
}

function handleSaveWatch(e) {
  e.preventDefault();
  if (!STATE.isOwner) {
    showToast("Exhibition Mode", "Saving changes is disabled in Exhibition Mode.", "error");
    return;
  }
  
  const idVal = DOM.watchId.value;
  const brand = DOM.watchBrand.value.trim();
  const model = DOM.watchModel.value.trim();
  const ref = DOM.watchRef.value.trim();
  const price = parseFloat(DOM.watchPrice.value) || 0;
  const dial = DOM.watchDial.value.trim();
  const lug = DOM.watchLug.value.trim();
  const movement = DOM.watchMovement.value.trim();
  const strap = DOM.watchStrap.value.trim();
  const image = DOM.watchImage.value.trim();
  const status = DOM.watchStatus.value;
  const website = DOM.watchWebsite.value.trim();
  const notes = DOM.watchNotes.value.trim();

  if (!brand || !model) {
    showToast("Validation Error", "Brand and Model Name are required.", "error");
    return;
  }

  const values = { brand, model, ref, price, dial, lug, movement, strap, image, status, website, notes };
  closeModal(DOM.modalWatch);

  if (idVal) {
    // Send only what changed, so an edit made meanwhile on another device is kept.
    const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== (editOriginal[key] ?? "")));
    if (Object.keys(changes).length === 0) return;
    confirmSave(updateDoc(grailRef(idVal), changes), "Watch Updated", `${brand} ${model} specifications saved.`);
  } else {
    const batch = writeBatch(db);
    batch.set(doc(grailsRef()), { ...values, createdAt: Date.now(), _deletedAt: null });
    confirmSave(batch.commit(), "Watch Added", `${brand} ${model} added to wishlist.`);
  }
}

function deleteWatch(watchId) {
  if (!STATE.isOwner) {
    showToast("Exhibition Mode", "Deleting watches is disabled in Exhibition Mode.", "error");
    return;
  }
  const watch = findWatch(watchId);
  if (!watch) return;
  if (!confirm(`Remove the ${watch.brand} ${watch.model} from your list? You can restore it later from Settings.`)) return;

  confirmSave(updateDoc(grailRef(watchId), { _deletedAt: serverTimestamp() }), "Watch Removed", "You can restore it from Settings.");
}

function restoreWatch(watchId) {
  confirmSave(updateDoc(grailRef(watchId), { _deletedAt: null }), "Watch Restored", "It is back in your collection.");
}

function purgeWatch(watchId) {
  const watch = STATE.deleted.find(w => w.id === watchId);
  if (!watch || !confirm(`Permanently delete the ${watch.brand} ${watch.model}? This cannot be undone.`)) return;
  const batch = writeBatch(db);
  batch.delete(grailRef(watchId));
  confirmSave(batch.commit(), "Watch Deleted", "It was permanently deleted.");
}

function renderTrash() {
  DOM.trashList.innerHTML = STATE.deleted.map(w => `
    <li>
      <span>${escapeHtml(w.brand)} ${escapeHtml(w.model)}</span>
      <button type="button" class="btn btn-outline" data-trash="restore" data-id="${escapeHtml(w.id)}">Restore</button>
      <button type="button" class="btn btn-danger-outline" data-trash="purge" data-id="${escapeHtml(w.id)}">Delete forever</button>
    </li>`).join("") || `<li class="form-tip">Nothing here.</li>`;
}

// Keeps the open details window in step with changes from other devices.
function refreshInspected() {
  if (!DOM.modalInspect.classList.contains("active")) return;
  if (findWatch(inspectedId)) inspectWatch(inspectedId);
  else closeModal(DOM.modalInspect);
}

function inspectWatch(watchId) {
  const watch = findWatch(watchId);
  if (!watch) {
    console.warn("inspectWatch: Watch not found with ID", watchId);
    return;
  }

  inspectedId = watchId;
  DOM.inspectBrand.textContent = watch.brand;
  DOM.inspectModel.textContent = watch.model;
  DOM.inspectRef.textContent = watch.ref ? `Ref. ${watch.ref}` : "No Reference Number";
  
  DOM.inspectImage.src = imageUrl(watch.image);
  DOM.inspectPrice.textContent = `$${formatCurrency(watch.price)}`;
  
  // Table specs
  DOM.inspectSpecBrand.textContent = watch.brand || "-";
  DOM.inspectSpecModel.textContent = watch.model || "-";
  DOM.inspectSpecRef.textContent = watch.ref || "-";
  DOM.inspectSpecDial.textContent = watch.dial || "-";
  DOM.inspectSpecLug.textContent = watch.lug || "-";
  DOM.inspectSpecMovement.textContent = watch.movement || "-";
  DOM.inspectSpecStrap.textContent = watch.strap || "-";
  DOM.inspectSpecStatus.textContent = watch.status === "acquired" ? "Acquired 🎉" : "Wishlist";
  
  const website = webUrl(watch.website);
  if (website) {
    const link = document.createElement("a");
    link.href = website;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "inspect-website-link";
    link.textContent = new URL(website).hostname.replace("www.", "");
    link.insertAdjacentHTML("beforeend", ` <i data-lucide="external-link" style="width:12px;height:12px;"></i>`);
    DOM.inspectSpecWebsite.replaceChildren(link);
  } else {
    DOM.inspectSpecWebsite.textContent = "-";
  }

  DOM.inspectNotes.textContent = watch.notes || "No journal entries written for this dream watch yet.";
  
  // Initialize lucide icons in the inspect panel
  createIcons();

  // Bind actions to buttons
  DOM.btnInspectEdit.onclick = () => {
    closeModal(DOM.modalInspect);
    openWatchModal(watch.id);
  };
  DOM.btnInspectDelete.onclick = () => {
    deleteWatch(watch.id);
  };

  openModal(DOM.modalInspect);
}

function loadDemoCollection() {
  if (!confirm("This will add 9 iconic timepieces to your wishlist. Proceed?")) return;
  importWatches(CURATED_CATALOG);
}

// 11. Modal Setup & Event Listeners
function setupEventListeners() {
  // Modal triggers
  DOM.btnAddWatch.onclick = () => openWatchModal();
  DOM.btnEmptyAdd.onclick = () => openWatchModal();
  DOM.btnLoadDemo.onclick = loadDemoCollection;
  DOM.btnSettings.onclick = openSettingsModal;
  document.getElementById("btn-admin-login").onclick = openSettingsModal;
  
  // Close Modals
  DOM.btnCancelWatch.onclick = () => closeModal(DOM.modalWatch);
  DOM.btnCloseWatchModal.onclick = () => closeModal(DOM.modalWatch);
  DOM.btnCloseSettingsModal.onclick = () => closeModal(DOM.modalSettings);
  DOM.btnCloseInspect.onclick = () => closeModal(DOM.modalInspect);
  
  // Backdrop click closes
  [DOM.modalWatch, DOM.modalSettings, DOM.modalInspect].forEach(modal => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  document.addEventListener("keydown", handleEscape);

  // Watch Form save
  DOM.watchForm.onsubmit = handleSaveWatch;
  
  // Autocomplete Search keyups
  DOM.watchSearchInput.addEventListener("input", handleWatchSearchInput);
  DOM.watchSearchInput.addEventListener("focus", handleWatchSearchInput);
  
  // Auto update image preview when URL changes
  DOM.watchImage.addEventListener("input", (e) => {
    updateImagePreview(e.target.value.trim());
  });

  // Photos that fail to load get a placeholder. "error" does not bubble, hence the capture.
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (img.tagName !== "IMG" || img === DOM.imagePreview || !img.src || img.src === NO_IMAGE) return;
    const { src } = img;
    window.caches?.open("grail-photos").then(cache => cache.delete(src)).catch(() => {}); // retry it next time
    img.src = NO_IMAGE;
  }, true);

  // Account
  DOM.signInForm.onsubmit = handleSignIn;
  DOM.btnResetPassword.onclick = handleResetPassword;
  DOM.btnSignOut.onclick = () => signOut(auth);

  // Import, export and recently deleted
  DOM.btnImportGist.onclick = importFromGist;
  DOM.btnImportDevice.onclick = importFromDevice;
  DOM.importJsonFile.onchange = importBackup;
  DOM.btnExportJson.onclick = exportBackup;
  DOM.trashList.onclick = (e) => {
    const btn = e.target.closest("[data-trash]");
    if (!btn) return;
    if (btn.dataset.trash === "restore") restoreWatch(btn.dataset.id);
    else purgeWatch(btn.dataset.id);
  };

  DOM.btnToggleDebug.onclick = () => {
    const viewer = document.getElementById("debug-log-viewer");
    if (viewer) {
      const isHidden = viewer.style.display === "none";
      viewer.style.display = isHidden ? "block" : "none";
      if (isHidden) {
        viewer.textContent = DEBUG_LOGS.join('\n') || "No logs captured yet.";
        setTimeout(() => { viewer.scrollTop = viewer.scrollHeight; }, 10);
      }
      DOM.btnToggleDebug.innerHTML = isHidden 
        ? `<i data-lucide="terminal"></i> Hide Debug Logs`
        : `<i data-lucide="terminal"></i> Show Debug Logs`;
      createIcons();
    }
  };

  // Filtering / Sorting Inputs
  DOM.searchFilter.addEventListener("input", renderWatches);
  DOM.sortBy.onchange = renderWatches;
  
  [[DOM.viewGrid, "grid"], [DOM.viewList, "list"]].forEach(([button, mode]) => {
    button.onclick = () => {
      applyViewMode(mode);
      localStorage.setItem(VIEW_MODE_KEY, mode);
      renderWatches();
    };
  });

  // Sent by sw.js once a new version is on this device
  navigator.serviceWorker?.addEventListener("message", (e) => {
    if (e.data === "updated") showToast("New Version Ready", "Reload the page to use it.", "info");
  });
}

function openSettingsModal() {
  showSignInMessage("");
  const old = readOldState();
  DOM.importGistId.value = old?.settings?.gistId || OLD_GIST_ID;
  // Watches without an ID are the untouched demo catalog, not something the owner added.
  const count = (old?.watches || []).filter(w => w.id).length;
  DOM.btnImportDevice.hidden = DOM.importDeviceInfo.hidden = count === 0;
  DOM.importDeviceInfo.textContent = `The old version left ${count} watches in this browser, last changed ${new Date(old?.lastUpdated || 0).toLocaleString()}.`;
  openModal(DOM.modalSettings);
}

let modalOpener = null; // where focus returns once the window closes

function openModal(modalElement, focusTarget = modalElement.querySelector(".modal-container")) {
  if (modalElement.classList.contains("active")) return; // only its contents were refreshed
  modalOpener = { element: document.activeElement, card: cardButton(document.activeElement) };
  modalElement.classList.add("active");
  DOM.appLayout.inert = true; // keeps Tab and screen readers inside the window
  focusTarget.focus();
}

function closeModal(modalElement) {
  if (!modalElement.classList.contains("active")) return;
  modalElement.classList.remove("active");
  DOM.appLayout.inert = false;
  if (modalOpener?.element?.isConnected) modalOpener.element.focus();
  else focusCardButton(modalOpener?.card);
  modalOpener = null;
}

function handleEscape(e) {
  if (e.key !== "Escape") return;
  if (DOM.autocompleteDropdown.style.display === "block") {
    DOM.autocompleteDropdown.style.display = "none";
    DOM.watchSearchInput.focus();
    return;
  }
  const open = document.querySelector(".modal-backdrop.active");
  if (open) closeModal(open);
}

// 12. Helper Utilities
function updateImagePreview(url) {
  if (imageUrl(url) !== NO_IMAGE) {
    DOM.imagePreview.src = imageUrl(url);
    DOM.imagePreview.style.display = "block";
    DOM.imagePreviewContainer.querySelector(".no-preview-placeholder").style.display = "none";
  } else {
    DOM.imagePreview.removeAttribute("src");
    DOM.imagePreview.style.display = "none";
    DOM.imagePreviewContainer.querySelector(".no-preview-placeholder").style.display = "flex";
  }
}

function formatCurrency(num) {
  return (parseFloat(num) || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function escapeHtml(unsafe) {
  return String(unsafe ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Only web addresses may become links, so "javascript:" and the like are never clickable.
function webUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch (e) {
    return "";
  }
}

function imageUrl(value) {
  return webUrl(value) || (/^data:image\//i.test(value) ? value : NO_IMAGE);
}

// 13. Backup Export & Imports
function exportBackup() {
  const payload = {
    watches: STATE.watches.map(({ _deletedAt, ...watch }) => watch),
    lastUpdated: Date.now(),
    version: "2.0"
  };
  
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `grail_tracker_backup_${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("Backup Created", "Wishlist JSON downloaded.", "success");
}

// Turns any older or hand-edited record into a clean document.
function cleanWatch(raw) {
  const watch = Object.fromEntries(TEXT_FIELDS.map(key => [key, String(raw[key] ?? "").trim()]));
  watch.status = watch.status === "acquired" ? "acquired" : "wished";
  watch.price = parseFloat(raw.price) || 0;
  if (Number.isFinite(raw.priority)) watch.priority = raw.priority;
  // Older versions used the creation time as the ID.
  watch.createdAt = Number(raw.createdAt) || (Number(raw.id) > 1e12 ? Number(raw.id) : Date.now());
  watch._deletedAt = null;
  return watch;
}

// The same watch always gets the same document ID, so importing twice never makes duplicates.
function importId(raw) {
  const id = raw.id ? String(raw.id) : `${raw.brand}-${raw.model}-${raw.ref || ""}`.toLowerCase();
  return id.replace(/[^A-Za-z0-9-]+/g, "_").slice(0, 200);
}

// Adds watches that are not in the database yet. Never changes or removes existing ones.
async function importWatches(list) {
  if (!STATE.isOwner) return showToast("Exhibition Mode", "Sign in to import watches.", "error");
  if (!STATE.fromServer) return showToast("Not Connected", "Importing needs a connection to the database. Try again in a moment.", "error");

  const known = new Set([...STATE.watches, ...STATE.deleted].map(w => w.id));
  const added = new Map();
  let skipped = 0;
  let invalid = 0;
  list.forEach(raw => {
    if (!raw || !raw.brand || !raw.model) return invalid++;
    const id = importId(raw);
    if (known.has(id) || added.has(id)) return skipped++;
    added.set(id, cleanWatch(raw));
  });

  const notes = [];
  if (skipped) notes.push(`${skipped} already there (or recently deleted), left unchanged.`);
  if (invalid) notes.push(`${invalid} skipped without a brand or model.`);
  if (added.size === 0) return showToast("Nothing New to Import", notes.join(" ") || "The list is empty.", "info");

  const entries = [...added];
  const writes = [];
  for (let i = 0; i < entries.length; i += 400) { // Firestore allows 500 writes per batch
    const batch = writeBatch(db);
    entries.slice(i, i + 400).forEach(([id, watch]) => batch.set(grailRef(id), watch));
    writes.push(batch.commit());
  }
  await confirmSave(Promise.all(writes), "Import Complete", [`${added.size} watches added.`, ...notes].join(" "));
}

async function importFromGist() {
  // Accepts a bare ID or the Gist's web address.
  const gistId = DOM.importGistId.value.trim().split(/[?#]/)[0].split("/").filter(Boolean).pop() || "";
  if (!/^[0-9a-f]+$/i.test(gistId)) return showToast("Import Failed", "Enter a valid Gist ID.", "error");

  DOM.btnImportGist.disabled = true;
  try {
    const response = await fetch(`https://api.github.com/gists/${gistId}`, { headers: { Accept: "application/vnd.github+json" } });
    if (response.status === 404) throw new Error("No Gist with that ID was found.");
    if (!response.ok) throw new Error(`GitHub returned status ${response.status}. Try again later.`);
    const file = (await response.json()).files?.[OLD_GIST_FILE];
    if (!file) throw new Error("That Gist has no Grail Tracker data.");
    const content = file.truncated ? await (await fetch(file.raw_url)).text() : file.content;
    await importWatches(watchList(JSON.parse(content)));
  } catch (err) {
    console.error(err);
    showToast("Import Failed", err.message, "error");
  } finally {
    DOM.btnImportGist.disabled = false;
  }
}

function importFromDevice() {
  importWatches((readOldState()?.watches || []).filter(w => w.id));
}

async function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    await importWatches(watchList(JSON.parse(await file.text())));
  } catch (err) {
    console.error(err);
    showToast("Import Failed", "Invalid JSON backup format.", "error");
  } finally {
    e.target.value = ""; // allow choosing the same file again
  }
}

function watchList(data) {
  if (!Array.isArray(data?.watches)) throw new Error("No list of watches was found.");
  return data.watches;
}

// 14. Toast Notification UI Logic
function showToast(title, message, type = "info") {
  const id = "toast_" + Date.now() + Math.random().toString(36).substring(2, 7);
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.id = id;

  let iconName = "info";
  if (type === "success") iconName = "check-circle";
  else if (type === "error") iconName = "alert-circle";
  else if (type === "loading") iconName = "loader";
  else if (type === "warning") iconName = "alert-triangle";

  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <div class="toast-content">
      <span class="toast-title">${escapeHtml(title)}</span>
      <span class="toast-message">${escapeHtml(message)}</span>
    </div>
    ${type !== "loading" ? '<div class="toast-progress"></div>' : ""}
  `;

  DOM.toastContainer.appendChild(toast);
  createIcons();

  // Auto remove toast (except loading types which must be dismissed programmatically)
  if (type !== "loading") {
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  }

  return id;
}

function dismissToast(id) {
  const toast = document.getElementById(id);
  if (toast) {
    toast.classList.add("removing");
    toast.addEventListener("animationend", (e) => {
      if (e.animationName === "slide-out-toast") {
        toast.remove();
      }
    });
  }
}
