export class UIController{
 constructor(app,registry,events){this.app=app;this.registry=registry;this.events=events;this.el=id=>document.getElementById(id);this.subReturnsToGame=false;this.bind();this.buildWardCards();this.events.on('onEssenceChanged',()=>this.refreshHUD());this.events.on('onTowerSelected',e=>this.showTower(e.tower));this.events.on('onTowerBuilt',()=>this.toast('WARD AWAKENED'));this.events.on('onTowerUpgraded',e=>this.toast('WARD UPGRADED · TIER '+e.level));this.events.on('onWaveStart',e=>{this.refreshHUD();this.toast('WAVE '+e.wave+' · THE RIFT STIRS')});this.events.on('onWaveClear',e=>{this.refreshHUD();this.toast('WAVE CLEARED · +'+e.reward+' ESSENCE')});this.events.on('onAbilityCast',e=>this.toast(e.definition.name+' AWAKENED'));this.events.on('onExpeditionEnd',e=>this.showResult(e));this.events.on('onHeartrootDamaged',()=>this.refreshHUD());this.events.on('onBestiaryDiscovered',()=>this.toast('NEW FIELD CODEX ENTRY'))}
 bind(){
  this.el('new-expedition').onclick=()=>this.showScreen('maps');
  this.el('continue-expedition').onclick=()=>this.app.continueExpedition();
  this.el('sub-back').onclick=()=>{if(this.subReturnsToGame){this.subReturnsToGame=false;this.app.resume();this.enterGame()}else this.showMenu()};
  this.el('pause-button').onclick=()=>this.app.pause();
  this.el('resume-game').onclick=()=>this.app.resume();
  this.el('pause-to-menu').onclick=()=>this.app.returnToMenu();
  this.el('settings-button').onclick=()=>this.showScreen('settings');
  this.el('camera-mode-button').onclick=()=>this.app.setCameraMode(this.app.renderModes.mode==='fixed2d'?'free25d':'fixed2d');
  this.el('camera-recenter-button').onclick=()=>this.app.recenterCamera();
  this.el('speed-button').onclick=()=>{const speed=this.app.setSpeed();this.el('speed-button').textContent=speed+'×'};
  this.el('start-wave').onclick=()=>this.app.session?.startWave(false);
  this.el('early-wave').onclick=()=>this.app.session?.startWave(true);
  this.el('target-button').onclick=()=>{const mode=this.app.session?.cycleTarget();this.el('target-button').textContent='TARGET: '+String(mode||'first').toUpperCase()};
  this.el('auto-button').onclick=()=>{const v=!this.app.session?.autoStart;this.app.session?.setAutoStart(v);this.el('auto-button').textContent='AUTO: '+(v?'ON':'OFF')};
  this.el('upgrade-tower').onclick=()=>this.app.upgradeSelected();
  this.el('sell-tower').onclick=()=>this.app.sellSelected();
  this.el('specialize-a').onclick=()=>this.app.upgradeSelected('A');
  this.el('specialize-b').onclick=()=>this.app.upgradeSelected('B');
  this.el('retry-game').onclick=()=>this.app.restart();
  this.el('result-to-menu').onclick=()=>this.app.returnToMenu();
  this.el('dialogue-next').onclick=()=>this.app.story?.next();
  this.el('dialogue-skip').onclick=()=>this.app.story?.skip();
  document.querySelectorAll('[data-screen]').forEach(b=>b.addEventListener('click',()=>this.showScreen(b.dataset.screen)));
  document.querySelectorAll('[data-ability]').forEach(b=>b.addEventListener('click',()=>this.app.castAbility(b.dataset.ability)));
  this.el('portrait-continue').onclick=()=>{this.app.forcePortrait=true;this.el('orientation-screen').hidden=true};
  this.el('debug-add-essence').onclick=()=>{if(this.app.session){this.app.session.essence+=500;this.app.session.essenceChanged()}};
  this.el('debug-spawn').onclick=()=>this.app.debugSpawn();
  this.el('debug-skip').onclick=()=>this.app.debugSkipWave();
  window.addEventListener('keydown',e=>{if(e.key==='F3'){this.el('debug-panel').hidden=!this.el('debug-panel').hidden;this.app.renderModes?.setProfilerVisible(!(this.app.renderModes.mode==='fixed2d'?this.app.renderModes.fixed.profilerVisible:this.app.renderer.profileVisible))}if(e.key==='Escape'&&this.app.state.current==='Playing')this.app.pause()});
 }
 buildWardCards(){
  const host=this.el('ward-cards');host.innerHTML='';
  const unlocked=this.app.profile.unlockedTowers||['verdant','sunwell','aether'];Object.values(this.registry.data.towers).filter(def=>unlocked.includes(def.id)).forEach(def=>{const button=document.createElement('button');button.className='ward-card';button.dataset.tower=def.id;button.innerHTML='<i>'+({verdant:'❧',sunwell:'☼',aether:'✧',bramble:'♧',emberbloom:'✹',moonwell:'◉'}[def.id]||'✧')+'</i><span><b>'+def.name.toUpperCase()+'</b><small>'+def.role.toUpperCase()+'</small><em>✧ '+def.cost+'</em></span>';
   button.onclick=()=>{this.hostSelected=def.id;host.querySelectorAll('.ward-card').forEach(b=>b.classList.toggle('selected',b===button));this.app.selectBuildTower(def.id);this.el('selection-hint').textContent='Choose a build stone · '+def.name};
   host.appendChild(button);
  });
 }
 refreshHUD(){
  const s=this.app.session;if(!s)return;
  this.el('heart-value').textContent='♥ '+s.heart;this.el('essence-value').textContent='✧ '+Math.floor(s.essence);this.el('wave-value').textContent='WAVE '+s.wave+' / 20';this.el('heart-bar').style.width=(s.heart/s.maxHeart*100)+'%';this.el('wave-bar').style.width=(s.wave/20*100)+'%';
  this.el('start-wave').disabled=s.waves.running;this.el('early-wave').disabled=s.waves.running;
  document.querySelectorAll('.ward-card').forEach(b=>{const def=this.registry.tower(b.dataset.tower);b.disabled=s.essence<def.cost&&!s.waves.running});
  Object.entries(s.abilities.cooldowns).forEach(([id,remaining])=>{const button=document.querySelector('[data-ability="'+id+'"]');if(button){button.disabled=remaining>0;button.querySelector('small').textContent=remaining>0?Math.ceil(remaining)+'s':'READY'}});
 }
 showTower(tower){
  const panel=this.el('tower-context');if(!tower){panel.hidden=true;return}
  panel.hidden=false;this.el('tower-context-title').textContent=tower.def.name.toUpperCase()+' · TIER '+tower.level;
  this.el('tower-context-desc').textContent=tower.def.role+' · '+tower.def.damageType+' · '+tower.bonus;
  const upgrade=this.el('upgrade-tower'),a=this.el('specialize-a'),b=this.el('specialize-b');
  if(tower.level===2&&!tower.branch){upgrade.hidden=true;a.hidden=false;b.hidden=false;const options=tower.def.upgrades[1].branches;a.textContent='A · '+options.A.name;b.textContent='B · '+options.B.name}
  else{upgrade.hidden=false;a.hidden=true;b.hidden=true;const next=tower.def.upgrades[tower.level-1];upgrade.textContent=tower.level>=3?'MAX TIER':'UPGRADE · ✧ '+(next?.cost||0);upgrade.disabled=tower.level>=3}
  this.el('selection-hint').textContent=tower.def.name+' selected';
 }
 showMenu(){
  this.app.state.set('Menu',true);this.el('menu-screen').hidden=false;this.el('sub-screen').hidden=true;this.el('hud-top').hidden=true;this.el('ward-bar').hidden=true;this.el('wave-preview').hidden=true;this.el('ability-tray').hidden=true;this.el('tower-context').hidden=true;this.el('pause-screen').hidden=true;this.el('result-screen').hidden=true;this.el('continue-expedition').hidden=!this.app.hasSave;this.el('orientation-screen').hidden=true;this.el('dialogue-box').hidden=true;
 }
 showScreen(name){
  if(name==='settings'&&(this.app.state.current==='Playing'||this.app.state.current==='Paused')){
   this.subReturnsToGame=true;
   if(this.app.state.current==='Playing'){this.app.session.paused=true;this.app.state.set('Paused',true)}
  }else this.subReturnsToGame=false;
  const nextState=({maps:'MapSelect',codex:'Codex',talents:'Talents',settings:'Settings',howto:'HowTo'})[name];if(nextState&&this.app.state.can(nextState))this.app.state.set(nextState);
  this.el('menu-screen').hidden=true;this.el('sub-screen').hidden=false;const host=this.el('sub-content');host.innerHTML='';
  if(name==='maps'){
   const maps=this.app.mapList();
   host.innerHTML='<p class="eyebrow">CHOOSE YOUR EXPEDITION</p><h2>REALM ATLAS</h2><div class="entry-grid">'+maps.map(m=>{
    const unlocked=m.chapter===1||!!this.app.profile.chapters?.[m.chapter-1]?.complete;
    return '<button class="entry-card map-choice" data-map="'+m.id+'" '+(unlocked?'':'disabled')+'><b>CHAPTER '+m.chapter+(unlocked?'':' · SEALED')+'</b><span>'+m.name+'<br>'+m.subtitle+'</span></button>';
   }).join('')+'</div>';
   host.querySelectorAll('[data-map]:not(:disabled)').forEach(b=>b.onclick=()=>{this.app.state.set('Loadout',true);this.app.startExpedition(b.dataset.map)});
  }
  else if(name==='codex'){const seen=this.app.profile.bestiary||[];host.innerHTML='<p class="eyebrow">ARCHIVES OF THE VEIL</p><h2>FIELD CODEX</h2><p>Creatures encountered during your Expeditions are recorded here.</p><div class="entry-grid">'+Object.values(this.registry.data.enemies).map(e=>'<article class="entry-card"><b>'+(seen.includes(e.id)?e.name:'UNKNOWN PRESENCE')+'</b><span>'+(seen.includes(e.id)?e.lore:'Unrecorded. Encounter this presence to reveal its lore.')+'</span></article>').join('')+'</div>'}
  else if(name==='talents'){
   const items=Object.values(this.registry.data.items||{}).filter(item=>item.type==='talent');
   host.innerHTML='<p class="eyebrow">LONG-TERM PROGRESSION · '+(this.app.profile.talentPoints||0)+' AVAILABLE POINTS</p><h2>GROVE TALENTS</h2><p>Spend chapter-earned Talent Points to strengthen future Expeditions.</p><div class="entry-grid">'+items.map(item=>'<article class="entry-card"><b>'+item.name.toUpperCase()+'</b><span>'+item.lore+'<br>RANK '+(this.app.profile.talents[item.id]||0)+' / '+item.maxRank+'</span><button class="btn btn-mini" data-talent="'+item.id+'" '+((this.app.profile.talents[item.id]||0)>=item.maxRank?'disabled':'')+'>UPGRADE · '+item.cost+' POINT</button></article>').join('')+'</div>';
   host.querySelectorAll('[data-talent]').forEach(b=>b.onclick=()=>{const item=this.registry.data.items[b.dataset.talent];if(this.app.buyTalent(b.dataset.talent,item.cost))this.showScreen('talents');else this.toast('NOT ENOUGH TALENT POINTS')})
  }
  else if(name==='howto'){host.innerHTML='<p class="eyebrow">FIELD GUIDE</p><h2>HOW TO PLAY</h2><h3>BUILD THE DEFENCE</h3><p>Select a Guardian Ward card, then tap an unoccupied sacred stone on the diorama. High-ground stones improve range; sacred stones increase power.</p><h3>READ THE RIFT</h3><p>Use the wave preview to see what is approaching. Ground and airborne creatures follow different routes. Aether wards can engage airborne foes.</p><h3>UPGRADE AND ADAPT</h3><p>Select a built Ward to upgrade it, choose a Tier III specialization, change its targeting order, or sell it for a partial Essence refund.</p><h3>USE YOUR ABILITIES</h3><p>Root Snare slows ground units, Sunburst strikes a cluster, and Veil Shift accelerates your Wards for a short time.</p><h3>CAMERA · DIORAMA CONTROLS</h3><p>Drag with one finger to pan across the island. Pinch with two fingers to zoom continuously. Twist two fingers to orbit around the diorama; move the pair up or down to adjust the viewing angle. The camera is clamped to the island and its surrounding sea, so you cannot drift into an endless void. Landscape orientation is recommended.</p>'}
  else if(name==='settings'){host.innerHTML='<p class="eyebrow">REALM PREFERENCES</p><h2>SETTINGS</h2><div class="setting-row"><label for="camera-mode-select">CAMERA MODE</label><select id="camera-mode-select"><option value="free25d">2.5D FREE CAMERA</option><option value="fixed2d">2D FIXED CAMERA</option></select></div><div class="setting-row"><label for="quality-select">3D RENDER QUALITY</label><select id="quality-select"><option>Ultra</option><option>High</option><option>Medium</option></select></div><div class="setting-row"><label for="volume-master">MASTER VOLUME</label><input id="volume-master" type="range" min="0" max="1" step=".05"></div><div class="setting-row"><label for="volume-music">MUSIC</label><input id="volume-music" type="range" min="0" max="1" step=".05"></div><div class="setting-row"><label for="volume-ambient">AMBIENT</label><input id="volume-ambient" type="range" min="0" max="1" step=".05"></div><div class="setting-row"><label for="volume-effects">SOUND EFFECTS</label><input id="volume-effects" type="range" min="0" max="1" step=".05"></div><div class="setting-row"><span>FULLSCREEN</span><button id="fullscreen-toggle">ENTER</button></div><div class="setting-row"><span>LANDSCAPE ORIENTATION</span><button id="orientation-toggle">REQUEST</button></div><div class="setting-row"><span>PERFORMANCE MONITOR</span><button id="profiler-toggle">SHOW / HIDE</button></div><p>Dynamic resolution adjusts render-buffer resolution only; it does not reduce texture or model detail. The performance monitor reports the current frame and renderer statistics. GPU time and JS heap are shown only when your browser exposes those measurements.</p>';
   const settings=this.app.profile.settings||{};this.el('camera-mode-select').value=this.app.renderModes?.mode||settings.cameraMode||'free25d';this.el('camera-mode-select').onchange=e=>this.app.setCameraMode(e.target.value);this.el('quality-select').value=settings.quality||'Ultra';['master','music','ambient','effects'].forEach(key=>{const e=this.el('volume-'+key);e.value=this.app.audio.volumes[key]??.5;e.oninput=()=>this.app.audio.setVolume(key,Number(e.value))});this.el('quality-select').onchange=e=>this.app.setQuality(e.target.value);this.el('fullscreen-toggle').onclick=()=>this.app.fullscreen();this.el('orientation-toggle').onclick=()=>this.app.lockLandscape();const profileOn=this.app.renderModes.mode==='fixed2d'?this.app.renderModes.fixed.profilerVisible:this.app.renderer.profileVisible;this.el('profiler-toggle').textContent=profileOn?'HIDE':'SHOW';this.el('profiler-toggle').onclick=()=>{const visible=!(this.app.renderModes.mode==='fixed2d'?this.app.renderModes.fixed.profilerVisible:this.app.renderer.profileVisible);this.app.renderModes.setProfilerVisible(visible);this.el('profiler-toggle').textContent=visible?'HIDE':'SHOW'} }
  else host.innerHTML='<p class="eyebrow">FANTASY VEIL</p><h2>BEYOND THE VEIL</h2><p>A living enchanted grove, an ancient Heartroot, and an expanding world of lore and Expeditions.</p>';
  this.el('sub-back').textContent=this.subReturnsToGame?'← RETURN TO EXPEDITION':'← REALM MENU';
 }
 enterGame(){
  this.el('menu-screen').hidden=true;this.el('sub-screen').hidden=true;this.el('pause-screen').hidden=true;this.el('result-screen').hidden=true;this.el('hud-top').hidden=false;this.el('ward-bar').hidden=false;this.el('wave-preview').hidden=false;this.el('ability-tray').hidden=false;this.el('tower-context').hidden=true;this.refreshHUD();this.renderPreview();this.refreshCameraMode();this.checkOrientation();
 }
 renderPreview(){
  const wave=this.app.session?.wave||0;const list=this.app.session?.waves.makeWave(wave+1)||[];this.el('preview-list').innerHTML=list.map(g=>'<div>'+g.count+' × '+(this.registry.enemy(g.enemy)?.name||g.enemy)+'</div>').join('')||'<div>The grove is quiet.</div>';
 }
 checkOrientation(){const show=innerHeight>innerWidth&&!this.app.forcePortrait;this.el('orientation-screen').hidden=!show}
 refreshCameraMode(){const mode=this.app.renderModes?.mode||'free25d';const button=this.el('camera-mode-button');if(button)button.textContent=mode==='fixed2d'?'2D':'2.5D';const select=this.el('camera-mode-select');if(select&&document.activeElement!==select)select.value=mode}
 showPause(){this.el('pause-screen').hidden=false}
 showResult(result){this.el('result-screen').hidden=false;this.el('result-title').textContent=result.victory?'THE HEARTROOT ENDURES':'THE GROVE HAS FALLEN';this.el('result-summary').textContent='Expedition complete · '+result.wave+' waves · '+result.kills+' rift creatures · Heartroot '+result.heart+'/'+this.app.session.maxHeart;this.el('result-stars').textContent='✦ '.repeat(result.stars||0)}
 showDialogue(line,meta={}){
  const panel=this.el('dialogue-box');
  if(!line){panel.hidden=true;return}
  this.el('dialogue-speaker').textContent=(line.speaker||'THE VEIL').toUpperCase();
  this.el('dialogue-line').textContent=line.text||'';
  this.el('dialogue-portrait').textContent=(line.speaker||'✧').trim().slice(0,1).toUpperCase();
  this.el('dialogue-progress').textContent=meta.remaining?('THE STORY CONTINUES · '+meta.remaining+' MORE'):'THE VEILBOUND GROVE';
  panel.hidden=false;
 }
 toast(message){const e=this.el('toast');e.textContent=message;e.classList.add('visible');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>e.classList.remove('visible'),2100)}
 updateDebug(){if(this.el('debug-panel').hidden||!this.app.renderer)return;if(this.app.renderModes?.mode==='fixed2d'){const r=this.app.renderModes.fixed;this.el('debug-stats').textContent='FPS '+r.fps.toFixed(0)+' · Canvas ops '+r.canvasOps+' · Sprites '+r.spriteCount;return}const s=this.app.renderer.stats;this.el('debug-stats').textContent='FPS '+this.app.renderer.fps.toFixed(0)+' · Draw calls '+s.calls+' · Triangles '+s.triangles}
}