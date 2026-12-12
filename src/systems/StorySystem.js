export class StorySystem{
 constructor({chapters,events,profile,onDialogue}){
  this.chapters=chapters;this.events=events;this.profile=profile;this.onDialogue=onDialogue;this.chapter=null;this.queue=[];this.current=null;this.key=null;this.bindEvents();
 }
 bindEvents(){
  this.events.on('onWaveStart',({wave})=>{if(wave===5)this.play('bossWarning')});
  this.events.on('onBossPhase',()=>this.play('bossPhase'));
  this.events.on('onHeartrootDamaged',({heart})=>{if(heart<=5)this.play('heartDanger')});
  this.events.on('onChapterComplete',()=>this.play('victory'));
 }
 startChapter(chapter){
  this.chapter=chapter;
  this.play('intro');
 }
 play(key,force=false){
  const data=this.chapters[this.chapter];const lines=data?.scenes?.[key];if(!lines?.length)return false;
  const flag=this.chapter+':'+key;this.profile.storyFlags ||= {};
  if(!force&&this.profile.storyFlags[flag])return false;
  this.key=flag;this.queue=[...lines];this.current=null;this.next();return true;
 }
 next(){
  if(!this.queue.length){
   if(this.key){this.profile.storyFlags ||= {};this.profile.storyFlags[this.key]=true;this.events.emit('onStorySceneSeen',{flag:this.key});this.key=null}
   this.current=null;this.onDialogue?.(null);return false;
  }
  this.current=this.queue.shift();this.onDialogue?.(this.current,{remaining:this.queue.length});return true;
 }
 skip(){this.queue=[];return this.next()}
}