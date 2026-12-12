export class SeededRandom {
  constructor(seed=1337){this.seed=seed>>>0}
  next(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296}
  range(min,max){return min+(max-min)*this.next()}
  int(min,max){return Math.floor(this.range(min,max+1))}
  pick(values){return values[Math.floor(this.next()*values.length)]}
}