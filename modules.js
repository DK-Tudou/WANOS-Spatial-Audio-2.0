(function () {
  "use strict";
  var body = document.body;
  var navButtons = Array.prototype.slice.call(document.querySelectorAll("[data-module-target]"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-module-page]"));
  var modulePage = document.getElementById("modulePage");
  var modeCycle = modulePage.querySelector("[data-mode-cycle]");
  var routingBoard = document.getElementById("routingBoard");
  var heroStage = document.getElementById("heroStage");
  var settingsDeviceSlot = document.getElementById("settingsDeviceSlot");
  var heroStageHome = heroStage ? heroStage.parentNode : null;
  var heroStageHomeNext = heroStage ? heroStage.nextSibling : null;
  var heroStageMotion = null;
  if (!navButtons.length || !panels.length) return;

  var current = body.getAttribute("data-module") || "audio";
  var isOpen = false;
  var opener = null;
  var homeRegions = document.querySelectorAll(".skip-link, .topbar, #main > .device-panel, #main > .hero, #main > .mode-home, #main > .dock");

  // Keep keyboard input on the settings surface, including its portalled menus.
  function syncDialogFocus() {
    if (!modulePage || modulePage.inert === !isOpen) return;
    homeRegions.forEach(function (region) { region.inert = isOpen; });
    if (isOpen) {
      modulePage.inert = false;
      modulePage.setAttribute("aria-hidden", "false");
      modeCycle.focus({ preventScroll: true });
    } else {
      // Changing mode can hide the button that originally opened the dialog.
      var target = opener && opener.offsetWidth ? opener : navButtons.find(function (button) {
        return button.closest(".dock") && button.offsetWidth && button.dataset.moduleTarget === current;
      });
      if (target) target.focus({ preventScroll: true });
      opener = null;
      modulePage.inert = true;
      modulePage.setAttribute("aria-hidden", "true");
    }
  }

  function placeHeroStage(inSettings) {
    if (!heroStage || !heroStageHome || !settingsDeviceSlot) return;
    var destination = inSettings ? settingsDeviceSlot : heroStageHome;
    if (heroStage.parentNode === destination) return;
    var from = heroStage.getBoundingClientRect();
    if (heroStageMotion) {
      heroStageMotion.cancel();
      heroStageMotion = null;
    }
    if (inSettings) destination.appendChild(heroStage);
    else if (heroStageHomeNext && heroStageHomeNext.parentNode === heroStageHome) heroStageHome.insertBefore(heroStage, heroStageHomeNext);
    else heroStageHome.appendChild(heroStage);
    var to = heroStage.getBoundingClientRect();
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (body.classList.contains("settings-keyboard") || !heroStage.animate || !from.width || !from.height || !to.width || !to.height) return;
    heroStageMotion = heroStage.animate([
      { transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + (from.width / to.width) + "," + (from.height / to.height) + ")", transformOrigin: "top left" },
      { transform: "translate(0,0) scale(1,1)", transformOrigin: "top left" }
    ], { duration: inSettings ? 250 : 200, easing: getComputedStyle(body).getPropertyValue("--ease-out").trim() });
    heroStageMotion.onfinish = function () { heroStageMotion = null; };
  }

  function panelKey(name) {
    if (name.indexOf("channel-") === 0) return "channel";
    if (name === "host-audio") return "audio";
    return name;
  }

  function render() {
    body.setAttribute("data-module", current);
    body.setAttribute("data-module-open", String(isOpen));
    if (isOpen) {
      var name = document.getElementById("heroTitle").textContent;
      document.getElementById("settingsDeviceName").textContent = name;
      document.getElementById("settingsDeviceLink").textContent = document.getElementById("linkType").textContent;
      document.getElementById("firmwareDeviceName").textContent = name;
    }
    placeHeroStage(isOpen);
    window.dispatchEvent(new CustomEvent("wanos-module-open-change", { detail: { open: isOpen, module: current } }));
    if (routingBoard) routingBoard.setAttribute("aria-hidden", String(!(isOpen && body.getAttribute("data-mode") === "host" && panelKey(current) === "channel")));
    navButtons.forEach(function (button) {
      var active = button.getAttribute("data-module-target") === current;
      button.classList.toggle("is-current", active && isOpen);
      button.setAttribute("aria-expanded", String(active && isOpen));
      if (button.hasAttribute("data-module-tab")) button.setAttribute("aria-selected", String(active && isOpen));
      if (active && isOpen) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    var hostMode = body.dataset.mode === "host";
    var modeLabel = hostMode ? "主机模式" : "耳机模式";
    var nextLabel = hostMode ? "耳机模式" : "主机模式";
    modeCycle.querySelector("span").textContent = modeLabel;
    modeCycle.setAttribute("aria-label", "当前为" + modeLabel + "，切换到" + nextLabel);
    syncDialogFocus();
    panels.forEach(function (panel) {
      var active = panel.getAttribute("data-module-page") === panelKey(current);
      panel.hidden = !active;
      panel.classList.toggle("is-active", active && isOpen);
    });
    var channelNames = { "channel-master": "主控", "channel-game": "游戏", "channel-cinema": "影视", "channel-music": "音乐", "channel-chat": "聊天", "channel-mic": "麦克风" };
    var channelTitle = document.getElementById("moduleChannelTitle");
    if (channelTitle && channelNames[current]) channelTitle.textContent = channelNames[current];
    var audioTitle = document.getElementById("moduleAudioTitle");
    if (audioTitle) audioTitle.textContent = current === "host-audio" ? "音频" : "音频";
  }

  window.addEventListener("wanos-device-change", function () {
    if (!isOpen) return;
    if (current === "lighting" && body.dataset.deviceRgb !== "true") {
      current = body.dataset.mode === "host" ? "host-audio" : "audio";
    }
    render();
  });

  function setModule(name) {
    if (name === "lighting" && body.dataset.deviceRgb !== "true") return;
    if (!panels.some(function (panel) { return panel.getAttribute("data-module-page") === panelKey(name); })) return;
    current = name;
    isOpen = true;
    render();
  }

  navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      if (!isOpen) opener = button;
      var name = button.getAttribute("data-module-target");
      if (button.hasAttribute("data-module-tab")) {
        current = name;
        isOpen = true;
        render();
      } else setModule(name);
    });
  });


  document.querySelectorAll("[data-module-close]").forEach(function (button) {
    button.addEventListener("click", function () { isOpen = false; render(); });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || !isOpen || event.defaultPrevented) return;
    if (modulePage.querySelector('.voice-select[aria-expanded="true"]')) return;
    isOpen = false;
    render();
  });

  modeCycle.addEventListener("click", function () {
    document.getElementById("routeSwitch").click();
  });

  document.querySelectorAll("[data-mode-entry]").forEach(function (entry) {
    entry.addEventListener("click", function () {
      var mode = entry.getAttribute("data-mode-entry");
      var route = document.getElementById("routeSwitch");
      if (body.getAttribute("data-mode") !== mode && route) route.click();
      body.setAttribute("data-workspace-open", "true");
      isOpen = false;
      render();
    });
  });

  document.querySelectorAll("[data-workspace-home]").forEach(function (button) {
    button.addEventListener("click", function () {
      isOpen = false;
      body.setAttribute("data-workspace-open", "false");
      render();
    });
  });

  window.addEventListener("wanos-render-mode-change", function (event) {
    if (isOpen) {
      var host = event.detail && event.detail.mode === "host";
      if (current === "audio" || current === "host-audio") current = host ? "host-audio" : "audio";
      else if (current === "channel" || current.indexOf("channel-") === 0 || current === "presets") current = host ? "channel" : "presets";
    }
    render();
  });

  document.querySelectorAll(".level-control input").forEach(function (input) {
    var output = input.closest(".level-control").querySelector("output");
    function update() {
      if (output) output.value = input.value;
      input.style.setProperty("--range-fill", input.value + "%");
      if (input.closest(".level-control--master")) {
        settingsDeviceSlot.style.setProperty("--volume-arc", (Number(input.value) * 2.7) + "deg");
      }
    }
    input.addEventListener("input", update);
    update();
  });

  document.querySelectorAll(".audio-toggle").forEach(function (button) {
    button.addEventListener("click", function () {
      var on = button.getAttribute("aria-checked") !== "true";
      button.setAttribute("aria-checked", String(on));
      button.classList.toggle("is-on", on);
    });
  });

  var voiceSelect = document.querySelector(".voice-select");
  if (voiceSelect) {
    var voiceEffects = [
      { id: "off", name: "关闭", icon: "power" },
      { id: "sweet", name: "梦莉音", icon: "face" },
      { id: "deep", name: "大叔音", icon: "person" },
      { id: "robot", name: "机器人", icon: "robot" },
      { id: "monster", name: "怪兽音", icon: "monster" },
      { id: "ghost", name: "鬼魅音", icon: "ghost" },
      { id: "child", name: "童声", icon: "child" }
    ];
    var voiceStorageKey = "wanos.voice-effect.v1";
    var voicePaths = {
      power: '<path d="M12 3v8"/><path d="M7 5.8a8 8 0 1 0 10 0"/>',
      face: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c1 2 6 2 7 0M9 9.5h.01M15 9.5h.01"/>',
      person: '<circle cx="12" cy="8" r="3.4"/><path d="M5.5 20v-1.5a6.5 6.5 0 0 1 13 0V20"/>',
      robot: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8.5 12h.01M15.5 12h.01M9 16h6M2 11v5M22 11v5"/>',
      monster: '<path d="M5 19V9l3-4 4 2 4-2 3 4v10l-4 2h-6Z"/><path d="m8 12 2 1m6-1-2 1M9 17h6"/>',
      ghost: '<path d="M5 20V11a7 7 0 0 1 14 0v9l-3-2-4 2-4-2Z"/><path d="M9 11h.01M15 11h.01"/>',
      child: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c1.2 2.2 5.8 2.2 7 0M9 9.5h.01M15 9.5h.01M8 4.5 6.5 3M16 4.5 17.5 3"/>'
    };
    var selectedVoiceId = "off";
    try {
      var savedVoiceId = window.localStorage.getItem(voiceStorageKey);
      if (voiceEffects.some(function (item) { return item.id === savedVoiceId; })) selectedVoiceId = savedVoiceId;
    } catch (error) {}

    function voiceIcon(type) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true">' + voicePaths[type] + '</svg>';
    }
    function syncVoiceValue() {
      var selected = voiceEffects.find(function (item) { return item.id === selectedVoiceId; });
      var value = voiceSelect.querySelector("[data-voice-effect-value]");
      if (value && selected) value.textContent = selected.name;
    }
    window.addEventListener("wanos-console-voice-set", function (event) {
      if (!voiceEffects.some(function (item) { return item.id === event.detail.id; })) return;
      selectedVoiceId = event.detail.id;
      try { window.localStorage.setItem(voiceStorageKey, selectedVoiceId); } catch (error) {}
      syncVoiceValue();
    });
    function closeVoiceMenu() {
      var menu = document.querySelector(".voice-effect-popover:not(.is-closing)");
      if (menu) {
        menu.classList.add("is-closing");
        menu.setAttribute("aria-hidden", "true");
        menu.inert = true;
        var removeMenu = function () {
          if (menu.isConnected && menu.classList.contains("is-closing")) menu.remove();
        };
        menu.addEventListener("transitionend", function onExit(event) {
          if (event.propertyName !== "opacity") return;
          menu.removeEventListener("transitionend", onExit);
          removeMenu();
        });
        window.setTimeout(removeMenu, 220);
      }
      voiceSelect.setAttribute("aria-expanded", "false");
    }
    function openVoiceMenu() {
      closeVoiceMenu();
      var menu = document.createElement("div");
      menu.className = "voice-effect-popover";
      menu.setAttribute("role", "listbox");
      menu.setAttribute("aria-label", "变声器，共 7 种");
      menu.innerHTML = '<div class="voice-effect-popover__head"><strong>变声器</strong><span>共 7 种</span></div><div class="voice-effect-popover__options"></div>';
      var options = menu.querySelector(".voice-effect-popover__options");
      voiceEffects.forEach(function (item) {
        var option = document.createElement("button");
        option.type = "button";
        option.className = "voice-effect-option" + (item.id === selectedVoiceId ? " is-selected" : "");
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", String(item.id === selectedVoiceId));
        option.innerHTML = '<span class="voice-effect-option__icon">' + voiceIcon(item.icon) + '</span><span>' + item.name + '</span><span class="voice-effect-option__check" aria-hidden="true">' + (item.id === selectedVoiceId ? "✓" : "") + '</span>';
        option.addEventListener("click", function () {
          selectedVoiceId = item.id;
          try { window.localStorage.setItem(voiceStorageKey, item.id); } catch (error) {}
          syncVoiceValue();
          window.dispatchEvent(new CustomEvent("wanos-console-voice-change", { detail: { id: selectedVoiceId } }));
          closeVoiceMenu();
        });
        options.appendChild(option);
      });
      document.body.appendChild(menu);
      var rect = voiceSelect.getBoundingClientRect();
      menu.style.width = rect.width + "px";
      var top = rect.bottom + 7;
      var left = Math.max(12, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 12));
      menu.style.left = left + "px";
      menu.style.top = top + "px";
      menu.style.maxHeight = Math.max(96, window.innerHeight - top - 12) + "px";
      menu.style.overflowY = "auto";
      menu.style.setProperty("--popover-origin", (rect.left + Math.min(rect.width / 2, 24) - left) + "px 0%");
      voiceSelect.setAttribute("aria-expanded", "true");
    }
    voiceSelect.addEventListener("click", function () {
      if (voiceSelect.getAttribute("aria-expanded") === "true") closeVoiceMenu();
      else openVoiceMenu();
    });
    document.addEventListener("pointerdown", function (event) {
      if (voiceSelect.getAttribute("aria-expanded") === "true" && !voiceSelect.contains(event.target) && !event.target.closest(".voice-effect-popover")) closeVoiceMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeVoiceMenu();
    });
    syncVoiceValue();
  }

  document.querySelectorAll(".preset-card").forEach(function (button) {
    button.addEventListener("click", function () {
      document.querySelectorAll(".preset-card").forEach(function (item) {
        item.classList.remove("is-selected"); item.setAttribute("aria-pressed", "false");
        var badge = item.querySelector("i"); if (badge) badge.remove();
      });
      button.classList.add("is-selected"); button.setAttribute("aria-pressed", "true");
      var badge = document.createElement("i"); badge.textContent = "当前使用"; button.appendChild(badge);
    });
  });

  render();
}());

