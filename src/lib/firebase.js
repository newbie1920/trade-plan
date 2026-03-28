import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyD5DDvo3DN0momWwDOX49Qr8bLz31-Ld58",
    authDomain: "trading-journal-9fa47.firebaseapp.com",
    projectId: "trading-journal-9fa47",
    storageBucket: "trading-journal-9fa47.firebasestorage.app",
    messagingSenderId: "570596856732",
    appId: "1:570596856732:web:41f0511a31dc9e1e832e59",
    measurementId: "G-1EJBP18WDD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);
export const db = getFirestore(app);
export const auth = getAuth(app);
import { GoogleAuthProvider } from "firebase/auth";
export const googleProvider = new GoogleAuthProvider();
