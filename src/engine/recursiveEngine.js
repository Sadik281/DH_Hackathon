const AquaEngine=(()=>{
const MAX_DEPTH=8,MAX_SIDE=16,HOP_LOSS=.04,D4=[[1,0],[-1,0],[0,1],[0,-1]];
const SOIL={Sandy:{a:1.3,e:.6},Loamy:{a:1,e:.35},Clay:{a:.6,e:.2}};
const clamp=(v,a=0,b=100)=>Math.min(b,Math.max(a,v)),deficit=k=>Math.max(0,k.target-k.m);
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* Simplified model (not scientifically validated): 1 L raises a zone's moisture by 1 %.
   Water reaching a zone h hops from the source = allocated*(1-HOP_LOSS)^h. The zone absorbs
   min(that*absorption, 100-moisture); the rest is runoff. Each step moisture drops by soil.e*0.6 (evaporation). */
function validate(c){const e=[],n=(k,lo,hi)=>{if(!Number.isFinite(c[k])||c[k]<lo||c[k]>hi)e.push(k+" must be "+lo+"–"+hi)};
n("rows",2,MAX_SIDE);n("cols",2,MAX_SIDE);n("m0",0,100);n("abs",10,100);n("pool",50,20000);n("flow",5,500);n("depth",1,MAX_DEPTH);if(!SOIL[c.soil])e.push("unknown soil type");return e}
function subdivide(x,y,w,h,d){if(d<=0||d>MAX_DEPTH||(w<2&&h<2))return{x,y,w,h};
if(w>=h&&w>=2){const k=w>>1;return{x,y,w,h,a:subdivide(x,y,k,h,d-1),b:subdivide(x+k,y,w-k,h,d-1)}}
const k=h>>1;return{x,y,w,h,a:subdivide(x,y,w,k,d-1),b:subdivide(x,y+k,w,h-k,d-1)}}
function create(cfg,rand=seeded(1)){const err=validate(cfg);if(err.length)throw new Error(err.join(", "));
const{rows,cols}=cfg,s=SOIL[cfg.soil],cells=[];
for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const m=clamp(cfg.m0+(rand()-.5)*30);cells.push({i:y*cols+x,id:"Z"+(y*cols+x+1),x,y,m,m0:m,d:m,target:45+rand()*15,got:0,abs:clamp(cfg.abs/100*s.a*(.85+rand()*.3),.05,1),kids:[],flow:0})}
const src=cells[(rows>>1)*cols+(cols>>1)],seen=new Set([src.i]),q=[src];
while(q.length){const a=q.shift();for(const[dx,dy]of D4){const nx=a.x+dx,ny=a.y+dy;if(nx<0||ny<0||nx>=cols||ny>=rows)continue;const b=cells[ny*cols+nx];if(seen.has(b.i))continue;seen.add(b.i);b.parent=a;a.kids.push(b);q.push(b)}}
return{cfg,rows,cols,cells,src,root:subdivide(0,0,cols,rows,cfg.depth),pool:cfg.pool,step:0,sup:0,abs:0}}
const cellsIn=(f,g)=>{const o=[];for(let y=g.y;y<g.y+g.h;y++)for(let x=g.x;x<g.x+g.w;x++)o.push(f.cells[y*f.cols+x]);return o};
const weight=(f,g,mode)=>mode==="uniform"?g.w*g.h:cellsIn(f,g).reduce((a,k)=>a+deficit(k),0);
/* B: recursive water distribution (uniform: equal per zone; zone: by regional need, even inside a region; demand: by each zone's deficit) - a region's water is split between its halves by weight; unused water passes to the sibling */
function allocate(f,g,w,al,mode,depth=0){if(w<=0||depth>MAX_DEPTH+1)return 0;
if(!g.a){const cs=cellsIn(f,g),dem=cs.reduce((a,k)=>a+deficit(k),0),wt=cs.map(k=>mode==="demand"?deficit(k):1),t=wt.reduce((a,b)=>a+b,0);if(mode!=="uniform"&&dem<=0)return 0;const u=mode==="uniform"?w:Math.min(w,dem);cs.forEach((k,i)=>al[k.i]=u*wt[i]/t);return u}
const wa=weight(f,g.a,mode),wb=weight(f,g.b,mode);if(wa+wb<=0)return 0;
const ua=allocate(f,g.a,w*wa/(wa+wb),al,mode,depth+1);return ua+allocate(f,g.b,w-ua,al,mode,depth+1)}
/* C: recursive network traversal - walks the irrigation tree from the source, delivering water and recording flow per edge */
function traverse(k,d,maxH,al,ctx){if(d>maxH)return 0;const a=al[k.i],got=Math.min(a*(1-HOP_LOSS)**d*k.abs,100-k.m);
k.m+=got;k.got+=got;ctx.absorbed+=got;let s=a;for(const c of k.kids)s+=traverse(c,d+1,maxH,al,ctx);k.flow=s;return s}
function step(f,mode="demand"){if(f.pool<.5)return{done:true,message:"Water supply exhausted – press Reset"};
const w=Math.min(f.cfg.flow,f.pool),al=new Float64Array(f.cells.length),ctx={absorbed:0};f.cells.forEach(k=>k.flow=0);
const used=allocate(f,f.root,w,al,mode),sent=traverse(f.src,0,f.cfg.depth*2,al,ctx),ev=SOIL[f.cfg.soil].e*.6;
f.cells.forEach(k=>k.m=Math.max(0,k.m-ev));f.pool-=sent;f.sup+=sent;f.abs+=ctx.absorbed;f.step++;
if(used<.5)return{done:true,message:"All zones reached their target"};
if(sent<.5)return{done:true,message:"No zone within reach of the network – raise recursive depth"};
return{done:false,sent,absorbed:ctx.absorbed}}
function run(cfg,mode="demand",seed=1,maxSteps=60){const f=create(cfg,seeded(seed));let r;for(let i=0;i<maxSteps&&!(r=step(f,mode)).done;i++);
const n=f.cells.length,av=f.cells.reduce((a,k)=>a+k.m,0)/n;return{mode,stdDev:Math.sqrt(f.cells.reduce((a,k)=>a+(k.m-av)**2,0)/n),steps:f.step,supplied:f.sup,absorbed:f.abs,lost:f.sup-f.abs,utilization:f.sup?f.abs/f.sup:0,
avgMoisture:f.cells.reduce((a,k)=>a+k.m,0)/n,underWatered:f.cells.filter(k=>k.m<35).length,overWatered:f.cells.filter(k=>k.m>=80).length}}
const compare=(cfg,seed=1,maxSteps=60)=>["uniform","zone","demand"].map(m=>run(cfg,m,seed,maxSteps));
return{SOIL,MAX_DEPTH,validate,create,subdivide,allocate,traverse,step,run,compare,deficit}})();
if(typeof module!=="undefined")module.exports=AquaEngine;
