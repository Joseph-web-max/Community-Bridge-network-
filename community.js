(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.COMMUNITYBRIDGE_CONFIG || window.FLOODBRIDGE_CONFIG || {};
  const params = new URLSearchParams(location.search);
  const orgId = params.get('org_id') || config.publicOrgId || '';
  const base = String(config.supabaseUrl || '').replace(/\/$/, '');
  const anon = String(config.supabaseAnonKey || '');
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  let routeMap = null;
  let routeLayers = [];
  let communityMap = null;
  let communityMarkers = [];
  let directoryCoords = null;
  let communityAlertOptIn = false;
  let communityAlertLocation = null;
  let communityAlertRadiusKm = 10;
  let communityMapHasBaseline = false;
  const knownCommunityRefs = new Set();

  const sectors = [
    {id:'emergency_health',name:'Emergency & health',icon:'🚑',desc:'Accidents, medical emergencies, fire and rescue',types:[['road_accident','Road accident'],['medical_emergency','Sick or injured person'],['ambulance_request','Ambulance assistance request'],['fire_rescue','Fire or rescue emergency'],['building_fire','Building fire'],['hazardous_material','Chemical or fuel spill']]},
    {id:'fire_rescue',name:'Fire & rescue',icon:'🚒',desc:'Building fires, bushfires, trapped people and rescue hazards',types:[['building_fire','Building fire'],['bushfire','Bushfire / vegetation fire'],['vehicle_fire','Vehicle fire'],['people_trapped','People trapped / rescue needed'],['fire_hazard','Fire or smoke hazard'],['gas_leak_fire','Gas leak / explosion risk']]},
    {id:'roads_transport',name:'Roads & transport',icon:'🚦',desc:'Traffic, blocked roads, damaged infrastructure',types:[['traffic_jam','Traffic congestion'],['blocked_road','Blocked road or crossing'],['flooded_road','Flooded road'],['damaged_road','Pothole or damaged road'],['bridge_damage','Damaged bridge'],['traffic_signal','Faulty traffic lights'],['public_transport','Public transport problem'],['vehicle_breakdown','Vehicle breakdown']]},
    {id:'water_sanitation',name:'Water & sanitation',icon:'💧',desc:'Water shortages, leaks, drainage and sewerage',types:[['no_water','No water / water shortage'],['water_leak','Water leakage / spillage'],['burst_pipe','Burst water pipe'],['sewage_overflow','Sewerage overflow'],['contaminated_water','Suspected contaminated water'],['blocked_drainage','Blocked drainage'],['waste_collection','Uncollected garbage'],['illegal_dumping','Illegal dumping']]},
    {id:'waste_management',name:'Waste management',icon:'♻️',desc:'Uncollected waste, illegal dumping and sanitation services',types:[['uncollected_garbage','Uncollected garbage'],['illegal_dumping','Illegal dumping'],['overflowing_bins','Overflowing public bins'],['waste_burning','Illegal waste burning'],['public_toilet','Public toilet / sanitation facility'],['waste_collection_service','Waste collection service complaint']]},
    {id:'electricity_energy',name:'Electricity & energy',icon:'⚡',desc:'Blackouts, damaged lines and energy hazards',types:[['power_outage','Power outage'],['fallen_wire','Fallen / faulty electric wire'],['damaged_transformer','Damaged transformer'],['faulty_meter','Faulty electricity meter'],['gas_leak','Gas leak / energy hazard'],['streetlight_outage','Streetlight not working']]},
    {id:'police_security',name:'Police & security',icon:'🛡️',desc:'Crime, security threats and missing persons',types:[['robbery','Robbery / theft in progress'],['burglary','House break-in / burglary'],['security_threat','Immediate security threat'],['suspicious_activity','Suspicious activity'],['missing_person','Missing person'],['wanted_person_information','Information about an official wanted-person notice (police-only)'],['cybercrime','Cybercrime / online fraud'],['mobile_money_fraud','Mobile money fraud']]},
    {id:'agriculture_livestock',name:'Agriculture & livestock',icon:'🌱',desc:'Drought, crop problems, livestock and veterinary',types:[['drought','Drought / water stress'],['crop_pest','Crop pests'],['crop_disease','Crop disease'],['livestock_disease','Livestock disease'],['livestock_theft','Livestock theft'],['veterinary_assistance','Veterinary assistance'],['farm_input_access','Farm inputs / extension support']]},
    {id:'education',name:'Education & schools',icon:'🎓',desc:'School facilities, safety and learning access',types:[['damaged_school','Damaged school building'],['missing_facilities','Missing desks / facilities'],['school_safety','School safety concern'],['learning_materials','Learning materials shortage'],['access_barrier','Education access problem'],['school_service_complaint','School service complaint']]},
    {id:'public_health_food_safety',name:'Public health & food safety',icon:'🩺',desc:'Disease concerns, food safety and public sanitation',types:[['disease_outbreak','Suspected disease outbreak'],['food_poisoning','Suspected food poisoning'],['unsafe_food','Unsafe food handling'],['pest_infestation','Public pest infestation'],['public_sanitation','Public sanitation concern']]},
    {id:'environment',name:'Environment & conservation',icon:'🌳',desc:'Pollution, noise, illegal logging and habitat damage',types:[['water_pollution','Water pollution'],['air_pollution','Air pollution'],['noise_pollution','Noise pollution'],['illegal_logging','Illegal logging'],['habitat_damage','Habitat destruction'],['environmental_fire','Bush / environmental fire']]},
    {id:'housing_property',name:'Housing & property',icon:'🏠',desc:'Unsafe buildings, defects and housing concerns',types:[['unsafe_building','Unsafe building'],['structural_crack','Structural cracks / damage'],['construction_defect','Construction defect'],['landlord_dispute','Landlord / tenancy concern'],['unsafe_public_building','Unsafe public building']]},
    {id:'social_welfare',name:'Social welfare & protection',icon:'🤝',desc:'Hunger, homelessness and vulnerable-person support',types:[['food_assistance','Food assistance needed'],['homelessness','Homelessness / shelter needed'],['child_protection','Child protection concern'],['domestic_abuse','Domestic abuse / violence concern'],['elderly_assistance','Elderly person needs assistance'],['disability_access','Disability access problem'],['displacement','Displaced household assistance']]},
    {id:'public_infrastructure',name:'Public infrastructure',icon:'🏗️',desc:'Streetlights, public spaces, bridges and facilities',types:[['streetlight_fault','Broken streetlight'],['sidewalk_damage','Damaged pavement / footpath'],['public_facility_damage','Damaged public facility'],['drainage_damage','Drainage infrastructure damage'],['public_space_hazard','Dangerous public space']]},
    {id:'business_markets',name:'Business & markets',icon:'🏪',desc:'Market facilities, business disruption and licences',types:[['market_facility','Market facility problem'],['market_sanitation','Market sanitation'],['business_disruption','Business disruption'],['licensing_issue','Licensing / permit issue'],['trading_space','Trading space concern']]},
    {id:'internet_telecom',name:'Internet & telecommunications',icon:'📡',desc:'Internet outages, mobile network and damaged cables',types:[['network_outage','Mobile network outage'],['poor_internet','Poor internet service'],['damaged_telecom_cable','Damaged communication cable'],['telecom_service_complaint','Telecommunications complaint']]},
    {id:'insurance_vehicle',name:'Insurance & vehicle services',icon:'🚗',desc:'Accidents, vehicle claims, towing and roadside help',types:[['vehicle_accident_claim','Vehicle accident / insurance claim'],['property_insurance_claim','Property insurance claim'],['towing_request','Towing request'],['roadside_assistance','Roadside assistance'],['claim_followup','Insurance claim follow-up']]},
    {id:'animal_welfare',name:'Animal welfare',icon:'🐾',desc:'Injured animals, cruelty, strays and veterinary needs',types:[['injured_animal','Injured animal'],['stray_animal','Stray animal'],['animal_cruelty','Animal cruelty concern'],['dangerous_animal','Dangerous animal'],['animal_veterinary','Animal veterinary need']]},
    {id:'hazardous_materials',name:'Hazardous materials & workplace safety',icon:'☣️',desc:'Chemical spills, fuel leaks and industrial hazards',types:[['chemical_spill','Chemical spill'],['fuel_spill','Fuel leakage / spill'],['workplace_accident','Workplace accident'],['unsafe_workplace','Unsafe workplace'],['industrial_hazard','Industrial safety hazard']]},
    {id:'community_development',name:'Community development',icon:'🏘️',desc:'Community facilities, amenities and local needs',types:[['missing_community_facility','Missing community facility'],['community_project_need','Community project need'],['recreation_facility','Recreation facility problem'],['public_amenity','Public amenity problem']]},
    {id:'public_projects',name:'Public projects & accountability',icon:'📋',desc:'Abandoned projects, delays and poor workmanship',types:[['abandoned_project','Abandoned public project'],['delayed_project','Delayed public project'],['poor_workmanship','Poor workmanship'],['project_damage','Damaged completed project'],['public_accountability','Public project accountability concern']]},
    {id:'disaster_response',name:'Disaster & humanitarian response',icon:'🆘',desc:'Floods, storms, displacement and emergency relief',types:[['flooding','Flooding / rising water'],['stranded_people','People stranded / urgent assistance'],['storm_damage','Storm damage'],['landslide','Landslide'],['drought_relief','Drought relief request'],['shelter_request','Emergency shelter request'],['relief_supplies','Food / water / relief supplies']]}
  ];

  const guidance = {
    emergency_health:'For immediate danger, contact local emergency services or a nearby hospital directly. Do not move a seriously injured person unless remaining there is dangerous. Share the location and only necessary details.',
    fire_rescue:'Move away from smoke, flames, gas leaks and unstable structures. Do not re-enter a burning building or attempt to fight a fire unless trained and equipped. Contact the local fire and rescue service directly for immediate danger.',
    roads_transport:'Stay clear of moving traffic and damaged structures. Do not block a road to collect evidence. For journeys, compare route options and confirm closures with official road authorities.',
    water_sanitation:'Avoid drinking water that may be contaminated. Keep people away from open drains and burst pipes. Report the nearest landmark and whether the problem is affecting homes, schools or businesses.',
    waste_management:'Avoid handling unknown, medical or hazardous waste. Keep children and animals away from dumped materials, report the nearest landmark and notify the responsible county or licensed waste service.',
    electricity_energy:'Keep well away from fallen wires, exposed conductors and damaged transformers. Do not touch the equipment or attempt repairs. Warn others from a safe distance and contact the electricity provider or emergency service.',
    police_security:'For a crime in progress or immediate threat, contact the police directly. Do not confront suspects. Submit evidence only through a secure channel; do not publish names or accusations publicly.',
    agriculture_livestock:'Record the affected location, crop or animal type and the time the problem started. Avoid moving potentially diseased livestock between farms before veterinary advice.',
    education:'Describe the school or institution, the specific facility or service affected and any immediate safety risks. Avoid sharing children’s personal information in a public report.',
    public_health_food_safety:'For severe symptoms or immediate medical danger, seek medical care first. Do not handle suspected contaminated food or materials; note the location, date and affected service.',
    environment:'Avoid direct contact with unknown chemicals, polluted water or smoke. Record the location from a safe distance and report the observed impact without making unsupported claims about the source.',
    housing_property:'Keep away from visibly unstable buildings or structures. Do not enter a damaged building to take photographs. Contact the relevant building or safety authority where there is immediate danger.',
    social_welfare:'For immediate danger to a child or vulnerable person, contact an authorised protection service. Share sensitive details privately and only with organisations responsible for safeguarding.',
    public_infrastructure:'Describe the exact location and the hazard to pedestrians, motorists or residents. If there is an immediate danger, keep a safe distance and alert the responsible public authority.',
    business_markets:'Provide the market or business location, the service affected and any relevant dates. Avoid uploading customer or employee personal data unless it is necessary and lawful.',
    internet_telecom:'Include the provider name, service type, approximate time the outage began and whether the issue affects one premises or a wider area.',
    insurance_vehicle:'Notify your insurer using its official claims channel as soon as possible. Preserve photographs and documents; do not admit liability or share policy documents publicly.',
    animal_welfare:'Do not approach an aggressive or severely injured animal. Give the location and animal description and contact a licensed veterinary or animal welfare service.',
    hazardous_materials:'Move away from the spill or hazard, avoid inhalation and do not touch or attempt cleanup. Contact emergency responders and the relevant safety authority immediately.',
    community_development:'Describe who uses the facility, what is missing or damaged and how it affects the community. Add a landmark and supporting evidence where safe.',
    public_projects:'Provide the project name or location, observable condition, dates and public evidence. Distinguish what you personally observed from what you have heard.',
    disaster_response:'Move to a safe area and follow instructions from competent authorities. Do not enter floodwater or unstable areas to collect information. State the number of people affected only when known.'
  };

  function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function setResult(el, kind, html) { el.className = `result ${kind}`; el.innerHTML = html; el.style.display = 'block'; }
  function apiReady() { return UUID.test(orgId) && /^https:\/\//.test(base) && anon.length > 10; }
  function endpoint(name) { return `${base}/functions/v1/${name}`; }
  async function postJson(name, body) {
    const response = await fetch(endpoint(name), { method:'POST', headers:{'Content-Type':'application/json','apikey':anon,'Authorization':`Bearer ${anon}`}, body:JSON.stringify(body) });
    const raw = await response.text(); let data = {}; try { data = raw ? JSON.parse(raw) : {}; } catch (_) { data = {error:raw}; }
    if (!response.ok) throw new Error(data.error || data.message || `Request failed (${response.status})`);
    return data;
  }
  const OFFLINE_QUEUE_KEY = `communitybridge_offline_reports_${orgId || 'unconfigured'}`;
  function makeSubmissionId(){if(crypto.randomUUID)return crypto.randomUUID();return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16);});}
  function readOfflineQueue(){try{const q=JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY)||'[]');return Array.isArray(q)?q:[]}catch(_){return []}}
  function showOfflineQueue(message=''){
    const el=$('offlineQueueStatus');if(!el)return;const queue=readOfflineQueue();
    if(!queue.length&&!message){el.style.display='none';return;}
    const info=message||`${queue.length} report(s) are saved on this device and have not yet been delivered to the organisation.`;
    setResult(el,'info',`<b>Offline report queue · ${queue.length}</b><br>${escapeHtml(info)}${queue.length&&navigator.onLine?'<br><button type="button" id="syncOfflineNow" class="btn secondary smallbtn">Try sending saved reports</button>':''}${queue.length?'<button type="button" id="clearOfflineQueue" class="btn secondary smallbtn" style="margin-left:6px">Delete local drafts</button>':''}`);
    $('syncOfflineNow')?.addEventListener('click',flushOfflineQueue);
    $('clearOfflineQueue')?.addEventListener('click',()=>{if(!confirm('Delete all report drafts saved only on this device? Reports already accepted by the organisation are not affected.'))return;localStorage.removeItem(OFFLINE_QUEUE_KEY);showOfflineQueue('All unsent offline drafts were removed from this device.');});
  }
  function queueOfflineReport(payload){
    const queue=readOfflineQueue();
    if(queue.some(x=>x.payload?.client_submission_id===payload.client_submission_id))return;
    if(queue.length>=25)throw new Error('This device has reached the 25-report offline queue limit. Connect to the internet and send saved reports before adding another.');
    queue.push({payload,queued_at:new Date().toISOString()});
    try{localStorage.setItem(OFFLINE_QUEUE_KEY,JSON.stringify(queue));showOfflineQueue();}
    catch(_){throw new Error('This browser could not save the offline report. Keep the page open and try again when connected.');}
  }
  async function flushOfflineQueue(){
    if(!navigator.onLine||!apiReady()){showOfflineQueue('Connect to the internet and configure the organisation reporting service before sending saved reports.');return;}
    const queue=readOfflineQueue();if(!queue.length){showOfflineQueue();return;}
    showOfflineQueue('Sending saved reports securely…');const remaining=[];let sent=0;
    for(const item of queue){try{await postJson('community-intake',item.payload);sent++;}catch(err){remaining.push(item);break;}}
    const attemptedIds=new Set(queue.slice(0,sent).map(x=>x.payload.client_submission_id));
    const still=queue.filter(x=>!attemptedIds.has(x.payload.client_submission_id));
    try{localStorage.setItem(OFFLINE_QUEUE_KEY,JSON.stringify(still));}catch(_){}
    showOfflineQueue(sent?`${sent} saved report(s) were accepted by the reporting service. ${still.length} remain queued.`:'The saved reports could not be delivered. They remain on this device; try again later.');
  }
  function selectedSector() { return sectors.find(s => s.id === $('sector').value) || sectors[0]; }
  function populateTypes() {
    const s = selectedSector(); $('incidentType').innerHTML = s.types.map(t => `<option value="${escapeHtml(t[0])}">${escapeHtml(t[1])}</option>`).join('');
    updateGuidance();
    $('routeDestinationField').classList.toggle('hidden', s.id !== 'roads_transport');
  }
  function updateGuidance() {
    const s = selectedSector(); const t = s.types.find(x => x[0] === $('incidentType').value);
    $('adviceBox').innerHTML = `<b>Helpful next steps · ${escapeHtml(s.name)}</b><p>${escapeHtml(guidance[s.id] || 'Stay safe, describe what happened and use verified contacts for urgent assistance.')}${t?.[0] === 'fallen_wire' ? ' Keep everyone away from the wire; never approach it.' : ''}</p>`;
  }
  function renderSectors() {
    $('sector').innerHTML = sectors.map(s => `<option value="${s.id}">${s.icon} ${escapeHtml(s.name)}</option>`).join('');
    $('directorySector').innerHTML = `<option value="">All service areas</option>` + sectors.map(s => `<option value="${s.id}">${s.icon} ${escapeHtml(s.name)}</option>`).join('');
    $('adviceSector').innerHTML = `<option value="general">Not sure / general question</option>` + sectors.map(s => `<option value="${s.id}">${s.icon} ${escapeHtml(s.name)}</option>`).join('');
    $('sectorGrid').innerHTML = sectors.map(s => `<button class="sector" type="button" data-sector="${s.id}"><span class="emoji">${s.icon}</span><b>${escapeHtml(s.name)}</b><small>${escapeHtml(s.desc)}</small></button>`).join('');
    populateTypes();
  }
  function connectionNotice() {
    const el = $('connectionStatus');
    if (!apiReady()) {
      setResult(el,'err','<b>Reporting service is not connected yet.</b><br>The public link needs the Supabase project URL, public key and a valid organisation ID in <code>config.js</code> or the link. The form is ready, but reports will not be saved until the cloud setup is completed.');
    } else {
      setResult(el,'info','<b>Reporting destination selected.</b><br>Cloud credentials and organisation ID are present. A successful submission will be confirmed with a report reference; the organisation inbox updates when its Realtime connection is active.');
    }
  }

  $('sector').addEventListener('change', populateTypes);
  $('incidentType').addEventListener('change', updateGuidance);
  $('sectorGrid').addEventListener('click', e => { const card=e.target.closest('[data-sector]'); if(!card)return; $('sector').value=card.dataset.sector; populateTypes(); document.querySelectorAll('.sector').forEach(x=>x.classList.toggle('active',x===card)); $('report').scrollIntoView({behavior:'smooth'}); });
  document.querySelectorAll('[data-quick-sector]').forEach(a=>a.addEventListener('click',()=>{ $('sector').value=a.dataset.quickSector; populateTypes(); }));
  $('getLocation').addEventListener('click', () => {
    if (!navigator.geolocation) { $('locationHint').textContent='GPS is not supported in this browser. Enter a landmark manually.'; return; }
    $('getLocation').disabled=true; $('getLocation').textContent='Locating…';
    navigator.geolocation.getCurrentPosition(pos=>{ $('latitude').value=pos.coords.latitude.toFixed(6); $('longitude').value=pos.coords.longitude.toFixed(6); $('locationHint').textContent=`Location captured (accuracy about ${Math.round(pos.coords.accuracy)} m). Add a nearby landmark if possible.`; $('getLocation').disabled=false; $('getLocation').textContent='◎ Use GPS'; },err=>{ $('locationHint').textContent=err.message||'Could not access location. You can enter a landmark instead.'; $('getLocation').disabled=false; $('getLocation').textContent='◎ Use GPS'; },{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
  });

  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if($('voiceReport')){
    if(!SpeechRecognition){$('voiceReport').disabled=true;$('voiceHint').textContent='This browser does not support built-in speech recognition. You can still type your report.';}
    else $('voiceReport').addEventListener('click',()=>{
      const recognition=new SpeechRecognition();recognition.lang=$('voiceLanguage').value||'en-KE';recognition.interimResults=false;recognition.maxAlternatives=1;
      $('voiceReport').disabled=true;$('voiceReport').textContent='Listening…';$('voiceHint').textContent='Speak clearly. Review the transcribed text before submitting.';
      recognition.onresult=event=>{const transcript=event.results?.[0]?.[0]?.transcript||'';if(transcript){const field=$('description');field.value=(field.value.trim()?field.value.trim()+' ':'')+transcript;field.dispatchEvent(new Event('input',{bubbles:true}));}};
      recognition.onerror=()=>{$('voiceHint').textContent='Voice transcription could not start or was interrupted. Type your report instead.';};
      recognition.onend=()=>{$('voiceReport').disabled=false;$('voiceReport').textContent='🎙 Describe by voice';};
      try{recognition.start();}catch(_){$('voiceReport').disabled=false;$('voiceReport').textContent='🎙 Describe by voice';$('voiceHint').textContent='Voice recognition is unavailable at the moment.';}
    });
  }
  window.addEventListener('online',flushOfflineQueue);
  window.addEventListener('offline',()=>showOfflineQueue('You are offline. New report text can be saved on this device until the connection returns.'));
  showOfflineQueue();
  setInterval(()=>{if(navigator.onLine)flushOfflineQueue();},45000);

  $('communityReportForm').addEventListener('submit', async e => {
    e.preventDefault(); const button=$('submitReport'), result=$('submitResult');
    const lat=$('latitude').value.trim(), lon=$('longitude').value.trim();
    if ((lat&&!lon)||(!lat&&lon)) { setResult(result,'err','Enter both latitude and longitude, or leave both blank.'); return; }
    if (!$('consent').checked) { setResult(result,'err','Please confirm the information-sharing notice before submitting.'); return; }
    const files=Array.from($('evidence').files||[]); if(files.length>5){setResult(result,'err','Choose no more than five evidence files.');return;}
    for(const f of files){if(f.size>10*1024*1024){setResult(result,'err',`${escapeHtml(f.name)} is larger than 10 MB.`);return;}}
    const payload={client_submission_id:makeSubmissionId(),org_id:orgId,sector:$('sector').value,incident_type:$('incidentType').value,category:$('incidentType').value,severity:$('severity').value,title:$('title').value.trim(),county:$('county').value.trim(),location:$('location').value.trim(),latitude:lat||null,longitude:lon||null,description:$('description').value.trim(),reporter_name:$('reporterName').value.trim(),reporter_contact:$('reporterContact').value.trim(),share_contact:$('shareContact').checked,consent:true,evidence:[],route_destination:$('routeDestination').value.trim(),extra_details:{client_timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'unknown'}};
    if(!navigator.onLine){try{queueOfflineReport(payload);setResult(result,'info',`<b>Saved on this device — not yet submitted.</b><br>Your report is in the offline queue. It will be sent when this device reconnects. ${files.length?'Evidence files are not included in this offline report. Keep your copies and provide them through the organisation’s approved secure channel after reconnecting. ':''}Keep this device secure until the queue is delivered.`);$('communityReportForm').reset();populateTypes();$('locationHint').textContent='GPS is optional. You can describe the location manually.';button.textContent='Saved offline';return;}catch(err){setResult(result,'err',escapeHtml(err.message));return;}}
    if(!apiReady()){setResult(result,'err','The reporting service is not configured. Please contact the organisation that shared this link.');return;}
    button.disabled=true;button.classList.add('spinner');button.textContent='Submitting securely…';result.style.display='none';
    try {
      const evidence=[];
      for(const file of files){
        const fd=new FormData();fd.append('org_id',orgId);fd.append('file',file,file.name);
        const response=await fetch(endpoint('community-evidence'),{method:'POST',headers:{'apikey':anon,'Authorization':`Bearer ${anon}`},body:fd});
        const raw=await response.text();let item={};try{item=raw?JSON.parse(raw):{};}catch(_){item={error:raw};}
        if(!response.ok)throw new Error(item.error||`Evidence upload failed (${response.status}).`);
        evidence.push(item.path);
      }
      payload.evidence=evidence;
      const data=await postJson('community-intake',payload);
      const referrals=(data.referrals||[]).map(r=>`• ${escapeHtml(r.service_name)} — referral ${escapeHtml(r.notification_status||'created').replaceAll('_',' ')}`).join('<br>');
      setResult(result,'ok',`<b>Report received successfully.</b><br>Your reference number is:<br><span style="font:800 17px Manrope;display:inline-block;margin:7px 0">${escapeHtml(data.reference)}</span><br>${escapeHtml(data.message||'Your report is awaiting review.')}${data.routed_services?`<br><br><b>Participating services notified: ${Number(data.routed_services)}</b><br>${referrals}`:'<br><br>No verified service partner matched this report yet. The receiving organisation still has the report in its inbox.'}<br><br><button type="button" class="btn secondary smallbtn" id="copyReference">Copy reference</button>`);
      $('statusReference').value=data.reference;
      $('copyReference')?.addEventListener('click',()=>navigator.clipboard?.writeText(data.reference));
      $('communityReportForm').reset();populateTypes();
      $('locationHint').textContent='GPS is optional. You can describe the location manually.';
    } catch(err) {
      if(!files.length&&(!navigator.onLine||err instanceof TypeError)){
        try{queueOfflineReport(payload);setResult(result,'info','<b>Connection interrupted — saved on this device, not yet submitted.</b><br>The report text will be retried when connectivity returns. Keep this device secure until delivery is confirmed.');$('communityReportForm').reset();populateTypes();$('locationHint').textContent='GPS is optional. You can describe the location manually.';}
        catch(queueError){setResult(result,'err',escapeHtml(queueError.message||'The report could not be saved locally.'));}
      }else setResult(result,'err',escapeHtml(err.message||'The report could not be submitted. Please try again.'));
    }
    finally { button.disabled=false;button.classList.remove('spinner');button.textContent='Submit incident report →'; }
  });

  $('adviceForm').addEventListener('submit',async e=>{
    e.preventDefault();const result=$('adviceResult'),button=$('getAdvice');
    if(!apiReady()){setResult(result,'err','The guidance service is not connected to this reporting organisation yet. You can still select a service area in the incident form to view basic safety guidance.');return;}
    const question=$('adviceQuestion').value.trim();if(question.length<10){setResult(result,'err','Please describe the problem in a little more detail.');return;}
    button.disabled=true;button.textContent='Preparing guidance…';result.style.display='none';
    try{
      const data=await postJson('community-advice',{org_id:orgId,sector:$('adviceSector').value,question});
      const a=data.advice||{};
      const list=(items)=>Array.isArray(items)&&items.length?`<ul>${items.slice(0,7).map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul>`:'<p>No additional steps were returned.</p>';
      setResult(result,'info',`<b>Suggested guidance · advisory only</b><p>${escapeHtml(a.summary||'Review the situation carefully and contact the responsible authority.')}</p><b>Practical next steps</b>${list(a.safe_steps)}<b>Who may be able to help</b>${list(a.who_to_contact)}${a.urgent_escalation?`<div class="guidance"><b>Urgent safety note</b><p>${escapeHtml(a.urgent_escalation)}</p></div>`:''}<p class="hint">${escapeHtml(a.disclaimer||'This is general information, not professional or emergency advice.')}</p>`);
    }catch(err){setResult(result,'err',escapeHtml(err.message||'Guidance could not be generated. Please use the safe guidance in the reporting form or contact the responsible authority.'));}
    finally{button.disabled=false;button.textContent='Get suggested next steps →';}
  });

  $('statusForm').addEventListener('submit',async e=>{
    e.preventDefault();const button=$('checkStatus'),result=$('statusResult');
    if(!apiReady()){setResult(result,'err','The report-tracking service is not connected. Contact the organisation that shared this reporting link.');return;}
    const reference=$('statusReference').value.trim().toUpperCase();button.disabled=true;button.textContent='Checking…';result.style.display='none';
    try{
      const data=await postJson('community-status',{org_id:orgId,reference});const r=data.report;
      const refs=(r.referrals||[]).length?`<h4 style="margin:16px 0 7px">Partner referrals</h4>${r.referrals.map(x=>`<div class="refcard"><div class="statusrow"><b>${escapeHtml(x.service_name)}</b><span class="statuspill">${escapeHtml(x.status).replaceAll('_',' ')}</span></div><p>Notification: ${escapeHtml(x.notification_status||'not configured').replaceAll('_',' ')}</p></div>`).join('')}`:'<p class="hint">No partner referral has been recorded for this report yet.</p>';
      setResult(result,'ok',`<div class="statusrow"><b>${escapeHtml(r.reference)}</b><span class="statuspill">${escapeHtml(r.status).replaceAll('_',' ')}</span></div><p>Verification: <b>${escapeHtml(r.verification_status).replaceAll('_',' ')}</b></p><p>Sector: ${escapeHtml((r.sector||'other').replaceAll('_',' '))} · Type: ${escapeHtml((r.incident_type||'other').replaceAll('_',' '))}</p><p>Received: ${new Date(r.received_at).toLocaleString()}<br>Last updated: ${new Date(r.last_updated_at).toLocaleString()}</p>${refs}<p class="hint">A referral or notification does not mean the provider has dispatched assistance. Follow any direct instructions from the responsible organisation.</p>`);
    }catch(err){setResult(result,'err',escapeHtml(err.message||'Status could not be checked.'));}
    finally{button.disabled=false;button.textContent='Check report status →';}
  });

  $('directoryForm').addEventListener('submit',async e=>{
    e.preventDefault();const out=$('directoryResults');out.innerHTML='<div class="hint">Searching verified providers…</div>';
    if(!apiReady()){out.innerHTML='<div class="result err" style="display:block">Directory is not connected yet. Please contact the organisation.</div>';return;}
    try{
      const data=await postJson('community-directory',{sector:$('directorySector').value,county:$('directoryCounty').value.trim(),latitude:directoryCoords?.[1]??null,longitude:directoryCoords?.[0]??null});
      if(!data.providers?.length){out.innerHTML='<div class="result info" style="display:block">No verified providers were found for this search. The network directory will expand as organisations are registered and verified.</div>';return;}
      out.innerHTML=data.providers.map(p=>`<div class="provider"><b>${escapeHtml(p.name)}</b> <span class="tag">Verified partner</span><div class="meta">${escapeHtml((p.sector||'').replaceAll('_',' '))} · ${escapeHtml(p.county||((p.coverage_counties||[]).join(', '))||'Coverage not specified')} · ${escapeHtml(p.coverage_notes||'')}${p.distance_km!==null&&p.distance_km!==undefined?` · about ${Number(p.distance_km).toFixed(1)} km away (straight-line)`:''}</div>${p.latitude!==null&&p.latitude!==undefined&&p.longitude!==null&&p.longitude!==undefined?`<a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.latitude},${p.longitude}`)}" target="_blank" rel="noopener">Directions ↗</a>`:''}${p.phone?`<a href="tel:${escapeHtml(p.phone)}">☎ ${escapeHtml(p.phone)}</a>`:''}${p.email?`<a href="mailto:${escapeHtml(p.email)}">✉ Email</a>`:''}${p.website?`<a href="${escapeHtml(p.website)}" target="_blank" rel="noopener">Website ↗</a>`:''}</div>`).join('')+`<p class="hint">${escapeHtml(data.notice||'Confirm provider availability before travelling.')}</p>`;
    }catch(err){out.innerHTML=`<div class="result err" style="display:block">${escapeHtml(err.message)}</div>`;}
  });

  $('directoryUseGps').addEventListener('click',()=>{
    if(!navigator.geolocation){$('directoryLocationHint').textContent='GPS is not available in this browser.';return;}
    $('directoryUseGps').disabled=true;$('directoryUseGps').textContent='Locating…';
    navigator.geolocation.getCurrentPosition(p=>{directoryCoords=[p.coords.longitude,p.coords.latitude];$('directoryLocationHint').textContent=`Location captured (about ${Math.round(p.coords.accuracy)} m accuracy). Results will be sorted by straight-line distance.`;$('directoryUseGps').disabled=false;$('directoryUseGps').textContent='◎ GPS';},()=>{$('directoryLocationHint').textContent='Could not access GPS. You can search by county instead.';$('directoryUseGps').disabled=false;$('directoryUseGps').textContent='◎ GPS';},{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
  });
  function distanceKm(aLat,aLon,bLat,bLon){
    const rad=n=>n*Math.PI/180, dLat=rad(bLat-aLat), dLon=rad(bLon-aLon);
    const h=Math.sin(dLat/2)**2+Math.cos(rad(aLat))*Math.cos(rad(bLat))*Math.sin(dLon/2)**2;
    return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
  }
  async function loadCommunityMap(){
    const note=$('communityMapNote');
    if(!apiReady()){note.textContent='The public map will be available after the cloud reporting service is configured.';return;}
    try{
      const data=await postJson('community-map',{org_id:orgId});
      const incidents=data.incidents||[];
      // The first successful refresh establishes a baseline; only later verified additions alert.
      if(communityMapHasBaseline&&communityAlertOptIn&&'Notification' in window&&Notification.permission==='granted'){
        incidents.forEach(item=>{
          if(!item.reference||knownCommunityRefs.has(item.reference)||!communityAlertLocation)return;
          const lat=Number(item.latitude),lon=Number(item.longitude);
          if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return;
          const distance=distanceKm(communityAlertLocation.latitude,communityAlertLocation.longitude,lat,lon);
          if(distance>communityAlertRadiusKm)return;
          const notice=new Notification('Nearby verified community report',{body:`${(item.sector||'Community issue').replaceAll('_',' ')} · ${item.county||'Nearby area'} · about ${distance.toFixed(1)} km away`});
          notice.onclick=()=>{window.focus();$('live-map').scrollIntoView({behavior:'smooth'});notice.close();};
        });
      }
      incidents.forEach(item=>{if(item.reference)knownCommunityRefs.add(item.reference);});
      communityMapHasBaseline=true;
      if(!window.L){note.textContent='The map library could not load. Verified reports are still available through the organisation.';return;}
      if(!communityMap){communityMap=L.map('communityMap').setView([-1.2864,36.8172],6);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(communityMap);}
      communityMarkers.forEach(m=>communityMap.removeLayer(m));communityMarkers=[];
      const bounds=[];
      incidents.forEach(item=>{
        const point=[Number(item.latitude),Number(item.longitude)];if(!Number.isFinite(point[0])||!Number.isFinite(point[1]))return;
        const popup=`<b>${escapeHtml(item.reference)}</b><br>${escapeHtml((item.sector||'').replaceAll('_',' '))} · ${escapeHtml((item.type||'').replaceAll('_',' '))}<br>${escapeHtml(item.location||item.county||'Location supplied')}<br><small>Verified · ${escapeHtml(item.status)}</small>`;
        const marker=L.circleMarker(point,{radius:8,color:'#078b76',weight:2,fillColor:'#24c4a5',fillOpacity:.72}).bindPopup(popup).addTo(communityMap);communityMarkers.push(marker);bounds.push(point);
      });
      if(bounds.length)communityMap.fitBounds(bounds,{padding:[24,24],maxZoom:13});
      note.textContent=`${(data.incidents||[]).length} verified open report(s) shown · Last refreshed ${new Date(data.checked_at).toLocaleTimeString()}. ${data.note||''}`;
      setTimeout(()=>communityMap.invalidateSize(),100);
    }catch(err){note.textContent=err.message||'Community map refresh failed.';}
  }
  $('refreshCommunityMap').addEventListener('click',loadCommunityMap);
  $('enableCommunityAlerts').addEventListener('click',async()=>{
    const button=$('enableCommunityAlerts');
    if(!('Notification' in window)){button.disabled=true;button.textContent='Browser alerts unsupported';return;}
    if(!navigator.geolocation){$('communityMapNote').textContent='This browser does not provide location access, so nearby alerts cannot be enabled. You can still refresh the verified community map.';return;}
    if(communityAlertOptIn){communityAlertOptIn=false;communityAlertLocation=null;button.textContent='Enable nearby alerts';button.title='Nearby alert subscription is off.';return;}
    const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
    if(permission!=='granted'){button.textContent=permission==='denied'?'Browser alerts blocked':'Enable nearby alerts';$('communityMapNote').textContent='Browser notification permission was not granted. You can still refresh the verified community map.';return;}
    button.disabled=true;button.textContent='Checking location…';
    navigator.geolocation.getCurrentPosition(position=>{
      communityAlertLocation={latitude:position.coords.latitude,longitude:position.coords.longitude};
      communityAlertRadiusKm=Math.max(1,Math.min(50,Number($('communityAlertRadius').value)||10));
      communityAlertOptIn=true;button.disabled=false;button.textContent='Disable nearby alerts';button.title=`Alerts for verified public-safe reports within ${communityAlertRadiusKm} km. Active only while this page remains open.`;
      $('communityMapNote').textContent=`Nearby alerts enabled within ${communityAlertRadiusKm} km of your current location. Your coordinates stay in this browser and are not sent to the reporting service for this alert feature.`;
    },()=>{button.disabled=false;button.textContent='Enable nearby alerts';$('communityMapNote').textContent='Location permission was not granted. Nearby alerts remain off; you can still view the map.';},{enableHighAccuracy:false,timeout:12000,maximumAge:300000});
  });
  $('communityAlertRadius').addEventListener('change',()=>{if(communityAlertOptIn)communityAlertRadiusKm=Math.max(1,Math.min(50,Number($('communityAlertRadius').value)||10));});
  function geocode(query) {
    const url=`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ke&q=${encodeURIComponent(query)}`;
    return fetch(url,{headers:{'Accept':'application/json'}}).then(r=>{if(!r.ok)throw new Error('The map search service could not be reached.');return r.json();}).then(rows=>{if(!rows.length)throw new Error(`Could not find: ${query}. Add a more specific location or landmark.`);return [Number(rows[0].lon),Number(rows[0].lat)];});
  }
  $('routeUseGps').addEventListener('click',()=>{
    if(!navigator.geolocation){$('routeOrigin').placeholder='GPS is not available. Enter a starting point.';return;}
    $('routeUseGps').disabled=true;$('routeUseGps').textContent='Locating…';
    navigator.geolocation.getCurrentPosition(async p=>{const coords=[p.coords.longitude,p.coords.latitude];$('routeOrigin').value=`My current location (${coords[1].toFixed(5)}, ${coords[0].toFixed(5)})`;$('routeOrigin').dataset.coords=JSON.stringify(coords);$('routeUseGps').disabled=false;$('routeUseGps').textContent='◎ GPS';},()=>{$('routeUseGps').disabled=false;$('routeUseGps').textContent='◎ GPS';alert('Unable to get your location. Enter a start point manually.');},{enableHighAccuracy:true,timeout:12000});
  });
  $('routeOrigin').addEventListener('input',()=>delete $('routeOrigin').dataset.coords);
  $('routeForm').addEventListener('submit',async e=>{
    e.preventDefault();const result=$('routeResult'),button=$('findRoutes'),out=$('routeOptions');
    if(!apiReady()){setResult(result,'err','The route service is not connected. Contact the organisation that shared this link.');return;}
    button.disabled=true;button.textContent='Finding route options…';out.innerHTML='';result.style.display='none';
    try{
      let origin= $('routeOrigin').dataset.coords?JSON.parse($('routeOrigin').dataset.coords):await geocode($('routeOrigin').value.trim());
      await new Promise(resolve=>setTimeout(resolve,1100));
      const destination=await geocode($('routeDestinationText').value.trim());
      const data=await postJson('community-route',{org_id:orgId,origin,destination});
      setResult(result,'info',escapeHtml(data.warning||'Route options are estimates. Check official road information before travelling.'));
      out.innerHTML=(data.routes||[]).map(r=>`<div class="routeitem ${r.nearby_reports?.length?'warn':''}"><div class="statusrow"><b>Route ${r.route_id} ${r.labels?.length?`· ${escapeHtml(r.labels.join(' / '))}`:''}</b><span class="statuspill">${(Number(r.distance_m)/1000).toFixed(1)} km</span></div><small>Estimated travel time: ${Math.round(Number(r.duration_s)/60)} minutes</small>${r.nearby_reports?.length?`<small style="color:#95631b">⚠ ${r.nearby_reports.length} nearby community report(s): ${r.nearby_reports.map(h=>`${escapeHtml(h.type)} (${Math.round(h.distance_m)} m)`).join(', ')}</small>`:'<small>No nearby reports were matched in the available community data. This does not mean the route is clear.</small>'}</div>`).join('');
      drawRoutes(data.routes||[]);
    }catch(err){setResult(result,'err',escapeHtml(err.message||'Route search failed.'));}
    finally{button.disabled=false;button.textContent='Find route options →';}
  });
  function drawRoutes(routes){
    const mapEl=$('routeMap');if(!window.L||!routes.length){mapEl.style.display='none';return;}mapEl.style.display='block';
    if(!routeMap){routeMap=L.map(mapEl).setView([-1.2864,36.8172],12);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(routeMap);}
    routeLayers.forEach(l=>routeMap.removeLayer(l));routeLayers=[];const points=[];
    routes.forEach((r,i)=>{const coords=(r.coordinates||[]).map(p=>[p[1],p[0]]);if(coords.length){const line=L.polyline(coords,{weight:i===0?6:4,opacity:i===0?.9:.55,dashArray:i===0?null:'7 7'}).addTo(routeMap);routeLayers.push(line);coords.forEach(p=>points.push(p));}
      (r.nearby_reports||[]).forEach(h=>{const marker=L.circleMarker([Number(h.latitude),Number(h.longitude)],{radius:6,color:'#c34f39',fillOpacity:.7}).bindPopup(`${escapeHtml(h.reference)} · ${escapeHtml(h.type)}`).addTo(routeMap);routeLayers.push(marker);});
    });
    if(points.length)routeMap.fitBounds(points,{padding:[20,20]});setTimeout(()=>routeMap.invalidateSize(),150);
  }

  $('year').textContent=new Date().getFullYear();renderSectors();connectionNotice();showOfflineQueue();if(navigator.onLine)flushOfflineQueue();if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./service-worker.js').catch(()=>{});loadCommunityMap();setInterval(loadCommunityMap,60000);
})();
