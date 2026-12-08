/**
 * Experimental WebGL2 backdrop. Draws a tinted field and a handful of point
 * embers behind the Canvas 2D UI. If WebGL2 is missing, callers keep Canvas 2D.
 */
export class WebGLBackdrop {
  readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private time = 0;

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.canvas = canvas;
    this.gl = gl;
    const program = gl.createProgram();
    if (!program) throw new Error('webgl program');
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(String(gl.getProgramInfoLog(program)));
    }
    this.program = program;
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error('webgl buffer');
    this.buffer = buffer;
    const seeds = new Float32Array(EMBER_COUNT * 3);
    for (let i = 0; i < EMBER_COUNT; i += 1) {
      seeds[i * 3] = Math.random();
      seeds[i * 3 + 1] = Math.random();
      seeds[i * 3 + 2] = 0.4 + Math.random() * 1.4;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  }

  /** Insert a backdrop canvas behind `host`, or return null when WebGL2 is unavailable. */
  static tryCreate(host: HTMLCanvasElement): WebGLBackdrop | null {
    const parent = host.parentElement;
    if (!parent) return null;
    const canvas = document.createElement('canvas');
    canvas.dataset.renderer = 'webgl-backdrop';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.zIndex = '0';
    canvas.style.pointerEvents = 'none';
    host.style.position = host.style.position || 'absolute';
    host.style.zIndex = '1';
    parent.insertBefore(canvas, host);
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) {
      canvas.remove();
      return null;
    }
    try {
      return new WebGLBackdrop(canvas, gl);
    } catch {
      canvas.remove();
      return null;
    }
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.gl.viewport(0, 0, w, h);
    }
  }

  draw(dt: number, rgb: readonly [number, number, number]): void {
    this.time += dt;
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(rgb[0], rgb[1], rgb[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    const loc = gl.getAttribLocation(this.program, 'aSeed');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(this.program, 'uTime'), this.time);
    gl.uniform3f(gl.getUniformLocation(this.program, 'uTint'), rgb[0], rgb[1], rgb[2]);
    gl.drawArrays(gl.POINTS, 0, EMBER_COUNT);
  }

  destroy(): void {
    this.gl.deleteProgram(this.program);
    this.gl.deleteBuffer(this.buffer);
    this.canvas.remove();
  }
}

const EMBER_COUNT = 48;

const VERT = `#version 300 es
in vec3 aSeed;
uniform float uTime;
void main() {
  float y = fract(aSeed.y - uTime * (0.04 + aSeed.z * 0.03));
  float x = fract(aSeed.x + sin(uTime * 0.3 + aSeed.z) * 0.02);
  gl_Position = vec4(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 2.0 + aSeed.z * 3.0;
}
`;

const FRAG = `#version 300 es
precision mediump float;
uniform vec3 uTint;
out vec4 outColor;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  vec3 color = mix(uTint, vec3(1.0), 0.55);
  outColor = vec4(color, 1.0 - d);
}
`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('webgl shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(String(gl.getShaderInfoLog(shader)));
  }
  return shader;
}

/** Parse #rrggbb into 0..1 channels for the experimental backdrop. */
export function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  if (value.length < 6) return [0.05, 0.04, 0.08];
  return [
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255,
  ];
}
