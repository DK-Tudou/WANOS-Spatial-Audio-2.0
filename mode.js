/* =========================================================
   WANOS — render state

   The render-path switch selects headphone or host rendering. The
   each render path exposes its own bottom navigation and operation surface.

   The trigger is the render-path rail under the headphones: click the
   track, drag the handle, or use the keyboard. The headphone itself
   only rotates when dragged.
   ========================================================= */
(function () {
  "use strict";

  var body = document.body;
  var stage = document.getElementById("heroStage");
  var route = document.getElementById("routeSwitch");
  var routeTrack = document.getElementById("routeTrack");
  var renderSource = document.getElementById("renderSource");
  var routingBoard = document.getElementById("routingBoard");
  var routingCards = document.getElementById("routingCards");
  var routingNav = document.getElementById("routingNav");
  var heroTitle = document.getElementById("heroTitle");
  var heroCopy = document.querySelector(".hero__copy");
  var heroArt = document.querySelector(".hero__art");
  var heroEyebrow = document.querySelector(".hero__eyebrow");
  var topbar = document.querySelector(".topbar");
  var docks = {};

  Array.prototype.forEach.call(document.querySelectorAll("[data-dock]"), function (group) {
    docks[group.getAttribute("data-dock")] = group;
  });

  var flashTimer = 0;
  var shiftAnimations = [];
  var routeDrag = null;
  var suppressRouteClick = false;
  var dock = document.querySelector(".dock");
  var modeTransitionId = 0;
  var current = body.getAttribute("data-mode") || "host";
  if (current !== "host" && current !== "embedded") current = "embedded";

  function render(mode) {
    body.setAttribute("data-mode", mode);
    if (renderSource) renderSource.textContent = mode === "host" ? "主机端" : "耳机端";
    if (routingBoard) {
      routingBoard.setAttribute("aria-hidden", mode === "host" ? "false" : "true");
      routingBoard.inert = mode !== "host";
    }
    if (route) {
      route.setAttribute("aria-checked", mode === "host" ? "true" : "false");
      route.setAttribute("aria-label", "渲染路径，当前为" + (mode === "host" ? "主机端" : "耳机端"));
    }
    /* Render-path changes return to the main screen so host routing is visible. */
    body.setAttribute("data-module-open", "false");
    window.dispatchEvent(new CustomEvent("wanos-render-mode-change", { detail: { mode: mode } }));
    /* Each render mode exposes only its own operation surface. */
    Object.keys(docks).forEach(function (key) {
      docks[key].hidden = key !== mode;
    });
    if (mode === "host") fitHostLayout();
    else {
      body.style.setProperty("--info-shift", "0px");
      body.style.setProperty("--model-shift", "0px");
    }
  }

  function shiftValue(name) {
    return parseFloat(window.getComputedStyle(body).getPropertyValue(name)) || 0;
  }

  function cancelShiftAnimations() {
    shiftAnimations.forEach(function (animation) {
      try { animation.cancel(); } catch (err) { /* no-op */ }
    });
    shiftAnimations = [];
  }

  function animateShift(element, from, to) {
    if (!element || !element.animate || Math.abs(to - from) < 0.5) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var animation = element.animate([
      { transform: "translateY(" + (-from) + "px)" },
      { transform: "translateY(" + (-to) + "px)" }
    ], { duration: 560, easing: "cubic-bezier(.22,.8,.2,1)" });
    shiftAnimations.push(animation);
    animation.onfinish = function () {
      shiftAnimations = shiftAnimations.filter(function (item) { return item !== animation; });
    };
  }

  function setMode(mode) {
    if ((mode !== "host" && mode !== "embedded") || mode === current) return;
    cancelShiftAnimations();
    var beforeInfo = shiftValue("--info-shift");
    var beforeModel = shiftValue("--model-shift");
    current = mode;
    var transitionId = ++modeTransitionId;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (dock && !reduceMotion) {
      dock.classList.remove("is-mode-entering");
      dock.classList.add("is-mode-exiting");
    }
    window.setTimeout(function () {
      if (transitionId !== modeTransitionId) return;
      render(mode);
      if (mode === "host") {
        animateShift(heroCopy, beforeInfo, shiftValue("--info-shift"));
        animateShift(heroArt, beforeModel, shiftValue("--model-shift"));
        flash();
      } else {
        cancelFlash();
        animateShift(heroCopy, beforeInfo, 0);
        animateShift(heroArt, beforeModel, 0);
      }
      if (dock && !reduceMotion) {
        dock.classList.remove("is-mode-exiting");
        dock.classList.add("is-mode-entering");
        window.setTimeout(function () {
          if (transitionId === modeTransitionId) dock.classList.remove("is-mode-entering");
        }, 560);
      }
    }, reduceMotion ? 0 : 150);
  }

  function cancelFlash() {
    if (stage) stage.classList.remove("is-igniting");
    window.clearTimeout(flashTimer);
  }

  function flash() {
    if (!stage) return;
    cancelFlash();
    void stage.offsetWidth;
    stage.classList.add("is-igniting");
    flashTimer = window.setTimeout(function () {
      stage.classList.remove("is-igniting");
    }, 780);
  }

  function toggle() {
    setMode(current === "host" ? "embedded" : "host");
  }

  function fitHostLayout() {
    if (current !== "host" || body.getAttribute("data-module-open") === "true" || !topbar || !route || !routingCards) return;
    cancelShiftAnimations();
    /* Host routing now lives in the settings overlay. A hidden card rail has
       a zero top coordinate; using it here would lift the hero off-screen. */
    if (!routingBoard || !routingBoard.getClientRects().length || window.getComputedStyle(routingBoard).display === "none") {
      body.style.setProperty("--info-shift", "0px");
      body.style.setProperty("--model-shift", "0px");
      return;
    }
    var info = shiftValue("--info-shift");
    var model = shiftValue("--model-shift");
    var routeBottom = route.getBoundingClientRect().bottom + model;
    var cardTop = (routingNav || routingCards).getBoundingClientRect().top;
    var eyebrowTop = heroEyebrow ? heroEyebrow.getBoundingClientRect().top + info : 0;
    var topbarBottom = topbar.getBoundingClientRect().bottom;
    var modelShift = Math.max(0, Math.ceil(routeBottom + 18 - cardTop));
    var maxInfoShift = heroEyebrow ? Math.max(0, Math.floor(eyebrowTop - topbarBottom - 8)) : 0;
    var infoShift = modelShift >= 28 ? maxInfoShift : 0;
    body.style.setProperty("--model-shift", modelShift + "px");
    body.style.setProperty("--info-shift", infoShift + "px");
  }

  if (route) {
    route.addEventListener("click", function (e) {
      if (suppressRouteClick) {
        suppressRouteClick = false;
        e.preventDefault();
        return;
      }
      toggle();
    });

    route.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      setMode(e.key === "ArrowRight" ? "host" : "embedded");
    });

    if (routeTrack) {
      route.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        routeDrag = { id: e.pointerId, startX: e.clientX, lastX: e.clientX, moved: false };
      });

      route.addEventListener("pointermove", function (e) {
        if (!routeDrag || e.pointerId !== routeDrag.id) return;
        if (!routeDrag.moved && Math.abs(e.clientX - routeDrag.startX) < 6) return;
        if (!routeDrag.moved) {
          routeDrag.moved = true;
          route.classList.add("is-dragging");
          try { route.setPointerCapture(e.pointerId); } catch (err) { /* no-op */ }
        }
        var rect = routeTrack.getBoundingClientRect();
        var x = Math.max(18, Math.min(rect.width - 18, e.clientX - rect.left));
        route.style.setProperty("--route-x", x + "px");
        route.style.setProperty("--route-fill", Math.max(.02, x / rect.width).toFixed(3));
        routeDrag.lastX = e.clientX;
        e.preventDefault();
      });

      function finishRouteDrag(e) {
        if (!routeDrag) return;
        if (e && e.pointerId != null && e.pointerId !== routeDrag.id) return;
        var wasDragged = routeDrag.moved;
        var lastX = routeDrag.lastX;
        routeDrag = null;
        route.classList.remove("is-dragging");
        route.style.removeProperty("--route-x");
        route.style.removeProperty("--route-fill");
        if (e && e.pointerId != null) {
          try {
            if (route.hasPointerCapture && route.hasPointerCapture(e.pointerId)) route.releasePointerCapture(e.pointerId);
          } catch (err) { /* no-op */ }
        }
        if (wasDragged) {
          var rect = routeTrack.getBoundingClientRect();
          var fraction = Math.max(0, Math.min(1, (lastX - rect.left) / rect.width));
          setMode(fraction >= .5 ? "host" : "embedded");
          suppressRouteClick = true;
          window.setTimeout(function () { suppressRouteClick = false; }, 0);
        }
      }

      route.addEventListener("pointerup", finishRouteDrag);
      route.addEventListener("pointercancel", finishRouteDrag);
      window.addEventListener("pointerup", finishRouteDrag);
      window.addEventListener("pointercancel", finishRouteDrag);
    }
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && body.getAttribute("data-module-open") !== "true" && current === "host" && !document.querySelector(".top-menu .icon-btn[aria-expanded=\"true\"]")) setMode("embedded");
  });

  window.addEventListener("resize", function () {
    window.requestAnimationFrame(function () {
      if (current === "host") fitHostLayout();
      else {
        body.style.setProperty("--info-shift", "0px");
        body.style.setProperty("--model-shift", "0px");
      }
    });
  });

  // The entrance animation scales the hero; measure again after it settles.
  if (heroArt) heroArt.addEventListener("animationend", function (event) {
    if (event.animationName === "artIn" && current === "host") fitHostLayout();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (current === "host") fitHostLayout();
    });
  }

  render(current);

  window.requestAnimationFrame(function () {
    if (current === "host" && shiftAnimations.length === 0) fitHostLayout();
  });

  window.addEventListener("load", function () {
    if (current === "host" && shiftAnimations.length === 0) fitHostLayout();
  });
})();
