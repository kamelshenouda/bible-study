/* The Bible Maps engine: one page (/maps/) for every map study, with a selector at the top.
   Each map's data.js (built by tools/build.mjs from books/<slug>/) puts its data in MAPS[slug]; useMap() reads it into the variables below.
   MAPLIST: what the selector shows (slug, title, titleAr, sub, subAr, group "ot"/"nt", v).
   CFG: key (storage prefix), minW [desktop, mobile] (smallest camera width in degrees), minZoom (smallest view width),
   gospels (Jesus: the four Gospel book codes, which turns on the harmony / one-Gospel switch and the badges),
   nearW (pins and country names with near:true show only when the view is narrower than this many degrees; near can also be its own number),
   A stop can have "also": what else the text shows there, drawn after the traveller's own route and only at that stop. Each: s (scene number), k, who/whoAr, and
   move: path [places] (someone else's journey) · span: path [a,b] (from here to there) · area: d [[lon,lat]...] (tone "burn" for destruction) · look: at (north, south, east, west) · mark: at. Labels: lab [lon,lat] (area), lp (how far along the line), off [x,y] pixels, bend (how much the line curves, minus for the other side; .14 if not set). minW on a stop or an item: [desktop, phone] how close the map may come there, in degrees.
   hours (show short trips in hours), pace [fast, slow] (km a day on foot; 30 to 20 if not set). LETTERS is Paul's only. */
let CFG,PLACES,COUNTRIES,PARTS,LETTERS,BASE,VD,WB,EN,AR;
const $=s=>document.querySelector(s);
const ENV=`<svg class="env" viewBox="0 0 14 10" aria-hidden="true"><rect x=".7" y=".7" width="12.6" height="8.6" rx="1.4"/><path d="M1.2 1.6 7 5.8l5.8-4.2"/></svg>`;
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
/* the page's own words, the same for every map */
const PAGE={en:{brand:"Bible Maps",choose:"Choose a map",ot:"Old Testament",nt:"New Testament",home:"← All studies",failed:"The map could not load. Check the connection, then try again.",retry:"Try again",look:"Switch between terrain and clean",on:"On the map",others:"Other people",nextTrip:"Next trip",prevTrip:"Previous trip",dirs:["North","East","South","West"]},
 ar:{brand:"خرايط الكتاب المقدس",choose:"اختار خريطة",ot:"العهد القديم",nt:"العهد الجديد",home:"→ كل الدراسات",failed:"الخريطة ما فتحتش. اتأكد من النت وجرّب تاني.",retry:"جرّب تاني",look:"بدّل بين التضاريس والبسيطة",on:"على الخريطة",others:"ناس تانية",nextTrip:"الرحلة الجاية",prevTrip:"الرحلة اللي فاتت",dirs:["شمال","شرق","جنوب","غرب"]}};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
/* language, theme and terrain are shared by all the maps; the part and the Gospel being followed are kept for each map */
const SHARED=["lang","theme","map"];
const store={get:k=>SHARED.includes(k)?ls.get("maps-"+k)||MAPLIST.map(m=>ls.get(m.slug+"-"+k)).find(Boolean)||null:ls.get(CFG.key+"-"+k),
  set:(k,v)=>ls.set((SHARED.includes(k)?"maps":CFG.key)+"-"+k,v)};
let lang=store.get("lang")||"en",theme=store.get("theme")||"dark",look=store.get("map")||"terrain";
let U,slug=null;
const AT=location.protocol==="file:"?"":"/maps/"; /* also right when the address has no slash at the end */
const isAr=()=>lang==="ar";
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const desk=()=>innerWidth>900;

/* ---------- projection: Mercator in degrees (x = longitude, y = -mercator latitude) ---------- */
const my=lat=>-(180/Math.PI)*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const XY=id=>[PLACES[id].lon,my(PLACES[id].lat)];

/* ---------- references and Bible.com links ---------- */
function ref(code){
  const m=code.match(/^(\w+) (\d+)(?::(\d+)(?:-(\d+)(?::(\d+))?)?)?$/);
  const [,bk,ch,v1,v2,v3]=m;
  let num=ch+(v1?":"+v1:"");
  if(v3)num+="–"+v2+":"+v3;else if(v2)num+="–"+v2;
  const tail=bk+"."+ch+(v1&&!v3?"."+v1+(v2?"-"+v2:""):"");
  const name=U.books[bk]||bk;
  return {label:`${name} <span dir="ltr">${num}</span>`,plain:name+" "+num,
    nlt:"https://www.bible.com/bible/116/"+tail+".NLT",avd:"https://www.bible.com/bible/13/"+tail+".AVD"};
}
function sceneRef(code){
  const r=ref(code);
  return `<p class="sref">${r.label} · <a href="${r.nlt}" target="_blank" rel="noopener" data-nlt="${code}">NLT</a> · <a href="${r.avd}" target="_blank" rel="noopener" data-avd="${code}">AVD</a></p>`;
}

/* ---------- localisation ---------- */
function partL(p){
  if(!isAr())return p;
  const a=AR.parts[p.id]||{};
  return {...p,title:a.title||p.title,date:a.date||p.date,with:a.with||p.with,intro:a.intro||p.intro,
    stops:p.stops&&p.stops.map(s=>({...s,scenes:s.scenes&&s.scenes.map((sc,i)=>({r:sc.r,t:a.stops[s.id][i][0],b:a.stops[s.id][i][1]}))}))};
}
/* ---------- Gospels: harmony order, or one Gospel at a time in its own order ---------- */
let GOS=null,view="all";
const refsOf=sc=>[sc.r,...(sc.also||[])];
const tellsIn=(s,g)=>(s.scenes||[]).some(sc=>refsOf(sc).some(r=>r.startsWith(g+" ")));
const posIn=(s,g)=>{for(const sc of s.scenes||[])for(const r of refsOf(sc))if(r.startsWith(g+" ")){const m=r.match(/ (\d+)(?::(\d+))?/);return +m[1]*1000+(+m[2]||0);}return 1e9;};
/* one Gospel: only what its own scenes tell stays on the map, numbered by the scenes still shown */
function ownAlso(s){
  if(!s.also)return s;
  let n=0;const at=s.scenes.map(sc=>refsOf(sc).some(r=>r.startsWith(view+" "))?n++:-1);
  return {...s,also:s.also.filter(x=>at[x.s||0]>=0).map(x=>({...x,s:at[x.s||0]}))};
}
function viewPart(p){
  if(!GOS||view==="all"||!p.stops)return p;
  const stops=p.stops.filter(s=>tellsIn(s,view)).sort((a,b)=>posIn(a,view)-posIn(b,view)).map(ownAlso);
  return {...p,stops:stops.length?stops:null,none:!stops.length};
}
function sceneView(P){
  if(!GOS||view==="all"||!P.stops)return P;
  return {...P,stops:P.stops.map(s=>({...s,scenes:s.scenes.filter(sc=>refsOf(sc).some(r=>r.startsWith(view+" ")))}))};
}
const pname=id=>isAr()?PLACES[id].ar:PLACES[id].en;
const pmod=id=>isAr()?PLACES[id].modAr:PLACES[id].mod;

/* ---------- state ---------- */
let base,part,P,cur=0,playing=false,timer=null,started=false;
let vb={x:28,y:-42,w:10,h:6},anim=null;

