/* ---------- rendering ---------- */
const $=s=>document.querySelector(s);
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");
/*@strings*/
let lang="en",U=EN,MM=M,GG=GROUPS;
const isAr=()=>lang==="ar";
function loc(m){
  if(!isAr())return {...m,tagL:m.tag,yrL:m.yr.replace("c. ","")};
  const a=AR.m[m.id];
  return {...m,title:a.title,hook:a.hook,thread:a.thread,note:a.note,vision:a.vision,date:a.date,
    scenes:m.scenes.map((s,i)=>({r:s.r,t:a.s[i][0],b:a.s[i][1]})),
    tagL:m.ch?U.daniel+" "+m.ch:(m.tag==="Backstory"?U.backstory:U.meanwhile),
    yrL:a.yr||m.yr.replace("c. ","")};
}
function ref(code){
  const m=code.match(/^(\w+) (\d+)(?::([\d-]+))?$/);
  const [,bk,ch,v]=m;
  const num=ch+(v?":"+v.replace("-","–"):"");
  const tail=bk+"."+ch+(v?"."+v:"");
  return {label:`${U.books[bk]} <span dir="ltr">${num}</span>`,plain:U.books[bk]+" "+num,
    nlt:"https://www.bible.com/bible/116/"+tail+".NLT",avd:"https://www.bible.com/bible/13/"+tail+".AVD"};
}
function refChip(code){
  const r=ref(code);
  return `<span class="ref"><b>${r.label}</b><a href="${r.nlt}" target="_blank" rel="noopener" data-nlt="${code}" aria-label="${r.plain} NLT">NLT</a><a href="${r.avd}" target="_blank" rel="noopener" data-avd="${code}" aria-label="${r.plain} AVD">AVD</a></span>`;
}
function sceneRef(code){
  const r=ref(code);
  return `<p class="sref">${r.label} · <a href="${r.nlt}" target="_blank" rel="noopener" data-nlt="${code}">NLT</a> · <a href="${r.avd}" target="_blank" rel="noopener" data-avd="${code}">AVD</a></p>`;
}
const ORDER=M.map(m=>m.id);
let view="timeline";
const open=new Set();
const Y=Object.fromEntries(M.map(m=>[m.id,m.y]));
let thread=null;
/* Daniel's age: about 15 in 605 BC (Daniel 1:4 "young men"), so born about 620 BC. Date uncertainty per milestone (± years) and its basis. */
const DATEU={jehoiakim:[0,"hist"],year605:[0,"jer46"],jehoiakim598:[1,"k24"],jehoiachin597:[0,"k24b"],exile597:[3,"ex"],fall586:[0,"k25"],jehoiachin:[1,"k25b"],cyrus:[1,"ez1"]};
const CHU={1:[1,"d1"],2:[1,"d2"],3:[10,"d3"],4:[8,"d4"],5:[0,"d5"],6:[1,"d6"],7:[1,"d7"],8:[1,"d8"],9:[1,"d9"],10:[1,"d10"],11:[1,"d10"],12:[1,"d10"]};
function age(m){
  const y=m.id==="year605"?605:Y[m.id];
  if(m.id==="josiah")return {born:true};
  if(y>620)return {before:true};
  const [u,b]=m.ch?CHU[m.ch]:DATEU[m.id],a=Math.round(620-y),e=2+u;
  return {a,u,b,e,lo:Math.max(0,a-e),hi:a+e,p:Math.max(0,Math.round(100*(1-e/a)))};
}
function ageChip(m){
  const g=age(m);
  if(g.before)return `<span class="agec off" data-age="${m.id}" tabindex="0">${U.ageBefore}</span>`;
  if(g.born)return `<span class="agec" data-age="${m.id}" tabindex="0">${U.ageBorn}</span>`;
  return `<span class="agec" data-age="${m.id}" tabindex="0">${U.ageL(`<b dir="ltr">${g.a}</b>`)}<i>·</i><span class="acc acc${g.p>=90?3:g.p>=75?2:1}">${U.accL(g.p)}</span></span>`;
}
function ageTip(id){
  const m=byId(id),g=age(m);
  if(g.before)return [U.ageTipT,U.ageBefore,U.ageBeforeP];
  if(g.born)return [U.ageTipT,U.ageBorn,U.ageBornP];
  return [U.ageTipT,U.ageRange(g.a,g.lo,g.hi,g.p),U.ageTipP(U.dateBasis[g.b],g.u,g.e)];
}
const byId=id=>MM.find(m=>m.id===id);
const yr=m=>`<span dir="ltr">${m.yrL}</span><small>${U.bc}</small>`;
const chip=m=>`<span class="chip ${m.ch?"d":""}">${m.tagL}</span>`;
let sel="hezekiah",dragMoved=false,layout="river",dOpen=null;
const NW=230,TIPS=[];
const xs=y=>y>=695?(720-y)/25*9:y>=612?9+(695-y)/83*16:y>=545?25+(612-y)/67*45:70+(545-y)/17*30;
const inv=p=>p<9?720-p/9*25:p<25?695-(p-9)/16*83:p<70?612-(p-25)/45*67:545-(p-70)/30*17;
const REIGNS={J:[[715,697,"Hezekiah"],[697,642,"Manasseh"],[642,640,"@Amon"],[640,609,"Josiah"],[609,598,"Jehoiakim"],[598,597,"@Jehoiachin"],[597,586,"Zedekiah"]],
 B:[[605,562,"Nebuchadnezzar"],[562,560,"#Evil"],[560,556,"#Neri"],[556,539,"Nabonidus · Belshazzar"]],P:[[539,528,"Cyrus"]]};
let introDone=false,playing=false,raf=0;
const kname=n=>n[0]==="@"?U.xk[n.slice(1)]:n[0]==="#"?U.tips[n.slice(1)][0]:(U.kings?(U.kings[n]||n):n);
function readout(y){
  const ro=$("#ro");if(!ro)return;
  let m,label;
  if(y==null){m=byId(sel);y=Y[sel];label=m.yrL;}
  else{label=String(Math.round(y));const done=MM.filter(q=>Y[q.id]>=y-.5&&q.ch!==3&&q.ch!==4);m=done[done.length-1];}
  const rows=[["J",U.roJ],["B",U.roB],["P",U.roP]].map(([k,l])=>{const k2=REIGNS[k].find(q=>q[0]>=y&&y>q[1]);return k2?`<div><span>${l}</span>${kname(k2[2])}</div>`:"";}).join("");
  const ay=Math.round(620-(y==null?Y[sel]:y));
  ro.innerHTML=`<div class="ro-yr grad"><span dir="ltr">${label}</span><small>${U.bc}</small><em class="ro-age">${ay>0?U.ageL(`<b dir="ltr">${ay}</b>`):U.ageBefore}</em></div>`;
  ro.innerHTML+=`<div class="ro-k">${rows}</div>`+
    `<div class="ro-m" style="${m?"":"visibility:hidden"}"><span class="label">${U.latest}</span>${m?chip(m):'<span class="chip">·</span>'}<b>${m?esc(m.title):"·"}</b></div>`;
}
function setCur(p){
  const c=$("#cur");if(!c)return;
  c.style.insetInlineStart=p+"%";c.classList.add("on");
  const y=inv(p);$("#cur-y").textContent=Math.round(y);readout(y);
  document.querySelectorAll(".kbar").forEach(k=>k.classList.toggle("lit",+k.dataset.a>=y&&y>+k.dataset.b));
  if(playing){const sc=document.querySelector(".t3-scroll"),cr=c.getBoundingClientRect(),sr=sc.getBoundingClientRect();
    if(cr.left>sr.right-60)sc.scrollLeft+=cr.left-(sr.right-60);else if(cr.left<sr.left+60)sc.scrollLeft-=sr.left+60-cr.left;}
}
function clearCur(){const c=$("#cur");if(c)c.classList.remove("on");document.querySelectorAll(".kbar.lit").forEach(k=>k.classList.remove("lit"));readout(null);}
function stopPlay(){playing=false;cancelAnimationFrame(raf);const b=$("#play");if(b)b.innerHTML=`<span aria-hidden="true">▶</span> ${U.play}`;clearCur();}
function togglePlay(){
  if(playing){stopPlay();return;}
  playing=true;$("#play").innerHTML=`<span aria-hidden="true">❚❚</span> ${U.pause}`;
  const t0=performance.now(),D=26000;
  const step=t=>{if(!playing)return;const p=Math.min(100,(t-t0)/D*100);setCur(p);if(p<100)raf=requestAnimationFrame(step);else setTimeout(stopPlay,1200);};
  raf=requestAnimationFrame(step);
}

