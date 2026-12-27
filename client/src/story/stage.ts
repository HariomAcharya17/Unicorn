import { H, W, clamp, ramp } from "./kit";
import type { Ctx } from "./kit";
import { SCENES, STARTS, TOTAL } from "./scenes";

const FADE = 1.4;

/** Draws the whole day on one canvas. Time is in seconds and wraps around. */
export function createStage(canvas: HTMLCanvasElement) {
  const out = canvas.getContext("2d", { alpha: false });
  const spare = document.createElement("canvas").getContext("2d");
  /** The last frame of the previous scene, faded out over the new one. */
  const before = document.createElement("canvas");
  let width = 0;
  let height = 0;
  let ratio = 1;
  let scale = 1;
  let shown = -1;
  let fading = false;
  let stills = new Map<string, HTMLCanvasElement>();
  let waiting: [string, (c: Ctx) => void][] = [];

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const r = Math.min(devicePixelRatio || 1, w > 1100 ? 1.5 : 2);
    if (w === width && h === height && r === ratio) return false;
    width = w;
    height = h;
    ratio = r;
    scale = Math.max(h / H, w / W);
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
    stills = new Map();
    shown = -1;
    fading = false;
    return true;
  }

  const cached = (id: string, draw: (c: Ctx) => void) => {
    let still = stills.get(id);
    if (!still) {
      still = document.createElement("canvas");
      const s = scale * ratio;
      still.width = Math.ceil(W * s);
      still.height = Math.ceil(H * s);
      const c = still.getContext("2d");
      if (c) {
        c.scale(still.width / W, still.height / H);
        draw(c);
      }
      stills.set(id, still);
    }
    return still;
  };

  /** Lists the backdrops a scene needs, so they can be drawn before it starts. */
  function backdropsOf(index: number) {
    const list: [string, (c: Ctx) => void][] = [];
    if (spare) {
      spare.setTransform(0, 0, 0, 0, 0, 0);
      SCENES[index].draw(spare, 0, { still: (id, fn) => list.push([id, fn]), strip: (id, _offset, fn) => list.push([id, fn]) });
    }
    return list;
  }

  function enter(index: number) {
    const next = backdropsOf((index + 1) % SCENES.length);
    const keep = new Set([...backdropsOf(index), ...next].map(([id]) => id));
    for (const id of stills.keys()) if (!keep.has(id)) stills.delete(id);
    waiting = next;
  }

  function draw(time: number) {
    if (!out || !width) return { index: 0, dark: 0 };
    const now = ((time % TOTAL) + TOTAL) % TOTAL;
    let index = SCENES.length - 1;
    while (STARTS[index] > now) index--;
    const scene = SCENES[index];
    const t = now - STARTS[index];

    if (index !== shown) {
      fading = shown >= 0;
      if (fading) {
        before.width = canvas.width;
        before.height = canvas.height;
        before.getContext("2d")?.drawImage(canvas, 0, 0);
      }
      shown = index;
      enter(index);
    } else if (t > FADE + 1 && waiting.length) {
      // One backdrop per frame keeps the motion even.
      const [id, fn] = waiting[0];
      waiting = waiting.slice(1);
      cached(id, fn);
    }

    const view = width / scale;
    const focus = typeof scene.focus === "number" ? scene.focus : scene.focus(t);
    const left = clamp(focus - view / 2, 0, W - view);
    const s = scale * ratio;
    out.setTransform(s, 0, 0, s, -left * s, (height - H * scale) * ratio);
    out.globalAlpha = 1;
    scene.draw(out, t, {
      still: (id, fn) => out.drawImage(cached(id, fn), 0, 0, W, H),
      strip: (id, offset, fn) => {
        const image = cached(id, fn);
        const x = -(((offset % W) + W) % W);
        out.drawImage(image, x, 0, W, H);
        out.drawImage(image, x + W - 0.5, 0, W, H);
      },
    });
    if (fading && t < FADE) {
      out.setTransform(1, 0, 0, 1, 0, 0);
      out.globalAlpha = 1 - ramp(t, 0, FADE);
      out.drawImage(before, 0, 0);
      out.globalAlpha = 1;
    }
    return { index, dark: scene.dark?.(t) ?? 0 };
  }

  return { resize, draw };
}
