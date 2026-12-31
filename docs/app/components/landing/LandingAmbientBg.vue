<script setup lang="ts">
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas');

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Calm architectural topographic contour field + silken titanium caustic light.
// Designed for Matte Carbon (#080809) & Warm Gallery Stone (#fafaf9) — low-contrast,
// glacier-slow (~22s period), fwidth-antialiased isolines, zero neon clutter.
const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform float u_dark;
uniform float u_scroll;
uniform vec2 u_pointer;

// 2D simplex-like value/gradient noise
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float gnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float a = dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0));
  float b = dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += amp * gnoise(p);
    p = rot * p * 2.02;
    amp *= 0.5;
  }
  return v;
}

void main() {
  vec2 px = v_uv * u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);

  // Normalized centered coordinates with gentle scroll parallax
  vec2 p = vec2((v_uv.x - 0.5) * aspect, 1.0 - v_uv.y);
  p.y += u_scroll * 0.14;

  // Glacier-calm time
  float t = u_time * 0.055;

  // Gentle pointer parallax
  vec2 ptr = vec2((u_pointer.x - 0.5) * aspect, u_pointer.y);
  vec2 drift = (ptr - vec2(0.0, 0.32)) * 0.06;

  // Domain-warped scalar elevation field
  vec2 q = vec2(
    fbm(p * 1.35 + vec2(t * 0.7, -t * 0.45) + drift),
    fbm(p * 1.35 + vec2(-t * 0.5, t * 0.6) + vec2(4.2, 1.7))
  );
  float field = fbm(p * 1.55 + 0.85 * q + vec2(0.0, -t * 0.3));

  // Antialiased topographic contour isolines (11 bands across field range)
  float bands = field * 11.5;
  float distToLine = abs(fract(bands - 0.5) - 0.5);
  float fw = max(fwidth(bands), 0.0001);
  float contour = 1.0 - smoothstep(0.0, fw * 1.45, distToLine);

  // Secondary major contour every 4th band, slightly crisper
  float majorBands = field * 2.875;
  float majorDist = abs(fract(majorBands - 0.5) - 0.5);
  float majorFw = max(fwidth(majorBands), 0.0001);
  float majorContour = 1.0 - smoothstep(0.0, majorFw * 1.65, majorDist);

  // Soft silken light wave catching the ridges
  float ridge = smoothstep(-0.12, 0.42, field + q.x * 0.35);
  float warmCrest = smoothstep(0.18, 0.58, q.y - field * 0.3);

  // Subtle pointer spotlight
  float ptrDist = length(vec2((v_uv.x - u_pointer.x) * aspect, (1.0 - v_uv.y) - u_pointer.y));
  float ptrGlow = exp(-ptrDist * ptrDist * 3.2);

  // Spatial envelope:
  // - Keep center behind Hero H1 calm & ultra-legible while framing the sides & top arc
  // - Softly attenuate lower down as user scrolls deep into the page
  vec2 heroCenter = vec2((v_uv.x - 0.5) * aspect, (1.0 - v_uv.y) - 0.23);
  float titleCalm = smoothstep(0.10, 0.52, length(heroCenter * vec2(0.82, 1.35)));
  float topArc = exp(-pow((1.0 - v_uv.y) - 0.16, 2.0) * 3.4);
  float scrollFade = mix(1.0, 0.52, clamp(u_scroll * 0.65, 0.0, 1.0));

  float lineMask = (contour * 0.52 + majorContour * 0.68) * mix(0.38, 1.0, titleCalm) * scrollFade;
  float sheenMask = (ridge * 0.68 + ptrGlow * 0.32) * (0.35 + 0.65 * topArc) * scrollFade;

  // Palette blending: Dark (Matte Carbon + Pearl Titanium + whisper of Vesper champagne)
  // vs Light (Gallery Stone + Warm Graphite drafting lines + sunlit alabaster sheen)
  vec3 darkBaseSheen = mix(vec3(0.86, 0.87, 0.90), vec3(0.98, 0.82, 0.66), warmCrest * 0.42);
  vec3 darkLineCol = mix(vec3(0.92, 0.92, 0.94), vec3(0.99, 0.84, 0.68), warmCrest * 0.35);

  vec3 lightBaseSheen = mix(vec3(0.55, 0.53, 0.49), vec3(0.76, 0.62, 0.45), warmCrest * 0.45);
  vec3 lightLineCol = vec3(0.16, 0.15, 0.14);

  vec3 color = vec3(0.0);
  float alpha = 0.0;

  if (u_dark > 0.5) {
    float aSheen = sheenMask * 0.072;
    float aLine = lineMask * 0.068;
    alpha = clamp(aSheen + aLine, 0.0, 0.16);
    color = (darkBaseSheen * aSheen + darkLineCol * aLine) / max(alpha, 0.0001);
  } else {
    float aSheen = sheenMask * 0.055;
    float aLine = lineMask * 0.058;
    alpha = clamp(aSheen + aLine, 0.0, 0.13);
    color = (lightBaseSheen * aSheen + lightLineCol * aLine) / max(alpha, 0.0001);
  }

  // Subtle per-pixel dither to eliminate 8-bit gradient banding on dark OLED/IPS monitors
  float dither = fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  alpha = max(0.0, alpha + dither * (1.2 / 255.0));

  fragColor = vec4(color * alpha, alpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader)
    return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas)
    return;

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  });
  if (!gl)
    return;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs)
    return;

  const program = gl.createProgram();
  if (!program)
    return;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  // Full-screen triangle (3 vertices, zero diagonal seam)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, 'u_res');
  const uTime = gl.getUniformLocation(program, 'u_time');
  const uDark = gl.getUniformLocation(program, 'u_dark');
  const uScroll = gl.getUniformLocation(program, 'u_scroll');
  const uPointer = gl.getUniformLocation(program, 'u_pointer');

  let width = 1;
  let height = 1;
  let isDark = document.documentElement.classList.contains('dark');
  let reducedMotion = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = 0;
  let running = false;

  let targetPtrX = 0.5;
  let targetPtrY = 0.24;
  let curPtrX = 0.5;
  let curPtrY = 0.24;
  let scrollRatio = 0;

  const resize = () => {
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(globalThis.innerWidth * dpr));
    const h = Math.max(1, Math.floor(globalThis.innerHeight * dpr));
    if (w !== width || h !== height) {
      width = w;
      height = h;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const startOffset = performance.now();

  const renderFrame = (now: number) => {
    curPtrX += (targetPtrX - curPtrX) * 0.04;
    curPtrY += (targetPtrY - curPtrY) * 0.04;

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.uniform2f(uRes, width, height);
    gl.uniform1f(uTime, reducedMotion ? 8.0 : (now - startOffset) * 0.001);
    gl.uniform1f(uDark, isDark ? 1.0 : 0.0);
    gl.uniform1f(uScroll, scrollRatio);
    gl.uniform2f(uPointer, curPtrX, curPtrY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Throttle to ~36fps so GPU power draw stays negligible on laptop batteries
  let lastDraw = 0;
  const FRAME_INTERVAL = 1000 / 36;

  const loop = (now: number) => {
    if (!running)
      return;
    if (now - lastDraw >= FRAME_INTERVAL) {
      lastDraw = now;
      renderFrame(now);
    }
    rafId = requestAnimationFrame(loop);
  };

  const start = () => {
    if (reducedMotion || document.visibilityState === 'hidden') {
      renderFrame(performance.now());
      return;
    }
    if (!running) {
      running = true;
      rafId = requestAnimationFrame(loop);
    }
  };

  const stop = () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (globalThis.innerWidth > 0 && globalThis.innerHeight > 0) {
      targetPtrX = e.clientX / globalThis.innerWidth;
      targetPtrY = e.clientY / globalThis.innerHeight;
    }
  };

  const onScroll = () => {
    scrollRatio = globalThis.scrollY / Math.max(globalThis.innerHeight, 1);
    if (reducedMotion)
      renderFrame(performance.now());
  };

  const onVisibility = () => {
    if (document.visibilityState === 'hidden')
      stop();
    else
      start();
  };

  const mql = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      stop();
      renderFrame(performance.now());
    }
    else {
      start();
    }
  };

  const themeObserver = new MutationObserver(() => {
    const nextDark = document.documentElement.classList.contains('dark');
    if (nextDark !== isDark) {
      isDark = nextDark;
      renderFrame(performance.now());
    }
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  const onResize = () => {
    resize();
    renderFrame(performance.now());
  };

  resize();
  onScroll();
  renderFrame(performance.now());
  start();

  globalThis.addEventListener('resize', onResize, { passive: true });
  globalThis.addEventListener('pointermove', onPointerMove, { passive: true });
  globalThis.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  mql.addEventListener('change', onMotionChange);

  onBeforeUnmount(() => {
    stop();
    themeObserver.disconnect();
    globalThis.removeEventListener('resize', onResize);
    globalThis.removeEventListener('pointermove', onPointerMove);
    globalThis.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVisibility);
    mql.removeEventListener('change', onMotionChange);
    gl.deleteBuffer(buf);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  });
});
</script>

<template>
  <div class="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none" aria-hidden="true">
    <canvas ref="canvas" class="block h-full w-full" />
  </div>
</template>
