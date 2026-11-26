const M={comp:null,ctx:null,g:null,state:"idle",t0:0,raf:0,v:0,vol:.7,url:null,W:0,H:260};
$("#pSd").innerHTML=`<div class="studio"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center"><div><h3 style="margin:0;font-size:18px">Soundscape Studio</h3><small style="color:#8fb0a3">Music composed from the recursive irrigation simulation. Nothing is random or pre-recorded.</small></div><span id="mLive" class="chip"></span></div>
<canvas id="mcv" style="margin-top:14px;cursor:default"></canvas>
<div class="bt"><button class="btn" id="mGen">Generate Music</button><button class="btn" id="mPlay">▶ Play</button><button class="btn s" id="mPause">⏸ Pause</button><button class="btn s" id="mStop">■ Stop</button><button class="btn s" id="mRegen">↻ Regenerate</button><button class="btn s" id="mExp">Export WAV</button></div>
<div class="ff" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-top:10px"><label>Volume<input id="mVol" type="range" min="0" max="100" value="70"></label><label>Tempo: <span id="mBpmL">90</span> BPM<input id="mBpm" type="range" min="60" max="140" value="90"></label><label>Duration: <span id="mDurL">30</span> s<input id="mDur" type="range" min="10" max="120" step="5" value="30"></label><label>Instrument<select id="mIns">${Object.entries(Music.INSTR).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join("")}</select></label></div>
<div id="mMsg" style="font-size:13px;margin-top:10px;color:#8fb0a3;min-height:18px"></div><div class="mm" id="mMeta"></div><audio id="mAud" controls hidden style="width:100%;margin-top:12px"></audio></div>`;
const mSet=(t,err)=>{const e=$("#mMsg");e.style.color=err?"#ff8a85":"#8fb0a3";e.textContent=t};
function mLive(){$("#mLive").textContent=Z.cells?`● Live · ${Z.cells.length} zones · ${Z.rec&&Z.rec.length?Z.rec.length+" simulation steps recorded":"no steps run yet"} · ${Z.mode||"demand"} strategy`:"No field loaded"}
function mGenerate(){if(!Z.cells)return mSet("Generate a field in the Field Simulator first.",1);
let f=Z,rec=Z.rec&&Z.rec.length?Z.rec:null,src="the steps you ran in the Field Simulator";
if(!rec){f=structuredClone(Z);f.cells.forEach(k=>{k.m=k.m0;k.got=0;k.flow=0});f.pool=f.cfg.pool;f.step=0;rec=[];for(let i=0;i<16;i++){const r=AquaEngine.step(f,f.mode);if(r.sent!==undefined)rec.push(Music.snap(f,r));if(r.done)break}src="a fresh run of the current field (no steps recorded yet)"}
if(!rec.length)return mSet("The simulation moved no water, so there is nothing to sonify. Raise recursive depth or supply.",1);
M.comp=Music.compose(f,rec,{bpm:+$("#mBpm").value,dur:+$("#mDur").value,instr:$("#mIns").value,v:M.v});const c=M.comp,m=c.meta;
$("#mMeta").innerHTML=[["Rhythm",m.div+" notes/bar","from flow "+f.cfg.flow+" L/step"],["Structure",m.bars+" bars","from "+rec.length+" simulation steps"],["Pitch",m.maxD+" hops deep","deeper zone = higher note"],["Harmony",m.branch+" chords","from network branching"],["Ambient",m.layers+" pad layers","from moisture distribution"],["Length",c.duration.toFixed(1)+" s",m.notes+" events"]].map(a=>`<div>${a[0]}<b>${a[1]}</b>${a[2]}</div>`).join("");
mSet("Composed from "+src+".");mLive();mDraw()}
function mPlay(){if(!M.comp){mGenerate();if(!M.comp)return}
if(M.state==="playing")return;if(M.state==="paused"){M.ctx.resume();M.state="playing";mSet("Playing…");return mLoop()}
const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return mSet("Web Audio is not supported in this browser.",1);
M.ctx=new AC();M.ctx.resume();M.g=Music.graph(M.ctx);M.g.master.gain.value=M.vol;M.t0=M.ctx.currentTime+.1;Music.schedule(M.ctx,M.g,M.comp.events,M.comp.opts.instr,M.t0);M.state="playing";mSet("Playing…");mLoop()}
function mPause(){if(M.state!=="playing")return;M.ctx.suspend();M.state="paused";mSet("Paused");mDraw()}
function mStop(){cancelAnimationFrame(M.raf);M.raf=0;if(M.ctx){const c=M.ctx,g=M.g;try{g.master.gain.setTargetAtTime(0,c.currentTime,.03)}catch(e){}setTimeout(()=>c.close().catch(()=>{}),200);M.ctx=null;M.g=null}M.state="idle";mDraw();mSet("Stopped")}
function mLoop(){cancelAnimationFrame(M.raf);const f=()=>{mDraw();if(M.state==="playing"&&M.ctx){if(M.ctx.currentTime-M.t0>M.comp.duration+1.5){mStop();mSet("Finished");return}M.raf=requestAnimationFrame(f)}};f()}
function mDraw(){if($("#pSd").hidden)return;const cv=$("#mcv"),d=devicePixelRatio||1,W=cv.parentElement.clientWidth-36;if(W<=0)return;
if(cv.width!==Math.round(W*d)){M.W=W;cv.width=W*d;cv.height=M.H*d;cv.style.height=M.H+"px"}
const x=cv.getContext("2d"),H=M.H,rh=H*.62,c=M.comp;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#0f2a24");gr.addColorStop(1,"#0b1412");x.fillStyle=gr;x.fillRect(0,0,W,H);
if(!c){x.fillStyle="#8fb0a3";x.font="600 14px Manrope";x.textAlign="center";x.fillText("Press Generate Music to compose from the simulation",W/2,H/2);return}
const X=t=>t/c.duration*W,Y=f=>rh-6-Math.max(0,Math.log(f/100)/Math.log(16))*(rh-14);
c.events.forEach(e=>{if(e.voice==="pad"){x.fillStyle=CATS[e.cat][1];x.globalAlpha=.35;x.fillRect(X(e.t),Y(e.freq),Math.max(2,X(e.dur)),6)}else{x.fillStyle=e.voice==="lead"?"#35B9C8":"#21865B";x.globalAlpha=.35+.65*Math.min(1,e.vel);x.fillRect(X(e.t),Y(e.freq),Math.max(2,Math.min(X(e.dur),24)),4)}});x.globalAlpha=1;
if(M.ctx&&M.state!=="idle"){const px=X(Math.min(c.duration,Math.max(0,M.ctx.currentTime-M.t0)));x.fillStyle="#fff";x.fillRect(px,0,2,rh)}
const mid=rh+(H-rh)/2,an=M.g&&M.g.an;x.strokeStyle="#35B9C8";x.lineWidth=1.5;x.beginPath();
if(an&&M.state==="playing"){const f=new Uint8Array(an.frequencyBinCount),t=new Uint8Array(an.fftSize);an.getByteFrequencyData(f);an.getByteTimeDomainData(t);x.fillStyle="#21865B";x.globalAlpha=.35;for(let i=0;i<64;i++){const h=f[i]/255*(H-rh-8);x.fillRect(i*W/64,H-4-h,W/64-2,h)}x.globalAlpha=1;
for(let i=0;i<t.length;i++){const px=i*W/t.length,py=mid+(t[i]-128)/128*(H-rh)/2;i?x.lineTo(px,py):x.moveTo(px,py)}}else{x.moveTo(0,mid);x.lineTo(W,mid)}x.stroke()}
async function mExport(){if(!M.comp){mGenerate();if(!M.comp)return}const b=$("#mExp");b.disabled=true;mSet("Rendering audio offline…");
try{const bytes=await AudioExport.render(M.comp,M.vol),au=$("#mAud");if(M.url)URL.revokeObjectURL(M.url);M.url=URL.createObjectURL(new Blob([bytes],{type:"audio/wav"}));au.src=M.url;au.hidden=false;
const how=await AudioExport.save(bytes);mSet(how==="zip"?"Exported aquacrop-soundscape.zip containing the WAV file.":"Exported aquacrop-soundscape.wav. If no download started, save it from the player below.");toast("WAV exported")}
catch(e){mSet(e&&e.code==="declined"?"Export cancelled.":"Export failed: "+(e&&e.message||e),1)}b.disabled=false}
function mInit(){mLive();mDraw()}
$("#mGen").onclick=()=>{M.v=0;mStop();mGenerate()};$("#mRegen").onclick=()=>{const was=M.state==="playing";mStop();M.v++;mGenerate();if(was)mPlay()};
$("#mPlay").onclick=mPlay;$("#mPause").onclick=mPause;$("#mStop").onclick=mStop;$("#mExp").onclick=mExport;
$("#mVol").oninput=e=>{M.vol=e.target.value/100;if(M.g)M.g.master.gain.setTargetAtTime(M.vol,M.ctx.currentTime,.02)};
[["mBpm","mBpmL"],["mDur","mDurL"],["mIns"]].forEach(([i,l])=>$("#"+i).oninput=()=>{if(l)$("#"+l).textContent=$("#"+i).value;if(M.comp)mSet("Settings changed – press Regenerate to apply.")});
addEventListener("resize",()=>{zSize();mDraw()});
$("#qa").addEventListener("click",e=>{if(e.target.dataset.a==="new")show(1);if(e.target.dataset.a==="ana")show(2);if(e.target.dataset.a==="snd")show(4)});
