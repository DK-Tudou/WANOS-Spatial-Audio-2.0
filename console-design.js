(function () {
  "use strict";
  var body = document.body, page = document.getElementById("modulePage");
  var slot = document.getElementById("settingsDeviceSlot");
  var power = page.querySelector(".lighting-power");
  var color = document.getElementById("lightingColorInput");
  var brightness = page.querySelector(".console-brightness input");
  var levels = Array.from(page.querySelectorAll(".level-control input"));
  var effects = Array.from(page.querySelectorAll("[data-light-effect]"));
  var toggles = Array.from(page.querySelectorAll(".console-input .audio-toggle"));
  var mode = body.dataset.mode || "embedded";
  var defaults = { master:72, mic:58, noise:true, monitor:false, power:true, color:"#80f397", brightness:80, effect:"steady", voice:"off" };
  var states = { embedded:Object.assign({},defaults), host:Object.assign({},defaults,{master:80}) };
  try {
    var stored=JSON.parse(localStorage.getItem("wanos.signal-console.v1")||"null");
    if (stored) ["embedded","host"].forEach(function (key) {
      if (stored[key]) states[key]=Object.assign({},states[key],stored[key]);
    });
  } catch (error) {}
  function persist() {
    try { localStorage.setItem("wanos.signal-console.v1",JSON.stringify(states)); } catch (error) {}
  }
  var applying = false;
  function setSwitch(button, on) {
    button.setAttribute("aria-checked",String(on));
    button.classList.toggle("is-on",on);
  }
  function setEffect(effect) {
    slot.dataset.lightEffect = effect;
    effects.forEach(function (button) { button.setAttribute("aria-pressed",String(button.dataset.lightEffect === effect)); });
  }
  function preview() {
    slot.style.setProperty("--light-preview", Number(brightness.value)/100);

  }
  function save() {
    if (applying) return;
    var s = states[mode];
    s.master = Number(levels[0].value); s.mic = Number(levels[1].value);
    s.brightness = Number(brightness.value); s.color = color.value;
    s.noise = toggles[0].getAttribute("aria-checked")==="true";
    s.monitor = toggles[1].getAttribute("aria-checked")==="true";
    s.power = power.getAttribute("aria-checked")==="true";
    var effect = effects.find(function (b) { return b.getAttribute("aria-pressed")==="true"; });
    s.effect = effect ? effect.dataset.lightEffect : "steady";
    preview(); persist();
  }
  window.addEventListener("wanos-console-voice-change",function (event) {
    states[mode].voice=event.detail.id; persist();
  });
  function apply() {
    applying = true;
    var s = states[mode];
    [[levels[0],s.master],[levels[1],s.mic],[brightness,s.brightness]].forEach(function (pair) {
      pair[0].value = pair[1]; pair[0].dispatchEvent(new Event("input",{bubbles:true}));
    });
    setSwitch(toggles[0],s.noise); setSwitch(toggles[1],s.monitor); setSwitch(power,s.power);
    var preset = Array.from(page.querySelectorAll("[data-lighting-color]")).find(function (b) { return b.dataset.lightingColor===s.color; });
    if (preset) preset.click();
    else { color.value=s.color; color.dispatchEvent(new Event("input",{bubbles:true})); }
    setEffect(s.effect); preview();
    window.dispatchEvent(new CustomEvent("wanos-console-voice-set",{detail:{id:s.voice||"off"}}));
    applying = false;
  }
  effects.forEach(function (b) { b.addEventListener("click",function () { setEffect(b.dataset.lightEffect); save(); }); });
  page.addEventListener("input",save);
  page.addEventListener("click",function (e) {
    if (e.target.closest(".audio-toggle,[data-lighting-color]")) save();
  });
  function renderMode() {
    var host=mode==="host";
    page.querySelectorAll("[data-console-mode]").forEach(function (el) { el.textContent=host?"主机模式":"耳机模式"; });
    page.querySelector('[data-console-copy="output"]').textContent=host?"主机音量":"音量";
    apply();
  }
  new MutationObserver(function () {
    var next=body.dataset.mode||"embedded";
    if(next!==mode) { mode=next; renderMode(); }
  }).observe(body,{attributes:true,attributeFilter:["data-mode"]});
  renderMode();
}());