/* ---------- map ---------- */
const svg=$("#map"),pinsEl=$("#pins"),box=$("#mapbox");
/* relief: one image (Paul) or layers from coarse to fine (Jesus: the region, the hill country, Jerusalem) */
let LAYERS,R,W0,routesEl,land,lakesEl,riversEl;
function drawBase(){
LAYERS=BASE.layers||[{name:"relief",...BASE.relief}];R=LAYERS[0];W0=R.x1-R.x0;
svg.innerHTML=`<defs><linearGradient id="rg" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7AF5E6"/><stop offset=".5" stop-color="#2EA8F5"/><stop offset="1" stop-color="#3D6CF2"/></linearGradient></defs>
<g id="relief">${LAYERS.map(L=>`<image data-n="${L.name}" x="${L.x0}" y="${L.y0}" width="${L.x1-L.x0}" height="${L.y1-L.y0}" preserveAspectRatio="none"/>`).join("")}</g>
<path id="land" d="${BASE.countries.map(c=>c.d).join("")}"/>
${BASE.lakes?`<path id="lakes" d="${BASE.lakes}"/>`:""}${BASE.rivers?`<path id="rivers" d="${BASE.rivers}"/>`:""}
<g id="areas"></g><g id="routes"></g><g id="also"></g>`;
routesEl=$("#routes");land=$("#land");lakesEl=$("#lakes");riversEl=$("#rivers");
}
let LEGS=[];
function legPath(a,b,flip){
  const [x1,y1]=XY(a),[x2,y2]=XY(b),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1;
  const k=Math.max(L*.13,(flip?.16:.05)*(CFG.arc||1))*(flip?1:-1);
  const mx=(x1+x2)/2-dy/L*k,my2=(y1+y2)/2+dx/L*k;
  return `M${x1.toFixed(3)},${y1.toFixed(3)} Q${mx.toFixed(3)},${my2.toFixed(3)} ${x2.toFixed(3)},${y2.toFixed(3)}`;
}
function buildRoutes(){
  routesEl.innerHTML="";LEGS=[];
  if(!part.stops)return;
  const seen=new Set();
  const pts=part.stops.map(s=>XY(s.p));
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const g=$("#rg");g.setAttribute("x1",Math.max(...xs));g.setAttribute("y1",Math.min(...ys));g.setAttribute("x2",Math.min(...xs));g.setAttribute("y2",Math.max(...ys));
  for(let i=1;i<part.stops.length;i++){
    const a=part.stops[i-1].p,b=part.stops[i].p,flip=seen.has(b+">"+a);seen.add(a+">"+b);
    if(a===b){LEGS[i]=null;continue;}
    const d=legPath(a,b,flip),ns="http://www.w3.org/2000/svg";
    const p=document.createElementNS(ns,"path");p.setAttribute("d",d);p.setAttribute("class","leg "+part.stops[i].by+(flip?" via-back":""));routesEl.appendChild(p);
    const L=p.getTotalLength();
    LEGS[i]={el:p,L,by:part.stops[i].by,shown:false,done:false};
  }
}
function showLegs(upto,animateLast){
  for(let i=1;i<LEGS.length;i++){const l=LEGS[i];if(!l)continue;const want=i<=upto,an=animateLast&&i===upto&&!l.shown&&!RM;
    l.shown=want;l.done=want&&!an;l.el.style.transition="none";
    if(an){l.el.style.strokeDasharray=l.L+"px "+l.L+"px";l.el.style.strokeDashoffset=l.L+"px";l.el.getBoundingClientRect();
      l.el.style.transition="stroke-dashoffset 1.3s cubic-bezier(.45,0,.2,1)";l.el.style.strokeDashoffset="0px";
      clearTimeout(l.t);l.t=setTimeout(()=>{l.el.style.transition="none";l.done=true;strokes();},1350);}
  }
  strokes();
}
function strokes(){
  const u=vb.w/box.clientWidth;
  for(let i=1;i<LEGS.length;i++){const l=LEGS[i];if(!l)continue;l.el.style.strokeWidth=(l.by==="land"?2.8:l.by==="unk"?3.2:2.2)*u+"px";
    if(!l.shown){l.el.style.strokeDasharray=l.L+"px "+l.L+"px";l.el.style.strokeDashoffset=l.L+"px";}
    else if(l.done){l.el.style.strokeDasharray=l.by==="sea"?`${7*u}px ${6*u}px`:l.by==="unk"?`${.01*u}px ${7*u}px`:"none";l.el.style.strokeDashoffset="0px";}}
  alsoStrokes(u);
  land.style.strokeWidth=.8*u+"px";
  if(lakesEl)lakesEl.style.strokeWidth=.8*u+"px";if(riversEl)riversEl.style.strokeWidth=1.2*u+"px";
}
/* what else the text shows at a stop (see "also" at the top) */
let ALSO=[];
const NS="http://www.w3.org/2000/svg",LOOK=.24;
const alsoIds=x=>x.path||(x.at?[x.at]:[]);
const alsoPts=x=>x.d?x.d.map(([a,b])=>[a,my(b)]):x.k==="look"?[[0,-1],[1,0],[0,1],[-1,0]].map(([a,b])=>{const [X,Y]=XY(x.at);return [X+a*LOOK,Y+b*LOOK];}):alsoIds(x).map(XY);
const alsoWho=x=>esc(isAr()?x.whoAr:x.who);
function alsoPath(x){
  const f=n=>n.toFixed(4);
  if(x.k==="area"){const q=alsoPts(x),m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],s=m(q[q.length-1],q[0]);
    return `M${s.map(f)}`+q.map((c,i)=>`Q${c.map(f)} ${m(c,q[(i+1)%q.length]).map(f)}`).join("")+"Z";}
  const q=x.path.map(XY);let d=`M${q[0].map(f)}`;
  for(let i=1;i<q.length;i++){const [a,b]=q[i-1],[c,e]=q[i],k=x.k==="span"?0:x.bend??.14*(x.flip?-1:1);d+=`Q${f((a+c)/2+(e-b)*k)},${f((b+e)/2-(c-a)*k)} ${f(c)},${f(e)}`;}
  return d;
}
function clearAlso(){for(const a of ALSO)clearTimeout(a.t);ALSO=[];const g=$("#also");if(g)g.innerHTML=$("#areas").innerHTML="";pinsEl.querySelectorAll(".xl,.pin.xp").forEach(e=>e.remove());pinsEl.querySelectorAll(".pin.in").forEach(e=>e.classList.remove("in"));PINS=PINS.filter(p=>!p.x);}
function label(cls,html,xy,off){const el=document.createElement("div");el.className="xl "+cls;el.innerHTML=html;pinsEl.appendChild(el);PINS.push({el,xy,x:true,off});return el;}
function drawAlso(wait,only){ /* only: one item by itself, after its chip is tapped */
  clearAlso();const all=part.stops[cur].also||[],list=only===undefined?all:[all[only]];
  pinsEl.classList.toggle("has-also",all.length>0);
  for(const p of PINS)if(p.id)p.el.classList.toggle("lookat",list.some(x=>x.k==="look"&&x.at===p.id));
  list.forEach((x,n)=>{
    const at=wait===null?0:wait+n*1300,tone=x.k==="area"||x.k==="look"||x.k==="span"?(x.tone||"land"):"who",els=[],a={els,paths:[]};
    for(const id of alsoIds(x)){
      const has=PINS.find(p=>p.id===id);if(has){els.push(has.el);continue;}
      const p=PLACES[id],el=document.createElement("div");el.className="pin xp"+(p.region?" region":"");el.dataset.p=id;
      el.innerHTML=`<i></i><div class="pl ${p.pos||"r"}"><b>${esc(pname(id))}</b><span>${esc(pmod(id))}</span></div>`;pinsEl.appendChild(el);PINS.push({el,xy:XY(id),x:true});els.push(el);
    }
    const add=(d,cls,to)=>{const e=document.createElementNS(NS,"path");e.setAttribute("d",d);e.setAttribute("class",`xa ${tone} ${cls}`);$(to).appendChild(e);return e;};
    if(x.k==="area"){els.push(add(alsoPath(x),"fill","#areas"));const q=alsoPts(x);
      els.push(label(tone,alsoWho(x),x.lab?[x.lab[0],my(x.lab[1])]:[q.reduce((t,c)=>t+c[0],0)/q.length,q.reduce((t,c)=>t+c[1],0)/q.length],x.off));}
    else if(x.k==="look"){const [X,Y]=XY(x.at);alsoPts(x).forEach(([a1,b1],i)=>{a.paths.push(add(`M${X+(a1-X)*.22},${Y+(b1-Y)*.22}L${a1},${b1}`,"line","#also"));
      els.push(label(tone+" dir",PAGE[lang].dirs[i],[X+(a1-X)*1.16,Y+(b1-Y)*1.16]));});}
    else if(x.k!=="mark"){const e=add(alsoPath(x),"line"+(x.k==="span"?" span":""),"#also");a.paths.push(e);
      const L=e.getTotalLength(),m=e.getPointAtLength(L*(x.lp||.5));els.push(label(tone,alsoWho(x),[m.x,m.y],x.off));}
    a.paths=a.paths.map(e=>({e,L:e.getTotalLength(),done:false,span:x.k==="span"}));
    /* arrow heads: drawn in screen units by strokes() */
    for(const q of a.paths){q.h=document.createElementNS(NS,"path");q.h.setAttribute("class",`xh ${tone}`);$("#also").appendChild(q.h);if(q.span){q.h2=q.h.cloneNode();$("#also").appendChild(q.h2);}}
    ALSO.push(a);
    const show=()=>{els.forEach(e=>e.classList.add("in"));
      for(const q of a.paths){if(wait===null||RM){q.done=true;continue;}
        q.e.getBoundingClientRect();q.on=true;q.e.style.transition="stroke-dashoffset 1.1s cubic-bezier(.45,0,.2,1)";q.e.style.strokeDashoffset="0px";}
      if(a.paths.some(q=>q.on))a.t=setTimeout(()=>{a.paths.forEach(q=>{q.on=false;q.done=true;q.e.style.transition="none";});strokes();},1150);
      else strokes();};
    if(wait===null||RM)show();else a.t=setTimeout(show,at);
  });
  place();
}
function alsoStrokes(u){
  for(const a of ALSO)for(const q of a.paths){
    q.e.style.strokeWidth=2.4*u+"px";
    if(!q.done&&!q.on){q.e.style.strokeDasharray=q.L+"px "+q.L+"px";q.e.style.strokeDashoffset=q.L+"px";}
    else if(q.done){q.e.style.strokeDasharray=`${6*u}px ${5*u}px`;q.e.style.strokeDashoffset="0px";}
    const head=(h,l0,l1)=>{if(!h)return;h.style.opacity=q.done?1:0;const p=q.e.getPointAtLength(l1),o=q.e.getPointAtLength(l0),g=Math.atan2(p.y-o.y,p.x-o.x),z=9*u,c=(t,k)=>`${p.x+Math.cos(g+t)*k},${p.y+Math.sin(g+t)*k}`;
      h.setAttribute("d",`M${p.x},${p.y}L${c(2.6,z)}L${c(-2.6,z)}Z`);};
    const e=Math.min(7*u,q.L*.2);head(q.h,Math.max(0,q.L-e-8*u),q.L-e);if(q.h2)head(q.h2,Math.min(q.L,e+8*u),e);
  }
}
/* a chip under its scene: shows that part of the story on the map */
function alsoChips(s,i,k){const l=(s.also||[]).map((x,j)=>[x,j]).filter(([x])=>(x.s||0)===k);
  return l.length?`<div class="xcs">${l.map(([x,j])=>`<button class="xc${x.k==="mark"?" mk":""} ${x.k==="move"||x.k==="mark"?"who":x.tone||"land"}" data-also="${i}:${j}" aria-label="${PAGE[lang].on}: ${alsoWho(x)}">${alsoWho(x)}</button>`).join("")}</div>`:"";}
