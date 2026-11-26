/* Settings Page (Section 3 of master.txt) */
$("#pSet").innerHTML=`<div class="card"><h3 style="margin:0">Settings</h3><small style="color:var(--mut)">Customize your AquaCrop experience.</small></div>
<div class="grid" style="max-width:600px">
<div class="card"><h3>Appearance</h3><div class="ff">
<label>Theme<select id="setTheme"><option value="auto">System default</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
<label>Accent colour<select id="setAccent"><option value="green">Green (default)</option><option value="blue">Aqua Blue</option></select></label>
</div></div>
<div class="card"><h3>Simulation Defaults</h3><div class="ff">
<label>Default soil type<select id="setDSoil"><option>Loamy</option><option>Sandy</option><option>Clay</option></select></label>
<label>Default irrigation strategy<select id="setDStrat"><option value="demand">Demand-based</option><option value="zone">Zone-based</option><option value="uniform">Uniform</option></select></label>
<label>Default recursive depth<input id="setDDepth" type="number" min="1" max="8" value="4"></label>
<label>Default water supply (L)<input id="setDPool" type="number" min="50" max="20000" value="3000"></label>
</div></div>
<div class="card"><h3>Data Management</h3>
<div class="bt"><button class="btn s" id="setClear" style="color:var(--red)">Clear All Saved Simulations</button><button class="btn s" id="setExAll">Export All Saved Data (JSON)</button><button class="btn s" id="setImport">Import Saved Data (JSON)</button></div>
<input type="file" id="setFile" accept=".json" hidden>
</div>
<div class="card"><h3>About</h3><p style="font-size:14px;margin:0"><b>AquaCrop</b> – Intelligent Irrigation Simulator<br>Smarter Water. Healthier Crops.<br><br>Version 1.0.0<br>Built for the Recursive Soundscapes hackathon.<br>All simulation results are for demonstration purposes.</p></div>
</div>`;

(function(){
  const pref=k=>{try{return localStorage.getItem('aq_'+k)}catch(e){return null}};
  const setPref=(k,v)=>{try{localStorage.setItem('aq_'+k,v)}catch(e){}};

  // restore saved prefs
  const th=pref('theme');if(th&&th!=='auto')document.documentElement.dataset.theme=th;
  if(th)$("#setTheme").value=th;
  const ds=pref('dsoil');if(ds)$("#setDSoil").value=ds;
  const dst=pref('dstrat');if(dst)$("#setDStrat").value=dst;
  const dd=pref('ddepth');if(dd)$("#setDDepth").value=dd;
  const dp=pref('dpool');if(dp)$("#setDPool").value=dp;

  $("#setTheme").onchange=e=>{
    const v=e.target.value;setPref('theme',v);
    if(v==='auto')delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme=v;
    toast('Theme set to '+v);
  };
  $("#setAccent").onchange=e=>{
    const v=e.target.value;setPref('accent',v);
    document.documentElement.style.setProperty('--g',v==='blue'?'#35B9C8':'#21865B');
    toast('Accent updated');
  };
  $("#setDSoil").onchange=e=>setPref('dsoil',e.target.value);
  $("#setDStrat").onchange=e=>setPref('dstrat',e.target.value);
  $("#setDDepth").onchange=e=>{const v=Math.max(1,Math.min(8,+e.target.value));e.target.value=v;setPref('ddepth',v)};
  $("#setDPool").onchange=e=>{const v=Math.max(50,Math.min(20000,+e.target.value));e.target.value=v;setPref('dpool',v)};

  $("#setClear").onclick=()=>{if(!confirm('Delete all saved simulations?'))return;try{localStorage.removeItem(STORE_KEY)}catch(e){}toast('Saved simulations cleared')};
  $("#setExAll").onclick=()=>{
    const data={saved:savLoad(),prefs:{theme:pref('theme'),dsoil:pref('dsoil'),dstrat:pref('dstrat'),ddepth:pref('ddepth'),dpool:pref('dpool')}};
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='aquacrop-data.json';document.body.appendChild(a);a.click();a.remove();toast('Data exported');
  };
  $("#setImport").onclick=()=>$("#setFile").click();
  $("#setFile").onchange=e=>{
    const f=e.target.files[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{try{const d=JSON.parse(r.result);if(d.saved)savWrite(d.saved);if(d.prefs){Object.entries(d.prefs).forEach(([k,v])=>{if(v!=null)setPref(k,v)})}toast('Data imported successfully')}catch(er){toast('Invalid file: '+er.message)}};
    r.readAsText(f);e.target.value='';
  };
})();
