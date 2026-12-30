/* =========================================================
   WANOS — four field views for the spatial audio driver
   field  / 地形 : 3D digital-twin terrain, contour sheen, halo
   array  / 阵列 : a living survey of signal columns
   echo   / 声场 : tilted orbits, scanning nodes, geodesic core
   flow   / 流光 : layered energy ribbons over a grid floor

   Interaction: pointer parallax + wheel / arrow dolly into
   depth. The foreground stays quiet 2D DOM.
   ========================================================= */
(function () {
  "use strict";

  var space = document.getElementById("space");
  var canvas = document.getElementById("space-canvas");
  var pickerBar = document.querySelector(".space-bar");
  var body = document.body;
  var themeAtStart = "green";
  try {
    var rememberedTheme = localStorage.getItem("wanos-theme");
    if (rememberedTheme === "amber") rememberedTheme = "red";
    if (["green", "cyan", "purple", "red"].indexOf(rememberedTheme) !== -1) themeAtStart = rememberedTheme;
  } catch (err) { /* storage can be unavailable */ }
  body.setAttribute("data-theme", themeAtStart);
  try {
    var rememberedSpace = localStorage.getItem("wanos-space-" + themeAtStart);
    if (!rememberedSpace && themeAtStart === "red") rememberedSpace = localStorage.getItem("wanos-space-amber");
    if (["field", "array", "echo", "flow"].indexOf(rememberedSpace) !== -1) body.setAttribute("data-space", rememberedSpace);
  } catch (err) { /* storage can be unavailable */ }
  if (!body.getAttribute("data-space")) body.setAttribute("data-space", "flow");
  if (!space || !canvas || !window.THREE) {
    if (space) space.classList.add("no-webgl");
    if (pickerBar) pickerBar.hidden = true;
    return;
  }

  var TAU = Math.PI * 2;
  var prefersReduced = false;
  try { prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (err) { /* no-op */ }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (err) {
    space.classList.add("no-webgl");
    if (pickerBar) pickerBar.hidden = true;
    return;
  }
  renderer.setClearColor(0x000000, 0);
  if ("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  var motion = !prefersReduced;
  var time = 0;
  var lastFrame = performance.now();
  var pointer = { x: 0, y: 0 };
  var smoothPointer = { x: 0, y: 0 };
  var dolly = 0;
  var targetDolly = 0;
  var frameLift = 0;
  var tempVec = new THREE.Vector3();
  var tempColor = new THREE.Color();
  var tempColorB = new THREE.Color();

  /* ---------- shared helpers ---------- */
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function gaussian() {
    var u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  }

  function makeGlowTexture() {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.2, "rgba(255,255,255,.94)");
    g.addColorStop(0.46, "rgba(255,255,255,.34)");
    g.addColorStop(0.76, "rgba(255,255,255,.07)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new THREE.CanvasTexture(c);
    if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  var glowTexture = makeGlowTexture();

  var GREEN_PALETTE = [
    [0.95, 1.0, 0.93],
    [0.72, 0.97, 0.8],
    [0.47, 0.9, 0.63],
    [0.84, 0.96, 0.62],
    [0.6, 0.88, 0.86]
  ];
  var WHITE_GREEN_PALETTE = [
    [0.96, 1.0, 0.94],
    [0.82, 1.0, 0.85],
    [0.68, 0.92, 0.77],
    [0.94, 0.96, 0.78]
  ];

  function makeStarField(count, spread, center, size, opacity, options) {
    options = options || {};
    var palette = options.palette || GREEN_PALETTE;
    var positions = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);

    for (var i = 0; i < count; i++) {
      var x = (Math.random() - 0.5) * spread[0];
      var y = (Math.random() - 0.5) * spread[1];
      var z = (Math.random() - 0.5) * spread[2];
      if (options.keepCenterCalm && Math.abs(x) < spread[0] * 0.14 && Math.abs(y) < spread[1] * 0.18) {
        x += (x < 0 ? -1 : 1) * spread[0] * 0.15;
      }
      positions[i * 3] = center[0] + x;
      positions[i * 3 + 1] = center[1] + y;
      positions[i * 3 + 2] = center[2] + z;

      var c = palette[(Math.random() * palette.length) | 0];
      var dim = 0.75 + Math.random() * 0.25;
      colors[i * 3] = c[0] * dim;
      colors[i * 3 + 1] = c[1] * dim;
      colors[i * 3 + 2] = c[2] * dim;
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    var mat = new THREE.PointsMaterial({
      size: size,
      map: glowTexture,
      transparent: true,
      opacity: opacity,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      alphaTest: 0.015
    });
    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return points;
  }

  function updateCamera(camera, cfg, timeNow, p, d) {
    camera.position.x = cfg.x + Math.sin(timeNow * 0.07 + cfg.phase) * cfg.driftX + p.x * cfg.parallaxX;
    camera.position.y = cfg.y + Math.sin(timeNow * 0.1 + cfg.phase + 0.8) * cfg.driftY - p.y * cfg.parallaxY;
    camera.position.z = cfg.z - d * cfg.depthScale + Math.sin(timeNow * 0.055 + cfg.phase) * cfg.driftZ;
    camera.lookAt(
      cfg.lookX + p.x * cfg.lookParallaxX + Math.sin(timeNow * 0.065 + cfg.phase) * 0.06,
      cfg.lookY - frameLift - p.y * cfg.lookParallaxY + Math.sin(timeNow * 0.09 + cfg.phase) * 0.035,
      cfg.lookZ
    );
  }

  /* ---------- perspective data grid ---------- */
  function makeGridFloor(width, depth, y, zCenter, opacity, centerX, centerZ, tint) {
    var geo = new THREE.PlaneGeometry(width, depth);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      extensions: { derivatives: true },
      uniforms: {
        uColor: { value: new THREE.Color(tint || "#98f3ab") },
        uOpacity: { value: opacity },
        uCenter: { value: new THREE.Vector2(centerX, centerZ) }
      },
      vertexShader: [
        "varying vec3 vWorld;",
        "void main() {",
        "  vec4 wp = modelMatrix * vec4(position, 1.0);",
        "  vWorld = wp.xyz;",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uColor;",
        "uniform float uOpacity;",
        "uniform vec2 uCenter;",
        "varying vec3 vWorld;",
        "void main() {",
        "  vec2 p = vWorld.xz;",
        "  vec2 c1 = p / 2.4;",
        "  vec2 g1 = abs(fract(c1 - 0.5) - 0.5) / fwidth(c1);",
        "  float l1 = 1.0 - min(min(g1.x, g1.y), 1.0);",
        "  vec2 c2 = p / 12.0;",
        "  vec2 g2 = abs(fract(c2 - 0.5) - 0.5) / fwidth(c2);",
        "  float l2 = 1.0 - min(min(g2.x, g2.y), 1.0);",
        "  float fade = smoothstep(64.0, 10.0, length(p - uCenter));",
        "  float a = (l1 * 0.1 + l2 * 0.27) * fade;",
        "  gl_FragColor = vec4(uColor * 1.9, a * uOpacity);",
        "}"
      ].join("\n")
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, y, zCenter);
    mesh.frustumCulled = false;
    return mesh;
  }

  /* ---------- ground halo: contour rings + scanning fans ---------- */
  function makeGroundHalo(opts) {
    var center = opts.center;
    var sample = opts.sample || null;
    var ringGroup = new THREE.Group();
    var ringMats = [];
    var sectorGroup = new THREE.Group();
    sectorGroup.position.set(center.x, opts.sectorY != null ? opts.sectorY : (opts.y || 0), center.z);
    var sectorMeshes = [];

    (opts.rings || []).forEach(function (spec) {
      var segments = spec.segments || 180;
      var pts = [];
      for (var i = 0; i < segments; i++) {
        var a = (i / segments) * TAU;
        var x = center.x + Math.cos(a) * spec.r;
        var z = center.z + Math.sin(a) * spec.r;
        var y = sample ? sample(x, z) : (opts.y || 0);
        pts.push(new THREE.Vector3(x, y + (spec.lift != null ? spec.lift : 0.08), z));
      }
      var geo = new THREE.BufferGeometry().setFromPoints(pts);
      var mat, line;
      if (spec.dashed) {
        mat = new THREE.LineDashedMaterial({
          color: spec.color || "#9bf5ad",
          transparent: true,
          opacity: spec.opacity,
          dashSize: spec.dash || 0.6,
          gapSize: spec.gap || 0.4,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending
        });
        line = new THREE.Line(geo, mat);
        line.computeLineDistances();
      } else {
        mat = new THREE.LineBasicMaterial({
          color: spec.color || "#9bf5ad",
          transparent: true,
          opacity: spec.opacity,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending
        });
        line = new THREE.LineLoop(geo, mat);
      }
      line.renderOrder = 4;
      line.frustumCulled = false;
      ringGroup.add(line);
      ringMats.push({ mat: mat, base: spec.opacity, phase: ringMats.length * 1.9 });
    });

    (opts.sectors || []).forEach(function (spec) {
      var seg = Math.max(14, Math.round(Math.abs(spec.a1 - spec.a0) * 40));
      var positions = [0, 0, 0];
      var indices = [];
      for (var i = 0; i <= seg; i++) {
        var a = spec.a0 + (spec.a1 - spec.a0) * (i / seg);
        positions.push(Math.cos(a) * spec.r, 0, Math.sin(a) * spec.r);
      }
      for (var j = 1; j <= seg; j++) indices.push(0, j, j + 1);
      var geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      var mat = new THREE.MeshBasicMaterial({
        color: spec.color || "#7ef096",
        transparent: true,
        opacity: spec.opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.y = spec.rotation || 0;
      mesh.renderOrder = 3;
      mesh.frustumCulled = false;
      sectorGroup.add(mesh);
      sectorMeshes.push({ mesh: mesh, mat: mat, base: spec.opacity, speed: spec.speed || 0, rotation: spec.rotation || 0, phase: sectorMeshes.length * 2.2 });
    });

    function update(t) {
      for (var i = 0; i < ringMats.length; i++) {
        ringMats[i].mat.opacity = ringMats[i].base * (0.86 + 0.14 * Math.sin(t * 0.55 + ringMats[i].phase));
      }
      for (var j = 0; j < sectorMeshes.length; j++) {
        var s = sectorMeshes[j];
        s.mesh.rotation.y = s.rotation + t * s.speed;
        s.mat.opacity = s.base * (0.82 + 0.18 * Math.sin(t * 0.85 + s.phase));
      }
    }

    return { ringGroup: ringGroup, sectorGroup: sectorGroup, update: update };
  }

  /* =========================================================
     01 — 地形 / FIELD : digital-twin sonic terrain (default)
     ========================================================= */
  function fieldHeight(x, z) {
    var h = Math.sin(x * 0.085 + 0.6) * Math.cos(z * 0.10 - 0.35) * 1.45;
    h += Math.sin(x * 0.21 + z * 0.13 + 1.2) * 0.7;
    h += Math.sin(x * 0.43 - z * 0.36 + 0.4) * 0.28;
    h += Math.cos(x * 0.055 + z * 0.045 + 2.0) * 0.9;

    // a basin beneath the product and a raised rim: the "ping" of the field
    var dx = x;
    var dz = z + 9;
    var d = Math.sqrt(dx * dx * 0.55 + dz * dz * 0.32);
    h -= Math.exp(-(d * d) / 170) * 2.7;
    h += Math.exp(-Math.pow((d - 12.5) / 5.5, 2)) * 1.15;

    // distant ridges close the horizon
    var far = clamp((-z - 20) / 50, 0, 1);
    h += far * (2.0 + Math.sin(x * 0.075 + 1.8) * 2.2);
    h += Math.sin(x * 0.04 + 0.2) * 0.9;
    return h;
  }

  function buildField() {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 240);

    var xMin = -68, xMax = 68, zMin = -84, zMax = 24;
    var nx = 150, nz = 112;
    var positions = new Float32Array((nx + 1) * (nz + 1) * 3);
    var elevations = new Float32Array((nx + 1) * (nz + 1));
    var indices = [];

    for (var iz = 0; iz <= nz; iz++) {
      var z = zMin + (zMax - zMin) * (iz / nz);
      for (var ix = 0; ix <= nx; ix++) {
        var x = xMin + (xMax - xMin) * (ix / nx);
        var h = fieldHeight(x, z);
        var k = iz * (nx + 1) + ix;
        positions[k * 3] = x;
        positions[k * 3 + 1] = h;
        positions[k * 3 + 2] = z;
        elevations[k] = h;
      }
    }
    for (var iz2 = 0; iz2 < nz; iz2++) {
      for (var ix2 = 0; ix2 < nx; ix2++) {
        var a = iz2 * (nx + 1) + ix2;
        var b = a + 1;
        var c = a + nx + 1;
        var d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aElev", new THREE.BufferAttribute(elevations, 1));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    var terrainMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      extensions: { derivatives: true },
      vertexShader: [
        "attribute float aElev;",
        "varying float vElev;",
        "varying vec3 vPos;",
        "varying vec3 vNormal;",
        "void main() {",
        "  vElev = aElev;",
        "  vPos = position;",
        "  vNormal = normal;",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime;",
        "varying float vElev;",
        "varying vec3 vPos;",
        "varying vec3 vNormal;",
        "void main() {",
        "  vec3 N = normalize(vNormal);",
        "  vec3 L = normalize(vec3(-0.5, 0.66, 0.4));",
        "  float diff = max(dot(N, L), 0.0);",
        "  vec3 low = vec3(0.025, 0.034, 0.031);",
        "  vec3 mid = vec3(0.116, 0.14, 0.13);",
        "  vec3 high = vec3(0.288, 0.332, 0.313);",
        "  vec3 base = mix(low, mid, smoothstep(-2.5, 1.1, vElev));",
        "  base = mix(base, high, smoothstep(1.1, 5.0, vElev));",
        "  vec3 col = base * (0.4 + 1.05 * diff);",
        "  col *= mix(0.64, 1.08, smoothstep(-2.8, 0.8, vElev));",
        "  float lv = vElev / 0.55;",
        "  float f = abs(fract(lv - 0.5) - 0.5);",
        "  float w = fwidth(lv);",
        "  float contour = 1.0 - smoothstep(w * 0.32, w * 1.15, f);",
        "  float major = 1.0 - smoothstep(w * 0.5, w * 1.6, abs(fract(lv / 5.0 - 0.5) - 0.5) * 5.0);",
        "  col += vec3(0.19, 0.36, 0.24) * contour * 0.19;",
        "  col += vec3(0.36, 0.55, 0.37) * major * 0.22;",
        "  float sweep = fract(uTime * 0.021);",
        "  float band = smoothstep(0.04, 0.0, abs(vElev - (-3.0 + sweep * 9.5)));",
        "  col += vec3(0.16, 0.42, 0.23) * band * 0.16;",
        "  float d = length(cameraPosition - vPos);",
        "  float fog = smoothstep(35.0, 88.0, d);",
        "  col = mix(col, vec3(0.012, 0.022, 0.016), fog * 0.95);",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n")
    });
    var terrain = new THREE.Mesh(geo, terrainMat);
    terrain.frustumCulled = false;
    scene.add(terrain);

    // survey routes draped over the surface
    function makeRoute(offsets, color, opacity, dash, gap) {
      var pts = [];
      for (var i = 0; i < 96; i++) {
        var t = i / 95;
        var x = -56 + 112 * t;
        var z = offsets.z0 + Math.sin(t * offsets.freq + offsets.phase) * offsets.amp + Math.cos(t * offsets.freq2 + offsets.phase2) * offsets.amp2;
        var y = fieldHeight(x, z) + 0.2;
        pts.push(new THREE.Vector3(x, y, z));
      }
      var curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.35);
      var lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(320));
      var lineMat = new THREE.LineDashedMaterial({
        color: color,
        transparent: true,
        opacity: opacity,
        dashSize: dash,
        gapSize: gap,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      var line = new THREE.Line(lineGeo, lineMat);
      line.computeLineDistances();
      line.frustumCulled = false;
      scene.add(line);
      return curve;
    }

    var mainCurve = makeRoute({ z0: -10, freq: 5.2, phase: 0.25, amp: 14.5, freq2: 10.0, phase2: 0, amp2: 1.7 }, "#a3f6b3", 0.56, 0.95, 0.6);
    makeRoute({ z0: -24, freq: 3.9, phase: 1.4, amp: 9.5, freq2: 8.2, phase2: 0.5, amp2: 1.4 }, "#78d9d0", 0.22, 1.35, 1.0);

    // five light pulses travelling along the main survey route
    var pulseCount = 5;
    var pulsePositions = new Float32Array(pulseCount * 3);
    var pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePositions, 3));
    var pulseMat = new THREE.PointsMaterial({
      size: 0.35,
      map: glowTexture,
      color: new THREE.Color("#d1ffda"),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      alphaTest: 0.015
    });
    var pulses = new THREE.Points(pulseGeo, pulseMat);
    pulses.frustumCulled = false;
    scene.add(pulses);
    var pulseOffsets = [0, 0.21, 0.43, 0.64, 0.83];

    // halo: contour rings hug terrain, scanning fans float in the basin
    var halo = makeGroundHalo({
      center: { x: 0, z: -9 },
      sample: fieldHeight,
      sectorY: fieldHeight(0, -9) + 0.35,
      rings: [
        { r: 3.6, opacity: 0.56, segments: 160, color: "#a9ffb9", lift: 0.14 },
        { r: 5.8, opacity: 0.38, segments: 180, color: "#92f4a5", dashed: true, dash: 0.62, gap: 0.42, lift: 0.14 },
        { r: 9.5, opacity: 0.2, segments: 200, color: "#8cf0a0", dashed: true, dash: 1.0, gap: 0.72, lift: 0.14 },
        { r: 14.0, opacity: 0.09, segments: 220, color: "#83e79a", dashed: true, dash: 1.45, gap: 1.15, lift: 0.14 }
      ],
      sectors: [
        { r: 14.5, a0: -0.25, a1: 0.25, opacity: 0.075, speed: 0.07, rotation: -0.55 },
        { r: 11.0, a0: Math.PI - 0.19, a1: Math.PI + 0.19, opacity: 0.04, speed: -0.045, rotation: 1.05 }
      ]
    });
    scene.add(halo.ringGroup, halo.sectorGroup);

    var cfg = {
      x: 0, y: 7.2, z: 16.2, phase: 0.5,
      driftX: 0.14, driftY: 0.045, driftZ: 0.16,
      parallaxX: 1.25, parallaxY: 0.42,
      lookX: 0, lookY: -0.25, lookZ: -9,
      lookParallaxX: 0.2, lookParallaxY: 0.12,
      depthScale: 1
    };

    function update(t, p, d) {
      updateCamera(camera, cfg, t, p, d);
      terrainMat.uniforms.uTime.value = t;
      halo.update(t);

      for (var i = 0; i < pulseCount; i++) {
        var u = (pulseOffsets[i] + t * 0.032) % 1;
        var pt = mainCurve.getPointAt(u);
        pulsePositions[i * 3] = pt.x;
        pulsePositions[i * 3 + 1] = pt.y + 0.12;
        pulsePositions[i * 3 + 2] = pt.z;
      }
      pulseGeo.attributes.position.needsUpdate = true;
      pulseMat.opacity = 0.78 + Math.sin(t * 0.9) * 0.1;
    }

    return { scene: scene, camera: camera, cfg: cfg, maxDolly: 4.2, update: update };
  }

  /* =========================================================
     02 — 阵列 / ARRAY : a breathing matrix of signal columns
     ========================================================= */
  function buildArray() {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 220);

    var floor = makeGridFloor(136, 112, -0.07, -24, 0.9, 0, -9, "#99f4ac");
    scene.add(floor);

    var cols = 30, rows = 23;
    var x0 = -34.8, z0 = -48.6, step = 2.4;
    var positions = [];
    var colors = [];
    var geo = new THREE.BufferGeometry();

    for (var iz = 0; iz < rows; iz++) {
      var z = z0 + iz * step;
      for (var ix = 0; ix < cols; ix++) {
        var x = x0 + ix * step;
        var wave = Math.sin(x * 0.21 + z * 0.16 + 0.4) * 0.5 + Math.sin(x * 0.41 - z * 0.27 + 1.2) * 0.24 + Math.cos(z * 0.34 + 0.8) * 0.26;
        var h = 0.35 + Math.max(0, wave + 0.42) * 2.2;
        var dist = Math.sqrt(x * x * 0.55 + (z + 9) * (z + 9) * 0.30);
        var env = smoothstep(3.4, 10.5, dist);
        h = 0.14 + h * (0.16 + 0.84 * env);
        h *= 0.82 + 0.18 * Math.sin(ix * 1.7 + iz * 0.9);

        positions.push(x, 0, z, x, h, z);

        var t = clamp(h / 2.6, 0, 1);
        var r = lerp(0.22, 0.72, t);
        var g = lerp(0.84, 0.93, t);
        var b = lerp(0.43, 0.54, t);
        // dark base → luminous crest
        colors.push(0.026, 0.095, 0.05, r, g, b);
      }
    }

    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));

    var lineMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.82 } },
      vertexShader: [
        "attribute vec3 aColor;",
        "uniform float uTime;",
        "varying vec3 vColor;",
        "void main() {",
        "  vColor = aColor;",
        "  vec3 p = position;",
        "  p.y *= 0.78 + 0.22 * sin(uTime * 0.8 + position.x * 0.29 + position.z * 0.22);",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uOpacity;",
        "varying vec3 vColor;",
        "void main() {",
        "  gl_FragColor = vec4(vColor * uOpacity, 1.0);",
        "}"
      ].join("\n"),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var columns = new THREE.LineSegments(geo, lineMat);
    columns.frustumCulled = false;
    scene.add(columns);

    var halo = makeGroundHalo({
      center: { x: 0, z: -9 },
      y: 0.06,
      sectorY: 0.09,
      rings: [
        { r: 3.3, opacity: 0.56, segments: 150, color: "#a9ffb9", lift: 0.06 },
        { r: 5.5, opacity: 0.36, segments: 180, color: "#92f4a5", dashed: true, dash: 0.6, gap: 0.42, lift: 0.06 },
        { r: 8.8, opacity: 0.19, segments: 200, color: "#8cf0a0", dashed: true, dash: 0.95, gap: 0.7, lift: 0.06 }
      ],
      sectors: [
        { r: 13.5, a0: -0.22, a1: 0.22, opacity: 0.065, speed: 0.08, rotation: -0.5 },
        { r: 10.5, a0: Math.PI - 0.18, a1: Math.PI + 0.18, opacity: 0.035, speed: -0.05, rotation: 1.1 }
      ]
    });
    scene.add(halo.ringGroup, halo.sectorGroup);

    var cfg = {
      x: 0, y: 4.8, z: 15.8, phase: 1.1,
      driftX: 0.16, driftY: 0.05, driftZ: 0.16,
      parallaxX: 1.5, parallaxY: 0.42,
      lookX: 0, lookY: -0.35, lookZ: -10,
      lookParallaxX: 0.2, lookParallaxY: 0.12,
      depthScale: 1
    };

    function update(t, p, d) {
      updateCamera(camera, cfg, t, p, d);
      lineMat.uniforms.uTime.value = t;
      halo.update(t);
      floor.material.uniforms.uOpacity.value = 0.84 + Math.sin(t * 0.25) * 0.06;
    }

    return { scene: scene, camera: camera, cfg: cfg, maxDolly: 5.2, update: update };
  }

  /* =========================================================
     03 — 声场 / ECHO : orbits, scanning arcs, geodesic core
     ========================================================= */
  function buildEcho() {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 220);

    var beyond = makeStarField(140, [74, 44, 46], [0, 2, -40], 0.14, 0.34, { keepCenterCalm: true, palette: GREEN_PALETTE });
    scene.add(beyond);

    var floor = makeGridFloor(140, 112, -3.3, -23, 0.48, 0, -9, "#8ff1a4");
    scene.add(floor);

    var root = new THREE.Group();
    root.position.set(0, 1.2, -9);
    scene.add(root);

    var specs = [
      { R: 4.6, rx: 1.18, ry: 0.18, rz: -0.36, a: "#a7f6b6", b: "#2c5b3c", speed: 0.035, opacity: 0.58, nodes: 10, nodeSize: 0.17, nodeOpacity: 0.9 },
      { R: 7.3, rx: -0.95, ry: 0.55, rz: 0.18, a: "#d7ef96", b: "#3f5730", speed: -0.024, opacity: 0.36, nodes: 9, nodeSize: 0.18, nodeOpacity: 0.84 },
      { R: 10.8, rx: 0.66, ry: -0.48, rz: 0.12, a: "#83e6d8", b: "#254d48", speed: 0.017, opacity: 0.25, nodes: 8, nodeSize: 0.17, nodeOpacity: 0.72 },
      { R: 14.8, rx: -0.52, ry: 0.26, rz: -0.17, a: "#64c77c", b: "#1c3926", speed: -0.011, opacity: 0.16, nodes: 5, nodeSize: 0.13, nodeOpacity: 0.62 }
    ];

    var nodeSets = [];

    specs.forEach(function (spec) {
      var count = 240;
      var pts = [];
      var cols = [];
      var matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(spec.rx, spec.ry, spec.rz, "XYZ"));
      var colorA = new THREE.Color(spec.a);
      var colorB = new THREE.Color(spec.b);

      for (var i = 0; i < count; i++) {
        var ang = (i / count) * TAU;
        var v = new THREE.Vector3(Math.cos(ang) * spec.R, Math.sin(ang) * spec.R, 0).applyMatrix4(matrix);
        pts.push(v);
        var depth = clamp(v.z / spec.R, -1, 1);
        var brightness = 0.22 + 0.78 * (depth * 0.5 + 0.5);
        tempColor.copy(colorB).lerp(colorA, brightness).multiplyScalar(0.35 + 0.65 * brightness);
        cols.push(tempColor.r, tempColor.g, tempColor.b);
      }

      var geo = new THREE.BufferGeometry().setFromPoints(pts);
      geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      var mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: spec.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      root.add(new THREE.LineLoop(geo, mat));

      var nodePositions = new Float32Array(spec.nodes * 3);
      var nodeColors = new Float32Array(spec.nodes * 3);
      var nodeData = [];
      for (var j = 0; j < spec.nodes; j++) {
        nodeData.push({ angle: rand(0, TAU), factor: rand(0.72, 1.28), radius: spec.R * rand(0.985, 1.015) });
        tempColor.copy(colorA).lerp(tempColorB.set("#edffd4"), 0.24).multiplyScalar(rand(0.7, 1));
        nodeColors[j * 3] = tempColor.r;
        nodeColors[j * 3 + 1] = tempColor.g;
        nodeColors[j * 3 + 2] = tempColor.b;
      }

      var nodeGeo = new THREE.BufferGeometry();
      nodeGeo.setAttribute("position", new THREE.BufferAttribute(nodePositions, 3));
      nodeGeo.setAttribute("color", new THREE.BufferAttribute(nodeColors, 3));
      var nodeMat = new THREE.PointsMaterial({
        size: spec.nodeSize,
        map: glowTexture,
        transparent: true,
        opacity: spec.nodeOpacity,
        vertexColors: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        alphaTest: 0.015
      });
      var nodePoints = new THREE.Points(nodeGeo, nodeMat);
      nodePoints.frustumCulled = false;
      root.add(nodePoints);
      nodeSets.push({ points: nodePoints, data: nodeData, matrix: matrix, spec: spec });
    });

    // geodesic core, very quiet, inside the inner orbit
    var core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.9, 1),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#7fe497"),
        wireframe: true,
        transparent: true,
        opacity: 0.065,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    root.add(core);

    // two in-orbit scan fans, using the tilt of the inner orbit
    var scanFans = [];
    var innerEuler = new THREE.Euler(specs[0].rx, specs[0].ry, specs[0].rz, "XYZ");

    function addScanFan(radius, a0, a1, opacity, speed, baseAngle) {
      var plane = new THREE.Group();
      plane.quaternion.setFromEuler(innerEuler);
      root.add(plane);
      var spinner = new THREE.Group();
      plane.add(spinner);
      var seg = 26;
      var fanPositions = [0, 0, 0];
      var fanIndices = [];
      for (var i = 0; i <= seg; i++) {
        var a = a0 + (a1 - a0) * (i / seg);
        fanPositions.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      }
      for (var j = 1; j <= seg; j++) fanIndices.push(0, j, j + 1);
      var fanGeo = new THREE.BufferGeometry();
      fanGeo.setAttribute("position", new THREE.Float32BufferAttribute(fanPositions, 3));
      fanGeo.setIndex(fanIndices);
      var fanMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color("#8cf1a0"),
        transparent: true,
        opacity: opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      var fan = new THREE.Mesh(fanGeo, fanMat);
      fan.renderOrder = 3;
      fan.frustumCulled = false;
      spinner.add(fan);
      scanFans.push({ spinner: spinner, mat: fanMat, base: opacity, speed: speed, angle: baseAngle, phase: scanFans.length * 1.7 });
    }

    addScanFan(5.1, -0.27, 0.27, 0.085, 0.06, -0.4);
    addScanFan(5.1, Math.PI - 0.2, Math.PI + 0.2, 0.04, -0.045, 0.8);

    var cfg = {
      x: 0, y: 1.15, z: 14, phase: 0.6,
      driftX: 0.16, driftY: 0.05, driftZ: 0.16,
      parallaxX: 1.6, parallaxY: 0.5,
      lookX: 0, lookY: 0.42, lookZ: -9,
      lookParallaxX: 0.22, lookParallaxY: 0.13,
      depthScale: 1
    };

    function update(t, p, d) {
      updateCamera(camera, cfg, t, p, d);
      beyond.rotation.y = Math.sin(t * 0.026) * 0.025;
      root.rotation.x = Math.sin(t * 0.045) * 0.024;
      root.rotation.y = Math.sin(t * 0.038) * 0.034;
      root.rotation.z = Math.sin(t * 0.031) * 0.009;
      core.rotation.y = t * 0.026;
      core.rotation.x = Math.sin(t * 0.035) * 0.12;

      for (var s = 0; s < nodeSets.length; s++) {
        var set = nodeSets[s];
        var attr = set.points.geometry.attributes.position;
        for (var i = 0; i < set.data.length; i++) {
          var node = set.data[i];
          var a = node.angle + t * set.spec.speed * node.factor;
          tempVec.set(Math.cos(a) * node.radius, Math.sin(a) * node.radius, 0).applyMatrix4(set.matrix);
          attr.setXYZ(i, tempVec.x, tempVec.y, tempVec.z);
        }
        attr.needsUpdate = true;
      }

      for (var f = 0; f < scanFans.length; f++) {
        var fan = scanFans[f];
        fan.spinner.rotation.z = fan.angle + t * fan.speed;
        fan.mat.opacity = fan.base * (0.82 + 0.18 * Math.sin(t * 0.9 + fan.phase));
      }
    }

    return { scene: scene, camera: camera, cfg: cfg, maxDolly: 4.5, update: update };
  }

  /* =========================================================
     04 — 流光 / FLOW : energy ribbons over a grid floor
     ========================================================= */
  var ribbonVertex = [
    "uniform float uTime;",
    "uniform float uPhase;",
    "uniform float uAmp;",
    "varying vec2 vUv;",
    "float rise(vec2 p) {",
    "  float t = uTime;",
    "  float h = sin(p.x * 0.26 + t * 0.20 + uPhase) * 0.62;",
    "  h += sin(p.y * 0.38 - t * 0.16 + uPhase * 1.7) * 0.36;",
    "  h += sin((p.x + p.y) * 0.19 + t * 0.11) * 0.48;",
    "  h += sin(p.x * 0.86 - p.y * 0.42 + t * 0.27 + uPhase) * 0.11;",
    "  return h * uAmp;",
    "}",
    "void main() {",
    "  vUv = uv;",
    "  vec3 p = position;",
    "  p.z += rise(p.xy);",
    "  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);",
    "}"
  ].join("\n");

  var ribbonFragment = [
    "uniform float uTime;",
    "uniform float uPhase;",
    "uniform float uOpacity;",
    "uniform float uShift;",
    "uniform vec3 uColorA;",
    "uniform vec3 uColorB;",
    "varying vec2 vUv;",
    "void main() {",
    "  float x = vUv.x;",
    "  float center = 0.5 + 0.115 * sin(x * 4.6 + uTime * 0.13 + uPhase);",
    "  center += 0.052 * sin(x * 10.8 - uTime * 0.21 + uPhase * 1.4);",
    "  center += uShift;",
    "  float d = vUv.y - center;",
    "  float core = exp(-d * d * 7200.0);",
    "  float tight = exp(-d * d * 1100.0);",
    "  float glow = exp(-d * d * 120.0);",
    "  float mist = exp(-d * d * 17.0);",
    "  float strand = exp(-pow((vUv.y - (center + 0.027)) / 0.008, 2.0));",
    "  float strand2 = exp(-pow((vUv.y - (center - 0.043)) / 0.012, 2.0));",
    "  vec3 base = mix(uColorA, uColorB, smoothstep(0.05, 0.95, x));",
    "  float flicker = 0.88 + 0.12 * sin(x * 37.0 - uTime * 0.6 + uPhase);",
    "  float alpha = core * 0.72 + tight * 0.22 * flicker + glow * 0.24;",
    "  alpha += mist * 0.085 + strand * 0.22 + strand2 * 0.1;",
    "  alpha *= smoothstep(0.0, 0.17, x) * smoothstep(1.0, 0.83, x);",
    "  alpha *= smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.82, vUv.y);",
    "  vec3 col = base * (0.5 + 0.5 * core + 0.24 * tight);",
    "  col += vec3(0.08, 0.12, 0.07) * mist * 0.22;",
    "  gl_FragColor = vec4(col, alpha * uOpacity);",
    "}"
  ].join("\n");

  function makeRibbon(opts) {
    var uniforms = {
      uTime: { value: 0 },
      uPhase: { value: opts.phase },
      uAmp: { value: opts.amp },
      uOpacity: { value: opts.opacity },
      uShift: { value: opts.shift || 0 },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) }
    };
    var geo = new THREE.PlaneGeometry(opts.width, opts.depth, 128, 78);
    var mat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    var group = new THREE.Group();
    group.add(mesh);
    group.position.set(opts.x, opts.y, opts.z);
    group.rotation.y = opts.rotY || 0;
    return { group: group, uniforms: uniforms };
  }

  function buildFlow() {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 170);

    var grid = makeGridFloor(150, 125, -4.5, -16, 0.42, 0, -10, "#8ff2a5");
    scene.add(grid);

    var far = makeStarField(300, [58, 32, 46], [0, 1.6, -24], 0.14, 0.46, { keepCenterCalm: true, palette: GREEN_PALETTE });
    var mid = makeStarField(84, [36, 21, 26], [0, 0.1, -9], 0.15, 0.4, { keepCenterCalm: true, palette: GREEN_PALETTE });
    var dust = makeStarField(28, [30, 17, 15], [0, 0.3, -0.5], 0.16, 0.26, { palette: WHITE_GREEN_PALETTE });
    scene.add(far, mid, dust);

    var main = makeRibbon({ width: 76, depth: 58, x: 0, y: -3.2, z: -15, rotY: 0.055, phase: 0, amp: 1, opacity: 0.86, shift: 0.01, colorA: "#84f39d", colorB: "#4bd3b8" });
    var echo = makeRibbon({ width: 64, depth: 50, x: 4.5, y: -2.75, z: -19, rotY: -0.14, phase: 2.4, amp: 0.88, opacity: 0.26, shift: -0.04, colorA: "#9de98a", colorB: "#d6ee90" });
    scene.add(main.group, echo.group);

    var cfg = {
      x: 0, y: 1.42, z: 12.5, phase: 0,
      driftX: 0.2, driftY: 0.06, driftZ: 0.18,
      parallaxX: 0.85, parallaxY: 0.28,
      lookX: 0, lookY: -0.55, lookZ: -10,
      lookParallaxX: 0.26, lookParallaxY: 0.16,
      depthScale: 1
    };

    function update(t, p, d) {
      updateCamera(camera, cfg, t, p, d);
      far.rotation.y = Math.sin(t * 0.028) * 0.02;
      mid.rotation.y = Math.sin(t * 0.04 + 1.1) * 0.015;
      dust.rotation.y = Math.sin(t * 0.045) * 0.026;
      dust.position.x = Math.sin(t * 0.08) * 0.28;
      far.material.opacity = 0.43 + Math.sin(t * 0.3) * 0.035;
      dust.material.opacity = 0.24 + Math.sin(t * 0.38 + 1.3) * 0.035;
      main.uniforms.uTime.value = t;
      echo.uniforms.uTime.value = t + 11;
      grid.material.uniforms.uOpacity.value = 0.38 + Math.sin(t * 0.22) * 0.04;
    }

    return { scene: scene, camera: camera, cfg: cfg, maxDolly: 5.5, update: update };
  }

  /* ---------- build all fields ---------- */
  var modes = {
    field: buildField(),
    array: buildArray(),
    echo: buildEcho(),
    flow: buildFlow()
  };
  var modeNames = { field: "地形", array: "阵列", echo: "声场", flow: "流光" };
  var currentId = body.getAttribute("data-space") || "flow";
  var current = modes[currentId] || modes.flow;
  var selectedId = currentId;
  var switchToken = 0;
  var activeTheme = themeAtStart;

  var buttons = Array.prototype.slice.call(document.querySelectorAll(".bg-btn"));
  var spaceName = document.getElementById("spaceName");

  function syncPicker(id) {
    buttons.forEach(function (btn) {
      var active = btn.getAttribute("data-space") === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (spaceName) spaceName.textContent = modeNames[id] || "";
  }

  function activateMode(id, fade) {
    if (!modes[id]) return;
    selectedId = id;
    try { localStorage.setItem("wanos-space-" + activeTheme, id); } catch (err) { /* storage can be unavailable */ }
    var token = ++switchToken;
    syncPicker(id);

    var applyNow = function () {
      if (token !== switchToken) return;
      currentId = id;
      current = modes[id];
      dolly = 0;
      targetDolly = 0;
      document.body.setAttribute("data-space", id);
      if (fade) {
        requestAnimationFrame(function () {
          window.setTimeout(function () {
            if (token === switchToken) space.classList.remove("is-switching");
          }, 60);
        });
      }
    };

    if (!fade || !motion) {
      applyNow();
      space.classList.remove("is-switching");
      return;
    }

    space.classList.add("is-switching");
    window.setTimeout(applyNow, 220);
  }

  window.addEventListener("wanos-theme-change", function (event) {
    var theme = event.detail && event.detail.theme;
    if (theme === "amber") theme = "red";
    if (["green", "cyan", "purple", "red"].indexOf(theme) === -1) return;
    activeTheme = theme;
    var remembered = "";
    try {
      remembered = localStorage.getItem("wanos-space-" + theme) || "";
      if (!remembered && theme === "red") remembered = localStorage.getItem("wanos-space-amber") || "";
    } catch (err) { /* storage can be unavailable */ }
    activateMode(["field", "array", "echo", "flow"].indexOf(remembered) !== -1 ? remembered : currentId, true);
  });

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-space");
      if (!id || id === selectedId) return;
      activateMode(id, true);
    });
  });

  /* ---------- pointer, wheel and keyboard depth ---------- */
  function setPointer(clientX, clientY) {
    var w = window.innerWidth || 1;
    var h = window.innerHeight || 1;
    pointer.x = clamp((clientX / w) * 2 - 1, -1, 1);
    pointer.y = clamp((clientY / h) * 2 - 1, -1, 1);
  }

  window.addEventListener("pointermove", function (e) {
    setPointer(e.clientX, e.clientY);
  }, { passive: true });
  window.addEventListener("pointerleave", function () { pointer.x = 0; pointer.y = 0; }, { passive: true });
  window.addEventListener("blur", function () { pointer.x = 0; pointer.y = 0; });

  window.addEventListener("wheel", function (e) {
    if (!motion || e.ctrlKey || e.metaKey) return;
    /* Let settings panels with their own scroll area consume the wheel. */
    if (e.target && e.target.closest && e.target.closest(".preset-content, .routing__cards, .channel-preset-detail, .preset-popover")) return;
    var factor = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 100 : 1);
    var dy = e.deltaY * factor;
    if (!dy) return;
    targetDolly = clamp(targetDolly + dy * 0.0032, 0, current.maxDolly);
    e.preventDefault();
  }, { passive: false });

  window.addEventListener("keydown", function (e) {
    if (!motion || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    e.preventDefault();
    targetDolly = clamp(targetDolly + (e.key === "ArrowDown" ? 0.55 : -0.55), 0, current.maxDolly);
  });

  /* ---------- viewport ---------- */
  function resize() {
    var w = window.innerWidth || 1;
    var h = window.innerHeight || 1;
    var ratio = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.55 : 1.8);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    frameLift = w > 960 ? 0.45 : 0;
    Object.keys(modes).forEach(function (id) {
      var cam = modes[id].camera;
      cam.aspect = w / h;
      cam.fov = w / h < 0.8 ? 50 : (id === "field" || id === "array" ? 42 : 40);
      cam.updateProjectionMatrix();
    });
  }
  window.addEventListener("resize", resize, { passive: true });
  resize();

  // warm the shader programs so the first field switch stays calm
  try {
    Object.keys(modes).forEach(function (id) {
      renderer.compile(modes[id].scene, modes[id].camera);
    });
  } catch (err) { /* compilation happens on first render as a fallback */ }

  /* ---------- animation ---------- */
  function animate(now) {
    requestAnimationFrame(animate);
    var dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (dt < 0) dt = 0;
    if (motion) time += dt;

    var tx = motion ? pointer.x : 0;
    var ty = motion ? pointer.y : 0;
    var ease = 1 - Math.exp(-dt * 2.8);
    smoothPointer.x += (tx - smoothPointer.x) * ease;
    smoothPointer.y += (ty - smoothPointer.y) * ease;
    dolly += (targetDolly - dolly) * (1 - Math.exp(-dt * 3.2));

    current.update(time, smoothPointer, dolly);
    renderer.render(current.scene, current.camera);
  }

  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    space.classList.remove("is-webgl");
    space.classList.add("no-webgl");
  }, false);
  canvas.addEventListener("webglcontextrestored", function () {
    space.classList.remove("no-webgl");
    space.classList.add("is-webgl");
  }, false);

  // honour a field preselected in the markup (field by default)
  var initialId = document.body.getAttribute("data-space");
  if (modes[initialId] && initialId !== "field") activateMode(initialId, false);

  requestAnimationFrame(function (now) {
    lastFrame = now;
    space.classList.add("is-webgl");
    animate(now);
  });
})();
