export class ProgressionSystem{
 constructor(saveManager,events){this.save=saveManager;this.events=events;this.profile={chapters:{1:{stars:0,complete:false}},unlockedTowers:['verdant','sunwell','aether'],talents:{},bestiary:[],settings:{quality:'Ultra',music:.35,effects:.65,ambient:.3}}}
 async load(){const data=await this.save.read();if(data)this.profile={...this.profile,...data,settings:{...this.profile.settings,...data.settings}};return this.profile}
 encounter(enemyId){if(!this.profile.bestiary.includes(enemyId)){this.profile.bestiary.push(enemyId);this.events.emit('onBestiaryDiscovered',{enemyId});this.persist()}}
 complete(chapter,wave,heart){const stars=heart>16?3:heart>9?2:1;const old=this.profile.chapters[chapter]?.stars||0;this.profile.chapters[chapter]={stars:Math.max(stars,old),complete:true,highestWave:Math.max(wave,this.profile.chapters[chapter]?.highestWave||0)};if(chapter===1&&!this.profile.chapters[2])this.profile.chapters[2]={stars:0,complete:false};this.events.emit('onChapterComplete',{chapter,stars});this.persist();return stars}
 buyTalent(id,cost){if((this.profile.talentPoints||0)<cost)return false;this.profile.talentPoints-=cost;this.profile.talents[id]=(this.profile.talents[id]||0)+1;this.persist();return true}
 updateSettings(settings){this.profile.settings={...this.profile.settings,...settings};this.persist()}
 async persist(){await this.save.write(this.profile)}
}