function mapHTML(){
  const x=xs,dl=p=>`--d:${Math.round(350+p*17)}ms;`;
  const K=n=>U.kings?(U.kings[n]||n):n;
  TIPS.length=0;
  const tp=a=>{TIPS.push(a);return ` data-tip="${TIPS.length-1}" tabindex="0"`;};
  const kt=k=>{const t=U.tips[k];return tp([t[0],t[1],t[2]+" "+U.tips.hist]);};
  const bar=(a,b,n,c,k)=>`<div class="kbar ${c||""}" data-a="${a}" data-b="${b}"${kt(k||n)} style="${dl(x(a))}inset-inline-start:${x(a)}%;width:${x(b)-x(a)}%">${K(n)}</div>`;
  const mt=m=>{TIPS.push([m.title,m.tagL+" · "+m.date,m.hook]);return ` data-tip="${TIPS.length-1}"`;};
  const row=(n,inner,cls)=>`<div class="t3-row ${cls||""}"><span>${n}</span><div class="t3-lane">${inner}</div></div>`;
  let ev="",mk="",up=true;
  MM.forEach(m=>{
    if(!m.ch){ev+=`<button class="ev"${mt(m)} data-sel="${m.id}" data-map="1" style="${dl(x(Y[m.id]))}inset-inline-start:${x(Y[m.id])}%" aria-label="${esc(m.title)}"></button>`;return;}
    if(m.ch>10||m.sub)return;
    const lab=m.ch===10?"10–12":String(m.ch);
    const subs=MM.filter(q=>q.ch===m.ch||(m.ch===10&&q.ch>10));
    TIPS.push([m.tagL+(m.ch===10?"–12":""),m.date,subs.map((q,i)=>(i+1)+". "+q.title).join("  ·  ")]);
    mk+=`<button class="mk ${up?"up":"dn"} ${lab.length>2?"wd":""}" data-tip="${TIPS.length-1}" data-ch="${m.ch}" data-sel="${m.id}" data-map="1" style="${dl(x(Y[m.id]))}inset-inline-start:${x(Y[m.id])}%" aria-label="${m.tagL}: ${esc(m.title)}"><span dir="ltr">${lab}</span></button>`;up=!up;
  });
  const ticks=[701,640,609,597,586,562,539,530].map(y=>`<span style="inset-inline-start:${x(y)}%">${y}</span>`).join("");
  return `<div class="t3-emp label"><div${tp(U.tips.empJ)} style="inset-inline-start:0;width:${x(605)}%">${U.empJ}</div><div${tp(U.tips.empB)} style="inset-inline-start:${x(605)}%;width:${x(539)-x(605)}%">${U.empB}</div><div${tp(U.tips.empP)} style="inset-inline-start:${x(539)}%;width:${100-x(539)}%">${U.empP}</div></div>`+
   row(U.rowJ,bar(715,697,"Hezekiah")+bar(697,642,"Manasseh")+bar(640,609,"Josiah")+bar(609,598,"Jehoiakim")+bar(597,586,"Zedekiah"))+
   row(U.rowB,bar(605,562,"Nebuchadnezzar","bab")+bar(562,560,"","bab","Evil")+bar(560,556,"","bab","Neri")+bar(556,539,"Nabonidus · Belshazzar","bab"))+
   row(U.rowP,bar(539,528,"Cyrus","per"))+
   row(U.rowE,ev)+
   row(U.rowD,`<div class="life"${tp(U.tips.life)} style="inset-inline-start:${x(605)}%;width:${x(535.5)-x(605)}%"></div>`+mk,"t3-dan")+
   (thread?threadRow(row,x,tp):"")+
   `<div class="t3-axis">${ticks}</div><div class="t3-lanes"><div class="t3-cur" id="cur"><span id="cur-y" dir="ltr"></span></div></div>`;
}
function threadRow(row,x,tp){
  const t=THREADS.find(q=>q.id===thread),L=isAr()?t.ar:t.en,ys=t.pts.map(p=>x(p[0]));
  const lo=Math.min(...ys),hi=Math.max(...ys);
  const dots=t.pts.map((p,i)=>{const id=p[1],lab=isAr()?p[4]:p[3],r=ref(p[2]).plain;
    return `<button class="thd"${tp([lab,r,id?U.openMs+" →":L[1]])} ${id?`data-sel="${id}" data-map="1"`:""} style="--d:${i*120}ms;inset-inline-start:${x(p[0])}%" aria-label="${esc(lab)}"><span dir="ltr">${i+1}</span></button>`;}).join("");
  return row(L[0],`<div class="thl" style="inset-inline-start:${lo}%;width:${hi-lo}%"></div>`+dots,"t3-th");
}
function threadBar(){
  return `<div class="lay thr"><span class="label">${U.threadsL}</span><div class="chips">`+
    `<button class="tchip" data-thread="" aria-pressed="${!thread}">${U.threadOff}</button>`+
    THREADS.map(t=>`<button class="tchip" data-thread="${t.id}" aria-pressed="${thread===t.id}">${(isAr()?t.ar:t.en)[0]}</button>`).join("")+
    `</div>${thread?`<p class="hint">${(isAr()?THREADS.find(q=>q.id===thread).ar:THREADS.find(q=>q.id===thread).en)[1]}</p>`:""}</div>`;
}
function setThread(id){
  thread=id||null;
  $("#t3").innerHTML=mapHTML();$("#thr").innerHTML=threadBar();mark();
  if(thread)$("#t3").scrollIntoView({behavior:RM?"auto":"smooth",block:"center"});
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-thread]");if(b)setThread(b.dataset.thread);});
function riverHTML(){
  let h=`<div class="t1-glow"></div><div class="t1-line"></div><div class="t1-comet" id="comet"></div>`;
  GG.forEach(g=>{const i=MM.findIndex(m=>m.g===g.id);h+=`<div class="t1-era label" style="inset-inline-start:${40+i*NW}px">${g.title}</div>`;});
  MM.forEach((m,i)=>{
    h+=`<div class="t1-node ${i%2?"dn":"up"} ${m.ch?"d":""}" id="n-${m.id}" style="inset-inline-start:${40+i*NW}px">
      <button class="t1-card" data-sel="${m.id}"><span class="tagrow">${chip(m)}${ageChip(m)}</span><h3>${esc(m.title)}</h3></button>
      <div class="t1-stem"></div><div class="t1-dot"></div><div class="t1-yr">${yr(m)}</div></div>`;
  });
  return `<div class="t1-in" style="width:${MM.length*NW+80}px">${h}</div>`;
}
function body(m){
  const scenes=m.scenes.map((s,i)=>`<li style="--i:${Math.min(i,12)}"><h4>${esc(s.t)}</h4>${sceneRef(s.r)}<ul>${s.b.map(b=>`<li>${esc(b)}</li>`).join("")}</ul></li>`).join("");
  const thread=m.thread?`<p class="thread">${esc(m.thread)}</p>`:"";
  const wv=WB.v&&WB.v[m.id],vision=m.vision?`<div class="box"><span class="label">${U.meaning}</span><p><b>${U.textSays}</b>${esc(m.vision.text)}</p><p><b>${U.outsideHist}</b>${esc(m.vision.hist)}</p>${wv?`<p class="wbv"><span class="wb-mark sm" aria-hidden="true">W</span><span><b>${U.wbView}</b>${esc(isAr()?wv.ar:wv.en)}</span></p>`:""}</div>`:"";
  const note=m.note?`<div class="box"><span class="label">${U.outside}</span><p>${esc(m.note)}</p></div>`:"";
  return `<div class="refs">${m.refs.map(refChip).join("")}</div>${thread}<ol class="scenes">${scenes}</ol>${vision}${note}${wbBox(m)}`;
}
function wbBox(m){
  const w=WB.m[m.id];if(!w)return "";
  const a=isAr(),c=WB.ch[w.ch];
  return `<details class="wb"><summary><span class="wb-mark" aria-hidden="true">W</span><span class="wb-sum"><b>${U.wbT}</b><span>${a?w.secAr:w.sec}</span></span><svg class="wb-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
   <div class="wb-in">
    <p class="wb-ch"><span class="label">${U.wbCh} · ${U.daniel} <span dir="ltr">${w.ch}</span></span><b dir="ltr" lang="en">“${c.en}”</b>${a?`<i>${c.ar}</i>`:""}</p>
    <p class="wb-sec" dir="ltr" lang="en">${esc(w.sec)}</p>
    <blockquote class="wb-q"><span class="label">${U.wbQ}</span><p dir="ltr" lang="en">“${esc(w.q)}”</p>${a?`<p class="wb-qar">${esc(w.qAr)}</p>`:""}</blockquote>
    <span class="label">${U.wbPts}</span><ul class="wb-pts">${(a?w.ar:w.en).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
    <div class="wb-life"><span class="label">${U.wbLife}</span><p>${esc(a?w.lifeAr:w.life)}</p></div>
    <p class="wb-src"><span dir="ltr" lang="en">${WB.src}, chapter ${w.ch}</span> · ${U.wbNote}</p>
   </div></details>`;
}
function reviewHTML(){
  const R=WB.review;if(!R)return "";const a=isAr();
  return `<section class="wbr" id="wb-review"><div class="wbr-head"><span class="wb-mark" aria-hidden="true">W</span><div><span class="label">${U.wbRevL}</span>
   ${a?`<h2>${esc(R.tAr)}</h2><p class="wbr-en" dir="ltr" lang="en">${esc(R.t)}</p>`:`<h2>${esc(R.t)}</h2>`}</div></div>
   <blockquote class="wb-q"><p dir="ltr" lang="en">“${esc(R.q)}”</p>${a?`<p class="wb-qar">${esc(R.qAr)}</p>`:""}</blockquote>
   <p class="wbr-intro">${esc(a?R.introAr:R.intro)}</p><p class="wbr-sub">${U.wbRevSub}</p>
   <ol class="wbr-grid">${R.traits.map((t,i)=>`<li class="wbr-t" style="--i:${i}"><span class="num wbr-n" dir="ltr">${String(i+1).padStart(2,"0")}</span>
     <h3>${esc(a?t.tAr:t.t)}</h3>${a?`<p class="wbr-en" dir="ltr" lang="en">${esc(t.t)}</p>`:""}<p>${esc(a?t.ar:t.en)}</p>
     <div class="wbr-ms"><span class="label">${U.wbSee}</span>${t.ms.map(id=>{const m=MM.find(x=>x.id===id);return m?`<button class="wbr-go" data-wbgo="${id}">${esc(m.tagL||"")} · ${esc(m.title)}</button>`:"";}).join("")}</div></li>`).join("")}</ol>
   <p class="wb-src"><span dir="ltr" lang="en">${WB.src}, “A Review of Daniel”</span> · ${U.wbNote}</p></section>`;
}
function storyHTML(){
  const m=byId(sel),i=ORDER.indexOf(sel),p=MM[i-1],n=MM[i+1],a=isAr();
  return `<div class="card rise">
    <div class="story-head"><div class="story-yr ${m.ch?"grad":""}">${yr(m)}</div>
      <div><span class="meta">${chip(m)}<span class="date">${m.date}</span>${ageChip(m)}</span><h3>${esc(m.title)}</h3><p class="hook">${esc(m.hook)}</p></div></div>
    <div class="sbody">${body(m)}</div></div>
   <div class="story-nav">
    <button class="ghost" ${p?`data-sel="${p.id}"`:"disabled"}>${a?"→":"←"} ${p?esc(p.tagL):U.start}</button>
    <span class="num" dir="ltr">${String(i+1).padStart(2,"0")} / ${MM.length}</span>
    <button class="ghost" ${n?`data-sel="${n.id}"`:"disabled"}>${n?esc(n.tagL):U.end} ${a?"←":"→"}</button></div>`;
}
function descentHTML(){
  return `<div class="t2">`+GG.map((g,gi)=>{
    const items=MM.filter(m=>m.g===g.id);
    return `<div class="t2-era"><span class="label">${U.part} ${gi+1}</span><h3>${g.title.replace(g.hl,`<span class="grad">${g.hl}</span>`)}</h3><p>${g.sub}</p></div>
    <div class="t2-list"><span class="t2-fill"></span>${items.map(m=>`<div class="t2-row pre ${m.ch?"d":""}" id="r-${m.id}"><span class="t2-dot"></span>
      <button class="t2-card" data-desc="${m.id}" aria-expanded="false"><span class="tagrow">${chip(m)}${ageChip(m)}</span><h4>${esc(m.title)}</h4><p>${esc(m.hook)}</p><span class="more">${U.openStory}</span></button>
      <div class="t2-yr">${yr(m)}</div></div>`).join("")}</div>`;
  }).join("")+`</div>`;
}
function placeDots(){
  document.querySelectorAll(".t2-row").forEach(r=>{
    const c=r.querySelector(".t2-card"),d=r.querySelector(".t2-dot");
    if(getComputedStyle(r).gridTemplateColumns.split(" ").length>1)d.style.top=(c.offsetTop+c.offsetHeight/2-d.offsetHeight/2)+"px";
    else d.style.top="14px";
  });
}
function openDesc(id,scroll){
  document.querySelectorAll(".t2-story").forEach(x=>x.remove());
  document.querySelectorAll(".t2-row.open").forEach(r=>{r.classList.remove("open");r.querySelector(".t2-card").setAttribute("aria-expanded","false");r.querySelector(".more").textContent=U.openStory;});
  dOpen=id;
  if(id){
    sel=id;
    const r=document.getElementById("r-"+id),m=byId(id);
    r.classList.add("open");r.classList.remove("pre");
    r.querySelector(".t2-card").setAttribute("aria-expanded","true");
    r.querySelector(".more").textContent=U.closeStory;
    const d=document.createElement("div");d.className="t2-story rise";d.innerHTML=`<div class="sbody">${body(m)}</div>`;r.appendChild(d);
    if(scroll)r.scrollIntoView({behavior:"smooth",block:"start"});
  }
  mark();placeDots();
}
function setLayout(l){
  layout=l;try{localStorage.setItem("daniel-layout",l)}catch(e){}
  render();
}
function mark(){
  const sm=byId(sel),sch=sm&&sm.ch?Math.min(sm.ch,10):0;
  document.querySelectorAll("#t3 [data-sel]").forEach(b=>{
    b.classList.toggle("on",b.dataset.ch?+b.dataset.ch===sch:b.dataset.sel===sel);
  });
  const tids=new Set(thread?THREADS.find(q=>q.id===thread).pts.map(p=>p[1]).filter(Boolean):[]);
  document.querySelectorAll(".t1-node").forEach(n=>{n.classList.toggle("on",n.id==="n-"+sel);n.classList.toggle("th",tids.has(n.id.slice(2)));});
  document.querySelectorAll(".t2-row").forEach(n=>n.classList.toggle("th",tids.has(n.id.slice(2))));
  const cm=$("#comet"),cn=document.getElementById("n-"+sel);
  if(cm&&cn)cm.style.insetInlineStart=(parseFloat(cn.style.insetInlineStart)+NW/2)+"px";
  if(!playing)readout(null);
}
function centre(smooth){
  const sc=$("#t1"),n=document.getElementById("n-"+sel);
  if(!sc||!n)return;
  let left=n.offsetLeft-(sc.clientWidth-NW)/2;
  if(isAr())left-=sc.scrollWidth-sc.clientWidth;
  sc.scrollTo({left,behavior:smooth?"smooth":"auto"});
}
function select(id,fromMap){
  if(layout==="descent"){openDesc(id,true);return;}
  sel=id;mark();$("#story").innerHTML=storyHTML();centre(true);
  if(fromMap)$("#t1").scrollIntoView({behavior:"smooth",block:"start"});
}
function card(m,n){
  const isD=!!m.ch,pos=ORDER.indexOf(m.id)+1;
  return `<li class="ms ${isD?"d":""} ${open.has(m.id)?"open":""}" id="${m.id}">
    <div class="card">
      <button class="head" aria-expanded="${open.has(m.id)}" data-id="${m.id}">
        <span class="n num" dir="ltr">${n}</span>
        <span>
          <span class="meta">${chip(m)}<span class="date">${m.date}</span>${ageChip(m)}</span>
          <h3>${esc(m.title)}</h3>
          <p class="hook">${esc(m.hook)}</p>
        </span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div class="body">${body(m)}<p class="pos">${U.pos(pos,MM.length)}</p></div>
    </div>
  </li>`;
}
function staticText(){
  document.documentElement.lang=lang;document.documentElement.dir=isAr()?"rtl":"ltr";
  document.title=U.h1;
  $("#brand").textContent=U.h1;
  $("#v-timeline").textContent=U.timeline;$("#v-chapters").textContent=U.chapters;
  $("#lang").textContent=U.langBtn;
  $("#theme").textContent=document.documentElement.dataset.theme==="dark"?U.light:U.dark;
  $("#foot").innerHTML=U.foot.map(f=>`<p><strong>${f[0]}</strong> ${f[1]}</p>`).join("");
}
function render(){
  U=isAr()?AR.ui:EN;
  MM=M.map(loc);
  GG=GROUPS.map(g=>isAr()?{...g,...AR.groups[g.id]}:g);
  staticText();
  const tl=view==="timeline";
  $("#chap-top").style.display=tl?"none":"";
  $("#toggle-all").style.display=tl?"none":"";
  if(tl){
    stopPlay();
    $("#content").innerHTML=`<section class="hero2">${$("#rib").innerHTML}<div class="wide">
      <div class="h2-top"><div><span class="label rise">${U.heroLabel}</span><h1>${introDone?U.h1:U.h1.split(" ").map((w,i)=>`<span class="w"><span style="--i:${i}">${w}</span></span>`).join(" ")}</h1><p class="lead rise" style="animation-delay:.18s">${U.lead}</p></div>
        <div class="readout rise" style="animation-delay:.27s" id="ro" aria-live="off"></div></div>
      <div class="t3-scroll"><div class="t3 ${introDone?"":"t3in"}" id="t3">${mapHTML()}</div></div>
      <div id="thr">${threadBar()}</div>
      <div class="lay"><button class="play" id="play"><span aria-hidden="true">▶</span> ${U.play}</button><p class="hint">${U.mapSub}</p></div>
      <div class="lay lay2"><span class="label">${U.style}</span><div class="seg" role="group" aria-label="${U.style}"><button id="l-river" aria-pressed="${layout==="river"}">${U.river}</button><button id="l-descent" aria-pressed="${layout==="descent"}">${U.descent}</button></div></div></div></section>`+
      (layout==="river"
        ?`<div class="t1-wrap"><button class="t1-nav prev" data-step="-1" aria-label="${U.prev}"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><div class="t1" id="t1">${riverHTML()}</div><button class="t1-nav next" data-step="1" aria-label="${U.next}"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="wrap"><section class="story" id="story" aria-live="polite">${storyHTML()}</section>${reviewHTML()}</div>`
        :descentHTML()+`<div class="wrap">${reviewHTML()}</div>`);
    introDone=true;
    $("#play").onclick=()=>openCine(0);
    const t3=$("#t3");
    const scrub=e=>{if(playing)return;const L=document.querySelector(".t3-lanes").getBoundingClientRect();let f=(e.clientX-L.left)/L.width;if(isAr())f=1-f;if(f<0||f>1){clearCur();return;}setCur(f*100);};
    t3.addEventListener("pointermove",scrub);t3.addEventListener("pointerdown",scrub);
    t3.addEventListener("pointerleave",()=>{if(!playing)clearCur();});
    $("#l-river").onclick=()=>setLayout("river");
    $("#l-descent").onclick=()=>setLayout("descent");
    const ms=document.querySelector(".t3-scroll"),mx=ms.scrollWidth-ms.clientWidth;
    if(mx>0)ms.scrollLeft=(isAr()?-1:1)*mx*.5;
    if(layout==="river"){
      mark();centre(false);
      const sc=$("#t1");let down=false,sx=0,sl=0;
      sc.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse")return;down=true;dragMoved=false;sx=e.clientX;sl=sc.scrollLeft;});
      sc.addEventListener("pointermove",e=>{if(!down)return;const d=e.clientX-sx;if(Math.abs(d)>5){dragMoved=true;sc.classList.add("drag");}sc.scrollLeft=sl-d;});
      const end=()=>{down=false;sc.classList.remove("drag");setTimeout(()=>dragMoved=false,0);};
      sc.addEventListener("pointerup",end);sc.addEventListener("pointerleave",end);
    }else{
      dOpen=null;mark();placeDots();
      const rows=document.querySelectorAll(".t2-row");
      if("IntersectionObserver" in window){
        const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.remove("pre");io.unobserve(x.target)}}),{threshold:.2});
        rows.forEach(r=>io.observe(r));
      }else rows.forEach(r=>r.classList.remove("pre"));
    }
  }else{
    stopPlay();
    $("#intro").textContent=U.chIntro;
    const items=MM.filter(m=>m.ch).sort((a,b)=>a.ch-b.ch||a.sub-b.sub);
    const chs=[...new Set(items.map(m=>m.ch))];
    $("#content").innerHTML=`<div class="wrap"><section class="group"><span class="label">${U.chLabel}</span><h2>${U.chTitle}</h2><p>${U.chSub}</p>`+
      chs.map(c=>{const it=items.filter(m=>m.ch===c);return `<div class="chg" id="ch-${c}"><h3 class="chh"><span class="grad">${U.daniel} ${c}</span><small>${it[0].date} · ${U.chMs(it.length)}</small></h3><ol class="list">${it.map(m=>card(m,m.ch+"."+(m.sub+1))).join("")}</ol></div>`;}).join("")+`</section>${reviewHTML()}</div>`;
    $("#strip").innerHTML=items.filter(m=>!m.sub).map(m=>`<a href="#${m.id}" data-jump="${m.id}"><span class="num">${U.chShort} ${m.ch}</span><span>${m.date.split(/[,،]/)[0]}</span></a>`).join("");
    syncAll();
  }
  const ct=$("#content");ct.classList.remove("swap");void ct.offsetWidth;ct.classList.add("swap");
  if(window.fxAfterRender)fxAfterRender();
  $("#v-timeline").setAttribute("aria-pressed",tl);
  $("#v-chapters").setAttribute("aria-pressed",!tl);
}
function syncAll(){
  const shown=document.querySelectorAll(".ms").length;
  const openShown=document.querySelectorAll(".ms.open").length;
  $("#toggle-all").textContent=shown&&openShown===shown?U.closeAll:U.openAll;
}
function setOpen(id,on){
  on?open.add(id):open.delete(id);
  const el=document.getElementById(id);
  if(el){el.classList.toggle("open",on);el.querySelector(".head").setAttribute("aria-expanded",on);}
  syncAll();
}
function setView(v,push){
  view=v;render();
  try{localStorage.setItem("daniel-view",v)}catch(e){}
  if(push){try{location.hash=v}catch(e){}}
}
document.addEventListener("click",e=>{
  const dc=e.target.closest("[data-desc]");
  if(dc){openDesc(dOpen===dc.dataset.desc?null:dc.dataset.desc,false);return;}
  const s=e.target.closest("[data-sel]");
  if(s){if(dragMoved)return;select(s.dataset.sel,!!s.dataset.map);return;}
  const h=e.target.closest(".head");
  if(h){setOpen(h.dataset.id,!open.has(h.dataset.id));return;}
  const j=e.target.closest("[data-jump]");
  if(j){
    e.preventDefault();
    const id=j.dataset.jump;setOpen(id,true);
    document.getElementById(id).scrollIntoView({behavior:"smooth",block:"start"});
  }
});
document.addEventListener("click",e=>{const b=e.target.closest("[data-wbgo]");if(!b)return;e.preventDefault();e.stopPropagation();const id=b.dataset.wbgo;
  if(reading){readGo(MM.findIndex(m=>m.id===id));return;}
  if(view==="chapters"){setOpen(id,true);const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:"smooth",block:"start"});return;}
  if(layout==="descent"){openDesc(id,true);return;}
  select(id,false);const st=$("#story");if(st)st.scrollIntoView({behavior:"smooth",block:"start"});},true);