document.addEventListener("click",e=>{const b=e.target.closest("[data-also]");if(!b)return;const [i,j]=b.dataset.also.split(":").map(Number);stop();
  if(i!==cur)go(i,false);
  const x=part.stops[i].also[j];drawAlso(200,j);fly(target([],alsoPts(x),x.minW||part.stops[i].minW),RM?0:900);
  if(box.getBoundingClientRect().top<-60)$("#stage").scrollIntoView({behavior:RM?"auto":"smooth"});});
/* pins and country labels */
let PINS=[];
function buildPins(){
  clearAlso();pinsEl.innerHTML="";PINS=[];
  for(const c of COUNTRIES){const d=document.createElement("div");d.className="cty"+(c.sea?" sea":"")+(c.near?" near":"");d.textContent=isAr()?c.ar:c.en;pinsEl.appendChild(d);PINS.push({el:d,xy:[c.lon,my(c.lat)],near:c.near});}
  const ids=part.stops?[...new Set(part.stops.map(s=>s.p))]:[];
  const ctx=Object.keys(PLACES).filter(k=>PLACES[k].ctx&&!ids.includes(k));
  for(const id of [...ctx,...ids]){
    const p=PLACES[id],d=document.createElement("div");
    d.className="pin"+(p.ctx&&!ids.includes(id)?" ctx":"")+(p.region?" region":"")+(part.stops&&ids.includes(id)&&part.stops.every(s=>s.p!==id||s.via)?" minor":"");d.dataset.p=id;
    const lt=part.stops?part.stops.flatMap((s,k)=>s.p===id?(s.letters||[]).map(b=>[k,b]):[]):[];
    d.innerHTML=`<i></i><div class="pl ${p.pos||"r"}"><b>${esc(pname(id))}</b><span>${esc(pmod(id))}${p.ctx&&!ids.includes(id)?" · "+U.ctx:""}</span>${lt.length?`<em class="lt"></em>`:""}</div>`;
    if(ids.includes(id))d.addEventListener("click",()=>{const n=part.stops.findIndex((s,i)=>i>cur&&s.p===id&&!s.via);go(n>=0?n:part.stops.findIndex(s=>s.p===id),true);});
    if(p.near)d.classList.add("near");pinsEl.appendChild(d);PINS.push({el:d,xy:XY(id),id,lt,near:p.near});
  }
}
function place(){
  const W=box.clientWidth,H=box.clientHeight;
  svg.setAttribute("viewBox",`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  for(const p of PINS){if(p.near)p.el.classList.toggle("show",vb.w<(p.near===true?CFG.nearW||0:p.near));const x=(p.xy[0]-vb.x)/vb.w*W+(p.off?p.off[0]:0),y=(p.xy[1]-vb.y)/vb.h*H+(p.off?p.off[1]:0);p.el.style.transform=(p.el.classList.contains("cty")||p.el.classList.contains("xl")?`translate(${x}px,${y}px) translate(-50%,-50%)`:`translate(${x}px,${y}px)`);}
  strokes();
}
function pinState(){
  const visited=new Set(part.stops?part.stops.slice(0,cur+1).map(s=>s.p):[]);if(!part.stops)return;
  const now=part.stops&&part.stops[cur].p;
  for(const p of PINS){if(!p.id)continue;
    if(p.lt&&p.lt.length){const e=p.el.querySelector(".lt"),ls=p.lt.filter(x=>x[0]<=cur).map(x=>esc(U.books[x[1]]));e.innerHTML=ls.length?ENV+ls.join(" · "):"";}
    p.el.classList.toggle("now",p.id===now);p.el.classList.toggle("off",!visited.has(p.id)&&!p.el.classList.contains("ctx"));}
}
/* camera */
function target(ids,more=[],min){
  const W=box.clientWidth,H=box.clientHeight,d=desk(),card=d?440:16;
  const hd=$("#head"),ht=hd?hd.offsetTop+hd.offsetHeight+24:150;
  const av={l:isAr()?card:96,r:isAr()?96:card,t:Math.max(d?150:80,ht),b:d?110:120};
  if(!d){av.l=56;av.r=56;}
  const pts=[...ids.map(XY),...more],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const aw=Math.max(W-av.l-av.r,120),ah=Math.max(H-av.t-av.b,120);
  const mw=min||part.minW||CFG.minW||[6,3.6],minW=d?mw[0]:mw[1];
  let bw=Math.max(x1-x0,minW),bh=Math.max(y1-y0,minW*ah/aw);
  bw*=1.25;bh*=1.25;
  const s=Math.min(aw/bw,ah/bh),cx=(x0+x1)/2,cy=(y0+y1)/2;
  return {w:W/s,h:H/s,x:cx-(av.l+aw/2)/s,y:cy-(av.t+ah/2)/s};
}
function fly(t,ms){
  if(anim)cancelAnimationFrame(anim.raf);
  if(RM||!ms){vb=t;place();return;}
  const from={...vb},t0=performance.now(),e=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  const step=now=>{const k=Math.min((now-t0)/ms,1),q=e(k);
    vb={x:from.x+(t.x-from.x)*q,y:from.y+(t.y-from.y)*q,w:from.w+(t.w-from.w)*q,h:from.h+(t.h-from.h)*q};place();
    if(k<1)anim={raf:requestAnimationFrame(step)};else anim=null;};
  anim={raf:requestAnimationFrame(step)};
}
function camFor(i){
  const s=part.stops,ids=[s[i].p];
  if(i>0)ids.push(s[i-1].p);
  if(i<s.length-1&&(i||!s[i].minW))ids.push(s[i+1].p); /* a first stop with its own minW stays close */
  return target(ids,(s[i].also||[]).flatMap(alsoPts),s[i].minW);
}
const overview=()=>target(part.stops.map(s=>s.p));

/* ---------- card, controls, head ---------- */
function head(){
  const r=P.refs.map(c=>`<span class="nw">${ref(c).label}</span>`).join(isAr()?"، ":", ");
  $("#head").innerHTML=`<div class="label">${U.eyebrow}</div><h1>${esc(P.title)}</h1><div class="sub">${r} · <span title="${esc(U.dateNote)}">${esc(P.date)}</span></div>${P.with?`<div class="with">${esc(P.with)}</div>`:""}${part.recon?`<div class="with"><span class="chip rc">${U.reconChip}</span></div>`:""}${GOS&&view!=="all"?`<div class="with"><span class="chip rc">${U.following(view)}</span></div>`:""}`;
}
/* travel estimate (outside the Scripture text): on foot 20-30 km a day, by ship 80-150 km a day */
function hav(a,b){const A=PLACES[a],B=PLACES[b],r=Math.PI/180,dl=(B.lat-A.lat)*r,dn=(B.lon-A.lon)*r;
  const h=Math.sin(dl/2)**2+Math.cos(A.lat*r)*Math.cos(B.lat*r)*Math.sin(dn/2)**2;return 12742*Math.asin(Math.sqrt(h));}
function trip(a,b,by){
  const km=hav(a,b)*(by==="sea"?1.1:1.2),r10=Math.max(10,Math.round(km/10)*10);
  if(CFG.hours&&km<=CFG.hours){ /* short trips in hours: 4-5 km an hour on foot, 4-8 by boat on the lake */
    const [f,sl]=by==="sea"?[8,4]:[5,4],lo=Math.max(1,Math.round(km/f)),hi=Math.max(lo,Math.ceil(km/sl));
    return {km:Math.max(1,Math.round(km)),hrs:lo===hi?`${lo}`:`${lo}–${hi}`,oneH:hi===1};}
  const [fast,slow]=by==="sea"?[150,80]:CFG.pace||[30,20];
  const lo=Math.max(1,Math.round(km/fast)),hi=Math.max(lo,Math.ceil(km/slow));
  return {km:r10,days:lo===hi?`${lo}`:`${lo}–${hi}`,one:hi===1};
}
const artFor=i=>{const s=part.stops;let k=i;while(k<s.length&&s[k].via)k++;return k<s.length?k:i;};
function card(){
  const s=P.stops[cur],n=P.stops.length,prev=cur>0?P.stops[cur-1]:null;
  const arrow=isAr()?"←":"→";
  let title=esc(pname(s.p)),sub=esc(pmod(s.p)),tr="";
  if(prev){
    title=`<span class="from">${esc(pname(prev.p))}</span> <span class="arr">${arrow}</span> ${esc(pname(s.p))}`;
    if(prev.p===s.p)title=esc(pname(s.p));
    else if(s.by==="unk")tr=`<div class="trip"><span class="chip">${U.byUnk}</span> ${U.unkTxt}</div>`;
    else if(PLACES[s.p].region||PLACES[prev.p].region)tr=`<div class="trip"><span class="chip">${s.by==="sea"?U.bySea:U.byLand}</span> ${U.regionTxt}</div>`;
    else{const t=trip(prev.p,s.p,s.by);
      tr=`<div class="trip"><span class="chip">${s.by==="sea"?U.bySea:U.byLand}</span> ${U.tripTxt(t,s.by)} <span class="est" tabindex="0" title="${esc(U.estNote)}">${U.est}</span></div>`;}
  }
  let h=`<div class="fade"><div class="label">${cur===0?U.start:U.stop(cur+1,n)}</div><h2>${title}</h2><div class="mod">${sub}</div>${badges(s)}${tr}${whenHTML(part.stops[cur])}</div>`;
  if(s.via)h+=`<p class="fade sref" style="margin-top:12px">${U.via}</p>`;
  if(part.recon)h+=`<p class="fade recon">${esc(U.recon)}</p>`;
  (s.scenes||[]).forEach((sc,k)=>{h+=`<div class="fade"><h3>${esc(sc.t)}</h3>${sceneRef(sc.r)}<ul>${sc.b.map(b=>`<li>${esc(b)}</li>`).join("")}</ul>${alsoChips(s,cur,k)}</div>`;});
  if(s.letters)h+=`<div class="fade">${lettersHTML(s.letters)}</div>`;
  if(s.diff||s.out||s.note)h+=`<div class="fade">${diffHTML(s)}</div>`;
  h+=`<div class="fade"><button class="pill det" id="det">${U.details}</button></div>`;
  $("#card").innerHTML=h;$("#card").scrollTop=0;
  $("#det").onclick=()=>toStory(artFor(cur));
}
/* letters written at (or linked to) a stop: the clue in the text, then other views */
function lettersHTML(ls){
  return `<div class="letters"><div class="label">${ls.length>1?U.lettersHere:U.letterHere}</div>${ls.map(b=>{const L=LETTERS[b],a=isAr();
    return `<div class="letter"><h4>${ENV}${esc(U.books[b])} <small>${esc(a?L.dateAr:L.date)}</small></h4>${sceneRef(L.r)}<p>${esc(a?L.whyAr:L.why)}</p>${L.other?`<p class="other"><span class="tag">${U.otherView}</span>${esc(a?L.otherAr:L.other)}</p>`:""}</div>`;}).join("")}<p class="wbnote">${esc(U.letterNote)}</p></div>`;
}
/* when: his age (Abram: from the text, or worked out from the ages it gives), the text's own time words (with the verse), and an approximate year from outside the text */
function whenHTML(s){
  const w=s.when;if(!w)return "";
  const links=c=>{const r=ref(c);return `<span class="wr">${r.label} · <a href="${r.nlt}" target="_blank" rel="noopener" data-nlt="${c}">NLT</a> · <a href="${r.avd}" target="_blank" rel="noopener" data-avd="${c}">AVD</a></span>`;};
  let h=`<div class="when">`+(w.age?`<span class="yr">${U.age(w.age)}</span>${w.calc?`<span class="est" tabindex="0" title="${esc(U.ageNote)}">${U.worked}</span>`:links(w.ar)}`
    :`<span class="yr">${U.yr(w.y)}</span><span class="est" tabindex="0" title="${esc(U.yrNote)}">${U.est}</span>`);
  if(w.t)h+=`<span class="tt"><span class="tag">${U.inText}</span>${esc(isAr()?w.tAr:w.t)} ${links(w.r)}</span>`;
  return h+`</div>`;
}
function toStory(i){
  const el=document.querySelector(`.st[data-i="${i}"]`);if(!el)return;
  stop();setOpen(el,true);el.classList.add("in");
  el.scrollIntoView({behavior:RM?"auto":"smooth",block:"start"});
  el.classList.remove("flash");void el.offsetWidth;el.classList.add("flash");
}
/* the trip before or after this one (skipping any the followed Gospel does not tell): the arrows go on to it from the last or first stop */
function trips(by){
  for(let i=PARTS.indexOf(base)+by;PARTS[i];i+=by){const p=PARTS[i];if(!p.soon&&viewPart(p).stops)return p;}
  return null;
}
function step(by){
  stop();const i=cur+by;
  if(i>=0&&i<part.stops.length){go(i,true);return;}
  const p=trips(by);if(!p)return;
  selectPart(p.id,by<0);
}
function ctrl(){
  if(!P.stops)return;
  const n=P.stops.length,np=cur>=n-1?trips(1):null,pp=cur<=0?trips(-1):null,T=PAGE[lang];
  const tip=(p,w,own)=>p?`${w}: ${esc(partL(p).title)}`:own;
  $("#ctrl").innerHTML=`<button class="pill ic" id="prev" aria-label="${tip(pp,T.prevTrip,U.prev)}" title="${tip(pp,T.prevTrip,U.prev)}" ${cur<=0&&!pp?"disabled":""}>${isAr()?"→":"←"}</button>
  <button class="pill solid" id="play">${playing?U.pause:(cur>=n-1?U.restart:(started&&cur>0?U.resume:U.play))}</button>
  <button class="pill ic" id="next" aria-label="${tip(np,T.nextTrip,U.next)}" title="${tip(np,T.nextTrip,U.next)}" ${cur>=n-1&&!np?"disabled":""}>${isAr()?"←":"→"}</button>
  <div class="dots">${P.stops.map((s,i)=>`<button class="${i<=cur?"on":""} ${i===cur?"now":""} ${s.via?"via":""}" data-i="${i}" aria-label="${esc(pname(s.p))}"></button>`).join("")}</div>
  <div class="key"><span><i></i>${U.byLand}</span>${PARTS.some(p=>(p.stops||[]).some(s=>s.by==="sea"))?`<span><i class="d"></i>${U.bySea}</span>`:""}${part.stops.some(s=>s.by==="unk")?`<span><i class="u"></i>${U.byUnk}</span>`:""}${part.stops.some(s=>(s.also||[]).some(x=>x.k==="move"))?`<span><i class="o"></i>${PAGE[lang].others}</span>`:""}</div>`;
  $("#prev").onclick=()=>step(-1);
  $("#next").onclick=()=>step(1);
  $("#play").onclick=()=>playing?stop():play();
  $("#ctrl .dots").onclick=e=>{const b=e.target.closest("[data-i]");if(b){stop();go(+b.dataset.i,true);}};
}
function go(i,animate){
  if(!part.stops)return;
  i=Math.max(0,Math.min(i,part.stops.length-1));
  const forward=i===cur+1;cur=i;started=true;
  showLegs(i,animate&&forward);
  pinState();card();ctrl();
  drawAlso(animate?(forward&&LEGS[i]?1400:700):null);
  fly(camFor(i),animate?1300:0);
  document.querySelectorAll(".st").forEach(el=>el.classList.toggle("cur",+el.dataset.i===i));
}
/* play: slow enough to read; holds while a verse popover is open or the pointer is on the card */
let hold=false;
function play(){
  if(cur>=part.stops.length-1){showLegs(0,false);cur=0;go(0,true);}
  playing=true;ctrl();tick();
}
function tick(){
  clearTimeout(timer);
  const s=part.stops[cur],words=(s.scenes||[]).reduce((a,sc)=>a+sc.b.join(" ").split(" ").length,0)+(s.letters?s.letters.length*30:0);
  const wait=s.via?1600:Math.min(4000+words*230,16000);
  timer=setTimeout(function again(){
    if(!playing)return;
    if(hold||vpop.classList.contains("on")){timer=setTimeout(again,800);return;}
    if(cur>=part.stops.length-1){stop();return;}
    go(cur+1,true);tick();
  },wait);
}
function stop(){playing=false;clearTimeout(timer);ctrl();}
$("#card").addEventListener("mouseenter",()=>hold=true);$("#card").addEventListener("mouseleave",()=>hold=false);

/* ---------- parts ---------- */
function parts(){
  $("#parts").innerHTML=PARTS.map(p=>{const l=partL(p),dim=GOS&&view!=="all"&&p.stops&&!p.stops.some(s=>tellsIn(s,view));return `<button role="tab" data-id="${p.id}" aria-selected="${p.id===base.id}" ${p.soon?"disabled":""} class="${dim?"dim":""}">${esc(l.title)}${p.soon?`<small>${U.soon}</small>`:""}</button>`;}).join("");
  $("#parts").onclick=e=>{const b=e.target.closest("button[data-id]");if(b&&!b.disabled){selectPart(b.dataset.id);if(box.getBoundingClientRect().top<0)scrollTo({top:0,behavior:RM?"auto":"smooth"});}};
  /* the row slides sideways on a small screen: keep the chosen trip in sight */
  const el=$("#parts"),on=el.querySelector('[aria-selected="true"]');
  if(on){const a=on.getBoundingClientRect(),r=el.getBoundingClientRect();el.scrollBy({left:a.left+a.width/2-r.left-r.width/2,behavior:RM?"auto":"smooth"});}
}
function selectPart(id,atEnd){stop();base=PARTS.find(p=>p.id===id);store.set("part",id);cur=0;relocal();if(atEnd)cur=part.stops.length-1;render(!atEnd);}
function relocal(){part=viewPart(base);P=sceneView(partL(part));}
function setView(g){if(g===view)return;stop();view=g;store.set("view",g);cur=0;relocal();render(true);}
/* the four Gospel buttons, and which Gospels tell a stop (badges; a filled badge switches to that Gospel) */
function gviewUI(){
  const el=$("#gview");if(!el)return;
  el.style.display=GOS?"":"none";if(!GOS){el.innerHTML="";return;}
  el.innerHTML=`<span class="label">${U.follow}</span><div class="seg" role="group">${["all",...GOS].map(g=>`<button data-g="${g}" aria-pressed="${view===g}">${g==="all"?U.harmony:U.gName[g]}</button>`).join("")}</div>`;
  el.onclick=e=>{const b=e.target.closest("[data-g]");if(b)setView(b.dataset.g);};
}
function badges(s){
  if(!GOS)return "";
  return `<div class="gbs">${GOS.map(g=>{const rs=(s.scenes||[]).flatMap(refsOf).filter(r=>r.startsWith(g+" "));
    return rs.length?`<button class="gb on${view===g?" cur":""}" data-g="${g}" title="${esc(rs.map(r=>ref(r).plain).join(", "))}">${U.gAbbr[g]}</button>`:`<span class="gb" title="${esc(U.notIn(g))}">${U.gAbbr[g]}</span>`;}).join("")}</div>`;
}
document.addEventListener("click",e=>{const b=e.target.closest(".gb.on[data-g]");if(b){setView(b.dataset.g===view?"all":b.dataset.g);}});
/* where the Gospels differ: both accounts, with their references */
function diffHTML(s){
  const box=(o,l)=>o?`<div class="diff out"><div class="label">${l}</div><p>${esc(isAr()?o.tAr:o.t)}</p></div>`:"";
  const out=box(s.note,U.placeNote)+box(s.out,U.outside);
  if(!s.diff)return out;
  return out+s.diff.map(d=>`<div class="diff"><div class="label">${U.differ}</div><p>${esc(isAr()?d.tAr:d.t)}</p><p class="sref">${d.refs.map(c=>{const r=ref(c);return `<span class="nw">${r.label} · <a href="${r.nlt}" target="_blank" rel="noopener" data-nlt="${c}">NLT</a> · <a href="${r.avd}" target="_blank" rel="noopener" data-avd="${c}">AVD</a></span>`;}).join(" &nbsp;|&nbsp; ")}</p></div>`).join("");
}
/* a part this Gospel does not tell */
function noneHTML(){
  const n=base.none&&base.none[view];
  return `<p>${esc(U.noneIn(view))}</p>${n?`<p class="sub2">${esc(isAr()?n.tAr:n.t)}</p>${n.r?sceneRef(n.r):""}`:""}<button class="pill det" data-g="all" id="toall">${U.showAll}</button>`;
}

/* ---------- story list ---------- */
const closed=new Set();
function setOpen(a,open){
  a.classList.toggle("shut",!open);open?closed.delete(a.dataset.id):closed.add(a.dataset.id);
  const t=a.querySelector(".tog");t.setAttribute("aria-expanded",open);t.setAttribute("aria-label",open?U.collapse:U.expand);
  const all=$("#all");if(all)all.textContent=closed.size?U.expandAll:U.collapseAll;
}
function story(){
  const items=P.stops.map((s,i)=>({s,i})).filter(x=>!x.s.via);
  let h=`<p class="intro">${esc(P.intro||"")}</p><h2 class="story-h">${U.story}</h2><p class="story-sub">${U.storySub}</p><div class="tools"><button class="ghost" id="all">${closed.size?U.expandAll:U.collapseAll}</button></div><div class="list">`;
  items.forEach(({s,i},k)=>{
    const w=WB.m[s.id];
    const op=!closed.has(s.id);
    h+=`<article class="st${op?"":" shut"}" data-i="${i}" data-id="${s.id}"><span class="n num">${k+1}</span><div class="top"><button class="tog" aria-expanded="${op}" aria-label="${op?U.collapse:U.expand}"><span class="chev" aria-hidden="true"></span><h3>${esc(pname(s.p))}</h3></button><span class="mod">${esc(pmod(s.p))}</span><button class="go" data-go="${i}">${U.showMap}</button></div><div class="body">${badges(s)}${whenHTML(part.stops[i])}`;
    s.scenes.forEach((sc,j)=>{h+=`<div class="sc"><h4>${esc(sc.t)}</h4>${sceneRef(sc.r)}<ul>${sc.b.map(b=>`<li>${esc(b)}</li>`).join("")}</ul>${alsoChips(s,i,j)}</div>`;});
    if(s.letters)h+=lettersHTML(s.letters);
    h+=diffHTML(s);
    if(w){h+=`<details class="wb"><summary>${U.wb}</summary>`;
      for(const x of [w].flat()){const ch=WB.ch[x.ch||part.id];h+=wbHTML(x,ch);}
      h+=`<p class="wbnote">${esc(U.wbNote(isAr()&&WB.srcAr||WB.src))}</p></details>`;}
    h+=`</div></article>`;
  });
  $("#story").innerHTML=h+"</div>";
  wire();
}
function wbHTML(w,ch){
  return `<div class="wbe"><div class="label" style="margin-top:10px">${isAr()?ch.ar:ch.en} · ${isAr()?ch.refAr:`<span dir="ltr">${ch.ref}</span>`}</div>
      <div class="sec">${esc(isAr()?w.secAr:w.sec)}</div>
      <blockquote><span dir="ltr">${/^[“"]/.test(w.q)?"":"“"}${esc(w.q)}${/[”"]$/.test(w.q)?"":"”"}</span>${isAr()?`<small>${esc(w.qAr)}</small>`:""}</blockquote>
      <p><span class="tag">${U.wbHis}</span>${esc(isAr()?w.sumAr:w.sum)}</p>
      <p class="life"><span class="tag">${U.wbLife}</span>${esc(isAr()?w.lifeAr:w.life)}</p></div>`;
}
function wire(){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}}),{threshold:.08});
  document.querySelectorAll(".st").forEach((el,k)=>{el.style.transitionDelay=Math.min(k%4,3)*90+"ms";io.observe(el);});
  $("#story").onclick=e=>{
    const g=e.target.closest("[data-go]");if(g){stop();go(+g.dataset.go,true);$("#stage").scrollIntoView({behavior:RM?"auto":"smooth"});return;}
    const t=e.target.closest(".tog");if(t){const a=t.closest(".st");setOpen(a,a.classList.contains("shut"));return;}
    if(e.target.closest("#all")){const any=closed.size>0;document.querySelectorAll(".st").forEach(a=>setOpen(a,any));}
  };
}

/* ---------- verse popover: Van Dyke text on AVD links, a note on NLT links ---------- */
const vpop=document.createElement("div");vpop.className="vpop";vpop.setAttribute("role","tooltip");document.body.appendChild(vpop);
function avdHTML(code){
  const m=code.match(/^(\w+) (\d+)(?::(\d+)(?:-(\d+)(:\d+)?)?)?$/);if(!m)return "";
  const c=VD[m[1]]&&VD[m[1]][m[2]];if(!c)return "";
  const a=m[3]?+m[3]:c.o,b=m[5]?c.o+c.v.length-1:m[4]?+m[4]:(m[3]?+m[3]:c.o+c.v.length-1);
  let h="";for(let v=a;v<=b&&v-a<8;v++){const t=c.v[v-c.o];if(t)h+=`<p><sup dir="ltr">${v}</sup>${esc(t)}</p>`;}
  if(b-a>=8)h+="<p>…</p>";
  return h;
}
let popFor=null;
function showPop(el){
  let h;
  if(el.dataset.avd){const t=avdHTML(el.dataset.avd);if(!t)return;h=`<div class="h">${U.avdHead} · ${ref(el.dataset.avd).label}</div>${t}<div class="f">${U.avdFoot}</div>`;}
  else h=`<div class="h">${U.nltHead}</div><p class="en" ${isAr()?'style="font-family:Cairo;direction:rtl;text-align:right"':""}>${U.nltBody}</p><div class="f">${U.nltFoot}</div>`;
  vpop.innerHTML=h;vpop.classList.add("on");popFor=el;
  const r=el.getBoundingClientRect(),pw=Math.min(380,innerWidth-24);vpop.style.maxWidth=pw+"px";
  const ph=vpop.offsetHeight;let x=Math.min(Math.max(12,r.left-20),innerWidth-pw-12),y=r.bottom+8;
  if(y+ph>innerHeight-8)y=Math.max(8,r.top-ph-8);
  vpop.style.left=x+"px";vpop.style.top=y+"px";
}
function hidePop(){vpop.classList.remove("on");popFor=null;}
document.addEventListener("mouseover",e=>{const el=e.target.closest("[data-avd],[data-nlt]");if(el&&el!==popFor)showPop(el);});
document.addEventListener("mouseout",e=>{const el=e.target.closest("[data-avd],[data-nlt]");if(el&&!el.contains(e.relatedTarget))hidePop();});
document.addEventListener("focusin",e=>{const el=e.target.closest("[data-avd],[data-nlt]");if(el)showPop(el);else hidePop();});
addEventListener("scroll",hidePop,{passive:true});

/* ---------- settings ---------- */
function settings(){
  document.documentElement.lang=lang;document.documentElement.dir=isAr()?"rtl":"ltr";
  document.documentElement.dataset.theme=theme;document.documentElement.classList.toggle("modnow",!!CFG.modNow);document.documentElement.dataset.map=look;
  document.querySelectorAll("#relief image").forEach(im=>im.setAttribute("href",`${AT}${slug}/${im.dataset.n}-${theme}.webp`));
  $("#brand").textContent=PAGE[lang].brand;menuUI();$("#lang").textContent=U.langBtn;
  $("#theme").textContent=theme==="dark"?U.light:U.dark;
  $("#s-terrain").textContent=U.terrain;$("#s-clean").textContent=U.clean;
  $("#s-terrain").setAttribute("aria-pressed",look==="terrain");$("#s-clean").setAttribute("aria-pressed",look==="clean");
  zoomUI();$("#foot").innerHTML=`<p>${esc(U.foot)}</p><p>${esc(U.dateNote)}</p><p><a href="/">${U.home}</a></p>`;
  document.title=U.docTitle;
}
$("#lang").onclick=()=>{if(!U)return;lang=isAr()?"en":"ar";U=isAr()?AR:EN;store.set("lang",lang);relocal();render(false);};
$("#theme").onclick=()=>{theme=theme==="dark"?"light":"dark";store.set("theme",theme);if(U)settings();};
$("#s-terrain").onclick=()=>{look="terrain";store.set("map",look);settings();};
$("#s-clean").onclick=()=>{look="clean";store.set("map",look);settings();};

let introT;
function render(intro){
  clearTimeout(introT);
  settings();buildRoutes();buildPins();head();parts();gviewUI();
  if(!part.stops){ /* this Gospel does not tell this part */
    $("#card").innerHTML=`<div class="fade"><div class="label">${U.gName[view]}</div><h2>${esc(P.title)}</h2>${noneHTML()}</div>`;
    $("#ctrl").innerHTML="";$("#story").innerHTML=`<p class="intro">${esc(P.intro||"")}</p><div class="none">${noneHTML()}</div>`;
    document.querySelectorAll("#toall").forEach(b=>b.onclick=()=>setView("all"));
    const ids=base.stops.map(s=>s.p);fly(target(ids),0);pinState();return;
  }
  story();
  if(intro&&!RM){
    vb=overview();place();showLegs(0,false);pinState();card();ctrl();
    introT=setTimeout(()=>go(0,true),700);
  }else{
    showLegs(cur,false);pinState();card();ctrl();drawAlso(null);fly(camFor(cur),0);
  }
}
/* ---------- free map: drag to pan, wheel or pinch to zoom, + / − / fit ---------- */
function clampVB(){
  const ar=vb.h/vb.w,w=Math.min(Math.max(vb.w,CFG.minZoom||1.1),W0);const k=w/vb.w;
  const cx=vb.x+vb.w/2,cy=vb.y+vb.h/2;vb={w,h:w*ar,x:cx-w/2,y:cy-w*ar/2};
  const mx=vb.x+vb.w/2,my2=vb.y+vb.h/2;
  vb.x+=Math.min(Math.max(mx,R.x0),R.x1)-mx;vb.y+=Math.min(Math.max(my2,R.y0),R.y1)-my2;
}
function zoomAt(px,py,f){
  const W=box.clientWidth,H=box.clientHeight,ux=vb.x+px/W*vb.w,uy=vb.y+py/H*vb.h;
  vb={x:ux-(ux-vb.x)*f,y:uy-(uy-vb.y)*f,w:vb.w*f,h:vb.h*f};clampVB();place();
}
function user(){if(anim){cancelAnimationFrame(anim.raf);anim=null;}if(playing)stop();}
const ptr=new Map();let gest=null,blockClick=false;
const onMap=e=>!e.target.closest(".head,.ctrl,.zoom");
box.addEventListener("pointerdown",e=>{if(!onMap(e))return;ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});gest={moved:false};});
box.addEventListener("pointermove",e=>{
  if(!ptr.has(e.pointerId))return;
  const old=ptr.get(e.pointerId),W=box.clientWidth,H=box.clientHeight,r=box.getBoundingClientRect();
  if(ptr.size===1){
    const dx=e.clientX-old.x,dy=e.clientY-old.y;
    if(!gest.moved&&Math.hypot(dx,dy)<4)return;
    if(!gest.moved){gest.moved=true;user();box.classList.add("dragging");try{box.setPointerCapture(e.pointerId)}catch(_){}}
    vb.x-=dx*vb.w/W;vb.y-=dy*vb.h/H;clampVB();place();
  }else{
    const o=[...ptr.entries()].find(([k])=>k!==e.pointerId)[1];
    const d0=Math.hypot(old.x-o.x,old.y-o.y),d1=Math.hypot(e.clientX-o.x,e.clientY-o.y);
    if(!gest.moved){gest.moved=true;user();}
    if(d1>0)zoomAt((e.clientX+o.x)/2-r.left,(e.clientY+o.y)/2-r.top,d0/d1);
  }
  ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
});
const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(!ptr.size){if(gest&&gest.moved){blockClick=true;setTimeout(()=>blockClick=false,0);}box.classList.remove("dragging");}};
box.addEventListener("pointerup",up);box.addEventListener("pointercancel",up);
box.addEventListener("click",e=>{if(blockClick){e.stopPropagation();e.preventDefault();}},true);
box.addEventListener("wheel",e=>{if(!onMap(e))return;e.preventDefault();user();const r=box.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004));},{passive:false});
box.addEventListener("dblclick",e=>{if(!onMap(e)||e.target.closest(".pin"))return;user();const r=box.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,.5);});
const zoomEl=document.createElement("div");zoomEl.className="zoom";box.appendChild(zoomEl);
function zoomUI(){zoomEl.innerHTML=`<button class="pill ic" data-z="in" aria-label="${U.zoomIn}">+</button><button class="pill ic" data-z="out" aria-label="${U.zoomOut}">−</button><button class="pill ic" data-z="fit" aria-label="${U.fit}" title="${U.fit}">⤢</button><button class="pill ic lk" data-z="look" aria-label="${PAGE[lang].look}" title="${PAGE[lang].look}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3.5 8.5 12 13l8.5-4.5zM3.5 13 12 17.5 20.5 13"/></svg></button>`;}
zoomEl.onclick=e=>{const b=e.target.closest("[data-z]");if(!b)return;const W=box.clientWidth,H=box.clientHeight;
  if(b.dataset.z==="look"){$(look==="terrain"?"#s-clean":"#s-terrain").click();return;}
  if(b.dataset.z==="fit"){drawAlso(null);fly(camFor(cur),RM?0:700);return;}
  user();const t={...vb};const f=b.dataset.z==="in"?.6:1/.6;const ux=vb.x+vb.w/2,uy=vb.y+vb.h/2;
  const nv={x:ux-vb.w*f/2,y:uy-vb.h*f/2,w:vb.w*f,h:vb.h*f};vb=nv;clampVB();const tgt={...vb};vb=t;fly(tgt,RM?0:350);};
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(part&&part.stops)fly(camFor(cur),0);},120);});

/* ---------- the map selector ---------- */
let menuOpen=false;
const mapTitle=m=>esc(isAr()?m.titleAr:m.title);
function menuUI(){
  const T=PAGE[lang],now=MAPLIST.find(m=>m.slug===slug);
  const item=m=>`<button role="menuitemradio" aria-checked="${m.slug===slug}" data-map="${m.slug}"><img src="${AT}${m.slug}/thumb-${theme}.webp" alt="" width="44" height="44"><span><b>${mapTitle(m)}</b><small>${esc(isAr()?m.subAr:m.sub)}</small></span></button>`;
  const groups=["ot","nt"].map(g=>[g,MAPLIST.filter(m=>m.group===g)]).filter(([,l])=>l.length);
  const had=document.activeElement===$("#mapbtn"); /* redrawing must not lose the keyboard's place */
  $("#mapsel").innerHTML=`<button class="mapbtn" id="mapbtn" aria-haspopup="menu" aria-expanded="${menuOpen}" title="${T.choose}">${mapTitle(now)}<span class="chev" aria-hidden="true"></span></button>
  <div class="mapmenu" id="mapmenu" role="menu" aria-label="${T.choose}" ${menuOpen?"":"hidden"}>${groups.map(([g,l])=>`<div class="label">${T[g]}</div>${l.map(item).join("")}`).join("")}<a class="allst" role="menuitem" href="/">${T.home}</a></div>`;
  if(had)$("#mapbtn").focus();
}
function setMenu(open,focus){
  menuOpen=open;const b=$("#mapbtn"),m=$("#mapmenu");if(!b)return;
  b.setAttribute("aria-expanded",open);m.hidden=!open;
  if(focus)(open?m.querySelector('[aria-checked="true"]'):b).focus();
}
$("#mapsel").addEventListener("click",e=>{
  const m=e.target.closest("button[data-map]");
  if(m){setMenu(false,true);openMap(m.dataset.map,true);}
  else if(e.target.closest("#mapbtn"))setMenu(!menuOpen);
});
document.addEventListener("pointerdown",e=>{if(menuOpen&&!e.target.closest("#mapsel"))setMenu(false);});
$("#mapsel").addEventListener("keydown",e=>{
  if(e.key==="Escape"&&menuOpen){setMenu(false,true);return;}
  if(e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;
  e.preventDefault();if(!menuOpen){setMenu(true,true);return;}
  const it=[...document.querySelectorAll("#mapmenu button,#mapmenu a")],i=it.indexOf(document.activeElement);
  it[(i+(e.key==="ArrowDown"?1:-1)+it.length)%it.length].focus();
});

/* ---------- opening a map ---------- */
function loadMap(m){
  if(MAPS[m.slug])return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement("script");s.src=`${AT}${m.slug}/data.js?v=${m.v}`;s.onload=ok;s.onerror=()=>{s.remove();no(new Error("map not loaded"));};document.head.appendChild(s);});
}
function useMap(id){
  if(slug)stop();
  if(anim){cancelAnimationFrame(anim.raf);anim=null;}
  ({CFG,PLACES,COUNTRIES,PARTS,LETTERS,BASE,VD,WB,EN,AR}=MAPS[id]);
  slug=id;U=isAr()?AR:EN;closed.clear();hidePop();cur=0;started=false;
  GOS=CFG.gospels||null;view=GOS&&GOS.includes(store.get("view"))?store.get("view"):"all";
  base=PARTS.find(p=>p.id===store.get("part")&&!p.soon)||PARTS[0];
  drawBase();relocal();render(true);
}
let wanted=null;
async function openMap(id,push){
  if(id===slug){wanted=id;return;}
  wanted=id;
  try{await loadMap(MAPLIST.find(m=>m.slug===id));}
  catch(e){if(wanted===id)failed(id,push);return;}
  if(wanted!==id)return; /* another map was chosen while this one loaded */
  ls.set("maps-last",id);
  if(push)history.pushState(null,"","?map="+id);
  useMap(id);scrollTo(0,0);
}
function failed(id,push){
  const T=PAGE[lang];if(slug)stop();
  $("#card").innerHTML=`<p>${T.failed}</p><button class="pill" id="again">${T.retry}</button>`;
  $("#again").onclick=()=>openMap(id,push);
}
const known=id=>MAPLIST.some(m=>m.slug===id)?id:null;
const asked=()=>known(new URLSearchParams(location.search).get("map"));
const firstMap=asked()||known(ls.get("maps-last"))||MAPLIST[0].slug;
addEventListener("popstate",()=>openMap(asked()||firstMap,false));
document.documentElement.lang=lang;document.documentElement.dir=isAr()?"rtl":"ltr";document.documentElement.dataset.theme=theme;document.documentElement.dataset.map=look;
openMap(firstMap,false);
