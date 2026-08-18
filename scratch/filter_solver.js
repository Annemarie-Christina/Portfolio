// A JS script to solve CSS filter to target color #2e4455 with proper clamping
class Color {
  constructor(r, g, b) {
    this.r = r;
    this.g = g;
    this.b = b;
  }
  toString() {
    return `rgb(${Math.round(this.r)}, ${Math.round(this.g)}, ${Math.round(this.b)})`;
  }
  set(r, g, b) {
    this.r = r;
    this.g = g;
    this.b = b;
  }
  hueRotate(angle) {
    angle = (angle / 180) * Math.PI;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    this.multiply([
      0.213 + cos * 0.787 - sin * 0.213,
      0.715 - cos * 0.715 - sin * 0.715,
      0.072 - cos * 0.072 + sin * 0.928,
      0.213 - cos * 0.213 + sin * 0.143,
      0.715 + cos * 0.285 + sin * 0.140,
      0.072 - cos * 0.072 - sin * 0.283,
      0.213 - cos * 0.213 - sin * 0.787,
      0.715 - cos * 0.715 + sin * 0.715,
      0.072 + cos * 0.928 + sin * 0.072,
    ]);
  }
  grayscale(value) {
    this.multiply([
      0.2126 + 0.7874 * (1 - value),
      0.7152 - 0.7152 * (1 - value),
      0.0722 - 0.0722 * (1 - value),
      0.2126 - 0.2126 * (1 - value),
      0.7152 + 0.2848 * (1 - value),
      0.0722 - 0.0722 * (1 - value),
      0.2126 - 0.2126 * (1 - value),
      0.7152 - 0.7152 * (1 - value),
      0.0722 + 0.9278 * (1 - value),
    ]);
  }
  sepia(value) {
    this.multiply([
      0.393 + 0.607 * (1 - value),
      0.769 - 0.769 * (1 - value),
      0.189 - 0.189 * (1 - value),
      0.349 - 0.349 * (1 - value),
      0.686 + 0.314 * (1 - value),
      0.168 - 0.168 * (1 - value),
      0.272 - 0.272 * (1 - value),
      0.534 - 0.534 * (1 - value),
      0.131 + 0.869 * (1 - value),
    ]);
  }
  saturate(value) {
    this.multiply([
      0.213 + 0.787 * value,
      0.715 - 0.715 * value,
      0.072 - 0.072 * value,
      0.213 - 0.213 * value,
      0.715 + 0.285 * value,
      0.072 - 0.072 * value,
      0.213 - 0.213 * value,
      0.715 - 0.715 * value,
      0.072 + 0.928 * value,
    ]);
  }
  multiply(matrix) {
    const newR = this.r * matrix[0] + this.g * matrix[1] + this.b * matrix[2];
    const newG = this.r * matrix[3] + this.g * matrix[4] + this.b * matrix[5];
    const newB = this.r * matrix[6] + this.g * matrix[7] + this.b * matrix[8];
    this.r = Math.max(0, Math.min(255, newR));
    this.g = Math.max(0, Math.min(255, newG));
    this.b = Math.max(0, Math.min(255, newB));
  }
  invert(value) {
    this.r = this.clamp((1 - value) * this.r + value * (255 - this.r));
    this.g = this.clamp((1 - value) * this.g + value * (255 - this.g));
    this.b = this.clamp((1 - value) * this.b + value * (255 - this.b));
  }
  brightness(value) {
    this.r = this.clamp(this.r * value);
    this.g = this.clamp(this.g * value);
    this.b = this.clamp(this.b * value);
  }
  contrast(value) {
    this.r = this.clamp((this.r - 128) * value + 128);
    this.g = this.clamp((this.g - 128) * value + 128);
    this.b = this.clamp((this.b - 128) * value + 128);
  }
  clamp(value) {
    return Math.max(0, Math.min(255, value));
  }
}

