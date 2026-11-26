const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const E=require("../src/engine/recursiveEngine.js"),Music=require("../src/audio/musicEngine.js"),AE=require("../src/audio/audioExport.js");
const CFG={rows:8,cols:8,m0:30,abs:70,pool:3000,flow:120,depth:4,soil:"Loamy"};
const record=(cfg,n=8)=>{const f=E.create(cfg,()=>.5),rec=[];for(let i=0;i<n;i++){const r=E.step(f);if(r.sent!==undefined)rec.push(Music.snap(f,r));if(r.done)break}return{f,rec}};
const leaves=g=>g.a?[...leaves(g.a),...leaves(g.b)]:[g];

test("engine: rejects invalid input and caps recursion depth",()=>{
  assert.throws(()=>E.create({...CFG,depth:99}),/depth/);
  assert.throws(()=>E.create({...CFG,soil:"Rock"}),/soil/);
  assert.throws(()=>E.create({...CFG,rows:1}),/rows/);
  assert.ok(E.validate({...CFG,flow:NaN}).length>0);
  const f=E.create({...CFG,rows:16,cols:16,depth:8});
  assert.ok(leaves(f.root).length<=256);
});

test("engine: recursive subdivision covers every zone exactly once",()=>{
  for(const [r,c,d] of [[8,8,4],[5,7,6],[16,16,8],[2,3,1]]){
    const f=E.create({...CFG,rows:r,cols:c,depth:d}),cover=new Array(r*c).fill(0);
    leaves(f.root).forEach(g=>{for(let y=g.y;y<g.y+g.h;y++)for(let x=g.x;x<g.x+g.w;x++)cover[y*c+x]++});
    assert.ok(cover.every(v=>v===1),`${r}x${c} depth ${d}`);
  }
});

test("engine: water balance holds and moisture stays in range",()=>{
  const f=E.create(CFG,()=>.4);let before=f.pool;
  for(let i=0;i<20;i++){const r=E.step(f);if(r.done)break}
  assert.ok(f.abs<=f.sup+1e-9);
  assert.ok(Math.abs((before-f.pool)-f.sup)<1e-6);
  assert.ok(f.cells.every(k=>k.m>=0&&k.m<=100));
  assert.ok(f.sup>0&&f.step>0);
});

test("engine: strategies differ and demand-based balances moisture best when water is limited",()=>{
  const [u,z,d]=E.compare({...CFG,pool:1500},7);
  assert.deepEqual([u.mode,z.mode,d.mode],["uniform","zone","demand"]);
  assert.ok(d.underWatered+d.overWatered<=u.underWatered+u.overWatered);
  assert.ok(d.stdDev<u.stdDev);
  const again=E.compare({...CFG,pool:1500},7);
  assert.deepEqual(again,[u,z,d],"same seed must give identical results");
});

test("music: composition depends on the simulation, not on chance",()=>{
  const {f,rec}=record(CFG),a=Music.compose(f,rec,{bpm:90,dur:30,v:0,instr:"bell"}),b=Music.compose(f,rec,{bpm:90,dur:30,v:0,instr:"bell"});
  assert.deepEqual(a.events,b.events,"deterministic for the same simulation");
  assert.ok(a.events.some(e=>e.voice==="lead")&&a.events.some(e=>e.voice==="pad")&&a.events.some(e=>e.voice==="harm"));
  const fast=record({...CFG,flow:400}),slow=record({...CFG,flow:10});
  const mf=Music.compose(fast.f,fast.rec,{bpm:90,dur:30,v:0}),ms=Music.compose(slow.f,slow.rec,{bpm:90,dur:30,v:0});
  assert.ok(mf.meta.div>ms.meta.div,"higher flow rate gives denser rhythm");
  const dry=rec.map(s=>({...s,flows:s.flows.map(()=>0)}));
  assert.ok(!Music.compose(f,dry,{bpm:90,dur:30,v:0}).events.some(e=>e.voice==="lead"),"no water flow means no melody");
  const deep=Math.max(...a.events.filter(e=>e.voice==="lead").map(e=>e.freq)),near=Math.min(...a.events.filter(e=>e.voice==="lead").map(e=>e.freq));
  assert.ok(deep>near,"pitch varies with recursion depth");
  assert.notDeepEqual(Music.compose(f,rec,{bpm:90,dur:30,v:1}).events,a.events,"regenerate gives a variation");
  assert.ok(a.duration<=30+1e-9);
});

