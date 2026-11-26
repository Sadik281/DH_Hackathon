/* Simulation Reports Page (Section 10 of master.txt) */
$("#pRep").innerHTML=`<div class="card" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><h3 style="margin:0">Simulation Reports</h3><small style="color:var(--mut)">Summary of the most recent simulation run. All values are simulated.</small></div>
<div class="bt" style="margin:0"><button class="btn s" id="repCsv">Export CSV</button><button class="btn s" id="repPdf">Export as Text Report</button></div></div>
<div id="repBody"><div class="empty">Run a simulation in the Field Simulator first.</div></div>`;

function repRender(){
  if(!Z.cells||!Z.step){$("#repBody").innerHTML='<div class="empty">Run a simulation in the Field Simulator first.</div>';return}
  const cs=Z.cells,n=cs.length,avg=cs.reduce((a,k)=>a+k.m,0)/n,lo=cs.reduce((a,k)=>k.m<a.m?k:a),hi=cs.reduce((a,k)=>k.m>a.m?k:a);
  const dfc=cs.reduce((a,k)=>a+def(k),0),exc=cs.reduce((a,k)=>a+Math.max(0,k.m-60),0),eff=Z.sup?Z.abs/Z.sup*100:0;
  const cnt=CATS.map(()=>0);cs.forEach(k=>cnt[cat(k.m)]++);
  const sm=(l,v,s)=>`<div class="card stat"><span>${l}</span><b>${v}</b><em>${s}</em></div>`;

  let stratHtml='';
  if(Z.cfg){
    try{
      const rs=AquaEngine.compare(Z.cfg,7);
      stratHtml=`<div class="card" style="margin-top:16px"><h3>Strategy Comparison</h3><div class="rows"><table><tr><th>Strategy</th><th>Supplied</th><th>Utilization</th><th>Lost</th><th>Avg Moisture</th><th>Under-watered</th></tr>
${rs.map(r=>`<tr><td><b>${r.mode}</b></td><td>${r.supplied.toFixed(0)} L</td><td>${(r.utilization*100).toFixed(0)}%</td><td>${r.lost.toFixed(0)} L</td><td>${r.avgMoisture.toFixed(1)}%</td><td>${r.underWatered}</td></tr>`).join('')}
</table></div></div>`;
    }catch(e){}
  }

  const recText=Z.cfg?`<b>Rows:</b> ${Z.cfg.rows} · <b>Columns:</b> ${Z.cfg.cols} · <b>Soil:</b> ${Z.cfg.soil} · <b>Initial moisture:</b> ${Z.cfg.m0}% · <b>Water supply:</b> ${Z.cfg.pool} L · <b>Flow rate:</b> ${Z.cfg.flow} L/step · <b>Recursive depth:</b> ${Z.cfg.depth}`:'N/A';

  $("#repBody").innerHTML=`
<div class="card" style="margin-top:16px"><h3>Simulation Overview</h3><div class="grid stats" style="margin:0">
${sm('Steps Run',Z.step,'simulation ticks')}${sm('Water Supplied',Z.sup.toFixed(0)+' L','from central source')}${sm('Water Absorbed',Z.abs.toFixed(0)+' L','stored in soil')}${sm('Water Efficiency',eff.toFixed(0)+'%','absorbed ÷ supplied')}</div></div>
<div class="card" style="margin-top:16px"><h3>Field Configuration</h3><p style="font-size:14px">${recText}</p></div>
<div class="card" style="margin-top:16px"><h3>Moisture Distribution</h3>
${CATS.map((c,i)=>`<div class="bar"><span>${c[0]}</span><div><i style="width:${cnt[i]/n*100}%;background:${c[1]}"></i></div><b style="width:90px">${(cnt[i]/n*100).toFixed(0)}% (${cnt[i]})</b></div>`).join('')}</div>
<div class="card" style="margin-top:16px"><h3>Field Health Summary</h3><div class="grid stats" style="margin:0">
${sm('Average moisture',avg.toFixed(1)+'%',n+' zones')}${sm('Lowest moisture',lo.m.toFixed(1)+'%',lo.id)}${sm('Highest moisture',hi.m.toFixed(1)+'%',hi.id)}${sm('Water deficit',dfc.toFixed(0)+' L','to reach all targets')}${sm('Excess water',exc.toFixed(0)+' L','above 60% ceiling')}</div></div>
<div class="card" style="margin-top:16px"><h3>Irrigation Efficiency</h3><div class="grid stats" style="margin:0">
${sm('Total supplied',Z.sup.toFixed(0)+' L','from source')}${sm('Total absorbed',Z.abs.toFixed(0)+' L','by zones')}${sm('Total lost',(Z.sup-Z.abs).toFixed(0)+' L','runoff + transport')}${sm('Remaining supply',Z.pool.toFixed(0)+' L','unused')}</div></div>
${stratHtml}
<div class="card" style="margin-top:16px"><h3>Recommendations</h3><ul style="font-size:14px;padding-left:18px;margin:8px 0">
${dfc>50?'<li>Water deficit is high ('+dfc.toFixed(0)+' L). Consider increasing water supply or flow rate.</li>':'<li>Water deficit is low. The current supply is adequate.</li>'}
${exc>20?'<li>Some zones have excess moisture ('+exc.toFixed(0)+' L above optimal). Consider reducing water or switching to demand-based irrigation.</li>':''}
${eff<60?'<li>Water efficiency is below 60%. Try demand-based irrigation for better targeting.</li>':'<li>Water efficiency is good at '+eff.toFixed(0)+'%.</li>'}
<li>These recommendations are based on the simulated model and should not be taken as agricultural advice.</li>
</ul></div>`;
}

