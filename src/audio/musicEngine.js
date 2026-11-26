const Music=(()=>{
const PENT=[0,2,4,7,9],clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const semis=n=>Math.floor(n/5)*12+PENT[((n%5)+5)%5],hz=(root,n)=>root*2**(semis(n)/12);
const catOf=m=>m<20?0:m<35?1:m<60?2:m<80?3:4;
const INSTR={pluck:{type:"triangle",dec:.45,lp:3200,part:0,name:"Soft Pluck"},bell:{type:"sine",dec:1.2,lp:7000,part:2.76,name:"Water Bell"},marimba:{type:"sine",dec:.35,lp:5000,part:4,name:"Marimba"},synth:{type:"sawtooth",dec:.6,lp:1400,part:0,name:"Warm Synth"}};
const snap=(f,r)=>({sent:r.sent,flows:f.cells.map(k=>k.flow),m:f.cells.map(k=>k.m)});
/* Recursive walk of the irrigation tree: depth = hops from the source, b = number of branches at the node */
function order(src){const o=[];(function w(k,d){o.push({i:k.i,d,b:k.kids.length});k.kids.forEach(c=>w(c,d+1))})(src,0);return o}
/* Mapping: flow rate -> notes per bar (rhythm); water reaching a zone -> velocity; hops from source -> pitch;
   branches -> chord tones; moisture categories -> sustained pad layers; each simulation step -> one bar. */
function compose(f,rec,o){const cfg=f.cfg,nodes=order(f.src),bar=240/o.bpm,bars=Math.max(1,Math.floor(o.dur/bar)),
div=clamp(Math.round(2+6*Math.log(cfg.flow/5)/Math.log(100)),2,8),ev=[],root=110;let maxD=0,branch=0,layers=0;
for(let b=0;b<bars;b++){const s=rec[Math.min(rec.length-1,Math.floor(b*rec.length/bars))],t0=b*bar,mf=Math.max(...s.flows,1e-6),act=nodes.filter(n=>s.flows[n.i]>.05),q=.4+.6*Math.min(1,s.sent/cfg.flow);
if(act.length)for(let j=0;j<div;j++){const n=act[Math.floor((j+b*.5+o.v*1.7)*act.length/div)%act.length],t=t0+j*bar/div,vel=(.15+.85*s.flows[n.i]/mf)*q,dd=Math.min(n.d,14);maxD=Math.max(maxD,n.d);
ev.push({t,dur:bar/div*1.8,freq:hz(root*2,dd),vel,voice:"lead"});
if(n.b>=2){branch++;for(let h=1;h<Math.min(n.b,4);h++)ev.push({t,dur:bar/div*3,freq:hz(root*2,dd+2*h),vel:vel*.45,voice:"harm"})}}
const cnt=[0,0,0,0,0];s.m.forEach(m=>cnt[catOf(m)]++);cnt.forEach((c,i)=>{const sh=c/s.m.length;if(sh>.02){layers++;ev.push({t:t0,dur:bar*1.05,freq:hz(root/2,i*2),vel:sh,voice:"pad",cat:i})}})}
return{events:ev,duration:bars*bar,meta:{bars,div,maxD,branch,layers,notes:ev.length},opts:o}}
function graph(ctx){const bus=ctx.createGain(),master=ctx.createGain(),dl=ctx.createDelay(1),fb=ctx.createGain(),wet=ctx.createGain(),an=ctx.createAnalyser();
dl.delayTime.value=.28;fb.gain.value=.35;wet.gain.value=.28;an.fftSize=1024;
bus.connect(master);bus.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(master);master.connect(an);an.connect(ctx.destination);return{bus,master,an}}
function tone(ctx,g,type,freq,t,dur,peak,att,lp,det=0){const o=ctx.createOscillator(),e=ctx.createGain(),fl=ctx.createBiquadFilter();
o.type=type;o.frequency.value=freq;o.detune.value=det;fl.type="lowpass";fl.frequency.value=lp;
e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(peak,t+att);e.gain.exponentialRampToValueAtTime(.0001,t+dur);
o.connect(fl);fl.connect(e);e.connect(g.bus);o.start(t);o.stop(t+dur+.05)}
function schedule(ctx,g,events,key,at){const I=INSTR[key]||INSTR.pluck;
for(const e of events){const t=at+e.t;
if(e.voice==="pad"){const lp=500+e.cat*350;tone(ctx,g,"triangle",e.freq,t,e.dur,e.vel*.1,e.dur*.3,lp,-6);tone(ctx,g,"sine",e.freq*2,t,e.dur,e.vel*.04,e.dur*.3,lp,7)}
else{const k=e.voice==="harm"?.6:1,d=Math.min(e.dur,I.dec*(e.voice==="harm"?1.6:1)+.1);
tone(ctx,g,I.type,e.freq,t,d,e.vel*.22*k,.006,I.lp*k);if(I.part)tone(ctx,g,"sine",e.freq*I.part,t,d*.6,e.vel*.06*k,.004,9000)}}}
return{INSTR,snap,order,compose,graph,schedule,catOf}})();
if(typeof module!=="undefined")module.exports=Music;