// A single, non-interactive readout for both EQ graphs. Draw outside the
// handles so their hit boxes and double-click targets never change.
(function () {
  "use strict";
  var plot = window.wanosEqPlot;
  var graphs = document.querySelectorAll("#parametricGraph, #gameParametricGraph");
  graphs.forEach(function (graph) {
    var handle = "[data-point-index],[data-parametric-index]";
    var overlay = document.createElementNS(graph.namespaceURI, "g");
    overlay.setAttribute("class", "eq-probe");
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<path/><g><rect x="-79" y="-14" width="158" height="28" rx="6"/><text text-anchor="middle" y="4"/></g>';
    var dragging = false;
    var bands = graph.closest(".eq-spectrum").querySelectorAll(".game-eq-regions span");
    var activeBand;
    function markBand(band) {
      if (band === activeBand) return;
      if (activeBand) activeBand.classList.remove("is-probed");
      activeBand = band;
      if (band) band.classList.add("is-probed");
    }
    function show(node) {
      if (!node || graph.closest(".eq-panel.is-disabled, [inert]")) {
        markBand(null);
        overlay.remove();
        return;
      }
      var dot = node.querySelector("circle");
      var x = dot.cx.baseVal.value, y = dot.cy.baseVal.value;
      var frequency = Math.round(20 * Math.pow(1000, (x - plot.x(20)) / (plot.x(20000) - plot.x(20))));
      var gain = Number(node.getAttribute("aria-valuenow"));
      var band = [60, 250, 500, 2000, 4000, 6000, Infinity].findIndex(function (end) { return frequency < end; });
      markBand(bands[band]);
      overlay.querySelector("path").setAttribute("d",
        "M48 " + y + "H" + Math.max(48,x-12) + "M978 " + y + "H" + Math.min(978,x+12) +
        "M" + x + " 20V" + Math.max(20,y-12) + "M" + x + " 260V" + Math.min(260,y+12));
      overlay.querySelector("g").setAttribute("transform", "translate(" + Math.min(912, Math.max(93, x)) + " " + (y < 64 ? y + 36 : y - 36) + ")");
      overlay.querySelector("text").textContent = frequency + " Hz   ·   " + (gain > 0 ? "+" : "") + gain.toFixed(1) + " dB";
      if (!overlay.isConnected) graph.appendChild(overlay);
    }
    function update(event) {
      var node = event.target.closest(handle);
      if (dragging) {
        // Renderers replace their SVG handles on every drag frame.
        var p = plot.pointer(graph, event);
        var distance = Infinity;
        graph.querySelectorAll(handle).forEach(function (n) {
          var c = n.querySelector("circle");
          var d = Math.hypot(c.cx.baseVal.value - plot.x(p.frequency), c.cy.baseVal.value - plot.y(p.gain));
          if (d < distance) { distance = d; node = n; }
        });
      }
      show(node);
    }
    graph.addEventListener("pointerdown", function (e) {
      dragging = !!e.target.closest(handle);
      update(e);
    });
    graph.addEventListener("pointermove", function (e) { if (!dragging) update(e); });
    document.addEventListener("pointermove", function (e) { if (dragging && graph.contains(e.target)) update(e); });
    graph.addEventListener("focusin", function (e) { show(e.target.closest(handle)); });
    function clear() { dragging = false; markBand(null); overlay.remove(); }
    graph.addEventListener("pointerleave", function () { if (!dragging) clear(); });
    ["pointerup", "pointercancel", "focusout"].forEach(function (type) { graph.addEventListener(type, clear); });
    window.addEventListener("wanos-module-open-change", clear);
  });
}());


