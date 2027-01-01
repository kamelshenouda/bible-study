/* Adam to Jesus: the main line runs down the middle, side branches stand beside it.
   Choosing a person opens a card and lights the way from that person down to Jesus.
   PEOPLE are the 74 to know first. NAMES is everyone in the family; they open family by family, from top to bottom. */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
const store={get:k=>{try{return localStorage.getItem("adam-to-jesus-"+k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem("adam-to-jesus-"+k,v)}catch(e){}}};
let lang=store.get("lang")==="ar"?"ar":"en",theme=store.get("theme")==="light"?"light":"dark";
const isAr=()=>lang==="ar";
let U=isAr()?AR:EN;
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow=()=>innerWidth<=1100; /* the card is a bottom sheet (same width as in shared/family/style.css) */

const P=Object.fromEntries(PEOPLE.map(p=>[p.id,p]));
const LINE=PEOPLE.filter(p=>p.m).map(p=>p.id);
const wives=id=>PEOPLE.filter(p=>p.of===id).map(p=>p.id);
const kids=id=>PEOPLE.filter(p=>p.p===id&&!p.m).map(p=>p.id);
/* everyone: k is 1 when the names in between are not given, 2 for a people */
const N={};for(const [id,p,en,ar,v,k=0] of NAMES)N[id]={id,p,en,ar,v,k};
const NK={};for(const id in N)(NK[N[id].p]??=[]).push(id);
const under=id=>NK[id]||[];
const FULL=[];for(let k="jesus";k;k=N[k].p)FULL.unshift(k); /* the whole line, with the names in between */
const between=id=>{const i=LINE.indexOf(id);return i?FULL.slice(FULL.indexOf(LINE[i-1])+1,FULL.indexOf(id)):[];};
/* how many names a family adds: it stops where the main line goes on */
const COUNT={};const count=id=>COUNT[id]??=under(id).reduce((n,k)=>n+(P[k]&&P[k].m?0:1+count(k)),0);
const key=id=>!!(P[id]||NOTES[id]);
const nm=id=>{const p=P[id]||N[id];return isAr()?p.ar:p.en;};
const pick=a=>a[isAr()?1:0];
/* the way to Jesus: up the branch to the main line, then down it */
function route(id){
  const up=[];let k=id;
  if(!P[id]){for(;!P[k]&&!FULL.includes(k);k=N[k].p)up.push(k);
    return P[k]?[...up,...route(k)]:[...up,k,...LINE.filter(m=>FULL.indexOf(m)>FULL.indexOf(k))];}
  if(P[k].of){up.push(k);k=P[k].child&&P[k].child!=="jesus"?P[k].child:P[k].of;if(id==="mary")return ["mary","jesus"];}
  for(;!P[k].m;k=P[k].p)up.push(k);
  return [...up,...LINE.slice(LINE.indexOf(k))];
}
const joint=id=>{while(!FULL.includes(id))id=(P[id]||N[id]).p;return id;}; /* where the branch meets the line */

let sel=null;const openGaps=new Set();
let fam=null; /* the open family: {root, path: the names opened under it, all: every name at once} */

/* relatives by marriage and mothers: [relation, verse, names] */
const family=id=>FAMILY[id].map(([rel,v,names])=>`<div class="kin"><p><b>${U.kin[rel]}:</b> ${names.length?names.map(n=>esc(pick(n))).join(isAr()?"، ":", "):U.noName[rel]}</p>${sceneRef(v)}</div>`).join("");

/* ---------- a whole family, from top to bottom ---------- */
const chip=(id,on)=>{const m=P[id]&&P[id].m,n=m?0:count(id);return `<button type="button" class="name${m?" line":key(id)?" key":""}${on?" open":""}" data-name="${id}"${n?` aria-expanded="${!!on}"`:""}>${esc(nm(id))}${n?`<small dir="ltr">${n}</small>`:""}</button>`;};
/* the names under a person: children first, then those who are only said to be from that family */
function names(id,draw){
  const far=under(id).filter(k=>N[k].k&1),near=under(id).filter(k=>!(N[k].k&1)),row=a=>`<div class="names">${a.map(draw).join("")}</div>`;
  return (near.length?`<h3>${U.under(esc(nm(id)))}</h3>${row(near)}`:"")+(far.length?`<h3>${(near.length?U.alsoFrom:U.child)(esc(nm(id)),1)}</h3>${row(far)}`:"");
}
/* the families that can be opened after a row: the people standing beside it, and its own person if more names hang there */
const roots=(id,i)=>[...(i?kids(LINE[i-1]):[]),...(under(id).some(k=>!P[k]&&!FULL.includes(k))||between(LINE[i+1]||"adam").some(g=>under(g).length>1)?[id]:[])].filter(count);
function famHTML(id,i){
  const r=roots(id,i);if(!r.length)return "";
  const on=fam&&r.includes(fam.root);
  return `<div class="gap fam" data-fam="${id}"><span class="label">${U.every}</span><div class="names">${r.map(x=>`<button type="button" class="name key${on&&fam.root===x?" open":""}" data-root="${x}" aria-expanded="${!!on&&fam.root===x}">${esc(nm(x))}<small dir="ltr">${count(x)}</small></button>`).join("")}</div>${on?panel():""}</div>`;
}
function panel(){
  const {root,path,all}=fam;let h=`<div class="panel"><p class="hint">${U.famHint}</p><button type="button" class="linkish" data-all>${all?U.byFamily:U.showAll(count(root))}</button>`;
  if(all){(function down(id){const k=under(id);if(!k.length||(P[id]&&P[id].m&&id!==root))return;
    h+=`<div class="block">${names(id,x=>chip(x))}</div>`;k.forEach(down);})(root);}
  else [root,...path].forEach((id,i,a)=>{if(under(id).length)h+=`<div class="level">${names(id,x=>chip(x,x===a[i+1]))}</div>`;});
  return h+"</div>";
}
/* open a name, and go on down while there is only one name to open */
function extend(path,id){path=[...path,id];for(let k=under(id);k.length===1&&!(P[k[0]]&&P[k[0]].m)&&under(k[0]).length;k=under(k[0]))path.push(k[0]);return path;}
/* the family a name belongs to on this page, opened down to that name */
function place(id){
  const up=[];let k=id;for(;!(P[k]&&P[k].m);k=N[k].p)up.unshift(k);
  const i=LINE.indexOf(k),root=up[0]&&P[up[0]]&&roots(LINE[i+1],i+1).includes(up[0])?up.shift():k;
  if(!roots(root,LINE.indexOf(root)).includes(root)&&root===k)return null;
  return {root,path:up,all:false};
}
function openName(id){ /* a name inside the open family */
  if(P[id]&&P[id].m||!count(id)){choose(id);return;}
  const levels=[fam.root,...fam.path],at=levels.findIndex(x=>under(x).includes(id));
  if(fam.all||at<0){choose(id);return;}
  if(fam.path[at]===id){choose(id);return;} /* open already: its card */
  fam.path=extend(fam.path.slice(0,at),id);const y=$(`.panel [data-name="${id}"]`).getBoundingClientRect().top;
  drawTree();const b=$(`.panel [data-name="${id}"]`);scrollBy(0,b.getBoundingClientRect().top-y);b.focus({preventScroll:true});
}
function goTo(id){ /* any name, from the search or a card */
  if(!P[id]){if(FULL.includes(id))openGaps.add(LINE.find(m=>FULL.indexOf(m)>FULL.indexOf(id)));else fam=place(id);drawTree();}
  choose(id);
}

/* ---------- the tree ---------- */
const btn=(id,cls)=>`<button type="button" class="node ${cls}" data-id="${id}">${esc(nm(id))}</button>`;
function side(ids,where){
  return `<div class="side ${where}">${ids.map(id=>{const k=kids(id);
    const list=(a)=>a.map(x=>btn(x,"leaf"+(P[x].far?" far":""))+(kids(x).length?`<div class="desc in">${list(kids(x))}</div>`:"")).join("");
    return `<div class="branch">${btn(id,"bx"+(P[id].far?" far":""))}${k.length?`<div class="desc">${list(k)}</div>`:""}</div>`;}).join("")}</div>`;
}
function drawTree(){
  let h='<svg id="links" aria-hidden="true"></svg>',alt=0;
  LINE.forEach((id,i)=>{
    const ch=CHAPTERS.findIndex(c=>c.from===id),p=P[id];
    if(ch>=0)h+=`<div class="chap" data-chap="${ch}"><span class="label">${U.part(ch+1,CHAPTERS.length)}</span><h2>${esc(isAr()?CHAPTERS[ch].tAr:CHAPTERS[ch].t)}</h2></div>`;
    if(p.gap)h+=`<div class="gap"><button type="button" data-gap="${id}" aria-expanded="${openGaps.has(id)}">${U.more(p.gap.length)}</button>${openGaps.has(id)?`<ol aria-label="${U.moreLabel}">${between(id).map(g=>`<li><button type="button" class="name${key(g)?" key":""}" data-name="${g}">${esc(nm(g))}</button></li>`).join("")}</ol>`:""}</div>`;
    const s=i?kids(LINE[i-1]):[];let L=[],R=[];
    if(s.length===1)(alt++%2?R:L).push(s[0]);else{L=s.slice(0,Math.floor(s.length/2));R=s.slice(L.length);}
    h+=`<div class="row" data-row="${id}">${side(L,"a")}<div class="pair${id==="jesus"?" goal":""}">${btn(id,"main")}${wives(id).map(w=>btn(w,"wife")).join("")}</div>${side(R,"b")}</div>`;
    h+=famHTML(id,i);
  });
  $("#tree").innerHTML=h;links();light();
}
/* lines are measured from the boxes, so they follow any width and both directions */
function links(){
  const t=$("#tree"),o=t.getBoundingClientRect(),svg=$("#links");if(!o.width)return;
  svg.setAttribute("width",o.width);svg.setAttribute("height",o.height);
  const box=el=>{const r=el.getBoundingClientRect();return {l:r.left-o.left,r:r.right-o.left,t:r.top-o.top,b:r.bottom-o.top,x:(r.left+r.right)/2-o.left,y:(r.top+r.bottom)/2-o.top};};
  const pair=id=>box(t.querySelector(`[data-row="${id}"] .pair`)),node=id=>box(t.querySelector(`[data-id="${id}"]`));
  let h="";const f=n=>n.toFixed(1);
  const add=(id,d,cls)=>{h+=`<path data-to="${id}" class="${cls}" d="${d}"/>`;};
  LINE.forEach((id,i)=>{
    if(!i)return;const a=pair(LINE[i-1]),b=pair(id),mid=a.x,s=kids(LINE[i-1]);
    /* branches leave the line just above their row, then run down one rail beside the column */
    for(const k of s){const c=node(k),left=c.x<mid,col=box(t.querySelector(`[data-id="${k}"]`).closest(".side")),rail=left?col.r+9:col.l-9,edge=left?c.r:c.l,y0=b.t-13,dir=left?-1:1;
      add(k,`M${f(mid)} ${f(y0-14)}Q${f(mid)} ${f(y0)} ${f(mid+dir*14)} ${f(y0)}H${f(rail-dir*8)}Q${f(rail)} ${f(y0)} ${f(rail)} ${f(y0+8)}V${f(c.y-7)}Q${f(rail)} ${f(c.y)} ${f(rail+dir*7)} ${f(c.y)}H${f(edge)}`,"link"+(P[k].far?" far":""));
      (function down(p){const q=node(p),rtl=isAr();for(const k2 of kids(p)){const d=node(k2),st=rtl?d.r:d.l,rx=st+(rtl?5:-5),dx=rtl?-6:6;
        add(k2,`M${f(rx)} ${f(q.b)}V${f(d.y-6)}Q${f(rx)} ${f(d.y)} ${f(rx+dx)} ${f(d.y)}H${f(st+(rtl?-3:3))}`,"link"+(P[k2].far?" far":""));down(k2);}})(k);
    }
    /* the line pauses for the part titles and the "more names" buttons */
    let d="",y=a.b;for(let el=t.querySelector(`[data-row="${LINE[i-1]}"]`).nextElementSibling;el&&el.dataset.row!==id;el=el.nextElementSibling){const q=box(el);d+=`M${f(mid)} ${f(y)}V${f(q.t-3)}`;y=q.b+3;}
    add(id,`${d}M${f(mid)} ${f(y)}V${f(b.t)}`,"link thick");
  });
  svg.innerHTML=h;light();
}
function light(){
  const r=sel?route(sel):[],on=new Set(r);
  /* the whole branch is lit up to the line, so its joining person is included */
  if(sel&&P[sel]&&P[sel].of&&P[sel].child)on.add(P[sel].of);
  $("#tree").classList.toggle("picked",!!sel);
  document.querySelectorAll("#tree .node,#tree .name[data-name]").forEach(b=>{const id=b.dataset.id||b.dataset.name;b.classList.toggle("lit",on.has(id));if(id===sel)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});
  let k=sel&&(P[sel]&&P[sel].of||joint(sel));while(k&&!(P[k]&&P[k].m))k=N[k].p;
  const start=sel?LINE.indexOf(k):-1;
  document.querySelectorAll("#links path").forEach(p=>{const id=p.dataset.to,i=LINE.indexOf(id);p.classList.toggle("lit",!!sel&&(i>=0?i>start:on.has(id)));});
  document.querySelectorAll("#links path.lit").forEach(p=>p.parentNode.append(p));
}

/* ---------- the card ---------- */
function says(id){
  const p=P[id];
  if(!p)return FULL.includes(id)?U.onLine:U.side(esc(nm(joint(id))));
  if(id==="jesus")return U.self;if(id==="mary")return U.mother();
  if(p.of)return p.child?U.wife(esc(nm(p.of)),esc(nm(p.child))):U.wifeOff(esc(nm(p.of)));
  return p.m?U.onLine:U.side(esc(nm(joint(id))));
}
function card(){
  const c=$("#card");c.hidden=!sel;if(!sel)return;
  const p=P[sel]||N[sel],i=PEOPLE.indexOf(p),r=route(sel),k=under(sel);
  const far=p.far?U.far[p.far[0]](esc(nm(p.p))):!P[sel]?U.child(esc(nm(p.p)),p.k):"";
  const why=P[sel]?pick(p.w):NOTES[sel]?pick(NOTES[sel]):"",read=P[sel]?[p.v,p.also]:NOTES[sel]?[NOTES[sel][2],p.v===NOTES[sel][2]?null:p.v]:[p.v];
  c.innerHTML=`<button class="x" data-close aria-label="${U.close}">×</button><div class="in">
   ${far?`<div class="label">${far}</div>`:""}<h2>${esc(nm(sel))}</h2><p class="other" ${isAr()?'lang="en" dir="ltr"':'lang="ar" dir="rtl"'}>${esc(isAr()?p.en:p.ar)}</p>
   ${why?`<p class="why">${esc(why)}</p>`:""}
   <h3>${U.how(esc(nm(sel)))}</h3><p class="says">${says(sel)}</p>
   ${r.length>1?`<div class="chips line">${r.map(id=>`<button class="chip${P[id]&&P[id].m?" on":""}" data-go="${id}">${esc(nm(id))}</button>`).join('<span aria-hidden="true">›</span>')}</div>`:""}
   ${p.r&&p.r!==p.v?`<div class="refs">${refChip(p.r)}</div>`:""}
   <h3>${why?U.read:U.where}</h3><div class="refs">${read.filter(Boolean).map(refChip).join("")}</div>${k.length?`${names(sel,x=>`<button type="button" class="name${key(x)?" key":""}" data-go="${x}">${esc(nm(x))}</button>`)}`:""}${FAMILY[sel]?`<h3>${U.fam(esc(nm(sel)))}</h3>${family(sel)}`:""}${p.more?`<p class="more"><a href="${p.more}?lang=${lang}">${U.nations}</a></p>`:""}</div>
   ${P[sel]?`<div class="ctl"><button class="pill" data-step="-1" aria-label="${U.prev}" ${i?"":"disabled"}>${isAr()?"→":"←"}</button><button class="pill" data-step="1" aria-label="${U.next}" ${i<PEOPLE.length-1?"":"disabled"}>${isAr()?"←":"→"}</button><div class="prog"><i style="width:${(i+1)/PEOPLE.length*100}%"></i></div></div>`:`<div class="ctl"><button class="pill" data-go="${p.p}">↑ ${esc(nm(p.p))}</button></div>`}`;
}
function choose(id){
  if(vFor)hideV(true);
  sel=id;card();light();
  const el=$(`#tree .panel [data-name="${id}"]`)||$(`#tree [data-id="${id}"]`)||$(`#tree [data-name="${id}"]`);if(!el)return;const r=el.getBoundingClientRect(),free=innerHeight-70-(narrow()?$("#card").offsetHeight:0);
  /* on a wide screen the card stands on the side away from the name */
  $("#card").classList.toggle("start",(r.left+r.width/2>innerWidth/2+40)!==isAr()&&Math.abs(r.left+r.width/2-innerWidth/2)>40);
  if(r.top<80||r.bottom>70+free-20)scrollTo({top:scrollY+r.top-70-free*.35,behavior:RM?"auto":"smooth"});
}
function shut(){sel=null;card();light();}

/* ---------- finding a person ---------- */
const plain=s=>s.toLowerCase().replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[^\p{L}\p{N} ]/gu,"").trim();
const FIND=[...PEOPLE.map(p=>({id:p.id,n:[p.en,p.ar]})),...Object.keys(N).filter(id=>!P[id]).sort((a,b)=>key(b)-key(a)).map(id=>({id,n:[N[id].en,N[id].ar]})),...Object.entries(FAMILY).flatMap(([id,g])=>g.flatMap(k=>k[2].map(n=>({fam:id,n}))))];
/* whose child, and from which well-known family, to tell people of the same name apart */
const whose=id=>{const p=N[id].p;let k=p;while(!P[k])k=N[k].p;return [p,k].filter((x,i,a)=>a.indexOf(x)===i).map(x=>esc(nm(x))).join(" · ");};
function results(){
  const q=plain($("#q").value),out=$("#hits");out.hidden=!q;if(!q)return;
  const at=x=>x.n.some(n=>plain(n)===q)?0:1,hit=FIND.filter(x=>x.n.some(n=>plain(n).split(" ").some(w=>w.startsWith(q))||plain(n).startsWith(q))).sort((a,b)=>at(a)-at(b)).slice(0,40);
  out.innerHTML=hit.length?hit.map(x=>`<button type="button" data-go="${x.id||x.fam}"${x.id&&key(x.id)?' class="key"':""}>${esc(pick(x.n))}${x.fam?` <small>${U.fam(esc(nm(x.fam)))}</small>`:x.id==="joseph"||x.id==="joseph-m"?` <small>${esc(nm(x.id==="joseph"?"jacob":"mary"))}</small>`:P[x.id]?"":` <small>${whose(x.id)}</small>`}</button>`).join(""):`<p>${U.none}</p>`;
}
function clearFind(){$("#q").value="";$("#hits").hidden=true;}

