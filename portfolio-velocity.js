/* PRISM VELOCITY: native WebGL concept car. Original procedural geometry. */
(()=>{"use strict";
const stage=document.getElementById("velocity-stage"),canvas=document.getElementById("velocity-canvas"),status=document.getElementById("velocity-status"),play=document.getElementById("velocity-play"),speed=document.getElementById("velocity-speed"),view=document.getElementById("velocity-camera"),qualityButton=document.getElementById("velocity-quality");
if(!stage||!canvas)return;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");let booted=false,failed=false,visible=false,globalPaused=!!window.portfolioMotion?.paused||reduced.matches,localPaused=false,frame=0,renderer=null,scrolling=false;
const reelButton=document.getElementById("reel-play"),reelCaption=document.getElementById("reel-caption"),reelSub=document.getElementById("reel-sub"),reelProgress=document.getElementById("reel-progress"),reelStage=document.getElementById("reel-chapter"),reelTime=document.getElementById("reel-time");
let cinematic=false,reelClock=0,lastShot=-1;
const shots=[
{at:0,title:"BUILT TO BREAK.",sub:"Offensive security / CPENT v2",name:"01 / OPENING",kind:"car",eye:[4.9,1.1,5.4],target:[0,.55,0],fov:.84},
{at:2.5,title:"#30 GLOBAL.",sub:"TryHackMe / résumé-reported achievement",name:"02 / THE CROSSING",kind:"train",eye:[5.2,.72,10],target:[0,1.15,-2],fov:.73},
{at:5,title:"1,300+ ROOMS.",sub:"110 badges / TryHackMe snapshot",name:"03 / MATCH CUT",kind:"car",eye:[2.25,.68,2.1],target:[.05,.65,.8],fov:.83},
{at:7.5,title:"TOP 200.",sub:"TCS HackQuest Season 10 / résumé-reported",name:"04 / RAIL PASS",kind:"train",eye:[7.2,1.3,3.3],target:[0,1.4,-1],fov:.9},
{at:10,title:"AI. CLOUD. SECURITY.",sub:"Crypteon OSS / SENTINEL-X / MCP research",name:"05 / ACCELERATION",kind:"car",eye:[-3.1,1.05,-5.4],target:[0,.65,.05],fov:.82},
{at:12.5,title:"ANKUSH BHADWAR.",sub:"Security research / engineering / responsible disclosure",name:"06 / SIGNATURE",kind:"train",eye:[8.2,2.7,13.5],target:[0,1.15,-2],fov:.9}
],duration=16;
function chapter(){let i=shots.findLastIndex?shots.findLastIndex(s=>reelClock>=s.at):shots.reduce((a,s,j)=>reelClock>=s.at?j:a,0);i=Math.max(0,i);if(lastShot!==i){lastShot=i;const s=shots[i];reelCaption.textContent=s.title;reelSub.textContent=s.sub;reelStage.textContent=s.name;stage.dataset.reelKind=s.kind;stage.classList.remove("reel-cut");void stage.offsetWidth;stage.classList.add("reel-cut");dispatchEvent(new CustomEvent("portfolio-reel-shot",{detail:{index:i}}));}if(reelProgress)reelProgress.style.transform="scaleX("+Math.min(1,reelClock/duration)+")";if(reelTime)reelTime.textContent=Math.floor(reelClock)+" / "+duration+"s";return shots[i]}
function toggleReel(on){cinematic=on;reelClock=0;lastShot=-1;stage.classList.toggle("reel-active",on);reelButton.textContent=on?"Exit showreel":"Play showreel";reelButton.setAttribute("aria-pressed",String(on));if(on){localPaused=false;chapter();}else{stage.classList.remove("reel-cut");if(reelProgress)reelProgress.style.transform="scaleX(0)";}dispatchEvent(new CustomEvent("portfolio-reel",{detail:{active:on}}));sync();renderer?.redraw?.()}
reelButton?.addEventListener("click",()=>toggleReel(!cinematic));
addEventListener("portfolio-reel-request",()=>{if(!cinematic)toggleReel(true)});
function display(){play.textContent=localPaused?"Play scene":"Pause scene";play.setAttribute("aria-pressed",String(localPaused));if(globalPaused)status.textContent="Global motion paused";else if(!failed)status.textContent=localPaused?"Scene paused":booted?"Live GPU scene":"Loads when visible"}
function sync(){display();renderer?.sync()}
play.addEventListener("click",()=>{localPaused=!localPaused;sync()});
addEventListener("portfolio-motion",e=>{globalPaused=!!e.detail.paused;sync()});reduced.addEventListener?.("change",e=>{globalPaused=e.matches||!!window.portfolioMotion?.paused;sync()});
document.addEventListener("visibilitychange",sync);addEventListener("portfolio-scroll-state",e=>{scrolling=!!e.detail.active;sync()});
function boot(){if(booted||failed)return;try{renderer=init();booted=true;stage.classList.add("ready");sync()}catch(err){failed=true;stage.classList.remove("ready");status.textContent="Static concept illustration";if(reelButton)reelButton.disabled=true;play.disabled=speed.disabled=view.disabled=qualityButton.disabled=true}}
if("IntersectionObserver"in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)boot();sync()},{threshold:.04}).observe(stage);else{visible=true;boot()}
function init(){
const gl=canvas.getContext("webgl",{alpha:false,antialias:false,powerPreference:"low-power",preserveDrawingBuffer:false});if(!gl)throw Error("WebGL unavailable");
const vs="attribute vec3 position;attribute vec3 normal;attribute vec3 color;attribute float emit;uniform mat4 mvp;uniform mat4 model;varying vec3 wp;varying vec3 n;varying vec3 c;varying float e;void main(){wp=(model*vec4(position,1.)).xyz;n=mat3(model)*normal;c=color;e=emit;gl_Position=mvp*vec4(position,1.);}";
const fs="precision mediump float;varying vec3 wp;varying vec3 n;varying vec3 c;varying float e;uniform vec3 eye;uniform float travel;uniform float kind;void main(){vec3 base=c;vec3 N=normalize(n);vec3 V=normalize(eye-wp);vec3 L=normalize(vec3(-.7,1.,.6));float diffuse=max(dot(N,L),0.);float spec=pow(max(dot(N,normalize(V+L)),0.),36.);float rim=pow(1.-max(dot(N,V),0.),3.);vec3 col=base*(.30+diffuse*.80)+vec3(.62,.77,1.)*spec*.65+vec3(.36,.29,.65)*rim*.25+base*e;if(kind>0.5){float x=abs(wp.x);float z=wp.z+travel;float dash=step(.58,fract(z*.18));float middle=(1.-smoothstep(.025,.075,abs(x-.02)))*dash;float edge=1.-smoothstep(.028,.11,abs(x-2.65));float shoulder=1.-smoothstep(.04,.15,abs(x-3.15));float tile=1.-smoothstep(.015,.045,min(abs(fract(wp.x*.22)-.5),abs(fract(z*.08)-.5)));col=mix(vec3(.044,.056,.089),vec3(.085,.104,.155),step(x,2.68));col+=vec3(.48,.59,.84)*middle*.6+vec3(.33,.62,.93)*edge*.68+vec3(.56,.31,.73)*shoulder*.27+vec3(.2,.27,.4)*tile*.10;float under=exp(-dot(wp.xz*vec2(.65,.37),wp.xz*vec2(.65,.37))*1.2);col*=1.-under*.50;col+=vec3(.13,.22,.44)*exp(-length(wp.xz*vec2(.6,.35))*2.0)*.32;}float fog=1.-exp(-length(wp-eye)*.027);col=mix(col,vec3(.047,.057,.101),clamp(fog,0.,.86));gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(.85)),1.);}";
function shader(type,s){const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
const pr=gl.createProgram(),v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs);gl.attachShader(pr,v);gl.attachShader(pr,f);gl.linkProgram(pr);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
const A=Object.fromEntries(["position","normal","color","emit"].map(x=>[x,gl.getAttribLocation(pr,x)])),U=Object.fromEntries(["mvp","model","eye","travel","kind"].map(x=>[x,gl.getUniformLocation(pr,x)]));
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
function tri(m,a,b,c,col,e=0,normal){const n=normal||unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])m.push(...p,...n,...col,e)}
function quad(m,a,b,c,d,col,e=0,n){tri(m,a,b,c,col,e,n);tri(m,a,c,d,col,e,n)}
function box(m,x,y,z,w,h,d,col,e=0){const a=x-w/2,b=x+w/2,c=y-h/2,t=y+h/2,l=z-d/2,r=z+d/2;quad(m,[a,c,r],[b,c,r],[b,t,r],[a,t,r],col,e,[0,0,1]);quad(m,[b,c,l],[a,c,l],[a,t,l],[b,t,l],col,e,[0,0,-1]);quad(m,[b,c,r],[b,c,l],[b,t,l],[b,t,r],col,e,[1,0,0]);quad(m,[a,c,l],[a,c,r],[a,t,r],[a,t,l],col,e,[-1,0,0]);quad(m,[a,t,r],[b,t,r],[b,t,l],[a,t,l],col,e,[0,1,0]);quad(m,[a,c,l],[b,c,l],[b,c,r],[a,c,r],col,e,[0,-1,0])}
const car=[],wheel=[],road=[],scenery=[],rail=[],train=[],carriage=[];
const paint=[.16,.42,.40],dark=[.035,.05,.085],glass=[.075,.13,.24],light=[.64,.86,1.],tail=[1.,.15,.19],trim=[.49,.55,.76];
// The main hull and glazed canopy are lofted across longitudinal sections.
function loft(m,sections,col,canopy=false){
const rings=sections.map(([z,w,y0,y1])=>[[-w*.77,y0,z],[w*.77,y0,z],[w,y0+.15,z],[w*.98,y1-.065,z],[w*.74,y1,z],[-w*.74,y1,z],[-w*.98,y1-.065,z],[-w,y0+.15,z]]);
for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;const a=rings[i][j],b=rings[i][k],c=rings[i+1][k],d=rings[i+1][j];const n=unit(cross(sub(d,a),sub(b,a)));const shade=canopy?col:j===0?dark:j===1||j===7?col.map(x=>x*.65):col;quad(m,a,d,c,b,shade,0,n)}
for(const [ring,n] of [[rings[0],[0,0,-1]],[rings.at(-1),[0,0,1]]])for(let j=1;j<7;j++)tri(m,ring[0],ring[j],ring[j+1],col,0,n)
}
loft(car,[[-2.08,.75,.24,.57],[-1.82,.98,.21,.72],[-1.34,1.04,.21,.78],[-.50,.97,.24,.72],[.55,.98,.25,.69],[1.35,1.02,.23,.64],[1.90,.91,.23,.52],[2.13,.70,.27,.42]],paint);
loft(car,[[-1.02,.65,.68,.84],[-.53,.73,.69,1.20],[.24,.70,.68,1.24],[.82,.53,.65,.84]],glass,true);
box(car,0,.655,-1.94,1.56,.075,.08,tail,1.8);box(car,0,.27,-2.09,1.44,.095,.08,dark);
for(const s of [-1,1]){box(car,s*.61,.47,2.035,.44,.07,.075,light,2.2);box(car,s*.74,.27,2.10,.25,.065,.06,light,.75);box(car,s*1.0,.39,-.25,.07,.10,.65,dark);box(car,s*.77,.245,.15,.05,.045,1.56,light,.55);box(car,s*.76,.66,.46,.19,.09,.23,paint)}
box(car,0,.83,-1.78,1.78,.055,.28,paint);box(car,-.68,.72,-1.78,.07,.22,.07,dark);box(car,.68,.72,-1.78,.07,.22,.07,dark);
const radius=.37,steps=24;
for(let i=0;i<steps;i++){const a=i*2*Math.PI/steps,b=(i+1)*2*Math.PI/steps;const p=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)];const n=[0,Math.cos((a+b)/2),Math.sin((a+b)/2)];quad(wheel,p(-.135,radius,a),p(.135,radius,a),p(.135,radius,b),p(-.135,radius,b),[.022,.025,.037],0,n);for(const s of [-1,1]){quad(wheel,p(s*.136,radius,a),p(s*.136,radius,b),p(s*.136,.235,b),p(s*.136,.235,a),dark,0,[s,0,0]);tri(wheel,[s*.139,0,0],p(s*.139,.235,a),p(s*.139,.235,b),[.12,.16,.24],0,[s,0,0])}}
for(let i=0;i<6;i++){const a=i*Math.PI/3;for(const s of [-1,1]){const p=(r,t)=>[s*.142,r*Math.cos(t),r*Math.sin(t)];quad(wheel,p(.045,a-.26),p(.22,a-.10),p(.22,a+.10),p(.045,a+.26),trim,0,[s,0,0])}}
quad(road,[-36,-.015,110],[36,-.015,110],[36,-.015,-110],[-36,-.015,-110],[.08,.1,.16],0,[0,1,0]);
for(let i=0;i<24;i++){const z=i*6.5-75;for(const s of [-1,1]){const h=1.1+((i*13+s*7+99)%9)*.43,x=s*(7+((i*3+7)%4)*1.9);box(scenery,x,h/2,z,1.8,h,2.0,[.075,.10,.19]);for(let j=1;j<h;j+=.65)box(scenery,x-s*.905,j,z,.025,.095,.74,[.31,.43,.75],.65);box(scenery,s*3.65,.28,z,.07,.56,.07,[.15,.22,.4]);box(scenery,s*3.65,.58,z,.1,.09,.10,[.51,.74,1.],1.5)}}
// Original rail scene. Tracks are separate from the car roadway.
const steel=[.41,.44,.45],gravel=[.16,.14,.115],sleeper=[.24,.19,.15],shell=[.72,.67,.51],stripe=[.15,.32,.31],windowGlass=[.045,.10,.13],headlamp=[1.,.88,.61];
quad(rail,[-36,-.02,120],[36,-.02,120],[36,-.02,-120],[-36,-.02,-120],gravel,0,[0,1,0]);
for(const x of [-.78,.78])box(rail,x,.10,0,.08,.12,220,steel);
for(let z=-90;z<90;z+=.85)box(rail,0,.015,z,2.5,.09,.20,sleeper);
for(const x of [-3.8,3.8]){box(rail,x,.9,6,.12,1.8,.12,steel);box(rail,x,1.9,6,.46,.24,.20,dark);box(rail,x,1.9,6.12,.12,.12,.045,tail,1.1)}
// Rounded aerodynamic locomotive, windows, front lamp cluster and couplers.
loft(train,[[-3.1,1.08,.35,2.85],[-2.4,1.15,.36,2.95],[1.7,1.15,.36,2.95],[2.65,1.0,.38,2.7],[3.15,.68,.46,2.05]],shell);
box(train,0,2.18,3.04,1.28,.58,.10,windowGlass);
box(train,0,.78,3.1,1.28,.22,.13,stripe);
for(const x of [-.46,.46])box(train,x,1.5,3.15,.24,.18,.09,headlamp,2.2);
box(train,0,2.79,2.64,.18,.13,.10,headlamp,1.5);
for(const x of [-1.12,1.12]){box(train,x,1.24,-.2,.05,.22,5.5,stripe);for(let z=-2.2;z<1.6;z+=.78)box(train,x,2.12,z,.055,.48,.53,windowGlass)}
box(train,0,.48,0,1.9,.35,5.5,dark);
box(carriage,0,1.62,0,2.16,2.36,5.9,shell);box(carriage,0,2.85,0,2.03,.15,5.7,steel);box(carriage,0,.42,0,1.95,.36,5.4,dark);
for(const x of [-1.09,1.09]){box(carriage,x,1.1,0,.04,.2,5.8,stripe);for(let z=-2.4;z<2.5;z+=.78)box(carriage,x,2.05,z,.055,.52,.55,windowGlass)}
function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/10}}
const meshes={car:buffer(car),wheel:buffer(wheel),road:buffer(road),scenery:buffer(scenery),rail:buffer(rail),train:buffer(train),carriage:buffer(carriage)};
const ident=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function move(x,y,z){const m=ident();m[12]=x;m[13]=y;m[14]=z;return m}
function rotateX(a){const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]}
function camera(eye,target){const z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function perspective(fov,a,n,f){const s=1/Math.tan(fov/2);return [s/a,0,0,0,0,s,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}
let t=0,travel=0,spin=0,velocity=9,eye=[5,2.5,6],last=0,res=1,average=16.7,slow=0,fast=0,cool=0,eco=false,lost=false;
function draw(dt=0){if(lost)return;t+=dt;const targetSpeed=Number(speed.value);velocity+=(targetSpeed-velocity)*(1-Math.exp(-dt*3));travel=(travel+velocity*dt)%156;spin=(spin-velocity*dt/.37)%(2*Math.PI);if(cinematic&&dt){reelClock=Math.min(duration,reelClock+dt);if(reelClock>=duration){cinematic=false;stage.classList.remove("reel-active");reelButton.textContent="Replay showreel";reelButton.setAttribute("aria-pressed","false");dispatchEvent(new CustomEvent("portfolio-reel",{detail:{active:false}}));}}const shot=cinematic?chapter():null;const angle=.72+.34*Math.sin(t*.35);let desired=view.value==="chase"?[3.1,1.8,-6.4]:view.value==="showroom"?[6.6,3.0,4.0]:[Math.sin(angle)*7.1,2.4+Math.sin(t*.32)*.3,Math.cos(angle)*7.1];if(shot){const p=reelClock-shot.at;desired=shot.eye.map((v,i)=>v*(1-.025*Math.min(p,2.5)));}const blend=shot?1:dt?1-Math.exp(-dt*4):1;eye=eye.map((x,i)=>x+(desired[i]-x)*blend);const vp=mul(perspective(shot?shot.fov:Math.PI/3.15,canvas.width/canvas.height,.08,155),camera(eye,shot?shot.target:[0,.60,0]));
gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(shot&&shot.kind==="train"?.105:.047,shot&&shot.kind==="train"?.105:.057,shot&&shot.kind==="train"?.082:.101,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(pr);gl.uniform3fv(U.eye,eye);gl.uniform1f(U.travel,travel);
function render(m,model,kind=0){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [name,n,offset] of [["position",3,0],["normal",3,12],["color",3,24],["emit",1,36]]){gl.enableVertexAttribArray(A[name]);gl.vertexAttribPointer(A[name],n,gl.FLOAT,false,40,offset)}gl.uniformMatrix4fv(U.model,false,model);gl.uniformMatrix4fv(U.mvp,false,mul(vp,model));gl.uniform1f(U.kind,kind);gl.drawArrays(gl.TRIANGLES,0,m.n)}
if(shot?.kind==="train"){render(meshes.rail,ident());render(meshes.scenery,ident());const p=reelClock-shot.at,z=shot.at===7.5?-2+p*5.5:-12+p*6.2;render(meshes.train,move(0,0,z));for(let i=1;i<=5;i++)render(meshes.carriage,move(0,0,z-i*6.15));}else{render(meshes.road,ident(),1);const shift=travel%156;render(meshes.scenery,move(0,0,-shift));render(meshes.scenery,move(0,0,156-shift));render(meshes.car,ident());for(const x of [-.96,.96])for(const z of [-1.34,1.31])render(meshes.wheel,mul(move(x,.37,z),rotateX(spin)));}
}
function size(){const b=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,eco?1:1.5,Math.sqrt((eco?240000:520000)/Math.max(1,b.width*b.height)))*res;const w=Math.max(1,Math.round(b.width*d)),h=Math.max(1,Math.round(b.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}draw()}
function running(){return !lost&&visible&&!document.hidden&&!globalPaused&&!localPaused&&!scrolling}
function halt(){if(frame)cancelAnimationFrame(frame);frame=0}
function tick(now){frame=0;if(!running())return;const ms=last?now-last:16.7;if(eco&&last&&ms<30){frame=requestAnimationFrame(tick);return}last=now;const dt=Math.min(.08,ms/1000);average=average*.95+Math.min(ms,100)*.05;cool=Math.max(0,cool-dt);if(average>(eco?43:25)){slow++;fast=0}else if(average<(eco?37:19)){fast++;slow=0}else{slow=fast=0}if(!cool&&slow>60&&res>.55){res=Math.max(.55,res-.12);size();slow=0;cool=4}else if(!cool&&fast>300&&res<1){res=Math.min(1,res+.08);size();fast=0;cool=5}draw(dt);frame=requestAnimationFrame(tick)}
function refresh(){halt();if(running()){last=0;frame=requestAnimationFrame(tick)}else if(!lost&&visible&&!document.hidden&&!scrolling)draw()}
speed.addEventListener("input",()=>{document.getElementById("velocity-speed-label").textContent=speed.value==="0"?"Still":Number(speed.value)<8?"Cruise":Number(speed.value)<15?"Sport":"Track";if(!running()){velocity=Number(speed.value);draw()}});
view.addEventListener("change",()=>{if(!running())draw()});
qualityButton.addEventListener("click",()=>{eco=!eco;qualityButton.textContent=eco?"Quality: Eco":"Quality: Auto";qualityButton.setAttribute("aria-pressed",String(eco));average=eco?33:17;res=1;size();refresh()});
canvas.addEventListener("webglcontextlost",()=>{lost=true;halt();failed=true;stage.classList.remove("ready");status.textContent="Static concept illustration";play.disabled=speed.disabled=view.disabled=qualityButton.disabled=true});
if("ResizeObserver"in window)new ResizeObserver(size).observe(stage);else addEventListener("resize",size,{passive:true});size();return{sync:refresh,redraw:()=>draw(0)};
}
})();
