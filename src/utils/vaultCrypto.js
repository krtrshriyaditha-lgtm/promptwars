/**
 * Client-side AES-GCM 256-bit encryption for the Family Safe-Word Vault.
 * Uses a non-extractable CryptoKey stored in IndexedDB so raw key bytes
 * cannot be read out, while localStorage only holds { iv, ciphertext }.
 */

const DB_NAME = 'kinshield-keystore';
const STORE_NAME = 'keys';
const KEY_ID = 'vault-aes-key';

function openKeyDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getStoredKey(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(KEY_ID);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function putStoredKey(db, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).put(key, KEY_ID);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function getOrCreateVaultKey() {
  const db = await openKeyDb();
  try {
    let key = await getStoredKey(db);
    if (!key) {
      key = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        false, // non-extractable
        ['encrypt', 'decrypt']
      );
      await putStoredKey(db, key);
    }
    return key;
  } finally {
    db.close();
  }
}

function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function isWebCryptoSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.crypto?.subtle) &&
    typeof indexedDB !== 'undefined'
  );
}

export async function saveEncryptedVault(storageKey, data) {
  if (!isWebCryptoSupported()) {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return false;
  }

  const key = await getOrCreateVaultKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  const payload = {
    v: 1,
    alg: 'AES-GCM-256',
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(cipherBuffer)),
  };
  localStorage.setItem(storageKey, JSON.stringify(payload));
  return true;
}

export async function loadEncryptedVault(storageKey, fallbackData) {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return fallbackData;

  const parsed = JSON.parse(raw);

  // Seamless migration if legacy plain-array data exists
  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (parsed?.v === 1 && parsed.iv && parsed.data && isWebCryptoSupported()) {
    const key = await getOrCreateVaultKey();
    const iv = fromBase64(parsed.iv);
    const cipherBytes = fromBase64(parsed.data);
    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipherBytes
    );
    const decoded = new TextDecoder().decode(plainBuffer);
    return JSON.parse(decoded);
  }

  return fallbackData;
}
