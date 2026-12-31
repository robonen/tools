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

// Sculptural 3D silk caustics + curved magnetic stream-filaments with travelling light comets
// + caustic-illuminated precision 28px drafting lattice & spring-physics pointer lens
const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform float u_dark;
uniform float u_scroll;
uniform vec2 u_pointer;
uniform vec2 u_ptrVel;
uniform float u_ptrEnergy;

void main() {
  vec2 px = v_uv * u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  float yDown = 1.0 - v_uv.y;

  // Aspect-corrected canopy space with scroll parallax
  vec2 p = vec2((v_uv.x - 0.5) * aspect, yDown - 0.33);
  p.y += u_scroll * 0.17;

  // Autonomous Lissajous studio light orbit (keeps scene gracefully alive even hands-off)
  vec2 orbitPos = vec2(
    0.44 * aspect * cos(u_time * 0.21 + 0.6),
    0.16 * sin(u_time * 0.29) - 0.07
  );
  float orbitGlow = exp(-dot(p - orbitPos, p - orbitPos) * 2.1);

  // Spring-damped pointer optical lens & dispersive ripple wake
  vec2 ptr = vec2((u_pointer.x - 0.5) * aspect, u_pointer.y - 0.33 + u_scroll * 0.17);
  vec2 toPtr = p - ptr;
  float ptrDist = length(toPtr);
  float lens = exp(-ptrDist * ptrDist * 3.8);

  vec2 warped = p - toPtr * (lens * 0.16) + u_ptrVel * (lens * 0.25);
  float ripple = sin(ptrDist * 19.0 - u_time * 3.8) * exp(-ptrDist * 3.1) * u_ptrEnergy * 0.28;

  // Multi-octave rotational ridged silk caustics
  float t = u_time * 0.42;
  vec2 q = warped * 1.42;
  q.y += 0.22 * (q.x * q.x) - 0.08 * q.x;

  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  float caustic = 0.0;
  float silk = 0.0;
  float dichPhase = 0.0;
  vec2 flow = vec2(0.0);

  for (int i = 0; i < 5; i++) {
    float fi = float(i) + 1.0;
    q = rot * (q * 1.16);
    flow += vec2(
      sin(q.y * 1.46 + t * (0.86 + fi * 0.12) + fi * 1.7),
      cos(q.x * 1.38 - t * (0.72 + fi * 0.10) + fi * 2.3)
    ) / fi;

    vec2 w = q + flow * 0.60 + ripple;
    float wave = sin(w.x * 1.32 + cos(w.y * 1.22 + t * 0.58) - t * 0.46);

    float ridge = 1.0 - abs(wave);
    caustic += pow(max(ridge, 0.0), 3.6) / (0.62 + fi * 0.36);
    silk += (0.5 + 0.5 * wave) / fi;
    dichPhase += sin(w.x * 0.82 - w.y * 0.92 + t * 0.52) / fi;
  }

  caustic = clamp(caustic * 0.58, 0.0, 1.0);
  silk = clamp(silk * 0.46, 0.0, 1.0);
  float dich = clamp(0.5 + 0.48 * dichPhase, 0.0, 1.0);

  // Curved fluid stream-function (pinches & fans like blown silk / magnetic field lines)
  float arch = 0.24 * sin(warped.x * 1.55 - t * 0.42)
             + 0.15 * cos(warped.x * 2.35 + warped.y * 1.8 + t * 0.34);
  float psi = warped.y * 0.92 + warped.x * 0.14 + arch + (flow.y * 0.42 - flow.x * 0.25) + ripple * 0.35;
  float streamPhase = psi * 7.2;

  float fracPhase = fract(streamPhase);
  float lineDist = abs(fracPhase - 0.5);
  float fw = max(fwidth(streamPhase), 0.0001);

  // Crisp fwidth-antialiased gossamer filament + soft halo strictly zeroed before cell boundary
  float rawFilament = 1.0 - smoothstep(0.0, fw * 1.35, lineDist);
  float boundarySafe = smoothstep(0.46, 0.18, lineDist);
  float softTrack = (1.0 - smoothstep(0.0, fw * 4.8, lineDist)) * boundarySafe;

  // Asymmetric light comets gliding smoothly along each curved silk filament
  float filamentId = floor(streamPhase);
  float idHashA = fract(sin(filamentId * 91.7 + 13.1) * 43758.5453);
  float idHashB = fract(sin(filamentId * 37.3 + 7.9) * 19341.7231);
  float dir = idHashA > 0.32 ? 1.0 : -1.0;
  float speed = 0.16 + 0.16 * idHashA;

  float along = (warped.x * 1.65 - warped.y * 0.25 + flow.x * 0.32) * dir;
  float travel = fract(u_time * speed - along * 0.34 + idHashB);
  float comet = smoothstep(0.0, 0.075, travel) * exp(-travel * 4.6) * (1.0 - travel) * 1.55;

  float filamentReveal = smoothstep(0.14, 0.66, caustic + lens * 0.45 + orbitGlow * 0.28);
  float filament = rawFilament * (filamentReveal * 0.85 + comet * 1.25);
  float cometGlow = softTrack * comet;

  // Precision 28px drafting micro-nodes illuminated by caustics, cursor lens, and passing comets
  float cellPx = 28.0 * u_dpr;
  vec2 cell = fract(px / cellPx) - 0.5;
  float dotDist = length(cell) * cellPx;
  float rawDot = 1.0 - smoothstep(0.55 * u_dpr, 1.8 * u_dpr, dotDist);
  float dotLight = clamp(caustic * 0.92 + lens * 0.68 + cometGlow * 0.9 + orbitGlow * 0.22, 0.0, 1.0);
  float microDot = rawDot * pow(dotLight, 1.55);

  // Spatial composition:
  // 1) Elliptical readability sanctuary behind Hero H1 & subtitle
  vec2 heroCore = vec2((v_uv.x - 0.5) * aspect / 0.47, (yDown - 0.24) / 0.13);
  float sanctuary = smoothstep(0.36, 1.26, length(heroCore));

  // 2) Architectural canopy envelope + scroll sustain
  float canopy = 0.44 + 0.56 * exp(-pow(yDown - 0.22, 2.0) * 2.0);
  float edgeVignette = smoothstep(0.0, 0.07, v_uv.x) * smoothstep(1.0, 0.93, v_uv.x);
  float scrollSustain = mix(1.0, 0.64, clamp(u_scroll * 0.45, 0.0, 1.0));

  float envVol = mix(0.42, 1.0, sanctuary) * canopy * scrollSustain;
  float envCrisp = mix(0.15, 1.0, sanctuary) * canopy * edgeVignette * scrollSustain;

  float mCaustic = (caustic * 0.88 + lens * 0.26 + orbitGlow * 0.16) * envVol;
  float mSilk = silk * envVol;
  float mFilament = filament * envCrisp;
  float mComet = cometGlow * envCrisp;
  float mDot = microDot * envCrisp;

  vec3 color = vec3(0.0);
  float alpha = 0.0;

  if (u_dark > 0.5) {
    // Matte Carbon (#080809): Dichroic Liquid Titanium + Vesper Champagne + Moonlight Slate
    vec3 coolTitanium = vec3(0.66, 0.78, 0.96);
    vec3 vesperChampagne = vec3(1.00, 0.78, 0.54);
    vec3 purePearl = vec3(0.97, 0.97, 0.99);

    vec3 causticCol = mix(coolTitanium, vesperChampagne, smoothstep(0.18, 0.82, dich));
    causticCol = mix(causticCol, purePearl, pow(caustic, 2.0) * 0.60);
    vec3 crispCol = mix(purePearl, vesperChampagne, 0.35 + dich * 0.40);

    float aVol = mCaustic * 0.215 + mSilk * 0.038 + mComet * 0.13;
    float aCrisp = mFilament * 0.155 + mDot * 0.185;
    alpha = clamp(aVol + aCrisp, 0.0, 0.38);
    color = (causticCol * aVol + crispCol * aCrisp) / max(alpha, 0.0001);
  } else {
    // Warm Gallery Stone (#fafaf9): Sunlit Amber-Champagne + Cool Slate-Titanium Relief
    vec3 warmAmber = vec3(0.85, 0.58, 0.28);
    vec3 coolSlate = vec3(0.34, 0.43, 0.58);
    vec3 bronzeInk = mix(vec3(0.18, 0.22, 0.30), vec3(0.58, 0.38, 0.15), 0.30 + dich * 0.55);

    vec3 causticCol = mix(coolSlate, warmAmber, smoothstep(0.20, 0.80, dich));

    float aVol = mCaustic * 0.175 + mSilk * 0.044 + mComet * 0.105;
    float aCrisp = mFilament * 0.14 + mDot * 0.165;
    alpha = clamp(aVol + aCrisp, 0.0, 0.32);
    color = (causticCol * aVol + bronzeInk * aCrisp) / max(alpha, 0.0001);
  }

  // Per-pixel dither to prevent 8-bit gradient banding
  float dither = fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  alpha = max(0.0, alpha + dither * (1.3 / 255.0));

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

  let gl: WebGL2RenderingContext | null = null;
  let vs: WebGLShader | null = null;
  let fs: WebGLShader | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let buf: WebGLBuffer | null = null;

  let uRes: WebGLUniformLocation | null = null;
  let uDpr: WebGLUniformLocation | null = null;
  let uTime: WebGLUniformLocation | null = null;
  let uDark: WebGLUniformLocation | null = null;
  let uScroll: WebGLUniformLocation | null = null;
  let uPointer: WebGLUniformLocation | null = null;
  let uPtrVel: WebGLUniformLocation | null = null;
  let uPtrEnergy: WebGLUniformLocation | null = null;

  let width = 1;
  let height = 1;
  let currentDpr = 1;
  let isDark = document.documentElement.classList.contains('dark');
  let reducedMotion = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let contextLost = false;
  let rafId = 0;
  let running = false;

  // Damped 2D harmonic spring state for tactile pointer interaction
  let targetPtrX = 0.5;
  let targetPtrY = 0.24;
  let curPtrX = 0.5;
  let curPtrY = 0.24;
  let velPtrX = 0;
  let velPtrY = 0;
  let ptrEnergy = 0;
  let scrollRatio = 0;

  const initGL = (): boolean => {
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    });
    if (!gl)
      return false;

    vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs)
      return false;

    program = gl.createProgram();
    if (!program)
      return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      program = null;
      return false;
    }

    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    uRes = gl.getUniformLocation(program, 'u_res');
    uDpr = gl.getUniformLocation(program, 'u_dpr');
    uTime = gl.getUniformLocation(program, 'u_time');
    uDark = gl.getUniformLocation(program, 'u_dark');
    uScroll = gl.getUniformLocation(program, 'u_scroll');
    uPointer = gl.getUniformLocation(program, 'u_pointer');
    uPtrVel = gl.getUniformLocation(program, 'u_ptrVel');
    uPtrEnergy = gl.getUniformLocation(program, 'u_ptrEnergy');

    width = 0;
    height = 0;
    return true;
  };

  const disposeGL = () => {
    if (!gl)
      return;
    if (buf)
      gl.deleteBuffer(buf);
    if (vao)
      gl.deleteVertexArray(vao);
    if (program)
      gl.deleteProgram(program);
    if (vs)
      gl.deleteShader(vs);
    if (fs)
      gl.deleteShader(fs);
    buf = null;
    vao = null;
    program = null;
    vs = null;
    fs = null;
  };

  if (!initGL())
    return;

  const resize = () => {
    if (!gl || contextLost)
      return;
    currentDpr = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(globalThis.innerWidth * currentDpr));
    const h = Math.max(1, Math.floor(globalThis.innerHeight * currentDpr));
    if (w !== width || h !== height) {
      width = w;
      height = h;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const startOffset = performance.now();
  let prevFrameTime = startOffset;

  const renderFrame = (now: number) => {
    if (!gl || !program || !vao || contextLost)
      return;

    const dt = Math.min((now - prevFrameTime) * 0.001, 0.05);
    prevFrameTime = now;

    // Spring physics (stiffness = 28, damping = 8.5)
    const ax = (targetPtrX - curPtrX) * 28 - velPtrX * 8.5;
    const ay = (targetPtrY - curPtrY) * 28 - velPtrY * 8.5;
    velPtrX += ax * dt;
    velPtrY += ay * dt;
    curPtrX += velPtrX * dt;
    curPtrY += velPtrY * dt;

    const speed = Math.hypot(velPtrX, velPtrY);
    ptrEnergy = Math.min(1, ptrEnergy * Math.exp(-dt * 2.8) + speed * dt * 4.2);

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.uniform2f(uRes, width, height);
    gl.uniform1f(uDpr, currentDpr);
    gl.uniform1f(uTime, reducedMotion ? 6.4 : (now - startOffset) * 0.001);
    gl.uniform1f(uDark, isDark ? 1.0 : 0.0);
    gl.uniform1f(uScroll, scrollRatio);
    gl.uniform2f(uPointer, curPtrX, curPtrY);
    gl.uniform2f(uPtrVel, velPtrX, velPtrY);
    gl.uniform1f(uPtrEnergy, reducedMotion ? 0 : ptrEnergy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Smooth 60fps cap
  let lastDraw = 0;
  const FRAME_INTERVAL = 1000 / 60;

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
    if (contextLost)
      return;
    if (reducedMotion || document.visibilityState === 'hidden') {
      prevFrameTime = performance.now();
      renderFrame(prevFrameTime);
      return;
    }
    if (!running) {
      running = true;
      prevFrameTime = performance.now();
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

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    stop();
  };

  const onContextRestored = () => {
    contextLost = false;
    if (initGL()) {
      resize();
      renderFrame(performance.now());
      start();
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

  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  globalThis.addEventListener('resize', onResize, { passive: true });
  globalThis.addEventListener('pointermove', onPointerMove, { passive: true });
  globalThis.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  mql.addEventListener('change', onMotionChange);

  onBeforeUnmount(() => {
    stop();
    themeObserver.disconnect();
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    globalThis.removeEventListener('resize', onResize);
    globalThis.removeEventListener('pointermove', onPointerMove);
    globalThis.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVisibility);
    mql.removeEventListener('change', onMotionChange);
    disposeGL();
  });
});
</script>

<template>
  <div class="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none" aria-hidden="true">
    <canvas ref="canvas" class="block h-full w-full" />
  </div>
</template>
