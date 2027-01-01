import type {ReportFields} from "./export";
export type VoiceFields=Partial<Pick<ReportFields,"equipment"|"work"|"materials"|"hours"|"notes">>;
// Recognize explicitly spoken field headings. Never infer parts, work or time.
const headings:Record<string,keyof VoiceFields>={"impianto":"equipment","apparecchio":"equipment","lavori eseguiti":"work","intervento":"work","materiali utilizzati":"materials","materiali":"materials","tempo impiegato":"hours","ore di lavoro":"hours","manodopera":"hours","durata":"hours","note":"notes","da programmare":"notes"};
export function organizeReport(text:string):VoiceFields{
 const source=text.trim();if(!source)return {};
 const matches=[...source.matchAll(/(?:^|[\n;.!?]\s*|,\s*|\s+(?=tempo impiegato\b|ore di lavoro\b))\s*(impianto|apparecchio|lavori eseguiti|intervento|materiali utilizzati|materiali|tempo impiegato|ore di lavoro|manodopera|durata|note|da programmare)\b\s*(?::|–|-)?\s*/giu)];
 const out:VoiceFields={};
 function add(key:keyof VoiceFields,value:string){const clean=value.trim().replace(/^[,;:\s]+|[,;\s]+$/g,"");if(clean)out[key]=[out[key],clean].filter(Boolean).join("\n");}
 if(!matches.length){add("work",source);return out;}
 add("work",source.slice(0,matches[0].index));
 for(let i=0;i<matches.length;i++){const m=matches[i];const start=(m.index??0)+m[0].length;const end=matches[i+1]?.index??source.length;add(headings[m[1].toLowerCase()],source.slice(start,end));}
 return out;
}
