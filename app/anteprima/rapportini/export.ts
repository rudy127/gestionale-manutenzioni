export type ReportFields = { customer:string; phone:string; address:string; date:string; technician:string; equipment:string; work:string; materials:string; hours:string; notes:string };
export const fieldLabels: [keyof ReportFields,string][] = [["customer","Cliente"],["phone","Telefono"],["address","Indirizzo intervento"],["date","Data"],["technician","Tecnico"],["equipment","Impianto / apparecchio"],["work","Lavori eseguiti"],["materials","Materiali utilizzati"],["hours","Ore di lavoro"],["notes","Note e lavori da programmare"]];
const xmlEscape = (s:string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const utf8 = new TextEncoder();
const CRC_TABLE = new Uint32Array(256);
for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;CRC_TABLE[n]=c>>>0;}
function crc32(data:Uint8Array){let c=0xffffffff;for(const b of data)c=CRC_TABLE[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function zip(files:Record<string,string>) {
  const local:Uint8Array[]=[];const central:Uint8Array[]=[];let offset=0;let count=0;let centralSize=0;
  for(const [name,value] of Object.entries(files)){
    const path=utf8.encode(name),data=utf8.encode(value),crc=crc32(data);
    const h=new Uint8Array(30+path.length);const v=new DataView(h.buffer);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(10,0,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,path.length,true);h.set(path,30);
    const cd=new Uint8Array(46+path.length);const cv=new DataView(cd.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,path.length,true);cv.setUint32(42,offset,true);cd.set(path,46);
    local.push(h,data);central.push(cd);offset+=h.length+data.length;centralSize+=cd.length;count++;
  }
  const end=new Uint8Array(22);const ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,count,true);ev.setUint16(10,count,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
  const out=new Uint8Array(offset+centralSize+22);let cursor=0;for(const chunk of [...local,...central,end]){out.set(chunk,cursor);cursor+=chunk.length;}return out;
}
function paragraph(text:string,bold=false,size=22,color="23364D"){return '<w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r><w:rPr>'+ (bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+xmlEscape(text)+'</w:t></w:r></w:p>';}
export function createReportWord(data:ReportFields){
  const sections=fieldLabels.map(([key,label])=>paragraph(label,true,20,"28608F")+(data[key]||"—").split(/\r?\n/).map(s=>paragraph(s)).join("")).join("");
  const document='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraph("RUDY SCOPÈL IMPIANTI",true,32,'17334C')+paragraph("Impianti idraulici · Condizionamento · Refrigerazione",false,20)+paragraph("RAPPORTO DI INTERVENTO",true,28,'17334C')+sections+paragraph("Firma tecnico: __________________________")+paragraph("Firma cliente: __________________________")+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>';
  return zip({"[Content_Types].xml":'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',"_rels/.rels":'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',"word/document.xml":document});
}
export function reportFilename(name:string,date:string){return "Rapportino-"+(name.trim().replace(/[^\p{L}\p{N}-]+/gu,"-").slice(0,65)||"cliente")+"-"+(date||"senza-data");}