class Solver {
  constructor(target) {
    this.target = target;
    this.targetHSL = this.rgbToHsl(target.r, target.g, target.b);
    this.reusedColor = new Color(0, 0, 0);
  }
  solve() {
    const result = this.solveNarrow(this.solveWide());
    return {
      values: result.values,
      loss: result.loss,
      filter: this.css(result.values),
    };
  }
  solveWide() {
    const A = 5;
    const c = 15;
    const a = [60, 180, 18000, 600, 1.2, 1.2];
    let best = { loss: Infinity };
    for (let i = 0; i < 3; i++) {
      const initial = [50, 20, 3750, 50, 100, 100];
      const res = this.spsa(A, a, c, initial, 1000);
      if (res.loss < best.loss) {
        best = res;
      }
    }
    return best;
  }
  solveNarrow(wide) {
    const A = 100;
    const c = 2;
    const a = [0.25, 0.25, 10, 0.25, 0.01, 0.01];
    return this.spsa(A, a, c, wide.values, 500);
  }
  spsa(A, a, c, values, iters) {
    const alpha = 0.602;
    const gamma = 0.101;
    let best = null;
    let bestLoss = Infinity;
    const deltas = new Array(6);
    const highArgs = new Array(6);
    const lowArgs = new Array(6);
    for (let k = 0; k < iters; k++) {
      const ck = c / Math.pow(k + 1, gamma);
      for (let i = 0; i < 6; i++) {
        deltas[i] = Math.random() > 0.5 ? 1 : -1;
        highArgs[i] = values[i] + ck * deltas[i];
        lowArgs[i] = values[i] - ck * deltas[i];
      }
      const lossHigh = this.loss(highArgs);
      const lossLow = this.loss(lowArgs);
      const ak = a.map(val => val / Math.pow(k + 1 + A, alpha));
      for (let i = 0; i < 6; i++) {
        const g = (lossHigh - lossLow) / (2 * ck * deltas[i]);
        values[i] = values[i] - ak[i] * g;
      }
      // Clamp values to valid bounds
      values[0] = Math.max(0, Math.min(100, values[0])); // invert
      values[1] = Math.max(0, Math.min(100, values[1])); // sepia
      values[2] = Math.max(0, Math.min(10000, values[2])); // saturate
      values[3] = (values[3] + 360) % 360; // hue-rotate
      values[4] = Math.max(0, Math.min(300, values[4])); // brightness
      values[5] = Math.max(0, Math.min(300, values[5])); // contrast

      const loss = this.loss(values);
      if (loss < bestLoss) {
        best = values.slice(0);
        bestLoss = loss;
      }
    }
    return { values: best, loss: bestLoss };
  }
  loss(filters) {
    const color = this.reusedColor;
    color.set(0, 0, 0);
    color.invert(filters[0] / 100);
    color.sepia(filters[1] / 100);
    color.saturate(filters[2] / 100);
    color.hueRotate(filters[3]);
    color.brightness(filters[4] / 100);
    color.contrast(filters[5] / 100);
    const hsl = this.rgbToHsl(color.r, color.g, color.b);
    return (
      Math.abs(color.r - this.target.r) +
      Math.abs(color.g - this.target.g) +
      Math.abs(color.b - this.target.b) +
      Math.abs(hsl[0] - this.targetHSL[0]) * 0.5 +
      Math.abs(hsl[1] - this.targetHSL[1]) * 0.5 +
      Math.abs(hsl[2] - this.targetHSL[2]) * 0.5
    );
  }
  css(filters) {
    function fmt(idx, multiplier = 1) {
      return Math.round(filters[idx] * multiplier);
    }
    return `invert(${fmt(0)}%) sepia(${fmt(1)}%) saturate(${fmt(2)}%) hue-rotate(${fmt(3)}deg) brightness(${fmt(4)}%) contrast(${fmt(5)}%)`;
  }
  rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        case b:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return [h * 360, s * 100, l * 100];
  }
}

// Convert #2e4455 (46, 68, 85)
const target = new Color(46, 68, 85);
const s = new Solver(target);
const res = s.solve();
console.log('Result for #2e4455:', res.filter);