$("#v-timeline").onclick=()=>setView("timeline",true);
$("#v-chapters").onclick=()=>setView("chapters",true);
$("#toggle-all").onclick=()=>{
  const all=[...document.querySelectorAll(".ms")].map(x=>x.id);
  const allOpen=all.every(id=>open.has(id));
  all.forEach(id=>allOpen?open.delete(id):open.add(id));
  render();
};
$("#lang").onclick=()=>{
  lang=isAr()?"en":"ar";
  try{localStorage.setItem("daniel-lang",lang)}catch(e){}
  render();
};
$("#theme").onclick=()=>{
  const t=document.documentElement.dataset.theme==="dark"?"light":"dark";
  document.documentElement.dataset.theme=t;
  $("#theme").textContent=t==="dark"?U.light:U.dark;
  try{localStorage.setItem("daniel-theme",t)}catch(e){}
};

/* tooltips */
const tipEl=document.createElement("div");tipEl.className="tip";tipEl.setAttribute("role","tooltip");document.body.appendChild(tipEl);
let tipFor=null;
function showTip(el){
  const t=el.dataset.age?ageTip(el.dataset.age):TIPS[el.dataset.tip];if(!t)return;
  tipFor=el;
  tipEl.innerHTML=`<b>${esc(t[0])}</b><span>${esc(t[1])}</span><p>${esc(t[2])}</p>`;
  tipEl.style.display="block";
  const r=el.getBoundingClientRect(),w=tipEl.offsetWidth,h=tipEl.offsetHeight;
  let left=Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8));
  let top=r.top-h-10;if(top<64)top=r.bottom+10;
  tipEl.style.left=left+"px";tipEl.style.top=top+"px";
}
function hideTip(){tipFor=null;tipEl.style.display="none";}
document.addEventListener("mouseover",e=>{const el=e.target.closest("[data-tip],[data-age]");if(el)showTip(el);});
document.addEventListener("mouseout",e=>{const el=e.target.closest("[data-tip],[data-age]");if(el&&!el.contains(e.relatedTarget))hideTip();});
document.addEventListener("focusin",e=>{const el=e.target.closest("[data-tip],[data-age]");if(el)showTip(el);});
document.addEventListener("focusout",hideTip);
document.addEventListener("click",e=>{const el=e.target.closest("[data-tip],[data-age]");if(el&&(el.dataset.age||!el.dataset.sel)){if(el.dataset.age)e.stopPropagation();if(tipFor!==el)showTip(el);}else if(!el)hideTip();});
window.addEventListener("scroll",hideTip,{passive:true});

