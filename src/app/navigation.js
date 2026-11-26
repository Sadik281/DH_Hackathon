const PAGES=["pDash","pSim","pAn","pOp","pSd","pRep","pSav","pSet"];
function show(p){Z.running=false;PAGES.forEach((id,i)=>{const el=$("#"+id);if(el)el.hidden=i!==p});document.querySelectorAll("#nav button").forEach((b,i)=>b.classList.toggle("on",i===p));$("#side").classList.remove("open");if(p===1){zSize();zKick()}else if(p===2)anRender();else if(p===3)opInit();else if(p===4)mInit();else if(p===5)repRender();else if(p===6)savRender();else if(p===0)size()}
$("#nav").onclick=e=>{const b=e.target.closest("button");if(b&&!b.disabled)show(+b.dataset.p)};
