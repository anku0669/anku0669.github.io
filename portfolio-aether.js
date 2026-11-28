/* AETHER UI — catalog state, accessible reveal motion and subtle pointer lighting. */
(()=>{"use strict";
const root=document.documentElement,reduce=matchMedia("(prefers-reduced-motion: reduce)"),fine=matchMedia("(pointer:fine)");
const grid=document.getElementById("cert-grid"),input=document.getElementById("cert-search"),sort=document.getElementById("cert-sort"),count=document.getElementById("cert-count"),more=document.getElementById("cert-more"),all=document.getElementById("cert-all"),empty=document.getElementById("cert-empty"),pageText=document.getElementById("cert-page-status");
let paused=reduce.matches||!!window.portfolioMotion?.paused;
function motion(){root.classList.toggle("aether-motion",!paused)}
let scrolling=false,scrollTimer=0;function scrollState(){if(!scrolling){scrolling=true;root.classList.add("is-scrolling");dispatchEvent(new CustomEvent("portfolio-scroll-state",{detail:{active:true}}))}clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{scrolling=false;root.classList.remove("is-scrolling");dispatchEvent(new CustomEvent("portfolio-scroll-state",{detail:{active:false}}))},160)}addEventListener("scroll",scrollState,{passive:true});motion();addEventListener("portfolio-motion",e=>{paused=!!e.detail.paused||reduce.matches;motion()});reduce.addEventListener?.("change",()=>{paused=reduce.matches||!!window.portfolioMotion?.paused;motion()});
if(grid&&input&&sort&&count&&more&&all&&empty&&pageText){
const cards=Array.from(grid.querySelectorAll(".cert-card")),filters=Array.from(document.querySelectorAll(".cert-filter"));
const original=new Map(cards.map((c,i)=>[c,i])),cache=new Map(cards.map(c=>[c,{text:c.textContent.toLowerCase(),title:c.querySelector("h3")?.textContent||"",issuer:c.querySelector("p")?.textContent||""}]));let lastOrder="",searchTimer=0;let active="All",limit=12,expanded=false;
function apply(animate=true){const q=input.value.trim().toLowerCase();let matches=cards.filter(c=>(active==="All"||c.dataset.certCategory===active)&&cache.get(c).text.includes(q));const title=c=>cache.get(c).title;const issuer=c=>cache.get(c).issuer;
if(sort.value==="title")matches.sort((a,b)=>title(a).localeCompare(title(b)));
else if(sort.value==="issuer")matches.sort((a,b)=>issuer(a).localeCompare(issuer(b))||title(a).localeCompare(title(b)));
else matches.sort((a,b)=>original.get(a)-original.get(b));
const shown=matches.slice(0,expanded?matches.length:limit),visible=new Set(shown);
const newly=shown.filter(c=>c.hidden);for(const c of cards){const hide=!visible.has(c);if(c.hidden!==hide)c.hidden=hide;c.classList.remove("cert-pop")}const order=[...matches,...cards.filter(c=>!matches.includes(c))],key=order.map(c=>original.get(c)).join(",");if(key!==lastOrder){const fragment=document.createDocumentFragment();for(const c of order)fragment.append(c);grid.append(fragment);lastOrder=key}if(animate&&!paused&&!scrolling)newly.slice(0,12).forEach(c=>c.classList.add("cert-pop"));
count.textContent=matches.length+" entr"+(matches.length===1?"y":"ies")+(q?" matching your search":"");
pageText.textContent="Showing "+shown.length+" of "+matches.length;
more.hidden=expanded||shown.length>=matches.length;all.hidden=matches.length<=12;all.textContent=expanded?"Show fewer":"Show all "+matches.length;empty.hidden=matches.length!==0;
}
function reset(){limit=12;expanded=false;apply()}
filters.forEach(b=>b.addEventListener("click",()=>{active=b.dataset.certFilter;filters.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));reset()}));
input.addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(reset,100)});sort.addEventListener("change",reset);more.addEventListener("click",()=>{limit+=12;apply()});all.addEventListener("click",()=>{expanded=!expanded;limit=12;apply()});apply(false);
}
const targets=[...document.querySelectorAll(".quick-card,.expert,.research-item,.evidence>div,.section-head")].filter(el=>!el.closest(".cert-directory")&&!el.classList.contains("reveal"));
if("IntersectionObserver"in window&&!reduce.matches){const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add("aether-in");io.unobserve(e.target)}},{threshold:.08,rootMargin:"0px 0px 35px 0px"});targets.forEach((el,i)=>{if(el.getBoundingClientRect().top<innerHeight){el.classList.add("aether-in");return}el.classList.add("aether-enter");el.style.setProperty("--aether-delay",Math.min(i%4,3)*45+"ms");io.observe(el)})}
for(const el of document.querySelectorAll(".quick-card,.expert,.research-item")){let frame=0;el.addEventListener("pointermove",e=>{if(paused||scrolling||!fine.matches||frame)return;const x=e.clientX,y=e.clientY;frame=requestAnimationFrame(()=>{frame=0;const r=el.getBoundingClientRect();el.style.setProperty("--aether-x",(x-r.left)+"px");el.style.setProperty("--aether-y",(y-r.top)+"px")})},{passive:true})}
})();