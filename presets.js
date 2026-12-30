(function () {
  "use strict";

  var root = document.getElementById("presetContent");
  var graph = document.getElementById("parametricGraph");
  var bandList = document.getElementById("eqBandList");
  if (!root || !graph || !bandList) return;

  var bandFrequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  var frequencyNames = ["31 Hz", "62 Hz", "125 Hz", "250 Hz", "500 Hz", "1 kHz", "2 kHz", "4 kHz", "8 kHz", "16 kHz"];
  var profiles = {
    neutral: { caption: "均衡自然，适合日常使用", parametricOn: true, graphicOn: true, points: [{ frequency: 100, gain: -3.8, q: 1.1 }, { frequency: 800, gain: 3.8, q: 1.1 }, { frequency: 2500, gain: 6.5, q: 1.2 }, { frequency: 6000, gain: 3.2, q: 1.1 }], bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    music: { caption: "增强低频与高频细节，让音乐更饱满", parametricOn: true, graphicOn: true, points: [{ frequency: 90, gain: 4.5, q: 1.1 }, { frequency: 320, gain: 2, q: 1 }, { frequency: 2200, gain: -1.5, q: 1 }, { frequency: 9000, gain: 3.5, q: 1.1 }], bands: [4, 3, 1, 0, -1, -1, 1, 2, 3, 3] },
    game: { caption: "强化脚步和空间线索，突出方向定位", parametricOn: true, graphicOn: true, points: [{ frequency: 120, gain: -2, q: 1.2 }, { frequency: 700, gain: 2.5, q: 1.1 }, { frequency: 2800, gain: 5, q: 1.15 }, { frequency: 6500, gain: 3.5, q: 1.1 }], bands: [-2, -1, 0, 1, 2, 3, 5, 4, 2, 0] },
    cinema: { caption: "对白清晰，保留电影的环绕氛围", parametricOn: true, graphicOn: true, points: [{ frequency: 80, gain: 2, q: 1 }, { frequency: 500, gain: 1.5, q: 1 }, { frequency: 1800, gain: 3.5, q: 1.1 }, { frequency: 7000, gain: 1, q: 1.2 }], bands: [2, 2, 1, 0, 1, 3, 2, 0, -1, -2] },
    voice: { caption: "突出人声主体，适合对白和语音", parametricOn: true, graphicOn: true, points: [{ frequency: 150, gain: -1.5, q: 1.1 }, { frequency: 900, gain: 2, q: 1 }, { frequency: 2400, gain: 4, q: 1.1 }, { frequency: 5500, gain: 2, q: 1.2 }], bands: [-2, -1, 0, 1, 3, 4, 3, 1, 0, -1] },
    bass: { caption: "提升低频冲击，适合节奏与氛围聆听", parametricOn: true, graphicOn: true, points: [{ frequency: 55, gain: 6, q: 1.2 }, { frequency: 180, gain: 3.5, q: 1.1 }, { frequency: 900, gain: -1.5, q: 1 }, { frequency: 5000, gain: 1.5, q: 1.1 }], bands: [6, 5, 3, 1, -1, -2, -1, 0, 1, 1] }
  };
  var activeId = "neutral";
  var selectedPoint = -1;
  var dragIndex = -1;
  var dragPoint = null;
  var storageKey = "wanos.headphone-presets.v1";
  var plot = window.wanosEqPlot;

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function round(value, places) { var scale = Math.pow(10, places); return Math.round(value * scale) / scale; }
  function current() { return profiles[activeId]; }
  function formatFrequency(value) {
    if (value >= 1000) return (value / 1000).toFixed(value % 1000 === 0 ? 0 : 1).replace(/\.0$/, "") + " kHz";
    return Math.round(value) + " Hz";
  }

  function loadSaved() {
    try {
      var saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (!saved || typeof saved !== "object") return;
      if (profiles[saved.activeId]) activeId = saved.activeId;
      Object.keys(profiles).forEach(function (id) {
        var item = saved.profiles && saved.profiles[id];
        if (!item || typeof item !== "object") return;
        if (Array.isArray(item.points)) profiles[id].points = item.points.filter(function (point) {
          return point && Number.isFinite(Number(point.frequency)) && Number.isFinite(Number(point.gain));
        }).map(function (point) { return { frequency: clamp(Number(point.frequency), 20, 20000), gain: clamp(Number(point.gain), -12, 12), q: clamp(Number(point.q) || 1, .1, 10) }; }).slice(0, 10);
        if (Array.isArray(item.bands)) profiles[id].bands = bandFrequencies.map(function (_, index) { return clamp(Number(item.bands[index]) || 0, -12, 12); });
        if (typeof item.parametricOn === "boolean") profiles[id].parametricOn = item.parametricOn;
        if (typeof item.graphicOn === "boolean") profiles[id].graphicOn = item.graphicOn;
      });
    } catch (error) { /* keep the in-memory defaults */ }
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({ activeId: activeId, profiles: profiles })); } catch (error) { /* settings still work for this session */ }
  }

  var defaultPoints = {};
  Object.keys(profiles).forEach(function (id) { defaultPoints[id] = clone(profiles[id].points); });

  function updatePointEditor() {
    var editor = document.getElementById("eqPointEditor");
    var help = document.getElementById("eqGraphHelp");
    var selected = current().points[selectedPoint];
    if (!selected) {
      editor.hidden = true;
      help.textContent = "双击空白处添加频点，双击频点可编辑，拖动可调整位置";
      return;
    }
    editor.hidden = false;
    help.textContent = "当前编辑频点 " + formatFrequency(selected.frequency) + " · " + (selected.gain > 0 ? "+" : "") + round(selected.gain, 1) + " dB";
    editor.querySelector('[data-point-value="frequency"]').value = Math.round(selected.frequency);
    editor.querySelector('[data-point-value="gain"]').value = round(selected.gain, 1);
    editor.querySelector('[data-point-value="q"]').value = round(selected.q, 1);
  }

  function renderGraph() {
    var profile = current();
    var sorted = profile.points.map(function (point, index) { return { point: point, index: index }; }).sort(function (a, b) { return a.point.frequency - b.point.frequency; });
    var path = plot.curve(sorted.map(function (item) { return item.point; }));
    graph.querySelector(".eq-graph__curve").setAttribute("d", path);
    graph.querySelector(".eq-graph__fill").setAttribute("d", path + " Z");
    var nodes = graph.querySelector(".eq-graph__nodes");
    nodes.innerHTML = sorted.map(function (item) {
      var point = item.point;
      var x = plot.x(point.frequency);
      var y = plot.y(point.gain);
      var gainText = (point.gain > 0 ? "+" : "") + round(point.gain, 1) + " dB";
      return '<g class="eq-node' + (selectedPoint === item.index ? ' is-selected' : '') + '" data-point-index="' + item.index + '" tabindex="0" role="slider" aria-label="' + formatFrequency(point.frequency) + '，' + gainText + '" aria-valuemin="-12" aria-valuemax="12" aria-valuenow="' + round(point.gain, 1) + '">' +
        '<circle class="eq-node__hit" cx="' + x + '" cy="' + y + '" r="16" />' +
        '<circle class="eq-node__dot" cx="' + x + '" cy="' + y + '" r="10" />' +
        '<text class="eq-node__label" x="' + x + '" y="' + (y + 4) + '" text-anchor="middle">' + (item.index + 1) + '</text></g>';
    }).join("");
    document.getElementById("eqPointCount").textContent = "共 " + profile.points.length + " 个频点";
    updatePointEditor();
  }

  function renderBands() {
    bandList.innerHTML = bandFrequencies.map(function (frequency, index) {
      var value = current().bands[index] || 0;
      return '<label class="eq-band"><span class="eq-band__value" data-band-value="' + index + '">' + (value > 0 ? "+" : "") + round(value, 1) + ' dB</span>' +
        '<input type="range" min="-12" max="12" step="0.5" value="' + value + '" data-band-index="' + index + '" aria-label="' + frequencyNames[index] + ' 增益" style="--band-fill:' + ((value + 12) / 24 * 100) + '%">' +
        '<span class="eq-band__frequency">' + frequencyNames[index] + '</span></label>';
    }).join("");
  }

  function render() {
    document.getElementById("presetCurrentCaption").textContent = current().caption;
    document.querySelectorAll(".preset-choice").forEach(function (button) {
      var selected = button.getAttribute("data-preset-id") === activeId;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
      var badge = button.querySelector("i");
      if (badge) badge.remove();
      if (selected) button.insertAdjacentHTML("beforeend", "<i>当前使用</i>");
    });
    document.querySelectorAll(".preset-choice").forEach(function (button) {
      var small = button.querySelector("small");
      if (!small) return;
      small.textContent = small.getAttribute("data-default-caption");
    });
    document.querySelectorAll("[data-eq-power]").forEach(function (button) {
      var on = button.getAttribute("data-eq-power") === "parametric" ? current().parametricOn : current().graphicOn;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-checked", String(on));
      var panel = button.closest(".eq-panel");
      panel.classList.toggle("is-disabled", !on);
      panel.querySelectorAll(".eq-spectrum, .eq-graph__footer, .eq-point-editor, .eq-band-list, .eq-utility").forEach(function (part) {
        part.inert = !on;
      });
    });
    renderGraph();
    renderBands();
  }

  function setPointFromPointer(event) {
    if (!dragPoint) return;
    var pos = plot.pointer(graph, event);
    dragPoint.frequency = round(pos.frequency, 0);
    dragPoint.gain = round(pos.gain, 1);
    current().points.sort(function (a, b) { return a.frequency - b.frequency; });
    selectedPoint = current().points.indexOf(dragPoint);
    dragIndex = selectedPoint;
    renderGraph();
    save();
  }

  graph.addEventListener("pointerdown", function (event) {
    var node = event.target.closest(".eq-node");
    if (!node) return;
    dragIndex = Number(node.getAttribute("data-point-index"));
    dragPoint = current().points[dragIndex];
    selectedPoint = dragIndex;
    try { graph.setPointerCapture(event.pointerId); } catch (error) { /* no-op */ }
    event.preventDefault();
  });
  graph.addEventListener("pointermove", function (event) { if (dragIndex >= 0) setPointFromPointer(event); });
  graph.addEventListener("pointerup", function () { dragIndex = -1; dragPoint = null; });
  graph.addEventListener("pointercancel", function () { dragIndex = -1; dragPoint = null; });
  graph.addEventListener("dblclick", function (event) {
    var node = plot.nodeAt(event);
    if (node) {
      selectedPoint = Number(node.getAttribute("data-point-index"));
      renderGraph();
      return;
    }
    if (current().points.length >= 10) return;
    var pos = plot.pointer(graph, event);
    var point = { frequency: round(pos.frequency, 0), gain: round(pos.gain, 1), q: 1 };
    current().points.push(point);
    current().points.sort(function (a, b) { return a.frequency - b.frequency; });
    selectedPoint = current().points.indexOf(point);
    renderGraph();
    save();
  });
  graph.addEventListener("keydown", function (event) {
    var node = event.target.closest(".eq-node");
    if (!node || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    selectedPoint = Number(node.getAttribute("data-point-index"));
    var point = current().points[selectedPoint];
    if (event.key === "ArrowUp") point.gain = clamp(round(point.gain + .5, 1), -12, 12);
    if (event.key === "ArrowDown") point.gain = clamp(round(point.gain - .5, 1), -12, 12);
    if (event.key === "ArrowLeft") point.frequency = clamp(round(point.frequency / 1.06, 0), 20, 20000);
    if (event.key === "ArrowRight") point.frequency = clamp(round(point.frequency * 1.06, 0), 20, 20000);
    current().points.sort(function (a, b) { return a.frequency - b.frequency; });
    selectedPoint = current().points.indexOf(point);
    renderGraph();
    graph.querySelector('[data-point-index="' + selectedPoint + '"]').focus({ preventScroll: true });
    save();
  });

  root.querySelectorAll("[data-point-value]").forEach(function (input) {
    input.addEventListener("input", function () {
      var point = current().points[selectedPoint];
      if (!point) return;
      var field = input.getAttribute("data-point-value");
      var value = Number(input.value);
      if (!Number.isFinite(value)) return;
      if (field === "frequency") point.frequency = clamp(value, 20, 20000);
      if (field === "gain") point.gain = clamp(value, -12, 12);
      if (field === "q") point.q = clamp(value, .1, 10);
      current().points.sort(function (a, b) { return a.frequency - b.frequency; });
      selectedPoint = current().points.indexOf(point);
      renderGraph();
      save();
    });
  });

  bandList.addEventListener("input", function (event) {
    var slider = event.target.closest("[data-band-index]");
    if (!slider) return;
    var index = Number(slider.getAttribute("data-band-index"));
    var value = Number(slider.value);
    current().bands[index] = value;
    slider.style.setProperty("--band-fill", ((value + 12) / 24 * 100) + "%");
    bandList.querySelector('[data-band-value="' + index + '"]').textContent = (value > 0 ? "+" : "") + round(value, 1) + " dB";
    save();
  });

  document.querySelectorAll(".preset-choice").forEach(function (button) {
    button.addEventListener("click", function () {
      activeId = button.getAttribute("data-preset-id");
      selectedPoint = -1;
      render();
      save();
    });
  });
  document.querySelectorAll("[data-eq-power]").forEach(function (button) {
    button.addEventListener("click", function () {
      var field = button.getAttribute("data-eq-power") === "parametric" ? "parametricOn" : "graphicOn";
      current()[field] = !current()[field];
      render();
      save();
    });
  });
  document.getElementById("eqResetPoints").addEventListener("click", function () {
    current().points = clone(defaultPoints[activeId]);
    selectedPoint = -1;
    renderGraph();
    save();
  });
  document.getElementById("eqClearPoints").addEventListener("click", function () {
    current().points = [];
    selectedPoint = -1;
    renderGraph();
    save();
  });
  document.getElementById("eqDeletePoint").addEventListener("click", function () {
    if (!current().points[selectedPoint]) return;
    current().points.splice(selectedPoint, 1);
    selectedPoint = -1;
    renderGraph();
    save();
  });
  document.getElementById("eqResetBands").addEventListener("click", function () {
    current().bands = bandFrequencies.map(function () { return 0; });
    renderBands();
    save();
  });

  loadSaved();
  graph.querySelector(".eq-graph__grid").innerHTML = plot.grid;
  render();
})();
