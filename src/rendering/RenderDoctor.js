/** Per-frame renderer diagnostics with low-frequency DOM updates and rate-limited warnings. */
export class RenderDoctor{
 constructor(root){
  this.root=root;this.errors=[];this.warningKeys=new Map();this.visible=false;this.lastUiUpdate=0;
  this.metrics={presentation:'2D FIXED',frame:0,simulatedEntities:0,rendererEntities:0,visibleSprites:0,culledEntities:0,
   atlasPages:0,atlasFrames:0,textureUploads:0,poolAcquires:0,poolReleases:0,mapBakes:0,atlasBakes:0,
   bakeAfterReady:0,duplicateIds:0,errors:0,fps:0,frameMs:0};
  this.panel=document.createElement('pre');this.panel.id='fantasy-render-doctor';this.panel.hidden=true;
  this.panel.style.cssText='position:fixed;z-index:155;right:10px;bottom:10px;max-width:min(420px,94vw);max-height:46vh;overflow:auto;margin:0;padding:10px 12px;border:1px solid #9ccf9e88;border-radius:7px;background:#06170ff2;color:#dcebd5;font:700 10px/1.55 ui-monospace,monospace;white-space:pre-wrap;pointer-events:none;box-shadow:0 8px 26px #0009';
  root.appendChild(this.panel);
 }
 warn(key,message){
  const now=performance.now(),last=this.warningKeys.get(key)||0;
  if(now-last<2000)return;
  this.warningKeys.set(key,now);console.warn('[Fantasy Veil Render Doctor] '+message);
 }
 reportError(error,phase='render'){
  this.metrics.errors++;const message=String(error?.stack||error?.message||error);
  this.errors.push({time:Date.now(),phase,message});if(this.errors.length>8)this.errors.shift();
  console.error('[Fantasy Veil Render Doctor]['+phase+']',error);
 }
 record(stats){
  Object.assign(this.metrics,stats);this.metrics.frame++;
  const m=this.metrics;
  if(m.simulatedEntities!==m.rendererEntities)this.warn('entity-count','simulation/rendered entity count mismatch: '+m.simulatedEntities+' vs '+m.rendererEntities);
  if(m.rendererEntities!==m.visibleSprites+m.culledEntities)this.warn('visible-count','renderer reconciliation failed: '+m.rendererEntities+' != '+m.visibleSprites+' + '+m.culledEntities);
  if(m.duplicateIds)this.warn('duplicate-ids','duplicate entity IDs detected: '+m.duplicateIds);
  if(m.textureUploads>0)this.warn('texture-upload','unexpected texture upload observed in active gameplay frame');
  if(m.bakeAfterReady>0)this.warn('runtime-bake','map or sprite atlas re-baked after renderer-ready state');
  if(this.visible&&performance.now()-this.lastUiUpdate>160){
   this.lastUiUpdate=performance.now();this.panel.textContent=this.format();
  }
 }
 format(){
  const m=this.metrics;
  const uploads=m.textureUploads===null?'N/A (renderer API)':String(m.textureUploads)+'/FRAME';
  const draws=m.drawCalls===null||m.drawCalls===undefined?'N/A':m.drawCalls;
  const triangles=m.triangles===null||m.triangles===undefined?'N/A':m.triangles;
  const canvasOps=m.canvasOps===null||m.canvasOps===undefined?'N/A':m.canvasOps;
  const renderCpu=m.renderCpuMs===null||m.renderCpuMs===undefined?'N/A':m.renderCpuMs.toFixed(2)+' ms';
  return 'FANTASY VEIL · RENDER DOCTOR · '+(m.presentation||'RENDERER')+'\n'+
   'FRAME '+m.frame+' · '+m.fps.toFixed(1)+' FPS · '+m.frameMs.toFixed(2)+' ms\n'+
   'SIM '+m.simulatedEntities+' · TRACKED '+m.rendererEntities+' · VISIBLE '+m.visibleSprites+' · CULLED '+m.culledEntities+'\n'+
   'ATLAS '+m.atlasPages+' PAGE(S) · '+m.atlasFrames+' FRAMES · UPLOADS '+uploads+'\n'+
   'DRAW CALLS '+draws+' · TRIANGLES '+triangles+' · CANVAS OPS '+canvasOps+'\n'+
   'RENDER CPU '+renderCpu+'\n'+
   'POOL ACQUIRE '+m.poolAcquires+' · RELEASE '+m.poolReleases+'\n'+
   'MAP BAKES '+m.mapBakes+' · ATLAS BAKES '+m.atlasBakes+' · POST-READY '+m.bakeAfterReady+'\n'+
   'DUPLICATE IDS '+m.duplicateIds+' · ERRORS '+m.errors+'\n'+
   (this.errors.length?'LAST ERROR: '+this.errors[this.errors.length-1].phase+' · '+this.errors[this.errors.length-1].message.slice(0,180):'NO RENDER ERRORS RECORDED');
 }
 toggle(value=!this.visible){this.visible=!!value;this.panel.hidden=!this.visible;if(this.visible)this.panel.textContent=this.format();return this.visible}
 dispose(){this.panel.remove();this.errors.length=0;this.warningKeys.clear()}
}
