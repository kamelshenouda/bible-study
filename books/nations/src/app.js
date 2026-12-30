/* The Nations of Genesis 10: Genesis 4, 5, 10 and 11:1-9 as a tree that grows from top to bottom.
   Adam to Noah runs down the middle, with Cain's line on one side and Abel on the other. Below Noah each son's family
   hangs in columns. A wide screen shows every family at once; a narrow one opens one son's family at a time. */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
const store={get:k=>{try{return localStorage.getItem("nations-"+k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem("nations-"+k,v)}catch(e){}}};
const asked=new URLSearchParams(location.search).get("lang"); /* a link from another study keeps its language */
let lang=(asked||store.get("lang"))==="ar"?"ar":"en",theme=store.get("theme")==="light"?"light":"dark";
const isAr=()=>lang==="ar";
let U=isAr()?AR:EN;
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow=()=>innerWidth<=1100; /* one family at a time, and the card is a bottom sheet (same width as in style.css) */

/* ---------- the family ---------- */
const P=Object.fromEntries(PEOPLE.map(p=>[p.id,p]));
for(const p of PEOPLE)p.kids=PEOPLE.filter(q=>q.p===p.id).map(q=>q.id);
const lineOf=id=>{const l=[];for(let k=id;k;k=P[k].p)l.unshift(k);return l;};
const below=id=>P[id].kids.reduce((n,k)=>n+1+below(k),0);
const SONS=P.noah.kids;
const TRUNK=lineOf("noah"),BIG=["adam","noah",...SONS],FOLD=["cain",...SONS]; /* FOLD: the branches that open and close */
for(const p of PEOPLE){
  const l=lineOf(p.id);p.trunk=TRUNK.includes(p.id);p.count=below(p.id);
  p.son=p.trunk?"noah":SONS.find(s=>l.includes(s))||"cain"; /* the branch, for its colour */
}
const nm=id=>isAr()?P[id].ar:P[id].en;
/* How a family is drawn. Families of single names hang as a list under their father; the rest stand side by side.
   A name in a list is a "leaf"; every other name is a box. */
const SPREAD=id=>SONS.includes(id)||id==="noah"||id==="eber"||P[id].kids.length===1;
const HANG=id=>P[id].kids.length>0&&!SPREAD(id)&&!P[id].trunk;
for(const p of PEOPLE){
  const up=lineOf(p.id).slice(0,-1),plain=p.p?P[p.p].kids.filter(k=>!P[k].kids.length):[];
  p.leaf=up.some(HANG)||(SONS.includes(p.p)&&!p.kids.length&&plain.length>1);
}

/* ---------- state ---------- */
let open=new Set(narrow()?[]:FOLD),sel=null,scene=-1,playing=false,timer=0;
const walking=()=>scene>=0;
/* names lit on the tree: this scene's names, or the line from Noah to the chosen name */
function lit(){return new Set(walking()?SCENES[scene].names:sel?lineOf(sel):[]);}

/* ---------- the tree ---------- */
const nodesEl=$("#nodes"),links=$("#links"),treeEl=$("#tree"),inner=$("#inner");
const EL={},PATH={},POS={};
for(const p of PEOPLE){
  const b=document.createElement("button");
  b.className=`node s-${p.son}${p.clan?" clan":""}${p.leaf?" leaf":" bx"}${p.trunk?" trunk":""}${BIG.includes(p.id)?" big":""}`;b.dataset.id=p.id;b.type="button";
  if(FOLD.includes(p.id))b.setAttribute("aria-expanded","false");
  b.innerHTML=`<i></i><span class="nm"></span>${FOLD.includes(p.id)?"<small></small>":""}`;
  EL[p.id]=b;
  if(p.p){const l=document.createElementNS("http://www.w3.org/2000/svg","path");l.setAttribute("class",`link s-${p.son}${p.trunk||SONS.includes(p.id)?" thick":""}`);links.appendChild(l);PATH[p.id]=l;}
}
nodesEl.append(...PEOPLE.map(p=>EL[p.id]));
const shownKids=id=>FOLD.includes(id)&&!open.has(id)?[]:P[id].kids;
function visible(){const out=[];(function add(id){out.push(id);shownKids(id).forEach(add);})("adam");return out;}
let raf=0,scale=1;
/* Works out where every visible name goes: x is its left edge, y its middle. A leaf also gets the rail it hangs from:
   rx is the rail, ry where the rail starts, and k says how the line reaches it (0 a box, 1 a curve to the rail, 2 straight down). */
function plan(vis){
  const W=treeEl.clientWidth,one=narrow(),to={},w=id=>EL[id].offsetWidth,h=id=>EL[id].offsetHeight;
  const LH=one?32:27,TG=14,GX=one?12:20;
  const box=(id,x,y)=>{to[id]={x,y:y+h(id)/2,w:w(id),h:h(id),rx:0,ry:0,k:0,o:1};};
  function list(ids){
    const rows=[];(function add(a,lv,up){for(const id of a){rows.push({id,lv,up});add(P[id].kids,lv+1,id);}})(ids,0,null);
    return {w:Math.max(...rows.map(q=>14+q.lv*18+w(q.id))),h:rows.length*LH,ax:4,put(x,y,k=1,from=y){rows.forEach((q,i)=>{
      const left=x+14+q.lv*18,mid=y+LH*(i+.5);
      to[q.id]={x:left,y:mid,w:w(q.id),h:LH,rx:left-10,ry:q.up?to[q.up].y+9:from,k:q.up?2:k,o:1};});}};
  }
  /* children side by side: single names share one list, the others get their own column */
  function row(ids,gap){
    const plain=ids.filter(k=>P[k].leaf),parts=[];
    for(const k of ids){if(!P[k].leaf)parts.push(block(k));else if(k===plain[0])parts.push(list(plain));}
    let x=0;const at=parts.map(b=>{const l=x;x+=b.w+gap;return l;}),last=parts.length-1;
    return {w:x-gap,h:Math.max(...parts.map(b=>b.h)),ax:(at[0]+parts[0].ax+at[last]+parts[last].ax)/2,put(x0,y){parts.forEach((b,i)=>b.put(x0+at[i],y));}};
  }
  function block(id){
    const ks=shownKids(id),bw=w(id),bh=h(id);
    if(!ks.length)return {w:bw,h:bh,ax:bw/2,put:(x,y)=>box(id,x,y)};
    if(HANG(id)){const l=list(ks);return {w:Math.max(bw,l.w+6),h:bh+4+l.h,ax:bw/2,put(x,y){box(id,x,y);l.put(x+6,y+bh+4,2,y+bh);}};}
    const r=row(ks,id==="noah"?GX*2.2:GX),off=Math.max(0,bw/2-r.ax),ax=r.ax+off,vg=P[id].son==="cain"?TG:id==="noah"?54:r.w>bw*1.6?40:20;
    return {w:Math.max(r.w+off,ax+bw/2),h:bh+vg+r.h,ax,put(x,y){box(id,x+ax-bw/2,y);r.put(x+off,y+bh+vg);}};
  }
  const cain=block("cain"),arm=one?60:90; /* arm: how far Cain and Abel stand from the trunk */
  const openSon=one?SONS.find(s=>open.has(s)):null,fam=openSon?row(P[openSon].kids,GX):null,all=one?null:block("noah");
  const need=one?Math.max(2*(arm+cain.w),fam?fam.w:0,SONS.reduce((a,s)=>a+w(s)+10,0)):all.w;
  scale=Math.min(1,W/need);const V=W/scale,cx=one?V/2:(V-all.w)/2+all.ax;
  let y=0;TRUNK.forEach((id,i)=>{
    if(i<TRUNK.length-1||one)box(id,cx-w(id)/2,y);
    if(i===1){cain.put(cx-arm-cain.w,y);box("abel",cx+arm,y);}
    if(i<TRUNK.length-1)y+=h(id)+(i?TG:28);
  });
  let H;
  if(one){
    y+=h("noah")+44;SONS.forEach((s,i)=>box(s,V*(2*i+1)/6-w(s)/2,y));H=y+h("shem");
    if(fam){fam.put((V-fam.w)/2,H+44);H+=44+fam.h;}
  }else{all.put((V-all.w)/2,y);H=y+all.h;}
  return {to,V,H:H+16};
}
function draw(V){
  const X=v=>isAr()?V-v:v,f=n=>n.toFixed(1);
  for(const id in POS){
    const a=POS[id],el=EL[id];
    el.style.transform=`translate(${f(isAr()?-a.x:a.x)}px,${f(a.y)}px) translateY(-50%)`;el.style.opacity=a.o;
    const l=PATH[id],q=l&&POS[P[id].p];if(!q)continue;
    const sx=X(q.x+q.w/2),sy=q.y+q.h/2,curve=(x,y)=>`M${f(sx)} ${f(sy)}C${f(sx)} ${f((sy+y)/2)} ${f(x)} ${f((sy+y)/2)} ${f(x)} ${f(y)}`;
    if(!a.k)l.setAttribute("d",curve(X(a.x+a.w/2),a.y-a.h/2));
    else{const t=Math.max(a.ry,a.y-7);l.setAttribute("d",`${a.k===1?curve(X(a.rx),a.ry):`M${f(X(a.rx))} ${f(a.ry)}`}V${f(t)}Q${f(X(a.rx))} ${f(a.y)} ${f(X(a.rx+7))} ${f(a.y)}H${f(X(a.x+2))}`);}
    l.style.opacity=a.o;
  }
}
function layout(animate,done){
  cancelAnimationFrame(raf);
  const vis=visible(),shown=new Set(vis);
  for(const id of vis){EL[id].hidden=false;if(PATH[id])PATH[id].style.display="";}
  paint();
  const {to,V,H}=plan(vis),from={};
  const near=(id,map)=>{for(let k=P[id].p;k;k=P[k].p)if(map[k])return map[k];return to.adam;};
  const spot=(p,me)=>({x:p.x+p.w/2-me.w/2,y:p.y,rx:p.x+p.w/2,ry:p.y}); /* on top of its parent */
  const old={...POS};
  for(const id of vis)from[id]=old[id]||{...to[id],...spot(near(id,old),to[id]),o:0};
  for(const id in old)if(!shown.has(id)){from[id]=old[id];to[id]={...old[id],...spot(near(id,to),old[id]),o:0};} /* folding back into its parent */
  treeEl.style.height=H*scale+"px";inner.style.width=V+"px";inner.style.transform=`scale(${scale})`;links.setAttribute("width",V);links.setAttribute("height",H);
  const ids=Object.keys(to),fresh=ids.filter(id=>!old[id]);
  const delay=id=>{const i=fresh.indexOf(id);return i<0?0:Math.min(i*18,340);};
  const D=520,all=D+Math.max(0,...ids.map(delay)),t0=performance.now();
  const end=()=>{for(const id in POS)if(!shown.has(id)){delete POS[id];EL[id].hidden=true;if(PATH[id])PATH[id].style.display="none";}};
  const at=t=>{for(const id of ids){
    const k=Math.max(0,Math.min(1,(t-delay(id))/D)),e=1-Math.pow(1-k,3),a=from[id],b=to[id];
    const go=n=>a[n]+(b[n]-a[n])*e;
    POS[id]={x:go("x"),y:go("y"),rx:go("rx"),ry:go("ry"),o:go("o"),w:b.w,h:b.h,k:b.k};}
    draw(V);};
  if(!animate||RM){at(1e9);end();if(done)done(to);return;}
  at(0);if(done)done(to);
  const step=now=>{const t=now-t0;at(t);if(t<all)raf=requestAnimationFrame(step);else end();};
  raf=requestAnimationFrame(step);
}
/* text, selection and lit names; no positions */
function paint(){
  const on=lit(),any=on.size>1||(walking()&&on.size>0); /* Adam alone does not dim the rest, nor does a scene that names no one (Babel) */
  for(const p of PEOPLE){
    const el=EL[p.id],isOpen=open.has(p.id);
    el.querySelector(".nm").textContent=nm(p.id);
    if(FOLD.includes(p.id)){el.setAttribute("aria-expanded",isOpen);const s=el.querySelector("small");
      s.innerHTML=p.id==="cain"?`<span dir="ltr">+${p.count}</span>`:`<span dir="ltr">${p.count}</span> ${U.names}`;s.hidden=p.id==="cain"&&isOpen;}
    el.classList.toggle("lit",on.has(p.id));el.classList.toggle("dim",any&&!on.has(p.id));
    if(sel===p.id&&!walking())el.setAttribute("aria-current","true");else el.removeAttribute("aria-current");
    const l=PATH[p.id];if(l){const lt=on.has(p.id)&&(walking()||on.has(p.p));l.classList.toggle("lit",lt);if(lt)links.append(l);} /* lit lines go on top */
  }
}
/* bring names into the free part of the screen (above the sheet on small screens) */
function follow(ids,to){
  const ys=ids.filter(id=>to[id]).map(id=>to[id].y*scale);if(!ys.length)return;
  const base=treeEl.getBoundingClientRect().top+scrollY,a=base+Math.min(...ys)-30,b=base+Math.max(...ys)+30;
  const top=70,free=innerHeight-top-(narrow()&&!$("#card").hidden?$("#card").offsetHeight:0)-10;
  if(a>=scrollY+top&&b<=scrollY+top+free)return;
  scrollTo({top:Math.max(base-76,b-a>free?a-top:(a+b)/2-top-free/2),behavior:RM?"auto":"smooth"});
}

/* on a wide screen the card stands on the side away from the names it is about */
function dock(ids,to){
  const xs=ids.filter(id=>to[id]).map(id=>to[id].x+to[id].w/2);
  $("#card").classList.toggle("start",xs.length>0&&xs.reduce((a,b)=>a+b,0)/xs.length>inner.offsetWidth/2+60);
}

/* ---------- the card ---------- */
const bullets=b=>`<ul>${b.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
const nameBtn=id=>`<button class="chip s-${P[id].son}" data-go="${id}">${esc(nm(id))}</button>`;
const sceneT=s=>isAr()?s.tAr:s.t,sceneB=s=>isAr()?s.bAr:s.b;
const refsOf=s=>`<div class="refs">${[s.r,s.also].filter(Boolean).map(refChip).join("")}</div>`;
function personHTML(id){
  const p=P[id],si=SCENES.findIndex(s=>s.names.includes(id)),line=lineOf(id);
  return `<div class="label s-${p.son}">${p.clan?U.people:U.person}</div>
   <h2>${esc(nm(id))}</h2><p class="other" ${isAr()?'lang="en" dir="ltr"':'lang="ar" dir="rtl"'}>${esc(isAr()?p.en:p.ar)}</p>
   <div class="refs">${refChip(p.v)}</div>
   ${(p.notes||[]).map(n=>`<div class="note"><p>${esc(n[isAr()?1:0])}</p>${sceneRef(n[2])}</div>`).join("")}
   ${line.length>1?`<h3>${U.line}</h3><div class="chips line">${line.map(nameBtn).join('<span aria-hidden="true">›</span>')}</div>`:""}
   ${p.kids.length?`<h3>${U.under(esc(nm(id)))}</h3><div class="chips">${p.kids.map(nameBtn).join("")}</div>`:""}
   ${p.twin?`<p class="twin">${U.twin(nameBtn(P[p.twin].p))}</p>`:""}
   ${p.again?`<h3>${U.again}</h3><div class="refs">${p.again.map(refChip).join("")}</div>${p.trunk||BIG.includes(id)?"":`<p class="tiny">${U.againNote}</p>`}`:""}
   ${si>=0?`<h3>${U.inScene}</h3><button class="linkish" data-scene="${si}">${si+1}. ${esc(sceneT(SCENES[si]))}</button>`:""}`;
}
function sceneHTML(i){
  const s=SCENES[i];
  return `<div class="label">${U.scene(i+1,SCENES.length)}</div><h2>${esc(sceneT(s))}</h2>${refsOf(s)}${bullets(sceneB(s))}`;
}
function card(){
  const c=$("#card");c.hidden=!walking()&&!sel;if(c.hidden)return;
  const ctl=walking()?`<div class="ctl"><button class="pill" data-step="-1" aria-label="${U.prev}" ${scene?"":"disabled"}>${isAr()?"→":"←"}</button><button class="pill solid" data-play>${playing?U.pause:U.play}</button><button class="pill" data-step="1" aria-label="${U.next}" ${scene<SCENES.length-1?"":"disabled"}>${isAr()?"←":"→"}</button><div class="prog"><i style="width:${(scene+1)/SCENES.length*100}%"></i></div></div>`:"";
  c.innerHTML=`<button class="x" data-close aria-label="${U.close}">×</button><div class="in">${walking()?sceneHTML(scene):personHTML(sel)}</div>${ctl}`;
  c.scrollTop=0;
}

/* ---------- moving around ---------- */
/* open the branches these names are on; a narrow screen keeps one son's family open */
function reveal(ids){
  const need=ids.flatMap(id=>FOLD.filter(k=>k!==id&&lineOf(id).includes(k)));
  if(!narrow())need.forEach(k=>open.add(k));
  else if(need.length)open=new Set([...need,...(need.includes("cain")?SONS.filter(k=>open.has(k)):[])]);
}
function choose(id){
  halt();scene=-1;sel=id;reveal([id]);
  card();layout(true,to=>{dock([id],to);follow([id],to);});
}
function tap(id){
  if(FOLD.includes(id)&&!open.has(id)){ /* a closed branch opens first; its card comes with the next tap */
    halt();scene=-1;sel=null;card();
    if(narrow()&&id!=="cain")SONS.forEach(k=>open.delete(k));
    open.add(id);layout(true,to=>follow([id,...P[id].kids],to));return;
  }
  if(!walking()&&sel===id&&FOLD.includes(id)){open.delete(id);sel=null;card();layout(true);return;} /* tapping it again folds it */
  choose(id);
}
function toScene(i){
  clearTimeout(timer);scene=i;sel=null;
  const names=SCENES[i].names;
  if(!narrow())open=new Set(FOLD);else{open.clear();reveal(names);}
  card();layout(true,to=>{dock(names,to);follow(names.length?names:SONS,to);});
  if(playing)wait();
}
/* reading time for the scene, then on to the next; waits while a verse is open */
function wait(){
  clearTimeout(timer);const words=sceneB(SCENES[scene]).join(" ").split(/\s+/).length;
  timer=setTimeout(function next(){
    if(vFor){timer=setTimeout(next,1200);return;}
    if(scene<SCENES.length-1)toScene(scene+1);else{halt();card();}
  },3200+words*380);
}
const toTree=()=>$("#stage").scrollIntoView({block:"start",behavior:RM?"auto":"smooth"});
function halt(){playing=false;clearTimeout(timer);}
function closeCard(){halt();scene=-1;sel=null;card();paint();}

/* ---------- page text ---------- */
function text(){
  const d=document.documentElement;d.lang=lang;d.dir=isAr()?"rtl":"ltr";d.dataset.theme=theme;document.title=U.docTitle;
  $("#brand").textContent=U.brand;$("#lang").textContent=U.langBtn;$("#theme").textContent=theme==="dark"?U.light:U.dark;
  $("#hero").innerHTML=`<div class="label">${U.eyebrow}</div><h1>${U.h1}</h1><p class="lead">${U.lead}</p>`;
  $("#tools").innerHTML=`<button class="pill solid" id="walk"><span aria-hidden="true">▶</span> ${U.walk}</button><span class="hint">${narrow()?U.hintOne:U.hint}</span>`;
  $("#story").innerHTML=`<h2>${U.story}</h2><p class="sub">${U.storySub}</p><ol class="scenes">${SCENES.map((s,i)=>`<li id="scene-${i+1}"><span class="num" aria-hidden="true">${i+1}</span><div><h3>${esc(sceneT(s))}</h3>${refsOf(s)}${bullets(sceneB(s))}<button class="linkish" data-show="${i}">${U.showTree}</button></div></li>`).join("")}</ol>`;
  $("#outside").innerHTML=`<div class="box"><div class="label">${U.outLabel}</div>${U.out.map(x=>`<p>${x}</p>`).join("")}</div>`;
  $("#foot").innerHTML=U.foot.map(x=>`<p>${x}</p>`).join("");
}
function render(){text();card();for(const id in POS)delete POS[id];for(const p of PEOPLE){EL[p.id].hidden=true;if(PATH[p.id])PATH[p.id].style.display="none";}layout(false);}

document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(b.classList.contains("node"))tap(d.id);
  else if(d.go)choose(d.go);
  else if(b.id==="walk"){playing=true;toScene(0);toTree();}
  else if(d.step){halt();toScene(scene+ +d.step);}
  else if("play" in d){playing=!playing;if(playing&&scene===SCENES.length-1)toScene(0);else{card();if(playing)wait();else clearTimeout(timer);}}
  else if("close" in d)closeCard();
  else if(d.show){halt();toScene(+d.show);toTree();}
  else if(d.scene)$("#scene-"+(+d.scene+1)).scrollIntoView({behavior:RM?"auto":"smooth"});
  else if(b.id==="lang"){halt();lang=isAr()?"en":"ar";U=isAr()?AR:EN;store.set("lang",lang);render();}
  else if(b.id==="theme"){theme=theme==="dark"?"light":"dark";store.set("theme",theme);document.documentElement.dataset.theme=theme;b.textContent=theme==="dark"?U.light:U.dark;}
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!vFor&&!$("#card").hidden)closeCard();});
$("#rib").innerHTML=[...Array(10)].map((_,i)=>`<path d="M${560+i*26},-60 C${380+i*30},${160+i*6} ${820-i*22},${300-i*8} ${600+i*40},600" stroke-width="${34-i*2}" opacity="${(.92-i*.06).toFixed(2)}"/>`).join("");
render();
/* the name widths change when the fonts arrive, and the tree follows the window */
let lastW=treeEl.clientWidth,was=narrow();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>layout(false));
new ResizeObserver(()=>{const w=treeEl.clientWidth;if(!w||w===lastW)return;lastW=w; /* a hidden window can report no width */
  if(was!==narrow()){was=narrow();text();open=new Set(was?[]:FOLD);if(walking())reveal(SCENES[scene].names);else if(sel)reveal([sel]);}
  layout(false);}).observe(treeEl);
