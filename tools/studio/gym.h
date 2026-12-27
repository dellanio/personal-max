#pragma once
#include "athlete.h"
constexpr int teal = 0x0d939a, mint = 0x66dbc4, baseDark = 0x273c52, rubber = 0x27323e, silver = 0xa7bbc9,
              yellow = 0xf9b626;
void weight(V a, V b, F radius, int c = ink) {
  rod(a, b, radius, c, 12, 24);
  stage.shadow((a + b) * .5, radius);
}
void footBar(V o, V dir, F l, F r = .031) {
  rod(o - dir * l, o + dir * l, r, blue);
  for (int s : both) {
    V e = o + dir * (s * l);
    rod(e, e + dir * (.044 * s), r + .009, black);
    stage.shadow(e, .072);
  }
  stage.shadow(o, .085);
}
void board(V p, B b, F w, F h, F d, int color = navy) { box(p, b, {w / 2, h / 2, d / 2}, color); }
void stepper(V center, F height = .29, F width = .86, F depth = .44, B b = I) {
  board(center + b.y * (height - .045), b, width, .084, depth, ink);
  board(center + b.y * (height - .052), b, width + .004, .012, depth + .004, teal);
  board(center + b.y * (height - .003), b, width - .01, .007, depth - .012, black);
  for (int s : both) {
    V x = center + b.x * (s * (width * .5 - .1));
    board(x + b.y * (height * .5 - .029), b, .105, height - .06, depth * .66, blue);
    board(x + b.y * .026, b, .17, .052, depth * .97, rubber);
    stage.shadow(x, .16);
  }
}
void plyobox(V c, F h, F side = .64) {
  board(c + Y * (h * .5), I, side, h, side, ink);
  board(c + Y * (h - .025), I, side + .003, .041, side + .003, blue);
  for (int s : both) {
    V mid = c + Y * (h * .49) + X * (s * side * .5);
    for (F z : {-.23f, .23f}) board(mid + Z * z, I, .006, h * .94, .013, teal);
    board(mid + Y * .05, I, .008, .042, .18, black);
    for (F z : {-.13f, .13f}) stage.shadow(c + Z * z + X * (s * .145), .19);
  }
}
void med(V pos, F r = .13) {
  ball(pos, r, teal, 12, 26);
  for (F yaw : {0.f, 64.f, 125.f}) {
    B b = I.yaw(yaw).roll(30);
    tube(42, [&](F x) { return pos + (b.x * sn(360 * x) + b.y * cs(360 * x)) * r; }, r * .025, navy);
  }
  stage.shadow(pos, r);
}
void swiss(V c, F r = .31) {
  ball(c, r, teal, 26, 34);
  for (int i = -4; i <= 4; i++) {
    F dy = r * i * .185;
    F radius = sqrt(r * r - dy * dy);
    tube(48, [&](F x) { return c + V(cs(360 * x) * radius, dy, sn(360 * x) * radius); }, .0019, 0x21737d);
  }
  stage.shadow(c, r);
}
void roller(V c, F length = .34, F rad = .075, V dir = X) {
  rod(c - dir * (length * .5), c + dir * (length * .5), rad, teal, 10, 28);
  for (int s : both) {
    V end = c + dir * (length * s * .5);
    rod(end - dir * (.012 * s), end + dir * (.002 * s), rad + .001, navy);
    rod(end, end + dir * (.003 * s), rad * .64, blue);
    rod(end, end + dir * (.004 * s), rad * .38, black);
  }
  stage.shadow(c, rad * 1.2);
}
void strap(V a, V hand, int side = 1) {
  V v = hand - a;
  V end = a + v.unit() * (v.len() - .125);
  rod(a, end, .011, black);
  rod(a + v * .51, a + v * .77, .012, yellow);
  rod(end, hand + X * .071, .0074, ink);
  rod(end, hand - X * .071, .0074, ink);
  rod(hand - X * .076, hand + X * .076, .020, black);
}
void band(V a, V b, F radius = .009) {
  rod(a, b, radius, teal);
  for (auto p : {a, b}) ball(p, radius, teal);
}
void wall(F z, F height = 1.78, F width = 1.04) {
  board({0, height * .5, z + .028}, I, width, height, .054, 0xb8c9d7);
  board({0, .046, z + .015}, I, width, .092, .042, 0x708ba0);
  board({0, height - .04, z + .01}, I, width, .009, .041, white);
}
void rack(V p, F height = 2, F width = .64) {
  footBar(p + Y * .041, X, width * .5);
  board(p + Y * (height * .5), I, .057, height, .074, blue);
  for (int i = 1; i < int(height * 9); i++) {
    rod(p + V(0, i * .102, -.043), p + V(0, i * .102, -.036), .007, navy);
  }
}
void groundLine(V a, V b, int c = teal, F w = .016) {
  V d = b - a;
  auto dir = axis(Y, d);
  board((a + b) * .5, dir, d.len(), .005, w, c);
}
void cone(V p, F r = .075) {
  loft(p, I,
       {{0, r, r}, {.014, r, r}, {.022, r * .72, r * .72}, {r * 1.6, r * .25, r * .25}, {r * 1.63, 0, 0}},
       orange);
  rod(p + Y * (r * 1.0), p + Y * (r * 1.19), r * .45, white);
  stage.shadow(p, r);
}
void sled(V c, bool push = true) {
  for (int s : both) {
    V mid = c + X * (s * .235);
    board(mid + Y * .048, I, .067, .075, .66, navy);
    stage.shadow(mid, .145);
    stage.shadow(mid + Z * .21, .116);
    stage.shadow(mid - Z * .21, .116);
    if (push) {
      V root = mid - Z * .26;
      rod(root + Y * .056, root + Y * 1.04, .029, blue);
      rod(root + Y * .79, root + Y * 1.07, .031, navy);
      rod(root + Y * 1.07, root + Y * 1.08, .033, teal);
    }
  }
  board(c + Y * .081, I, .48, .061, .44, ink);
  rod(c + Y * .1, c + Y * .44, .026, steel);
  for (int i = 0; i < 3; i++)
    rod(c + Y * (.12 + i * .054), c + Y * (.17 + i * .054), .18, i == 1 ? teal : rubber);
}
void slamHold(Pose& p, V center, F r = .13) {
  med(center, r);
  for (int s : both) p.reach(s, center + p.trunk.x * (s * r * .89), p.trunk * V(.47 * s, -1, -.18), false);
}
void walk(Pose& p, F t, F span = .27, F lift = .135, F width = .125, bool back = false) {
  for (int s : both) {
    F x = frac(t + (s > 0 ? .5f : 0.f)), k = x * 2;
    F a = x < .5 ? 1 - 2 * k : -1 + 2 * smooth(k - 1), l = x < .5 ? 0 : wave(k - 1);
    p.plant(s,
            p.p + Y * (ankleY - p.p.y + l * lift) + p.hips.z * (a * span * (back ? -1 : 1)) +
                p.hips.x * (s * width),
            p.hips.z, p.hips.yaw(5 * s).pitch(22 * l));
  }
}
void ropeJump(Pose& p, F t, int variation) {
  // Lowest point at mid flight. The arms keep the handles just outside the hips.
  F r = variation == 6 ? .212 : .108;
  F j = variation == 6 ? pulse(t, .047, .47, .523, .945) : pulse(t, .16, .49, .51, .84),
    dip = wave(2 * t) * .023;
  F phase = 360 * (t - .5);
  if (variation == 6) phase = 720 * (t - .5) + 180;
  F offset = variation == 5 ? .27 * sn(t * 180) : 0;
  p.body(.931 + j * r - dip, 4, 0, offset);
  F twist = variation == 3 ? wave(t) : 0;
  for (int s : both) {
    F kick = (variation == 1 && s == 1) ? .19 : (variation == 4 && s == -1) ? .088 : 0;
    p.foot(s, {offset + s * .088, ankleY + j * (r + .038) + kick, -kick * .87}, j * 11 + kick * 77);
    p.reach(s, p.p + V(s * (.335 - .485 * twist), .052 - .045 * cs(phase), .14 + .044 * sn(phase)),
            {s * .3, -.25, -1});
    rod(p.hand(s) - Z * .062, p.hand(s) + Z * .06, .016, navy);
  }
  V m = (p.hand(-1) + p.hand(1)) * .5 + Z * .06;
  V ra = p.hand(1) + Z * .06 - m;
  F side = variation == 2 ? .65 * sn(phase) : 0;
  V dir = V(side, -cs(phase), -sn(phase)).unit();
  tube(
      52, [&](F v) { return m + ra * cs(180 * v) + dir * ((1.039 - .072 * cs(phase)) * sn(180 * v)); }, .007,
      teal);
}
void supine(Pose& p, F raise = 0, F y = .136, F forward = 0) {
  p.body(y, -90 + raise, forward);
  p.hips = I.pitch(-90);
  p.gaze = min(9.f, raise * .3f);
}
void sit(Pose& p, F h = .52, F lean = 0, F f = 0) {
  p.body(h, lean, f);
  for (int s : both) p.foot(s, {s * .148, ankleY, f + .45});
  p.rest();
}
void supportBehind(Pose& p, F width = .3) {
  for (int s : both) {
    V sh = p.shoulder(s);
    F dx = s * width - sh.x;
    F dh = sh.y - .04;
    F dz = sqrtf(max(.002f, .64f * .64f - dx * dx - dh * dh));
    p.reach(s, {s * width, .04, sh.z - dz}, {s * .32, .07, -1}, true);
    p.arm(s).wrist = I.pitch(90);
  }
}
void handsChest(Pose& p, F depth = .23) {
  for (int s : both) p.aim(s, p.clavicle() + p.trunk * V(s * .044, -.09, depth));
}
