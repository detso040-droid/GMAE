import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBTrwQjG5BgV7aoNN1TqGLwi0OuL5JNJGg",
  authDomain: "gen-lang-client-0411986470.firebaseapp.com",
  projectId: "gen-lang-client-0411986470",
  storageBucket: "gen-lang-client-0411986470.firebasestorage.app",
  messagingSenderId: "778683986546",
  appId: "1:778683986546:web:2e83e9e12fdb5e02f088eb"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-b4f0ae93-b8c8-4e04-ae30-3d3d163417f2");