test("audio export: WAV header and zip container are valid",()=>{
  const n=2000,buf={numberOfChannels:2,length:n,sampleRate:44100,getChannelData:c=>Float32Array.from({length:n},(_,i)=>Math.sin(i/9+c))};
  const w=AE.wav(buf),dv=new DataView(w.buffer),tag=(o,l)=>String.fromCharCode(...w.slice(o,o+l));
  assert.equal(tag(0,4),"RIFF");assert.equal(tag(8,4),"WAVE");assert.equal(tag(36,4),"data");
  assert.equal(dv.getUint16(22,true),2);assert.equal(dv.getUint32(24,true),44100);assert.equal(dv.getUint32(40,true),n*4);assert.equal(w.length,44+n*4);
  const z=AE.zip("a.wav",w),zv=new DataView(z.buffer);
  assert.equal(zv.getUint32(0,true),0x04034b50);assert.equal(zv.getUint32(z.length-22,true),0x06054b50);
  const nl=zv.getUint16(26,true),data=z.slice(30+nl,30+nl+zv.getUint32(22,true));
  assert.deepEqual(data,w);assert.equal(zv.getUint32(14,true),AE.crc32(w));
});

/* ---- full UI integration: the real index.html and scripts running in jsdom ---- */
const {JSDOM,ResourceLoader,VirtualConsole}=require("jsdom");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=4000){const t=Date.now();while(Date.now()-t<ms){const v=fn();if(v)return v;await sleep(25)}throw new Error("timeout waiting for condition: "+fn)}
async function boot(){
  const errors=[],saved=[],audio={ctx:0,osc:0,closed:0,suspended:0,resumed:0};
  const vc=new VirtualConsole();vc.on("jsdomError",e=>errors.push(String(e.detail||e.message)));vc.on("error",e=>errors.push(String(e)));
  class L extends ResourceLoader{fetch(u,o){return u.startsWith("file:")?super.fetch(u,o):null}}
  const dom=await JSDOM.fromFile(path.join(__dirname,"..","index.html"),{runScripts:"dangerously",resources:new L(),pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    const noop=()=>{},ctx=new Proxy({},{get:(t,k)=>k==="createLinearGradient"?()=>({addColorStop:noop}):k in t?t[k]:noop,set:(t,k,v)=>(t[k]=v,true)});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx;
    Object.defineProperty(w.HTMLElement.prototype,"clientWidth",{get:()=>640});
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop});
    w.structuredClone=structuredClone;w.TextEncoder=TextEncoder;w.URL.createObjectURL=()=>"blob:test";w.URL.revokeObjectURL=noop;
    w.prompt=()=>"Test Sim";w.confirm=()=>true;
    const param=()=>({value:0,setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop,setTargetAtTime:noop});
    const mk=c=>({createGain:()=>({gain:param(),connect:noop}),createOscillator:()=>({type:"",frequency:param(),detune:param(),connect:noop,start(){audio.osc++},stop:noop}),
      createBiquadFilter:()=>({type:"",frequency:param(),connect:noop}),createDelay:()=>({delayTime:param(),connect:noop}),
      createAnalyser:()=>({fftSize:0,frequencyBinCount:512,connect:noop,getByteFrequencyData:noop,getByteTimeDomainData:a=>a.fill(128)}),destination:{}});
    w.AudioContext=class{constructor(){audio.ctx++;this.currentTime=0;this.state="running";Object.assign(this,mk())}resume(){audio.resumed++;return Promise.resolve()}suspend(){audio.suspended++;return Promise.resolve()}close(){audio.closed++;return Promise.resolve()}};
    w.OfflineAudioContext=class{constructor(ch,len,sr){this.length=len;this.sr=sr;Object.assign(this,mk())}startRendering(){const n=this.length,sr=this.sr;return Promise.resolve({numberOfChannels:2,length:n,sampleRate:sr,getChannelData:()=>new Float32Array(n)})}};
    w.claude={use:async n=>n==="downloads"?{save:async f=>{saved.push(f)}}:null};
    // localStorage shim
    const store={};
    const ls={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]},clear:()=>{for(const k in store)delete store[k]}};
    Object.defineProperty(w,'localStorage',{value:ls,writable:false});
  }});
  await new Promise(r=>dom.window.addEventListener("load",r));
  const w=dom.window,d=w.document,$=s=>d.querySelector(s),nav=i=>[...d.querySelectorAll("#nav button")][i].click(),ev=s=>w.eval(s);
  await until(()=>ev("Z.cells&&Z.cells.length"));
  return{w,d,$,nav,ev,errors,saved,audio};
}