/* ---------- page text ---------- */
function render(){
  const d=document.documentElement;d.lang=lang;d.dir=isAr()?"rtl":"ltr";d.dataset.theme=theme;document.title=U.docTitle;
  $("#brand").textContent=U.brand;$("#lang").textContent=U.langBtn;$("#theme").textContent=theme==="dark"?U.light:U.dark;
  $("#hero").innerHTML=`<div class="label">${U.eyebrow}</div><h1>${U.h1}</h1><p class="lead">${U.lead(PEOPLE.length,Object.keys(N).length+PEOPLE.filter(p=>!N[p.id]).length)}</p>`;
  $("#find").innerHTML=`<div class="search"><input id="q" type="search" autocomplete="off" placeholder="${U.find}" aria-label="${U.find}"><div id="hits" hidden></div></div><div class="tries"><button type="button" class="pill solid" data-go="adam">${U.start}</button><span>${U.try}</span>${["ruth","moses","esther"].map(x=>`<button type="button" class="pill" data-go="${x}">${esc(nm(x))}</button>`).join("")}</div>`;
  $("#talk").innerHTML=`<h2>${U.talk}</h2><p class="sub">${U.talkSub}</p><ol class="scenes">${CHAPTERS.map((c,i)=>`<li><span class="num" aria-hidden="true">${i+1}</span><div><h3>${esc(isAr()?c.tAr:c.t)}</h3><p class="ask">${esc(isAr()?c.qAr:c.q)}</p><div class="refs">${refChip(c.v)}</div></div></li>`).join("")}</ol>`;
  $("#know").innerHTML=`<div class="box"><div class="label">${U.know}</div>${U.notes.map(x=>`<p>${x}</p>`).join("")}<div class="refs">${U.noteRefs.map(refChip).join("")}</div></div>`;
  $("#foot").innerHTML=U.foot.map(x=>`<p>${x}</p>`).join("");
  drawTree();card();
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b){if(!e.target.closest(".search"))$("#hits").hidden=true;return;}const d=b.dataset;
  if(d.id)d.id===sel?shut():choose(d.id);
  else if(d.go){clearFind();goTo(d.go);}
  else if(d.name)d.name===sel?shut():fam&&b.closest(".panel")?openName(d.name):choose(d.name);
  else if(d.root){fam=fam&&fam.root===d.root?null:{root:d.root,path:[],all:false};const y=b.getBoundingClientRect().top;drawTree();const n=$(`[data-root="${d.root}"]`);scrollBy(0,n.getBoundingClientRect().top-y);n.focus({preventScroll:true});}
  else if("all" in d){fam.all=!fam.all;drawTree();$("[data-all]").focus({preventScroll:true});}
  else if(d.gap){openGaps.has(d.gap)?openGaps.delete(d.gap):openGaps.add(d.gap);drawTree();$(`[data-gap="${d.gap}"]`).focus({preventScroll:true});}
  else if(d.step)choose(PEOPLE[PEOPLE.indexOf(P[sel])+ +d.step].id);
  else if("close" in d)shut();
  else if(b.id==="lang"){lang=isAr()?"en":"ar";U=isAr()?AR:EN;store.set("lang",lang);render();}
  else if(b.id==="theme"){theme=theme==="dark"?"light":"dark";store.set("theme",theme);document.documentElement.dataset.theme=theme;b.textContent=theme==="dark"?U.light:U.dark;}
});
document.addEventListener("input",e=>{if(e.target.id==="q")results();});
document.addEventListener("keydown",e=>{
  if(e.target.id==="q"&&e.key==="Enter"){const f=$("#hits button");if(f){e.target.blur();f.click();}}
  else if(e.key==="Escape"&&!vFor){if(!$("#hits").hidden)clearFind();else if(sel)shut();}
});
$("#rib").innerHTML=[...Array(10)].map((_,i)=>`<path d="M${560+i*26},-60 C${380+i*30},${160+i*6} ${820-i*22},${300-i*8} ${600+i*40},600" stroke-width="${34-i*2}" opacity="${(.92-i*.06).toFixed(2)}"/>`).join("");
render();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(links);
new ResizeObserver(links).observe($("#tree"));
