"use client";
import {useEffect,useState} from "react";
import {collection,onSnapshot,query,orderBy,limit,doc,updateDoc,addDoc,type Timestamp} from "firebase/firestore";
import type {User} from "firebase/auth";
import {db} from "../page";
import ClientDetail from "./ClientDetail";
import Calendar from "./Calendar";
import Agenda from "./Agenda";
import Queue from "./Queue";

type Section="Panoramica"|"Richieste Sara"|"Clienti"|"Agenda"|"Calendario"|"Scadenze";
type Client={id:string;name:string;phone:string;email?:string;address?:string;job?:string;maintenanceDate?:string};
type Call={id:string;callerPhone:string;summary:string;receivedAt?:Timestamp;status:string};
const sections:Section[]=["Panoramica","Richieste Sara","Clienti","Agenda","Calendario","Scadenze"];
const icons:Record<Section,string>={"Panoramica":"◫","Richieste Sara":"☎","Clienti":"◉","Agenda":"▤","Calendario":"▦","Scadenze":"◷"};
const statuses=["Da richiamare","In lavorazione","Completata"];
const norm=(value:string)=>{const s=(value||"").replace(/[^0-9+]/g,"").replace(/^00/,"+");return s.startsWith("+39")?s.slice(3):s;};
const valid=(s:string)=>/^\+?[0-9]{6,15}$/.test(s.replace(/[\s()-]/g,""));
const days=(s?:string)=>s&&Number.isFinite(Date.parse(s))?Math.ceil((Date.parse(s)-Date.now())/86400000):null;
const fmt=(s?:string)=>s&&Number.isFinite(Date.parse(s))?new Date(s).toLocaleDateString("it-IT"):"Non programmata";
const callDate=(c:Call)=>c.receivedAt?.toDate?.().toLocaleString("it-IT",{timeZone:"Europe/Rome"})||"Data non disponibile";
const empty={name:"",phone:"",email:"",address:"",job:"",maintenanceDate:""};
export default function OperationalDashboard({user,logout}:{user:User;logout:()=>void|Promise<void>}) {
 const [section,setSection]=useState<Section>("Panoramica"), [detail,setDetail]=useState<string|null>(null),[queueFilter,setQueueFilter]=useState("all");
 const [clients,setClients]=useState<Client[]>([]),[calls,setCalls]=useState<Call[]>([]),[clientReady,setClientReady]=useState(false),[callReady,setCallReady]=useState(false);
 const [clientError,setClientError]=useState(""),[callError,setCallError]=useState(""),[notice,setNotice]=useState(""),[search,setSearch]=useState(""),[filter,setFilter]=useState("Tutte");
 const [form,setForm]=useState(empty),[showForm,setShowForm]=useState(false),[sourceSummary,setSourceSummary]=useState(""),[saving,setSaving]=useState(false),[busy,setBusy]=useState("");
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search),hash=new URLSearchParams(window.location.hash.slice(1));const phone=hash.get("phone")||params.get("phone");
  if(phone){setForm({...empty,phone});setShowForm(true);setSection("Clienti");}
  else if(params.get("view")==="chiamate")setSection("Richieste Sara");
 },[]);
 useEffect(()=>{
   const uc=onSnapshot(collection(db,"clients"),snap=>{setClients(snap.docs.map(d=>({...d.data(),id:d.id} as Client)));setClientReady(true);setClientError("");},()=>{setClientReady(false);setClientError("Non riesco a leggere l’anagrafica: verifica accesso e connessione.");});
   const us=onSnapshot(query(collection(db,"sara_calls"),orderBy("receivedAt","desc"),limit(100)),snap=>{setCalls(snap.docs.map(d=>({...d.data(),id:d.id} as Call)));setCallReady(true);setCallError("");},()=>{setCallReady(false);setCallError("Non riesco a leggere le chiamate: verifica accesso e connessione.");});
   return()=>{uc();us();};
 },[user.uid]);
 function go(s:Section){setSection(s);setDetail(null);setSearch("");setNotice("");if(s==="Richieste Sara")setFilter("Tutte");}
 function openClient(id:string){setDetail(id);setSection("Clienti");setNotice("");}
 const match=(phone:string)=>{const n=norm(phone);return n.length>=6?clients.filter(c=>norm(c.phone)===n):[];};
 function newClient(c?:Call){go("Clienti");setForm({...empty,phone:c?.callerPhone||""});setSourceSummary(c?.summary||"");setShowForm(true);}
 async function save(e:React.FormEvent){
   e.preventDefault();if(!clientReady||saving||!form.name.trim())return;
   const existing=match(form.phone);if(existing.length){setNotice("Numero già presente in anagrafica. Apri la scheda esistente invece di crearne un’altra.");return;}
   setSaving(true);setNotice("");
   try{await addDoc(collection(db,"clients"),{name:form.name.trim(),phone:form.phone.trim(),email:form.email.trim(),address:form.address.trim(),job:form.job.trim(),maintenanceDate:form.maintenanceDate,history:[]});setForm(empty);setSourceSummary("");setShowForm(false);setNotice("Cliente salvato nell’anagrafica reale.");}
   catch{setNotice("Impossibile salvare il cliente. Verifica connessione e permessi.");}
   finally{setSaving(false);}
 }
 async function changeStatus(id:string,status:string){setBusy(id);setNotice("");try{await updateDoc(doc(db,"sara_calls",id),{status});setNotice("Stato della richiesta aggiornato.");}catch{setNotice("Impossibile aggiornare la richiesta.");}finally{setBusy("");}}
 const count=(s:string)=>calls.filter(c=>c.status===s).length;
 const overdue=clients.filter(c=>{const d=days(c.maintenanceDate);return d!==null&&d<=0;}).length;
 const dueSoon=clients.filter(c=>{const d=days(c.maintenanceDate);return d!==null&&d>0&&d<=7;}).length;
 const filteredClients=clients.filter(c=>[c.name,c.phone,c.address].join(" ").toLowerCase().includes(search.toLowerCase())).sort((a,b)=>(a.name||"").localeCompare(b.name||"","it"));
 const filteredCalls=calls.filter(c=>(filter==="Tutte"||c.status===filter)&&[c.callerPhone,c.summary,...match(c.callerPhone).map(x=>x.name)].join(" ").toLowerCase().includes(search.toLowerCase()));
 function callCard(c:Call,compact=false){const found=match(c.callerPhone);return <article key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
   <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-medium text-slate-500">{callDate(c)}</p><h3 className="mt-1 text-lg font-bold">{found.length===1?found[0].name:"Chiamante da identificare"}</h3><p className="text-sm text-slate-600">{c.callerPhone||"Recapito non disponibile"}{found.length>1?" · Più clienti compatibili":""}</p></div><span className={"rounded-full px-3 py-1 text-xs font-bold "+(c.status==="Completata"?"bg-emerald-100 text-emerald-800":c.status==="In lavorazione"?"bg-blue-100 text-blue-800":"bg-amber-100 text-amber-900")}>{c.status}</span></div>
   <p className={"my-3 whitespace-pre-wrap text-sm text-slate-700 "+(compact?"line-clamp-3":"")}>{c.summary}</p>
   <div className="flex flex-wrap gap-2">{valid(c.callerPhone)&&<a className="rounded-lg bg-[#173b5b] px-3 py-2 text-sm font-semibold text-white" href={"tel:"+c.callerPhone.replace(/[\s()-]/g,"")}>☎ Richiama</a>}{found.length===1&&<button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold" onClick={()=>openClient(found[0].id)}>Scheda cliente</button>}{clientReady&&found.length===0&&valid(c.callerPhone)&&<button className="rounded-lg border border-blue-600 px-3 py-2 text-sm font-semibold text-blue-800" onClick={()=>newClient(c)}>Crea cliente</button>}<select aria-label="Stato richiesta" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" disabled={busy===c.id} value={c.status} onChange={e=>changeStatus(c.id,e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></div>
 </article>;}
 const cards=[{label:"Da richiamare",value:callReady?count("Da richiamare"):"—",color:"text-blue-800",action:()=>{go("Richieste Sara");setFilter("Da richiamare");}},{label:"In lavorazione",value:callReady?count("In lavorazione"):"—",color:"text-amber-800",action:()=>{go("Richieste Sara");setFilter("In lavorazione");}},{label:"Clienti",value:clientReady?clients.length:"—",color:"text-emerald-800",action:()=>go("Clienti")},{label:"Scadenze superate",value:clientReady?overdue:"—",color:"text-red-800",action:()=>{setQueueFilter("red");go("Scadenze");}}];
 const inputClass="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-slate-900";
 return <div className="min-h-screen bg-[#f3f5f8] text-slate-900 md:flex">
 <aside className="bg-[#142c43] p-4 text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:p-5">
  <div className="mb-4 flex items-center gap-3"><img src="/rudy-icon-192.png" alt="RS Impianti" className="h-11 w-11 rounded-lg bg-white object-contain"/><div><p className="font-bold">RS Impianti</p><p className="text-xs text-slate-300">Gestionale 2.0</p></div></div>
  <nav aria-label="Navigazione principale" className="flex gap-1 overflow-x-auto md:flex-col">{sections.map(s=><button key={s} onClick={()=>go(s)} aria-current={section===s?"page":undefined} className={"flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-left text-sm font-semibold "+(section===s?"bg-white text-[#142c43]":"text-slate-200 hover:bg-white/10")}><span aria-hidden="true">{icons[s]}</span>{s}{s==="Richieste Sara"&&callReady&&count("Da richiamare")>0&&<span className="rounded-full bg-amber-300 px-1.5 text-xs text-slate-900">{count("Da richiamare")}</span>}</button>)}</nav>
  <div className="mt-4 flex items-center justify-between gap-2 md:mt-auto md:block"><p className="truncate text-xs text-slate-300">{user.email}</p><button className="rounded-lg border border-white/30 px-3 py-2 text-sm md:mt-3 md:w-full" onClick={()=>logout()}>Esci</button></div>
 </aside>
 <main className="min-w-0 flex-1 p-4 md:p-8 lg:p-10"><div className="mx-auto max-w-6xl">
  <header className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold tracking-widest text-slate-500">RUDY SCOPÈL · IMPIANTI</p><h1 className="mt-1 text-2xl font-bold md:text-3xl">{detail?"Scheda cliente":section}</h1></div><button onClick={()=>newClient()} className="rounded-xl bg-[#173b5b] px-4 py-3 text-sm font-bold text-white">+ Nuovo cliente</button></header>
  {notice&&<p role="status" className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">{notice}</p>}
  {clientError&&<p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{clientError}</p>}
  {callError&&<p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{callError}</p>}
  {detail?<div className="rounded-2xl border border-slate-200 bg-white shadow-sm"><ClientDetail user={user} clientId={detail} goBack={()=>setDetail(null)}/></div>:
  section==="Panoramica"?<>
   <h2 className="mb-4 text-lg font-bold">Buongiorno, Rudy</h2><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map(c=><button key={c.label} onClick={c.action} className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-blue-300"><p className="text-sm font-semibold text-slate-600">{c.label}</p><p className={"mt-2 text-3xl font-bold "+c.color}>{c.value}</p></button>)}</div>
   <div className="my-7 flex items-center justify-between"><h2 className="text-xl font-bold">Ultime richieste di Sara</h2><button className="text-sm font-bold text-blue-800" onClick={()=>go("Richieste Sara")}>Vedi tutte</button></div>
   {!callReady&&!callError?<p>Caricamento richieste…</p>:callReady&&calls.length===0?<div className="rounded-xl bg-white p-5 text-slate-600">Nessuna chiamata ricevuta.</div>:<div className="grid gap-3 xl:grid-cols-2">{calls.slice(0,6).map(c=>callCard(c,true))}</div>}
   <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Manutenzioni</h2><p className="mt-2 text-sm text-slate-700">{clientReady?dueSoon+" in scadenza nei prossimi 7 giorni":"Caricamento scadenze…"}</p><button className="mt-3 rounded-lg border px-3 py-2 text-sm font-bold" onClick={()=>go("Calendario")}>Apri calendario</button></div>
  </>:section==="Richieste Sara"?<>
   <div className="mb-4 flex flex-wrap gap-2"><input className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-white p-3" aria-label="Cerca chiamate" placeholder="Cerca cliente, numero o richiesta" value={search} onChange={e=>setSearch(e.target.value)}/><select className="rounded-xl border border-slate-300 bg-white p-3" value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Filtra richieste">{["Tutte",...statuses].map(s=><option key={s}>{s}</option>)}</select></div>
   {!callReady&&!callError?<p>Caricamento richieste…</p>:callReady&&filteredCalls.length===0?<p className="rounded-xl bg-white p-5">Nessuna richiesta corrispondente.</p>:<div className="grid gap-3 xl:grid-cols-2">{filteredCalls.map(c=>callCard(c))}</div>}<p className="mt-4 text-xs text-slate-500">Archivio delle ultime 100 chiamate ricevute.</p>
  </>:section==="Clienti"?<>
   {showForm&&<form onSubmit={save} className="mb-5 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Nuova scheda cliente</h2><button type="button" className="text-sm font-semibold" onClick={()=>{setShowForm(false);setSourceSummary("");setForm(empty);}}>Annulla</button></div>{sourceSummary&&<div className="rounded-lg bg-slate-100 p-3 text-sm"><p className="font-semibold">Riepilogo Sara da verificare</p><p className="mt-1 whitespace-pre-wrap">{sourceSummary}</p></div>}<div className="grid gap-3 sm:grid-cols-2">{([["name","Nome e cognome"],["phone","Telefono"],["email","Email"],["address","Indirizzo"],["job","Tipo di lavoro / impianto"],["maintenanceDate","Prossima manutenzione"]] as const).map(([field,label])=><label key={field} className="text-sm font-semibold">{label}<input className={inputClass} required={field==="name"} type={field==="email"?"email":field==="maintenanceDate"?"date":field==="phone"?"tel":"text"} value={form[field]} onChange={e=>setForm(f=>({...f,[field]:e.target.value}))}/></label>)}</div><button disabled={saving||!clientReady} className="rounded-lg bg-emerald-800 px-4 py-3 font-bold text-white disabled:opacity-50">{saving?"Salvataggio…":"Salva cliente"}</button></form>}
   <input className="mb-4 w-full rounded-xl border border-slate-300 bg-white p-3" placeholder="Cerca nome, telefono o indirizzo" aria-label="Cerca clienti" value={search} onChange={e=>setSearch(e.target.value)}/>
   {!clientReady&&!clientError?<p>Caricamento clienti…</p>:clientReady&&filteredClients.length===0?<p className="rounded-xl bg-white p-5">Nessun cliente corrispondente.</p>:<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredClients.map(c=><button key={c.id} onClick={()=>openClient(c.id)} className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm"><p className="font-bold">{c.name}</p><p className="mt-1 text-sm text-slate-600">{c.phone||"Recapito da inserire"}</p><p className="text-sm text-slate-600">{c.address||"Indirizzo da inserire"}</p><p className="mt-3 text-xs text-slate-500">Manutenzione: {fmt(c.maintenanceDate)}</p><p className="mt-2 text-sm font-semibold text-blue-800">Apri scheda →</p></button>)}</div>}
  </>:section==="Agenda"?<div className="rounded-2xl bg-white"><Agenda user={user} goBack={()=>go("Panoramica")} goDetail={openClient}/></div>:section==="Calendario"?<div className="overflow-x-auto rounded-2xl bg-white"><Calendar user={user} goBack={()=>go("Panoramica")} goDetail={openClient}/></div>:<><div className="mb-4 flex flex-wrap gap-2">{[["all","Tutte"],["red","Scadute"],["orange","Entro 7 giorni"],["yellow","8–14 giorni"]].map(([value,label])=><button key={value} onClick={()=>setQueueFilter(value)} className={"rounded-lg border px-3 py-2 text-sm font-semibold "+(queueFilter===value?"bg-[#173b5b] text-white":"bg-white text-slate-800")}>{label}</button>)}</div><div className="rounded-2xl bg-white"><Queue user={user} filter={queueFilter} goBack={()=>go("Panoramica")} goDetail={openClient}/></div></>}
 </div></main></div>;
}
