const SIMS=[["Demo Field – North Block",201,"2026-11-18",0],["Orchard Row Trial",202,"2026-11-10",0],["Sandy Plot Stress Test",203,"2026-10-29",0],["Clay Basin Baseline",204,"2026-10-14",0]];
let F,hist=[],sup=0,stored=0,sel=null,running=false,raf=0,name=SIMS[0][0];
function gen(seed){const r=rng(seed);F=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)F.push({id:"Z"+(y*N+x+1),x,y,m:6+r()*62,d:0,need:20+r()*40,got:0,abs:.4+r()*.5});
F.forEach(c=>c.d=c.m);hist=[];sup=0;stored=0;sel=null;running=false}
// recursive water distribution: each zone keeps what it can absorb, passes 22% of the rest to each neighbour (12% lost per hop)
function dist(x,y,amt,depth){if(amt<.4||depth>6||x<0||y<0||x>=N||y>=N)return;const c=F[y*N+x];
const take=Math.min(amt*c.abs,Math.max(0,75-c.m));c.m+=take;c.got+=take;stored+=take;const rest=(amt-take)*.88;
[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>dist(x+dx,y+dy,rest*.22,depth+1))}
function tick(){const s=60;sup+=s;const before=stored;dist(N/2|0,N/2|0,s,0);F.forEach(c=>c.m=Math.max(0,c.m-.35));hist.push({s,u:stored-before});render()}
const avg=()=>F.reduce((a,c)=>a+c.m,0)/F.length;
function stat(l,v,sub,tip){return`<div class="card stat"><span title="${tip}">${l}</span><b>${v}</b><em>${sub}</em></div>`}
function render(){const eff=sup?stored/sup*100:0;
$("#stats").innerHTML=stat("Total Field Area",(N*N*CELL/10000).toFixed(2)+" ha",N*N+" zones × "+CELL+" m² (demo)","Sum of all zone areas")
+stat("Average Soil Moisture",avg().toFixed(1)+"%","Volumetric, simulated","Share of soil volume occupied by water")
+stat("Total Water Distributed",sup.toFixed(0)+" L",sup?hist.length+" ticks run":"Run a simulation","Water released from the central source")
+stat("Water Efficiency",sup?eff.toFixed(0)+"%":"–","Stored ÷ supplied (simulated)","Fraction of supplied water absorbed by zones rather than lost");
const n=CATS.map(()=>0);F.forEach(c=>n[cat(c.m)]++);
$("#bars").innerHTML=CATS.map((c,i)=>`<div class="bar"><span>${c[0]}</span><div><i style="width:${n[i]/F.length*100}%;background:${c[1]}"></i></div><b>${n[i]} zones</b></div>`).join("");
chart();info()}
function chart(){if(!hist.length){$("#chart").innerHTML='<div class="empty">No data yet. Run a simulation to see water distribution over time.</div>';return}
const W=420,H=170,p=28,mx=Math.max(...hist.map(h=>h.s))*1.1,X=i=>p+i*(W-p-8)/Math.max(1,hist.length-1),Y=v=>H-p-v/mx*(H-p-10);
const line=k=>hist.map((h,i)=>X(i)+","+Y(h[k])).join(" ");
$("#chart").innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Water supplied and absorbed per tick"><g stroke="currentColor" opacity=".15">${[0,.5,1].map(f=>`<line x1="${p}" x2="${W-8}" y1="${Y(mx*f)}" y2="${Y(mx*f)}"/>`).join("")}</g>
<polyline fill="none" stroke="#35B9C8" stroke-width="2.5" points="${line("s")}"/><polyline fill="none" stroke="#21865B" stroke-width="2.5" points="${line("u")}"/>
<text x="${p}" y="12" font-size="10" fill="currentColor" opacity=".7">litres per tick (simulated)</text></svg>
<div class="legend"><span><i style="background:#35B9C8"></i>Supplied</span><span><i style="background:#21865B"></i>Absorbed</span></div>`}
function info(){const c=sel!=null&&F[sel];$("#info").innerHTML=c?`<b>${c.id}</b> · ${CATS[cat(c.m)][0]}<br>Moisture ${c.m.toFixed(1)}% · Requirement ${c.need.toFixed(0)} L · Received ${c.got.toFixed(1)} L · Absorption rate ${(c.abs*100).toFixed(0)}%`:"Click a zone to inspect it."}
const cv=$("#cv"),ctx=cv.getContext("2d");let S=0;
function size(){const w=cv.parentElement.clientWidth-36,d=devicePixelRatio||1;S=w;cv.width=w*d;cv.height=w*d;cv.style.height=w+"px";ctx.setTransform(d,0,0,d,0,0);draw()}
function draw(){ctx.clearRect(0,0,S,S);const g=S/N,mid=g*N/2;
ctx.strokeStyle="#35B9C8";ctx.lineWidth=3;ctx.globalAlpha=.6;ctx.beginPath();ctx.moveTo(mid,0);ctx.lineTo(mid,S);ctx.moveTo(0,mid);ctx.lineTo(S,mid);ctx.stroke();ctx.globalAlpha=1;
F.forEach((c,i)=>{const col=CATS[cat(c.d)][1],x=c.x*g,y=c.y*g;ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x+2,y+2,g-4,g-4,6);ctx.fill();
ctx.fillStyle="#ffffff";ctx.font="600 "+Math.max(9,g/4.2)+"px Manrope";ctx.textAlign="center";ctx.fillText(c.d.toFixed(0)+"%",x+g/2,y+g/2+4);
if(i===sel){ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.stroke()}});
ctx.fillStyle="#fff";ctx.strokeStyle="#123C2E";ctx.lineWidth=3;ctx.beginPath();ctx.arc(mid,mid,g*.16,0,7);ctx.fill();ctx.stroke()}
function loop(){let moving=false;F.forEach(c=>{const d=c.m-c.d;if(Math.abs(d)>.05){c.d+=d*.15;moving=true}else c.d=c.m});draw();raf=(running||moving)?requestAnimationFrame(loop):0}
const kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
function run(){if(running)return;running=true;$("#qa [data-a=run]").textContent="⏸ Pause Simulation";let n=0;const iv=setInterval(()=>{if(!running||n++>=24){clearInterval(iv);running=false;$("#qa [data-a=run]").textContent="▶ Run Simulation";if(n>24)toast("Simulation complete");return}tick();kick()},550)}
cv.addEventListener("click",e=>{const r=cv.getBoundingClientRect(),g=r.width/N;sel=Math.floor((e.clientY-r.top)/g)*N+Math.floor((e.clientX-r.left)/g);info();draw()});
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("show"),2200)}
function load(seed,nm){running=false;gen(seed);name=nm;$("#simname").textContent="Simulation: "+nm;$("#qa [data-a=run]").textContent="▶ Run Simulation";render();size();kick();toast("Loaded \u201c"+nm+"\u201d")}
function recent(){$("#rt").innerHTML="<table><tr><th>Name</th><th>Date</th><th>Field size</th><th>Water usage</th><th>Avg moisture</th><th></th></tr>"+SIMS.map((s,i)=>{gen(s[1]);const m=avg();return`<tr><td>${s[0]}</td><td>${s[2]}</td><td>${(N*N*CELL/10000).toFixed(2)} ha</td><td>${(900+i*140)} L</td><td>${m.toFixed(1)}%</td><td><button class="btn s" data-v="${i}">View</button></td></tr>`}).join("")+"</table>"}

const NAV=[["Dashboard","▦"],["Field Simulator","⌗"],["Soil Analytics","◔"],["Irrigation Optimizer","⚙"],["Soundscape Studio","♫"],["Reports","📋"],["Saved Simulations","▤"],["Settings","✱"]];
$("#nav").innerHTML=NAV.map((n,i)=>`<button data-p="${i}" class="${i?"":""}">${n[1]} ${n[0]}</button>`).join("");
document.querySelectorAll("#nav button")[0].classList.add("on");

$("#qa").innerHTML=[["new","＋ Create New Field"],["run","▶ Run Simulation"],["snd","♫ Open Soundscape Studio"],["ana","◔ View Analytics"]].map(q=>`<button class="btn" data-a="${q[0]}">${q[1]}</button>`).join("");
$("#legend").innerHTML=CATS.map(c=>`<span><i style="background:${c[1]}"></i>${c[0]}</span>`).join("")+'<span><i style="background:#35B9C8;height:3px;vertical-align:3px"></i>Irrigation line</span>';
$("#qa").onclick=e=>{const a=e.target.dataset.a;if(a==="new")load(Date.now()%9999,"New Field "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}));if(a==="run"){running?(running=false):run()}};
$("#newsim").onclick=()=>load(Date.now()%9999,"New Simulation");
$("#reports").onclick=()=>show(5);
$("#rt").onclick=e=>{const i=e.target.dataset.v;if(i!=null)load(SIMS[i][1],SIMS[i][0])};
$("#bell").onclick=()=>toast("No new notifications");
$("#menu").onclick=()=>$("#side").classList.toggle("open");
$("#theme").onclick=()=>{const r=document.documentElement,d=r.dataset.theme?r.dataset.theme==="dark":matchMedia("(prefers-color-scheme:dark)").matches;r.dataset.theme=d?"light":"dark"};
addEventListener("resize",size);

// Load Demo Simulation button (Section 15)
const demoBtn=$("#loaddemo");
if(demoBtn){demoBtn.onclick=()=>{
  // Load demo: 8×8 field, mixed soil, central source, demand-based
  const demoCfg={rows:8,cols:8,m0:30,abs:70,pool:3000,flow:120,depth:4,soil:"Loamy",w:80,h:80};
  try{
    Object.assign(Z,AquaEngine.create(demoCfg,rng(42)));Z.mode="demand";Z.rec=[];
    name="Demo Simulation";$("#simname").textContent="Simulation: Demo Simulation";
    // Run a few steps to show water distribution
    for(let i=0;i<8;i++){const r=AquaEngine.step(Z,"demand");if(r.sent!==undefined)(Z.rec=Z.rec||[]).push(Music.snap(Z,r));if(r.done)break}
    zStats();show(1);zSize();zKick();toast("Demo loaded with 8 simulation steps – explore the field, analytics, and soundscape!");
  }catch(e){toast("Error: "+e.message)}
}}
