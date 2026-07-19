import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCoymgootmVs-h04n9zvx_K6BoxkX7yqyo",
  authDomain: "multimovies-9ec6b.firebaseapp.com",
  projectId: "multimovies-9ec6b",
  messagingSenderId: "1030525257390",
  appId: "1:1030525257390:web:3c166ba889750aa6820f3f"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;