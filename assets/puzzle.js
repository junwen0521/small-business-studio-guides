'use strict';
(() => {
 const data=JSON.parse(document.getElementById('page-data').textContent);
 if(!data.puzzle)return;
 const M=data.puzzle;
 const $=id=>document.getElementById(id);
 const title=$('puzzle-title'),words=$('puzzle-words'),grid=$('puzzle-grid');
 const key='small-business-studio-puzzle-demo';
 const size=8;
 let cells=[],placements=[],answers=false;
 const validWord=/^(?:[A-Z]|[\u3400-\u9fff]){2,6}$/u;

 function save(){
  try{sessionStorage.setItem(key,JSON.stringify({title:title.value,words:words.value,titleEdited:title.dataset.edited==='1',wordsEdited:words.dataset.edited==='1'}));}catch(e){}
 }
 function parse(){
  const list=words.value.split(/\r?\n/).map(w=>w.trim().toUpperCase()).filter(Boolean);
  if(list.length<1||list.length>4||new Set(list).size!==list.length||list.some(w=>!validWord.test(w)))return null;
  return list;
 }
 function rand(n){return Math.floor(Math.random()*n);}
 function generate(){
  const list=parse();
  answers=false;
  if(!list){
   $('puzzle-warning').textContent=M.invalid;
   words.setAttribute('aria-invalid','true');
   grid.replaceChildren();$('puzzle-list').replaceChildren();
   $('puzzle-status').textContent='';
   cells=[];placements=[];updateAnswer();return;
  }
  $('puzzle-warning').textContent='';words.setAttribute('aria-invalid','false');
  cells=Array.from({length:size},()=>Array(size).fill(''));
  placements=[];
  for(const word of [...list].sort((a,b)=>Array.from(b).length-Array.from(a).length)){
   const chars=Array.from(word),options=[];
   for(const [dr,dc] of [[0,1],[1,0]]){
    for(let r=0;r<size;r++)for(let c=0;c<size;c++){
     if(r+dr*(chars.length-1)>=size||c+dc*(chars.length-1)>=size)continue;
     const pos=chars.map((ch,i)=>[r+dr*i,c+dc*i]);
     if(pos.every(([y,x],i)=>cells[y][x]===''||cells[y][x]===chars[i]))options.push(pos);
    }
   }
   if(!options.length){generate();return;}
   const pos=options[rand(options.length)];
   pos.forEach(([r,c],i)=>cells[r][c]=chars[i]);
   placements.push({word,pos});
  }
  const filler=data.lang==='en'?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':data.lang==='zh-hant'?'日月星風花草山水火田木雨':'日月星风花草山水火田木雨';
  const f=Array.from(filler);
  for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(!cells[r][c])cells[r][c]=f[rand(f.length)];
  const ul=$('puzzle-list');ul.replaceChildren();
  for(const w of list){const li=document.createElement('li');li.textContent=w;ul.append(li);}
  draw();
  $('puzzle-status').textContent=M.ready;
 }
 function draw(){
  const marked=new Set();
  if(answers)for(const p of placements)for(const [r,c] of p.pos)marked.add(r+','+c);
  grid.replaceChildren();
  cells.forEach((row,r)=>{
   const tr=document.createElement('div');tr.className='puzzle-row';tr.setAttribute('role','row');
   row.forEach((ch,c)=>{
    const cell=document.createElement('span');cell.setAttribute('role','gridcell');cell.textContent=ch;
    if(marked.has(r+','+c))cell.className='puzzle-found';
    tr.append(cell);
   });
   grid.append(tr);
  });
  updateAnswer();
 }
 function updateAnswer(){
  $('puzzle-answer').textContent=answers?M.hide:M.show;
  $('puzzle-answer').setAttribute('aria-pressed',answers?'true':'false');
  $('puzzle-answer').disabled=!cells.length;
 }
 function heading(){$('puzzle-heading').textContent=title.value.trim()||M.defaultTitle;}
 try{
  const saved=JSON.parse(sessionStorage.getItem(key)||'null');
  if(saved){
   if(saved.titleEdited&&typeof saved.title==='string'){title.value=saved.title.slice(0,60);title.dataset.edited='1';}
   if(saved.wordsEdited&&typeof saved.words==='string'){words.value=saved.words.slice(0,200);words.dataset.edited='1';}
  }
 }catch(e){}
 $('puzzle-form').addEventListener('submit',e=>e.preventDefault());
 title.addEventListener('input',()=>{title.value=title.value.slice(0,60);title.dataset.edited='1';heading();save();});
 words.addEventListener('input',()=>{words.dataset.edited='1';save();generate();});
 $('puzzle-generate').addEventListener('click',generate);
 $('puzzle-answer').addEventListener('click',()=>{answers=!answers;draw();});
 $('puzzle-reset').addEventListener('click',()=>{
  try{sessionStorage.removeItem(key);}catch(e){}
  title.value=M.defaultTitle;words.value=M.defaultWords;
  delete title.dataset.edited;delete words.dataset.edited;
  heading();generate();
 });
 heading();generate();
 $('puzzle-status').textContent='';
})();
