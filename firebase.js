
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD9OnROLgfr19Z4BxnJBFY6jNrNkBzvwnQ",
  authDomain: "star-cable-network-ott.firebaseapp.com",
  projectId: "star-cable-network-ott",
  storageBucket: "star-cable-network-ott.firebasestorage.app",
  messagingSenderId: "682030983628",
  appId: "1:682030983628:web:17684cf2a190b9ec421569",
  measurementId: "G-2BDJ8LFQGP"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
