import { initializeApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCFu2A9LvGbx-mYhFZXREZQ_ohHN29eEB8",
  authDomain: "inspired-verve-515700-q9.firebaseapp.com",
  projectId: "inspired-verve-515700-q9",
  storageBucket: "inspired-verve-515700-q9.firebasestorage.app",
  messagingSenderId: "864468460362",
  appId: "1:864468460362:web:35c968482c9b916f8f97b3",
  measurementId: "G-1KY7SRSNSV"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export const ADMIN_EMAIL = "abishaqdaf@gmail.com";

export async function checkUserApproval(user: User): Promise<{ status: string; role: string }> {
  if (!user || !user.email) return { status: 'MENUNGGU', role: 'Guru' };
  const emailLower = user.email.toLowerCase();
  if (emailLower === ADMIN_EMAIL.toLowerCase()) {
    return { status: 'AKTIF', role: 'Admin Utama' };
  }
  
  const docRef = doc(db, 'user_approvals', user.uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data();
    return { status: data.status || 'MENUNGGU', role: data.role || 'Guru' };
  } else {
    // Create initial pending approval request
    await setDoc(docRef, {
      id: user.uid,
      email: emailLower,
      name: user.displayName || user.email || 'Guru',
      photoURL: user.photoURL || '',
      role: 'Guru',
      status: 'MENUNGGU',
      requestedAt: Date.now()
    });
    return { status: 'MENUNGGU', role: 'Guru' };
  }
}

export {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  collection,
  doc,
  getDoc,
  setDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy
};