(function () {
  var quick = document.querySelector(".quick-settings");
  var page = document.getElementById("modulePage");
  quick.querySelectorAll("[data-quick-volume]").forEach(function (slider) {
    var source = page.querySelector(slider.dataset.quickVolume === "brightness"
      ? ".console-brightness input" : ".level-control--" + slider.dataset.quickVolume + " input");
    var output = slider.nextElementSibling;
    function sync() {
      slider.value = source.value;
      output.value = source.value + "%";
      slider.style.setProperty("--quick-fill", output.value);
    }
    source.addEventListener("input", sync);
    slider.addEventListener("input", function () {
      source.value = slider.value;
      source.dispatchEvent(new Event("input", { bubbles:true }));
    });
    sync();
  });

  var micSources = page.querySelectorAll(".console-input .audio-toggle");
  ["noise", "monitor"].forEach(function (key, index) {
    var source = micSources[index];
    var toggle = quick.querySelector('[data-quick-mic="' + key + '"]');
    function sync() {
      var checked = source.getAttribute("aria-checked");
      toggle.setAttribute("aria-checked", checked);
      toggle.classList.toggle("is-on", checked === "true");
    }
    toggle.addEventListener("click", function () { source.click(); });
    new MutationObserver(sync).observe(source, { attributes:true, attributeFilter:["aria-checked"] });
    sync();
  });

  var power = page.querySelector(".lighting-power");
  var lightToggles = quick.querySelectorAll("[data-quick-light]");
  var lightStatuses = quick.querySelectorAll("[data-quick-light-status]");
  var quickEffects = quick.querySelectorAll("[data-quick-effect]");
  var color = document.getElementById("lightingColorValue");
  var effects = page.querySelector(".lighting-options");
  function syncLight() {
    var on = power.getAttribute("aria-checked") === "true";
    var effect = effects.querySelector("[data-light-effect][aria-pressed='true']");
    quick.querySelectorAll(".quick-card--light, .quick-card--color, .quick-card--brightness, [data-widget-rgb]").forEach(function (card) {
      card.style.setProperty("--widget-light-color", on ? color.textContent.trim() : "#aeb7c1");
    });
    lightToggles.forEach(function (toggle) { toggle.setAttribute("aria-checked", String(on)); });
    lightStatuses.forEach(function (status) {
      status.textContent = on ? (effect ? effect.textContent : "") : "已关闭";
      status.previousElementSibling.style.backgroundColor = on ? color.textContent : "";
    });
    quickEffects.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.quickEffect === effect?.dataset.lightEffect));
    });
  }
  lightToggles.forEach(function (toggle) { toggle.addEventListener("click", function () { power.click(); }); });
  quickEffects.forEach(function (button) {
    button.addEventListener("click", function () {
      effects.querySelector('[data-light-effect="' + button.dataset.quickEffect + '"]')?.click();
    });
  });
  var lightObserver = new MutationObserver(syncLight);
  lightObserver.observe(power, { attributes:true, attributeFilter:["aria-checked"] });
  lightObserver.observe(effects, { subtree:true, attributes:true, attributeFilter:["aria-pressed"] });
  lightObserver.observe(color, { childList:true, subtree:true, characterData:true });
  syncLight();

  var presets = document.querySelector(".preset-choice-list");
  var changePreset = quick.querySelector(".quick-preset-change");
  var picker = document.querySelector(".quick-preset-picker");
  function syncPreset() {
    var active = presets.querySelector(".preset-choice.is-selected");
    if (!active) return;
    changePreset.closest(".quick-card").dataset.presetTone = active.dataset.presetId;
    var name = active.querySelector("b").textContent;
    var icon = active.querySelector("img").getAttribute("src");
    changePreset.querySelector("span span").textContent = name;
    changePreset.querySelector("img").src = icon;
    changePreset.setAttribute("aria-label", "切换预设，当前：" + name);
  }

  changePreset.addEventListener("click", function () {
    if (picker.matches(":popover-open")) {
      picker.hidePopover();
      return;
    }
    picker.replaceChildren();
    presets.querySelectorAll(".preset-choice").forEach(function (preset) {
      var option = document.createElement("button");
      option.type = "button";
      option.setAttribute("aria-pressed", preset.getAttribute("aria-pressed"));
      var icon = preset.querySelector("img").cloneNode();
      icon.removeAttribute("loading");
      option.append(icon, preset.querySelector("b").textContent);
      option.addEventListener("click", function () {
        preset.click();
        picker.hidePopover();
        changePreset.focus({ preventScroll:true });
      });
      picker.appendChild(option);
    });
    picker.showPopover();
    var anchor = changePreset.getBoundingClientRect();
    var bounds = picker.getBoundingClientRect();
    picker.style.left = Math.max(8, Math.min(anchor.left, innerWidth - bounds.width - 8)) + "px";
    picker.style.top = Math.max(8, anchor.top - bounds.height - 10) + "px";
    picker.querySelector('[aria-pressed="true"], button').focus({ preventScroll:true });
  });
  picker.addEventListener("toggle", function () {
    changePreset.setAttribute("aria-expanded", String(picker.matches(":popover-open")));
  });
  new MutationObserver(syncPreset).observe(presets, { attributes:true, subtree:true, attributeFilter:["aria-pressed"] });
  syncPreset();
}());

