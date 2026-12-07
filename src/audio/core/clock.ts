type Event = { at: number; play: (at: number) => void };
export class AudioClock {
  private events: Event[] = [];
  private timer: ReturnType<typeof setInterval> | undefined;
  private now: () => number;
  late = 0;
  constructor(now: () => number) {
    this.now = now;
  }
  at(at: number, play: Event['play']) {
    const event = { at, play };
    this.events.push(event);
    this.events.sort((a, b) => a.at - b.at);
    return () => {
      const i = this.events.indexOf(event);
      if (i >= 0) this.events.splice(i, 1);
    };
  }
  private dispatch(now: number, horizon: number) {
    while (this.events.length && this.events[0].at < horizon) {
      const e = this.events.shift()!;
      if (e.at + 0.025 < now) this.late++;
      e.play(Math.max(e.at, now));
    }
  }
  start() {
    if (this.timer === undefined)
      this.timer = setInterval(() => {
        const now = this.now();
        this.dispatch(now, now + 0.12);
      }, 25);
  }
  // Dispatch in sample-time order without waiting for an offline context's clock to tick.
  render(until: number) {
    this.dispatch(0, until);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
    this.events.length = 0;
  }
}
