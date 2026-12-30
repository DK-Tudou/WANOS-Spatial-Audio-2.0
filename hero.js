/* =========================================================
   WANOS — 3D hero
   A real glTF AirPods Max model in the centre of the screen.
   Hold and drag to rotate it; release to let it settle with
   a little inertia. Before the model is ready (or when WebGL
   is unavailable) the original 2D cut-out remains in place.
   Model: "Airpods max" by Mr.Philin, CC BY 4.0 — see
   assets/airpods-max-LICENSE.txt.
   ========================================================= */
(function () {
  "use strict";

  var stage = document.getElementById("heroStage");
  var canvas = document.getElementById("heroCanvas");
  if (!stage || !canvas) return;
  var art = stage.closest(".hero__art");
  var heroTitle = document.getElementById("heroTitle");
  var heroImage = document.getElementById("heroImage");
  var linkType = document.getElementById("linkType");
  var linkIcon = document.getElementById("linkIcon");

  var deviceSpecs = {
    x7: { name: "HP RGB 耳机", alt: "HP RGB 耳机", fallback: "assets/device-x7-g2.png", link: "2.4 GHz", linkIcon: "i-wifi" },
    soundpro: { name: "AirPods Pro", alt: "AirPods Pro 与 MagSafe 充电盒", fallback: "assets/device-soundpro-probuds.png", link: "蓝牙", linkIcon: "i-bluetooth" },
    bose: { name: "Bose QC35", alt: "Bose QuietComfort 35 无线降噪耳机", fallback: "assets/device-x7-g2.png", link: "蓝牙", linkIcon: "i-bluetooth" },
    i3: { name: "罗技音箱", alt: "罗技桌面音箱", fallback: "assets/device-i3-speaker.png", link: "USB", linkIcon: "i-usb" }
  };
  var deviceButtons = Array.prototype.slice.call(document.querySelectorAll(".device[data-device]"));
  var activeDevice = "bose";
  var setModelForDevice = null;

  function selectDeviceUI(id) {
    if (!deviceSpecs[id]) return;
    if (stage.classList.contains("is-3d")) stage.classList.add("is-model-loading");
    activeDevice = id;
    document.body.setAttribute("data-device", id);
    deviceButtons.forEach(function (btn) {
      var on = btn.getAttribute("data-device") === id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var spec = deviceSpecs[id];
    if (heroTitle) heroTitle.textContent = spec.name;
    if (linkType) linkType.textContent = spec.link;
    if (linkIcon) linkIcon.setAttribute("href", "#" + spec.linkIcon);
    if (heroImage) {
      heroImage.alt = spec.alt;
      heroImage.style.display = "";
      if (heroImage.getAttribute("src") !== spec.fallback) heroImage.src = spec.fallback;
    }
    if (canvas) canvas.setAttribute("aria-label", spec.name + " 三维模型，按住鼠标或触控拖动可旋转");
    document.body.dataset.deviceRgb = String(id === "bose" || id === "x7");
    if (setModelForDevice) setModelForDevice(id);
    window.dispatchEvent(new Event("wanos-device-change"));
  }

  deviceButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectDeviceUI(btn.getAttribute("data-device"));
    });
  });
  selectDeviceUI(activeDevice);

  function fallBack() {
    stage.classList.add("is-fallback");
    stage.classList.remove("is-3d", "is-model-loading", "is-dragging");
    if (art) art.classList.remove("is-3d");
    if (heroImage) {
      heroImage.style.display = "block";
      heroImage.style.opacity = "1";
      heroImage.style.visibility = "visible";
    }
  }

  if (!window.THREE || !THREE.GLTFLoader) {
    fallBack();
    return;
  }

  var prefersReduced = false;
  try { prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (err) { /* no-op */ }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (err) {
    fallBack();
    return;
  }

  renderer.setClearColor(0x000000, 0);
  if ("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 1.3, 0.1, 30);
  camera.position.set(0, 0.03, 5.2);
  camera.lookAt(0, 0.04, 0);

  // Neutral studio light keeps each product finish clean across themes.
  scene.add(new THREE.HemisphereLight(0xeff5ff, 0x151920, 1.5));

  var key = new THREE.DirectionalLight(0xffffff, 2.75);
  key.position.set(2.7, 4.4, 5.0);
  scene.add(key);

  var rim = new THREE.DirectionalLight(0xd5e1ee, 1.12);
  rim.position.set(-3.5, 2.7, -3.5);
  scene.add(rim);

  var coolRim = new THREE.DirectionalLight(0xc3d1ea, 1.12);
  coolRim.position.set(3.6, 1.8, -3.0);
  scene.add(coolRim);

  var fill = new THREE.DirectionalLight(0xd8e1ee, 1.05);
  fill.position.set(-4.2, -1.0, 3.6);
  scene.add(fill);

  var bounce = new THREE.DirectionalLight(0x8fffc0, 0.12);
  bounce.position.set(1.2, -3.3, -2.0);
  scene.add(bounce);

  var activeLightTheme = "";
  var neutralRim = new THREE.Color("#d5e1ee");
  var neutralCoolRim = new THREE.Color("#c3d1ea");

  function syncThemeLighting() {
    var theme = document.body.getAttribute("data-theme") || "green";
    var settingsOpen = document.body.dataset.moduleOpen === "true";
    var lightingKey = theme + ":" + settingsOpen;
    if (lightingKey === activeLightTheme) return;
    // Read the same palette used by the interface when the theme changes.
    var accent = getComputedStyle(document.body).getPropertyValue("--theme-accent").trim();
    var tint = new THREE.Color(accent || "#69c985");
    bounce.color.copy(tint);
    if (settingsOpen) bounce.color.lerp(neutralRim, 0.82);
    rim.color.copy(tint).lerp(neutralRim, settingsOpen ? 0.88 : 0.58);
    coolRim.color.copy(tint).lerp(neutralCoolRim, settingsOpen ? 0.94 : 0.72);
    activeLightTheme = lightingKey;
  }

  var pivot = new THREE.Group();
  pivot.rotation.order = "YXZ";
  scene.add(pivot);

  var model = null;
  var modelLoaded = false;
  var models = {};
  var dragging = false;
  var interacted = false;
  var lastX = 0;
  var lastY = 0;
  var lastT = 0;
  var yaw = -0.26;
  var pitch = 0.045;
  var velYaw = 0;
  var velPitch = 0;
  var viewTargetYaw = yaw;
  var viewTargetPitch = pitch;
  var viewAnimating = false;
  var hostMix = 0;
  var settingsScaleTarget = 1;
  var previousModule = "";
  var audioPose = { yaw:-0.26, pitch:0.045 };
  function isAudioModule(name) {
    return name === "audio" || name === "host-audio";
  }
  window.addEventListener("wanos-module-open-change", function (event) {
    var detail = event.detail || {};
    var nextModule = detail.open ? detail.module : "";
    if (nextModule === previousModule) return;
    if (isAudioModule(previousModule)) audioPose = { yaw:yaw, pitch:pitch };
    settingsScaleTarget = nextModule === "lighting" ? 0.77 : detail.open ? 0.72 : 1;
    viewTargetYaw = nextModule === "lighting" ? 0.72 : isAudioModule(nextModule) ? audioPose.yaw : -0.26;
    viewTargetPitch = isAudioModule(nextModule) ? audioPose.pitch : 0.045;
    previousModule = nextModule;
    viewAnimating = true;
    interacted = true;
    velYaw = 0;
    velPitch = 0;
    if (prefersReduced) {
      yaw = viewTargetYaw;
      pitch = viewTargetPitch;
      viewAnimating = false;
    }
  });
  var PITCH_MIN = -0.62;
  var PITCH_MAX = 0.72;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function decodeBase64(text) {
    var binary = atob(text);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  // Frame the visible silhouette from the same angle used when a device opens.
  function fitDevicePreview(group) {
    group.updateMatrixWorld(true);
    var viewRotation = new THREE.Matrix4().makeRotationFromEuler(
      new THREE.Euler(0.045, -0.26, 0, "YXZ")
    );
    var point = new THREE.Vector3();
    var silhouette = new THREE.Box3();
    group.traverse(function (node) {
      if (!node.isMesh || !node.visible) return;
      var positions = node.geometry.getAttribute("position");
      if (!positions) return;
      for (var i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld).applyMatrix4(viewRotation);
        silhouette.expandByPoint(point);
      }
    });
    if (silhouette.isEmpty()) return group;
    var span = silhouette.getSize(new THREE.Vector3());
    var center = silhouette.getCenter(new THREE.Vector3());
    var correction = 2.42 / Math.max(span.x, span.y);
    // Center the projected face while retaining the model's rotation pivot.
    center.z = 0;
    center.applyMatrix4(viewRotation.invert());
    var framing = new THREE.Group();
    group.position.sub(center);
    framing.add(group);
    framing.scale.setScalar(correction);
    return framing;
  }

  function prepareGroup(root, tint, fit) {
    var box = new THREE.Box3().setFromObject(root);
    var size = box.getSize(new THREE.Vector3());
    var center = box.getCenter(new THREE.Vector3());
    var maxDim = Math.max(size.x, size.y, size.z) || 1;
    var scale = (2.5 / maxDim) * (fit || 1);

    var centered = new THREE.Group();
    centered.add(root);
    root.position.sub(center);
    centered.scale.setScalar(scale);

    root.traverse(function (node) {
      if (!node.isMesh) return;
      node.frustumCulled = false;
      var materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach(function (mat) {
        if (!mat) return;
        if (tint && mat.color) mat.color.multiply(new THREE.Color("#dce6ff"));
        if (mat.map) mat.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        mat.needsUpdate = true;
      });
    });

    return centered;
  }

  function mountModel(id) {
    var group = models[id];
    if (!group) return false;
    if (model === group) {
      stage.classList.remove("is-model-loading");
      renderer.render(scene, camera);
      return true;
    }
    if (model && model.parent) model.parent.remove(model);
    model = group;
    pivot.add(model);
    modelLoaded = true;

    yaw = -0.26;
    pitch = 0.045;
    velYaw = 0;
    velPitch = 0;
    interacted = false;
    pivot.rotation.set(pitch, yaw, 0);
    pivot.position.y = 0;
    model.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();

    resize();
    renderer.render(scene, camera);
    stage.classList.remove("is-model-loading");
    if (!stage.classList.contains("is-3d")) {
      window.requestAnimationFrame(function () {
        stage.classList.add("is-3d");
        if (art) art.classList.add("is-3d");
      });
    }
    return true;
  }

  function buildProceduralModels() {
    var builders = window.WANOS_PROCEDURAL_MODELS || {};
    // Small per-model optical corrections keep unlike silhouettes close in
    // perceived scale when a local GLB is unavailable.
    [["x7", 1.15], ["soundpro", 1.02], ["i3", 1.03]].forEach(function (entry) {
      var id = entry[0];
      if (models[id] || !builders[id]) return;
      try { models[id] = prepareGroup(builders[id](), false, entry[1]); } catch (err) { /* fall back to the default model */ }
    });
  }

  var loader = new THREE.GLTFLoader();

  var modelFiles = {
    bose: "bose_qc35_wireless_headphone_high_poly.glb",
    x7: "headphones_hp.glb",
    soundpro: "airpods_pro_with_magsafe_charging_case_ios15.glb",
    i3: "logitech_speaker.glb"
  };
  var modelPartCounts = { bose:5, x7:3, i3:4 };
  function loadDeviceAsset(id, onLoad, onError) {
    var url = "assets/" + modelFiles[id];
    var count = modelPartCounts[id];
    if (!count) return loader.load(url, onLoad, undefined, onError);
    Promise.all(Array.from({ length:count }, function (_, index) {
      return fetch(url + ".part" + index).then(function (response) {
        if (!response.ok) throw new Error("Device model part could not load: " + response.status);
        return response.arrayBuffer();
      });
    })).then(function (parts) {
      return new Blob(parts).arrayBuffer();
    }).then(function (buffer) {
      loader.parse(buffer, "assets/", onLoad, onError);
    }).catch(onError);
  }
  var requestedModels = new Set();
  var rgbMaterials = new Set();
  var rgbColor = new THREE.Color();
  // The QC35 model has no emissive material, so preview RGB as a colored rim light.
  var bosePreviewLight = new THREE.DirectionalLight(0xffffff, 0);
  bosePreviewLight.position.set(-2, 1, 2.5);
  scene.add(bosePreviewLight);
  var rgbInput = document.getElementById("lightingColorInput");
  var rgbPower = document.querySelector(".lighting-power");
  var rgbBrightness = document.querySelector(".console-brightness input");
  var rgbPreview = document.getElementById("settingsDeviceSlot");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function updateDeviceRgb(time) {
    bosePreviewLight.intensity = 0;
    if (activeDevice !== "bose" && activeDevice !== "x7") return;
    rgbColor.set(rgbInput.value);
    var intensity = rgbPower.getAttribute("aria-checked") === "true" ? Number(rgbBrightness.value) / 100 : 0;
    if (rgbPreview.dataset.lightEffect === "breath" && !reduceMotion.matches) {
      intensity *= 0.25 + 0.75 * (1 - Math.cos(time * Math.PI / 2000)) / 2;
    }
    if (activeDevice === "bose") {
      bosePreviewLight.color.copy(rgbColor);
      bosePreviewLight.intensity = intensity * 1.5;
      return;
    }
    rgbMaterials.forEach(function (material) {
      material.emissive.copy(rgbColor);
      material.emissiveIntensity = intensity * 2;
    });
  }

  setModelForDevice = function (id) {
    if (models[id]) mountModel(id);
    if (requestedModels.has(id)) return;
    requestedModels.add(id);
    loadDeviceAsset(id, function (gltf) {
      if (id === "x7") gltf.scene.traverse(function (node) {
        if (!node.isMesh) return;
        [].concat(node.material).forEach(function (material) {
          if (material && material.emissive && material.emissive.getHex() !== 0) rgbMaterials.add(material);
        });
      });
      models[id] = fitDevicePreview(prepareGroup(gltf.scene, false, 1.12));
      if (id === "i3") models[id].scale.multiplyScalar(0.82);
      if (activeDevice === id) mountModel(id);
    }, function () {
      requestedModels.delete(id);
      if (activeDevice === id && !models[id]) fallBack();
    });
  };
  setModelForDevice(activeDevice);

  /* ---------- viewport ---------- */
  function resize() {
    var w = stage.clientWidth || 0;
    var h = stage.clientHeight || 0;
    if (!w || !h) return;
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (modelLoaded) renderer.render(scene, camera);
  }
  window.addEventListener("resize", resize, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  resize();

  /* ---------- hold + drag to rotate ---------- */
  function onPointerDown(e) {
    if (!modelLoaded) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true;
    viewAnimating = false;
    interacted = true;
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = performance.now();
    velYaw = 0;
    velPitch = 0;
    stage.classList.add("is-dragging");
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* no-op */ }
    e.preventDefault();
  }

  function onPointerMove(e) {
    if (!dragging) return;
    var now = performance.now();
    var dt = Math.max(0.008, (now - lastT) / 1000);
    var dx = e.clientX - lastX;
    var dy = e.clientY - lastY;
    if (!dx && !dy) return;

    var dYaw = dx * 0.0064;
    var dPitch = dy * 0.0038;
    yaw += dYaw;
    pitch = clamp(pitch + dPitch, PITCH_MIN, PITCH_MAX);
    velYaw = clamp(dYaw / dt * 0.65, -4.5, 4.5);
    velPitch = clamp(dPitch / dt * 0.65, -3.0, 3.0);
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = now;

    // keep the background camera still while the object is being inspected
    e.preventDefault();
    e.stopPropagation();
  }

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("is-dragging");
    if (performance.now() - lastT > 90) {
      velYaw = 0;
      velPitch = 0;
    }
    if (e && e.pointerId != null) {
      try {
        if (canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch (err) { /* no-op */ }
    }
    if (e) e.stopPropagation();
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  /* ---------- render loop ---------- */
  var lastFrame = performance.now();

  function frame(now) {
    window.requestAnimationFrame(frame);
    if (!modelLoaded) return;

    syncThemeLighting();
    updateDeviceRgb(performance.now());

    var dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (dt < 0) dt = 0;

    // Host mode adds a restrained rim-light wave; theme tint stays synchronized in both modes.
    var hostTarget = document.body.getAttribute("data-mode") === "host" ? 1 : 0;
    var auraFactor = hostTarget ? 0.3 : 0;
    hostMix += (auraFactor - hostMix) * (1 - Math.exp(-dt * 4.5));
    rim.intensity = 1.7 + hostMix * 2.0;
    coolRim.intensity = 1.65 - hostMix * 0.35;
    bounce.intensity = 0.42 + hostMix * 1.05;
    key.intensity = 3.05 + hostMix * 0.15;

    if (!dragging) {
      if (viewAnimating) {
        var yawDelta = viewTargetYaw - yaw;
        while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
        while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
        var viewEase = 1 - Math.exp(-dt * 5.2);
        yaw += yawDelta * viewEase;
        pitch += (viewTargetPitch - pitch) * viewEase;
        if (Math.abs(yawDelta) < 0.002 && Math.abs(viewTargetPitch - pitch) < 0.002) {
          yaw = viewTargetYaw;
          pitch = viewTargetPitch;
          viewAnimating = false;
        }
      } else if (!prefersReduced) {
        yaw += velYaw * dt;
        pitch = clamp(pitch + velPitch * dt, PITCH_MIN, PITCH_MAX);
        var decay = Math.exp(-dt * 3.4);
        velYaw *= decay;
        velPitch *= decay;
        if (Math.abs(velYaw) < 0.002) velYaw = 0;
        if (Math.abs(velPitch) < 0.002) velPitch = 0;
      } else {
        velYaw = 0;
        velPitch = 0;
      }
    }

    // a very quiet idle sway before the first touch, then the user's angle wins
    var idleYaw = (!interacted && !prefersReduced) ? Math.sin(now * 0.00038) * 0.052 : 0;
    var bob = prefersReduced ? 0 : Math.sin(now * 0.0009) * 0.022;

    var scale = prefersReduced ? settingsScaleTarget :
      THREE.MathUtils.lerp(pivot.scale.x, settingsScaleTarget, 1 - Math.exp(-dt * 6));
    pivot.scale.setScalar(scale);
    pivot.rotation.y = yaw + idleYaw;
    pivot.rotation.x = pitch;
    pivot.position.y = bob;

    renderer.render(scene, camera);
  }

  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    fallBack();
  }, false);

  if (prefersReduced) {
    // keep the first frame still and do not run inertia
    yaw = -0.26;
    pitch = 0.045;
  }

  window.requestAnimationFrame(frame);
})();