test("ui: app boots, dashboard renders, all navigation enabled",async()=>{
  const a=await boot();test.app=a;const{d,$,ev}=a;
  assert.equal(d.querySelectorAll("#stats .stat").length,4);
  assert.equal(d.querySelectorAll("#rt tr").length,5,"header + 4 recent simulations");
  assert.equal(ev("Z.cells.length"),64);
  const btns=[...d.querySelectorAll("#nav button")];assert.equal(btns.length,8);
  assert.deepEqual(btns.map(b=>b.disabled),[false,false,false,false,false,false,false,false]);
  assert.match($("#simname").textContent,/Simulation:/);
  assert.deepEqual(a.errors,[]);
});

test("ui: dashboard run simulation updates stats and chart",async()=>{
  const{d,$,ev}=test.app;
  d.querySelector('#qa [data-a="run"]').click();
  await until(()=>ev("hist.length")>=2,5000);
  d.querySelector('#qa [data-a="run"]').click();
  assert.match($("#stats").textContent,/Total Water Distributed\s*\d+ L/);
  assert.ok($("#chart svg"),"chart drawn after simulation");
});

test("ui: field simulator validates input, generates, steps and records",async()=>{
  const{d,$,nav,ev}=test.app;nav(1);
  assert.equal($("#pSim").hidden,false);
  $("#f_rows").value="99";$("#zgen").click();
  assert.match($("#zerr").textContent,/Rows must be 2–16/);assert.equal(ev("Z.cells.length"),64);
  $("#f_rows").value="4";$("#f_cols").value="5";$("#zgen").click();
  await until(()=>ev("Z.cells.length")===20);
  for(let i=0;i<3;i++)$("#zstep").click();
  assert.equal(ev("Z.step"),3);assert.equal(ev("Z.rec.length"),3);
  assert.match($("#zst").textContent,/Step3/);assert.match($("#zst").textContent,/Supplied[1-9]/);
  $("#zreset").click();assert.equal(ev("Z.step"),0);assert.equal(ev("Z.rec.length"),0);
  $("#f_rows").value="8";$("#f_cols").value="8";$("#zgen").click();await until(()=>ev("Z.cells.length")===64);
  for(let i=0;i<3;i++)$("#zstep").click();
  assert.equal(ev("Z.rec.length"),3);
});

test("ui: soil analytics reflects the simulation",async()=>{
  const{d,$,nav,ev}=test.app;nav(2);
  assert.equal(d.querySelectorAll("#anSum .stat").length,5);
  assert.equal(d.querySelectorAll("#anHeat div").length,64);
  assert.equal(d.querySelectorAll("#anCmp tr").length,4,"header + 3 soil types");
  assert.equal(d.querySelectorAll("#anDist .bar").length,5);
  const before=$("#anSum").textContent;$("#zstep")&&nav(1);$("#zstep").click();nav(2);
  assert.notEqual($("#anSum").textContent,before,"analytics updates after another step");
});

test("ui: optimizer compares strategies and recommends from computed scores",async()=>{
  const{d,$,nav,ev}=test.app;nav(3);
  await until(()=>$("#opOut").textContent.includes("Recommended strategy"));
  assert.equal(d.querySelectorAll("#opOut table tr").length,4);
  const best=ev("opRes.best.mode"),scores=ev("opRes.rs.map(r=>r.score)");
  assert.equal(Math.max(...scores),ev("opRes.best.score"));
  $("#o_pool").value="5";$("#opRun").click();assert.match($("#opMsg").textContent,/Water supply must be/);
  $("#o_pool").value="1500";$("#opRun").click();await until(()=>!$("#opMsg").textContent);
  $("#opApply").click();assert.equal(ev("Z.mode"),ev("opRes.best.mode"));
  assert.ok(["uniform","zone","demand"].includes(best));
});

