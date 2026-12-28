'use strict';
(() => {
 const root=document.documentElement;
 const data=JSON.parse(document.getElementById('page-data').textContent);
 const M=data.messages;
 let dbPromise=null;
 function db(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   try{
    const req=indexedDB.open('small-business-studio-demos',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('values');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(new Error('Storage blocked'));
   }catch(e){reject(e);}
  });
  return dbPromise;
 }
 async function store(mode,key,value){
  const d=await db();
  return new Promise((resolve,reject)=>{
   try{
    const tx=d.transaction('values',mode==='get'?'readonly':'readwrite');
    const s=tx.objectStore('values');
    const req=mode==='get'?s.get(key):mode==='delete'?s.delete(key):s.put(value,key);
    let result;
    req.onsuccess=()=>{result=req.result;};
    tx.oncomplete=()=>resolve(result);
    tx.onerror=()=>reject(tx.error);
    tx.onabort=()=>reject(tx.error||new Error('Storage aborted'));
   }catch(e){reject(e);}
  });
 }
 const form=document.getElementById('demo-form');
 const preview=document.getElementById('preview');
 const status=document.getElementById('draft-status');
 const kind=data.demo;
 const draftKey='draft-'+kind;
 let saved=false,dirty=false,valid=true,ready=false;
 let chain=Promise.resolve();

 function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(cls)n.className=cls;
  return n;
 }
 function values(){
  const out={};
  for(const input of form.querySelectorAll('[data-field]')){
   let v=input.value;
   if(input.maxLength>0)v=v.slice(0,input.maxLength);
   out[input.name]=v;
  }
  return out;
 }
 function fill(v){
  for(const input of form.querySelectorAll('[data-field]')){
   if(typeof v[input.name]!=='string')continue;
   let value=v[input.name];
   if(input.maxLength>0)value=value.slice(0,input.maxLength);
   if(input.tagName==='SELECT'&&!Array.from(input.options).some(o=>o.value===value))continue;
   input.value=value;
  }
 }
 function row(parent,label,value,cls=''){
  const r=el('div',undefined,'line '+cls);
  r.append(el('span',label),el('span',value));parent.append(r);return r;
 }
 function render(){
  if(!form)return;
  const v=values();
  valid=true;
  for(const input of form.querySelectorAll('input[type=number]')){
   let ok=input.value!==''&&input.checkValidity()&&Number.isFinite(Number(input.value));
   if(kind==='quoteflow'&&v.currency==='TWD'&&input.name.startsWith('price')&&!Number.isInteger(Number(input.value)))ok=false;
   input.setAttribute('aria-invalid',ok?'false':'true');
   if(!ok)valid=false;
  }
  const warning=document.getElementById('demo-warning');
  warning.textContent=valid?'':M.invalid;
  preview.replaceChildren();
  preview.append(el('div',M.watermark,'watermark'));
  if(kind==='festivecards'){
   const card=el('div',undefined,'greeting');
   card.append(el('div','2027','year'),el('h2',v.heading));
   if(v.recipient)card.append(el('p',M.dear.replace('{name}',v.recipient),'salutation'));
   card.append(el('p',v.message,'message'));
   if(v.sender)card.append(el('p',M.from.replace('{name}',v.sender),'sender'));
   preview.append(card);
  }else if(kind==='quoteflow'){
   preview.append(el('div',M.quote,'doc-kicker'),el('h2',v.business),el('p',M.client+': '+v.client,'doc-meta'));
   if(!valid){preview.append(el('p',M.invalid));return;}
   const decimals=v.currency==='TWD'?0:2;
   const factor=10**decimals;
   const round=n=>Math.floor(n+0.5+1e-8);
   const fmt=n=>v.currency+' '+(n/factor).toLocaleString(data.lang,{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
   const table=el('table');
   const head=el('tr');
   [M.item,M.qty,M.amount].forEach(x=>head.append(el('th',x)));
   const thead=el('thead');thead.append(head);table.append(head.parentNode);
   const body=el('tbody');let subtotal=0;
   for(const i of [1,2]){
    const amount=round(Number(v['qty'+i])*Number(v['price'+i])*factor);
    subtotal+=amount;
    const tr=el('tr');tr.append(el('td',v['item'+i]),el('td',v['qty'+i]),el('td',fmt(amount)));body.append(tr);
   }
   table.append(body);preview.append(table);
   const discount=round(subtotal*Number(v.discount)/100);
   const tax=round((subtotal-discount)*Number(v.tax)/100);
   const totals=el('div',undefined,'totals');
   row(totals,M.subtotal,fmt(subtotal));
   row(totals,M.discount+' ('+v.discount+'%)','− '+fmt(discount));
   row(totals,M.tax+' ('+v.tax+'%)',fmt(tax));
   row(totals,M.total,fmt(subtotal-discount+tax),'grand');
   preview.append(totals);
  }else if(kind==='menucraft'){
   preview.append(el('h2',v.shop,'menu-title'),el('p',M.menu,'menu-subtitle'));
   for(const i of [1,2,3]){
    const dish=el('div',undefined,'menu-dish');
    const names=el('div');
    names.append(el('strong',v['dish'+i]),el('span',v['trans'+i]));
    const price=el('span',v['price'+i]===''?'—':'NT$'+v['price'+i],'menu-price');
    dish.append(names,price);preview.append(dish);
   }
  }else if(kind==='careerpage'){
   preview.append(el('h2',v.name),el('p',v.role,'resume-role'),el('p',v.summary,'preserve'));
   preview.append(el('h3',M.experience),el('strong',v.company),el('p',v.dates,'doc-meta'),el('p',v.achievement,'preserve'));
   const skills=v.skills.split(/[,，、]/).map(s=>s.trim()).filter(Boolean);
   preview.append(el('h3',M.skills));
   const list=el('div',undefined,'skills');
   skills.slice(0,5).forEach(s=>list.append(el('span',s)));
   preview.append(list);
   if(skills.length>5)warning.textContent=M.skillsLimit;
  }
 }
 function setStatus(text){if(status)status.textContent=text;}
 function persistDraft(){
  if(!form)return Promise.resolve();
  const snapshot={values:values(),language:data.lang};
  saved=true;dirty=false;
  chain=chain.catch(()=>{}).then(()=>store('put',draftKey,snapshot));
  return chain.then(()=>setStatus(M.saved)).catch(()=>{dirty=true;setStatus(M.unavailable);throw new Error('Storage unavailable');});
 }
 function wrapCanvas(ctx,text,width){
  const lines=[];
  for(const para of text.split('\n')){
   let line='';
   const tokens=para.match(/\s+|[^\s\u2e80-\u9fff]+|[\u2e80-\u9fff]/gu)||[];
   for(const token of tokens){
    if(ctx.measureText(line+token).width<=width){line+=token;continue;}
    if(line.trim()){lines.push(line.trimEnd());line='';}
    for(const ch of Array.from(token.trimStart())){
     if(ctx.measureText(line+ch).width>width&&line){lines.push(line);line='';}
     line+=ch;
    }
   }
   lines.push(line.trimEnd());
  }
  return lines;
 }
 async function downloadCard(){
  const v=values(),c=document.createElement('canvas');c.width=600;c.height=800;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#8f302b';ctx.fillRect(0,0,600,800);
  ctx.strokeStyle='#e8c58e';ctx.lineWidth=2;ctx.strokeRect(24,24,552,752);
  ctx.fillStyle='#fff5df';ctx.textAlign='center';ctx.textBaseline='top';
  const font='"Noto Sans CJK TC","Microsoft JhengHei","PingFang TC","Microsoft YaHei",sans-serif';
  ctx.font='bold 92px Georgia,serif';ctx.fillText('2027',300,100);
  const content=document.createElement('canvas');content.width=600;content.height=2400;
  const cc=content.getContext('2d');
  cc.fillStyle='#fff5df';cc.textAlign='center';cc.textBaseline='top';
  let y=0;
  function block(text,size,gap){
   cc.font=(size>=36?'bold ':'')+size+'px '+font;
   for(const line of wrapCanvas(cc,text,480)){cc.fillText(line,300,y);y+=size*1.35;}
   y+=gap;
  }
  block(v.heading,38,28);
  if(v.recipient)block(M.dear.replace('{name}',v.recipient),24,18);
  block(v.message,24,24);
  if(v.sender)block(M.from.replace('{name}',v.sender),22,0);
  const scale=Math.min(1,465/Math.max(1,y));
  ctx.drawImage(content,0,0,600,Math.max(1,y),300-300*scale,255,600*scale,Math.max(1,y)*scale);
  ctx.fillStyle='#f2d7b0';ctx.font='bold 18px '+font;ctx.fillText(M.watermark,300,745);
  const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('Image failed')),'image/png'));
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='greeting-card-demo.png';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }

 const initialized=(async()=>{
  try{
   const preferred=await store('get','language');
   if(preferred&&preferred!==data.lang){
    const link=Array.from(document.querySelectorAll('[data-lang]')).find(a=>a.dataset.lang===preferred);
    if(link){
     const banner=document.getElementById('language-notice');
     const a=banner.querySelector('a');a.href=link.href;a.dataset.lang=preferred;
     a.textContent=M.preferred+' — '+link.textContent;
     banner.hidden=false;
    }
   }
  }catch(e){}
  if(form){
   try{
    const draft=await store('get',draftKey);
    if(draft&&draft.values&&!dirty){fill(draft.values);saved=true;setStatus(M.saved);}
   }catch(e){setStatus(M.unavailable);}
   render();
  }
  ready=true;
  document.body.dataset.ready='true';
 })();

 document.addEventListener('click',async e=>{
  const link=e.target.closest('a[data-lang]');
  if(!link||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  await initialized;
  try{
   await store('put','language',link.dataset.lang);
   if(form&&(saved||dirty))await persistDraft();
   location.href=link.href;
  }catch(err){
   if(form&&dirty){
    setStatus(M.unavailable);
    // Keep unsaved work on the page rather than discarding it.
    return;
   }
   location.href=link.href;
  }
 });
 document.getElementById('dismiss-language').addEventListener('click',()=>{document.getElementById('language-notice').hidden=true;});

 if(form){
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('change',()=>render());
  form.addEventListener('input',()=>{
   dirty=true;render();
   if(saved)persistDraft().catch(()=>{});
   else setStatus(M.unsaved);
  });
  document.getElementById('save-draft').addEventListener('click',async()=>{await initialized;persistDraft().catch(()=>{});});
  document.getElementById('clear-draft').addEventListener('click',async()=>{
   await initialized;
   try{
    await chain.catch(()=>{});
    await store('delete',draftKey);
    saved=false;dirty=false;form.reset();render();setStatus(M.cleared);
   }catch(e){setStatus(M.unavailable);}
  });
  const download=document.getElementById('download-card');
  if(download)download.addEventListener('click',()=>downloadCard().catch(()=>setStatus(M.downloadError)));
  window.addEventListener('beforeunload',e=>{
   if(ready&&dirty){e.preventDefault();e.returnValue='';}
  });
  render();
 }
})();
