(() => {
'use strict';
const W=720,H=1280;
const C={gold:0xe8cb8d,cream:0xf5e9cd,mint:0x9be3c1,deep:0x101d22,leaf:0x355c45,purple:0x9b82e8};
const S={essence:220,heart:20,wave:0,started:false,paused:false,gameOver:false,spawnLeft:0,spawnClock:0,between:0,selectedType:'verdant',selectedTower:null,towers:[],enemies:[],projectiles:[],kills:0,speed:1};
const rand=(a,b)=>Phaser.Math.Between(a,b);
class Grove extends Phaser.Scene{
 constructor(){super('Grove')}
 create(){
  this.drawBackdrop();this.drawPath();this.drawRuins();this.drawHeartroot();this.makePads();this.drawInterface();this.refresh();
  this.input.on('pointerdown',p=>this.tap(p));
  this.events.on('wake',()=>this.refresh());
 }
 drawBackdrop(){
  const g=this.add.graphics();
  g.fillGradientStyle(0x284a40,0x1b3a35,0x132a2a,0x0c2024,1);g.fillRect(0,0,W,H);
  // Deep layered forest canopy and mottled ground
  for(let i=0;i<1350;i++){let x=rand(0,W),y=rand(170,1110),r=rand(2,10);g.fillStyle([0x456a4d,0x294c3d,0x6d8050,0x203e38][rand(0,3)],Phaser.Math.FloatBetween(.07,.24));g.fillCircle(x,y,r)}
  for(let i=0;i<180;i++){let x=rand(0,W),y=rand(180,1120);g.fillStyle(i%2?0xa0a66a:0x9bba88,Phaser.Math.FloatBetween(.15,.45));g.fillCircle(x,y,rand(1,3))}
  // soft pools of moonlight
  for(let i=0;i<9;i++){let x=rand(30,W-30),y=rand(210,1050);g.fillStyle(0x9be3c1,.025);g.fillEllipse(x,y,rand(65,145),rand(90,190))}
  // Edge vignette
  for(let i=0;i<10;i++){g.fillStyle(0x071317,.025+i*.008);g.fillRect(i*10,150,10,H-300);g.fillRect(W-(i+1)*10,150,10,H-300)}
  // Ferns, flowers, stones and old roots
  for(let i=0;i<90;i++)this.drawFern(rand(15,W-15),rand(210,1090),Phaser.Math.FloatBetween(.45,1.15));
  for(let i=0;i<125;i++){let x=rand(12,W-12),y=rand(190,1100);if(this.distanceToPath(x,y)>55){let color=[0xd8c78d,0xc7a7df,0xa7d9b4][rand(0,2)];g.fillStyle(color,.65);g.fillCircle(x,y,rand(1,3));g.fillStyle(0xf2e6bd,.25);g.fillCircle(x+2,y-2,1)}}
  // Frame ornaments
  g.lineStyle(2,0xd7bd80,.32);g.strokeRoundedRect(9,9,W-18,H-18,18);g.lineStyle(1,0xf2e2b5,.15);g.strokeRoundedRect(15,15,W-30,H-30,14);
  this.add.text(360,183,'THE VEILBOUND GROVE',{fontFamily:'Cinzel',fontSize:'13px',fontStyle:'bold',color:'#e8cb8d',letterSpacing:4}).setOrigin(.5).setAlpha(.8);
  // Forest trees in layered depth
  for(let i=0;i<34;i++){let side=i%2===0;let x=side?rand(12,105):rand(615,708),y=rand(220,1090);this.drawTree(x,y,Phaser.Math.FloatBetween(.65,1.35))}
 }
 drawFern(x,y,s){
  const g=this.add.graphics();g.lineStyle(2*s,0x8ca66a,.45);
  for(let k=0;k<5;k++){let a=(-.9+k*.45);let ex=x+Math.cos(a)*23*s,ey=y+Math.sin(a)*25*s;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.strokePath();for(let j=1;j<4;j++){let t=j/4,px=x+(ex-x)*t,py=y+(ey-y)*t;g.fillStyle(k%2?0x65885a:0x83a56c,.5);g.fillEllipse(px-5*s,py,11*s,4*s);g.fillEllipse(px+5*s,py-2*s,11*s,4*s)}}
 }
 drawTree(x,y,s){
  const g=this.add.graphics();g.fillStyle(0x091a18,.3);g.fillEllipse(x+3*s,y+17*s,58*s,22*s);g.fillStyle(0x493d2c,1);g.fillRoundedRect(x-6*s,y-25*s,12*s,43*s,5);
  g.lineStyle(4*s,0x766344,.8);g.beginPath();g.moveTo(x,y-2*s);g.lineTo(x-18*s,y-23*s);g.moveTo(x+1*s,y-7*s);g.lineTo(x+20*s,y-30*s);g.strokePath();
  const colors=[0x254d3b,0x315d43,0x3e6849,0x55764d];for(let i=0;i<9;i++){let ox=rand(-22,22)*s,oy=rand(-34,0)*s,r=rand(12,22)*s;g.fillStyle(colors[rand(0,3)],.96);g.fillCircle(x+ox,y+oy,r);g.fillStyle(0x8ba66a,.15);g.fillCircle(x+ox-r*.25,y+oy-r*.3,r*.48)}
  g.fillStyle(0xd3c48a,.12);g.fillCircle(x-5*s,y-30*s,4*s);
 }
 distanceToPath(x,y){let min=999;for(const p of this.pathPoints||[]){min=Math.min(min,Phaser.Math.Distance.Between(x,y,p[0],p[1]))}return min}
 drawPath(){
  this.pathPoints=[[360,215],[360,335],[185,445],[185,590],[520,695],[520,850],[265,960],[265,1090],[360,1150]];
  const g=this.add.graphics();
  const line=(width,color,alpha)=>{g.lineStyle(width,color,alpha);g.beginPath();g.moveTo(...this.pathPoints[0]);this.pathPoints.slice(1).forEach(p=>g.lineTo(...p));g.strokePath()};
  line(105,0x101c1d,.65);line(91,0x514b37,1);line(78,0x887b59,1);line(70,0x9d8e68,1);line(2,0xe1cb94,.45);
  // Stone pavers and cracks along the winding path
  for(let seg=0;seg<this.pathPoints.length-1;seg++){const a=this.pathPoints[seg],b=this.pathPoints[seg+1],len=Phaser.Math.Distance.Between(a[0],a[1],b[0],b[1]),steps=Math.floor(len/23);for(let j=0;j<steps;j++){let t=(j+.5)/steps,x=Phaser.Math.Linear(a[0],b[0],t)+rand(-22,22),y=Phaser.Math.Linear(a[1],b[1],t)+rand(-19,19);g.fillStyle([0xb3a17a,0x766e56,0xc0ad82,0x8b8061][rand(0,3)],Phaser.Math.FloatBetween(.18,.43));g.fillRoundedRect(x-7,y-4,rand(10,20),rand(6,11),3);if(rand(0,4)===0){g.lineStyle(1,0x423f31,.45);g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(-5,5),y+rand(2,6));g.strokePath()}}}
  // Ancient roots crossing the path edge
  for(let i=0;i<22;i++){let x=rand(110,610),y=rand(260,1070);if(this.distanceToPath(x,y)<100){g.lineStyle(rand(2,6),0x574a32,.6);g.beginPath();g.moveTo(x-18,y+rand(-8,8));g.lineTo(x,y);g.lineTo(x+rand(8,22),y+rand(4,15));g.strokePath()}}
 }
 drawRuins(){
  const spots=[[105,370],[610,530],[105,780],[620,1010]];
  spots.forEach(([x,y],i)=>{const g=this.add.graphics();g.fillStyle(0x071416,.35);g.fillEllipse(x,y+18,72,26);g.fillStyle(0x4c5b50,1);g.fillRoundedRect(x-24,y-35,48,52,5);g.fillStyle(0x79806a,1);g.fillRoundedRect(x-30,y-43,60,13,3);g.fillStyle(0x303f39,1);g.fillRect(x-15,y-27,30,34);g.lineStyle(2,0xd8c28b,.5);g.strokeRect(x-12,y-24,24,29);g.fillStyle(0x9be3c1,.3);g.fillCircle(x,y-10,5);g.fillStyle(0xc5b68a,.6);g.fillCircle(x-17,y-38,3);this.add.circle(x,y-12,2,0x9be3c1,.9)})
 }
 drawHeartroot(){
  const x=360,y=1145;const g=this.add.graphics();
  g.fillStyle(0x071512,.45);g.fillEllipse(x,y+23,160,54);
  for(let i=0;i<8;i++){let a=i*Math.PI/4;g.lineStyle(7,0x765d3b,.9);g.beginPath();g.moveTo(x,y+8);g.lineTo(x+Math.cos(a)*rand(42,66),y+Math.sin(a)*rand(18,30));g.strokePath()}
  g.fillStyle(0x275e4a,1);g.fillCircle(x,y,48);g.fillStyle(0x4d9870,1);g.fillCircle(x,y,36);g.fillStyle(0x9be3c1,.9);g.fillCircle(x,y,24);g.fillStyle(0xf0e6b3,1);g.fillCircle(x,y,9);
  g.lineStyle(3,0xd8cb91,.75);g.strokeCircle(x,y,54);g.lineStyle(1,0xc5e6b7,.7);g.strokeCircle(x,y,63);
  this.heartGlow=this.add.circle(x,y,72,0x9be3c1,.08);this.tweens.add({targets:this.heartGlow,alpha:.2,scale:1.15,duration:1500,yoyo:true,repeat:-1});
  this.add.text(x,y+72,'THE HEARTROOT',{fontFamily:'Cinzel',fontSize:'12px',color:'#f0dfb7',fontStyle:'bold',letterSpacing:3}).setOrigin(.5);
 }
 makePads(){
  this.padSpots=[[120,510],[300,395],[575,565],[320,780],[120,900],[575,920],[450,1020]];
  this.padSpots.forEach(([x,y],i)=>{const ring=this.add.circle(x,y,29,0x9be3c1,.08).setStrokeStyle(2,0xc5e7b9,.65);const center=this.add.circle(x,y,8,0xd9edbd,.8);const sparkle=this.add.text(x,y-1,'✧',{fontFamily:'serif',fontSize:'18px',color:'#f5e8b9'}).setOrigin(.5);this.tweens.add({targets:ring,scale:1.17,alpha:.3,duration:1100+rand(0,500),yoyo:true,repeat:-1});this.pads.push({x,y,ring,center,sparkle,used:false,index:i})});
 }
 drawInterface(){
  // Top resource bar
  const panel=this.add.graphics();panel.fillStyle(0x0c191d,.94);panel.fillRoundedRect(22,28,676,120,15);panel.lineStyle(2,0xd7bd80,.43);panel.strokeRoundedRect(22,28,676,120,15);
  panel.lineStyle(1,0xf1e3bd,.12);panel.lineBetween(250,49,250,127);panel.lineBetween(474,49,474,127);
  this.add.text(45,49,'ESSENCE',{fontFamily:'Manrope',fontSize:'10px',color:'#a8b9ae',letterSpacing:2,fontStyle:'bold'});
  this.goldText=this.add.text(45,76,'✦ 220',{fontFamily:'Cinzel',fontSize:'24px',color:'#f1d99e',fontStyle:'bold'});
  this.add.text(276,49,'HEARTROOT',{fontFamily:'Manrope',fontSize:'10px',color:'#a8b9ae',letterSpacing:2,fontStyle:'bold'});
  this.heartText=this.add.text(276,76,'♥ 20',{fontFamily:'Cinzel',fontSize:'24px',color:'#a8e3c4',fontStyle:'bold'});
  this.add.text(500,49,'EXPEDITION',{fontFamily:'Manrope',fontSize:'10px',color:'#a8b9ae',letterSpacing:2,fontStyle:'bold'});
  this.waveText=this.add.text(500,77,'WAVE 0',{fontFamily:'Cinzel',fontSize:'21px',color:'#f1d99e',fontStyle:'bold'});
  this.statusText=this.add.text(360,159,'CHOOSE A WARD · PLACE IT ON A GLOWING STONE',{fontFamily:'Manrope',fontSize:'10px',color:'#d6dfc6',letterSpacing:1.2}).setOrigin(.5);
  // Bottom build panel
  const p=this.add.graphics();p.fillStyle(0x0b171b,.96);p.fillRoundedRect(18,1170,684,92,14);p.lineStyle(2,0xd7bd80,.5);p.strokeRoundedRect(18,1170,684,92,14);
  this.buildButtons=[];
  const types=[['verdant','VERDANT','60',0x78c99a],['sunwell','SUNWELL','85',0xe6c783],['aether','AETHER','100',0xb6a4f0]];
  types.forEach((t,i)=>{const x=137+i*223;const b=this.add.rectangle(x,1215,202,68,0x233d35,1).setStrokeStyle(2,t[3],.75).setInteractive();const icon=this.add.circle(x-70,1215,17,t[3],.25).setStrokeStyle(2,t[3],.9);this.add.text(x-70,1215,['❧','☼','✧'][i],{fontFamily:'serif',fontSize:'22px',color:'#f4e6bd'}).setOrigin(.5);this.add.text(x-38,1201,t[1],{fontFamily:'Cinzel',fontSize:'12px',color:'#f1e7d1',fontStyle:'bold'});this.add.text(x-38,1223,'✦ '+t[2],{fontFamily:'Manrope',fontSize:'11px',color:'#c8d8c9'});b.on('pointerdown',()=>{S.selectedType=t[0];this.refreshButtons();this.statusText.setText(t[1]+' WARD SELECTED · TAP A STONE')});this.buildButtons.push({b,icon,type:t[0]})});
  this.waveButton=this.add.rectangle(360,1120,280,54,0x6b5533,1).setStrokeStyle(2,0xf0d89b,1).setInteractive();this.waveLabel=this.add.text(360,1120,'BEGIN EXPEDITION',{fontFamily:'Cinzel',fontSize:'16px',color:'#fff0cf',fontStyle:'bold',letterSpacing:1}).setOrigin(.5);this.waveButton.on('pointerdown',()=>this.startWave());
  this.speedButton=this.add.rectangle(625,1120,86,54,0x263d38,1).setStrokeStyle(2,0x9be3c1,.7).setInteractive();this.speedLabel=this.add.text(625,1120,'1×',{fontFamily:'Cinzel',fontSize:'16px',color:'#c4e8ce'}).setOrigin(.5);this.speedButton.on('pointerdown',()=>{S.speed=S.speed===1?2:1;this.speedLabel.setText(S.speed+'×')});
  this.pauseButton=this.add.rectangle(95,1120,86,54,0x263d38,1).setStrokeStyle(2,0xd7bd80,.7).setInteractive();this.pauseLabel=this.add.text(95,1120,'Ⅱ',{fontFamily:'Cinzel',fontSize:'18px',color:'#f0dfb7'}).setOrigin(.5);this.pauseButton.on('pointerdown',()=>{S.paused=!S.paused;this.pauseLabel.setText(S.paused?'▶':'Ⅱ');this.statusText.setText(S.paused?'EXPEDITION PAUSED':'THE GROVE AWAITS')});
  this.refreshButtons();
 }
 refreshButtons(){this.buildButtons.forEach(v=>{const active=v.type===S.selectedType;v.b.setFillStyle(active?0x3b6049:0x20342f,1);v.b.setStrokeStyle(active?3:1,active?0xf0d89b:0x7b9a7f,active?1:.65)})}
 refresh(){this.goldText.setText('✦ '+S.essence);this.heartText.setText('♥ '+S.heart);this.waveText.setText('WAVE '+S.wave);this.refreshButtons()}
 tap(p){
  if(S.gameOver||S.paused)return;
  const x=p.worldX,y=p.worldY;
  const pad=this.pads.find(q=>Phaser.Math.Distance.Between(x,y,q.x,q.y)<35);
  if(pad){this.placeWard(pad);return}
  const tower=S.towers.find(t=>Phaser.Math.Distance.Between(x,y,t.x,t.y)<34);
  if(tower){S.selectedTower=tower;this.statusText.setText(tower.label+' WARD · LEVEL '+tower.level+' · TAP AGAIN TO UPGRADE');if(tower.level<3&&S.essence>=tower.cost){tower.selected=true;this.showUpgrade(tower)}return}
  if(S.selectedTower){S.selectedTower.selected=false;S.selectedTower=null;this.hideUpgrade()}
 }
 placeWard(pad){
  if(pad.used){this.statusText.setText('THIS STONE ALREADY HOLDS A WARD');return}
  const data={verdant:{cost:60,label:'VERDANT',color:0x78c99a,range:165,damage:1,rate:850},sunwell:{cost:85,label:'SUNWELL',color:0xe6c783,range:145,damage:2,rate:1250},aether:{cost:100,label:'AETHER',color:0xb6a4f0,range:190,damage:1,rate:620}};
  const d=data[S.selectedType];if(S.essence<d.cost){this.statusText.setText('NOT ENOUGH ESSENCE · DEFEAT MORE RIFT CREATURES');return}
  S.essence-=d.cost;pad.used=true;pad.ring.setFillStyle(d.color,.16);pad.ring.setStrokeStyle(3,d.color,1);pad.center.setFillStyle(d.color,1);pad.sparkle.setText('✦').setColor('#ffffff');
  const glow=this.add.circle(pad.x,pad.y,34,d.color,.12);const core=this.add.circle(pad.x,pad.y,17,d.color,1).setStrokeStyle(3,0xf7e9c6,1);const sigil=this.add.text(pad.x,pad.y,'✧',{fontFamily:'serif',fontSize:'24px',color:'#fff4d8'}).setOrigin(.5);const beam=this.add.circle(pad.x,pad.y,8,0xffffff,.4);
  this.tweens.add({targets:[glow,beam],alpha:.12,scale:1.3,duration:850,yoyo:true,repeat:-1});
  const tower={x:pad.x,y:pad.y,pad,type:S.selectedType,label:d.label,color:d.color,range:d.range,damage:d.damage,rate:d.rate,cooldown:rand(0,300),level:1,cost:Math.floor(d.cost*.7),glow,core,sigil,selected:false};
  S.towers.push(tower);this.refresh();this.statusText.setText(d.label+' WARD AWAKENED · THE GROVE IS STRONGER');this.hideUpgrade();
 }
 showUpgrade(t){this.hideUpgrade();this.upgradePanel=this.add.container(360,1060);const bg=this.add.rectangle(0,0,360,78,0x10211f,.98).setStrokeStyle(2,0xe8cb8d,.8);const txt=this.add.text(0,-10,'UPGRADE '+t.label+'  ·  ✦ '+t.cost,{fontFamily:'Cinzel',fontSize:'14px',color:'#f4e6c6'}).setOrigin(.5);const hint=this.add.text(0,17,'TAP HERE TO IMPROVE · MAX LEVEL 3',{fontFamily:'Manrope',fontSize:'10px',color:'#b9d4c1'}).setOrigin(.5);const hit=this.add.rectangle(0,0,360,78,0xffffff,0).setInteractive();hit.on('pointerdown',()=>this.upgrade(t));this.upgradePanel.add([bg,txt,hint,hit])}
 hideUpgrade(){if(this.upgradePanel){this.upgradePanel.destroy();this.upgradePanel=null}}
 upgrade(t){if(t.level>=3||S.essence<t.cost){this.statusText.setText('NOT ENOUGH ESSENCE OR MAXIMUM LEVEL REACHED');return}S.essence-=t.cost;t.level++;t.damage++;t.range+=18;t.rate=Math.max(360,t.rate-90);t.cost=Math.floor(t.cost*1.55);t.core.setScale(1+t.level*.12);this.refresh();this.showUpgrade(t);this.statusText.setText(t.label+' WARD UPGRADED TO LEVEL '+t.level)}
 startWave(){if(S.started||S.gameOver)return;S.wave++;S.started=true;S.spawnLeft=5+S.wave*2;S.spawnClock=0;S.between=0;this.waveLabel.setText('WAVE IN PROGRESS');this.statusText.setText('RIFT CREATURES APPROACH · YOUR WARDS ARE ACTIVE');this.refresh()}
 spawnEnemy(){
  const start=this.pathPoints[0],shade=S.wave%3===0;const color=shade?0xc5a3fa:(S.wave%2?0x9879d9:0x6ec6b1);const halo=this.add.circle(start[0],start[1],25,color,.13);const orb=this.add.circle(start[0],start[1],15,shade?0x46366b:0x28584c,1).setStrokeStyle(2,color,1);const eye=this.add.circle(start[0],start[1],4,0xf7e7bf,1);const e={x:start[0],y:start[1],seg:0,t:0,hp:2+Math.floor(S.wave*.65),max:2+Math.floor(S.wave*.65),speed:45+S.wave*3,halo,orb,eye,color,done:false,shade};S.enemies.push(e)
 }
 update(_,delta){
  if(S.paused||S.gameOver)return;const dt=delta/1000*S.speed;
  if(S.started&&S.spawnLeft>0){S.spawnClock+=delta*S.speed;if(S.spawnClock>1050){this.spawnEnemy();S.spawnLeft--;S.spawnClock=0}}
  S.enemies.forEach(e=>{if(e.done)return;const a=this.pathPoints[e.seg],b=this.pathPoints[e.seg+1];if(!b){e.done=true;e.halo.destroy();e.orb.destroy();e.eye.destroy();S.heart--;this.refresh();this.statusText.setText('A RIFT CREATURE REACHED THE HEARTROOT');return}const len=Phaser.Math.Distance.Between(a[0],a[1],b[0],b[1]);e.t+=e.speed*dt/len;if(e.t>=1){e.seg++;e.t=0}const p=this.pathPoints[Math.min(e.seg,this.pathPoints.length-1)],q=this.pathPoints[Math.min(e.seg+1,this.pathPoints.length-1)];e.x=Phaser.Math.Linear(p[0],q[0],e.t);e.y=Phaser.Math.Linear(p[1],q[1],e.t);e.halo.setPosition(e.x,e.y);e.orb.setPosition(e.x,e.y);e.eye.setPosition(e.x+4,e.y-3)});
  S.enemies=S.enemies.filter(e=>!e.done);
  S.towers.forEach(t=>{t.cooldown-=delta*S.speed;if(t.cooldown<=0){const target=S.enemies.find(e=>!e.done&&Phaser.Math.Distance.Between(t.x,t.y,e.x,e.y)<t.range);if(target){t.cooldown=t.rate;this.cast(t,target)}}});
  S.projectiles=S.projectiles.filter(p=>!p.done);
  if(S.started&&S.spawnLeft===0&&S.enemies.length===0){S.between+=delta*S.speed;if(S.between>2200){S.between=0;S.started=false;S.essence+=45;this.refresh();this.waveLabel.setText('BEGIN NEXT WAVE');this.statusText.setText('THE GROVE BREATHES · +45 ESSENCE · PREPARE')}}
  if(S.heart<=0)this.endGame();
 }
 cast(t,e){
  const color=t.color;const orb=this.add.circle(t.x,t.y,7,color,1).setStrokeStyle(2,0xffffff,.8);const trail=this.add.circle(t.x,t.y,13,color,.18);const duration=Phaser.Math.Clamp(Phaser.Math.Distance.Between(t.x,t.y,e.x,e.y)*1.1,160,360);
  this.tweens.add({targets:[orb,trail],x:e.x,y:e.y,duration,ease:'Quad.In',onUpdate:()=>{trail.setPosition(orb.x,orb.y)},onComplete:()=>{orb.destroy();trail.destroy();if(e.done)return;e.hp-=t.damage;const pop=this.add.circle(e.x,e.y,17,color,.5);this.tweens.add({targets:pop,alpha:0,scale:2,duration:260,onComplete:()=>pop.destroy()});if(e.hp<=0){e.done=true;e.halo.destroy();e.orb.destroy();e.eye.destroy();S.essence+=18;S.kills++;this.refresh()}}})
 }
 endGame(){S.gameOver=true;this.add.rectangle(360,650,590,260,0x0b171b,.97).setStrokeStyle(3,0xe8cb8d);this.add.text(360,590,'THE GROVE HAS FALLEN',{fontFamily:'Cinzel',fontSize:'25px',color:'#e8cb8d',fontStyle:'bold'}).setOrigin(.5);this.add.text(360,650,'Waves endured: '+S.wave+'   ·   Guardians awakened: '+S.towers.length,{fontFamily:'Manrope',fontSize:'13px',color:'#e7e5d7'}).setOrigin(.5);const b=this.add.rectangle(360,720,230,52,0x3d5b45,1).setStrokeStyle(2,0xe8cb8d).setInteractive();this.add.text(360,720,'RESTORE THE GROVE',{fontFamily:'Cinzel',fontSize:'14px',color:'#fff0d0'}).setOrigin(.5);b.on('pointerdown',()=>location.reload())}
}
const config={type:Phaser.AUTO,parent:'game-container',width:W,height:H,backgroundColor:'#132a2a',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:true,roundPixels:false},input:{activePointers:2},scene:[Grove]};
new Phaser.Game(config);
})();