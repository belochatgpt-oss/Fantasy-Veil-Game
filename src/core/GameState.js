const TRANSITIONS={
  Boot:['Menu','Error'],
  Menu:['MapSelect','Loadout','Playing','Codex','Talents','Settings','HowTo'],
  MapSelect:['Menu','Loadout'],
  Loadout:['Menu','Playing'],
  Playing:['Paused','Result','Menu'],
  Paused:['Playing','Menu'],
  Result:['Menu','Playing']
};
export class GameState {
  constructor(){this.current='Boot';this.history=['Boot'];this.listeners=new Set()}
  can(next){return (TRANSITIONS[this.current]||[]).includes(next)}
  set(next,force=false){
    if(!force&&!this.can(next)) throw new Error('Invalid game-state transition: '+this.current+' → '+next);
    const previous=this.current;this.current=next;this.history.push(next);
    for(const fn of this.listeners) fn({previous,current:next});
  }
  onChange(fn){this.listeners.add(fn);return ()=>this.listeners.delete(fn)}
}