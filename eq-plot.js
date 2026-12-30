// One logarithmic plot and pointer mapping for headphone and host presets.
window.wanosEqPlot = (function () {
  "use strict";
  var left = 48, right = 978, top = 20, bottom = 260;
  function x(frequency) {
    return left + Math.log10(frequency / 20) / 3 * (right - left);
  }
  function y(gain) {
    return top + (12 - gain) / 24 * (bottom - top);
  }
  function pointer(graph, event) {
    var point = new DOMPoint(event.clientX, event.clientY).matrixTransform(graph.getScreenCTM().inverse());
    var horizontal = Math.max(0, Math.min(1, (point.x - left) / (right - left)));
    var vertical = Math.max(0, Math.min(1, (point.y - top) / (bottom - top)));
    return { frequency: 20 * Math.pow(1000, horizontal), gain: 12 - vertical * 24 };
  }
  // Pointer capture routes clicks to the SVG even if a node is under the pointer.
  function nodeAt(event) {
    var hit = document.elementFromPoint(event.clientX, event.clientY);
    return hit && hit.closest("[data-parametric-index], [data-point-index]");
  }
  function grid() {
    var lines = "";
    for (var gain = -12; gain <= 12; gain += 3) {
      var pos = y(gain);
      var kind = !gain ? " is-zero" : gain % 6 ? " is-minor" : "";
      lines += '<line class="eq-grid-line' + kind + '" x1="' + left + '" x2="' + right + '" y1="' + pos + '" y2="' + pos + '"/>';
      if (gain % 6 === 0) {
        lines += '<text class="eq-axis-label" text-anchor="end" x="35" y="' + (pos + 4) + '">' + (gain > 0 ? "+" : "") + gain + '</text>';
      }
    }
    [20, 60, 100, 250, 500, 1000, 2000, 4000, 6000, 10000, 20000].forEach(function (frequency) {
      var pos = x(frequency);
      var label = frequency >= 1000 ? frequency / 1000 + "k" : frequency;
      lines += '<line class="eq-grid-line" x1="' + pos + '" x2="' + pos + '" y1="' + top + '" y2="' + bottom + '"/>';
      lines += '<text class="eq-axis-label" x="' + pos + '" y="285" text-anchor="middle">' + label + '</text>';
    });
    return lines;
  }
  function curve(points) {
    var path = "M " + left + " " + y(0);
    var lastX = left, lastY = y(0);
    // Keep control points between neighbouring frequencies, even when dragged very close.
    points.concat({frequency: 20000, gain: 0}).forEach(function (point) {
      var px = x(point.frequency), py = y(point.gain);
      var mid = (lastX + px) / 2;
      path += " C " + mid + " " + lastY + " " + mid + " " + py + " " + px + " " + py;
      lastX = px;
      lastY = py;
    });
    return path;
  }
  return { x: x, y: y, pointer: pointer, nodeAt: nodeAt, grid: grid(), curve: curve };
}());
