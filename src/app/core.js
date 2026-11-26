const $=s=>document.querySelector(s),N=8,CELL=25;
const CATS=[["Very Dry","#D9534F",20],["Dry","#F08A3C",35],["Optimal","#21865B",60],["Wet","#35B9C8",80],["Excess","#16508f",101]];
const cat=m=>CATS.findIndex(c=>m<c[2]);
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