(function () {
  var panel = document.querySelector(".quick-settings");
  var cards = Array.from(panel.querySelectorAll(".quick-card"));
  var defaultOrder = ["device-cycle", "volume", "preset", "strip-master", "light"];
  var order = defaultOrder.slice();
  var editor = document.querySelector(".widget-editor");
  var gallery = editor.querySelector(".widget-editor__gallery");
  var categories = editor.querySelector(".widget-editor__categories");
  var done = editor.querySelector("[data-widget-done]");
  var empty = panel.querySelector(".quick-widget-empty");
  var context = document.querySelector(".widget-actions");
  var editAction = context.querySelector("[data-widget-edit]");
  var removeAction = context.querySelector("[data-widget-remove]");
  var detailsAction = context.querySelector("[data-widget-details]");
  var configAction = context.querySelector("[data-widget-config]");
  var optionsPopup = document.querySelector(".widget-card-options");
  var displayOptions = {
    volume: { both:"主音量和麦克风", master:"仅主音量", mic:"仅麦克风" },
    light: { status:"颜色和灯效", color:"仅颜色" },
    devices: { status:"设备名称和状态", names:"仅设备名称" },
    mic: { both:"降噪和监听", noise:"仅 AI 降噪", monitor:"仅监听" },
    "channel-volume": { game:"游戏", cinema:"影视", music:"音乐", chat:"聊天", mic:"麦克风" },
    color: { mixed:"绿、蓝、紫", cool:"青、蓝、紫", warm:"绿、紫、琥珀" },
    "lighting-combo": {
      "brightness-mixed":"开关、常用色与亮度",
      "effect-mixed":"开关、常用色与灯效",
      "brightness-cool":"开关、冷色与亮度",
      "effect-cool":"开关、冷色与灯效",
      "brightness-warm":"开关、暖色与亮度",
      "effect-warm":"开关、暖色与灯效"
    }
  };
  var displayKey = "wanos.quick-card-display";
  var display = {};
  try { display = JSON.parse(localStorage.getItem(displayKey)) || {}; } catch (error) {}
  var activeCategory = "all";
  var contextCard = null;
  var adding = null;
  var storageKey = "wanos.quick-card-order";
  var dragging = null;
  var startingOrder;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var movements = new Map();

  function cardKey(card) {
    if (card.dataset.widgetKey) return card.dataset.widgetKey;
    if (card.matches(".quick-card--volume")) return "volume";
    if (card.matches(".quick-card--light")) return "light";
    if (card.matches(".quick-card--devices")) return "devices";
    return "preset";
  }

  try {
    var saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && new Set(saved).size === saved.length && saved.every(function (key) {
      return cards.some(function (card) { return cardKey(card) === key; });
    })) order = saved;
  } catch (error) {}

  function arrange(animate) {
    var visible = cards.filter(function (card) { return card.offsetWidth > 0; });
    var positions = animate && !reducedMotion.matches ? visible.map(function (card) {
      return card.getBoundingClientRect().left;
    }) : null;
    cards.forEach(function (card) {
      var previous = movements.get(card);
      if (previous) previous.cancel();
      card.style.order = order.indexOf(cardKey(card));
      card.hidden = !order.includes(cardKey(card));
    });
    if (!positions) return;
    visible.forEach(function (card, index) {
      var distance = positions[index] - card.getBoundingClientRect().left;
      if (Math.abs(distance) < 1 || card === dragging) return;
      movements.set(card, card.animate([
        { transform:"translateX(" + distance + "px)" },
        { transform:"translateX(0)" }
      ], { duration:220, easing:"cubic-bezier(.23,1,.32,1)" }));
    });
  }

  var sourceDevices = document.querySelector(".device-panel .device-list");
  var quickDevices = panel.querySelector(".quick-card--devices .quick-device-list");
  var favorites = panel.querySelector(".quick-device-favorites");
  var cycle = panel.querySelector(".quick-device-cycle");
  var summary = cycle.querySelector("[data-device-summary]");
  var deviceDots = cycle.nextElementSibling;
  var allDevices = Array.from(sourceDevices.querySelectorAll("button[data-device]"));
  var pairs = allDevices.flatMap(function (first, index) {
    return allDevices.slice(index + 1).map(function (second) {
      var ids = [first.dataset.device, second.dataset.device].join(",");
      var label = [first, second].map(function (device) { return device.querySelector(".device__name").textContent; }).join(" / ");
      return [ids, label];
    });
  });
  displayOptions["device-favorites"] = Object.fromEntries(pairs);

  function visibleDevices() {
    return allDevices.filter(function (device) { return !device.hidden; });
  }

  function deviceButton(source) {
    var button = source.cloneNode(true);
    button.dataset.quickDevice = source.dataset.device;
    button.removeAttribute("data-device");
    button.querySelector(".device__index").remove();
    button.addEventListener("click", function () { source.click(); });
    return button;
  }

  function syncDevices() {
    var devices = visibleDevices();
    var current = devices.find(function (device) { return device.getAttribute("aria-pressed") === "true"; }) || devices[0];
    var favoriteIds = (display["device-favorites"] || pairs[0]?.[0] || "").split(",");
    var pinned = devices.filter(function (device) { return favoriteIds.includes(device.dataset.device); });
    [[quickDevices, devices], [favorites, pinned.length ? pinned : devices.slice(0, 1)]].forEach(function ([list, sources]) {
      var focused = list.contains(document.activeElement) ? document.activeElement.dataset.quickDevice : null;
      var buttons = sources.map(deviceButton);
      list.replaceChildren(...buttons);
      list.inert = !editor.hidden;
      if (focused) buttons.find(function (button) { return button.dataset.quickDevice === focused; })?.focus({ preventScroll:true });
    });
    if (current) {
      var icon = current.querySelector(".device__icon").cloneNode(true);
      var info = current.querySelector(".device__text").cloneNode(true);
      var meta = document.createElement("span");
      meta.className = "quick-device-cycle__meta";
      meta.appendChild(info.querySelector(".device__status"));
      var connection = current.querySelector(".device__connection");
      var connectionType = connection?.getAttribute("aria-label")?.split("：")[1];
      if (connectionType) {
        var link = document.createElement("span");
        link.className = "quick-device-cycle__link";
        link.append(connection.querySelector("svg").cloneNode(true), connectionType === "2.4G" ? "2.4 GHz" : connectionType);
        meta.appendChild(link);
      }
      info.appendChild(meta);
      summary.replaceChildren(icon, info);
    }
    deviceDots.replaceChildren(...devices.map(function (device) {
      var dot = document.createElement("i");
      dot.classList.toggle("is-current", device === current);
      return dot;
    }));
    var position = devices.indexOf(current) + 1;
    deviceDots.setAttribute("aria-label", devices.length ? "共 " + devices.length + " 台设备，当前第 " + position + " 台" : "无设备");
    cycle.querySelectorAll("[data-device-step]").forEach(function (button) {
      button.disabled = devices.filter(function (device) { return !device.disabled; }).length < 2;
    });
  }

  summary.addEventListener("click", function () { openDetails(cycle.closest(".quick-card")); });
  cycle.querySelectorAll("[data-device-step]").forEach(function (button) {
    button.addEventListener("click", function () {
      var devices = visibleDevices().filter(function (device) { return !device.disabled; });
      var index = devices.findIndex(function (device) { return device.getAttribute("aria-pressed") === "true"; });
      if (devices.length) devices[(index + Number(button.dataset.deviceStep) + devices.length) % devices.length].click();
    });
  });

  new MutationObserver(syncDevices).observe(sourceDevices, {
    subtree:true, childList:true, characterData:true,
    attributes:true, attributeFilter:["hidden", "disabled", "aria-pressed", "aria-label"]
  });
  syncDevices();

  var voiceOptions = Array.from(document.querySelectorAll(".voice-effects [data-voice-id]"));
  var voiceCard = panel.querySelector(".quick-card--voice");
  var voiceTrigger = voiceCard.querySelector(".quick-voice-change");
  var voiceLabels = voiceOptions.map(function (button) {
    return [button.dataset.voiceId, button.lastElementChild.textContent];
  });
  displayOptions.voice = Object.fromEntries(voiceLabels);
  function selectVoice(id) {
    voiceOptions.find(function (button) { return button.dataset.voiceId === id; })?.click();
  }
  function syncVoice() {
    var active = voiceOptions.find(function (button) { return button.getAttribute("aria-pressed") === "true"; });
    if (!active) return;
    var label = active.lastElementChild.textContent;
    voiceTrigger.dataset.voice = active.dataset.voiceId;
    voiceTrigger.querySelector(".quick-voice-icon").replaceChildren(active.querySelector("svg").cloneNode(true));
    voiceTrigger.querySelector("[data-quick-voice-name]").textContent = label;
    voiceTrigger.setAttribute("aria-label", "切换音色，当前：" + label);
  }
  voiceTrigger.addEventListener("click", function () {
    if (optionsPopup.matches(":popover-open")) {
      optionsPopup.hidePopover();
      return;
    }
    configure(voiceCard, voiceTrigger);
  });
  optionsPopup.addEventListener("toggle", function () {
    voiceTrigger.setAttribute("aria-expanded", String(optionsPopup.matches(":popover-open") && optionsPopup.dataset.widget === "voice"));
  });
  var voiceObserver = new MutationObserver(syncVoice);
  voiceOptions.forEach(function (button) { voiceObserver.observe(button, { attributes:true, attributeFilter:["aria-pressed"] }); });
  syncVoice();

  var channelBoard = document.getElementById("routingCards");
  var channel = panel.querySelector(".quick-card--channel");
  var gainSlider = channel.querySelector("[data-quick-channel-gain]");
  var muteButton = channel.querySelector("[data-quick-channel-mute]");
  function selectedChannel() {
    var id = display["channel-volume"] || "game";
    return Array.from(channelBoard.querySelectorAll("[data-channel]")).find(function (card) {
      return card.dataset.channel === id;
    });
  }
  function syncChannel() {
    var source = selectedChannel();
    if (!source) return;
    var value = source.querySelector(".channel-card__gain").getAttribute("aria-valuenow");
    var mute = source.querySelector(".channel-card__mute");
    channel.querySelector("[data-quick-channel-name]").textContent = source.getAttribute("aria-label");
    gainSlider.value = value;
    gainSlider.nextElementSibling.value = value + "%";
    gainSlider.style.setProperty("--quick-fill", value + "%");
    muteButton.setAttribute("aria-label", mute.getAttribute("aria-label"));
    muteButton.setAttribute("aria-pressed", mute.getAttribute("aria-pressed"));
    muteButton.querySelector("use").setAttribute("href", mute.querySelector("use").getAttribute("href"));
  }
  gainSlider.addEventListener("input", function () {
    selectedChannel()?.querySelector(".channel-card__gain").dispatchEvent(new CustomEvent("wanos-channel-gain", { bubbles:true, detail:Number(gainSlider.value) }));
    syncChannel();
  });
  muteButton.addEventListener("click", function () { selectedChannel()?.querySelector(".channel-card__mute").click(); });
  new MutationObserver(syncChannel).observe(channelBoard, {
    subtree:true, childList:true, attributes:true, attributeFilter:["aria-valuenow", "aria-pressed"]
  });
  syncChannel();

  function bindChannelStrip(strip) {
    var id = strip.dataset.stripChannel;
    var range = strip.querySelector("input");
    var dial = strip.querySelector("svg");
    var readout = strip.querySelector("output");
    var meter = strip.querySelector(".quick-channel-strip__meter");
    var fields = Array.from(strip.querySelectorAll("select"));
    var ticks = Array.from({length:41}, function (_, index) {
      var angle = (135 + index * 270 / 40) * Math.PI / 180;
      var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", 32 + Math.cos(angle) * 24);
      line.setAttribute("y1", 32 + Math.sin(angle) * 24);
      line.setAttribute("x2", 32 + Math.cos(angle) * 29);
      line.setAttribute("y2", 32 + Math.sin(angle) * 29);
      dial.appendChild(line);
      return line;
    });
    var cells = Array.from({length:14}, function () {
      var cell = document.createElement("i");
      meter.appendChild(cell);
      return cell;
    });
    function channelAction(field, value) {
      var detail = { id:id, field:field, value:value };
      channelBoard.dispatchEvent(new CustomEvent("wanos-channel-widget", {detail:detail}));
      return detail;
    }
    function sync() {
      var gain = channelBoard.querySelector('[data-channel="' + id + '"] .channel-card__gain');
      if (!gain) return;
      var value = Number(gain.getAttribute("aria-valuenow"));
      range.value = value;
      range.setAttribute("aria-valuetext", value + "%");
      readout.value = value + "%";
      ticks.forEach(function (tick, index) { tick.classList.toggle("is-lit", index < Math.round(value * ticks.length / 100)); });
      cells.forEach(function (cell, index) { cell.classList.toggle("is-lit", index < Math.round(value * cells.length / 100)); });
      if (!fields.length) return;
      var state = channelAction("read");
      fields.forEach(function (select) {
        var field = select.dataset.channelField;
        var choices = field === "preset" ? state.presets : state.devices;
        if (!choices) return;
        var signature = JSON.stringify(choices);
        if (select.dataset.choices !== signature) {
          select.dataset.choices = signature;
          select.replaceChildren(...choices.map(function (item) { return new Option(item.label, item.value); }));
        }
        select.value = state[field] || choices[0]?.value || "";
        select.disabled = !choices.length;
      });
    }
    range.addEventListener("input", function () {
      channelBoard.querySelector('[data-channel="' + id + '"] .channel-card__gain')?.dispatchEvent(
        new CustomEvent("wanos-channel-gain", { bubbles:true, detail:Number(range.value) })
      );
      sync();
    });
    fields.forEach(function (select) {
      select.addEventListener("change", function () { channelAction(select.dataset.channelField, select.value); sync(); });
    });
    new MutationObserver(sync).observe(channelBoard, {
      subtree:true, childList:true, characterData:true,
      attributes:true, attributeFilter:["aria-valuenow", "data-preset-options", "aria-label"]
    });
    sync();
  }
  panel.querySelectorAll("[data-strip-channel]").forEach(bindChannelStrip);

  var colors = Array.from(document.querySelectorAll("[data-lighting-color]"));
  var colorLists = panel.querySelectorAll(".quick-color-options");
  var palettes = { mixed:[0,2,3], cool:[1,2,3], warm:[0,3,4] };
  function syncColors() {
    var current = document.getElementById("lightingColorInput").value;
    panel.querySelectorAll("[data-quick-color]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.quickColor === current));
    });
  }
  function renderColors() {
    colorLists.forEach(function (colorList) {
      var family = colorList.closest("[data-widget-key]").dataset.widgetKey;
      var palette = family === "color" ? display.color : display[family]?.split("-")[1];
      colorList.replaceChildren();
      (palettes[palette] || palettes.mixed).forEach(function (index) {
      var source = colors[index];
      var button = document.createElement("button");
      button.type = "button";
      button.dataset.quickColor = source.dataset.lightingColor;
      button.style.setProperty("--swatch", button.dataset.quickColor);
      button.setAttribute("aria-label", source.getAttribute("aria-label"));
      button.title = source.getAttribute("aria-label");
      button.addEventListener("click", function () { source.click(); syncColors(); });
      colorList.appendChild(button);
      });
    });
    syncColors();
  }
  document.getElementById("lightingColorInput").addEventListener("input", syncColors);
  new MutationObserver(syncColors).observe(document.getElementById("lightingColorValue"), { childList:true, subtree:true, characterData:true });
  renderColors();

  var routeSwitch = document.getElementById("routeSwitch");
  var routeButtons = panel.querySelectorAll("[data-quick-route]");
  function syncRoute() {
    routeButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.quickRoute === document.body.dataset.mode));
    });
  }
  routeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      if (button.dataset.quickRoute !== document.body.dataset.mode) routeSwitch.click();
    });
  });
  syncRoute();

  var updatesPanel = document.querySelector('[data-module-page="updates"]');
  function syncFirmware() {
    panel.querySelectorAll("[data-quick-firmware]").forEach(function (version) {
      var source = updatesPanel.querySelector('[data-firmware="' + version.dataset.quickFirmware + '"] [data-update-version]');
      version.textContent = source?.textContent.trim() || "—";
    });
    panel.querySelector("[data-quick-firmware-device]").textContent =
      document.getElementById("firmwareDeviceName").textContent;
    if (!editor.hidden) {
      gallery.querySelectorAll("[data-quick-firmware]").forEach(function (version) {
        version.textContent = panel.querySelector('[data-quick-firmware="' + version.dataset.quickFirmware + '"]').textContent;
      });
      var previewDevice = gallery.querySelector("[data-quick-firmware-device]");
      if (previewDevice) previewDevice.textContent = panel.querySelector("[data-quick-firmware-device]").textContent;
    }
  }
  new MutationObserver(syncFirmware).observe(updatesPanel, { subtree:true, childList:true, characterData:true });
  syncFirmware();

  function availableCards() {
    return cards.filter(function (card) {
      if (card.matches(".quick-card--light, .quick-card--brightness, .quick-card--color, [data-widget-rgb]")) return document.body.dataset.deviceRgb === "true";
      if (card.matches(".quick-card--channel, .quick-channel-strip")) return document.body.dataset.mode === "host";
      if (card.matches(".quick-card--preset")) return document.body.dataset.mode !== "host";
      return true;
    });
  }

  function refreshEmpty() {
    empty.hidden = !editor.hidden || availableCards().some(function (card) { return !card.hidden; });
  }

  function saveLayout() {
    arrange(false);
    refreshEmpty();
    try { localStorage.setItem(storageKey, JSON.stringify(order)); } catch (error) {}
  }

  function renderGallery() {
    var scrollTop = gallery.scrollTop;
    var available = availableCards();
    var groups = [
      { key:"audio", label:"音频", cards:["volume", "mic", "voice"] },
      { key:"lighting", label:"灯光", cards:["lighting-combo", "lighting-effects", "light", "brightness", "color"] },
      { key:"presets", label:"预设与通道", cards:["preset", "strip-master", "strip-game", "strip-cinema", "strip-music", "channel-volume"] },
      { key:"devices", label:"设备", cards:["device-cycle", "devices", "device-favorites", "route"] },
      { key:"updates", label:"更新", cards:["updates", "update-headset", "update-receiver", "update-maintenance"] }
    ].map(function (group) {
      group.items = group.cards.map(function (key) {
        return available.find(function (card) { return cardKey(card) === key; });
      }).filter(Boolean);
      return group;
    }).filter(function (group) { return group.items.length; });
    if (!groups.some(function (group) { return group.key === activeCategory; })) activeCategory = "all";
    categories.replaceChildren();
    gallery.replaceChildren();
    [{ key:"all", label:"全部" }].concat(groups).forEach(function (category) {
      var tab = document.createElement("button");
      tab.type = "button";
      tab.textContent = category.label;
      tab.setAttribute("aria-pressed", String(category.key === activeCategory));
      tab.addEventListener("click", function () {
        activeCategory = category.key;
        gallery.scrollTop = 0;
        renderGallery();
        categories.querySelector('[aria-pressed="true"]').focus();
      });
      categories.appendChild(tab);
    });
    var visibleGroups = groups.filter(function (group) {
      return activeCategory === "all" || group.key === activeCategory;
    });
    visibleGroups.flatMap(function (group) { return group.items; }).forEach(function (card) {
      var key = cardKey(card);
      var label = card.getAttribute("aria-label");
      var item = document.createElement("div");
      item.className = "widget-gallery-item";
      var preview = card.cloneNode(true);
      preview.hidden = false;
      preview.draggable = false;
      preview.style.removeProperty("order");
      preview.classList.remove("host-entry", "embedded-entry", "is-reordering");
      preview.querySelectorAll(".quick-widget-remove,.quick-widget-config").forEach(function (el) { el.remove(); });
      preview.querySelectorAll("select").forEach(function (select, index) {
        select.value = card.querySelectorAll("select")[index].value;
      });
      preview.inert = true;
      preview.setAttribute("aria-hidden", "true");
      item.appendChild(preview);
      var caption = document.createElement("div");
      caption.className = "widget-gallery-item__caption";
      var name = document.createElement("span");
      name.textContent = label;
      caption.appendChild(name);
      item.appendChild(caption);
      var installed = order.includes(key);
      if (!installed) {
        var add = document.createElement("button");
        add.type = "button";
        add.className = "widget-gallery-item__add";
        add.textContent = "+";
        add.setAttribute("aria-label", "添加" + label);
        add.addEventListener("click", function () { addWidget(key, order.length); });
        caption.appendChild(add);
        item.draggable = true;
      }
      item.addEventListener("dragstart", function (event) {
        adding = key;
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData("text/plain", key);
      });
      item.addEventListener("dragend", function () { adding = null; });
      gallery.appendChild(item);
    });
    gallery.scrollTop = scrollTop;
  }

  function addWidget(key, index) {
    adding = null;
    if (order.includes(key)) return;
    order.splice(index, 0, key);
    saveLayout();
    cards.find(function (card) { return cardKey(card) === key && card.offsetWidth; })?.scrollIntoView({ block:"nearest", inline:"nearest" });
    renderGallery();
    done.focus({ preventScroll:true });
  }

  function removeWidget(card) {
    if (!card) return;
    order = order.filter(function (key) { return key !== cardKey(card); });
    saveLayout();
    if (!editor.hidden) {
      renderGallery();
      done.focus({ preventScroll:true });
    } else if (!empty.hidden) {
      empty.focus();
    }
  }

  function openDetails(card) {
    var key = cardKey(card);
    if (key === "route") return;
    var host = document.body.dataset.mode === "host";
    var target = card.matches(".quick-card--updates") ? "updates" : key === "preset" ? (host ? "channel" : "presets") :
      (key === "channel-volume" || card.hasAttribute("data-strip-channel")) ? "channel" :
      (key === "light" || key === "brightness" || key === "color" || card.hasAttribute("data-widget-rgb")) ? "lighting" : (host ? "host-audio" : "audio");
    if (!editor.hidden) setEditing(false);
    document.querySelector('.dock [data-module-target="' + target + '"]')?.click();
  }

  function canConfigure(card) {
    return card && (displayOptions[cardKey(card)] || card.matches(".quick-card--preset.embedded-entry"));
  }

  function configure(card, trigger) {
    if (card.matches(".quick-card--preset.embedded-entry")) {
      card.querySelector(".quick-preset-change").click();
      return;
    }
    var key = cardKey(card);
    var choices = Object.entries(displayOptions[key]);
    optionsPopup.replaceChildren();
    optionsPopup.dataset.widget = key;
    optionsPopup.setAttribute("aria-label", key === "voice" ? "切换音色" : "编辑此小组件");
    choices.forEach(function ([value, label]) {
      var option = document.createElement("button");
      option.type = "button";
      if (key === "voice") {
        var icon = voiceOptions.find(function (button) { return button.dataset.voiceId === value; }).querySelector("svg");
        option.append(icon.cloneNode(true), label);
      } else {
        option.textContent = label;
      }
      option.setAttribute("aria-pressed", String(value === (key === "voice" ? voiceTrigger.dataset.voice : display[key] || choices[0][0])));
      option.addEventListener("click", function () {
        if (key !== "voice") {
          display[key] = value;
          card.dataset.display = value;
        }
        if (key === "voice") selectVoice(value);
        if (key === "channel-volume") syncChannel();
        if (key === "color" || key === "lighting-combo") renderColors();
        if (key === "device-favorites") syncDevices();
        try { localStorage.setItem(displayKey, JSON.stringify(display)); } catch (error) {}
        if (!editor.hidden) renderGallery();
        optionsPopup.hidePopover();
        if (trigger?.offsetWidth) trigger.focus({ preventScroll:true });
      });
      optionsPopup.appendChild(option);
    });
    optionsPopup.showPopover();
    var rect = card.getBoundingClientRect();
    var popup = optionsPopup.getBoundingClientRect();
    optionsPopup.style.left = Math.max(8, Math.min(rect.left, innerWidth - popup.width - 8)) + "px";
    optionsPopup.style.top = Math.max(8, rect.top - popup.height - 10) + "px";
    optionsPopup.querySelector('[aria-pressed="true"]')?.focus({ preventScroll:true });
  }

  function setEditing(editing) {
    var picker = document.querySelector(".quick-preset-picker");
    if (!editing && picker.matches(":popover-open")) picker.hidePopover();
    if (!editing && optionsPopup.matches(":popover-open")) optionsPopup.hidePopover();
    editor.hidden = !editing;
    panel.classList.toggle("is-editing", editing);
    quickDevices.inert = editing;
    favorites.inert = editing;
    cycle.inert = editing;
    colorLists.forEach(function (list) { list.inert = editing; });
    cards.forEach(function (card) {
      card.querySelectorAll("input, select, [data-module-target], [data-quick-light], [data-quick-mic], [data-quick-channel-mute], [data-quick-effect], [data-quick-route]").forEach(function (control) {
        control.inert = editing;
      });
    });
    refreshEmpty();
    if (editing) {
      renderGallery();
      done.focus({ preventScroll:true });
    } else if (!empty.hidden) {
      empty.focus();
    } else {
      panel.querySelector(".quick-card:not([hidden]) button:not(.quick-widget-remove)")?.focus({ preventScroll:true });
    }
  }

  function openContext(event, card) {
    event.preventDefault();
    contextCard = card;
    removeAction.hidden = !card;
    detailsAction.hidden = !card || cardKey(card) === "route";
    configAction.hidden = !canConfigure(card);
    if (context.matches(":popover-open")) context.hidePopover();
    context.showPopover();
    var bounds = context.getBoundingClientRect();
    context.style.left = Math.max(8, Math.min(event.clientX, innerWidth - bounds.width - 8)) + "px";
    context.style.top = Math.max(8, Math.min(event.clientY, innerHeight - bounds.height - 8)) + "px";
    editAction.focus({ preventScroll:true });
  }

  panel.addEventListener("contextmenu", function (event) {
    openContext(event, event.target.closest(".quick-card"));
  });
  document.querySelector("main").addEventListener("contextmenu", function (event) {
    if (event.defaultPrevented || document.body.dataset.debugStyle !== "2" || !editor.hidden ||
        !event.target.matches("main")) return;
    openContext(event, null);
  });
  detailsAction.addEventListener("click", function () { context.hidePopover(); openDetails(contextCard); });
  configAction.addEventListener("click", function () { context.hidePopover(); configure(contextCard); });
  editAction.addEventListener("click", function () { context.hidePopover(); setEditing(true); });
  removeAction.addEventListener("click", function () { context.hidePopover(); removeWidget(contextCard); });
  empty.addEventListener("click", function () { setEditing(true); });
  done.addEventListener("click", function () { setEditing(false); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !editor.hidden && !document.querySelector(".widget-context:popover-open")) setEditing(false);
  });
  new MutationObserver(function () {
    syncRoute();
    if (document.body.dataset.debugStyle !== "2" && !editor.hidden) setEditing(false);
    if (!editor.hidden) renderGallery();
    refreshEmpty();
  }).observe(document.body, { attributes:true, attributeFilter:["data-mode", "data-device-rgb", "data-debug-style"] });

  cards.forEach(function (card) {
    card.draggable = true;
    var label = card.getAttribute("aria-label");
    var view = cardKey(card) === "voice" ? null : display[cardKey(card)];
    if (view) card.dataset.display = view;
    card.addEventListener("click", function (event) {
      if (!editor.hidden || event.target.closest("button, input, select, label")) return;
      openDetails(card);
    });
    if (canConfigure(card)) {
      var edit = document.createElement("button");
      edit.type = "button";
      edit.className = "quick-widget-config";
      edit.textContent = "⋯";
      edit.setAttribute("aria-label", "编辑" + label + "小组件");
      edit.addEventListener("click", function () { configure(card, edit); });
      card.appendChild(edit);
    }
    card.addEventListener("pointerdown", function (event) {
      card.draggable = !event.target.closest("button, input, select");
    });
    card.addEventListener("dragstart", function (event) {
      if (event.target !== card) {
        event.preventDefault();
        return;
      }
      dragging = card;
      startingOrder = order.slice();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", cardKey(card));
      event.dataTransfer.setDragImage(card, 24, 16);
      card.classList.add("is-reordering");
    });
    card.addEventListener("dragend", function () {
      card.classList.remove("is-reordering");
      dragging = null;
      if (startingOrder) {
        order = startingOrder;
        startingOrder = null;
        arrange(true);
      }
    });
    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "quick-widget-remove";
    remove.textContent = "−";
    remove.setAttribute("aria-label", "移除" + card.getAttribute("aria-label"));
    remove.addEventListener("click", function () { removeWidget(card); });
    card.appendChild(remove);
  });
  panel.addEventListener("dragover", function (event) {
    if (adding) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      return;
    }
    if (!dragging) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    var x = event.clientX - panel.getBoundingClientRect().left + panel.scrollLeft;
    var source = order.indexOf(cardKey(dragging));
    var target = cards.find(function (card) {
      return card !== dragging && card.offsetWidth &&
        x >= card.offsetLeft && x <= card.offsetLeft + card.offsetWidth;
    });
    if (!target) return;
    var targetIndex = order.indexOf(cardKey(target));
    var midpoint = target.offsetLeft + target.offsetWidth / 2;
    if (source < targetIndex ? x < midpoint : x > midpoint) return;
    order.splice(targetIndex, 0, order.splice(source, 1)[0]);
    arrange(true);
  });
  panel.addEventListener("drop", function (event) {
    if (adding) {
      event.preventDefault();
      var next = availableCards().filter(function (card) { return card.offsetWidth; }).sort(function (a, b) {
        return a.offsetLeft - b.offsetLeft;
      }).find(function (card) {
        var rect = card.getBoundingClientRect();
        return event.clientX < rect.left + rect.width / 2;
      });
      addWidget(adding, next ? order.indexOf(cardKey(next)) : order.length);
      return;
    }
    if (!dragging) return;
    event.preventDefault();
    startingOrder = null;
    try { localStorage.setItem(storageKey, JSON.stringify(order)); } catch (error) {}
  });
  arrange(false);
  refreshEmpty();
}());