/* ================= motion + experience ================= */
const RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function step(d){const i=ORDER.indexOf(sel)+d;if(i>=0&&i<ORDER.length)select(ORDER[i],false);}
document.addEventListener("click",e=>{const b=e.target.closest("[data-step]");if(b)step(+b.dataset.step);});

/* living background: drifting stars + a soft light that follows the pointer */
(function(){
  const cv=document.createElement("canvas");cv.className="stars";cv.setAttribute("aria-hidden","true");document.body.prepend(cv);
  const spot=document.createElement("div");spot.className="spot";spot.setAttribute("aria-hidden","true");document.body.prepend(spot);
  const ctx=cv.getContext("2d");let w=0,h=0,dpr=1,stars=[],mx=0,my=0,tx=0,ty=0,sx=-999,sy=-999,px=-999,py=-999;
  function size(){dpr=Math.min(2,window.devicePixelRatio||1);w=innerWidth;h=innerHeight;cv.width=w*dpr;cv.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    const n=Math.min(150,Math.round(w*h/9000));stars=Array.from({length:n},()=>({x:Math.random(),y:Math.random(),z:.2+Math.random()*.8,r:.4+Math.random()*1.3,ph:Math.random()*6.28,sp:.4+Math.random()*1.2,vx:(Math.random()-.5)*.004}));}
  function draw(t){
    const dark=document.documentElement.dataset.theme==="dark";
    mx+=(tx-mx)*.05;my+=(ty-my)*.05;
    ctx.clearRect(0,0,w,h);
    const sc=window.scrollY||0;
    for(const s of stars){
      s.x+=s.vx*.016;if(s.x<0)s.x+=1;if(s.x>1)s.x-=1;
      let x=s.x*w+mx*s.z*34,y=((s.y*h-sc*s.z*.08+my*s.z*22)%h+h)%h;
      const a=(dark?.75:.4)*s.z*(.55+.45*Math.sin(t*.001*s.sp+s.ph));
      ctx.beginPath();ctx.arc(x,y,s.r*(.6+s.z*.6),0,6.283);
      ctx.fillStyle=dark?(s.z>.7?`rgba(122,245,230,${a})`:`rgba(150,190,255,${a})`):`rgba(9,120,190,${a})`;ctx.fill();
    }
    if(px>-900){sx+=(px-sx)*.12;sy+=(py-sy)*.12;spot.style.transform=`translate(${sx-320}px,${sy-320}px)`;spot.style.opacity=1;}
    if(!RM&&!document.hidden)requestAnimationFrame(draw);
  }
  addEventListener("resize",()=>{size();if(RM)draw(0);});
  addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;tx=(e.clientX/innerWidth-.5)*-1;ty=(e.clientY/innerHeight-.5)*-1;px=e.clientX;py=e.clientY;if(sx<-900){sx=px;sy=py;}},{passive:true});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!RM)requestAnimationFrame(draw);});
  size();requestAnimationFrame(draw);
})();

