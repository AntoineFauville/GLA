// Firebase: accounts (Google or email + password) and one Firestore document per person,
// users/{uid} = { state: "<progress as JSON>", updatedAt }.
// app.js loads this file on demand and owns the merge logic; the app still works without it.
const SDK = "https://www.gstatic.com/firebasejs/13.5.0/";
const [{ initializeApp }, A, F] = await Promise.all([
  import(SDK + "firebase-app.js"),
  import(SDK + "firebase-auth.js"),
  import(SDK + "firebase-firestore.js"),
]);

export function start(config, { onUser, onRemote, onError }) {
  const app = initializeApp(config);
  const auth = A.getAuth(app), db = F.getFirestore(app);
  const userDoc = (uid) => F.doc(db, "users", uid);

  let stopWatching = null;
  A.onAuthStateChanged(auth, (u) => {
    if (stopWatching) { stopWatching(); stopWatching = null; }
    onUser(u ? { uid: u.uid, email: u.email || "", name: u.displayName || "" } : null);
    // Live updates: progress made on another device shows up here without reloading.
    if (u) stopWatching = F.onSnapshot(userDoc(u.uid),
      (snap) => { if (!snap.metadata.hasPendingWrites) onRemote(u.uid, snap.exists() ? snap.get("state") : null); },
      (err) => onError(err));
  });

  return {
    google: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    signIn: (email, pw) => A.signInWithEmailAndPassword(auth, email, pw),
    signUp: (email, pw) => A.createUserWithEmailAndPassword(auth, email, pw),
    resetPassword: (email, lang) => { auth.languageCode = lang; return A.sendPasswordResetEmail(auth, email); },
    signOut: () => A.signOut(auth),
    // Atomically: read the stored copy, let `merge` combine it with this device's progress
    // (it returns the combined JSON), and write that back if it differs.
    sync: (uid, merge) => F.runTransaction(db, async (tx) => {
      const ref = userDoc(uid), snap = await tx.get(ref);
      const remote = snap.exists() ? snap.get("state") : null;
      const out = merge(remote);
      if (out !== remote) tx.set(ref, { state: out, updatedAt: F.serverTimestamp() });
    }),
  };
}
