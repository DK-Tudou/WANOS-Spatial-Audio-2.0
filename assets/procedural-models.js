/* WANOS — procedural product models for the device fleet.
   These models are built from Three.js geometry at runtime so the single-page
   prototype can switch products without shipping extra GLB files.
   X7 Elite = red gaming headset · Sound PRO = in-ear buds + case · i3 PRO = RGB desktop speaker. */
(function () {
  "use strict";
  if (!window.THREE) return;
  var T = window.THREE;

  function standard(color, roughness, metalness, extra) {
    var opts = { color: color, roughness: roughness, metalness: metalness };
    if (extra) Object.keys(extra).forEach(function (k) { opts[k] = extra[k]; });
    return new T.MeshStandardMaterial(opts);
  }

  function add(parent, geometry, material, x, y, z) {
    var mesh = new T.Mesh(geometry, material);
    if (x != null) mesh.position.set(x || 0, y || 0, z || 0);
    parent.add(mesh);
    return mesh;
  }

  function buildX7Elite() {
    var g = new T.Group();
    g.name = "x7";
    var shell = standard(0x252c35, .27, .72);
    var shellFace = standard(0x303944, .3, .62);
    var metal = standard(0x8f9daa, .24, .82);
    var cushion = standard(0x11161d, .9, .02);
    var fabric = standard(0x242a32, .96, .01);
    var accent = standard(0xff2736, .32, .2, { emissive: 0x9d0612, emissiveIntensity: .62 });
    var micMat = standard(0x1c222a, .34, .58);

    // Wide, padded headband with a separate inner cushion.
    var bandCurve = new T.CatmullRomCurve3([
      new T.Vector3(-1.14, -.28, 0), new T.Vector3(-1.13, .38, 0),
      new T.Vector3(-.92, 1.08, 0), new T.Vector3(-.48, 1.42, 0),
      new T.Vector3(0, 1.52, 0), new T.Vector3(.48, 1.42, 0),
      new T.Vector3(.92, 1.08, 0), new T.Vector3(1.13, .38, 0),
      new T.Vector3(1.14, -.28, 0)
    ]);
    add(g, new T.TubeGeometry(bandCurve, 100, .135, 20, false), shell, 0, 0, 0);
    var padCurve = new T.CatmullRomCurve3([
      new T.Vector3(-1.02, -.2, .025), new T.Vector3(-1.01, .39, .035),
      new T.Vector3(-.82, .98, .04), new T.Vector3(-.42, 1.29, .04),
      new T.Vector3(0, 1.37, .04), new T.Vector3(.42, 1.29, .04),
      new T.Vector3(.82, .98, .04), new T.Vector3(1.01, .39, .035),
      new T.Vector3(1.02, -.2, .025)
    ]);
    add(g, new T.TubeGeometry(padCurve, 96, .068, 16, false), cushion, 0, 0, 0);

    [-1, 1].forEach(function (side) {
      var cup = new T.Group();
      cup.position.set(side * 1.2, -.39, .015);
      cup.rotation.z = side * -.055;
      cup.rotation.y = side * .1;
      g.add(cup);

      // Rounded cup shell and a soft oval cushion, with restrained driver detail.
      var back = add(cup, new T.SphereGeometry(1, 48, 32), shell, 0, 0, -.025);
      back.scale.set(.48, .64, .28);
      var face = add(cup, new T.SphereGeometry(1, 48, 32), shellFace, 0, 0, .125);
      face.scale.set(.42, .56, .19);
      var pad = add(cup, new T.TorusGeometry(.335, .083, 18, 64), cushion, 0, 0, .245);
      pad.scale.y = 1.36;
      var padLip = add(cup, new T.TorusGeometry(.335, .018, 10, 64), fabric, 0, 0, .257);
      padLip.scale.y = 1.36;
      var driver = add(cup, new T.CircleGeometry(.235, 56), fabric, 0, 0, .255);
      driver.scale.y = 1.34;
      var inner = add(cup, new T.TorusGeometry(.16, .012, 8, 48), metal, 0, 0, .263);
      inner.scale.y = 1.34;
      add(cup, new T.CircleGeometry(.11, 40), shellFace, 0, 0, .262).scale.y = 1.34;
      var ledRing = add(cup, new T.TorusGeometry(.292, .028, 12, 64), accent, 0, 0, .286);
      ledRing.scale.y = 1.18;
      add(cup, new T.SphereGeometry(.04, 18, 14), accent, side * -.17, .38, .28);

      var yoke = add(cup, new T.CapsuleGeometry(.055, .33, 8, 16), metal, side * .19, .66, -.015);
      yoke.rotation.z = side * -.12;
      var hinge = add(cup, new T.SphereGeometry(.105, 24, 18), shellFace, side * .2, .54, .01);
      hinge.scale.set(.78, 1.1, .7);
    });

    // A short, shaped boom that visibly joins the left earcup.
    var boom = new T.CatmullRomCurve3([
      new T.Vector3(-1.47, -.63, .2), new T.Vector3(-1.42, -.9, .29),
      new T.Vector3(-1.14, -1.09, .36), new T.Vector3(-.78, -1.03, .39)
    ]);
    add(g, new T.TubeGeometry(boom, 40, .035, 12, false), micMat, 0, 0, 0);
    var micHead = add(g, new T.CapsuleGeometry(.065, .13, 8, 16), micMat, -.76, -1.03, .39);
    micHead.rotation.z = Math.PI / 2;
    add(g, new T.SphereGeometry(.022, 14, 10), accent, -.68, -1.03, .44);
    return g;
  }

  function buildSoundPro() {
    var g = new T.Group();
    g.name = "soundpro";
    var pearl = standard(0xc4cbd2, .24, .36);
    var pearlFace = standard(0xe0e5e9, .2, .3);
    var pearlShade = standard(0x87939e, .34, .42);
    var graphite = standard(0x252c34, .72, .12);
    var silicone = standard(0x353c45, .88, .02);
    var metal = standard(0x9eabb7, .23, .78);
    var status = standard(0x9bd9b0, .32, .2, { emissive: 0x1b472c, emissiveIntensity: .3 });

    [-1, 1].forEach(function (side) {
      var bud = new T.Group();
      bud.position.set(side * .58, .04, side * .045);
      bud.rotation.z = side * -.12;
      bud.rotation.y = side * .13;
      g.add(bud);

      // Compact ergonomic shell, slightly flattened face and a short stem.
      var body = add(bud, new T.SphereGeometry(1, 48, 32), pearl, 0, .2, 0);
      body.scale.set(.36, .43, .285);
      var face = add(bud, new T.SphereGeometry(1, 40, 28), pearlFace, -side * .045, .25, .19);
      face.scale.set(.235, .275, .105);
      var seam = add(bud, new T.TorusGeometry(.205, .012, 8, 48), pearlShade, -side * .045, .25, .275);
      seam.scale.y = 1.14;
      add(bud, new T.CircleGeometry(.068, 28), graphite, side * .14, .42, .27);
      add(bud, new T.SphereGeometry(.024, 16, 12), status, -side * .18, .2, .27);

      var stem = add(bud, new T.CapsuleGeometry(.085, .32, 10, 22), pearl, 0, -.25, -.015);
      stem.rotation.z = side * .035;
      var endCap = add(bud, new T.SphereGeometry(.09, 24, 16), pearlShade, 0, -.5, -.015);
      endCap.scale.set(1, .44, .82);
      add(bud, new T.TorusGeometry(.071, .012, 8, 32), metal, 0, -.52, .045);

      // Angled nozzle and a soft silicone tip, scaled down from the shell.
      var nozzle = add(bud, new T.CylinderGeometry(.105, .135, .18, 32), pearlShade, -side * .28, .14, .015);
      nozzle.rotation.z = side * Math.PI / 2;
      var tip = add(bud, new T.SphereGeometry(.135, 32, 22), silicone, -side * .4, .14, .015);
      tip.scale.set(.52, .82, .82);
      var tipRim = add(bud, new T.TorusGeometry(.12, .014, 8, 32), graphite, -side * .365, .14, .02);
      tipRim.rotation.y = Math.PI / 2;
    });

    function roundedCase(width, height, depth, radius, material, x, y, z) {
      var shape = new T.Shape();
      var l = -width / 2, r = width / 2, b = -height / 2, t = height / 2;
      shape.moveTo(l + radius, b);
      shape.lineTo(r - radius, b); shape.quadraticCurveTo(r, b, r, b + radius);
      shape.lineTo(r, t - radius); shape.quadraticCurveTo(r, t, r - radius, t);
      shape.lineTo(l + radius, t); shape.quadraticCurveTo(l, t, l, t - radius);
      shape.lineTo(l, b + radius); shape.quadraticCurveTo(l, b, l + radius, b);
      var geometry = new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: .045, bevelThickness: .045, curveSegments: 8 });
      var mesh = add(g, geometry, material, x, y, z);
      mesh.position.z -= depth / 2;
      return mesh;
    }

    // Open charging case below the buds, with two molded charging wells.
    roundedCase(1.72, .68, .5, .2, pearlFace, 0, -.91, -.015);
    roundedCase(1.58, .14, .4, .07, pearlShade, 0, -.48, -.1);
    roundedCase(1.56, .12, .37, .06, pearlFace, 0, -.4, -.24);
    var hinge = add(g, new T.CylinderGeometry(.035, .035, 1.22, 24), metal, 0, -.51, -.29);
    hinge.rotation.z = Math.PI / 2;
    [-.42, .42].forEach(function (x) {
      var well = add(g, new T.SphereGeometry(1, 36, 24), pearlShade, x, -.54, .135);
      well.scale.set(.36, .15, .105);
      var seat = add(g, new T.SphereGeometry(1, 32, 20), pearl, x, -.56, .19);
      seat.scale.set(.28, .085, .05);
    });
    var led = add(g, new T.SphereGeometry(.024, 16, 12), status, -.28, -1.0, .265);
    led.material = standard(0x45f27e, .2, .05, { emissive: 0x13b94a, emissiveIntensity: 1.3 });
    return g;
  }

  function buildI3Pro() {
    var g = new T.Group();
    g.name = "i3";
    var grille = standard(0x171c22, .92, .05);
    var shell = new T.MeshPhysicalMaterial({ color: 0x384654, metalness: .26, roughness: .2, transparent: true, opacity: .78, transmission: .08, thickness: .12, clearcoat: .95, clearcoatRoughness: .1, side: T.DoubleSide });
    var dark = standard(0x080b10, .25, .44);
    var metal = standard(0x75818d, .22, .8);
    var panel = standard(0x1d232b, .3, .68);
    var red = standard(0xe02b36, .35, .4, { emissive: 0x65111b, emissiveIntensity: .45 });
    var ledCyan = new T.MeshBasicMaterial({ color: 0x40d9ff, transparent: true, opacity: .82 });
    var ledBlue = new T.MeshBasicMaterial({ color: 0x3978ff, transparent: true, opacity: .8 });
    var ledViolet = new T.MeshBasicMaterial({ color: 0xb044ff, transparent: true, opacity: .82 });

    // Rounded acoustic base and dark perforated speaker grille.
    add(g, new T.CylinderGeometry(.66, .7, .68, 64), grille, 0, -.73, 0);
    var lowerTrim = add(g, new T.TorusGeometry(.665, .025, 12, 64), metal, 0, -1.075, 0);
    lowerTrim.rotation.x = Math.PI / 2;
    var upperTrim = add(g, new T.TorusGeometry(.65, .028, 12, 64), metal, 0, -.39, 0);
    upperTrim.rotation.x = Math.PI / 2;
    var holeMat = standard(0x59616a, .88, .03);
    for (var row = 0; row < 8; row++) {
      var yy = -.98 + row * .071;
      var count = 46;
      for (var col = 0; col < count; col++) {
        var a = (col / count) * Math.PI * 2;
        var dot = add(g, new T.SphereGeometry(.012, 6, 5), holeMat, Math.cos(a) * .686, yy, Math.sin(a) * .686);
        dot.scale.z = .42;
      }
    }

    // Transparent upper glass with an internal cyan-to-violet light ring.
    add(g, new T.CylinderGeometry(.65, .65, 1.25, 64, 1, false), shell, 0, .23, 0);
    var top = add(g, new T.SphereGeometry(1, 48, 24), dark, 0, .79, 0);
    top.scale.set(.65, .13, .65);
    add(g, new T.CylinderGeometry(.43, .43, .035, 56), panel, 0, .91, 0);
    var topButtonRing = add(g, new T.TorusGeometry(.43, .015, 8, 56), metal, 0, .93, 0);
    topButtonRing.rotation.x = Math.PI / 2;
    [[-.17, ledCyan], [0, ledBlue], [.17, ledViolet]].forEach(function (entry) {
      add(g, new T.CylinderGeometry(.657, .657, .075, 64), entry[1], 0, .08 + entry[0], 0);
    });

    // Tactile vertical control on the front of the glass enclosure.
    var controlFrame = add(g, new T.SphereGeometry(1, 40, 24), dark, -.37, .32, .53);
    controlFrame.scale.set(.19, .46, .09);
    var control = add(g, new T.SphereGeometry(1, 40, 24), panel, -.37, .32, .605);
    control.scale.set(.135, .36, .055);
    var controlRing = add(g, new T.TorusGeometry(.13, .018, 10, 48), metal, -.37, .32, .655);
    controlRing.scale.y = 2.72;
    add(g, new T.SphereGeometry(.018, 12, 10), red, -.37, .05, .67);
    return g;
  }

  window.WANOS_PROCEDURAL_MODELS = {
    x7: buildX7Elite,
    soundpro: buildSoundPro,
    i3: buildI3Pro
  };
})();
