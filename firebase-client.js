import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  writeBatch
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const LOCAL_KEY = 'shoppilot_v1';
const LOCAL_USER_KEY = 'shoppilot_uid';
const PENDING_KEY = 'shoppilot_sync_pending';
const COLLECTIONS = ['products', 'customers', 'sales'];
const authScreen = document.querySelector('#authScreen');
const appShell = document.querySelector('#appShell');
const authMessage = document.querySelector('#authMessage');
const signInButton = document.querySelector('#googleSignInBtn');
const signOutButton = document.querySelector('#signOutBtn');
const accountEmail = document.querySelector('#accountEmail');
let appStarted = false;
let currentUser = null;
let db;
let latestQueuedWrite = 0;
let cloudIds = Object.fromEntries(COLLECTIONS.map(name => [name, new Set()]));
let writeQueue = Promise.resolve();

function showMessage(message) {
  authMessage.textContent = message;
}

function isConfigured() {
  return firebaseConfig.apiKey !== 'YOUR_API_KEY'
    && firebaseConfig.projectId !== 'YOUR_PROJECT_ID'
    && firebaseConfig.appId !== 'YOUR_APP_ID';
}

function readLocalData() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
  } catch (error) {
    console.error('Unable to read existing ShopPilot browser data.', error);
    return null;
  }
}

function hasShopData(data) {
  return Boolean(data && (
    (data.products && data.products.length)
    || (data.customers && data.customers.length)
    || (data.sales && data.sales.length)
  ));
}

async function loadCloudData(user) {
  const result = { products: [], customers: [], sales: [], shopName: 'My Store' };
  let hasCloudData = false;

  for (const name of COLLECTIONS) {
    const snapshot = await getDocs(collection(db, 'users', user.uid, name));
    cloudIds[name] = new Set(snapshot.docs.map(item => item.id));
    result[name] = snapshot.docs.map(item => item.data());
    hasCloudData = hasCloudData || !snapshot.empty;
  }

  const settings = await getDoc(doc(db, 'users', user.uid, 'settings', 'shop'));
  if (settings.exists()) {
    result.shopName = settings.data().shopName || 'My Store';
    hasCloudData = true;
  }
  return { data: result, hasCloudData };
}

async function writeCloudData(user, data) {
  const operations = [];
  for (const name of COLLECTIONS) {
    const records = Array.isArray(data[name]) ? data[name] : [];
    const currentIds = new Set(records.map(record => String(record.id)));
    records.forEach(record => {
      operations.push({
        type: 'set',
        ref: doc(db, 'users', user.uid, name, String(record.id)),
        data: record
      });
    });
    cloudIds[name].forEach(id => {
      if (!currentIds.has(id)) {
        operations.push({ type: 'delete', ref: doc(db, 'users', user.uid, name, id) });
      }
    });
  }
  operations.push({
    type: 'set',
    ref: doc(db, 'users', user.uid, 'settings', 'shop'),
    data: { shopName: data.shopName || 'My Store' }
  });

  for (let offset = 0; offset < operations.length; offset += 450) {
    const batch = writeBatch(db);
    operations.slice(offset, offset + 450).forEach(operation => {
      if (operation.type === 'delete') batch.delete(operation.ref);
      else batch.set(operation.ref, operation.data);
    });
    await batch.commit();
  }

  COLLECTIONS.forEach(name => {
    cloudIds[name] = new Set((data[name] || []).map(record => String(record.id)));
  });
}

function queueCloudSave(data) {
  const snapshot = JSON.parse(JSON.stringify(data));
  const writeVersion = ++latestQueuedWrite;
  localStorage.setItem(PENDING_KEY, 'true');
  writeQueue = writeQueue
    .catch(() => {})
    .then(async () => {
      await writeCloudData(currentUser, snapshot);
      if (writeVersion === latestQueuedWrite) localStorage.removeItem(PENDING_KEY);
    })
    .catch(error => {
      console.error('Unable to sync ShopPilot data to Firestore.', error);
      const toast = document.querySelector('#toast');
      if (toast) {
        toast.textContent = 'Cloud sync failed. Your changes remain on this device.';
        toast.classList.add('show');
      }
    });
}

async function startShop(user) {
  showMessage('Loading your shop data…');
  const { data: cloudData, hasCloudData } = await loadCloudData(user);
  const localUserId = localStorage.getItem(LOCAL_USER_KEY);
  const localData = !localUserId || localUserId === user.uid ? readLocalData() : null;
  let shopData = cloudData;

  if (localUserId && localUserId !== user.uid) {
    localStorage.removeItem(PENDING_KEY);
  }
  if (localStorage.getItem(PENDING_KEY) === 'true' && localData) {
    shopData = localData;
    await writeCloudData(user, shopData);
    localStorage.removeItem(PENDING_KEY);
  } else if (!hasCloudData && hasShopData(localData)) {
    shopData = localData;
    await writeCloudData(user, shopData);
  }

  localStorage.setItem(LOCAL_KEY, JSON.stringify(shopData));
  localStorage.setItem(LOCAL_USER_KEY, user.uid);
  currentUser = user;
  accountEmail.textContent = user.email || 'Google account';

  if (!appStarted) {
    appStarted = true;
    const script = document.createElement('script');
    script.src = './app.js';
    script.onload = () => queueCloudSave(readLocalData());
    script.onerror = () => showMessage('Could not load the shop app. Refresh the page and try again.');
    document.body.appendChild(script);
  } else {
    window.location.reload();
  }

  authScreen.hidden = true;
  appShell.hidden = false;
}

if (!isConfigured()) {
  showMessage('First, add your Firebase web app settings in firebase-config.js using the Firebase + Netlify steps in README.md.');
  signInButton.disabled = true;
} else {
  const firebaseApp = initializeApp(firebaseConfig);
  const auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
  const provider = new GoogleAuthProvider();

  signInButton.addEventListener('click', async () => {
    signInButton.disabled = true;
    showMessage('Opening Google sign-in…');
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Google sign-in failed.', error);
      showMessage(`Sign-in failed: ${error.message}`);
    } finally {
      signInButton.disabled = false;
    }
  });

  signOutButton.addEventListener('click', async () => {
    signOutButton.disabled = true;
    try {
      await signOut(auth);
      window.location.reload();
    } catch (error) {
      console.error('Sign-out failed.', error);
      signOutButton.disabled = false;
      showMessage(`Sign-out failed: ${error.message}`);
    }
  });

  window.addEventListener('shoppilot:db-changed', event => {
    if (currentUser) queueCloudSave(event.detail.db);
  });

  onAuthStateChanged(auth, user => {
    if (!user) {
      currentUser = null;
      appShell.hidden = true;
      authScreen.hidden = false;
      showMessage('Use your Google account to securely access and sync your shop data.');
      return;
    }
    startShop(user).catch(error => {
      console.error('Unable to load ShopPilot cloud data.', error);
      currentUser = null;
      appShell.hidden = true;
      authScreen.hidden = false;
      showMessage(`Could not load your shop data: ${error.message}`);
    });
  });
}
