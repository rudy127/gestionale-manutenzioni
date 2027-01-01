"use client";

import { useState, useEffect } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";

import OperationalDashboard from "./components/OperationalDashboard";

const firebaseConfig = {
  apiKey: "AIzaSyDnduh9NKI2AqTn4rFC0kKTsIGCm6Ip7SY",
  authDomain: "gestionale-rudy.firebaseapp.com",
  projectId: "gestionale-rudy",
  storageBucket: "gestionale-rudy.firebasestorage.app",
  messagingSenderId: "679882450882",
  appId: "1:679882450882:web:85857ff10ae54794a5585b",
};

const app =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app);

const auth = getAuth(app);

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading,setLoading]=useState(true), [email,setEmail]=useState(""), [password,setPassword]=useState("");
  const [error,setError]=useState(""), [busy,setBusy]=useState(false);
  useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setLoading(false);}),[]);
  async function login(e:React.FormEvent){
    e.preventDefault();setError("");setBusy(true);
    try{await signInWithEmailAndPassword(auth,email.trim(),password);setPassword("");}
    catch{setError("Accesso non riuscito. Verifica email e password del gestionale.");}
    finally{setBusy(false);}
  }
  if(loading) return <div className="min-h-screen grid place-items-center bg-slate-100 text-slate-700">Caricamento…</div>;
  if(!user) return <main className="min-h-screen bg-[#142c43] px-4 py-10 grid place-items-center font-sans"><form onSubmit={login} className="w-full max-w-md space-y-5 rounded-3xl bg-white p-8 text-slate-900 shadow-xl">
    <div className="flex items-center gap-3"><img src="/rudy-icon-192.png" alt="RS Impianti" className="h-14 w-14 rounded-xl object-contain"/><div><h1 className="text-xl font-bold">RS Impianti · Gestionale</h1><p className="text-sm text-slate-500">Sara 2.0</p></div></div>
    <label className="block text-sm font-semibold">Email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3"/></label>
    <label className="block text-sm font-semibold">Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3"/></label>
    {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}
    <button disabled={busy} className="w-full rounded-xl bg-[#173b5b] px-4 py-3 font-bold text-white disabled:opacity-50">{busy?"Accesso…":"Accedi"}</button>
  </form></main>;
  return <OperationalDashboard key={user.uid} user={user} logout={()=>signOut(auth)}/>;
}
