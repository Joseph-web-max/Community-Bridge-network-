/* CommunityBridge 3.0 operational intelligence and enterprise modules.
 * The module reads the existing authenticated CommunityBridge API context;
 * secrets are never exposed here and all tenant access remains protected by RLS.
 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api = () => window.CommunityBridge || null;
  const ctx = () => api()?.getCloudContext?.() || null;
  const canWrite = c => !!(c?.client && c?.org?.id && ['admin','editor'].includes(c.role));
  const toast = (m, type='') => window.toast ? window.toast(m,type) : alert(m);
  let resources = [], projects = [], slas = [], incidents = [], situationMap = null, situationMarkers = [];
  const RESOURCE_STATES = ['available','limited','deployed','unavailable','maintenance'];

  function setNote(id, message, cls='blue') {
    const el=$(id); if(el) el.innerHTML=`<div class="notice ${cls}">${esc(message)}</div>`;
  }
  function metric(label,value,note,cls='') {
    return `<div class="card metric-card"><div class="statlabel">${esc(label)}</div><div class="statvalue ${cls}">${esc(value)}</div><div class="statnote">${esc(note)}</div></div>`;
  }
  function getIncidentList(){ return api()?.getIncidentCache?.() || incidents || []; }

  function renderIntelligence() {
    incidents=getIncidentList();
    const now=Date.now(), day=86400000, recent=incidents.filter(x=>now-new Date(x.created_at).getTime()<=7*day), previous=incidents.filter(x=>{const age=now-new Date(x.created_at).getTime();return age>7*day&&age<=14*day;});
    const open=incidents.filter(x=>!['resolved','closed','rejected'].includes(x.status));
    const critical=open.filter(x=>['critical','life-threatening'].includes(String(x.severity||'').toLowerCase()));
    const unverified=open.filter(x=>x.verification_status!=='verified');
    const pct=previous.length?Math.round((recent.length-previous.length)/previous.length*100):null;
    const trend=pct===null?(recent.length?'New activity':'Insufficient data'):pct>0?`+${pct}%`: `${pct}%`;
    const trendClass=pct!==null&&pct>0?'amber':pct!==null&&pct<0?'green':'';
    renderSituationMap();
    const el=$('cb3IntelligenceMetrics');
    if(el)el.innerHTML=[metric('Open reports',open.length,'Not resolved or closed'),metric('Critical open reports',critical.length,'Requires authorised review','red'),metric('Received · last 7 days',recent.length,'Compared with prior 7 days'),metric('Seven-day trend',trend,'Volume change, not future probability',trendClass)].join('');

    const groups=new Map();
    for(const item of recent){const county=(item.county||'County not supplied').trim();const sector=(item.sector||item.category||'other').replaceAll('_',' ');const key=`${county} · ${sector}`;const g=groups.get(key)||{county,sector,count:0,high:0,verified:0};g.count++;if(['high','critical','life-threatening'].includes(String(item.severity||'').toLowerCase()))g.high++;if(item.verification_status==='verified')g.verified++;groups.set(key,g);}
    const hotspots=[...groups.values()].sort((a,b)=>(b.count*2+b.high*2+b.verified)-(a.count*2+a.high*2+a.verified)).slice(0,6);
    const hot=$('cb3Watchlist');
    if(hot)hot.innerHTML=hotspots.length?`<div class="table-wrap"><table><thead><tr><th>Area</th><th>Sector</th><th>Reports · 7d</th><th>High / critical</th></tr></thead><tbody>${hotspots.map(h=>`<tr><td><b>${esc(h.county)}</b></td><td>${esc(h.sector)}</td><td>${h.count}</td><td>${h.high}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No recent incident pattern is available. Connect the cloud workspace and receive reports to build a trend baseline.</div>';

    const aiCandidates=open.filter(x=>!x.ai_triage&&['high','critical','life-threatening'].includes(String(x.severity||'').toLowerCase())).slice(0,8);
    const ai=$('cb3AiQueue');
    if(ai)ai.innerHTML=aiCandidates.length?aiCandidates.map(x=>`<div class="cb3-listitem"><div><b>${esc(x.incident_ref)}</b><div class="sub">${esc(x.sector||x.category)} · ${esc(x.county||x.location_text||'Location not supplied')}</div></div><button class="btn sm" data-cb3-triage="${esc(x.id)}">Request AI triage</button></div>`).join(''):'<div class="empty">No high-priority untriaged reports are available in the current incident cache.</div>';

    const slaMap=new Map(slas.filter(x=>x.enabled).map(x=>[x.sector,x]));
    const selectedSla=slas.find(x=>x.sector===($('cb3SlaSector')?.value||'all'));if(selectedSla){$('cb3SlaAck').value=selectedSla.acknowledgement_minutes;$('cb3SlaResolution').value=selectedSla.resolution_minutes||'';$('cb3SlaTeam').value=selectedSla.escalation_team||'';}
    const overdue=open.filter(x=>x.status==='new').map(x=>{const policy=slaMap.get(x.sector)||slaMap.get('all');if(!policy)return null;const age=(now-new Date(x.created_at).getTime())/60000;return age>policy.acknowledgement_minutes?{incident:x,age,policy}:null;}).filter(Boolean).sort((a,b)=>b.age-a.age).slice(0,10);
    const overdueEl=$('cb3EscalationQueue');
    if(overdueEl)overdueEl.innerHTML=overdue.length?overdue.map(x=>`<div class="cb3-listitem"><div><b>${esc(x.incident.incident_ref)} · ${esc(x.incident.sector)}</b><div class="sub">${Math.floor(x.age)} minutes without acknowledgement · target ${x.policy.acknowledgement_minutes} min</div></div><button class="btn sm" data-cb3-escalate="${esc(x.incident.id)}" data-team="${esc(x.policy.escalation_team||'')}">Escalate</button></div>`).join(''):'<div class="empty">No overdue acknowledgement cases under the organisation’s configured SLA policies. Configure approved targets in the response SLA settings.</div>';
    const baseline=$('cb3IntelligenceNote');
    if(baseline)baseline.textContent=`Analysis uses ${incidents.length} reports available to this organisation, including ${recent.length} received in the last seven days. County and sector patterns are signals for human review, not forecasts or confirmed risk ratings.`;
  }

  function renderSituationMap(){
    const node=$('cb3SituationMap');if(!node)return;
    if(!window.L){node.innerHTML='<div class="empty">Map library is unavailable. Check the network connection and retry.</div>';return;}
    if(!situationMap){situationMap=L.map(node,{scrollWheelZoom:false}).setView([0.1,37.9],5);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap contributors'}).addTo(situationMap);}
    situationMarkers.forEach(m=>m.remove());situationMarkers=[];
    const located=incidents.filter(x=>x.latitude!==null&&x.latitude!==undefined&&x.longitude!==null&&x.longitude!==undefined&&Number.isFinite(Number(x.latitude))&&Number.isFinite(Number(x.longitude))&&Math.abs(Number(x.latitude))<=90&&Math.abs(Number(x.longitude))<=180).slice(0,500);
    for(const item of located){
      const severity=String(item.severity||'').toLowerCase();
      const fill=['critical','life-threatening'].includes(severity)?'#c0392b':['high'].includes(severity)?'#d97706':item.verification_status==='verified'?'#0f8b78':'#53748a';
      const marker=L.circleMarker([Number(item.latitude),Number(item.longitude)],{radius:7,color:'#ffffff',weight:2,fillColor:fill,fillOpacity:.9}).addTo(situationMap);
      marker.bindPopup(`<b>${esc(item.incident_ref||'Incident')}</b><br>${esc(item.sector||item.category||'Other')} · ${esc(item.severity||'unknown')}<br>${esc(item.county||item.location_text||'Location not supplied')}<br><small>${esc(item.status||'new')} · ${esc(item.verification_status||'unverified')}</small>`);
      situationMarkers.push(marker);
    }
    if(located.length){const group=L.featureGroup(situationMarkers);situationMap.fitBounds(group.getBounds().pad(.12),{maxZoom:11});}
    else situationMap.setView([0.1,37.9],5);
    setTimeout(()=>situationMap?.invalidateSize(),120);
  }

  async function updateResource(id){
    const c=ctx();if(!canWrite(c)){toast('Editor or administrator sign-in is required.','error');return;}
    const capacity=Number(document.querySelector(`[data-cb3-resource-capacity="${CSS.escape(id)}"]`)?.value);
    const available=Number(document.querySelector(`[data-cb3-resource-available="${CSS.escape(id)}"]`)?.value);
    const status=document.querySelector(`[data-cb3-resource-status="${CSS.escape(id)}"]`)?.value;
    if(!Number.isInteger(capacity)||capacity<0||capacity>100000||!Number.isInteger(available)||available<0||available>capacity||!RESOURCE_STATES.includes(status)){toast('Enter valid capacity and availability values. Available units cannot exceed capacity.','error');return;}
    try{const r=await c.client.from('cb_response_resources').update({capacity,available_units:available,availability_status:status,updated_by:c.user?.id||null,updated_at:new Date().toISOString()}).eq('id',id).eq('org_id',c.org.id).select().single();if(r.error)throw r.error;toast('Resource availability updated.');await loadResources();}catch(e){toast(e.message,'error');}
  }

  async function loadIntelligence(){
    const c=ctx();
    if(!c?.client||!c?.org?.id){setNote('cb3IntelligenceNotice','Connect to Supabase, sign in and select an organisation to load operational intelligence.');renderIntelligence();return;}
    try{
      await api()?.refresh?.();
      incidents=getIncidentList();
      const r=await c.client.from('cb_response_sla').select('*').eq('org_id',c.org.id);
      if(r.error)throw r.error;slas=r.data||[];
      renderIntelligence();
    }catch(e){setNote('cb3IntelligenceNotice',e.message,'');renderIntelligence();}
  }

  async function loadResources(){
    const c=ctx(), table=$('cb3ResourceTable');
    if(!c?.client||!c?.org?.id){if(table)table.innerHTML='<div class="empty">Sign in to view your organisation’s response resources.</div>';return;}
    try{
      const r=await c.client.from('cb_response_resources').select('*').eq('org_id',c.org.id).order('updated_at',{ascending:false});
      if(r.error)throw r.error;resources=r.data||[];
      if(table)table.innerHTML=resources.length?`<div class="table-wrap"><table><thead><tr><th>Resource</th><th>Type / county</th><th>Capacity / available</th><th>Availability</th><th>Contact</th><th>Update</th></tr></thead><tbody>${resources.map(x=>`<tr><td><b>${esc(x.resource_name)}</b><div class="sub">${esc(x.location_text||'Location not supplied')}</div></td><td>${esc(x.resource_type)}<div class="sub">${esc(x.county||'County not supplied')}</div></td><td><input aria-label="Total capacity" data-cb3-resource-capacity="${esc(x.id)}" type="number" min="0" max="100000" value="${Number(x.capacity)}" style="width:64px"> / <input aria-label="Available units" data-cb3-resource-available="${esc(x.id)}" type="number" min="0" max="100000" value="${Number(x.available_units)}" style="width:64px"></td><td><select data-cb3-resource-status="${esc(x.id)}">${RESOURCE_STATES.map(v=>`<option value="${v}" ${x.availability_status===v?'selected':''}>${v.replaceAll('_',' ')}</option>`).join('')}</select></td><td>${esc(x.contact_phone||'Not provided')}</td><td><button class="btn sm" data-cb3-resource-save="${esc(x.id)}">Save</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No response resources registered yet.</div>';
      const count=$('cb3ResourceCount');if(count)count.textContent=resources.length;
    }catch(e){if(table)table.innerHTML=`<div class="notice">${esc(e.message)}</div>`;}
  }

  async function saveResource(e){
    e.preventDefault();const c=ctx();if(!canWrite(c)){toast('Editor or administrator sign-in is required.','error');return;}
    const capacity=Math.max(0,Number($('cb3ResourceCapacity').value||0)), available=Math.max(0,Number($('cb3ResourceAvailable').value||0));
    if(available>capacity){toast('Available units cannot exceed total capacity.','error');return;}
    const row={org_id:c.org.id,resource_name:$('cb3ResourceName').value.trim(),resource_type:$('cb3ResourceType').value,county:$('cb3ResourceCounty').value.trim()||null,location_text:$('cb3ResourceLocation').value.trim()||null,capacity,available_units:available,availability_status:$('cb3ResourceStatus').value,contact_phone:$('cb3ResourcePhone').value.trim()||null,is_public:false,notes:$('cb3ResourceNotes').value.trim()||null,updated_by:c.user?.id||null,updated_at:new Date().toISOString()};
    try{const r=await c.client.from('cb_response_resources').insert(row).select().single();if(r.error)throw r.error;e.target.reset();toast('Resource registered in the organisation workspace.');await loadResources();}catch(err){toast(err.message,'error');}
  }

  async function loadProjects(){
    const c=ctx(), table=$('cb3ProjectTable');
    if(!c?.client||!c?.org?.id){if(table)table.innerHTML='<div class="empty">Sign in to manage institutional projects.</div>';return;}
    try{
      const r=await c.client.from('cb_community_projects').select('*').eq('org_id',c.org.id).order('updated_at',{ascending:false});
      if(r.error)throw r.error;projects=r.data||[];
      if(table)table.innerHTML=projects.length?`<div class="table-wrap"><table><thead><tr><th>Project</th><th>County / sector</th><th>Status</th><th>Progress</th><th>Target date</th><th>Update</th></tr></thead><tbody>${projects.map(p=>`<tr><td><b>${esc(p.project_name)}</b><div class="sub">${esc(p.responsible_team||'No responsible team')}</div></td><td>${esc(p.county||'—')}<div class="sub">${esc(p.sector.replaceAll('_',' '))}</div></td><td><select data-cb3-project-status="${esc(p.id)}">${['planned','approved','in_progress','delayed','completed','suspended','cancelled'].map(s=>`<option ${p.status===s?'selected':''}>${s}</option>`).join('')}</select></td><td><input data-cb3-project-progress="${esc(p.id)}" type="number" min="0" max="100" value="${Number(p.progress_percent)}" style="width:68px">%</td><td>${esc(p.target_date||'—')}</td><td><button class="btn sm" data-cb3-project-save="${esc(p.id)}">Save</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No community projects have been registered.</div>';
      const count=$('cb3ProjectCount');if(count)count.textContent=projects.length;
    }catch(e){if(table)table.innerHTML=`<div class="notice">${esc(e.message)}</div>`;}
  }

  async function saveProject(e){
    e.preventDefault();const c=ctx();if(!canWrite(c)){toast('Editor or administrator sign-in is required.','error');return;}
    const budget=$('cb3ProjectBudget').value.trim();
    const row={org_id:c.org.id,project_name:$('cb3ProjectName').value.trim(),sector:$('cb3ProjectSector').value,county:$('cb3ProjectCounty').value.trim()||null,description:$('cb3ProjectDescription').value.trim()||null,responsible_team:$('cb3ProjectTeam').value.trim()||null,status:'planned',progress_percent:0,budget_amount:budget?Number(budget):null,budget_currency:'KES',public_visibility:false,start_date:$('cb3ProjectStart').value||null,target_date:$('cb3ProjectTarget').value||null,created_by:c.user?.id||null};
    if(budget&&(!Number.isFinite(Number(budget))||Number(budget)<0)){toast('Enter a valid non-negative project budget.','error');return;}
    try{const r=await c.client.from('cb_community_projects').insert(row).select().single();if(r.error)throw r.error;e.target.reset();toast('Project added.');await loadProjects();}catch(err){toast(err.message,'error');}
  }
  async function updateProject(id){
    const c=ctx();if(!canWrite(c)){toast('Editor or administrator sign-in is required.','error');return;}
    const status=document.querySelector(`[data-cb3-project-status="${CSS.escape(id)}"]`)?.value;
    const progress=Number(document.querySelector(`[data-cb3-project-progress="${CSS.escape(id)}"]`)?.value);
    if(!Number.isInteger(progress)||progress<0||progress>100){toast('Project progress must be between 0 and 100.','error');return;}
    try{
      const r=await c.client.rpc('cb_update_project_progress',{p_org_id:c.org.id,p_project_id:id,p_status:status,p_progress:progress});if(r.error)throw r.error;
      toast('Project progress and history updated together.');await loadProjects();
    }catch(e){toast(e.message,'error');}
  }


  async function saveSla(e){
    e.preventDefault();const c=ctx();if(!canWrite(c)){toast('Editor or administrator sign-in is required.','error');return;}
    const ack=Number($('cb3SlaAck').value), resolution=$('cb3SlaResolution').value.trim();
    if(!Number.isInteger(ack)||ack<1||ack>10080){toast('Acknowledgement target must be 1–10080 minutes.','error');return;}
    if(resolution&&(!Number.isInteger(Number(resolution))||Number(resolution)<1||Number(resolution)>43200)){toast('Resolution target must be 1–43200 minutes.','error');return;}
    try{const row={org_id:c.org.id,sector:$('cb3SlaSector').value,acknowledgement_minutes:ack,resolution_minutes:resolution?Number(resolution):null,escalation_team:$('cb3SlaTeam').value.trim()||null,enabled:true,updated_by:c.user?.id||null,updated_at:new Date().toISOString()};const r=await c.client.from('cb_response_sla').upsert(row,{onConflict:'org_id,sector'});if(r.error)throw r.error;toast('Organisation response target saved.');await loadIntelligence();}catch(err){toast(err.message,'error');}
  }

  async function escalate(id, team){
    const c=ctx();if(!canWrite(c)){toast('Editor or administrator sign-in is required.','error');return;}
    const incident= getIncidentList().find(x=>x.id===id);if(!incident){toast('Incident is no longer in the current cache. Refresh the incident inbox.','error');return;}
    const reason=`Escalated for supervisor review: no acknowledgement within the configured response target. Current status: ${incident.status}.`;
    try{
      const r=await c.client.from('cb_incident_escalations').upsert({org_id:c.org.id,incident_id:id,escalation_stage:1,reason,target_team:team||null,created_by:c.user?.id||null,status:'open',updated_at:new Date().toISOString()},{onConflict:'incident_id,escalation_stage'}).select().single();
      if(r.error)throw r.error;toast('Escalation recorded for supervisor review. This does not mean emergency assistance has been dispatched.');await loadIntelligence();
    }catch(e){toast(e.message,'error');}
  }

  async function showTimeline(id){
    const c=ctx();if(!c?.client||!c?.org?.id){toast('Sign in to view the incident timeline.','error');return;}
    const incident=getIncidentList().find(x=>x.id===id);if(!incident)return;
    const modal=$('cb3TimelineModal'),out=$('cb3TimelineBody');if(!modal||!out)return;
    modal.classList.add('open');out.innerHTML='<div class="empty">Loading incident history…</div>';
    try{
      const r=await c.client.from('cb_incident_events').select('event_type,summary,event_data,created_at').eq('org_id',c.org.id).eq('incident_id',id).order('created_at',{ascending:true});if(r.error)throw r.error;
      out.innerHTML=(r.data||[]).length?`<div class="timeline">${r.data.map(ev=>`<div class="timeline-entry"><span class="timeline-dot"></span><b>${esc(ev.summary)}</b><div class="sub">${esc(new Date(ev.created_at).toLocaleString())} · ${esc(ev.event_type.replaceAll('_',' '))}</div></div>`).join('')}</div>`:'<div class="empty">No lifecycle events are available. The version 3 migration must be applied to record new timeline events.</div>';
    }catch(e){out.innerHTML=`<div class="notice">${esc(e.message)}</div>`;}
  }

  document.addEventListener('DOMContentLoaded',()=>{
    $('cb3ResourceForm')?.addEventListener('submit',saveResource);
    $('cb3ProjectForm')?.addEventListener('submit',saveProject);
    $('cb3SlaForm')?.addEventListener('submit',saveSla);
    $('cb3RefreshResources')?.addEventListener('click',loadResources);
    $('cb3RefreshProjects')?.addEventListener('click',loadProjects);
    $('cb3RefreshIntelligence')?.addEventListener('click',loadIntelligence);
    $('cb3TimelineClose')?.addEventListener('click',()=>$('cb3TimelineModal')?.classList.remove('open'));
    $('cb3SlaSector')?.addEventListener('change',()=>{const policy=slas.find(x=>x.sector===$('cb3SlaSector').value);$('cb3SlaAck').value=policy?.acknowledgement_minutes||120;$('cb3SlaResolution').value=policy?.resolution_minutes||'';$('cb3SlaTeam').value=policy?.escalation_team||'';});
    document.addEventListener('click',e=>{
      const triage=e.target.closest('[data-cb3-triage]');if(triage){api()?.triageIncident?.(triage.dataset.cb3Triage);return;}
      const escBtn=e.target.closest('[data-cb3-escalate]');if(escBtn){escalate(escBtn.dataset.cb3Escalate,escBtn.dataset.team);return;}
      const timeline=e.target.closest('[data-cb3-timeline]');if(timeline){showTimeline(timeline.dataset.cb3Timeline);return;}
      const save=e.target.closest('[data-cb3-project-save]');if(save){updateProject(save.dataset.cb3ProjectSave);return;}
      const resourceSave=e.target.closest('[data-cb3-resource-save]');if(resourceSave){updateResource(resourceSave.dataset.cb3ResourceSave);return;}
    });
    window.addEventListener('communitybridge-cloud-ready',()=>{loadIntelligence();loadResources();loadProjects();});
    window.addEventListener('communitybridge-signed-out',()=>{incidents=[];resources=[];projects=[];slas=[];});
    window.addEventListener('online',()=>{const pill=$('syncPill');if(pill)pill.textContent='ONLINE · SYNC WHEN CONNECTED';});
    window.addEventListener('offline',()=>{const pill=$('syncPill');if(pill)pill.textContent='OFFLINE · LOCAL MODE';});
    if('serviceWorker' in navigator && /^https?:$/.test(location.protocol))navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
  });

  window.renderCB3Page=(page)=>{
    if(page==='intelligence')loadIntelligence();
    if(page==='resources')loadResources();
    if(page==='projects')loadProjects();
  };
  window.CommunityBridge3={refresh:()=>Promise.all([loadIntelligence(),loadResources(),loadProjects()]),getInsights:()=>({recent:incidents.length,resources:resources.length,projects:projects.length})};
})();
