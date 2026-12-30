(function () {
  "use strict";
  var editor = document.getElementById("gamePresetEditor");
  var options = document.getElementById("gamePresetOptions");
  var graph = document.getElementById("gameParametricGraph");
  if (!editor || !options || !graph) return;

  var presetNames = {
    game: ["FPS 射击", "MOBA 竞技", "RPG 角色", "赛车竞速", "恐怖惊悚", "语音清晰", "平直"],
    cinema: ["平直", "影院环绕", "夜间观影", "对白增强", "IMAX 巨幕", "纪录片"],
    music: ["平直", "流行", "摇滚", "古典", "爵士", "电子", "人声原音"],
    chat: ["平直", "团队语音", "语音清晰", "降噪通话"],
    mic: ["平直", "人声增强", "环境降噪", "直播收音"]
  };
  var customPresetStorageKey = "wanos.channel-custom-presets.v1";
  try {
    var customPresets = JSON.parse(localStorage.getItem(customPresetStorageKey) || "null");
    if (customPresets && typeof customPresets === "object") {
      Object.keys(presetNames).forEach(function (channelId) {
        (Array.isArray(customPresets[channelId]) ? customPresets[channelId] : []).forEach(function (item) {
          if (item && typeof item.name === "string" && item.name.trim() && !presetNames[channelId].includes(item.name.trim())) presetNames[channelId].push(item.name.trim());
        });
      });
    }
  } catch (error) {}
  var bandFrequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  var graphPointFrequencies = [25, 100, 320, 1000, 3500, 6500, 12000];
  var defaults = [
    [0, 1, 0, 1, 3, 4, 2, 1, 0, 0],
    [0, 1, 1, 1, 2, 3, 2, 1, 0, -1],
    [2, 3, 2, 0, 1, 2, 2, 1, 0, -1],
    [4, 3, 1, 0, -1, 0, 1, 2, 3, 2],
    [-1, 1, 2, 1, 0, 2, 4, 3, 1, 0],
    [-2, -1, 0, 2, 4, 4, 2, 0, -1, -2],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  ];
  var key = "wanos.channel-preset-settings.v1";
  var profiles = {};
  var activeChannelId = "game";
  var activeName = presetNames.game[0];
  var spatialMap = editor.querySelector("[data-spatial-map]");
  var spatialScene = editor.querySelector("[data-spatial-scene]");
  var spatialDrag = null;
  var guide = editor.querySelector(".spatial-guide line");
  function aimGuide(speaker) {
    if (!guide) return;
    var style = speaker && speaker.style;
    guide.setAttribute("x2", style ? style.getPropertyValue("--x") : "50%");
    guide.setAttribute("y2", style ? style.getPropertyValue("--y") : "50%");
  }
  var editingPointIndex = -1;
  var editingProfileKey = "";
  var pointEditor = document.getElementById("gameParametricPointEditor");

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function sampleLogPoints(points, frequency) {
    var innerPoints = points.filter(function (point) { return point.frequency > 20 && point.frequency < 20000; }).slice().sort(function (a, b) { return a.frequency - b.frequency; });
    var ordered = [{ frequency: 20, gain: 0 }].concat(innerPoints, [{ frequency: 20000, gain: 0 }]);
    for (var i = 1; i < ordered.length; i++) {
      if (frequency > ordered[i].frequency) continue;
      var left = ordered[i - 1];
      var right = ordered[i];
      var progress = (Math.log(frequency) - Math.log(left.frequency)) / (Math.log(right.frequency) - Math.log(left.frequency));
      return left.gain + (right.gain - left.gain) * progress;
    }
    return 0;
  }
  function pointsFromBands(values) {
    var source = bandFrequencies.map(function (frequency, index) { return { frequency: frequency, gain: Number(values[index]) || 0 }; });
    return graphPointFrequencies.map(function (frequency) { return { frequency: frequency, gain: sampleLogPoints(source, frequency) }; });
  }
  function normalizePoints(points) {
    var clean = points.filter(function (point) { return point && Number.isFinite(Number(point.frequency)) && Number.isFinite(Number(point.gain)); }).map(function (point) { return { frequency: clamp(Number(point.frequency), 20, 20000), gain: clamp(Number(point.gain), -12, 12) }; });
    return clean.sort(function (a, b) { return a.frequency - b.frequency; });
  }
  function makeDefault(index) {
    return { enabled: true, device: "headphones", mode: index < 2 ? "competitive" : (index === 2 || index === 4 ? "3d" : "cinema"), space: index === 0 || index === 1 || index === 5 ? "small" : (index === 3 || index === 4 ? "large" : "medium"), bands: defaults[index].slice(), parametricEnabled: true, points: pointsFromBands(defaults[index]), speakers: [{ x: .50, y: .13 }, { x: .27, y: .20 }, { x: .73, y: .20 }, { x: .35, y: .38 }, { x: .65, y: .38 }, { x: .10, y: .53 }, { x: .90, y: .53 }, { x: .35, y: .72 }, { x: .65, y: .72 }, { x: .27, y: .87 }, { x: .73, y: .87 }], rotation: 0, bass: 0, gain: 0, smart: 50 };
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(profiles)); } catch (error) { /* session state still works */ }
  }
  function profileKey(channelId, name) { return channelId + "::" + name; }
  function current() { return profiles[profileKey(activeChannelId, activeName)]; }

  try {
    var saved = JSON.parse(localStorage.getItem(key) || "null");
    var oldGame = JSON.parse(localStorage.getItem("wanos.game-preset-settings.v1") || "null");
    Object.keys(presetNames).forEach(function (channelId) {
      presetNames[channelId].forEach(function (name, index) {
        var item = saved && saved[profileKey(channelId, name)];
        if (!item && channelId === "game" && oldGame) item = oldGame[name];
        var base = makeDefault(index % defaults.length);
        if (item && typeof item === "object") {
          base.enabled = typeof item.enabled === "boolean" ? item.enabled : base.enabled;
          if (["headphones", "speakers"].includes(item.device)) base.device = item.device;
          if (["competitive", "cinema", "3d"].includes(item.mode)) base.mode = item.mode;
          if (["small", "medium", "large"].includes(item.space)) base.space = item.space;
          if (Array.isArray(item.bands)) base.bands = bandFrequencies.map(function (_, i) { return clamp(Number(item.bands[i]) || 0, -12, 12); });
          base.parametricEnabled = typeof item.parametricEnabled === "boolean" ? item.parametricEnabled : base.parametricEnabled;
          if (Array.isArray(item.points)) base.points = normalizePoints(item.points);
          if (Array.isArray(item.speakers) && item.speakers.length === base.speakers.length) base.speakers = item.speakers.map(function (point, i) { return { x: clamp(Number(point && point.x) || base.speakers[i].x, .06, .94), y: clamp(Number(point && point.y) || base.speakers[i].y, .08, .92) }; });
          if (Number.isFinite(Number(item.rotation))) base.rotation = ((Number(item.rotation) % 360) + 360) % 360;
          ["bass", "gain", "smart"].forEach(function (rangeName) { if (Number.isFinite(Number(item[rangeName]))) base[rangeName] = rangeName === "smart" ? clamp(Number(item[rangeName]), 0, 100) : clamp(Number(item[rangeName]), rangeName === "gain" ? 0 : -12, 12); });
        }
        profiles[profileKey(channelId, name)] = base;
      });
    });
  } catch (error) {
    Object.keys(presetNames).forEach(function (channelId) { presetNames[channelId].forEach(function (name, index) { profiles[profileKey(channelId, name)] = makeDefault(index % defaults.length); }); });
  }

  var plot = window.wanosEqPlot;
  function renderParametric() {
    var profile = current();
    var html = plot.grid;
    var points = profile.points.slice().sort(function (a, b) { return a.frequency - b.frequency; });
    var path = plot.curve(points);
    html += '<path class="game-parametric-area" d="' + path + ' Z"/><path class="game-parametric-line" d="' + path + '"/>';
    points.forEach(function (point) { var index = profile.points.indexOf(point); html += '<g class="game-parametric-point" data-parametric-index="' + index + '" tabindex="0" role="slider" aria-valuemin="-12" aria-valuemax="12" aria-valuenow="' + point.gain.toFixed(1) + '" aria-label="均衡器频点 ' + (index + 1) + '" aria-valuetext="' + Math.round(point.frequency) + ' Hz ' + point.gain.toFixed(1) + ' dB"><circle cx="' + plot.x(point.frequency) + '" cy="' + plot.y(point.gain) + '" r="10"/><text x="' + plot.x(point.frequency) + '" y="' + (plot.y(point.gain) + 4) + '" text-anchor="middle">' + (index + 1) + '</text></g>'; });
    graph.innerHTML = html;
    var count = document.getElementById("gameParametricCount");
    if (count) count.textContent = "共 " + profile.points.length + " 个频点";
    if (!profile.parametricEnabled || editingPointIndex >= profile.points.length || editingProfileKey !== profileKey(activeChannelId, activeName)) closePointEditor();
    if (editingPointIndex >= 0) syncPointEditor();
  }

  function highlightPoint(index) {
    graph.querySelectorAll("[data-parametric-index]").forEach(function (node) {
      node.classList.toggle("is-selected", Number(node.dataset.parametricIndex) === index);
    });
  }
  function closePointEditor() {
    if (editingPointIndex >= 0) highlightPoint(-1);
    editingPointIndex = -1;
    editingProfileKey = "";
    if (pointEditor) pointEditor.hidden = true;
  }
  function syncPointEditor() {
    var point = current().points[editingPointIndex];
    if (!point || !pointEditor) return closePointEditor();
    highlightPoint(editingPointIndex);
    pointEditor.hidden = false;
    pointEditor.querySelector('[data-game-point-value="frequency"]').value = Math.round(point.frequency);
    pointEditor.querySelector('[data-game-point-value="gain"]').value = point.gain.toFixed(1);
  }
  function renderSpatialPosition() {
    if (!spatialMap || !spatialScene) return;
    var spaceScale = spatialDistanceScale();
    spatialMap.dataset.angle = (Math.round(current().rotation) % 360) + "°";
    spatialScene.style.setProperty("--rotation", current().rotation + "deg");
    spatialScene.querySelectorAll("[data-spatial-speaker]").forEach(function (speaker) {
      var position = current().speakers[Number(speaker.getAttribute("data-spatial-speaker"))];
      if (!position) return;
      var x = clamp(.5 + (position.x - .5) * spaceScale, .04, .96);
      var y = clamp(.5 + (position.y - .5) * spaceScale, .05, .95);
      speaker.style.setProperty("--x", (x * 100) + "%");
      speaker.style.setProperty("--y", (y * 100) + "%");
      if (speaker.matches(".is-moving,:focus-visible")) aimGuide(speaker);
      speaker.style.setProperty("--counter-rotation", (-current().rotation) + "deg");
      speaker.setAttribute("aria-valuetext", Math.round(x * 100) + "%, " + Math.round(y * 100) + "%");
    });
  }
  function spatialDistanceScale() {
    return { small: .76, medium: 1, large: 1.15 }[current().space] || 1;
  }

  function render() {
    editor.classList.toggle("is-disabled", !current().enabled);
    editor.querySelector(".spatial-panel__body").inert = !current().enabled;
    var power = editor.querySelector('[data-game-profile-action="power"]');
    power.classList.toggle("is-on", current().enabled);
    power.setAttribute("aria-checked", String(current().enabled));
    var parametricPower = editor.querySelector('[data-game-profile-action="parametricEnabled"]');
    parametricPower.classList.toggle("is-on", current().parametricEnabled);
    parametricPower.setAttribute("aria-checked", String(current().parametricEnabled));
    var panel = graph.closest(".game-parametric-eq");
    panel.classList.toggle("is-disabled", !current().parametricEnabled);
    panel.querySelector(".eq-spectrum").inert = !current().parametricEnabled;
    panel.querySelector(".game-parametric-footer").inert = !current().parametricEnabled;
    editor.querySelectorAll("[data-game-profile-action][data-value]").forEach(function (button) {
      var action = button.getAttribute("data-game-profile-action");
      var selected = current()[action] === button.getAttribute("data-value");
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    renderSpatialPosition();
    renderParametric();
    editor.querySelectorAll("[data-game-profile-range]").forEach(function (input) { var name = input.getAttribute("data-game-profile-range"); input.value = current()[name]; updateEnhancement(name); });
  }

  function updateEnhancement(name) {
    var output = editor.querySelector('[data-game-enhancement-value="' + name + '"]');
    if (!output) return;
    var input = editor.querySelector('[data-game-profile-range="' + name + '"]');
    var fill = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min));
    input.style.setProperty("--range-fill", (fill * 100) + "%");
    output.textContent = name === "smart" ? String(current()[name]) : Number(current()[name]).toFixed(1) + " dB";
  }

  if (spatialMap) {
    spatialMap.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 || !current().enabled) return;
      var speaker = event.target.closest("[data-spatial-speaker]");
      var rect = spatialMap.getBoundingClientRect();
      spatialDrag = {
        pointerId: event.pointerId,
        speakerIndex: speaker ? Number(speaker.getAttribute("data-spatial-speaker")) : -1,
        lastAngle: Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2)
      };
      if (speaker) speaker.classList.add("is-moving");
      aimGuide(speaker);
      spatialMap.setPointerCapture(event.pointerId);
      spatialMap.classList.add("is-interacting");
      event.preventDefault();
    });
    spatialMap.addEventListener("pointermove", function (event) {
      if (!spatialDrag || spatialDrag.pointerId !== event.pointerId) return;
      var rect = spatialMap.getBoundingClientRect();
      if (spatialDrag.speakerIndex >= 0) {
        var dx = event.clientX - rect.left - rect.width / 2;
        var dy = event.clientY - rect.top - rect.height / 2;
        var angle = current().rotation * Math.PI / 180;
        var scale = spatialDistanceScale();
        current().speakers[spatialDrag.speakerIndex] = {
          x: clamp(.5 + (dx * Math.cos(angle) + dy * Math.sin(angle)) / rect.width / scale, .06, .94),
          y: clamp(.5 + (-dx * Math.sin(angle) + dy * Math.cos(angle)) / rect.height / scale, .08, .92)
        };
      } else {
        var nextAngle = Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2);
        var delta = nextAngle - spatialDrag.lastAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        current().rotation = (current().rotation + delta * 180 / Math.PI + 360) % 360;
        spatialDrag.lastAngle = nextAngle;
      }
      renderSpatialPosition();
      save();
    });
    function endSpatialDrag(event) {
      if (!spatialDrag || spatialDrag.pointerId !== event.pointerId) return;
      var moving = spatialScene.querySelector(".is-moving");
      if (moving) moving.classList.remove("is-moving");
      aimGuide(null);
      spatialDrag = null;
      spatialMap.classList.remove("is-interacting");
    }
    spatialMap.addEventListener("focusin", function (e) { aimGuide(e.target.closest("[data-spatial-speaker]")); });
    spatialMap.addEventListener("focusout", function () { aimGuide(null); });
    spatialMap.addEventListener("lostpointercapture", endSpatialDrag);
    spatialMap.addEventListener("pointerup", endSpatialDrag);
    spatialMap.addEventListener("pointercancel", endSpatialDrag);
    spatialMap.addEventListener("keydown", function (event) {
      if (!current().enabled) return;
      var speaker = event.target.closest("[data-spatial-speaker]");
      if (speaker) {
        var position = current().speakers[Number(speaker.getAttribute("data-spatial-speaker"))];
        if (!position) return;
        var step = event.shiftKey ? .05 : .01;
        if (event.key === "ArrowLeft") position.x = clamp(position.x - step, .06, .94);
        else if (event.key === "ArrowRight") position.x = clamp(position.x + step, .06, .94);
        else if (event.key === "ArrowUp") position.y = clamp(position.y - step, .08, .92);
        else if (event.key === "ArrowDown") position.y = clamp(position.y + step, .08, .92);
        else return;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        current().rotation = (current().rotation + (event.key === "ArrowRight" ? 5 : 355)) % 360;
      } else return;
      event.preventDefault();
      renderSpatialPosition();
      save();
    });
  }

  // channels.js owns preset selection and emits the same event for both the
  // flattened preset row and the synthesizer card's preset menu.
  window.addEventListener("wanos-channel-preset-change", function (event) {
    if (!event.detail || !presetNames[event.detail.channelId] || !event.detail.preset) return;
    if (!presetNames[event.detail.channelId].includes(event.detail.preset)) {
      presetNames[event.detail.channelId].push(event.detail.preset);
      var source = event.detail.copyFromPreset ? profiles[profileKey(event.detail.channelId, event.detail.copyFromPreset)] : null;
      profiles[profileKey(event.detail.channelId, event.detail.preset)] = source ? JSON.parse(JSON.stringify(source)) : makeDefault(0);
      save();
    }
    activeChannelId = event.detail.channelId;
    activeName = event.detail.preset;
    render();
  });
  window.addEventListener("wanos-channel-preset-reset", function (event) {
    if (!event.detail || !presetNames[event.detail.channelId] || !presetNames[event.detail.channelId].includes(event.detail.preset)) return;
    var index = presetNames[event.detail.channelId].indexOf(event.detail.preset);
    profiles[profileKey(event.detail.channelId, event.detail.preset)] = makeDefault(index % defaults.length);
    save();
    if (activeChannelId === event.detail.channelId && activeName === event.detail.preset) render();
  });
  editor.addEventListener("click", function (event) {
    var eqAction = event.target.closest("[data-game-eq-action]");
    if (eqAction) {
      if (eqAction.getAttribute("data-game-eq-action") === "clear") current().points = [];
      else {
        var defaultIndex = Math.max(0, presetNames[activeChannelId].indexOf(activeName)) % defaults.length;
        current().points = makeDefault(defaultIndex).points;
      }
      closePointEditor();
      save();
      renderParametric();
      return;
    }
    if (event.target.closest("[data-game-eq-point-delete]")) {
      if (editingPointIndex >= 0) current().points.splice(editingPointIndex, 1);
      closePointEditor();
      save();
      renderParametric();
      return;
    }
    var actionButton = event.target.closest("[data-game-profile-action]");
    if (actionButton) {
      var action = actionButton.getAttribute("data-game-profile-action");
      if (action === "power") current().enabled = !current().enabled;
      else if (action === "parametricEnabled") current().parametricEnabled = !current().parametricEnabled;
      else current()[action] = actionButton.getAttribute("data-value");
      render();
      save();
      return;
    }
  });
  editor.addEventListener("input", function (event) {
    var range = event.target.closest("[data-game-profile-range]");
    if (range) { var name = range.getAttribute("data-game-profile-range"); current()[name] = Number(range.value); updateEnhancement(name); save(); return; }
  });
  editor.addEventListener("change", function (event) {
    var pointInput = event.target.closest("[data-game-point-value]");
    if (!pointInput || editingPointIndex < 0) return;
    var point = current().points[editingPointIndex];
    var field = pointInput.getAttribute("data-game-point-value");
    var value = Number(pointInput.value);
    if (pointInput.value.trim() && Number.isFinite(value)) point[field] = field === "frequency" ? clamp(value, 20, 20000) : clamp(value, -12, 12);
    if (field === "frequency") {
      current().points.sort(function (a, b) { return a.frequency - b.frequency; });
      editingPointIndex = current().points.indexOf(point);
    }
    save(); renderParametric(); syncPointEditor();
  });
  graph.addEventListener("pointerdown", function (event) {
    var handle = event.target.closest("[data-parametric-index]");
    if (!handle || !current().parametricEnabled) return;
    event.preventDefault();
    graph.setPointerCapture(event.pointerId);
    var index = Number(handle.getAttribute("data-parametric-index"));
    function move(moveEvent) {
      current().points[index] = plot.pointer(graph, moveEvent);
      save(); renderParametric();
    }
    function stop() { graph.removeEventListener("pointermove", move); graph.removeEventListener("pointerup", stop); graph.removeEventListener("pointercancel", stop); }
    graph.addEventListener("pointermove", move); graph.addEventListener("pointerup", stop); graph.addEventListener("pointercancel", stop);
  });
  graph.addEventListener("dblclick", function (event) {
    if (!current().parametricEnabled) return;
    var handle = plot.nodeAt(event);
    if (handle) {
      editingPointIndex = Number(handle.getAttribute("data-parametric-index"));
      editingProfileKey = profileKey(activeChannelId, activeName);
      syncPointEditor();
      return;
    }
    var addedPoint = plot.pointer(graph, event);
    current().points.push(addedPoint);
    current().points.sort(function (a, b) { return a.frequency - b.frequency; });
    editingPointIndex = current().points.indexOf(addedPoint);
    editingProfileKey = profileKey(activeChannelId, activeName);
    save(); renderParametric();
  });
  graph.addEventListener("keydown", function (event) {
    var handle = event.target.closest("[data-parametric-index]");
    if (!handle || !current().parametricEnabled) return;
    var index = Number(handle.getAttribute("data-parametric-index"));
    var point = current().points[index];
    if (!point) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      editingPointIndex = index;
      editingProfileKey = profileKey(activeChannelId, activeName);
      syncPointEditor();
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      current().points.splice(index, 1);
      closePointEditor(); save(); renderParametric(); graph.focus();
      return;
    }
    var changed = true;
    if (event.key === "ArrowLeft") point.frequency = clamp(point.frequency / (event.shiftKey ? 1.1 : 1.02), 20, 20000);
    else if (event.key === "ArrowRight") point.frequency = clamp(point.frequency * (event.shiftKey ? 1.1 : 1.02), 20, 20000);
    else if (event.key === "ArrowUp") point.gain = clamp(point.gain + (event.shiftKey ? 1 : .5), -12, 12);
    else if (event.key === "ArrowDown") point.gain = clamp(point.gain - (event.shiftKey ? 1 : .5), -12, 12);
    else changed = false;
    if (!changed) return;
    event.preventDefault();
    current().points.sort(function (a, b) { return a.frequency - b.frequency; });
    var nextIndex = current().points.indexOf(point);
    save(); renderParametric();
    var nextHandle = graph.querySelector('[data-parametric-index="' + nextIndex + '"]');
    if (nextHandle) nextHandle.focus();
  });

  var initial = options.querySelector("[data-channel-preset].is-selected");
  if (initial) activeName = initial.getAttribute("data-channel-preset");
  render();
}());
