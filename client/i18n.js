import {pairs} from './fr-ca.js';
const exact=new Map(pairs.filter(([a,b])=>a&&b));
const folded=new Map([...exact].map(([a,b])=>[a.toLowerCase(),b]));
const escapeRegExp=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const terms=[...folded.keys()].sort((a,b)=>b.length-a.length);
const pattern=new RegExp('(?<![\\p{L}\\p{N}_])(?:'+terms.map(escapeRegExp).join('|')+')(?![\\p{L}\\p{N}_])','giu');
let locale='en';
try{locale=globalThis.localStorage?.getItem('ros2-language')==='fr'?'fr':'en';}catch{}
export const language=()=>locale;
export function translate(value, lang=locale){
  if(value==null||lang!=='fr')return value;
  const text=String(value);if(!text.trim())return text;
  const trimmed=text.trim();const direct=exact.get(trimmed)??folded.get(trimmed.toLowerCase());
  if(direct)return text.replace(trimmed,direct);
  // Preserve canonical identifiers, numbers and punctuation; only translate displayed labels.
  return text.replace(pattern,matched=>{
    const translated=exact.get(matched)??folded.get(matched.toLowerCase())??matched;
    return matched===matched.toUpperCase()&&matched!==matched.toLowerCase()?translated.toUpperCase():translated;
  });
}
const originals=new WeakMap();
const attributes=new WeakMap();
const protectedSelector='script,style,code,textarea,[data-i18n-ignore],.chat-line,.rankings-name,.rankings-rating,.rankings-record';
const ignored=el=>!el||!!el.closest(protectedSelector);
function localizeText(node){
  if(node.nodeType!==3||ignored(node.parentElement))return;
  const current=node.nodeValue;let entry=originals.get(node);
  if(!entry||entry.rendered!==current)entry={source:current,rendered:current};
  const next=translate(entry.source);entry.rendered=next;originals.set(node,entry);
  if(next!==current)node.nodeValue=next;
}
function localizeAttributes(el){
  if(ignored(el))return;
  let entries=attributes.get(el);if(!entries){entries=new Map();attributes.set(el,entries);}
  for(const key of ['title','placeholder','aria-label','data-tooltip','alt']){
    const current=el.getAttribute(key);if(current==null)continue;
    let entry=entries.get(key);if(!entry||entry.rendered!==current)entry={source:current,rendered:current};
    const next=translate(entry.source);entry.rendered=next;entries.set(key,entry);
    if(next!==current)el.setAttribute(key,next);
  }
}
function walk(root){
  if(root.nodeType===3){localizeText(root);return;}
  if(root.nodeType!==1||ignored(root))return;
  localizeAttributes(root);for(const n of root.childNodes)walk(n);
}
let observer;
let onLanguageChange=()=>{};
function refresh(){
  document.documentElement.lang=locale==='fr'?'fr-CA':'en-CA';
  const en=document.getElementById('languageEn'),fr=document.getElementById('languageFr');
  for(const [button,lang] of [[en,'en'],[fr,'fr']])if(button){button.classList.toggle('active',locale===lang);button.setAttribute('aria-pressed',String(locale===lang));}
  walk(document.documentElement);onLanguageChange(locale);
}
export function setLanguage(lang){
  if(!['en','fr'].includes(lang))return;
  locale=lang;try{localStorage.setItem('ros2-language',lang);}catch{}
  if(typeof document!=='undefined')refresh();
}
export function installLocalization(callback=()=>{}){
  onLanguageChange=callback;
  document.getElementById('languageEn')?.addEventListener('click',()=>setLanguage('en'));
  document.getElementById('languageFr')?.addEventListener('click',()=>setLanguage('fr'));
  observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='characterData')localizeText(record.target);
      else if(record.type==='attributes')localizeAttributes(record.target);
      else for(const node of record.addedNodes)walk(node);
    }
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','placeholder','aria-label','data-tooltip','alt']});
  refresh();
}
