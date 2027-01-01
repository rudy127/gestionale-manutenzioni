"use client";
import {useEffect,useRef,useState} from "react";

type RecognitionResult={isFinal:boolean;[index:number]:{transcript:string}};
type RecognitionEvent={resultIndex:number;results:ArrayLike<RecognitionResult>};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((event:RecognitionEvent)=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void};
type SpeechWindow=Window & {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
let current:Recognition|null=null;

export function appendDictation(previous:string,next:string){return previous.trimEnd()+(previous.trim()?"\n":"")+next.trim();}

export default function VoiceInput({label="Detta",onInsert}:{label?:string;onInsert:(text:string)=>void}){
 const ref=useRef<Recognition|null>(null);
 const [phase,setPhase]=useState<"idle"|"listening"|"stopping">("idle");
 const [draft,setDraft]=useState("");
 const [interim,setInterim]=useState("");
 const [message,setMessage]=useState("");
 useEffect(()=>()=>{const r=ref.current;if(r){r.onend=null;r.onerror=null;r.onresult=null;r.abort();if(current===r)current=null;ref.current=null;}},[]);
 function start(){
  const w=window as SpeechWindow;const Ctor=w.SpeechRecognition||w.webkitSpeechRecognition;
  if(!Ctor){setMessage("Microfono non disponibile in questo browser. Usa il microfono della tastiera del telefono oppure scrivi/incolla il testo qui sotto.");setDraft("");return;}
  if(current){setMessage("Termina prima l'altra dettatura aperta.");return;}
  const r=new Ctor();ref.current=r;current=r;r.lang="it-IT";r.continuous=true;r.interimResults=true;
  const before=draft.trim();let failure=false;
  setMessage("");setInterim("");setPhase("listening");
  r.onresult=e=>{if(ref.current!==r)return;const finalParts:string[]=[],temporary:string[]=[];for(let i=0;i<e.results.length;i++){const result=e.results[i];const t=result[0]?.transcript.trim();if(t)(result.isFinal?finalParts:temporary).push(t);}setDraft([before,finalParts.join(" ")].filter(Boolean).join(" "));setInterim(temporary.join(" "));};
  r.onerror=e=>{if(ref.current!==r)return;failure=true;setMessage(e.error==="not-allowed"||e.error==="service-not-allowed"?"Consenti l'accesso al microfono nelle impostazioni del browser, oppure usa la tastiera.":e.error==="no-speech"?"Non ho sentito la voce. Riprova.":"Riconoscimento non disponibile. Riprova con connessione attiva o usa la tastiera.");};
  r.onend=()=>{if(ref.current!==r)return;ref.current=null;if(current===r)current=null;setPhase("idle");setInterim("");if(!failure)setMessage("Controlla il testo e premi Inserisci.");};
  try{r.start();}catch{ref.current=null;if(current===r)current=null;setPhase("idle");setMessage("Impossibile avviare il microfono. Usa la tastiera o riprova.");}
 }
 function stop(){if(!ref.current)return;setPhase("stopping");try{ref.current.stop();}catch{const r=ref.current;ref.current=null;if(current===r)current=null;setPhase("idle");setInterim("");}}
 const [expanded,setExpanded]=useState(false);
 const show=expanded||phase!=="idle"||!!draft||!!message;
 return <div className="my-2 rounded-lg border border-[#d3dce6] bg-[#f7faff] p-2 text-sm" style={{width:"100%"}}>
  <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#205a93] px-3 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={()=>{setExpanded(true);if(phase==="listening")stop();else start();}} disabled={phase==="stopping"} aria-label={phase==="listening"?"Termina dettatura":label}>
   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg>{phase==="listening"?"Termina dettatura":phase==="stopping"?"Terminando…":label}
  </button>
  {!show&&<button type="button" className="ml-3 text-xs font-medium text-[#205a93]" onClick={()=>setExpanded(true)}>Inserisci testo</button>}
  {show&&<div className="mt-2 space-y-2"><p className="text-xs text-[#667587]">Solo dati di prova. Il riconoscimento del browser può inviare l'audio al proprio servizio online; qui non salviamo registrazioni.</p>
   {phase!=="idle"&&<p role="status" className="font-bold text-[#a21c25]">{phase==="listening"?"● In ascolto…":"Elaborazione…"}</p>}
   {interim&&<p className="text-sm italic text-[#667587]">{interim}</p>}
   <textarea aria-label="Testo dettato da controllare" className="w-full rounded-lg border border-[#d3dce6] bg-white p-2" rows={3} value={draft} disabled={phase!=="idle"} onChange={e=>setDraft(e.target.value)} placeholder="Il testo dettato comparirà qui. Puoi correggerlo anche con la tastiera."/>
   {message&&<p role="status" className="text-xs">{message}</p>}
   <div className="flex flex-wrap gap-2"><button type="button" disabled={phase!=="idle"||!draft.trim()} className="rounded-lg bg-[#205a93] px-3 py-2 font-bold text-white disabled:opacity-40" onClick={()=>{onInsert(draft.trim());setDraft("");setMessage("");setExpanded(false);}}>Inserisci testo</button><button type="button" disabled={phase!=="idle"} className="rounded-lg border border-[#d3dce6] bg-white px-3 py-2 disabled:opacity-40" onClick={()=>{setDraft("");setMessage("");setExpanded(false);}}>Annulla</button></div>
  </div>}
 </div>;
}