$("#repCsv").onclick=()=>{
  if(!Z.cells||!Z.step)return toast('Run a simulation first');
  const hdr='Zone ID,X,Y,Moisture (%),Target (%),Water Received (L),Absorption Rate,Status';
  const rows=Z.cells.map(k=>[k.id,k.x,k.y,k.m.toFixed(2),k.target.toFixed(2),k.got.toFixed(2),(k.abs*100).toFixed(0),CATS[cat(k.m)][0]].join(','));
  const csv=hdr+'\n'+rows.join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='aquacrop-zones.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);toast('CSV exported');
};

$("#repPdf").onclick=()=>{
  if(!Z.cells||!Z.step)return toast('Run a simulation first');
  const cs=Z.cells,n=cs.length,avg=cs.reduce((a,k)=>a+k.m,0)/n,eff=Z.sup?Z.abs/Z.sup*100:0;
  const cnt=CATS.map(()=>0);cs.forEach(k=>cnt[cat(k.m)]++);
  let txt='AQUACROP SIMULATION REPORT\n'+'='.repeat(40)+'\nGenerated: '+new Date().toLocaleString()+'\n\n';
  txt+='FIELD CONFIGURATION\n'+'-'.repeat(30)+'\n';
  if(Z.cfg)txt+=`Rows: ${Z.cfg.rows}  Columns: ${Z.cfg.cols}  Soil: ${Z.cfg.soil}\nInitial Moisture: ${Z.cfg.m0}%  Supply: ${Z.cfg.pool} L  Flow: ${Z.cfg.flow} L/step  Depth: ${Z.cfg.depth}\n`;
  txt+='\nSIMULATION RESULTS\n'+'-'.repeat(30)+'\n';
  txt+=`Steps: ${Z.step}  Supplied: ${Z.sup.toFixed(0)} L  Absorbed: ${Z.abs.toFixed(0)} L  Lost: ${(Z.sup-Z.abs).toFixed(0)} L  Efficiency: ${eff.toFixed(0)}%\n`;
  txt+=`Average Moisture: ${avg.toFixed(1)}%\n\n`;
  txt+='MOISTURE DISTRIBUTION\n'+'-'.repeat(30)+'\n';
  CATS.forEach((c,i)=>{txt+=`${c[0].padEnd(12)} ${cnt[i]} zones (${(cnt[i]/n*100).toFixed(0)}%)\n`});
  txt+='\nZONE DATA\n'+'-'.repeat(30)+'\n';
  txt+='ID       X  Y  Moisture  Target  Received  Absorption  Status\n';
  cs.forEach(k=>{txt+=`${k.id.padEnd(8)} ${k.x}  ${k.y}  ${k.m.toFixed(1).padStart(7)}%  ${k.target.toFixed(0).padStart(5)}%  ${k.got.toFixed(1).padStart(8)} L  ${(k.abs*100).toFixed(0).padStart(9)}%  ${CATS[cat(k.m)][0]}\n`});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='aquacrop-report.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);toast('Report exported');
};