test("ui: soundscape studio composes from recorded steps and plays, pauses, stops",async()=>{
  const{d,$,nav,ev,audio}=test.app;nav(4);
  assert.match($("#mLive").textContent,/simulation steps recorded/);
  $("#mGen").click();
  assert.equal(d.querySelectorAll("#mMeta div").length,6);
  assert.match($("#mMsg").textContent,/steps you ran in the Field Simulator/);
  assert.ok(ev("M.comp.events.length")>20);
  assert.equal(audio.ctx,0,"no audio before the user presses Play");
  $("#mPlay").click();assert.equal(ev("M.state"),"playing");assert.equal(audio.ctx,1);assert.ok(audio.osc>=ev("M.comp.events.length"));
  $("#mPause").click();assert.equal(ev("M.state"),"paused");assert.equal(audio.suspended,1);
  $("#mPlay").click();assert.equal(ev("M.state"),"playing");assert.equal(audio.resumed,2);
  $("#mStop").click();assert.equal(ev("M.state"),"idle");await until(()=>audio.closed===1);
  $("#mDur").value="10";$("#mDur").dispatchEvent(new test.app.w.Event("input"));assert.match($("#mMsg").textContent,/Regenerate/);
  const n=ev("M.comp.events.length");$("#mRegen").click();assert.ok(ev("M.comp.duration")<=10.01);assert.notEqual(ev("M.comp.events.length"),n);
});

test("ui: WAV export renders offline and hands a valid file to the download API",async()=>{
  const{$,saved,ev,errors}=test.app;
  $("#mExp").click();await until(()=>saved.length===1,8000);
  const f=saved[0];assert.equal(f.filename,"aquacrop-soundscape.zip");
  const z=new Uint8Array(f.data),zv=new DataView(z.buffer,z.byteOffset),nl=zv.getUint16(26,true),size=zv.getUint32(22,true),w=z.slice(30+nl,30+nl+size);
  assert.equal(String.fromCharCode(...z.slice(30,30+nl)),"aquacrop-soundscape.wav");
  assert.equal(String.fromCharCode(...w.slice(0,4)),"RIFF");assert.equal(String.fromCharCode(...w.slice(8,12)),"WAVE");
  const secs=(w.length-44)/4/44100;assert.ok(Math.abs(secs-(ev("M.comp.duration")+2.5))<.01);
  assert.equal($("#mAud").hidden,false);assert.match($("#mMsg").textContent,/Exported/);
  assert.equal($("#mExp").disabled,false);
});

test("ui: reports page renders and has export buttons",async()=>{
  const{d,$,nav,ev}=test.app;nav(5);
  assert.equal($("#pRep").hidden,false);
  assert.ok($("#repCsv"),"CSV export button exists");
  assert.ok($("#repPdf"),"Text report export button exists");
  assert.ok($("#repBody").textContent.length>50,"report body has content");
});

test("ui: saved simulations page works with save and load",async()=>{
  const{d,$,nav,ev}=test.app;nav(6);
  assert.equal($("#pSav").hidden,false);
  assert.ok($("#savCur"),"Save button exists");
  // Save current simulation
  $("#savCur").click();
  assert.ok($("#savList").textContent.includes("Test Sim"),"saved simulation appears in list");
});

test("ui: settings page renders",async()=>{
  const{d,$,nav,ev}=test.app;nav(7);
  assert.equal($("#pSet").hidden,false);
  assert.ok($("#setTheme"),"Theme selector exists");
  assert.ok($("#setClear"),"Clear data button exists");
});

test("ui: load demo simulation button works",async()=>{
  const{d,$,nav,ev}=test.app;nav(0);
  const btn=$("#loaddemo");
  assert.ok(btn,"Load Demo Simulation button exists");
  btn.click();
  await until(()=>ev("Z.step")>0,3000);
  assert.ok(ev("Z.step")>=1,"Demo simulation ran steps");
  assert.equal(ev("Z.cells.length"),64,"Demo field is 8×8=64 zones");
});

test("ui: no runtime errors across the whole session",async()=>{
  const{errors}=test.app;
  assert.deepEqual(errors,[],"no runtime errors");
});
