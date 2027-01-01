export type Category="sopralluogo"|"clima-diagnosi"|"clima-manutenzione"|"refrigerazione"|"caldaia"|"idraulica"|"installazione"|"da-verificare";
export type Item={id:string;name:string;group:string;availability:"da-verificare"|"presente"|"mancante";kg:string};
export type Job={id:string;name:string;subject:string;address:string;notes:string;equipment:string;technicianId?:string;date?:string;time?:string};
export type Plan={category:Category;transport:"mano"|"barca"|"furgone";access:string;extras:string[];materials:string;confirmed:boolean};
export const categories:Record<Category,string>={"sopralluogo":"Sopralluogo / preventivo","clima-diagnosi":"Climatizzazione · diagnosi","clima-manutenzione":"Climatizzazione · manutenzione","refrigerazione":"Refrigerazione · diagnosi","caldaia":"Caldaia · verifica","idraulica":"Idraulica · intervento","installazione":"Installazione / lavoro programmato","da-verificare":"Da classificare"};
const baseItems:[string,string,string][]=[
 ["ppe","DPI e dotazione di sicurezza idonei al lavoro","Sicurezza"],
 ["hand","Borsa utensili manuali essenziali","Utensili"],
 ["docs","Documentazione e istruzioni del costruttore","Verifica"],
 ["measure","Metro e strumenti per rilievi","Misure"],
 ["camera","Smartphone per foto e targhette","Verifica"],
 ["tester","Pinza amperometrica Testo 770-2","Diagnostica"],
 ["temp","Termometro a contatto / aria","Diagnostica"],
 ["leak","Cercafughe Fieldpiece","Diagnostica"],
 ["vacuum","Pompa del vuoto","Refrigerazione"],
 ["gauge","Vacuometro","Refrigerazione"],
 ["recovery","Recuperatore Wigam","Refrigerazione"],
 ["pressure","Strumentazione di pressione idonea","Diagnostica"],
 ["clean","Materiale e protezioni per pulizia","Manutenzione"],
 ["hydro","Utensili e strumenti idraulici idonei","Idraulica"],
 ["press","Pressatrice e ganasce compatibili","Idraulica"],
 ["boiler","Strumentazione specifica per caldaia e verifiche previste","Caldaia"],
 ["parts","Ricambi verificati e compatibili","Ricambi"],
 ["cyl","Bombole, bilancia e accessori idonei (se previsti)","Refrigerazione"],
 ["insulation","Misuratore di isolamento (se previsto)","Diagnostica"],
 ["access","Attrezzatura di accesso e movimentazione idonea","Logistica"]
];
export const initialInventory:Item[]=baseItems.map(([id,name,group])=>({id,name,group,availability:"da-verificare",kg:""}));
const necessary:Record<Category,string[]>={
 "sopralluogo":["ppe","docs","measure","camera"],
 "clima-diagnosi":["ppe","hand","docs","camera","tester","temp"],
 "clima-manutenzione":["ppe","hand","docs","temp","clean"],
 "refrigerazione":["ppe","hand","docs","camera","tester","temp"],
 "caldaia":["ppe","hand","docs","camera","boiler"],
 "idraulica":["ppe","hand","docs","hydro"],
 "installazione":["ppe","hand","docs","measure","camera"],
 "da-verificare":["ppe","docs","camera"]
};
const possible:Record<Category,string[]>={
 "sopralluogo":["access"],
 "clima-diagnosi":["leak","pressure","vacuum","gauge","recovery","cyl","insulation","parts","access"],
 "clima-manutenzione":["tester","leak","pressure","parts","access"],
 "refrigerazione":["leak","pressure","vacuum","gauge","recovery","cyl","insulation","parts","access"],
 "caldaia":["tester","hydro","parts","access"],
 "idraulica":["measure","press","parts","access"],
 "installazione":["tester","temp","leak","pressure","vacuum","gauge","recovery","press","cyl","parts","access"],
 "da-verificare":["hand","measure","access"]
};
export function classify(j:Job):Category{
 const q=(j.subject+" "+j.equipment).toLowerCase();
 if(/sopralluogo|preventivo/.test(q))return "sopralluogo";
 if(/installazione|montaggio nuovo/.test(q))return "installazione";
 if(/refrigerazione|cella frigo|banco frigo/.test(q))return "refrigerazione";
 if(/caldaia|bruciatore/.test(q))return "caldaia";
 if(/clima|split|pompa di calore|vrv|vrf/.test(q))return /manutenzione|pulizia|tagliando/.test(j.subject.toLowerCase())?"clima-manutenzione":"clima-diagnosi";
 if(/idraul|scarico|rubinetto|tubazione/.test(q))return "idraulica";
 return "da-verificare";
}
export function defaultPlan(j:Job):Plan{return {category:classify(j),transport:/venezia|cannaregio|castello|dorsoduro|san polo|santa croce|murano|burano|lido/i.test(j.address)?"mano":"furgone",access:"",extras:[],materials:"",confirmed:false};}
export function suggestions(p:Plan){return {essential:necessary[p.category],optional:possible[p.category]};}
export function requiredIds(p:Plan){return [...new Set([...necessary[p.category],...p.extras])];}
export function mergeLoad(jobs:Job[],plans:Record<string,Plan>){const map=new Map<string,string[]>();for(const job of jobs){for(const id of requiredIds(plans[job.id]||defaultPlan(job))){map.set(id,[...(map.get(id)||[]),job.name+" · "+job.subject]);}}return [...map.entries()].map(([id,jobs])=>({id,jobs}));}
export function weightSummary(items:Item[]){let total=0,unknown=0;for(const item of items){const val=Number(item.kg);if(!item.kg.trim()||!Number.isFinite(val)||val<=0)unknown++;else total+=val;}return {total,unknown};}
