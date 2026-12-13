export class FlickerDetector{
 constructor(root=null,{enabled=false,historyLimit=720,eventLimit=400,logWarnings=true}={}){
  this.root=root;this.enabled=!!enabled;this.historyLimit=historyLimit;this.eventLimit=eventLimit;this.logWarnings=logWarnings;
  this.events=[];this.frames=[];this.gaps=[];this.lastEntityIds=new Set();this.lastVisibleIds=new Set();
  this.pendingTimers=new Map();this.frameNumber=0;this.lastPanelUpdate=0;this.disposed=false;
  this.totals={unexplainedGaps:0,expectedCulls:0,expectedHidden:0,resizeObserverEvents:0,canvasResizes:0,webglResizeRequests:0,renderTargetResizeRequests:0,timerFires:0};
  this.panel=null;
  if(root&&typeof document!=='undefined'){
   this.panel=document.createElement('pre');this.panel.id='fantasy-veil-flicker-detector';this.panel.hidden=true;
   this.panel.style.cssText='position:fixed;z-index:158;left:10px;bottom:10px;width:min(570px,96vw);max-height:48vh;overflow:auto;margin:0;padding:11px 13px;border:1px solid #f0cf82aa;border-radius:7px;background:#04140ff5;color:#e9e5c9;font:700 10px/1.5 ui-monospace,monospace;white-space:pre-wrap;pointer-events:none;box-shadow:0 12px 38px #000b';
   root.appendChild(this.panel);
  }
 }
 now(){return typeof performance!=='undefined'?performance.now():Date.now()}
 recordEvent(type,details={}){
  if(this.disposed)return null;
  const event={time:this.now(),type,details};this.events.push(event);
  if(this.events.length>this.eventLimit)this.events.shift();
  if(type==='resize-observer')this.totals.resizeObserverEvents++;
  if(type==='canvas-resize')this.totals.canvasResizes++;
  if(type==='webgl-resize-request')this.totals.webglResizeRequests++;
  if(type==='render-target-resize-request')this.totals.renderTargetResizeRequests++;
  if(type==='timer-fired')this.totals.timerFires++;
  return event;
 }
 scheduleTimeout(callback,delay,label='timeout'){
  const handle=window.setTimeout(()=>{
   const info=this.pendingTimers.get(handle);this.pendingTimers.delete(handle);
   this.recordEvent('timer-fired',{label,delay,pending:this.pendingTimers.size,scheduledAt:info?.scheduledAt??null});callback();
  },delay);
  this.pendingTimers.set(handle,{label,delay,scheduledAt:this.now()});
  this.recordEvent('timer-scheduled',{label,delay,pending:this.pendingTimers.size});return handle;
 }
 clearTimeout(handle,label='cleared'){
  const info=this.pendingTimers.get(handle);
  if(info){this.pendingTimers.delete(handle);this.recordEvent('timer-cleared',{label:info.label||label,pending:this.pendingTimers.size})}
  window.clearTimeout(handle);
 }
 toSet(value){return value instanceof Set?value:new Set(value||[])}
 recordFrame(frame){
  if(!this.enabled||this.disposed)return null;
  const time=Number.isFinite(frame.time)?frame.time:this.now();
  const entities=this.toSet(frame.entityIds),drawn=this.toSet(frame.drawnIds),culled=this.toSet(frame.culledIds),hidden=this.toSet(frame.hiddenIds);
  const recent=this.events.filter(e=>e.time<=time&&time-e.time<=1000);
  const added=[],removed=[];
  for(const id of entities)if(!this.lastEntityIds.has(id))added.push(id);
  for(const id of this.lastEntityIds)if(!entities.has(id))removed.push(id);
  const row={frame:++this.frameNumber,time,mode:frame.mode||'unknown',simEntities:frame.simEntityCount??entities.size,
   rendererEntities:frame.rendererEntityCount??entities.size,spritesCreated:frame.spritesCreated??0,spritesDestroyed:frame.spritesDestroyed??0,
   recordsAdded:added.length,recordsRemoved:removed.length,visible:drawn.size,culled:culled.size,hidden:hidden.size,
   atlasPages:frame.atlasPages??0,textureUploads:frame.textureUploads??null,renderTargetResizes:frame.renderTargetRecreations??0,
   canvasResizes:frame.canvasResizes??0,poolAcquire:frame.poolAcquire??0,poolRelease:frame.poolRelease??0,
   pendingTimers:this.pendingTimers.size,timersFiredLast1000ms:recent.filter(e=>e.type==='timer-fired').length,errors:frame.errors??0};
  const frameGaps=[];
  for(const id of this.lastVisibleIds){
   if(!entities.has(id)||drawn.has(id))continue;
   const reason=culled.has(id)?'expected-cull':hidden.has(id)?'expected-hidden':'unexplained-not-drawn';
   const correlatedEvents=recent.map(e=>({ageMs:+(time-e.time).toFixed(1),type:e.type,details:e.details}));
   const gap={time,frame:this.frameNumber,id,mode:row.mode,reason,simEntities:row.simEntities,visibleNow:drawn.size,
    culledNow:culled.size,hiddenNow:hidden.size,correlatedEvents,stack:new Error('Previously visible live entity was not drawn: '+id).stack};
   frameGaps.push(gap);this.gaps.push(gap);
   if(reason==='expected-cull')this.totals.expectedCulls++;
   else if(reason==='expected-hidden')this.totals.expectedHidden++;
   else{this.totals.unexplainedGaps++;if(this.logWarnings){
    console.warn('[Fantasy Veil Flicker Detector] Previously visible live entity was not drawn.',gap);
    if(correlatedEvents.length)console.table(correlatedEvents);console.trace('[Fantasy Veil Flicker Detector] '+id);
   }}
  }
  if(this.gaps.length>this.historyLimit)this.gaps.splice(0,this.gaps.length-this.historyLimit);
  this.frames.push(row);if(this.frames.length>this.historyLimit)this.frames.shift();
  this.lastEntityIds=new Set(entities);this.lastVisibleIds=new Set(drawn);
  if(this.panel&&time-this.lastPanelUpdate>160){this.lastPanelUpdate=time;this.panel.hidden=!this.enabled;if(this.enabled)this.panel.textContent=this.format()}
  return {frame:row,gaps:frameGaps};
 }
 toggle(value=!this.enabled){
  this.enabled=!!value;if(this.panel){this.panel.hidden=!this.enabled;if(this.enabled)this.panel.textContent=this.format()}
  this.recordEvent('flicker-detector-toggle',{enabled:this.enabled});return this.enabled;
 }
 format(){
  const out=['FANTASY VEIL · FLICKER DETECTOR · '+(this.enabled?'ON':'OFF'),
   'FRAME '+this.frameNumber+' · UNEXPLAINED GAPS '+this.totals.unexplainedGaps,
   'EXPECTED CULLS '+this.totals.expectedCulls+' · GAMEPLAY HIDES '+this.totals.expectedHidden,
   'RESIZE OBS '+this.totals.resizeObserverEvents+' · CANVAS RESIZES '+this.totals.canvasResizes,
   'WEBGL RESIZE '+this.totals.webglResizeRequests+' · TARGET RESIZE REQUESTS '+this.totals.renderTargetResizeRequests,
   'TIMERS FIRED '+this.totals.timerFires+' · PENDING '+this.pendingTimers.size,'RECENT FRAMES:'];
  for(const f of this.frames.slice(-8))out.push('#'+f.frame+' '+f.mode+' SIM '+f.simEntities+' DRAW '+f.visible+' CULL '+f.culled+' ATLAS '+f.atlasPages+' POOL '+f.poolAcquire+'/'+f.poolRelease+' TIMER '+f.timersFiredLast1000ms);
  const recent=this.gaps.slice(-4);
  if(recent.length){out.push('VISIBILITY GAPS:');for(const g of recent)out.push('#'+g.frame+' '+g.id+' · '+g.reason+' · '+g.correlatedEvents.map(e=>e.type).join(', '))}
  else out.push('No previous-frame visibility gaps recorded.');
  return out.join('\n');
 }
 printReport(){
  const frames=this.frames.slice(-240).map(f=>({...f}));
  const gaps=this.gaps.slice(-60).map(g=>({frame:g.frame,mode:g.mode,id:g.id,reason:g.reason,events:g.correlatedEvents.map(e=>e.type).join(', ')}));
  const events=this.events.slice(-160).map(e=>({ms:+e.time.toFixed(1),type:e.type,details:JSON.stringify(e.details)}));
  console.group('[Fantasy Veil] Flicker correlation report');console.table(frames);console.table(gaps);console.table(events);
  console.info('Totals',this.totals,'pending timers',this.pendingTimers.size);console.groupEnd();
  return {frames,gaps,events,totals:{...this.totals},pendingTimers:this.pendingTimers.size};
 }
 dispose(){
  this.disposed=true;for(const handle of this.pendingTimers.keys())window.clearTimeout(handle);
  this.pendingTimers.clear();this.panel?.remove();this.frames.length=0;this.gaps.length=0;this.events.length=0;
  this.lastEntityIds.clear();this.lastVisibleIds.clear();
 }
}
