export class AudioClock {
    events = [];
    timer;
    now;
    late = 0;
    constructor(now) {
        this.now = now;
    }
    at(at, play) {
        const event = { at, play };
        this.events.push(event);
        this.events.sort((a, b) => a.at - b.at);
        return () => {
            const i = this.events.indexOf(event);
            if (i >= 0)
                this.events.splice(i, 1);
        };
    }
    dispatch(now, horizon) {
        while (this.events.length && this.events[0].at < horizon) {
            const e = this.events.shift();
            if (e.at + 0.025 < now)
                this.late++;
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
    render(until) {
        this.dispatch(0, until);
    }
    stop() {
        clearInterval(this.timer);
        this.timer = undefined;
        this.events.length = 0;
    }
}
