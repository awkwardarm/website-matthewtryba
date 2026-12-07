/**
 * Jitter buffer + playback for TRYBA Stream.
 *
 * Decoded AudioData arrives on the main thread and is posted here as plain Float32
 * channel data. This processor holds a ring buffer and drains it one render quantum at a
 * time, which is what turns a bursty network feed into continuous sound.
 *
 * See docs/PROTOCOL.md in the tryba-stream repo.
 */

/**
 * Converts the stream's rate (44.1 or 48 kHz) to the context's rate as chunks arrive,
 * so everything after it — the jitter buffer, target, trimming — counts context frames.
 *
 * Without this, samples made at one rate are played at another: a 48 kHz stream on a
 * 44.1 kHz context runs 8% slow and flat, and the buffer overfills and drops chunks,
 * which smears it. The page asks for a 48 kHz context, so in practice this only runs
 * for 44.1 kHz sessions (an upsample) or a browser that refused the requested rate.
 *
 * 4-point cubic Hermite, carrying three samples and the read position across chunks
 * so chunk boundaries are seamless.
 */
class Resampler {
  constructor(srcRate, dstRate, channels) {
    this.step = srcRate / dstRate; // source frames per output frame
    this.pos = 1;                  // read position in [history | chunk]
    this.hist = [];
    for (let c = 0; c < channels; c++) this.hist.push(new Float32Array(3));
  }

  process(chans) {
    const n = chans[0].length;
    const extLen = n + 3;
    // Output frames this chunk yields: every position with floor(pos) + 2 < extLen.
    let count = 0;
    for (let p = this.pos; Math.floor(p) + 2 < extLen; p += this.step) count++;

    const out = [];
    let endPos = this.pos;
    for (let c = 0; c < chans.length; c++) {
      const h = this.hist[Math.min(c, this.hist.length - 1)];
      const src = chans[c];
      const at = (i) => (i < 3 ? h[i] : src[i - 3]);
      const dst = new Float32Array(count);
      let p = this.pos;
      for (let k = 0; k < count; k++, p += this.step) {
        const i = Math.floor(p);
        const t = p - i;
        const xm1 = at(i - 1), x0 = at(i), x1 = at(i + 1), x2 = at(i + 2);
        const c1 = 0.5 * (x1 - xm1);
        const c2 = xm1 - 2.5 * x0 + 2 * x1 - 0.5 * x2;
        const c3 = 0.5 * (x2 - xm1) + 1.5 * (x0 - x1);
        dst[k] = ((c3 * t + c2) * t + c1) * t + x0;
      }
      endPos = p;
      // Keep the chunk's last three samples as the next chunk's history.
      for (let j = 0; j < 3; j++) h[j] = at(n + j);
      out.push(dst);
    }
    this.pos = endPos - n;
    return out;
  }
}

class StreamPlayer extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { targetFrames, channels, srcRate } = options.processorOptions;
    this.channels = channels;
    this.setSourceRate(srcRate);
    this.target = targetFrames;
    // Beyond 2x target the listener has drifted behind; drop rather than let latency grow.
    this.max = targetFrames * 2;

    this.queue = []; // [{ data: Float32Array[], offset }]
    this.queued = 0; // frames currently buffered
    this.priming = true; // silent until the buffer first reaches target
    this.starved = 0;
    this.played = 0;
    this.lastReport = 0;

    // Meter peaks over exactly the samples being played, so the meters show what is
    // coming out of the jitter buffer rather than what arrived from the network.
    // Posted about 30 times a second; the page smooths between updates.
    this.meterPeak = [0, 0];
    this.meterFrames = 0;
    this.meterInterval = Math.round(sampleRate / 30);

    this.port.onmessage = (e) => {
      const m = e.data;
      if (m.type === "audio") {
        const data = this.resampler ? this.resampler.process(m.channels) : m.channels;
        if (data[0].length === 0) return;
        this.queue.push({ data, offset: 0 });
        this.queued += data[0].length;
        this.trim();
      } else if (m.type === "reset") {
        this.queue = [];
        this.queued = 0;
        this.priming = true;
      } else if (m.type === "format") {
        this.setSourceRate(m.srcRate);
        this.target = m.targetFrames;
        this.max = m.targetFrames * 2;
      }
    };
  }

  /** `sampleRate` here is the AudioWorkletGlobalScope's: the context's rate. */
  setSourceRate(srcRate) {
    this.resampler = srcRate && srcRate !== sampleRate
      ? new Resampler(srcRate, sampleRate, this.channels)
      : null;
  }

  /**
   * Drop the oldest audio when the buffer runs long. Dropping old rather than new keeps
   * the listener near live; it is a re-sync, and because whole frames go at once it is
   * not a pitch or rate change.
   */
  trim() {
    while (this.queued > this.max && this.queue.length > 1) {
      const head = this.queue.shift();
      this.queued -= head.data[0].length - head.offset;
    }
  }

  process(_inputs, outputs) {
    const out = outputs[0];
    const need = out[0].length;

    // Hold silence until the buffer has filled to target, then run continuously.
    if (this.priming) {
      if (this.queued < this.target) {
        this.report(true);
        return true;
      }
      this.priming = false;
    }

    let written = 0;
    while (written < need && this.queue.length > 0) {
      const head = this.queue[0];
      const avail = head.data[0].length - head.offset;
      const take = Math.min(avail, need - written);

      for (let ch = 0; ch < out.length; ch++) {
        const src = head.data[Math.min(ch, head.data.length - 1)];
        out[ch].set(src.subarray(head.offset, head.offset + take), written);
      }

      head.offset += take;
      written += take;
      this.queued -= take;
      if (head.offset >= head.data[0].length) this.queue.shift();
    }

    if (written < need) {
      // Under-run: the rest of this quantum is silence and we rebuild to target before
      // resuming, rather than stuttering through every following quantum.
      this.starved++;
      this.priming = true;
    }
    this.played += written;
    this.measure(out, written, need);
    this.report(false);
    return true;
  }

  measure(out, written, need) {
    for (let ch = 0; ch < out.length && ch < 2; ch++) {
      const d = out[ch];
      let p = this.meterPeak[ch];
      for (let i = 0; i < written; i++) {
        const a = d[i] < 0 ? -d[i] : d[i];
        if (a > p) p = a;
      }
      this.meterPeak[ch] = p;
    }
    if (out.length === 1) this.meterPeak[1] = this.meterPeak[0];   // mono feeds both

    this.meterFrames += need;
    if (this.meterFrames >= this.meterInterval) {
      this.port.postMessage({ type: "meter", l: this.meterPeak[0], r: this.meterPeak[1] });
      this.meterPeak[0] = 0;
      this.meterPeak[1] = 0;
      this.meterFrames = 0;
    }
  }

  report(silent) {
    const now = currentTime;
    if (now - this.lastReport < 0.5) return;
    this.lastReport = now;
    this.port.postMessage({
      type: "stats",
      bufferedFrames: this.queued,
      target: this.target,
      starved: this.starved,
      silent,
    });
  }
}

registerProcessor("stream-player", StreamPlayer);
