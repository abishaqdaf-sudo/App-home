import {initializeApp} from 'firebase/app';
import {getAuth, GoogleAuthProvider} from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';
import cfg from '../firebase-applet-config.json';
export const app=initializeApp(cfg);
export const auth=getAuth(app);
export const googleProvider=new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt:'select_account'});
export const db=getFirestore(app);