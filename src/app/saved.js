/* Saved Simulations Page (Section 11 of master.txt) – uses LocalStorage */
const STORE_KEY='aquacrop_saved';
function savLoad(){try{return JSON.parse(localStorage.getItem(STORE_KEY))||[]}catch(e){return[]}}
function savWrite(arr){try{localStorage.setItem(STORE_KEY,JSON.stringify(arr))}catch(e){toast('Storage error: '+e.message)}}

$("#pSav").innerHTML=`<div class="card" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><h3 style="margin:0">Saved Simulations</h3><small style="color:var(--mut)">Manage your saved irrigation simulations. Stored in your browser's LocalStorage.</small></div>
<button class="btn" id="savCur">Save Current Simulation</button></div>
<div id="savList" style="margin-top:16px"></div>`;

function savRender(){
  const sims=savLoad();
  if(!sims.length){$("#savList").innerHTML='<div class="card"><div class="empty">No saved simulations yet. Run a simulation and press "Save Current Simulation".</div></div>';return}
  $("#savList").innerHTML='<div class="card"><div class="rows"><table><tr><th>Name</th><th>Date</th><th>Field</th><th>Soil</th><th>Steps</th><th>Avg Moisture</th><th></th></tr>'+
    sims.map((s,i)=>`<tr><td><b>${esc(s.name)}</b></td><td>${s.date||'–'}</td><td>${s.cfg?s.cfg.rows+'×'+s.cfg.cols:'–'}</td><td>${s.cfg?s.cfg.soil:'–'}</td><td>${s.step||0}</td><td>${s.avgM?s.avgM.toFixed(1)+'%':'–'}</td>
<td style="white-space:nowrap"><button class="btn s" data-si="${i}" data-sa="load" title="Load this simulation">Load</button> <button class="btn s" data-si="${i}" data-sa="rename" title="Rename">✎</button> <button class="btn s" data-si="${i}" data-sa="dup" title="Duplicate">⧉</button> <button class="btn s" data-si="${i}" data-sa="del" title="Delete" style="color:var(--red)">✕</button></td></tr>`).join('')+'</table></div></div>';
}
function esc(s){const d=document.createElement('div');d.textContent=s;return d.innerHTML}

function savCurrent(){
  if(!Z.cells||!Z.cfg)return toast('Generate a field first');
  const nm=prompt('Simulation name:',name||'Untitled');if(!nm)return;
  const sims=savLoad();
  const avg=Z.cells.reduce((a,k)=>a+k.m,0)/Z.cells.length;
  sims.unshift({name:nm,date:new Date().toLocaleDateString(),cfg:{...Z.cfg},step:Z.step,sup:Z.sup,abs:Z.abs,pool:Z.pool,avgM:avg,
    cellData:Z.cells.map(k=>({m:k.m,m0:k.m0,got:k.got,target:k.target,abs:k.abs})),mode:Z.mode||'demand'});
  savWrite(sims);savRender();toast('Simulation saved as "'+nm+'"');
}

function savAction(idx,action){
  const sims=savLoad();if(idx<0||idx>=sims.length)return;
  if(action==='del'){
    if(!confirm('Delete "'+sims[idx].name+'"?'))return;
    sims.splice(idx,1);savWrite(sims);savRender();toast('Deleted');
  } else if(action==='rename'){
    const nm=prompt('New name:',sims[idx].name);if(!nm)return;
    sims[idx].name=nm;savWrite(sims);savRender();toast('Renamed');
  } else if(action==='dup'){
    const cp=JSON.parse(JSON.stringify(sims[idx]));cp.name+=' (copy)';cp.date=new Date().toLocaleDateString();
    sims.splice(idx+1,0,cp);savWrite(sims);savRender();toast('Duplicated');
  } else if(action==='load'){
    const s=sims[idx];
    if(!s.cfg)return toast('This saved simulation has no field configuration');
    try{
      Object.assign(Z,AquaEngine.create(s.cfg,rng(42)));
      Z.mode=s.mode||'demand';Z.rec=[];
      if(s.cellData&&s.cellData.length===Z.cells.length){
        Z.cells.forEach((k,i)=>{k.m=s.cellData[i].m;k.m0=s.cellData[i].m0;k.d=k.m;k.got=s.cellData[i].got;k.target=s.cellData[i].target;k.abs=s.cellData[i].abs});
      }
      Z.step=s.step||0;Z.sup=s.sup||0;Z.abs=s.abs||0;Z.pool=s.pool!=null?s.pool:Z.cfg.pool;
      name=s.name;$("#simname").textContent='Simulation: '+s.name;
      zStats();zInfo();show(1);zSize();zKick();
      toast('Loaded "'+s.name+'"');
    }catch(e){toast('Failed to load: '+e.message)}
  }
}

$("#savCur").onclick=savCurrent;
$("#savList").onclick=e=>{const b=e.target.closest('button[data-si]');if(b)savAction(+b.dataset.si,b.dataset.sa)};
