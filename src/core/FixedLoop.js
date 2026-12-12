export class FixedLoop {
  constructor(update,render,{step=1/60,maxFrame=.1}={}){this.update=update;this.render=render;this.step=step;this.maxFrame=maxFrame;this.accumulator=0;this.last=0;this.running=false;this.frame=this.frame.bind(this)}
  start(){if(this.running)return;this.running=true;this.last=performance.now();requestAnimationFrame(this.frame)}
  stop(){this.running=false}
  frame(now){
    if(!this.running)return;
    const delta=Math.min((now-this.last)/1000,this.maxFrame);this.last=now;this.accumulator+=delta;
    while(this.accumulator>=this.step){this.update(this.step);this.accumulator-=this.step}
    this.render(this.accumulator/this.step,delta);requestAnimationFrame(this.frame);
  }
}