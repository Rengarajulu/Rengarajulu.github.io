// Hero sprites cut from the character sheet (pose frames + feet anchors, units = sheet px)
(function () {
  "use strict";
  const META = {"idle": {"r": [171, 1, 107, 244], "a": [52.5, 242.0]}, "walk": {"r": [280, 1, 134, 244], "a": [65.4, 242.0]}, "run": {"r": [558, 1, 156, 227], "a": [79.2, 225.0]}, "jump": {"r": [1, 1, 168, 247], "a": [85.5, 245.0]}, "fall": {"r": [716, 1, 189, 227], "a": [107.3, 225.0]}, "crouch": {"r": [298, 250, 125, 200], "a": [60.9, 198.0]}, "wince": {"r": [425, 250, 156, 197], "a": [83.5, 195.0]}, "climb": {"r": [1, 250, 139, 223], "a": [71.0, 221.0]}, "swim": {"r": [748, 250, 221, 176], "a": [112.8, 85.6]}, "hurt": {"r": [142, 250, 154, 219], "a": [87.4, 217.0]}, "victory": {"r": [416, 1, 140, 236], "a": [65.9, 234.0]}, "dizzy": {"r": [583, 250, 163, 194], "a": [87.1, 192.0]}};
  function HeroSprites(img) {
    function draw(ctx, name, center) {
      const m = META[name] || META.idle;
      const ay = center ? m.a[1] : m.a[1];
      ctx.drawImage(img, m.r[0], m.r[1], m.r[2], m.r[3], -m.a[0], -ay, m.r[2], m.r[3]);
    }
    return { draw, has: (n) => !!META[n] };
  }
  window.HeroSprites = HeroSprites;
})();
