import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: 'AIzaSyBGY-fnpPXWQwGn2hxuUtwDg7X77HX4scE',
  authDomain: 'one-tap-9d82b.firebaseapp.com',
  projectId: 'one-tap-9d82b',
  storageBucket: 'one-tap-9d82b.firebasestorage.app',
  messagingSenderId: '663841939136',
  appId: '1:663841939136:web:7dc565d43c0bda2765d725',
  measurementId: 'G-6RQBS302S5',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Analytics is optional and safe to initialize conditionally
let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app);
}

export { analytics };
