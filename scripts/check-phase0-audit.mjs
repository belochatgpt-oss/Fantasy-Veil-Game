import {readFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {FlickerDetector} from '../src/rendering/FlickerDetector.js';

const detector=new FlickerDetector(null,{enabled:true,logWarnings:false});
detector.recordFrame({time:100,mode:'2D FIXED',entityIds:['enemy-1','ward-1'],drawnIds:['enemy-1','ward-1'],culledIds:[],hiddenIds:[],simEntityCount:2});
const missing=detector.recordFrame({time:116,mode:'2D FIXED',entityIds:['enemy-1','ward-1'],drawnIds:['ward-1'],culledIds:[],hiddenIds:[],simEntityCount:2});
assert.equal(missing.gaps.length,1,'Previously visible live entities missing on the next frame must be detected');
assert.equal(missing.gaps[0].id,'enemy-1');
assert.equal(missing.gaps[0].reason,'unexplained-not-drawn');
detector.recordEvent('canvas-resize',{width:800,height:400});
const culled=detector.recordFrame({time:132,mode:'2D FIXED',entityIds:['enemy-1','ward-1'],drawnIds:['ward-1'],culledIds:['enemy-1'],hiddenIds:[],simEntityCount:2});
assert.equal(culled.gaps.length,0,'Explicit offscreen culls must not be classified as unexplained');
const hidden=detector.recordFrame({time:148,mode:'2D FIXED',entityIds:['enemy-1','ward-1'],drawnIds:['ward-1'],culledIds:[],hiddenIds:['enemy-1'],simEntityCount:2});
assert.equal(hidden.gaps.length,0,'Explicit gameplay hides must not be classified as unexplained');
assert.equal(detector.printReport().gaps.length,1);
detector.dispose();

const sources={};
for(const path of ['src/app/GameApp.js','src/rendering/Renderer3D.js','src/rendering/Render2DFixed.js','src/rendering/RenderModeManager.js','src/ui/UIController.js','src/systems/BattleSession.js','src/core/FixedLoop.js']){
 sources[path]=await readFile(path,'utf8');
}
assert(!Object.values(sources).some(source=>/setInterval\s*\(/.test(source)),'No recurring setInterval should exist in audited runtime modules');
assert(sources['src/app/GameApp.js'].includes('performance.now()-this.lastHud>300'),'HUD cadence must remain observable at 300ms');
assert(sources['src/rendering/Renderer3D.js'].includes('drsDownFrames??75')&&sources['src/rendering/Renderer3D.js'].includes('drsUpFrames??210'),'DRS must remain frame-count driven');
assert(sources['src/rendering/Render2DFixed.js'].includes('this.canvas.width!==pixelWidth')&&sources['src/rendering/Render2DFixed.js'].includes('this.canvas.height!==pixelHeight'),'2D backing size must only change when real dimensions differ');
assert(sources['src/core/FixedLoop.js'].includes('requestAnimationFrame(this.frame)'),'FixedLoop owns the one continuous RAF');
assert(sources['src/rendering/RenderModeManager.js'].includes('this.active.renderFrame(delta,time,this.session)'),'Only active renderer is rendered each frame');
assert(sources['src/systems/BattleSession.js'].includes("enemy.def.behaviors.includes('stealth')")&&sources['src/systems/BattleSession.js'].includes('return true;'),'Stealth visibility is a gameplay rule');
assert(sources['src/rendering/Render2DFixed.js'].includes('this.flickerDetector?.recordFrame('),'2D renderer emits per-frame liveness');
assert(sources['src/rendering/RenderModeManager.js'].includes('recordFreeModeFlicker(time)'),'2.5D renderer emits projected liveness');
console.log('Phase 0 audit and Flicker Detector checks passed.');
console.log('Synthetic missing-draw detected; explicit cull/hidden transitions pass.');
console.log('No setInterval found. Device stress testing is still required.');
