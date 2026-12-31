(function () {
  "use strict";

  var holder = document.getElementById("routingCards");
  if (!holder) return;

  var channelTabs = Array.prototype.slice.call(document.querySelectorAll("[data-channel-view]"));
  var gamePresetDetail = document.getElementById("gamePresetDetail");
  var gamePresetOptions = document.getElementById("gamePresetOptions");
  var profileChannels = ["game", "cinema", "music", "chat", "mic"];
  function dismissPopup(popup) {
    if (!popup || !popup.isConnected || popup.classList.contains("is-closing")) return;
    popup.classList.add("is-closing");
    popup.setAttribute("aria-hidden", "true");
    popup.inert = true;
    var remove = function () {
      if (popup.isConnected && popup.classList.contains("is-closing")) popup.remove();
    };
    popup.addEventListener("transitionend", function onExit(event) {
      if (event.propertyName !== "opacity") return;
      popup.removeEventListener("transitionend", onExit);
      remove();
    });
    window.setTimeout(remove, 220);
  }
  function setPresetMenuOpen(panel, trigger, open) {
    if (!panel) return;
    var menuTrigger = trigger || panel.parentElement.querySelector("[data-preset-menu]");
    if (open) {
      panel.classList.remove("is-closing");
      panel.hidden = false;
      var room = gamePresetOptions.getBoundingClientRect();
      var row = panel.parentElement.getBoundingClientRect();
      var needed = panel.offsetHeight + 8;
      var above = row.top - room.top;
      var below = room.bottom - row.bottom;
      var upwards = below < needed && above > below;
      panel.classList.toggle("opens-up", upwards);
      if (Math.max(above, below) < needed) {
        gamePresetOptions.scrollTop += upwards ? above - needed : needed - below;
      }
      panel.inert = false;
      panel.setAttribute("aria-hidden", "false");
      if (menuTrigger) menuTrigger.setAttribute("aria-expanded", "true");
      return;
    }
    if (menuTrigger) menuTrigger.setAttribute("aria-expanded", "false");
    if (panel.hidden) return;
    panel.classList.add("is-closing");
    panel.inert = true;
    panel.setAttribute("aria-hidden", "true");
    window.setTimeout(function () {
      if (!panel.isConnected || !panel.classList.contains("is-closing")) return;
      panel.hidden = true;
      panel.classList.remove("is-closing");
    }, 180);
  }
  function closePresetMenus(except) {
    if (!gamePresetOptions) return;
    gamePresetOptions.querySelectorAll("[data-preset-menu-panel]").forEach(function (panel) {
      if (panel !== except) setPresetMenuOpen(panel, null, false);
    });
  }
  function setChannelView(view) {
    if (!channelTabs.some(function (tab) { return tab.getAttribute("data-channel-view") === view; })) return;
    holder.setAttribute("data-channel-view-current", view);
    var showProfiles = profileChannels.indexOf(view) !== -1;
    holder.hidden = showProfiles;
    if (gamePresetDetail) gamePresetDetail.hidden = !showProfiles;
    channelTabs.forEach(function (tab) {
      var active = tab.getAttribute("data-channel-view") === view;
      if (!tab.id) tab.id = "channelTab" + tab.getAttribute("data-channel-view").replace(/(^|-)([a-z])/g, function (_, dash, letter) { return letter.toUpperCase(); });
      tab.classList.toggle("is-current", active);
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
      if (active) {
        holder.setAttribute("aria-labelledby", tab.id);
        if (gamePresetDetail) gamePresetDetail.setAttribute("aria-labelledby", tab.id);
      }
    });
    if (showProfiles && typeof channels !== "undefined") {
      gamePresetDetail.scrollTop = 0;
      gamePresetOptions.scrollTop = 0;
      renderChannelPresetOptions(view);
      var profileChannel = channels.find(function (channel) { return channel.id === view; });
      if (profileChannel) window.dispatchEvent(new CustomEvent("wanos-channel-preset-change", { detail: { channelId: view, preset: profileChannel.currentPreset } }));
    }
  }
  channelTabs.forEach(function (tab) {
    tab.addEventListener("click", function () { setChannelView(tab.getAttribute("data-channel-view")); });
    tab.addEventListener("keydown", function (event) {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      var index = channelTabs.indexOf(tab);
      if (event.key === "Home") index = 0;
      else if (event.key === "End") index = channelTabs.length - 1;
      else index = (index + (event.key === "ArrowRight" ? 1 : -1) + channelTabs.length) % channelTabs.length;
      channelTabs[index].focus();
      setChannelView(channelTabs[index].getAttribute("data-channel-view"));
    });
  });
  setChannelView(holder.getAttribute("data-channel-view-current") || "synthesizer");

  var countEl = document.getElementById("routingCount");
  var channelCount = 0;

  var channels = [
    {
      id: "master",
      label: "主控",
      desc: "影响全部应用",
      value: 80,
      icon: "i-sliders",
      code: "master",
      level: 7,
      master: true,
      apps: [
        { id: "counter-strike-2", name: "Counter-Strike 2", color: "#c7ee56" },
        { id: "valorant", name: "Valorant", color: "#ff7a72" },
        { id: "discord", name: "Discord", color: "#8f9df1" },
        { id: "steam", name: "Steam", color: "#77a9d8" },
        { id: "spotify", name: "Spotify", color: "#75d58a" },
        { id: "chrome", name: "Chrome", color: "#e9b85b" },
        { id: "edge", name: "Edge", color: "#56c8c3" },
        { id: "apex-legends", name: "Apex Legends", color: "#ed716c" }
      ]
    },
    {
      id: "game",
      label: "游戏",
      desc: "游戏类应用",
      value: 75,
      icon: "i-game",
      code: "game",
      level: 4,
      presets: ["FPS 射击", "MOBA 竞技", "RPG 角色", "赛车竞速", "恐怖惊悚", "语音清晰", "平直"],
      presetDetails: [
        { name: "FPS 射击", description: "突出脚步声与枪声方位" },
        { name: "MOBA 竞技", description: "清晰技能音与团队语音" },
        { name: "RPG 角色", description: "强化环境氛围与配乐" },
        { name: "赛车竞速", description: "强化引擎低频与轮胎细节" },
        { name: "恐怖惊悚", description: "增强环境细节与突发音效" },
        { name: "语音清晰", description: "人声中频突出" },
        { name: "平直", description: "原始信号无调整" }
      ]
    },
    {
      id: "cinema",
      label: "影视",
      desc: "电影 / 流媒体",
      value: 70,
      icon: "i-film",
      code: "cinema",
      level: 10,
      note: "可从其他通道拖入应用",
      presets: ["平直", "影院环绕", "夜间观影", "对白增强", "IMAX 巨幕", "纪录片"],
      presetDetails: [
        { name: "平直", description: "原始信号无调整" }, { name: "影院环绕", description: "电影爆发感与对白清晰" }, { name: "夜间观影", description: "压缩动态，避免低音扰邻" }, { name: "对白增强", description: "突出人声台词，削弱杂音" }, { name: "IMAX 巨幕", description: "极致低频冲击与通透高频" }, { name: "纪录片", description: "自然平衡，解说与环境兼顾" }
      ]
    },
    {
      id: "music",
      label: "音乐",
      desc: "音乐 / 播客",
      value: 70,
      icon: "i-music",
      code: "music",
      level: 6,
      note: "可从其他通道拖入应用",
      presets: ["平直", "流行", "摇滚", "古典", "爵士", "电子", "人声原音"],
      presetDetails: [
        { name: "平直", description: "原始信号无调整" }, { name: "流行", description: "人声明亮、节奏感强" }, { name: "摇滚", description: "强化低频鼓点与吉他失真" }, { name: "古典", description: "宽广的动态与自然弦乐" }, { name: "爵士", description: "温润中频与细腻铜管" }, { name: "电子", description: "强化低音节拍与合成器" }, { name: "人声原音", description: "人声中频凸出、伴奏收敛" }
      ]
    },
    {
      id: "chat",
      label: "聊天",
      desc: "Discord / 通话",
      value: 70,
      icon: "i-chat",
      code: "chat",
      level: 1,
      note: "可从其他通道拖入应用",
      presets: ["平直", "团队语音", "语音清晰", "降噪通话"],
      presetDetails: [
        { name: "平直", description: "原始信号无调整" }, { name: "团队语音", description: "突出队友语音与游戏提示" }, { name: "语音清晰", description: "人声靠前，细节更清楚" }, { name: "降噪通话", description: "收敛背景噪声与环境声" }
      ]
    },
    {
      id: "mic",
      label: "麦克风",
      desc: "语音通讯",
      value: 70,
      icon: "i-mic",
      code: "mic",
      level: 10,
      presets: ["平直", "人声增强", "环境降噪", "直播收音"],
      presetDetails: [
        { name: "平直", description: "原始信号无调整" }, { name: "人声增强", description: "提升人声清晰度与厚度" }, { name: "环境降噪", description: "降低风扇与房间底噪" }, { name: "直播收音", description: "适合直播与录制场景" }
      ]
    }
  ];

  var customPresetStorageKey = "wanos.channel-custom-presets.v1";
  var customPresetsByChannel = {};
  try {
    var savedCustomPresets = JSON.parse(localStorage.getItem(customPresetStorageKey) || "null");
    if (savedCustomPresets && typeof savedCustomPresets === "object") customPresetsByChannel = savedCustomPresets;
  } catch (error) {}
  channels.forEach(function (channel) {
    if (!Array.isArray(channel.presets)) return;
    var saved = Array.isArray(customPresetsByChannel[channel.id]) ? customPresetsByChannel[channel.id] : [];
    channel.presetDetails = channel.presetDetails || [];
    saved.forEach(function (item) {
      if (!item || typeof item.name !== "string") return;
      var name = item.name.trim();
      if (!name || channel.presets.indexOf(name) !== -1) return;
      channel.presets.push(name);
      channel.presetDetails.push({ custom: true, name: name, description: typeof item.description === "string" ? item.description : "自定义此方案的音效参数" });
    });
    customPresetsByChannel[channel.id] = saved;
  });

  var presetStorageKey = "wanos.channel-presets.v1";
  var deviceStorageKey = "wanos.channel-devices.v2";
  var outputDevices = [];
  var defaultInput = { deviceId: "default", label: "默认麦克风", kind: "audioinput" };
  var previewInputs = [
    { deviceId: "mock-input-built-in", label: "内置麦克风", kind: "audioinput" },
    { deviceId: "mock-input-usb", label: "USB 麦克风", kind: "audioinput" },
    { deviceId: "mock-input-headset", label: "耳麦麦克风", kind: "audioinput" }
  ];
  var inputDevices = [defaultInput].concat(previewInputs);
  function deviceType(channel) { return channel.id === "mic" ? "输入设备" : "输出设备"; }
  function devicesFor(channel) { return channel.id === "mic" ? inputDevices : outputDevices; }
  var mockOutputDevices = [
    { deviceId: "mock-output-realtek-speakers", label: "扬声器 (Realtek(R) Audio)" },
    { deviceId: "mock-output-realtek-headphones", label: "耳机 (Realtek(R) Audio)" },
    { deviceId: "mock-output-display", label: "显示器扬声器 (NVIDIA High Definition Audio)" }
  ];
  var deviceReadState = "loading";
  channels.forEach(function (channel) { channel.currentDevice = null; });
  try {
    var savedDevices = JSON.parse(localStorage.getItem(deviceStorageKey) || "null");
    if (savedDevices && typeof savedDevices === "object") {
      channels.forEach(function (channel) {
        if (channel.master) return;
        var savedDevice = savedDevices[channel.id];
        if (savedDevice && typeof savedDevice.deviceId === "string" && typeof savedDevice.label === "string") channel.currentDevice = channel.id === "mic" && savedDevice.kind !== "audioinput" ? defaultInput : savedDevice;
      });
    }
  } catch (error) {}

  function escapeMarkup(value) {
    return String(value || "").replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function deviceIcon(device) {
    if (device && device.kind === "audioinput") return "i-mic";
    return device && /headphone|headset|耳机|耳麦/i.test(device.label) ? "i-headphones" : "i-speaker";
  }

  function saveDevices() {
    var saved = {};
    channels.forEach(function (channel) { if (!channel.master) saved[channel.id] = channel.currentDevice; });
    try { localStorage.setItem(deviceStorageKey, JSON.stringify(saved)); } catch (error) {}
  }

  function selectDevice(channelId, device) {
    var channel = channels.find(function (item) { return item.id === channelId; });
    if (!channel || channel.master || !device || !device.deviceId) return;
    channel.currentDevice = { deviceId: device.deviceId, label: device.label, kind: device.kind };
    var card = holder.querySelector('[data-channel="' + channelId + '"]');
    var nameEl = card && card.querySelector(".channel-device__name");
    var button = card && card.querySelector(".channel-device__current");
    if (nameEl) nameEl.textContent = device.label;
    if (button) {
      button.setAttribute("aria-label", channel.label + deviceType(channel) + "：" + device.label + "，打开设备列表");
      var icon = button.querySelector("use");
      if (icon) icon.setAttribute("href", "#" + deviceIcon(device));
    }
    saveDevices();
    window.dispatchEvent(new CustomEvent("wanos-channel-device-change", { detail: { channelId: channelId, deviceId: device.deviceId, device: device.label } }));
  }

  function updateDeviceButtons() {
    channels.forEach(function (channel) {
      var card = holder.querySelector('[data-channel="' + channel.id + '"]');
      var button = card && card.querySelector(".channel-device__current");
      var nameEl = card && card.querySelector(".channel-device__name");
      if (!button || !nameEl || channel.master) return;
      var current = channel.currentDevice;
      nameEl.textContent = current ? current.label : (deviceReadState === "loading" ? "正在读取设备…" : "未发现" + deviceType(channel));
      button.setAttribute("aria-label", channel.label + deviceType(channel) + "：" + nameEl.textContent + "，打开设备列表");
      var icon = button.querySelector("use");
      if (icon) icon.setAttribute("href", "#" + (current ? deviceIcon(current) : channel.id === "mic" ? "i-mic" : "i-speaker"));
    });
  }

  function refreshOutputDevices() {
    var mediaDevices = navigator.mediaDevices;
    if (!mediaDevices || typeof mediaDevices.enumerateDevices !== "function") {
      outputDevices = mockOutputDevices.slice();
      deviceReadState = "ready";
      channels.forEach(function (channel) {
        if (!channel.master && !channel.currentDevice) channel.currentDevice = devicesFor(channel)[0];
      });
      saveDevices();
      updateDeviceButtons();
      return Promise.resolve(outputDevices);
    }
    deviceReadState = "loading";
    updateDeviceButtons();
    return mediaDevices.enumerateDevices().then(function (devices) {
      outputDevices = devices.filter(function (device) { return device.kind === "audiooutput" && device.deviceId; }).map(function (device, index) {
        var label = (device.label || "").trim();
        if (!label) label = device.deviceId === "default" ? "默认输出设备" : "音频输出设备 " + (index + 1);
        return { deviceId: device.deviceId, label: label };
      });
      inputDevices = devices.filter(function (device) {
        return device.kind === "audioinput" && device.deviceId;
      }).map(function (device, index) {
        return {
          deviceId: device.deviceId, kind: "audioinput",
          label: (device.label || "").trim() || (device.deviceId === "default" ? "默认麦克风" : "麦克风 " + (index + 1))
        };
      });
      if (!inputDevices.some(function (device) { return device.deviceId !== "default"; })) {
        inputDevices = [defaultInput].concat(previewInputs);
      }
      if (!outputDevices.length) outputDevices = mockOutputDevices.slice();
      deviceReadState = outputDevices.length ? "ready" : "empty";
      var assignedDefault = false;
      channels.forEach(function (channel) {
        if (channel.master) return;
        if (!channel.currentDevice && outputDevices.length) {
          channel.currentDevice = devicesFor(channel)[0];
          assignedDefault = true;
          return;
        }
        if (!channel.currentDevice) return;
        var refreshed = devicesFor(channel).find(function (device) { return device.deviceId === channel.currentDevice.deviceId; });
        if (refreshed) channel.currentDevice = refreshed;
        else if (channel.id === "mic") { channel.currentDevice = inputDevices[0]; assignedDefault = true; }
      });
      if (assignedDefault) saveDevices();
      updateDeviceButtons();
      return outputDevices;
    }).catch(function () {
      outputDevices = mockOutputDevices.slice();
      deviceReadState = "error";
      var mic = channels.find(function (channel) { return channel.id === "mic"; });
      if (!mic.currentDevice) mic.currentDevice = defaultInput;
      updateDeviceButtons();
      return outputDevices;
    });
  }

  channels.forEach(function (channel) {
    if (channel.presets) channel.currentPreset = channel.presets[0];
  });
  try {
    var savedPresets = JSON.parse(localStorage.getItem(presetStorageKey) || "null");
    if (savedPresets && typeof savedPresets === "object") {
      channels.forEach(function (channel) {
        if (channel.presets && channel.presets.indexOf(savedPresets[channel.id]) !== -1) channel.currentPreset = savedPresets[channel.id];
      });
    }
  } catch (error) {}

  function savePresets() {
    var saved = {};
    channels.forEach(function (channel) { if (channel.presets) saved[channel.id] = channel.currentPreset; });
    try { localStorage.setItem(presetStorageKey, JSON.stringify(saved)); } catch (error) {}
  }

  function saveCustomPresets() {
    try { localStorage.setItem(customPresetStorageKey, JSON.stringify(customPresetsByChannel)); } catch (error) {}
  }

  function selectPreset(channelId, presetName, copyFromPreset) {
    var channel = channels.find(function (item) { return item.id === channelId; });
    if (!channel || !channel.presets || channel.presets.indexOf(presetName) === -1) return;
    channel.currentPreset = presetName;
    var card = holder.querySelector('[data-channel="' + channelId + '"]');
    var nameEl = card && card.querySelector(".channel-preset__name");
    var presetButton = card && card.querySelector(".channel-preset__current");
    var presetWrap = card && card.querySelector(".channel-preset");
    if (nameEl) nameEl.textContent = presetName;
    var icon = presetButton && presetButton.querySelector(".channel-preset__emblem use");
    if (icon) icon.setAttribute("href", "#" + presetIcon(channel));
    if (presetButton) presetButton.setAttribute("aria-label", channel.label + "预设：" + presetName + "，打开选择列表");
    if (presetWrap) presetWrap.setAttribute("data-preset-options", channel.presets.map(encodeURIComponent).join("|"));
    savePresets();
    if (profileChannels.indexOf(channelId) !== -1) renderChannelPresetOptions(channelId);
    if (profileChannels.indexOf(channelId) !== -1) window.dispatchEvent(new CustomEvent("wanos-channel-preset-change", { detail: { channelId: channelId, preset: presetName, copyFromPreset: copyFromPreset || "" } }));
  }

  function segments(value) {
    var lit = Math.round(value / 100 * 14);
    var html = "";
    for (var i = 0; i < 14; i++) {
      html += '<i' + (i < lit ? ' class="is-on"' : '') + '></i>';
    }
    return html;
  }

  var appCatalog = channels.reduce(function (all, channel) {
    return all.concat(channel.apps || []);
  }, []);
  var appAssignments = {};
  appCatalog.forEach(function (app) { appAssignments[app.id] = "master"; });
  try {
    var savedAssignments = JSON.parse(localStorage.getItem("wanos.channel-app-assignments") || "null");
    if (savedAssignments && typeof savedAssignments === "object") {
      appCatalog.forEach(function (app) {
        var target = savedAssignments[app.id];
        if (channels.some(function (channel) { return channel.id === target; })) appAssignments[app.id] = target;
      });
    }
  } catch (error) {}

  function renderApps() {
    channels.forEach(function (channel) {
      var card = holder.querySelector('[data-channel="' + channel.id + '"]');
      if (!card) return;
      var zone = card.querySelector(".channel-card__apps-dropzone");
      var list = zone.querySelector(".channel-card__app-list");
      var emptyNote = zone.querySelector(".channel-card__apps-note");
      var assigned = appCatalog.filter(function (app) { return appAssignments[app.id] === channel.id; });
      list.innerHTML = assigned.map(function (app) {
        return '<span class="channel-card__app" draggable="true" data-app-id="' + app.id + '" title="拖动到其他通道">' +
          '<i style="--app-color:' + app.color + '"></i>' + app.name + '</span>';
      }).join("");
      zone.classList.toggle("is-empty", assigned.length === 0);
      emptyNote.textContent = channel.master ? "所有应用默认走主控" : "可从其他通道拖入应用";
    });
  }

  function appsMarkup() {
    return '<div class="channel-card__apps-dropzone is-empty" data-app-dropzone="true">' +
      '<span class="channel-card__apps-note">可从其他通道拖入应用</span>' +
      '<div class="channel-card__app-list"></div>' +
    '</div>';
  }

  function presetIcon(channel) {
    var detail = (channel.presetDetails || []).find(function(item) { return item.name === channel.currentPreset; });
    if (detail && detail.custom) return "i-sliders";
    return { game: "i-game", cinema: "i-film", music: "i-music", chat: "i-chat", mic: "i-mic" }[channel.id] || "i-wave";
  }
  function presetMarkup(channel) {
    if (!channel.presets) return '<div class="channel-card__presets is-placeholder"><span class="channel-preset__label">预设</span></div>';
    var selected = channel.currentPreset || channel.presets[0];
    return '<div class="channel-card__presets">' +
      '<div class="channel-preset" data-preset-options="' + channel.presets.map(encodeURIComponent).join("|") + '">' +
        '<button class="channel-preset__current" type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="' + channel.label + '预设：' + selected + '，打开选择列表">' +
          '<span class="channel-preset__emblem"><svg aria-hidden="true"><use href="#' + presetIcon(channel) + '"/></svg></span><span class="channel-preset__copy"><span class="channel-preset__name">' + escapeMarkup(selected) + '</span></span><svg class="channel-preset__chevron" aria-hidden="true"><use href="#i-chevron-down"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>';
  }

  function deviceMarkup(channel) {
    if (channel.master) return '<div class="channel-device is-static"><span class="channel-device__label">设备</span></div>';
    var selected = channel.currentDevice;
    var label = selected ? selected.label : "正在读取设备…";
    return '<div class="channel-device">' +
      '<button class="channel-device__current" type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="' + channel.label + deviceType(channel) + '：' + escapeMarkup(label) + '，打开设备列表">' +
        '<svg aria-hidden="true"><use href="#' + (selected ? deviceIcon(selected) : channel.id === "mic" ? "i-mic" : "i-speaker") + '"/></svg><span class="channel-device__name">' + escapeMarkup(label) + '</span><svg class="channel-device__chevron" aria-hidden="true"><use href="#i-chevron-down"/></svg>' +
      '</button>' +
    '</div>';
  }

  function cardMarkup(channel) {
    return [
      '<article class="channel-card' + (channel.master ? ' is-master' : '') + '" role="listitem" data-channel="' + channel.id + '" aria-label="' + channel.label + '通道">',
        '<header class="channel-card__head">',
          '<div class="channel-card__title"><b>' + channel.label + '</b></div>',
          '<div class="channel-card__tools">',
            (channel.master ? '' : '<button class="channel-card__tool channel-card__settings" type="button" title="打开' + channel.label + '分页" aria-label="打开' + channel.label + '分页"><svg aria-hidden="true"><use href="#i-sliders"/></svg></button>'),
            '<button class="channel-card__tool channel-card__mute" type="button" aria-pressed="false" aria-label="静音' + channel.label + '通道"><svg aria-hidden="true"><use href="#i-speaker"/></svg></button>',
          '</div>',
        '</header>',
        presetMarkup(channel),
        '<div class="channel-card__gain" style="--gain-arc:' + channel.value * 2.7 + 'deg" role="slider" tabindex="0" aria-label="' + channel.label + '通道增益" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + channel.value + '" aria-valuetext="' + channel.value + '%" title="按住数字上下拖动调节增益">',
          '<b class="channel-card__value">' + channel.value + '</b><small class="channel-card__unit">%</small>',
          '<span class="channel-card__drag" aria-hidden="true"><svg aria-hidden="true"><use href="#i-drag"/></svg></span>',
        '</div>',
        '<div class="channel-card__bar" aria-hidden="true">' + segments(channel.value) + '</div>',
        deviceMarkup(channel),
        '<div class="channel-card__apps">',
          '<span class="channel-card__apps-label">关联应用</span>',
          appsMarkup(),
        '</div>',
      '</article>'
    ].join("");
  }

  function createCard(channel) {
    var wrap = document.createElement("div");
    wrap.innerHTML = cardMarkup(channel).trim();
    return wrap.firstElementChild;
  }

  function renderChannelPresetOptions(channelId) {
    var options = gamePresetOptions;
    var channel = channels.find(function (item) { return item.id === channelId; });
    if (!options || !channel) return;
    var details = channel.presetDetails || channel.presets.map(function (name) { return { name: name, description: "自定义此方案的音效参数" }; });
    options.setAttribute("aria-label", channel.label + "预设选项");
    var detailHead = document.querySelector(".channel-preset-detail__head");
    if (detailHead) {
      detailHead.querySelector("h3").textContent = channel.label + "预设";
      detailHead.querySelector("p").textContent = channelId === "game" ? "选择方案后会同步到合成器里的游戏卡片" : "选择声音方案后，可单独调整下方音效设置";
    }
    // Keep the focused button and its transition when only selection changes.
    var existing = options.querySelectorAll(".channel-preset-option");
    if (options.dataset.channel === channelId && existing.length === details.length &&
        details.every(function (item, i) { return existing[i].dataset.channelPreset === item.name; })) {
      existing.forEach(function (button) {
        var selected = button.dataset.channelPreset === channel.currentPreset;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    } else {
      options.dataset.channel = channelId;
      options.innerHTML = '<button type="button" class="channel-preset-add" data-preset-add><span aria-hidden="true">+</span>添加预设</button>' + details.map(function (preset, index) {
        var selected = channel.currentPreset === preset.name;
        var startsGroup = index === 0 || !!preset.custom !== !!details[index - 1].custom;
        var heading = startsGroup ? '<div class="preset-group-label">' + (preset.custom ? '自定义' : '官方推荐') + '</div>' : '';
        var presetArt = {
          "FPS 射击":"game", "MOBA 竞技":"music", "RPG 角色":"cinema",
          "赛车竞速":"bass", "恐怖惊悚":"neutral", "语音清晰":"voice", "平直":"neutral"
        };
        var channelArt = { game:"game", cinema:"cinema", music:"music", chat:"voice", mic:"voice" };
        var art = preset.custom ? "neutral" : (presetArt[preset.name] || channelArt[channelId] || "neutral");
        return heading + '<div class="channel-preset-option-wrap" data-channel-preset-row="' + escapeMarkup(preset.name) + '">' +
          '<button type="button" class="channel-preset-option' + (selected ? ' is-selected' : '') + '" data-channel-preset="' + escapeMarkup(preset.name) + '" aria-pressed="' + selected + '">' +
            '<img class="channel-preset-option__icon" src="assets/preset-art/' + art + '-neon.svg?v=2" alt="" width="40" height="40">' +
            '<span class="channel-preset-option__title">' + escapeMarkup(preset.name) + '</span>' +
            '<span class="channel-preset-option__description" title="' + escapeMarkup(preset.description) + '">' + escapeMarkup(preset.description) + '</span></button>' +
          '<button type="button" class="channel-preset-option__more" data-preset-menu aria-label="' + escapeMarkup(preset.name) + '预设菜单" aria-expanded="false">···</button>' +
          '<div class="channel-preset-menu" data-preset-menu-panel hidden><button type="button" data-preset-save><span aria-hidden="true">＋</span>另存为新预设</button><button type="button" data-preset-reset><span aria-hidden="true">↶</span>重置预设</button></div>' +
        '</div>';
      }).join("");
    }
    // Keep the active preset visible without moving the adjacent EQ editor.
    var active = options.querySelector(".channel-preset-option.is-selected");
    if (active && options.clientHeight) {
      var card = active.getBoundingClientRect();
      var rail = options.getBoundingClientRect();
      var shift = Math.max(0, card.bottom - rail.bottom) + Math.min(0, card.top - rail.top);
      if (shift) {
        var smooth = !document.body.classList.contains("settings-keyboard") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        options.scrollBy({ top: shift, behavior: smooth ? "smooth" : "instant" });
      }
    }
  }

  function updateCount() {
    if (countEl) countEl.textContent = "主机端 · " + String(channelCount).padStart(2, "0") + " CHANNELS";
    holder.style.setProperty("--channel-count", String(channelCount));
  }

  channels.forEach(function (channel) {
    holder.appendChild(createCard(channel));
    channelCount++;
  });

  renderApps();
  refreshOutputDevices();
  if (navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === "function") {
    navigator.mediaDevices.addEventListener("devicechange", refreshOutputDevices);
  }
  renderChannelPresetOptions("game");
  var presetSaveModal = document.getElementById("presetSaveModal");
  var presetSaveForm = document.getElementById("presetSaveForm");
  var presetSaveName = document.getElementById("presetSaveName");
  var presetSaveSubmit = document.getElementById("presetSaveSubmit");
  var presetSaveError = document.getElementById("presetSaveError");
  var pendingPresetChannelId = "game";
  var pendingPresetSourceName = "";
  var presetAddTrigger = null;

  function updatePresetSaveButton() {
    if (!presetSaveName || !presetSaveSubmit) return;
    var name = presetSaveName.value.trim();
    var channel = channels.find(function (item) { return item.id === pendingPresetChannelId; });
    var duplicate = channel && channel.presets.some(function (preset) { return preset.toLocaleLowerCase() === name.toLocaleLowerCase(); });
    if (presetSaveError) presetSaveError.textContent = duplicate ? "这个名称已经存在" : "";
    presetSaveSubmit.disabled = !name || !!duplicate;
  }

  function closePresetSaveModal() {
    if (!presetSaveModal) return;
    if (!presetSaveModal.hidden) {
      presetSaveModal.classList.add("is-closing");
      presetSaveModal.setAttribute("aria-hidden", "true");
      presetSaveModal.inert = true;
      window.setTimeout(function () {
        if (!presetSaveModal.classList.contains("is-closing")) return;
        presetSaveModal.hidden = true;
        presetSaveModal.classList.remove("is-closing");
      }, 220);
    }
    var focusTarget = presetAddTrigger && presetAddTrigger.isConnected ? presetAddTrigger : document.querySelector("[data-preset-add]");
    if (focusTarget) focusTarget.focus();
  }

  function openPresetSaveModal(channelId, trigger, sourceName) {
    if (!presetSaveModal || !presetSaveName) return;
    pendingPresetChannelId = channelId;
    pendingPresetSourceName = sourceName || "";
    presetAddTrigger = trigger;
    closePresetMenus();
    presetSaveName.value = "";
    if (presetSaveError) presetSaveError.textContent = "";
    if (presetSaveSubmit) presetSaveSubmit.disabled = true;
    presetSaveModal.classList.remove("is-closing");
    presetSaveModal.setAttribute("aria-hidden", "false");
    presetSaveModal.inert = false;
    presetSaveModal.hidden = false;
    window.requestAnimationFrame(function () { presetSaveName.focus(); });
  }

  if (gamePresetOptions) gamePresetOptions.addEventListener("click", function (event) {
    var menuTrigger = event.target.closest("[data-preset-menu]");
    if (menuTrigger) {
      var menu = menuTrigger.parentElement.querySelector("[data-preset-menu-panel]");
      var opening = menu && (menu.hidden || menu.classList.contains("is-closing"));
      closePresetMenus(menu);
      if (menu && opening) {
        setPresetMenuOpen(menu, menuTrigger, true);
      } else if (menu) {
        setPresetMenuOpen(menu, menuTrigger, false);
      }
      return;
    }
    var savePresetButton = event.target.closest("[data-preset-save]");
    if (savePresetButton) {
      var saveRow = savePresetButton.closest("[data-channel-preset-row]");
      var activeForSave = holder.getAttribute("data-channel-view-current") || "game";
      openPresetSaveModal(activeForSave, saveRow ? saveRow.querySelector("[data-preset-menu]") : savePresetButton, saveRow && saveRow.getAttribute("data-channel-preset-row"));
      return;
    }
    var resetPresetButton = event.target.closest("[data-preset-reset]");
    if (resetPresetButton) {
      var resetRow = resetPresetButton.closest("[data-channel-preset-row]");
      var activeForReset = holder.getAttribute("data-channel-view-current") || "game";
      if (resetRow) window.dispatchEvent(new CustomEvent("wanos-channel-preset-reset", { detail: { channelId: activeForReset, preset: resetRow.getAttribute("data-channel-preset-row") } }));
      closePresetMenus();
      return;
    }
    var addButton = event.target.closest("[data-preset-add]");
    if (addButton) {
      openPresetSaveModal(holder.getAttribute("data-channel-view-current") || "game", addButton);
      return;
    }
    var option = event.target.closest("[data-channel-preset]");
    var activeChannelId = holder.getAttribute("data-channel-view-current");
    if (option && profileChannels.indexOf(activeChannelId) !== -1) selectPreset(activeChannelId, option.getAttribute("data-channel-preset"));
  });
  document.addEventListener("click", function (event) {
    if (!gamePresetOptions || gamePresetOptions.contains(event.target)) return;
    closePresetMenus();
  });

  if (presetSaveName) presetSaveName.addEventListener("input", updatePresetSaveButton);
  if (presetSaveModal) presetSaveModal.addEventListener("click", function (event) {
    if (event.target === presetSaveModal || event.target.closest("[data-preset-save-close]")) closePresetSaveModal();
  });
  if (presetSaveForm) presetSaveForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var channel = channels.find(function (item) { return item.id === pendingPresetChannelId; });
    var name = presetSaveName ? presetSaveName.value.trim() : "";
    if (!channel || !channel.presets || !name || channel.presets.some(function (preset) { return preset.toLocaleLowerCase() === name.toLocaleLowerCase(); })) {
      updatePresetSaveButton();
      return;
    }
    var detail = { name: name, description: "自定义此方案的音效参数" };
    var copyFromPreset = pendingPresetSourceName || channel.currentPreset;
    channel.presets.push(name);
    channel.presetDetails = channel.presetDetails || [];
    channel.presetDetails.push(Object.assign({}, detail, { custom: true }));
    customPresetsByChannel[channel.id] = customPresetsByChannel[channel.id] || [];
    customPresetsByChannel[channel.id].push(detail);
    saveCustomPresets();
    selectPreset(channel.id, name, copyFromPreset);
    closePresetSaveModal();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (presetSaveModal && !presetSaveModal.hidden) {
      event.preventDefault();
      closePresetSaveModal();
      return;
    }
    if (gamePresetOptions && gamePresetOptions.querySelector('[data-preset-menu][aria-expanded="true"]')) {
      event.preventDefault();
      closePresetMenus();
    }
  });

  holder.addEventListener("dragstart", function (event) {
    var app = event.target.closest(".channel-card__app[draggable='true']");
    if (!app) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", app.getAttribute("data-app-id"));
    app.classList.add("is-dragging");
  });
  holder.addEventListener("dragend", function (event) {
    var app = event.target.closest(".channel-card__app");
    if (app) app.classList.remove("is-dragging");
    holder.querySelectorAll(".channel-card__apps-dropzone.is-over").forEach(function (zone) { zone.classList.remove("is-over"); });
  });
  holder.addEventListener("dragover", function (event) {
    var zone = event.target.closest(".channel-card__apps-dropzone");
    if (!zone) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    zone.classList.add("is-over");
  });
  holder.addEventListener("dragleave", function (event) {
    var zone = event.target.closest(".channel-card__apps-dropzone");
    if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("is-over");
  });
  holder.addEventListener("drop", function (event) {
    var zone = event.target.closest(".channel-card__apps-dropzone");
    if (!zone) return;
    event.preventDefault();
    var card = zone.closest(".channel-card");
    var appId = event.dataTransfer.getData("text/plain");
    if (!card || !appCatalog.some(function (app) { return app.id === appId; })) return;
    appAssignments[appId] = card.getAttribute("data-channel");
    try { localStorage.setItem("wanos.channel-app-assignments", JSON.stringify(appAssignments)); } catch (error) {}
    zone.classList.remove("is-over");
    renderApps();
  });

  updateCount();

  function clamp(value) {
    return Math.max(0, Math.min(100, value));
  }

  function renderGainValue(gain, value) {
    value = clamp(Math.round(value));
    gain.setAttribute("aria-valuenow", String(value));
    gain.setAttribute("aria-valuetext", value + "%");
    var card = gain.closest(".channel-card");
    if (!card) return;
    gain.style.setProperty("--gain-arc", (value * 2.7) + "deg");
    var number = card.querySelector(".channel-card__value");
    if (number) number.textContent = String(value);
    var cells = card.querySelectorAll(".channel-card__bar i");
    var lit = Math.round(value / 100 * cells.length);
    for (var i = 0; i < cells.length; i++) {
      cells[i].classList.toggle("is-on", i < lit);
    }
    var fill = card.querySelector(".channel-card__fill");
    var thumb = card.querySelector(".channel-card__thumb");
    if (fill) fill.style.height = value + "%";
    if (thumb) thumb.style.bottom = value + "%";
  }

  function setGainValue(gain, value) {
    var next = clamp(Math.round(value));
    var card = gain.closest(".channel-card");
    if (!card) return;
    var previous = parseInt(gain.getAttribute("aria-valuenow"), 10) || 0;
    renderGainValue(gain, next);

    if (card.getAttribute("data-channel") !== "master" || next === previous) return;
    holder.querySelectorAll('.channel-card:not([data-channel="master"], [data-channel="mic"]) .channel-card__gain').forEach(function (otherGain) {
      var current = parseInt(otherGain.getAttribute("aria-valuenow"), 10) || 0;
      var synced;
      if (next > previous) {
        var rise = (next - previous) / (100 - previous || 1);
        synced = current + (100 - current) * rise;
      } else {
        synced = current * (next / (previous || 1));
      }
      renderGainValue(otherGain, synced);
    });
  }

  holder.addEventListener("wanos-channel-widget", function (event) {
    var detail = event.detail;
    var channel = channels.find(function (item) { return item.id === detail.id; });
    if (!channel || channel.master) return;
    if (detail.field === "read") {
      detail.presets = (channel.presets || []).map(function (name) { return { value:name, label:name }; });
      detail.devices = devicesFor(channel).map(function (device) { return { value:device.deviceId, label:device.label }; });
      detail.preset = channel.currentPreset;
      detail.device = channel.currentDevice?.deviceId;
    } else if (detail.field === "preset") {
      selectPreset(channel.id, detail.value);
    } else if (detail.field === "device") {
      selectDevice(channel.id, devicesFor(channel).find(function (device) { return device.deviceId === detail.value; }));
    }
  });

  holder.addEventListener("wanos-channel-gain", function (event) {
    var gain = event.target.closest(".channel-card__gain");
    if (gain && Number.isFinite(event.detail)) setGainValue(gain, event.detail);
  });

  holder.addEventListener("pointerdown", function (event) {
    var dial = event.target.closest(".channel-card__gain");
    if (!dial || event.button !== 0 || dial.hasPointerCapture && dial.hasPointerCapture(event.pointerId)) return;
    var card = dial.closest(".channel-card");
    var lastY = event.clientY;
    var rawValue = parseInt(dial.getAttribute("aria-valuenow"), 10) || 0;
    var pointerId = event.pointerId;
    event.preventDefault();
    dial.setPointerCapture(pointerId);
    if (card) card.classList.add("is-tuning");

    function move(moveEvent) {
      rawValue += (lastY - moveEvent.clientY) * .58;
      lastY = moveEvent.clientY;
      setGainValue(dial, rawValue);
    }

    function finish() {
      dial.removeEventListener("pointermove", move);
      dial.removeEventListener("pointerup", finish);
      dial.removeEventListener("pointercancel", finish);
      dial.removeEventListener("lostpointercapture", finish);
      if (card) card.classList.remove("is-tuning");
    }

    dial.addEventListener("pointermove", move);
    dial.addEventListener("pointerup", finish);
    dial.addEventListener("pointercancel", finish);
    dial.addEventListener("lostpointercapture", finish);
  });

  holder.addEventListener("keydown", function (event) {
    var dial = event.target.closest(".channel-card__gain");
    if (!dial) return;
    var value = parseInt(dial.getAttribute("aria-valuenow"), 10) || 0;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") { setGainValue(dial, value + 5); event.preventDefault(); }
    else if (event.key === "ArrowDown" || event.key === "ArrowLeft") { setGainValue(dial, value - 5); event.preventDefault(); }
    else if (event.key === "Home") { setGainValue(dial, 0); event.preventDefault(); }
    else if (event.key === "End") { setGainValue(dial, 100); event.preventDefault(); }
  });

  // Trackpads emit many tiny pixel deltas per gesture. Accumulate them on
  // the current dial only, without converting horizontal swipes to gain.
  var wheelDial, wheelRemainder = 0, lastWheelTime = 0;
  holder.addEventListener("wheel", function (event) {
    var dial = event.target.closest(".channel-card__gain");
    if (!dial || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    event.preventDefault();
    var delta = event.deltaY;
    if (dial !== wheelDial || event.timeStamp - lastWheelTime > 200 || wheelRemainder * delta < 0) wheelRemainder = 0;
    wheelDial = dial;
    lastWheelTime = event.timeStamp;
    var steps;
    if (event.deltaMode !== 0 || Math.abs(delta) >= 60) {
      steps = Math.sign(delta) * 3;
      wheelRemainder = 0;
    } else {
      wheelRemainder += delta;
      steps = Math.trunc(wheelRemainder / 20);
      wheelRemainder -= steps * 20;
    }
    if (steps) setGainValue(dial, Number(dial.getAttribute("aria-valuenow")) - steps);
  }, { passive: false });

  holder.addEventListener("wheel", function (event) {
    if (event.ctrlKey || event.target.closest(".channel-card__gain")) return;
    if (event.target.closest(".channel-card__apps-dropzone")) return;
    if (holder.scrollWidth <= holder.clientWidth) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    var coarse = event.deltaMode !== 0 || Math.abs(event.deltaY) >= 80;
    var distance = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * holder.clientWidth : event.deltaY;
    holder.scrollBy({ left: distance, behavior: coarse && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
    event.preventDefault();
  }, { passive: false });

  holder.addEventListener("click", function (event) {
    var settingsButton = event.target.closest(".channel-card__settings");
    if (settingsButton) {
      var settingsCard = settingsButton.closest(".channel-card");
      if (settingsCard) setChannelView(settingsCard.getAttribute("data-channel"));
      return;
    }
    var deviceButton = event.target.closest(".channel-device__current");
    if (deviceButton) {
      var deviceCard = deviceButton.closest(".channel-card");
      var devicePopup = document.querySelector(".device-popover:not(.is-closing)");
      if (deviceButton.getAttribute("aria-expanded") === "true") {
        dismissPopup(devicePopup);
        deviceButton.setAttribute("aria-expanded", "false");
        return;
      }
      document.querySelectorAll(".preset-popover:not(.is-closing)").forEach(dismissPopup);
      document.querySelectorAll(".channel-preset__current[aria-expanded='true']").forEach(function (button) { button.setAttribute("aria-expanded", "false"); });
      document.querySelectorAll(".channel-device__current[aria-expanded='true']").forEach(function (button) { button.setAttribute("aria-expanded", "false"); });
      devicePopup = document.createElement("div");
      devicePopup.className = "preset-popover device-popover";
      devicePopup.setAttribute("role", "listbox");
      document.body.appendChild(devicePopup);
      var channelForDevice = channels.find(function (channel) { return channel.id === deviceCard.getAttribute("data-channel"); });
      var activeDeviceId = channelForDevice && channelForDevice.currentDevice ? channelForDevice.currentDevice.deviceId : "";
      var deviceOptionsMarkup = devicesFor(channelForDevice).map(function (device) {
        var selected = activeDeviceId === device.deviceId;
        return '<button class="preset-popover__option" type="button" role="option" data-device-id="' + escapeMarkup(device.deviceId) + '" aria-selected="' + selected + '"><span class="preset-popover__mark"><svg aria-hidden="true"><use href="#' + deviceIcon(device) + '"/></svg></span><span>' + escapeMarkup(device.label) + '</span></button>';
      }).join("");
      if (!deviceOptionsMarkup) {
        var unavailableText = deviceReadState === "loading" ? "正在读取系统设备…" : (deviceReadState === "unsupported" ? "当前浏览器不支持读取输出设备" : "未发现可用的音频" + deviceType(channelForDevice));
        deviceOptionsMarkup = '<div class="device-popover__empty">' + unavailableText + '</div>';
      }
      var mediaDevices = navigator.mediaDevices;
      var systemPickerMarkup = channelForDevice.id !== "mic" && mediaDevices && typeof mediaDevices.selectAudioOutput === "function" ? '<button class="preset-popover__browse" type="button" data-device-system-picker>从系统选择设备</button>' : '';
      devicePopup.innerHTML = '<div class="preset-popover__heading">电脑上的音频' + deviceType(channelForDevice) + '</div>' + deviceOptionsMarkup + systemPickerMarkup;
      var deviceRect = deviceButton.getBoundingClientRect();
      var devicePopupLeft = Math.max(12, Math.min(window.innerWidth - Math.max(deviceRect.width, 176) - 12, deviceRect.left));
      devicePopup.style.left = devicePopupLeft + "px";
      devicePopup.style.width = Math.max(deviceRect.width, 176) + "px";
      devicePopup.style.maxHeight = Math.max(48, Math.min(240, window.innerHeight - deviceRect.bottom - 20)) + "px";
      devicePopup.style.top = Math.max(12, deviceRect.bottom + 8) + "px";
      devicePopup.style.setProperty("--popover-origin", (deviceRect.left + Math.min(deviceRect.width / 2, 24) - devicePopupLeft) + "px 0%");
      deviceButton.setAttribute("aria-expanded", "true");
      devicePopup.querySelectorAll("[data-device-id]").forEach(function (option) {
        option.addEventListener("click", function () {
          var device = devicesFor(channelForDevice).find(function (item) { return item.deviceId === option.getAttribute("data-device-id"); });
          if (device) selectDevice(deviceCard.getAttribute("data-channel"), device);
          deviceButton.setAttribute("aria-expanded", "false");
          dismissPopup(devicePopup);
        });
      });
      var systemPicker = devicePopup.querySelector("[data-device-system-picker]");
      if (systemPicker) systemPicker.addEventListener("click", function () {
        var request = channelForDevice && channelForDevice.currentDevice ? { deviceId: channelForDevice.currentDevice.deviceId } : undefined;
        mediaDevices.selectAudioOutput(request).then(function (info) {
          var device = { deviceId: info.deviceId, label: (info.label || "").trim() || "系统音频输出" };
          var existing = outputDevices.findIndex(function (item) { return item.deviceId === device.deviceId; });
          if (existing === -1) outputDevices.push(device);
          else outputDevices[existing] = device;
          deviceReadState = "ready";
          selectDevice(deviceCard.getAttribute("data-channel"), device);
          deviceButton.setAttribute("aria-expanded", "false");
          dismissPopup(devicePopup);
        }).catch(function () {});
      });
      return;
    }
    var presetButton = event.target.closest(".channel-preset__current");
    if (presetButton) {
      document.querySelectorAll(".device-popover:not(.is-closing)").forEach(dismissPopup);
      document.querySelectorAll(".channel-device__current[aria-expanded='true']").forEach(function (button) { button.setAttribute("aria-expanded", "false"); });
      var preset = presetButton.closest(".channel-preset");
      var options = (preset.getAttribute("data-preset-options") || "").split("|").map(decodeURIComponent);
      var popup = document.querySelector(".preset-popover:not(.device-popover):not(.is-closing)");
      if (!popup) {
        popup = document.createElement("div");
        popup.className = "preset-popover";
        popup.setAttribute("role", "listbox");
        document.body.appendChild(popup);
      }
      if (presetButton.getAttribute("aria-expanded") === "true") {
        dismissPopup(popup);
        presetButton.setAttribute("aria-expanded", "false");
        return;
      }
      document.querySelectorAll(".channel-preset__current[aria-expanded='true']").forEach(function (openButton) { openButton.setAttribute("aria-expanded", "false"); });
      var rect = presetButton.getBoundingClientRect();
      popup.innerHTML = '<div class="preset-popover__heading">选择预设</div>' + options.map(function (name) {
        var selected = preset.querySelector(".channel-preset__name").textContent === name;
        return '<button class="preset-popover__option' + (selected ? ' is-selected' : '') + '" type="button" role="option" aria-selected="' + selected + '"><span class="preset-popover__mark"><svg aria-hidden="true"><use href="#i-wave"/></svg></span><span>' + name + '</span></button>';
      }).join("");
      var presetPopupLeft = Math.max(12, Math.min(window.innerWidth - Math.max(rect.width, 176) - 12, rect.left));
      popup.style.left = presetPopupLeft + "px";
      popup.style.width = Math.max(rect.width, 176) + "px";
      popup.style.maxHeight = Math.max(48, Math.min(240, window.innerHeight - rect.bottom - 20)) + "px";
      popup.style.top = Math.max(12, rect.bottom + 8) + "px";
      popup.style.setProperty("--popover-origin", (rect.left + Math.min(rect.width / 2, 24) - presetPopupLeft) + "px 0%");
      presetButton.setAttribute("aria-expanded", "true");
      popup.querySelectorAll(".preset-popover__option").forEach(function (option) {
        option.addEventListener("click", function () {
          var name = option.textContent.trim();
          var card = preset.closest(".channel-card");
          if (card) selectPreset(card.getAttribute("data-channel"), name);
          presetButton.setAttribute("aria-expanded", "false");
          dismissPopup(popup);
        });
      });
      return;
    }
    var mute = event.target.closest(".channel-card__mute");
    if (!mute) return;
    var card = mute.closest(".channel-card");
    var on = card.classList.toggle("is-muted");
    function updateMute(targetCard, muted) {
      targetCard.classList.toggle("is-muted", muted);
      var targetButton = targetCard.querySelector(".channel-card__mute");
      targetButton.setAttribute("aria-pressed", muted ? "true" : "false");
      targetButton.querySelector("use").setAttribute("href", muted ? "#i-speaker-muted" : "#i-speaker");
      var label = targetCard.getAttribute("aria-label").replace(/通道$/, "");
      targetButton.setAttribute("aria-label", (muted ? "取消静音" : "静音") + label + "通道");
    }

    updateMute(card, on);
    if (card.getAttribute("data-channel") === "master") {
      holder.querySelectorAll('.channel-card:not([data-channel="master"], [data-channel="mic"])').forEach(function (otherCard) {
        updateMute(otherCard, on);
      });
    }
  });

  document.addEventListener("click", function (event) {
    var popup = document.querySelector(".preset-popover:not(.is-closing)");
    if (!popup || popup.contains(event.target) || event.target.closest(".channel-preset__current") || event.target.closest(".channel-device__current")) return;
    dismissPopup(popup);
    document.querySelectorAll(".channel-preset__current[aria-expanded='true']").forEach(function (button) { button.setAttribute("aria-expanded", "false"); });
    document.querySelectorAll(".channel-device__current[aria-expanded='true']").forEach(function (button) { button.setAttribute("aria-expanded", "false"); });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var popup = document.querySelector(".preset-popover:not(.is-closing)");
    if (!popup) return;
    event.preventDefault();
    dismissPopup(popup);
    document.querySelectorAll(".channel-preset__current[aria-expanded='true']").forEach(function (button) { button.setAttribute("aria-expanded", "false"); });
    document.querySelectorAll(".channel-device__current[aria-expanded='true']").forEach(function (button) { button.setAttribute("aria-expanded", "false"); });
  });
})();
