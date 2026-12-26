import { blank, col } from "../game";
import weights from "./weights.json";
import templates from "./templates.json";
const [A, B, C, D] = weights;
type PixelFrame = Pick<ImageData, "width" | "height" | "data">;
type Point = { x: number; y: number; h: number; used?: boolean };
type Glyph = Point & { w: number; l: number; t: number };
type Token = Point & { d: number; v: number };
export type Detection = {
  x: number;
  y: number;
  w: number;
  h: number;
  v: number[];
  uncertain?: number[];
  slider?: boolean;
};
type Candidate = Detection & { score: number; used: Token[] };
function digit(p: Glyph, w: number, mask: Uint8Array) {
  let x = new Float32Array(192),
    y = B.slice(),
    z = D.slice();
  for (let j = 0; j < p.h; j++)
    for (let i = 0; i < p.w; i++)
      if (mask[(p.t + j) * w + p.l + i])
        x[12 * Math.floor((j * 16) / p.h) + Math.floor((i * 12) / p.w)]++;
  for (let i = 0; i < 192; i++)
    if (x[i])
      for (let k = 0; k < 48; k++)
        y[k] += Math.min(1, (x[i] * 192) / (p.w * p.h)) * A[i * 48 + k];
  for (let k = 0; k < 48; k++)
    if (y[k] > 0) for (let i = 0; i < 10; i++) z[i] += y[k] * C[k * 10 + i];
  return z.indexOf(Math.max(...z));
}
function scan(c: PixelFrame) {
  let w = c.width,
    h = c.height,
    N = w * h,
    data = c.data,
    g = new Uint8Array(N),
    s = new Uint32Array((w + 1) * (h + 1)),
    m = new Uint8Array(N),
    q = new Int32Array(N),
    r = Math.max(12, Math.round(Math.min(w, h) / 38));
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let x = 0; x < w; x++) {
      let i = y * w + x;
      sum += g[i] = (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) / 4;
      s[(y + 1) * (w + 1) + x + 1] = sum + s[y * (w + 1) + x + 1];
    }
  }
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      let l = Math.max(0, x - r),
        b = Math.min(h, y + r + 1) * (w + 1),
        t = Math.max(0, y - r) * (w + 1),
        a = Math.min(w, x + r + 1);
      m[y * w + x] = +(
        g[y * w + x] + 23 <
        ((s[b + a] - s[b + l] - s[t + a] + s[t + l]) * (w + 1)) /
          ((b - t) * (a - l))
      );
    }
  let pts: Glyph[] = [],
    seen = m.slice();
  for (let i = 0; i < N; i++)
    if (seen[i]) {
      let n = 1,
        l = w,
        a = 0,
        t = h,
        b = 0;
      q[0] = i;
      seen[i] = 0;
      for (let j = 0; j < n; j++) {
        let k = q[j],
          x = k % w,
          y = (k / w) | 0;
        l = Math.min(l, x);
        a = Math.max(a, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
        for (let f = k - w; f <= k + w; f += w)
          for (let u = f - 1; u <= f + 1; u++)
            if (seen[u]) {
              seen[u] = 0;
              q[n++] = u;
            }
      }
      let H = b - t + 1,
        W = a - l + 1;
      if (
        H < Math.max(11, w / 170) ||
        H > w / 5 ||
        W / H < 0.15 ||
        W / H > 1.14 ||
        n < W * H * 0.13 ||
        n > W * H * 0.94
      )
        continue;
      pts.push({ l, t, w: W, h: H, x: (l + a) / 2, y: (t + b) / 2 });
    }
  pts.sort((a, b) => b.h - a.h);
  pts = pts.slice(0, 850).sort((a, b) => a.x - b.x);
  let nums: Token[] = [];
  for (let p of pts) {
    if (p.used) continue;
    let f = pts.find(
      (a) =>
        !a.used &&
        a.x > p.x &&
        a.l >= p.l + p.w - 0.08 * p.h &&
        a.l - p.l - p.w < 0.34 * p.h &&
        Math.abs(a.y - p.y) < 0.22 * p.h &&
        Math.abs(a.h - p.h) < 0.25 * p.h,
    );
    let v = digit(p, w, m);
    if (f) {
      f.used = true;
      v = 10 * v + digit(f, w, m);
    }
    nums.push({
      x: f ? (p.l + f.l + f.w) / 2 : p.x,
      y: p.y,
      h: p.h,
      v,
      d: col(v),
    });
  }
  return nums;
}
function detect(ns: Token[]) {
  let result: Detection[] = [],
    abs = Math.abs;
  for (let pass = 0; pass < 40; pass++) {
    let best: Candidate | null = null;
    for (let p of ns) {
      if (p.used || !p.v || p.v > 90) continue;
      let near = ns.filter(
        (a) =>
          !a.used &&
          abs(a.h - p.h) < 0.25 * p.h &&
          abs(a.y - p.y) < 8 * p.h &&
          abs(a.x - p.x) < 30 * p.h,
      );
      for (let f of near) {
        if (f.d - p.d < 3 || f.v > 90) continue;
        let dx = (f.x - p.x) / (f.d - p.d),
          sl = (f.y - p.y) / (f.x - p.x),
          x = p.x - p.d * dx;
        if (dx < 1.17 * p.h || dx > 4 * p.h || abs(sl) > 0.18) continue;
        let lines: { y: number; cells: Map<number, Token> }[] = [];
        for (let a of near) {
          let k = Math.round((a.x - x) / dx);
          if (k < 0 || k > 8 || abs(a.x - x - k * dx) > 0.32 * dx) continue;
          let y = a.y - (a.x - p.x) * sl,
            L = lines.find((b) => abs(b.y - y) < 0.43 * p.h);
          if (!L) {
            L = { y, cells: new Map() };
            lines.push(L);
          }
          if (!L.cells.has(k) || a.d === k) L.cells.set(k, a);
        }
        lines = lines
          .filter((L) => L.cells.size >= 2)
          .sort((a, b) => a.y - b.y);
        for (let i = 0; i + 2 < lines.length; i++) {
          let rows = lines.slice(i, i + 3),
            dy = (rows[2].y - rows[0].y) / 2;
          if (
            dy < 1.04 * p.h ||
            dy > 3.9 * p.h ||
            abs(rows[1].y - rows[0].y - dy) > 0.32 * dy
          )
            continue;
          let score = 0,
            v = blank(),
            used: Token[] = [];
          rows.forEach((L, j) => {
            score -= Math.abs(5 - L.cells.size) * 1.3;
            for (let [k, a] of L.cells) {
              used.push(a);
              v[9 * j + k] = a.v;
              score += a.d === k && a.v > 0 && a.v <= 90 ? 2 : 0.25;
            }
          });
          if (score >= 15 && (!best || score > best.score))
            best = {
              score,
              v,
              used,
              x: x + 4 * dx,
              y: rows[1].y + (x + 4 * dx - p.x) * sl,
              w: 9 * dx,
              h: 3 * dy,
            };
        }
      }
    }
    if (!best) break;
    for (let a of best.used) a.used = true;
    result.push(best);
  }
  return result.sort((a, b) =>
    Math.abs(a.y - b.y) < a.h * 0.4 ? a.x - b.x : a.y - b.y,
  );
}
// Tombolissima: use the frame to orient the board and the red sliders to locate occupied cells.
function sliding(c: PixelFrame) {
  const W = c.width,
    H = c.height,
    pix = c.data,
    step = Math.max(2, Math.round(Math.max(W, H) / 550)),
    w = Math.floor(W / step),
    h = Math.floor(H / step),
    mask = new Uint8Array(w * h),
    queue = new Int32Array(w * h),
    out: Detection[] = [];
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      let z = 4 * step * (j * W + i),
        r = pix[z],
        g = pix[z + 1],
        b = pix[z + 2];
      if (r - b > 47 && g - b > 22 && g > 90 && r - g < 85) mask[j * w + i] = 1;
    }
  for (let s = 0; s < mask.length; s++)
    if (mask[s]) {
      let n = 1;
      queue[0] = s;
      mask[s] = 0;
      for (let i = 0; i < n; i++) {
        let k = queue[i];
        for (let z = k - w; z <= k + w; z += w)
          for (let f = z - 1; f <= z + 1; f++)
            if (mask[f]) {
              queue[n++] = f;
              mask[f] = 0;
            }
      }
      if (n < 700) continue;
      let best = Infinity,
        box;
      for (let a = -0.28; a < 0.281; a += 0.01) {
        let co = Math.cos(a),
          si = Math.sin(a),
          l = Infinity,
          t = Infinity,
          r = -Infinity,
          b = -Infinity;
        for (let i = 0; i < n; i += 2) {
          let x = (queue[i] % w) * step,
            y = Math.floor(queue[i] / w) * step,
            u = x * co + y * si,
            v = y * co - x * si;
          l = Math.min(l, u);
          r = Math.max(r, u);
          t = Math.min(t, v);
          b = Math.max(b, v);
        }
        let area = (r - l) * (b - t);
        if (area < best) {
          best = area;
          box = { co, si, l, t, width: r - l, height: b - t };
        }
      }
      let { co, si, l, t, width, height } = box!;
      if (
        width / height < 1.38 ||
        width / height > 1.91 ||
        (n * step * step) / best < 0.23
      )
        continue;
      let unit = width / 9.25,
        v = blank(),
        uncertain: number[] = [],
        good = true;
      function at(x: number, y: number) {
        return (
          4 *
          (Math.round((l + x) * co - (t + y) * si) +
            W * Math.round((l + x) * si + (t + y) * co))
        );
      }
      for (let row = 0; row < 3; row++) {
        let cells = [];
        for (let k = 0; k < 9; k++) {
          let cx = width / 2 + (k - 4) * unit * (0.978 + 0.013 * row),
            cy = height * (0.36 + 0.275 * row),
            hits = 0,
            sx = 0;
          for (let j = -5; j <= 5; j++)
            for (let i = -9; i <= 9; i++) {
              let x = cx + i * 0.03 * unit,
                z = at(x, cy + unit * (-0.715 + j * 0.038)),
                r = pix[z],
                g = pix[z + 1],
                b = pix[z + 2];
              if (r - g > 35 && g < 130 && b - g > -24) {
                hits++;
                sx += x;
              }
            }
          cells.push({ k, cx: hits ? sx / hits : cx, cy, hits });
        }
        cells.sort((a, b) => b.hits - a.hits);
        if (cells[4].hits < 19 || cells[5].hits > cells[4].hits * 0.8) {
          good = false;
          break;
        }
        for (let { k, cx, cy } of cells.slice(0, 5)) {
          function readDigit(offset: number) {
            let votes = templates.map(() => -2);
            for (let dy = -0.09; dy <= 0.091; dy += 0.018)
              for (let dx = -0.09; dx <= 0.091; dx += 0.018) {
                let sample = [],
                  sum = 0,
                  sq = 0;
                for (let j = 0; j < 16; j++)
                  for (let i = 0; i < 13; i++) {
                    let z = at(
                        cx + unit * (offset + dx + (i - 6) * 0.024),
                        cy + unit * (dy + (j - 7.5) * 0.024),
                      ),
                      a = Math.max(0, Math.min(1, (202 - pix[z + 1]) / 130));
                    sample.push(a);
                    sum += a;
                    sq += a * a;
                  }
                let norm = Math.sqrt(Math.max(0.01, sq - (sum * sum) / 208));
                for (let d = 0; d < 10; d++) {
                  let score = 0,
                    tmpl = templates[d];
                  for (let i = 0; i < 208; i++) score += sample[i] * tmpl[i];
                  votes[d] = Math.max(votes[d], score / norm);
                }
              }
            let digit = votes.indexOf(Math.max(...votes));
            let sorted = votes.slice().sort((a, b) => b - a);
            return {
              digit,
              weak: sorted[0] < 0.53 || sorted[0] - sorted[1] < 0.04,
            };
          }
          let { digit, weak } = readDigit(k ? 0.16 : 0.025);
          if (k === 8 && digit === 0) {
            let first = readDigit(-0.14);
            if (first.digit === 9) digit = 10;
            if (first.weak || ![8, 9].includes(first.digit)) weak = true;
          }
          if (weak || (!digit && !k)) uncertain.push(row * 9 + k);
          v[row * 9 + k] = 10 * k + digit;
        }
      }
      if (good)
        out.push({
          x: (l + width / 2) * co - (t + height / 2) * si,
          y: (l + width / 2) * si + (t + height / 2) * co,
          w: width,
          h: height,
          v,
          uncertain,
          slider: true,
        });
    }
  return out;
}
export function recognize(frame: PixelFrame) {
  const slides = sliding(frame),
    tokens = scan(frame);
  const cards = slides.concat(
    detect(
      tokens.filter(
        (n) =>
          !slides.some(
            (a) =>
              Math.abs(n.x - a.x) < 0.56 * a.w &&
              Math.abs(n.y - a.y) < 0.64 * a.h,
          ),
      ),
    ),
  );
  function select(l: number, t: number, w: number, h: number): Detection {
    const match = slides.find(
      (a) =>
        Math.abs(a.x - l - w / 2) < 0.3 * w &&
        Math.abs(a.y - t - h / 2) < 0.4 * h &&
        w > 0.6 * a.w,
    );
    if (match) return match;
    const v = blank();
    for (const a of tokens) {
      const i = Math.floor(((a.x - l) * 9) / w),
        j = Math.floor(((a.y - t) * 3) / h);
      if (
        i >= 0 &&
        i < 9 &&
        j >= 0 &&
        j < 3 &&
        a.h > h * 0.075 &&
        a.h < h * 0.34
      )
        v[j * 9 + i] = a.v;
    }
    return { x: l + w / 2, y: t + h / 2, w, h, v };
  }
  return { cards, select };
}
