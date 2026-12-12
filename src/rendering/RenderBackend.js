/**
 * Presentation-only backend contract. Backends consume the same live battle
 * session; they never advance, mutate, or balance the simulation.
 */
export class RenderBackend{
 constructor(id,canvas){this.id=id;this.canvas=canvas;this.map=null;this.world=null;this.session=null}
 async init(){throw new Error(this.id+' must implement init()')}
 resize(){throw new Error(this.id+' must implement resize()')}
 syncEntities(session){this.session=session}
 renderFrame(){throw new Error(this.id+' must implement renderFrame()')}
 screenToWorld(){throw new Error(this.id+' must implement screenToWorld()')}
 worldToScreen(){throw new Error(this.id+' must implement worldToScreen()')}
 dispose(){}
}
