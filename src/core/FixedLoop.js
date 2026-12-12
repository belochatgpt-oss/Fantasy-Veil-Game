export class FixedLoop {
  constructor(update, render, { step = 1 / 60, maxFrame = .08, maxCatchupSteps = 3 } = {}) {
    this.update = update;
    this.render = render;
    this.step = step;
    this.maxFrame = maxFrame;
    this.maxCatchupSteps = maxCatchupSteps;
    this.accumulator = 0;
    this.last = 0;
    this.running = false;
    this.frame = this.frame.bind(this);
    this.onVisibilityChange = this.onVisibilityChange.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.accumulator = 0;
    this.last = 0;
  }

  onVisibilityChange() {
    // Never attempt to simulate the time spent in the background on resume.
    this.accumulator = 0;
    this.last = document.hidden ? 0 : performance.now();
  }

  frame(now) {
    if (!this.running) return;
    if (document.hidden) {
      this.accumulator = 0;
      this.last = now;
      requestAnimationFrame(this.frame);
      return;
    }

    if (!this.last) this.last = now;
    const delta = Math.min((now - this.last) / 1000, this.maxFrame);
    this.last = now;
    this.accumulator += delta;

    let steps = 0;
    while (this.accumulator >= this.step && steps < this.maxCatchupSteps) {
      this.update(this.step);
      this.accumulator -= this.step;
      steps++;
    }

    // Drop excess backlog instead of producing a long catch-up hitch.
    if (steps === this.maxCatchupSteps && this.accumulator >= this.step) {
      this.accumulator %= this.step;
    }

    this.render(this.accumulator / this.step, delta);
    requestAnimationFrame(this.frame);
  }
}
