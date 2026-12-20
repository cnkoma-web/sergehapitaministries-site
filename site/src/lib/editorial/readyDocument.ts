import {docParagraphs} from './driveDocument';
import type {EditorialDraft} from './types';
const key=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const html=(p:{html:string}[])=>p.map(r=>'<p>'+r.html+'</p>').join('\n');
export function readReadyPublication(doc:any,name:string):EditorialDraft{
 const file=/^Publication-(jc|rm|qdlb|lvs)-(\d{4}-\d{2}-\d{2})$/.exec(name);if(!file)throw Error('Nom de publication attendu : Publication-[code]-[AAAA-MM-JJ].');
 const editorialCode=file[1] as 'jc'|'rm'|'qdlb'|'lvs',type=editorialCode==='lvs'?'vs':editorialCode;
 const rows=docParagraphs(doc);
 const boundary=rows.findIndex(r=>key(r.text)===(type==='vs'?'metadonnees':'preparation editoriale'));
 const main=boundary<0?rows:rows.slice(0,boundary),meta=boundary<0?[]:rows.slice(boundary+1);
 if(main.length<3)throw Error('Document final incomplet.');
 const draft:EditorialDraft={type,article_date:file[2],title:main[0].text,body:'',verse_text:null,verse_reference:null,excerpt:null,prayer:null,further_verses:[],author_name:type==='qdlb'||type==='vs'?'Serge Hapita':null,seo_keywords:[],cover_alt:null,image_prompt:'Image finale fournie dans Publiées.'};
 const keywords=meta.find(r=>/^Mots-clés(?:\s+SEO(?:\s*\(\d+\))?)?\s*:/i.test(r.text));if(keywords)draft.seo_keywords=keywords.text.replace(/^[^:]+:\s*/,'').replace(/\.\s*$/,'').split(/,\s*/).filter(Boolean);
 const alt=meta.find(r=>/^Texte alternatif\s*:/i.test(r.text));if(alt)draft.cover_alt=alt.text.replace(/^[^:]+:\s*/,'');
 if(type==='vs'){
  if(boundary<0)throw Error('Métadonnées La Vie Supérieure absentes.');
  const chapeau=main.findIndex(r=>key(r.text)==='chapeau'),development=main.findIndex(r=>key(r.text)==='developpement');
  if(chapeau!==1||development<=chapeau+1||development>=main.length-1)throw Error('Structure La Vie Supérieure invalide.');
  draft.excerpt=main[chapeau+1].text;draft.body=html(main.slice(development+1));
  const author=meta.find(r=>/^Auteur\s*:/i.test(r.text))?.text.replace(/^[^:]+:\s*/,'').trim();
  const code=meta.find(r=>/^Code CMS\s*:/i.test(r.text))?.text.replace(/^[^:]+:\s*/,'').trim();
  const slug=meta.find(r=>/^Slug\s*:/i.test(r.text))?.text.replace(/^[^:]+:\s*/,'').trim();
  if(author!=='Serge Hapita')throw Error('Auteur La Vie Supérieure invalide.');
  if(code!=='vs')throw Error('Code CMS La Vie Supérieure invalide.');
  if(!slug||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw Error('Slug La Vie Supérieure invalide.');
  draft.preferred_slug=slug;return draft;
 }
 const opening=(text:string)=>{const m=/^«\s*([\s\S]+?)\s*»\s*[—–-]\s*(.+)$/.exec(text);if(!m)throw Error('Verset d’ouverture et référence non reconnus.');draft.verse_text=m[1];draft.verse_reference=m[2];};
 if(type==='rm'){draft.verse_text=main[1].text;draft.body=html(main.slice(2));return draft;}
 const openingAt=(start:number)=>{
  let at=start;
  if(/^parce qu[’']il est ecrit\s*:?$/.test(key(main[at]?.text??'')))at++;
  const text=main[at]?.text??'';
  if(/^«[\s\S]*»\s*[—–-]\s*.+$/.test(text)){opening(text);return at+1;}
  const reference=main[at+1]?.text??'';
  if(/^«[\s\S]*»$/.test(text)&&/^[—–-]\s*.+\d+:\d+/.test(reference)){
   opening(text+' '+reference);return at+2;
  }
  throw Error('Verset d’ouverture et référence non reconnus.');
 };
 if(type==='jc'){const start=openingAt(1);draft.body=html(main.slice(start));return draft;}
 draft.excerpt=main[1].text;const bodyStart=openingAt(2);
 const prayer=main.findIndex(r=>/^(priere|affirmation|declaration)$/.test(key(r.text)));
 const further=main.findIndex(r=>key(r.text)==='pour aller plus loin');
 let bodyEnd=prayer>=0?prayer:further>=0?further:main.length;
 if(prayer>=0)draft.prayer=main.slice(prayer+1,further>=0?further:main.length).filter(r=>r.text!=='Serge Hapita').map(r=>r.text).join('\n\n');
 else if(further>bodyStart&&/^(Cher |Père|Seigneur|Je confesse)/i.test(main[further-1].text)){bodyEnd=further-1;draft.prayer=main[further-1].text;}
 draft.body=html(main.slice(bodyStart,bodyEnd).filter(r=>r.text!=='Serge Hapita'));
 if(further>=0){const verses=main.slice(further+1).filter(r=>r.text!=='Serge Hapita');for(let i=0;i<verses.length;i++){
  const combined=/^(.+?\d+:\d+(?:-\d+)?)\s*[—–]\s*(.+)$/.exec(verses[i].text);
  if(combined){draft.further_verses!.push({reference:combined[1],text:combined[2].replace(/^«\s*|\s*»$/g,'')});continue;}
  const reference=verses[i].text,text=verses[++i]?.text;
  if(!/^.+\d+:\d+(?:-\d+)?$/.test(reference)||!text)throw Error('Passage complémentaire incomplet.');
  draft.further_verses!.push({reference,text:text.replace(/^«\s*|\s*»$/g,'')});
 }}return draft;
}
export function readyWindow(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now),get=(k:string)=>parts.find(p=>p.type===k)!.value;
 const localDate=get('year')+'-'+get('month')+'-'+get('day');
 // Avancer la date civile parisienne plutôt que l'instant de 24 h :
 // le lendemain reste exact aux passages heure d'été / heure d'hiver.
 const publicationDate=new Date(localDate+'T12:00:00Z');
 publicationDate.setUTCDate(publicationDate.getUTCDate()+1);
 return{date:publicationDate.toISOString().slice(0,10),due:localDate>='2026-10-28'&&get('hour')==='23'};
}


