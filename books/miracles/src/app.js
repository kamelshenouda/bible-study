/* The Miracles of Jesus: one numbered list. Each row shows the miracle and where Matthew, Mark, Luke and John tell it.
   A row opens to the story points and the verse links. Two filters: Gospel and kind. All totals are counted from the data. */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
const store={get:k=>{try{return localStorage.getItem("miracles-"+k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem("miracles-"+k,v)}catch(e){}}};
let lang=store.get("lang")==="ar"?"ar":"en",theme=store.get("theme")==="light"?"light":"dark";
const isAr=()=>lang==="ar";
let U=isAr()?AR:EN;

const GOSPELS=["MAT","MRK","LUK","JHN"],KINDS=["healing","demons","nature","raising"],TOTAL=MIRACLES.length;
const inG=(m,g)=>m.r.find(r=>r.startsWith(g));
const pick=(o,k)=>isAr()?o[k+"Ar"]:o[k];
/* verse numbers stay left to right inside Arabic text */
const text=s=>esc(s).replace(/\d+:\d+(-\d+)?/g,n=>`<span dir="ltr">${n.replace("-","–")}</span>`);
const refs=r=>`<div class="refs">${r.map(refChip).join("")}</div>`;
const bullets=b=>`<ul>${b.map(x=>`<li>${text(x)}</li>`).join("")}</ul>`;

let gospel="",kind="";const open=new Set();
const fits=(m,g,k)=>(!g||inG(m,g))&&(!k||m.kind===k);
const count=(g,k)=>MIRACLES.filter(m=>fits(m,g,k)).length;

function row(m,i){
  const cells=GOSPELS.map(g=>{const r=inG(m,g),n=U.books[g];
    return r?`<span class="cell on"><b>${n}</b> <span dir="ltr">${r.slice(4).replace("-","–")}</span></span>`
      :`<span class="cell"><b>${n}</b><i title="${U.notIn(n)}"></i></span>`;}).join("");
  const on=open.has(m.id);
  return `<li id="${m.id}" class="${on?"open":""}"><div class="row"><span class="num" aria-hidden="true">${i+1}</span>
   <div class="what"><h2><button type="button" data-open="${m.id}" aria-expanded="${on}" aria-controls="more-${m.id}">${esc(pick(m,"t"))}</button></h2><p>${U.kinds[m.kind]} · ${esc(pick(m,"at"))}</p></div>
   <div class="cells">${cells}</div><span class="chev" aria-hidden="true"></span></div>
   <div class="more" id="more-${m.id}" ${on?"":"hidden"}>${bullets(pick(m,"b"))}${m.n?`<p class="note">${text(pick(m,"n"))}</p>`:""}<h3>${U.read}</h3>${refs(m.r)}</div></li>`;
}
const pill=(attr,v,label,n,on)=>`<button type="button" class="pill" data-${attr}="${v}" aria-pressed="${on}" ${n||on?"":"disabled"}>${label} <span class="n">${n}</span></button>`;
function tools(){
  $("#tools").innerHTML=`<div class="filter" role="group" aria-label="${U.gospel}"><span class="label">${U.gospel}</span><div class="pills">${pill("gospel","",U.all,count("",kind),!gospel)}${GOSPELS.map(g=>pill("gospel",g,U.books[g],count(g,kind),gospel===g)).join("")}</div></div>
   <div class="filter" role="group" aria-label="${U.kind}"><span class="label">${U.kind}</span><div class="pills">${pill("kind","",U.all,count(gospel,""),!kind)}${KINDS.map(k=>pill("kind",k,U.kinds[k],count(gospel,k),kind===k)).join("")}</div></div>
   <p class="showing" aria-live="polite">${U.showing(count(gospel,kind),TOTAL)}${gospel||kind?` <button type="button" class="linkish" data-clear>${U.clear}</button>`:""}</p>`;
}
function filter(){
  tools();
  MIRACLES.forEach(m=>{document.getElementById(m.id).hidden=!fits(m,gospel,kind);});
  const none=!count(gospel,kind);$("#none").hidden=!none;$("#head").hidden=none;
}
function toggle(id,on){
  open[on?"add":"delete"](id);const li=document.getElementById(id);
  li.classList.toggle("open",on);li.querySelector("[data-open]").setAttribute("aria-expanded",on);li.querySelector(".more").hidden=!on;
}
const others=l=>`<ul class="plain">${l.map(x=>`<li><b>${esc(pick(x,"t"))}</b>${refs(x.r)}</li>`).join("")}</ul>`;
function render(){
  const d=document.documentElement;d.lang=lang;d.dir=isAr()?"rtl":"ltr";d.dataset.theme=theme;document.title=U.docTitle;
  $("#brand").textContent=U.brand;$("#lang").textContent=U.langBtn;$("#theme").textContent=theme==="dark"?U.light:U.dark;
  const told=MIRACLES.filter(m=>m.r.length===1).length;
  $("#hero").innerHTML=`<div class="label">${U.eyebrow}</div><h1>${U.h1(TOTAL)}</h1><p class="lead">${U.lead(told)}</p>`;
  $("#head").innerHTML=`<span></span><span>${U.miracle}</span><div class="cells">${GOSPELS.map(g=>`<span>${U.books[g]}</span>`).join("")}</div><span></span>`;
  $("#list").innerHTML=MIRACLES.map(row).join("");$("#none").textContent=U.none;
  $("#others").innerHTML=`<div class="box"><h2>${U.countT}</h2>${bullets(U.count)}</div>
   <h2>${U.groupsT}</h2><p class="sub">${U.groupsSub}</p>${others(OTHERS.groups)}<div class="note">${U.more}${refs(OTHERS.more)}</div>
   <h2>${U.aboutT}</h2><p class="sub">${U.aboutSub}</p>${others(OTHERS.about)}`;
  $("#foot").innerHTML=U.foot.map(x=>`<p>${x}</p>`).join("");
  filter();
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  const refocus=s=>{const x=$(s);if(x)x.focus({preventScroll:true});};
  if(d.open)toggle(d.open,!open.has(d.open));
  else if("gospel" in d){gospel=d.gospel;filter();refocus(`[data-gospel="${gospel}"]`);}
  else if("kind" in d){kind=d.kind;filter();refocus(`[data-kind="${kind}"]`);}
  else if("clear" in d){gospel=kind="";filter();refocus('[data-gospel=""]');}
  else if(b.id==="lang"){lang=isAr()?"en":"ar";U=isAr()?AR:EN;store.set("lang",lang);render();}
  else if(b.id==="theme"){theme=theme==="dark"?"light":"dark";store.set("theme",theme);document.documentElement.dataset.theme=theme;b.textContent=theme==="dark"?U.light:U.dark;}
});
$("#rib").innerHTML=[...Array(10)].map((_,i)=>`<path d="M${560+i*26},-60 C${380+i*30},${160+i*6} ${820-i*22},${300-i*8} ${600+i*40},600" stroke-width="${34-i*2}" opacity="${(.92-i*.06).toFixed(2)}"/>`).join("");
/* a link such as /miracles/#lazarus opens that miracle */
const linked=MIRACLES.find(m=>"#"+m.id===location.hash);if(linked)open.add(linked.id);
render();
if(linked)document.getElementById(linked.id).scrollIntoView();