// One travelling marker per tab strip. CSS retargets its current transform
// during rapid clicks. Resizing or opening a hidden strip snaps it into place.
(function () {
  "use strict";
  var page = document.getElementById("modulePage");
  var root = document.body;
  function keyboardMode(on) { root.classList.toggle("settings-keyboard", on); }
  document.addEventListener("keydown", function (event) {
    // Text entry must not retarget animations on the obscured settings page.
    if (event.target.closest("input,textarea,select,[contenteditable='true']")) return;
    if (["Tab","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End"].includes(event.key) &&
        !event.metaKey && !event.ctrlKey && !event.altKey) keyboardMode(true);
  }, true);
  document.addEventListener("pointerdown", function () { keyboardMode(false); }, true);
  document.addEventListener("pointermove", function () {
    if (root.classList.contains("settings-keyboard")) keyboardMode(false);
  }, true);

  page.querySelectorAll(".settings-page-tabs,.channel-subtabs").forEach(function (strip) {
    var main = strip.matches(".settings-page-tabs");
    var marker = document.createElement("span");
    marker.className = "tab-glide";
    marker.setAttribute("aria-hidden","true");
    strip.appendChild(marker);
    var previous = null;
    function position(resize) {
      var tab = Array.from(strip.querySelectorAll('button.is-current,button[aria-selected="true"]'))
        .find(function (item) { return item.offsetWidth; });
      if (!tab || page.inert) { previous = null; return; }
      var width = tab.offsetWidth - (main ? 20 : 0);
      var x = tab.offsetLeft + (main ? 10 : 0);
      var y = tab.offsetTop + (main ? tab.offsetHeight - 2 : 0);
      var snap = resize || !previous;
      if (snap) marker.style.transition = "none";
      marker.style.width = width + "px";
      marker.style.height = (main ? 2 : tab.offsetHeight) + "px";
      marker.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      strip.classList.add("has-glide");
      if (snap) { marker.getBoundingClientRect(); marker.style.removeProperty("transition"); }
      previous = tab;
    }
    var changes = new MutationObserver(function () { position(false); });
    strip.querySelectorAll("button").forEach(function (button) {
      changes.observe(button,{attributes:true,attributeFilter:["class","aria-selected"]});
    });
    changes.observe(page,{attributes:true,attributeFilter:["inert"]});
    var sizes = new ResizeObserver(function () { position(true); });
    sizes.observe(strip);
    position(true);
  });
}());

