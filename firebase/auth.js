// firebase/auth.js
import { getFirebase } from './firebase-config.js';

// FIX: removed seeded demo admin accounts with plain-text password "password123".
const MOCK_USERS_KEY = 'mc_mock_users';
const CURRENT_USER_KEY = 'mc_current_user';

// Clean up legacy demo data from browsers that previously visited the login page.
try { localStorage.removeItem(MOCK_USERS_KEY); } catch (e) {}

// Get the user record from Firestore by uid
async function getUserProfile(uid, dbInstance) {
  try {
    const { doc, getDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
    const userSnap = await getDoc(doc(dbInstance, 'users', uid));
    if (userSnap.exists()) {
      const data = userSnap.data();
      return {
        uid,
        ...data,
        name: data.name || data.email || 'Admin'
      };
    }
  } catch (e) {
    console.error("Error fetching user profile:", e);
  }
  return null;
}

// Log in user
export async function loginUser(email, password) {
  const { auth, db, useMock } = await getFirebase();
  if (useMock || !auth) {
    throw new Error("Login is unavailable: Firebase is not configured.");
  }

  const { signInWithEmailAndPassword, signOut } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
  let userCredential;
  try {
    userCredential = await signInWithEmailAndPassword(auth, email, password);
  } catch (e) {
    // Do not reveal whether the email exists.
    throw new Error("Invalid email or password.");
  }

  const profile = await getUserProfile(userCredential.user.uid, db);
  if (!profile) {
    await signOut(auth);
    throw new Error("This account has no admin access.");
  }
  if (profile.status !== 'active') {
    await signOut(auth);
    throw new Error("Your account is deactivated.");
  }
  return profile;
}

// Log out user
export async function logoutUser() {
  const { auth } = await getFirebase();
  try { localStorage.removeItem(CURRENT_USER_KEY); } catch (e) {}
  if (!auth) return true;
  const { signOut } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
  await signOut(auth);
  return true;
}

// Get current logged-in user profile (unsubscribes immediately after first auth state resolution)
export async function getCurrentUser() {
  const { auth, db } = await getFirebase();
  if (!auth) return null;
  return new Promise((resolve) => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      unsubscribe();
      if (!user) return resolve(null);
      const profile = await getUserProfile(user.uid, db);
      resolve(profile && profile.status === 'active' ? profile : null);
    });
  });
}

// Check role authorization helper (UI guard; server enforcement is in firestore.rules)
export async function checkRole(requiredRoles) {
  const user = await getCurrentUser();
  if (!user) return false;
  return requiredRoles.includes(user.role);
}
