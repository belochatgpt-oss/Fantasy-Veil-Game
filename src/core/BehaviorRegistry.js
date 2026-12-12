export class BehaviorRegistry{
 constructor(){this.behaviors=new Map()}
 register(name,behavior){if(this.behaviors.has(name))throw new Error('Behavior already registered: '+name);this.behaviors.set(name,behavior);return this}
 compose(names,context){return names.map(name=>{const behavior=this.behaviors.get(name);if(!behavior)throw new Error('Unknown behavior: '+name);return behavior(context)})}
}
export function registerDefaultBehaviors(registry){
 registry.register('targets',()=>({targeting:true}));
 registry.register('shoots',()=>({shooting:true}));
 registry.register('splash',()=>({splash:true}));
 registry.register('antiAir',()=>({antiAir:true}));
 registry.register('appliesStatus',()=>({status:true}));
 registry.register('damageOverTime',()=>({damageOverTime:true}));
 registry.register('aura',()=>({aura:true}));
 registry.register('support',()=>({support:true}));
 registry.register('livingVines',()=>({vines:true}));
 registry.register('moves',()=>({movement:true}));
 registry.register('flies',()=>({air:true}));
 registry.register('heals',()=>({heals:true}));
 registry.register('shields',()=>({shields:true}));
 registry.register('splits',()=>({splits:true}));
 registry.register('stealth',()=>({stealth:true}));
 registry.register('armored',()=>({armor:true}));
 registry.register('bossPhases',()=>({phases:true}));
 registry.register('summons',()=>({summons:true}));
 registry.register('shockwave',()=>({shockwave:true}));
 return registry;
}