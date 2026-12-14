// Hero rig built from the character sheet (atlas + anchors, units = sheet px)
(function () {
  "use strict";
  const META = {"k": 0.6, "head_smile": {"r": [1, 1, 210, 165], "s": [350, 275], "a": [185, 255]}, "head_wink": {"r": [213, 1, 210, 165], "s": [350, 275], "a": [185, 255]}, "head_laugh": {"r": [425, 1, 210, 165], "s": [350, 275], "a": [185, 255]}, "head_wow": {"r": [637, 1, 210, 165], "s": [350, 275], "a": [185, 255]}, "head_angry": {"r": [1, 168, 210, 165], "s": [350, 275], "a": [185, 255]}, "hat": {"r": [213, 168, 116, 123], "s": [192, 204], "a": [96, 102]}, "hoodie": {"r": [331, 168, 118, 119], "s": [196, 198], "a": [92, 40]}, "shin": {"r": [451, 168, 62, 119], "s": [102, 197], "a": [44, 12]}, "arm_thumb": {"r": [515, 168, 74, 94], "s": [122, 156], "a": [30, 12]}, "farm": {"r": [591, 168, 42, 75], "s": [70, 124], "a": [32, 6]}, "thigh": {"r": [635, 168, 62, 72], "s": [102, 120], "a": [44, 12]}, "hand_peace": {"r": [699, 168, 44, 62], "s": [73, 102], "a": [38, 96]}, "hand_thumb": {"r": [745, 168, 47, 59], "s": [78, 97], "a": [30, 80]}, "uarm": {"r": [794, 168, 42, 47], "s": [70, 78], "a": [30, 10]}, "farm_nf": {"r": [838, 168, 42, 46], "s": [70, 76], "a": [32, 6]}};
  function HeroRig(img) {
    const K = META.k;
    const dark = document.createElement("canvas"); dark.width = img.width; dark.height = img.height;
    const dc = dark.getContext("2d"); dc.drawImage(img, 0, 0); dc.globalCompositeOperation = "source-atop"; dc.fillStyle = "rgba(20,24,60,.28)"; dc.fillRect(0, 0, dark.width, dark.height);
    const HIP = -272, NECK = -400;
    const SH_FAR = [-48, NECK + 30], SH_NEAR = [52, NECK + 30], HIP_FAR = [-20, HIP], HIP_NEAR = [16, HIP];
    const UARM = 56, FARM = 112, THIGH = 96;
    function part(ctx, name, x, y, rot, far, sc) {
      const m = META[name]; if (!m) return;
      ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sc) ctx.scale(sc, sc);
      ctx.drawImage(far ? dark : img, m.r[0], m.r[1], m.r[2], m.r[3], -m.a[0], -m.a[1], m.s[0], m.s[1]);
      ctx.restore();
    }
    const seg = (p, a, len) => [p[0] + Math.sin(a) * len, p[1] + Math.cos(a) * len];
    function leg(ctx, hip, [th, sh], far) {
      const knee = seg(hip, th, THIGH);
      part(ctx, "thigh", hip[0], hip[1], -th, far);
      part(ctx, "shin", knee[0], knee[1], -(th + sh), far);
    }
    function arm(ctx, s, [u, f], far, special) {
      if (special === "thumb") { part(ctx, "arm_thumb", s[0], s[1], -u, far); return; }
      const el = seg(s, u, UARM);
      if (special === "peace") {
        part(ctx, "farm_nf", el[0], el[1], -(u + f), far);
        const w = seg(el, u + f, 66);
        part(ctx, "hand_peace", w[0], w[1], -(u + f) + Math.PI, far);
      } else part(ctx, "farm", el[0], el[1], -(u + f), far);
      part(ctx, "uarm", s[0], s[1], -u, far);
    }
    // pose: {legs:[[th,sh] near, far], arms:[[u,f] near, far], expr, tilt, near, far, hat}
    function draw(ctx, P) {
      arm(ctx, SH_FAR, P.arms[1], true, P.far);
      part(ctx, "hat", -70, NECK + 130, -0.35, false, 0.8);
      leg(ctx, HIP_FAR, P.legs[1], true);
      leg(ctx, HIP_NEAR, P.legs[0], false);
      part(ctx, "hoodie", 0, NECK, 0, false);
      part(ctx, "head_" + (P.expr || "smile"), 6, NECK + 14, P.tilt || 0, false);
      arm(ctx, SH_NEAR, P.arms[0], false, P.near);
    }
    return { draw, HEIGHT: 660 };
  }
  window.HeroRig = HeroRig;
})();
