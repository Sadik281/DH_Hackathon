const AudioExport=(()=>{
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function wav(buf){const ch=buf.numberOfChannels,n=buf.length,sr=buf.sampleRate,v=new DataView(new ArrayBuffer(44+n*ch*2)),s=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
s(0,"RIFF");v.setUint32(4,36+n*ch*2,true);s(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);s(36,"data");v.setUint32(40,n*ch*2,true);
const d=[];for(let c=0;c<ch;c++)d.push(buf.getChannelData(c));let p=44;for(let i=0;i<n;i++)for(let c=0;c<ch;c++){v.setInt16(p,Math.round(clamp(d[c][i],-1,1)*32767),true);p+=2}return new Uint8Array(v.buffer)}
function crc32(u){const t=crc32.t||(crc32.t=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;return c>>>0}));let r=-1;for(const b of u)r=t[(r^b)&255]^r>>>8;return(r^-1)>>>0}
function zip(name,data){const nb=new TextEncoder().encode(name),crc=crc32(data),L=30+nb.length,C=46+nb.length,out=new Uint8Array(L+data.length+C+22),v=new DataView(out.buffer),D=23930;
v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,D,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,nb.length,true);out.set(nb,30);out.set(data,L);
let p=L+data.length;v.setUint32(p,0x02014b50,true);v.setUint16(p+4,20,true);v.setUint16(p+6,20,true);v.setUint16(p+14,D,true);v.setUint32(p+16,crc,true);v.setUint32(p+20,data.length,true);v.setUint32(p+24,data.length,true);v.setUint16(p+28,nb.length,true);v.setUint32(p+42,0,true);out.set(nb,p+46);
const e=p+C;v.setUint32(e,0x06054b50,true);v.setUint16(e+8,1,true);v.setUint16(e+10,1,true);v.setUint32(e+12,C,true);v.setUint32(e+16,L+data.length,true);return out}
async function render(comp,vol,sr=44100){const oc=new OfflineAudioContext(2,Math.ceil((comp.duration+2.5)*sr),sr),g=Music.graph(oc);g.master.gain.value=vol;Music.schedule(oc,g,comp.events,comp.opts.instr,.05);return wav(await oc.startRendering())}
async function save(bytes,base="aquacrop-soundscape"){const dl=await(window.claude&&window.claude.use?window.claude.use("downloads"):null);
if(dl){await dl.save({filename:base+".zip",data:zip(base+".wav",bytes)});return"zip"}
const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([bytes],{type:"audio/wav"}));a.download=base+".wav";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return"wav"}
return{wav,zip,crc32,render,save}})();
if(typeof module!=="undefined")module.exports=AudioExport;
