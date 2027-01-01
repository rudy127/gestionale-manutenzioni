"use client";
import { useRef, useState, type PointerEvent } from "react";
import VoiceInput,{appendDictation} from "../VoiceInput";
import {organizeReport,type VoiceFields} from "./organize";
import { createReportWord, fieldLabels, reportFilename, type ReportFields, type ReportSignature } from "./export";

const initial:ReportFields={customer:"",phone:"",address:"",date:new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}),technician:"Rudy Scopel",equipment:"",work:"",materials:"",hours:"",notes:""};
function SignaturePad({onChange}:{onChange:(png:string)=>void}){
 const ref=useRef<HTMLCanvasElement>(null);
 const active=useRef<number|null>(null);
 const last=useRef({x:0,y:0});
 function point(e:PointerEvent<HTMLCanvasElement>){const rect=e.currentTarget.getBoundingClientRect();return {x:(e.clientX-rect.left)*e.currentTarget.width/rect.width,y:(e.clientY-rect.top)*e.currentTarget.height/rect.height};}
 function down(e:PointerEvent<HTMLCanvasElement>){if(active.current!==null||e.button!==0)return;const canvas=e.currentTarget,ctx=canvas.getContext("2d");if(!ctx)return;active.current=e.pointerId;canvas.setPointerCapture(e.pointerId);last.current=point(e);ctx.fillStyle="#17334c";ctx.beginPath();ctx.arc(last.current.x,last.current.y,2.4,0,Math.PI*2);ctx.fill();}
 function move(e:PointerEvent<HTMLCanvasElement>){if(active.current!==e.pointerId)return;const ctx=e.currentTarget.getContext("2d");if(!ctx)return;const p=point(e);ctx.strokeStyle="#17334c";ctx.lineWidth=4;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(last.current.x,last.current.y);ctx.lineTo(p.x,p.y);ctx.stroke();last.current=p;}
 function end(e:PointerEvent<HTMLCanvasElement>){if(active.current!==e.pointerId)return;active.current=null;onChange(e.currentTarget.toDataURL("image/png"));}
 function clear(){const c=ref.current;if(c)c.getContext("2d")?.clearRect(0,0,c.width,c.height);active.current=null;onChange("");}
 return <div><canvas ref={ref} width={800} height={260} aria-label="Area firma cliente" className="w-full border-2 border-dashed border-[#9aabb9] rounded-lg bg-white touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}/><button type="button" className="mt-2 text-sm font-bold text-[#205a93]" onClick={clear}>Cancella firma</button></div>;
}
export default function Rapportini(){
 const [fields,setFields]=useState(initial);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [signer,setSigner]=useState("");
 const [ink,setInk]=useState("");
 const [signature,setSignature]=useState<ReportSignature|null>(null);
 const [padKey,setPadKey]=useState(0);
 const [transcript,setTranscript]=useState("");
 const [proposal,setProposal]=useState<VoiceFields|null>(null);
 const invalidate=()=>{setSignature(null);setInk("");setPadKey(k=>k+1);};
 const set=(key:keyof ReportFields,value:string)=>{setFields(f=>({...f,[key]:value}));invalidate();};
 function applyProposal(){if(!proposal)return;setFields(f=>{const next={...f};for(const k of Object.keys(proposal) as (keyof VoiceFields)[]){const value=proposal[k];if(value?.trim())next[k]=appendDictation(f[k],value);}return next;});invalidate();setProposal(null);setTranscript("");setMessage("Dettatura aggiunta. Verifica i dati prima della firma.");}
 const ready=!!fields.customer.trim()&&!!fields.work.trim()&&!!fields.date;
 function downloadWord(){
   if(!ready)return;
   try{const bytes=createReportWord(fields,signature);const blob=new Blob([bytes.buffer as ArrayBuffer],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=reportFilename(fields.customer,fields.date)+".docx";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);setMessage("Rapportino Word generato.");}catch{setMessage("Impossibile creare il documento Word.");}
 }
 async function downloadPdf(){
   if(!ready)return;setBusy(true);setMessage("");
   try{const {jsPDF}=await import("jspdf"); const pdf=new jsPDF({unit:"mm",format:"a4"});const margin=18,width=174;let y=21;
   const header=()=>{pdf.setFillColor(23,51,76);pdf.rect(0,0,210,8,"F");pdf.setFont("helvetica","bold");pdf.setTextColor(23,51,76);pdf.setFontSize(19);pdf.text("RUDY SCOPÈL IMPIANTI",margin,20);pdf.setFont("helvetica","normal");pdf.setFontSize(10);pdf.text("Impianti idraulici · Condizionamento · Refrigerazione",margin,26);pdf.setDrawColor(224,177,73);pdf.setLineWidth(0.7);pdf.line(margin,30,192,30);y=39;};header();
   const ensure=(space:number)=>{if(y+space>276){pdf.addPage();header();}};
   pdf.setFont("helvetica","bold");pdf.setFontSize(15);pdf.text("RAPPORTO DI INTERVENTO",margin,y);y+=10;
   for(const [key,label] of fieldLabels){ensure(16);pdf.setFont("helvetica","bold");pdf.setFontSize(10);pdf.setTextColor(40,96,143);pdf.text(label,margin,y);y+=5;pdf.setFont("helvetica","normal");pdf.setTextColor(35,54,77);pdf.setFontSize(11);for(const line of pdf.splitTextToSize(fields[key]||"-",width) as string[]){ensure(6);pdf.text(line,margin,y);y+=5.5;}y+=4;}
   ensure(55);pdf.setFontSize(10);pdf.setTextColor(35,54,77);pdf.text("Firma tecnico",margin,y);pdf.text("Firma cliente",115,y);pdf.setDrawColor(140,155,167);pdf.line(margin,y+27,93,y+27);pdf.line(115,y+27,192,y+27);
   if(signature){pdf.addImage(signature.png,"PNG",115,y+2,76,24.7);pdf.setFontSize(9);for(const line of pdf.splitTextToSize(signature.name+" · "+signature.signedAt,76) as string[]){y+=4.5;pdf.text(line,115,y+28);}}else{pdf.text("Non firmato",115,y+34);}
   for(let n=1;n<=pdf.getNumberOfPages();n++){pdf.setPage(n);pdf.setFontSize(8);pdf.setTextColor(112,126,140);pdf.text("Rapporto di intervento · "+fields.date,margin,288);pdf.text(n+" / "+pdf.getNumberOfPages(),192,288,{align:"right"});}
   pdf.save(reportFilename(fields.customer,fields.date)+".pdf");setMessage("Rapportino PDF generato.");}catch{setMessage("Impossibile creare il PDF. Riprova.");}finally{setBusy(false);}
 }
 return <main className="min-h-screen bg-[#f3f5f8] text-[#23364d] p-4 md:p-8">
  <div className="max-w-6xl mx-auto">
   <header className="flex items-start justify-between gap-4 mb-6"><div><a className="text-sm font-bold text-[#205a93]" href="/anteprima">← Torna al gestionale</a><h1 className="text-3xl font-bold mt-2">Rapportini d'intervento</h1><p className="text-sm text-[#667587] mt-1">Compila il rapporto e scaricalo in PDF o Word.</p></div><span className="bg-[#17334c] text-white rounded-xl p-3 font-bold">RS</span></header>
   <div className="bg-[#e8eff7] p-3 rounded-lg text-sm mb-5">Modalità anteprima: il documento viene generato sul dispositivo. I dati non vengono memorizzati nel database.</div>
   <div className="grid gap-5 lg:grid-cols-2 items-start">
   <section className="bg-white border border-[#dce4ed] rounded-xl p-5 space-y-4">
    <h2 className="text-lg font-bold">Dati dell'intervento</h2>
    <div className="rounded-xl border border-[#bfd5ea] bg-[#edf5fc] p-3 space-y-3"><h3 className="font-bold text-lg text-[#17334c]">Detta il rapportino</h3><p className="text-sm">Parla liberamente oppure pronuncia i campi: “Impianto: caldaia. Lavori eseguiti: pulizia. Materiali: guarnizione. Tempo impiegato: un’ora e mezza. Note: ricontrollare.”</p><VoiceInput label="Detta rapportino" onInsert={v=>{setTranscript(t=>appendDictation(t,v));setProposal(null);}}/><textarea aria-label="Trascrizione completa" rows={4} className="w-full border rounded-lg bg-white p-2" value={transcript} onChange={e=>{setTranscript(e.target.value);setProposal(null);}} placeholder="Trascrizione completa del rapportino"/><button type="button" className="rounded-lg bg-[#205a93] px-4 py-2 font-bold text-white disabled:opacity-40" disabled={!transcript.trim()} onClick={()=>setProposal(organizeReport(transcript))}>Organizza nei campi</button>{proposal&&<div className="bg-white rounded-lg p-3 space-y-2"><strong>Bozza da verificare</strong><p className="text-xs">La suddivisione riconosce le intestazioni pronunciate; non aggiunge informazioni. Il testo verrà aggiunto ai campi esistenti, senza sovrascriverli.</p>{fieldLabels.filter(([k])=>k in proposal).map(([k,label])=><label key={k} className="block text-sm font-medium">{label}<textarea className="w-full border rounded-lg p-2" rows={3} value={proposal[k as keyof VoiceFields]||""} onChange={e=>setProposal(prev=>({...prev,[k]:e.target.value}))}/></label>)}<button type="button" className="rounded-lg bg-[#205a93] px-4 py-2 font-bold text-white" onClick={applyProposal}>Aggiungi al rapportino</button></div>}</div>
    <div className="grid gap-3 sm:grid-cols-2">{fieldLabels.filter(([k])=>!["work","materials","notes"].includes(k)).map(([key,label])=><label key={key} className="flex flex-col gap-1 text-sm font-medium">{label}{key==="customer"?" *":""}<input className="border border-[#d3dce6] rounded-lg p-2.5 bg-white text-[#23364d]" type={key==="date"?"date":key==="phone"?"tel":"text"} required={key==="customer"||key==="date"} value={fields[key]} onChange={e=>set(key,e.target.value)}/></label>)}</div>
    {fieldLabels.filter(([k])=>["work","materials","notes"].includes(k)).map(([key,label])=><div key={key}><label className="flex flex-col gap-1 text-sm font-medium">{label}{key==="work"?" *":""}<textarea className="border border-[#d3dce6] rounded-lg p-2.5 bg-white text-[#23364d]" rows={key==="work"?5:3} required={key==="work"} value={fields[key]} onChange={e=>set(key,e.target.value)} placeholder={key==="work"?"Descrivi le attività eseguite e l'esito delle verifiche":""}/></label><VoiceInput label={"Detta "+label.toLowerCase()} onInsert={v=>{setFields(f=>({...f,[key]:appendDictation(f[key],v)}));invalidate();}}/></div>)}
    <p className="text-xs text-[#667587]">* Cliente, data e lavori eseguiti sono obbligatori.</p>
    <div className="border-t border-[#dce4ed] pt-4 space-y-3"><h2 className="text-lg font-bold">Firma del cliente</h2><p className="text-sm text-[#667587]">Fai leggere il rapportino al cliente. Poi chiedigli di inserire il nome e firmare sullo schermo per presa visione dei lavori descritti.</p>
    <label className="flex flex-col gap-1 text-sm font-medium">Nome del firmatario<input className="border border-[#d3dce6] rounded-lg p-2.5" maxLength={100} value={signer} onChange={e=>{setSigner(e.target.value);invalidate();}}/></label>
    {signature?<div className="bg-[#e6f4eb] rounded-lg p-3 text-sm"><strong>✓ Firma acquisita</strong><p>{signature.name} · {signature.signedAt}</p><button className="font-bold text-[#205a93] mt-2" onClick={invalidate}>Rifai firma</button></div>:<><SignaturePad key={padKey} onChange={setInk}/><button type="button" disabled={!ready||!signer.trim()||!ink} className="rounded-lg px-4 py-3 bg-[#205a93] text-white font-bold disabled:opacity-40" onClick={()=>setSignature({png:ink,name:signer.trim(),signedAt:new Date().toLocaleString("it-IT",{timeZone:"Europe/Rome"})})}>Conferma firma cliente</button></>}
    <p className="text-xs text-[#667587]">Firma grafica per presa visione, non firma digitale qualificata. Se modifichi il rapporto occorre firmare nuovamente. L’orario è quello del dispositivo.</p></div>
    <div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg px-4 py-3 bg-[#205a93] text-white font-bold disabled:opacity-40" disabled={!ready||busy} onClick={downloadPdf}>{busy?"Generazione…":"Scarica PDF"}</button><button type="button" className="rounded-lg px-4 py-3 bg-white text-[#205a93] border border-[#205a93] font-bold disabled:opacity-40" disabled={!ready} onClick={downloadWord}>Scarica Word (.docx)</button></div>
    {message&&<p role="status" className="text-sm bg-[#e6f4eb] p-2 rounded">{message}</p>}
   </section>
   <section className="bg-white border border-[#dce4ed] rounded-xl p-6 md:p-8 shadow-sm">
    <div className="border-b-2 border-[#dfb149] pb-4"><h2 className="text-xl font-bold text-[#17334c]">RUDY SCOPÈL IMPIANTI</h2><p className="text-xs mt-1">Impianti idraulici · Condizionamento · Refrigerazione</p></div>
    <h3 className="text-xl font-bold mt-6 mb-4">Rapporto di intervento</h3>
    <dl className="space-y-3">{fieldLabels.map(([key,label])=><div key={key}><dt className="text-xs font-bold text-[#28608f]">{label}</dt><dd className="text-sm whitespace-pre-wrap break-words mt-1">{fields[key]||"—"}</dd></div>)}</dl>
    <div className="grid grid-cols-2 gap-6 mt-12 text-xs"><div className="border-t border-[#9aabb9] pt-2">Firma tecnico</div><div className="border-t border-[#9aabb9] pt-2">Firma cliente{signature?<><img src={signature.png} alt="Firma cliente acquisita" className="w-full"/><p>{signature.name} · {signature.signedAt}</p></>:<p className="text-[#667587]">Non firmato</p>}</div></div>
   </section>
   </div>
  </div>
 </main>
}