/* scroll progress + the Descent spine filling as you read */
const prog=document.createElement("div");prog.className="prog";document.body.appendChild(prog);
let ticking=false;
function onScroll(){
  ticking=false;
  const max=document.documentElement.scrollHeight-innerHeight;
  prog.style.transform=`scaleX(${max>0?Math.min(1,scrollY/max):0})`;
  const mid=innerHeight*.55;
  document.querySelectorAll(".t2-list").forEach(l=>{
    const r=l.getBoundingClientRect(),f=l.querySelector(".t2-fill");
    if(f)f.style.height=Math.max(0,Math.min(r.height,mid-r.top))+"px";
    l.querySelectorAll(".t2-row").forEach(row=>{const d=row.querySelector(".t2-dot");row.classList.toggle("lit",r.top+row.offsetTop+d.offsetTop<mid);});
  });
}
addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll);}},{passive:true});
function fxAfterRender(){
  onScroll();
  const t1=$("#t1");
  if(t1&&"IntersectionObserver" in window&&!RM){t1.classList.add("pre");
    const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){t1.classList.remove("pre");io.disconnect();}},{threshold:.25});io.observe(t1);}
}
window.fxAfterRender=fxAfterRender;

/* cards lean toward the pointer */
if(!RM){
  let tilted=null;
  document.addEventListener("mousemove",e=>{
    const c=e.target.closest&&e.target.closest(".t1-card,.t2-card");
    if(tilted&&tilted!==c){tilted.style.transform="";tilted=null;}
    if(!c||dragMoved)return;
    const r=c.getBoundingClientRect(),rx=((e.clientY-r.top)/r.height-.5)*-7,ry=((e.clientX-r.left)/r.width-.5)*9;
    c.style.transform=`perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;tilted=c;
  },{passive:true});
}

/* keyboard: arrows walk the river */
document.addEventListener("keydown",e=>{
  if(cineOn&&reading){
    if(e.key==="Escape"){e.preventDefault();closeRead();}
    else if(e.key==="ArrowRight"&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();readGo(ci+(isAr()?-1:1));}
    else if(e.key==="ArrowLeft"){e.preventDefault();readGo(ci+(isAr()?1:-1));}
    return;
  }
  if(cineOn){
    if(e.key==="Escape")closeCine();
    else if(e.key==="ArrowRight")cineGo(isAr()?-1:1);
    else if(e.key==="ArrowLeft")cineGo(isAr()?1:-1);
    else if(e.key===" "){e.preventDefault();cinePause();}
    return;
  }
  if(view!=="timeline"||layout!=="river"||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  const t1=$("#t1");if(!t1)return;const r=t1.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
  if(e.key==="ArrowRight"){e.preventDefault();step(isAr()?-1:1);}
  else if(e.key==="ArrowLeft"){e.preventDefault();step(isAr()?1:-1);}
});

/* ---------- story mode (full screen) ---------- */
const cine=document.createElement("div");cine.className="cine";cine.setAttribute("role","dialog");cine.setAttribute("aria-modal","true");
cine.innerHTML=`<div class="cine-orb"></div><button class="ghost cine-x" id="cine-x"></button>
  <button class="ghost cine-back" id="cine-back"></button>
  <div class="cine-stage" id="cine-stage" aria-live="polite"></div>
  <div class="cine-read" id="cr" tabindex="-1"></div>
  <div class="cine-track" id="cine-track"></div>
  <div class="cine-ctl"><button class="ghost" id="cine-prev"></button><button class="play" id="cine-pp"></button><button class="ghost" id="cine-next"></button></div>`;
document.body.appendChild(cine);
let cineOn=false,ci=0,cPaused=false,cPrev=720,tw=0;
const HUE={g1:6,g2:-8,g3:-24,g4:-42};
function tweenYear(el,from,to,ms,end){
  cancelAnimationFrame(tw);
  if(RM){el.textContent=end;return;}
  const t0=performance.now();
  const f=t=>{const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);el.textContent=Math.round(from+(to-from)*e);if(k<1)tw=requestAnimationFrame(f);else el.textContent=end;};
  tw=requestAnimationFrame(f);
}
function cineShow(i){
  ci=Math.max(0,Math.min(MM.length-1,i));
  const m=MM[ci],g=GG.find(q=>q.id===m.g),gi=GG.indexOf(g),num=Math.round(Y[m.id]);
  $("#cine-stage").innerHTML=`<span class="label cine-part">${U.part} ${gi+1} · ${g.title}</span>
    <div class="cine-yr"><span dir="ltr" id="cine-y">${cPrev}</span><small>${U.bc}</small></div>
    <div class="cine-chip">${chip(m)}<span class="date">${m.date}</span>${ageChip(m)}</div>
    <h2 class="cine-t">${m.title.split(" ").map((w,k)=>`<span class="w"><span style="--i:${k}">${esc(w)}</span></span>`).join(" ")}</h2>
    <p class="cine-h">${esc(m.hook)}</p>
    <div class="cine-refs">${m.refs.map(refChip).join("")}</div>
    <button class="play cine-open" id="cine-open">${U.readStory}</button>`;
  tweenYear($("#cine-y"),cPrev,num,1100,m.yrL);cPrev=num;
  const p=8+xs(Y[m.id])*.84;
  cine.style.setProperty("--ox",(isAr()?100-p:p)+"%");cine.style.setProperty("--hr",HUE[m.g]+"deg");
  $("#cine-track").innerHTML=MM.map((q,k)=>`<button class="seg-d ${k<ci?"done":k===ci?"cur":""} ${q.ch?"d":""}" data-ci="${k}" aria-label="${esc(q.title)}"><i></i></button>`).join("");
  cine.classList.toggle("paused",cPaused);
  const cur=cine.querySelector(".seg-d.cur i");
  /* time on each slide follows how much there is to read: about 2.5 words a second after the title finishes revealing, never under 14s */
  const words=(m.title+" "+m.hook).split(/\s+/).length+m.refs.length*2;
  cur.style.setProperty("--dur",Math.max(14,Math.min(26,4+words/2.5)).toFixed(1)+"s");
  cur.addEventListener("animationend",()=>{if(ci<MM.length-1)cineShow(ci+1);else{cPaused=true;cineLabels();cine.classList.add("paused");}},{once:true});
  $("#cine-open").onclick=()=>openRead(ci);
  $("#cine-prev").disabled=ci===0;$("#cine-next").disabled=ci===MM.length-1;
}
function cineLabels(){
  $("#cine-x").textContent="✕ "+U.close;
  $("#cine-back").textContent=(isAr()?"→ ":"← ")+U.backFilm;
  $("#cine-prev").textContent=(isAr()?"→ ":"← ")+U.prev;$("#cine-next").textContent=U.next+(isAr()?" ←":" →");
  $("#cine-pp").innerHTML=cPaused?`<span aria-hidden="true">▶</span> ${U.resume}`:`<span aria-hidden="true">❚❚</span> ${U.pause}`;
}
function cineGo(d){const n=ci+d;if(n<0||n>=MM.length)return;cineShow(n);}
function cinePause(){cPaused=!cPaused;cine.classList.toggle("paused",cPaused);cineLabels();}
function openCine(i){cineOn=true;cPaused=false;cPrev=720;cine.classList.add("on");document.documentElement.classList.add("lock");cineLabels();cineShow(i||0);$("#cine-pp").focus();}
function closeCine(){if(reading)leaveRead();cineOn=false;cancelAnimationFrame(tw);cine.classList.remove("on");document.documentElement.classList.remove("lock");$("#cine-stage").innerHTML="";$("#cine-track").innerHTML="";const b=$("#play");if(b)b.focus();}
$("#cine-x").onclick=closeCine;$("#cine-prev").onclick=()=>cineGo(-1);$("#cine-next").onclick=()=>cineGo(1);$("#cine-pp").onclick=cinePause;
cine.addEventListener("click",e=>{const d=e.target.closest("[data-ci]");if(d){if(reading)readGo(+d.dataset.ci);else cineShow(+d.dataset.ci);}});
let swx=null;
cine.addEventListener("pointerdown",e=>{swx=reading||e.target.closest("a,.cine-refs")?null:e.clientX;});
cine.addEventListener("pointerup",e=>{if(swx==null)return;const dx=e.clientX-swx;swx=null;if(Math.abs(dx)>70)cineGo((dx<0?1:-1)*(isAr()?-1:1));});


/* ---------- reading journey: the story opens in place and flows vertically ---------- */
let reading=false,crRaf=0,crIO=null,crTw=0,crPrev=0,crShown=-1;
const cr=$("#cr");
function crSection(m,k){
  const g=GG.find(q=>q.id===m.g),gi=GG.indexOf(g),first=!k||MM[k-1].g!==m.g,nx=MM[k+1];
  return `${first?`<div class="cr-part"><span class="label">${U.part} ${gi+1}</span><h2>${g.title.replace(g.hl,`<span class="grad">${g.hl}</span>`)}</h2><p>${g.sub}</p></div>`:""}
  <section class="cr-ms ${m.ch?"d":""}" id="cr-${m.id}" data-k="${k}">
    <div class="cr-wm" aria-hidden="true" dir="ltr">${m.yrL}</div>
    <div class="cr-head">
      <div class="meta">${chip(m)}<span class="date">${m.date}</span>${ageChip(m)}</div>
      <h2 class="cr-t">${m.title.split(" ").map((w,i)=>`<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(" ")}</h2>
      <p class="cr-h">${esc(m.hook)}</p>
    </div>
    <div class="sbody">${body(m)}</div>
    ${nx?`<button class="cr-next" data-crgo="${k+1}"><span class="label">${U.nextUp}</span><b>${esc(nx.title)}</b><span class="cr-arrow" aria-hidden="true">↓</span></button>`
        :`<div class="cr-end"><span class="label">${U.theEnd}</span><p>${esc(U.theEndSub)}</p></div>${reviewHTML()}`}
  </section>`;
}
function openRead(k){
  reading=true;cPaused=true;cine.classList.add("paused");cineLabels();
  cr.innerHTML=`<div class="cr-in"><aside class="cr-rail" aria-hidden="true"><div class="cr-yr grad"><span dir="ltr" id="cr-y"></span><small>${U.bc}</small></div><div class="cr-age" id="cr-age"></div><div class="cr-spine"><i id="cr-fill"></i></div></aside><div class="cr-body">${MM.map(crSection).join("")}</div></div>`;
  crShown=-1;crPrev=Math.round(Y[MM[k].id]);
  cine.classList.add("reading");
  const el=document.getElementById("cr-"+MM[k].id);
  cr.scrollTop=el.offsetTop-24;
  if(crIO)crIO.disconnect();
  crIO=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");crIO.unobserve(x.target);}}),{root:cr,threshold:.12,rootMargin:"0px 0px -8% 0px"});
  cr.querySelectorAll(".cr-ms,.cr-ms .scenes>li,.cr-ms .box,.cr-part,.cr-next,.cr-end").forEach(n=>crIO.observe(n));
  if(RM)cr.querySelectorAll(".cr-ms,.cr-ms .scenes>li,.cr-ms .box,.cr-part,.cr-next,.cr-end").forEach(n=>n.classList.add("in"));
  crSync();cr.focus({preventScroll:true});
}
function readGo(k){
  if(k<0||k>=MM.length)return;
  const el=document.getElementById("cr-"+MM[k].id);if(!el)return;
  cr.scrollTo({top:el.offsetTop-24,behavior:RM?"auto":"smooth"});
}
function crSync(){
  crRaf=0;if(!reading)return;
  const line=cr.scrollTop+cr.clientHeight*.38;let k=0;
  const secs=cr.querySelectorAll(".cr-ms");
  for(const s of secs){if(s.offsetTop<=line)k=+s.dataset.k;else break;}
  const s=secs[k],nx=secs[k+1];
  const start=s.offsetTop,end=nx?nx.offsetTop:cr.scrollHeight-cr.clientHeight*.62;
  const f=Math.max(0,Math.min(1,(line-start)/Math.max(1,end-start)));
  $("#cr-fill").style.transform=`scaleY(${f})`;
  cr.style.setProperty("--sp",(cr.scrollTop/Math.max(1,cr.scrollHeight-cr.clientHeight)).toFixed(4));
  secs.forEach((q,i)=>{const r=q.getBoundingClientRect().top-cr.getBoundingClientRect().top;q.style.setProperty("--py",(r*-.18).toFixed(1)+"px");});
  if(k!==crShown){
    crShown=k;ci=k;const m=MM[k];
    const num=Math.round(Y[m.id]);
    cancelAnimationFrame(crTw);
    const el=$("#cr-y"),from=crPrev;crPrev=num;
    if(RM||from===num)el.textContent=m.yrL;else{const t0=performance.now();const fn=t=>{const q=Math.min(1,(t-t0)/700),e=1-Math.pow(1-q,3);el.textContent=Math.round(from+(num-from)*e);if(q<1)crTw=requestAnimationFrame(fn);else el.textContent=m.yrL;};crTw=requestAnimationFrame(fn);}
    const g=age(m);$("#cr-age").innerHTML=g.before?U.ageBefore:g.born?U.ageBorn:U.ageL(`<b dir="ltr">${g.a}</b>`);
    const p=8+xs(Y[m.id])*.84;cine.style.setProperty("--ox",(isAr()?100-p:p)+"%");cine.style.setProperty("--hr",HUE[m.g]+"deg");
    cine.querySelectorAll(".seg-d").forEach((d,i)=>{d.classList.toggle("done",i<k);d.classList.toggle("cur",i===k);});
    $("#cr-y").parentElement.classList.toggle("d",!!m.ch);
  }
}
cr.addEventListener("scroll",()=>{if(vFor)hideV(true);hideTip();if(!crRaf)crRaf=requestAnimationFrame(crSync);},{passive:true});
cr.addEventListener("click",e=>{const b=e.target.closest("[data-crgo]");if(b)readGo(+b.dataset.crgo);});
function leaveRead(){reading=false;cine.classList.remove("reading");if(crIO)crIO.disconnect();cancelAnimationFrame(crTw);cr.innerHTML="";}
function closeRead(){const k=ci;leaveRead();cPrev=Math.round(Y[MM[k].id]);cPaused=true;cineShow(k);cineLabels();cine.classList.add("paused");$("#cine-pp").focus();}
$("#cine-back").onclick=closeRead;

/* verse popover: Van Dyke text on AVD links, a note on NLT links */
const vpop=document.createElement("div");vpop.className="vpop";vpop.setAttribute("role","tooltip");document.body.appendChild(vpop);
let vFor=null,vHide=0;
function verses(code){
  const m=code.match(/^(\w+) (\d+)(?::(\d+)(?:-(\d+))?)?$/),c=VD[m[1]]&&VD[m[1]][m[2]];if(!c)return "";
  const a=m[3]?+m[3]:c.o,b=m[4]?+m[4]:(m[3]?+m[3]:c.o+c.v.length-1);
  let h="";for(let v=a;v<=b;v++){const t=c.v[v-c.o];if(t)h+=`<p><sup dir="ltr">${v}</sup> ${esc(t)}</p>`;}
  return h;
}
function showV(a){
  clearTimeout(vHide);vFor=a;if(cineOn)cine.classList.add("hold");
  const avd=!!a.dataset.avd,code=a.dataset.avd||a.dataset.nlt,r=ref(code);
  vpop.className="vpop "+(avd?"avd":"nlt");
  vpop.innerHTML=avd
    ?`<div class="vp-h"><b>${r.label}</b><span>${U.avdHead}</span></div><div class="vp-b" dir="rtl" lang="ar">${verses(code)}</div><div class="vp-f">${U.avdFoot} <a href="${a.href}" target="_blank" rel="noopener">${U.readOn}</a></div>`
    :`<div class="vp-h"><b>${r.label}</b><span>${U.nltHead}</span></div><p class="vp-n">${U.nltBody}</p><div class="vp-f">${U.nltFoot} <a href="${a.href}" target="_blank" rel="noopener">${U.readOn}</a></div>`;
  vpop.style.display="block";vpop.scrollTop=0;
  const b=vpop.querySelector(".vp-b");if(b)b.scrollTop=0;
  const rc=a.getBoundingClientRect(),w=vpop.offsetWidth,h=vpop.offsetHeight;
  const left=Math.max(8,Math.min(rc.left+rc.width/2-w/2,innerWidth-w-8));
  let top=rc.bottom+8;if(top+h>innerHeight-8)top=Math.max(8,rc.top-h-8);
  vpop.style.left=left+"px";vpop.style.top=top+"px";
  requestAnimationFrame(()=>vpop.classList.add("in"));
}
function hideV(now){clearTimeout(vHide);vHide=setTimeout(()=>{cine.classList.remove("hold");vFor=null;vpop.classList.remove("in");vpop.style.display="none";},now?0:220);}
const isV=t=>t&&t.closest&&t.closest("[data-avd],[data-nlt]");
document.addEventListener("pointerover",e=>{if(e.pointerType==="touch")return;const a=isV(e.target);if(a&&a!==vFor)showV(a);else if(a||e.target.closest&&e.target.closest(".vpop"))clearTimeout(vHide);});
document.addEventListener("pointerout",e=>{if(e.pointerType==="touch")return;const from=isV(e.target)||(e.target.closest&&e.target.closest(".vpop"));if(!from)return;const to=e.relatedTarget;if(to&&(to===vFor||(vFor&&vFor.contains(to))||to.closest&&to.closest(".vpop")))return;hideV();});
document.addEventListener("click",e=>{
  const a=isV(e.target);
  if(a&&a!==vFor&&matchMedia("(hover: none)").matches){e.preventDefault();showV(a);return;}
  if(!a&&!(e.target.closest&&e.target.closest(".vpop"))&&vFor)hideV(true);
},true);
document.addEventListener("focusin",e=>{const a=isV(e.target);if(a)showV(a);});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&vFor)hideV(true);});
addEventListener("scroll",()=>{if(vFor)hideV(true);},{passive:true});

(function init(){
  let t=null,v=null;
  try{
    t=localStorage.getItem("daniel-theme");v=localStorage.getItem("daniel-view");
    if(localStorage.getItem("daniel-layout")==="descent")layout="descent";
    if(localStorage.getItem("daniel-lang")==="ar")lang="ar";
  }catch(e){}
  if(t!=="light")t="dark";
  document.documentElement.dataset.theme=t;
  const h=location.hash.replace("#","");
  if(h==="chapters"||h==="timeline")v=h;
  view=v==="chapters"?"chapters":"timeline";
  render();
})();
window.addEventListener("resize",()=>{if(view==="timeline"&&layout==="descent")placeDots()});
window.addEventListener("hashchange",()=>{
  const h=location.hash.replace("#","");
  if((h==="chapters"||h==="timeline")&&h!==view)setView(h,false);
});
