import {readFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {FlickerDetector} from '../src/rendering/FlickerDetector.js';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const [manager,app,ui,progression,index,renderer]=await Promise.all([
 read('../src/rendering/RenderModeManager.js'),
 read('../src/app/GameApp.js'),
 read('../src/ui/UIController.js'),
 read('../src/systems/ProgressionSystem.js'),
 read('../index.html'),
 read('../src/rendering/Renderer3D.js')
]);

assert(manager.includes("new FlickerDetector(root,{enabled:false})"),
 'Flicker Detector must always start disabled; URL flags must not enable it');
assert(!manager.includes('this.fixed.doctor.toggle(true)'),
 'Render errors must be recorded without forcing the Render Doctor overlay on');
assert(!renderer.includes('this.profilerPanel.hidden=false'),
 'WebGL context loss must not force the performance overlay on');
assert(!manager.includes("new URLSearchParams(location.search).has('flicker')"),
 'The ?flicker URL query must not enable diagnostics');
assert(app.includes("setFlickerDetectorVisible(this.profile.settings.flickerDetector===true)"),
 'Boot must restore only the saved explicit Settings preference');
assert(app.includes("setRenderDoctorVisible(this.profile.settings.renderDoctor===true)"),
 'Render Doctor must default to hidden and restore only its saved Settings preference');
assert(app.includes("setProfilerVisible(this.profile.settings.performanceMonitor===true)"),
 'Performance monitor must default to hidden and restore only its saved Settings preference');
for (const id of ['flicker-detector-toggle','render-doctor-toggle','profiler-toggle']) {
 assert(ui.includes('id="'+id+'"'), 'Settings must expose '+id);
}
assert(ui.includes('updateSettings({flickerDetector:visible})'),
 'Flicker Detector preference must persist');
assert(ui.includes('updateSettings({renderDoctor:visible})'),
 'Render Doctor preference must persist');
assert(ui.includes('updateSettings({performanceMonitor:visible})'),
 'Performance monitor preference must persist');
const keyHandler=ui.match(/window\.addEventListener\('keydown',[\s\S]*?\);/);
assert(keyHandler && !keyHandler[0].includes('setProfilerVisible'),
 'F3 must not enable diagnostic overlays');
assert(!index.includes('id="debug-flicker-toggle"') && !index.includes('id="debug-render-doctor"'),
 'Diagnostic overlays must not be switchable from the debug shortcut panel');
const detector=new FlickerDetector(null,{enabled:false});
assert.equal(detector.enabled,false,'Detector default must be OFF');
detector.dispose();
console.log('Diagnostics visibility checks passed: default OFF, Settings-only controls, saved preferences, no URL/F3 activation.');
