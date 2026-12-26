/* Verse links and the verse popover, shared by Daniel, From Adam to the Nations and the Miracles.
   The page provides: U (strings, with U.books), VD (from tools/verses.mjs), esc().
   Optional: onVerse(open), called when the popover opens and closes, so a playing page can wait. */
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
  clearTimeout(vHide);vFor=a;if(typeof onVerse==="function")onVerse(true);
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
function hideV(now){clearTimeout(vHide);vHide=setTimeout(()=>{if(typeof onVerse==="function")onVerse(false);vFor=null;vpop.classList.remove("in");vpop.style.display="none";},now?0:220);}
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
