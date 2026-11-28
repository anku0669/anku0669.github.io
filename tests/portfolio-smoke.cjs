/* Browser smoke test: NODE_PATH points to an installed Playwright package. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const root=path.resolve(__dirname,"..");
const allowed=new Set(["index.html","portfolio.css","portfolio.js","resume.html"]);
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
const server=http.createServer(async(req,res)=>{try{let p=new URL(req.url,"http://localhost").pathname.slice(1)||"index.html";if(!allowed.has(p)){res.writeHead(404);res.end();return}const body=await fs.readFile(path.join(root,p));res.writeHead(200,{"Content-Type":types[path.extname(p)]});res.end(body)}catch(e){res.writeHead(500);res.end(String(e))}});
const check=(name,pass)=>{assert.ok(pass,name);console.log("PASS "+name)};
(async()=>{await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const url="http://127.0.0.1:"+server.address().port;let browser;try{
browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(url,{waitUntil:"load"});await page.waitForFunction(()=>document.querySelectorAll("#studio-work-list button").length===12);
const visible=sel=>page.locator(sel+":visible").count();
check("one CSS and one JS",await page.locator('link[rel="stylesheet"]').count()===1&&await page.locator("script").count()===1);
check("desktop nav visible",await page.locator(".navlinks").isVisible());
check("all 12 projects",await visible("#projects .project")===12);
await page.locator('[data-filter="AI SECURITY"]').click();check("project category",await visible("#projects .project")===2);
await page.locator("#project-search").fill("Crypteon");check("combined project search",await visible("#projects .project")===1);
await page.locator("#project-search").fill("zzzz");check("project empty state",await page.locator("#empty-projects").isVisible());
await page.locator("#empty-reset").click();check("project reset",await visible("#projects .project")===12);
check("12 initial credential entries",await visible(".cert-card")===12);await page.locator("#cert-more").click();check("credential load more",await visible(".cert-card")===24);await page.locator("#cert-all").click();check("all 42 credentials",await visible(".cert-card")===42);await page.locator("#cert-all").click();check("credential collapse",await visible(".cert-card")===12);
await page.locator('[data-cert-filter="AI & MCP"]').click();check("credential category",await visible(".cert-card")===7);await page.locator("#cert-search").fill("Claude");check("combined credential search",await visible(".cert-card")===4);await page.locator("#cert-search").fill("zzzz");check("credential empty state",await page.locator("#cert-empty").isVisible());await page.locator("#cert-search").fill("");await page.locator('[data-cert-filter="All"]').click();
for(const [sort,sel] of [["title","h3"],["issuer","p"]]){await page.locator("#cert-sort").selectOption(sort);const values=await page.locator(".cert-card:visible "+sel).allTextContents();check("credential "+sort+" sort",values.every((x,i)=>i===0||values[i-1].localeCompare(x)<=0))}
await page.locator("#studio-menu-open").click();check("menu opens",await page.locator("#studio-menu").isVisible());await page.keyboard.press("Escape");check("menu closes with Escape",!(await page.locator("#studio-menu").isVisible()));
await page.locator("#studio-work-open").click();check("work index 12 items",await page.locator("#studio-work-list button").count()===12);await page.locator("#studio-work-list button").first().click();check("case transition",await page.locator("#studio-case").isVisible()&&!(await page.locator("#studio-work").isVisible()));await page.locator("#studio-case .studio-close").click();
await page.locator("#studio-reel-next").click();check("reel next",await page.locator("#abx-brag-value").textContent()==="#30");await page.locator("#studio-reel-prev").click();check("reel previous",await page.locator("#abx-brag-value").textContent()==="CPENT v2");
await page.locator('[data-domain="2"]').click();check("atlas domain",await page.locator("#atlas-title").textContent()==="Security engineering");await page.locator('[data-abp-tab="3"]').click();check("methodology phase",await visible(".abp-panel")===1&&await page.locator("#abp-panel-3").isVisible());
for(const width of [320,360,390,480,700,760,900,1024,1280,1440,1920]){await page.setViewportSize({width,height:900});await page.evaluate(()=>scrollTo(0,0));const layout=await page.evaluate(()=>{const n=document.querySelector(".abx-name"),a=document.querySelector(".abx-art"),nr=n.getBoundingClientRect(),ar=a.getBoundingClientRect();const ranges=[...n.querySelectorAll("h1 span")].map(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect()});return {overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2,collision:nr.right>ar.left+1&&nr.left<ar.right-1&&nr.bottom>ar.top+1&&nr.top<ar.bottom-1,nameOverflow:ranges.some(r=>r.right>nr.right+2||r.left<nr.left-2)}});check("responsive layout "+width+"px",!layout.overflow&&!layout.collision&&!layout.nameOverflow)}
await page.goto(url+"/resume.html",{waitUntil:"load"});check("printable résumé opens",await page.locator(".resume-page h1").textContent()==="Ankush Bhadwar");check("print control",await page.locator("[data-print]").isVisible());check("zero JavaScript page errors",errors.length===0);console.log("Browser smoke test complete");
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
