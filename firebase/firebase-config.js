// firebase-config.js
// Firebase Web SDK configuration

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBDNBPnPhZDgLvjzOJ3xQw7EzMKuuso1vw",
  authDomain: "medicine-courier-pro.firebaseapp.com",
  projectId: "medicine-courier-pro",
  storageBucket: "medicine-courier-pro.firebasestorage.app",
  messagingSenderId: "758514788019",
  appId: "1:758514788019:web:c78170b45caf3f6d5532c6",
  measurementId: "G-8CGQBW7XNK"
};

// Check if credentials are placeholders
const isMock = !firebaseConfig.apiKey || firebaseConfig.apiKey.includes("YOUR_API_KEY");

let app = null, auth = null, db = null, storage = null;
let useMock = isMock;

// Initialize directly and synchronously for lightning speed
if (!useMock) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
  } catch (error) {
    console.warn("Failed to initialize Firebase SDK. Falling back to Mock LocalStorage mode.", error);
    useMock = true;
  }
}

export async function getFirebase() {
  return { auth, db, storage, useMock };
}

export { useMock };
