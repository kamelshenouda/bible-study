/* From Adam to the Nations: Genesis 4, 5 and 10 as a tree that opens branch by branch.
   Adam to Noah is the trunk: one name under the other, always open. Every other branch grows sideways from it.
   One set of positioned buttons plus SVG lines. Wide screens get a sideways tree, narrow ones an indented list. */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
const store={get:k=>{try{return localStorage.getItem("nations-"+k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem("nations-"+k,v)}catch(e){}}};
let lang=store.get("lang")==="ar"?"ar":"en",theme=store.get("theme")==="light"?"light":"dark";
const isAr=()=>lang==="ar";
let U=isAr()?AR:EN;
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const sheet=()=>innerWidth<=980; /* the card is a bottom sheet (same width as in style.css) */

/* ---------- the family ---------- */
const P=Object.fromEntries(PEOPLE.map(p=>[p.id,p]));
for(const p of PEOPLE)p.kids=PEOPLE.filter(q=>q.p===p.id).map(q=>q.id);
const lineOf=id=>{const l=[];for(let k=id;k;k=P[k].p)l.unshift(k);return l;};
const below=id=>P[id].kids.reduce((n,k)=>n+1+below(k),0);
const SONS=P.noah.kids;
const TRUNK=lineOf("noah"),BIG=["adam","noah",...SONS];
for(const p of PEOPLE){
  const l=lineOf(p.id);p.trunk=TRUNK.includes(p.id);p.count=below(p.id);
  p.depth=l.filter(k=>!TRUNK.includes(k)).length; /* steps away from the trunk */
  p.son=p.trunk?"noah":SONS.find(s=>l.includes(s))||"cain"; /* the branch, for its colour */
}
const nm=id=>isAr()?P[id].ar:P[id].en;
const PARENTS=PEOPLE.filter(p=>p.kids.length).map(p=>p.id);

/* ---------- state ---------- */
const START=[...TRUNK,...SONS];
let open=new Set(START),sel=null,scene=-1,playing=false,timer=0;
const walking=()=>scene>=0;
/* names lit on the tree: this scene's names, or the line from Noah to the chosen name */
function lit(){return new Set(walking()?SCENES[scene].names:sel?lineOf(sel):[]);}

/* ---------- the tree ---------- */
const nodesEl=$("#nodes"),links=$("#links"),treeEl=$("#tree");
const EL={},PATH={},POS={};
for(const p of PEOPLE){
  const b=document.createElement("button");
  b.className=`node s-${p.son}${p.clan?" clan":""}${BIG.includes(p.id)?" big":""}`;b.dataset.id=p.id;b.type="button";
  if(p.kids.length)b.setAttribute("aria-expanded","false");
  b.innerHTML=`<i></i><span class="nm"></span>${p.kids.length?'<small dir="ltr"></small>':""}`;
  EL[p.id]=b;
  if(p.p){const l=document.createElementNS("http://www.w3.org/2000/svg","path");l.setAttribute("class",`link s-${p.son}`);links.appendChild(l);PATH[p.id]=l;}
}
nodesEl.append(...PEOPLE.map(p=>EL[p.id]));
function visible(){const out=[];(function add(id){out.push(id);if(open.has(id))P[id].kids.forEach(add);})("adam");return out;}
const ROW=42,INDENT=20;
let raf=0,compact=false,edge=0; /* edge: where the trunk's column ends */
function plan(vis){
  const W=treeEl.clientWidth,to={},w=id=>EL[id].offsetWidth;
  /* columns: Cain's line sits above Noah's families, so each side gets its own widths; they share the trunk's */
  const side=id=>P[id].son==="cain"?1:0,cols=[[0],[0]];
  vis.forEach(id=>{for(const s of P[id].trunk?[0,1]:[side(id)]){const d=P[id].depth;cols[s][d]=Math.max(cols[s][d]||0,w(id));}});
  const gap=Math.min(120,...cols.map(c=>(W-c.reduce((a,b)=>a+b,0))/Math.max(1,c.length-1)));
  compact=W<620||gap<22;
  if(compact){vis.forEach((id,i)=>to[id]={x:P[id].depth*INDENT,y:i*ROW+ROW/2,w:w(id),o:1});return {to,W,H:vis.length*ROW};}
  const xs=cols.map(c=>{const x=[0];c.forEach((v,d)=>x[d+1]=x[d]+v+gap);return x;}),at=id=>xs[side(id)][P[id].depth];
  const leaves=vis.filter(id=>!open.has(id)||!P[id].kids.length).length,rh=Math.max(31,Math.min(48,560/leaves));
  const TR=36;let y=0,last=null;edge=cols[0][0];
  const put=id=>{
    const ks=open.has(id)?P[id].kids:[];
    if(!ks.length){if(last&&last!==P[id].p)y+=rh*.35;last=P[id].p;y+=rh;to[id]={x:at(id),y:y-rh/2,w:w(id),o:1};return;}
    ks.forEach(put);
    to[id]={x:at(id),y:(to[ks[0]].y+to[ks[ks.length-1]].y)/2,w:w(id),o:1};
  };
  /* the trunk: Adam beside his other children, then down to Noah, who sits beside his own */
  const others=(open.has("adam")?P.adam.kids:[]).filter(k=>!P[k].trunk);others.forEach(put);
  const a=others.length?(to[others[0]].y+to[others[others.length-1]].y)/2:TR/2,n=a+TR*(TRUNK.length-1);
  y+=rh*.6;last=null;
  SONS.forEach(put);
  const mid=(to[SONS[0]].y+to[SONS[2]].y)/2,down=Math.max(0,n-mid),noah=mid+down;
  if(down)vis.forEach(id=>{if(to[id]&&P[id].son!=="cain")to[id].y+=down;});
  TRUNK.forEach((id,i)=>to[id]={x:0,y:a+(noah-a)*i/(TRUNK.length-1),w:w(id),o:1});
  return {to,W,H:Math.max(y+down,noah+TR/2)};
}
function draw(W){
  const X=v=>isAr()?W-v:v,f=n=>n.toFixed(1);
  for(const id in POS){
    const a=POS[id],el=EL[id];
    el.style.transform=`translate(${f(isAr()?-a.x:a.x)}px,${f(a.y)}px) translateY(-50%)`;el.style.opacity=a.o;
    const l=PATH[id],q=l&&POS[P[id].p];if(!q)continue;
    if(P[id].trunk){const t=X(a.x+9);l.setAttribute("d",`M${f(t)} ${f(q.y+9)}V${f(Math.max(q.y+9,a.y-9))}`);}
    else if(compact){const px=q.x+9,cx=a.x+3,r=Math.min(9,Math.max(0,a.y-q.y-14)),top=Math.min(q.y+12,a.y);
      l.setAttribute("d",`M${f(X(px))} ${f(top)}V${f(Math.max(top,a.y-r))}Q${f(X(px))} ${f(a.y)} ${f(X(px+r))} ${f(a.y)}H${f(X(Math.max(cx,px+r)))}`);}
    else{const s0=q.x+q.w+4,sx=P[P[id].p].trunk?Math.max(s0,edge):s0,ex=a.x+2,m=(sx+ex)/2;l.setAttribute("d",`M${f(X(s0))} ${f(q.y)}H${f(X(sx))}C${f(X(m))} ${f(q.y)} ${f(X(m))} ${f(a.y)} ${f(X(ex))} ${f(a.y)}`);}
    l.style.opacity=a.o;
  }
}
function layout(animate,done){
  cancelAnimationFrame(raf);
  const vis=visible(),shown=new Set(vis);
  for(const id of vis){EL[id].hidden=false;if(PATH[id])PATH[id].style.display="";}
  paint();
  const {to,W,H}=plan(vis),from={};
  const near=(id,map)=>{for(let k=P[id].p;k;k=P[k].p)if(map[k])return map[k];return to.adam;};
  const old={...POS};
  for(const id of vis)from[id]=old[id]||{...near(id,old),w:to[id].w,o:0};
  for(const id in old)if(!shown.has(id)){from[id]=old[id];to[id]={...near(id,to),w:old[id].w,o:0};} /* folding back into its parent */
  treeEl.style.height=H+"px";links.setAttribute("width",W);links.setAttribute("height",H);
  const ids=Object.keys(to),fresh=ids.filter(id=>!old[id]);
  const delay=id=>{const i=fresh.indexOf(id);return i<0?0:Math.min(i*28,340);};
  const D=520,all=D+Math.max(0,...ids.map(delay)),t0=performance.now();
  const end=()=>{for(const id in POS)if(!shown.has(id)){delete POS[id];EL[id].hidden=true;if(PATH[id])PATH[id].style.display="none";}};
  const at=t=>{for(const id of ids){
    const k=Math.max(0,Math.min(1,(t-delay(id))/D)),e=1-Math.pow(1-k,3),a=from[id],b=to[id];
    POS[id]={x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*e,o:a.o+(b.o-a.o)*e,w:b.w};}
    draw(W);};
  if(!animate||RM){at(1e9);end();if(done)done(to);return;}
  at(0);if(done)done(to);
  const step=now=>{const t=now-t0;at(t);if(t<all)raf=requestAnimationFrame(step);else end();};
  raf=requestAnimationFrame(step);
}
/* text, selection and lit names; no positions */
function paint(){
  const on=lit(),any=on.size>1||walking(); /* Adam alone does not dim the rest */
  for(const p of PEOPLE){
    const el=EL[p.id],isOpen=open.has(p.id);
    el.querySelector(".nm").textContent=nm(p.id);
    if(p.kids.length){el.setAttribute("aria-expanded",isOpen);const s=el.querySelector("small");s.textContent="+"+p.count;s.hidden=isOpen;}
    el.classList.toggle("lit",on.has(p.id));el.classList.toggle("dim",any&&!on.has(p.id));
    if(sel===p.id&&!walking())el.setAttribute("aria-current","true");else el.removeAttribute("aria-current");
    if(PATH[p.id])PATH[p.id].classList.toggle("lit",on.has(p.id)&&(walking()||on.has(p.p)));
  }
  const allOpen=PARENTS.every(id=>open.has(id));
  const b=$("#all");if(b){b.textContent=allOpen?U.closeAll:U.openAll;b.dataset.close=allOpen?"1":"";}
}
/* bring names into the free part of the screen (above the sheet on small screens) */
function follow(ids,to){
  const ys=ids.filter(id=>to[id]).map(id=>to[id].y);if(!ys.length)return;
  const base=treeEl.getBoundingClientRect().top+scrollY,a=base+Math.min(...ys)-30,b=base+Math.max(...ys)+30;
  const top=70,free=innerHeight-top-(sheet()&&!$("#card").hidden?$("#card").offsetHeight:0)-10;
  if(a>=scrollY+top&&b<=scrollY+top+free)return;
  scrollTo({top:Math.max(base-76,b-a>free?a-top:(a+b)/2-top-free/2),behavior:RM?"auto":"smooth"});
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
function choose(id,animate=true){
  halt();scene=-1;sel=id;
  lineOf(id).slice(0,-1).forEach(k=>open.add(k));if(P[id].kids.length)open.add(id);
  card();layout(animate,to=>follow([id,...P[id].kids],to));
}
function tap(id){
  if(!walking()&&sel===id&&open.has(id)&&!P[id].trunk){open.delete(id);layout(true);return;} /* a second tap folds the branch */
  choose(id);
}
function toScene(i){
  clearTimeout(timer);scene=i;sel=null;
  open=new Set(TRUNK);for(const n of SCENES[i].names)lineOf(n).slice(0,-1).forEach(k=>open.add(k));
  card();layout(true,to=>follow(SCENES[i].names,to));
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
  $("#tools").innerHTML=`<button class="pill solid" id="walk"><span aria-hidden="true">▶</span> ${U.walk}</button>
   <button class="pill s-noah" data-son="noah"><i></i>${U.trunk} <span class="n"><span dir="ltr">${TRUNK.length}</span> ${U.gens}</span></button>
   ${SONS.map(id=>`<button class="pill s-${id}" data-son="${id}"><i></i>${esc(nm(id))} <span class="n"><span dir="ltr">${P[id].count}</span> ${U.names}</span></button>`).join("")}
   <span class="sp"></span><button class="ghost" id="all"></button>`;
  $("#story").innerHTML=`<h2>${U.story}</h2><p class="sub">${U.storySub}</p><ol class="scenes">${SCENES.map((s,i)=>`<li id="scene-${i+1}"><span class="num" aria-hidden="true">${i+1}</span><div><h3>${esc(sceneT(s))}</h3>${refsOf(s)}${bullets(sceneB(s))}<button class="linkish" data-show="${i}">${U.showTree}</button></div></li>`).join("")}</ol>`;
  $("#outside").innerHTML=`<div class="box"><div class="label">${U.outLabel}</div>${U.out.map(x=>`<p>${x}</p>`).join("")}</div>`;
  $("#foot").innerHTML=U.foot.map(x=>`<p>${x}</p>`).join("");
}
function render(){text();card();for(const id in POS)delete POS[id];for(const p of PEOPLE){EL[p.id].hidden=true;if(PATH[p.id])PATH[p.id].style.display="none";}layout(false);}

document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(b.classList.contains("node"))tap(d.id);
  else if(d.go)choose(d.go);
  else if(d.son)choose(d.son);
  else if(b.id==="walk"){playing=true;toScene(0);toTree();}
  else if(b.id==="all"){open=new Set(d.close?START:PARENTS);if(walking())closeCard();if(d.close&&sel&&!visible().includes(sel)){sel=null;card();}layout(true);}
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
if(!sheet())sel="adam";
render();
/* the name widths change when the fonts arrive, and the tree follows the window */
let lastW=treeEl.clientWidth;
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>layout(false));
new ResizeObserver(()=>{const w=treeEl.clientWidth;if(w!==lastW){lastW=w;layout(false);}}).observe(treeEl);
