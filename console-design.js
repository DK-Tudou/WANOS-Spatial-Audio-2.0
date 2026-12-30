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
  page.querySelector("[data-console-route]").addEventListener("click",function () {
    page.querySelector('.settings-page-tab[data-module-target="channel"]').click();
  });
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
