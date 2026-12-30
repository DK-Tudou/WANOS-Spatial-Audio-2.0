(function () {
  "use strict";
  var input = document.getElementById("lightingColorInput");
  var value = document.getElementById("lightingColorValue");
  var swatch = document.getElementById("lightingColorSwatch");
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-lighting-color]"));
  if (!input || !value || !swatch) return;

  function update(color, fromPreset) {
    var next = String(color || input.value).toLowerCase();
    input.value = next;
    value.textContent = next.toUpperCase();
    document.getElementById("settingsDeviceSlot").style.setProperty("--lamp", next);
    swatch.style.setProperty("--swatch", next);
    buttons.forEach(function (button) {
      var active = fromPreset && button.getAttribute("data-lighting-color").toLowerCase() === next;
      button.classList.toggle("is-selected", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  input.addEventListener("input", function () { update(input.value, false); });
  buttons.forEach(function (button) {
    button.addEventListener("click", function () { update(button.getAttribute("data-lighting-color"), true); });
  });
  update(input.value, true);
}());
