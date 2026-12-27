#pragma once
void ropePractice(Pose& p, F t, int type) {
  F q = frac(t * 2), spin = 360 * (q - .5);
  F high = pulse(q, .16, .49, .51, .84), low = .032 * wave(2 * q);
  F change = sm(q, .19, .813);
  int side = t < .5 ? 1 : -1;
  F amount = type == 113 ? .263 : .07;
  F x = type == 112 ? 0 : side * (2 * change - 1) * amount;
  F ck = type == 112 ? pulse(t, .039, .194, .314, .453) : 0;
  p.body(.933 + .097 * high - low, 4, 0, x);
  for (int s : both) {
    F light = type == 111 ? .05f * (1 + side * s * (1 - 2 * change)) : 0;
    p.foot(s, {x + .093 * s, ankleY + .128 * high + light, -.76 * light}, 14 * high + 151 * light);
    V c = p.p + V(s * (.332 - .526 * ck), .053 - .055 * cs(spin) + s * .067 * ck,
                  .114 + .194 * ck + .071 * sn(spin));
    p.reach(s, c, {s * .31, -.67, -1});
    grip(p.hand(s), Z, .063);
  }
  V m = (p.hand(-1) + p.hand(1)) * .5 + Z * .055;
  V w = p.hand(1) + Z * .055 - m;
  V d = {0, -cs(spin), -sn(spin)};
  tube(
      60,
      [&](F v) {
        F s = sn(180 * v);
        return m + w * cs(180 * v) + X * (.462 * ck * sn(v * 360) * s) + d * ((1.029 - .063 * cs(spin)) * s);
      },
      .0073, teal);
}
void ropes(Pose& p, F time, int variant, F length = 2.371) {
  F height = p.p.y + .23;
  V anchor = {0, .093, length};
  footBar({0, .05, length}, X, .202, .045);
  post(anchor, anchor + Y * .097, .047);
  for (int s : both) {
    F phase = 360 * time + (variant == 114 && s < 0 ? 180 : 0);
    F delta = variant == 116 ? sn(phase) * .174 : (variant == 226 ? sn(phase) * .286 : 0);
    F lift = variant == 226 ? 0 : .216 * cs(phase);
    V c = p.p + V(s * (.34 + (variant == 116 ? delta : 0)) + (variant == 226 ? delta : 0), .222 + lift,
                  .651 - .067 * cs(phase));
    p.aim(s, c);
    V start = p.hand(s) + Z * .073;
    grip(p.hand(s), Z, .083);
    V end = anchor + X * (s * .081);
    tube(
        62,
        [&](F v) {
          V pos = mix(start, end, v);
          F theta = phase - v * 882;
          F amp = (1 - v) * sm(v, 0, .166);
          pos.y -= .445 * sn(v * 180);
          if (variant != 226) pos.y += amp * (.253 * cs(theta) - lift);
          if (variant == 116 || variant == 226)
            pos.x += amp * ((variant == 116 ? s : 1) * ((variant == 116 ? .188 : .32) * sn(theta) - delta));
          pos.y = max(.024f, pos.y);
          if (v > .05 && v < .95) stage.shadow(pos, .043);
          return pos;
        },
        .023, navy);
    rod(end - Y * .014, end + Y * .054, .024, teal);
  }
}
