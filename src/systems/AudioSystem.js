export class AudioSystem{
 constructor(config={}){this.ctx=null;this.nodes=null;this.volumes={master:config.master??.7,music:config.music??.35,effects:config.effects??.65,ambient:config.ambient??.3};this.started=false}
 async start(){
  if(this.started)return;const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
  this.ctx=new AudioContext();const master=this.ctx.createGain(),music=this.ctx.createGain(),ambient=this.ctx.createGain(),effects=this.ctx.createGain();
  music.connect(master);ambient.connect(master);effects.connect(master);master.connect(this.ctx.destination);
  this.nodes={master,music,ambient,effects};this.applyVolumes();
  const drone=this.ctx.createOscillator(),droneGain=this.ctx.createGain(),filter=this.ctx.createBiquadFilter();drone.type='sine';drone.frequency.value=73;filter.type='lowpass';filter.frequency.value=190;droneGain.gain.value=.18;drone.connect(filter);filter.connect(droneGain);droneGain.connect(music);drone.start();
  const fifth=this.ctx.createOscillator(),fifthGain=this.ctx.createGain();fifth.type='sine';fifth.frequency.value=110;fifthGain.gain.value=.045;fifth.connect(fifthGain);fifthGain.connect(music);fifth.start();
  const length=this.ctx.sampleRate*2,buffer=this.ctx.createBuffer(1,length,this.ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*.18;
  const source=this.ctx.createBufferSource(),low=this.ctx.createBiquadFilter(),wind=this.ctx.createGain();source.buffer=buffer;source.loop=true;low.type='lowpass';low.frequency.value=420;wind.gain.value=.08;source.connect(low);low.connect(wind);wind.connect(ambient);source.start();
  this.started=true;
 }
 applyVolumes(){if(!this.nodes)return;for(const key of Object.keys(this.nodes))this.nodes[key].gain.value=this.volumes[key]??.5}
 setVolume(key,value){this.volumes[key]=Math.max(0,Math.min(1,value));this.applyVolumes()}
 tone(frequency=420,duration=.12,wave='sine',volume=.18){
  if(!this.ctx||!this.nodes)return;const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type=wave;osc.frequency.setValueAtTime(frequency,this.ctx.currentTime);gain.gain.setValueAtTime(volume,this.ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,this.ctx.currentTime+duration);osc.connect(gain);gain.connect(this.nodes.effects);osc.start();osc.stop(this.ctx.currentTime+duration);
 }
 play(event){
  const notes={build:[520,.14,'sine'],upgrade:[740,.2,'triangle'],wave:[260,.35,'sawtooth'],kill:[610,.08,'sine'],ability:[880,.25,'triangle'],heart:[150,.25,'sine'],victory:[660,.6,'triangle'],defeat:[120,.5,'sine']};
  const n=notes[event];if(n)this.tone(...n);
 }
 haptic(pattern=18){try{navigator.vibrate?.(pattern)}catch{}}
}