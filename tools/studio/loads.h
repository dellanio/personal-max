#pragma once
void dumb(V h, V axisBar = X, F scale = 1) {
  V d = axisBar.unit() * scale;
  rod(h - d * .111, h + d * .111, .017 * scale, silver);
  for (int s : both) {
    V a = d * s;
    weight(h + a * .082, h + a * .092, .054 * scale, blue);
    weight(h + a * .092, h + a * .15, .092 * scale, navy);
    weight(h + a * .113, h + a * .124, .093 * scale, teal);
    rod(h + a * .149, h + a * .157, .043 * scale, steel);
    rod(h + a * .155, h + a * .16, .026 * scale, ink);
  }
}
void kb(V h, V down = -Y, V dir = X, F scale = 1) {
  V b = down.unit() * scale, w = (dir - down.unit() * dir.dot(down.unit())).unit() * scale;
  if (w.q() < .1) w = axis(down).x * scale;
  V c = h + b * .158;
  ball(c, .103 * scale, blue, 20, 25);
  rod(c + b * .065, c + b * .092, .074 * scale, navy);
  rod(h + w * .094, h - w * .094, .017 * scale, black);
  for (int s : both) {
    V base = h + w * (s * .094);
    capsule(base, base + w * (s * .015) + b * .061, .017 * scale, black);
    capsule(base + w * (s * .015) + b * .061, c + w * (s * .048), .018 * scale, navy);
    V across = b.cross(w).unit() * s;
    rod(c + across * (.096 * scale), c + across * (.101 * scale), .036 * scale, teal);
  }
  stage.shadow(c, .105 * scale);
}
void goblet(Pose& p, bool dumbbell = false, F high = -.138, F depth = .279) {
  V c = p.clavicle() + p.trunk * V(0, high, depth);
  for (int s : both) p.aim(s, c + p.trunk * V(s * .092, 0, 0));
  if (dumbbell)
    dumb(c - p.trunk.y * .092, p.trunk.y);
  else
    kb(c + p.trunk.y * .045, -p.trunk.y, p.trunk.x);
}
void loopBand(V a, V b, F r = .063) {
  V d = b - a;
  B f = axis(d, Z);
  V n = f.x;
  V e = f.y;
  for (int s : both) band(a + n * (s * r), b + n * (s * r), .014);
  for (int s : both)
    tube(
        15, [&](F t) { return (s == 1 ? b : a) + r * (n * cs(t * 180) + e * (s * sn(t * 180))); }, .014,
        teal);
}
void kneesBand(Pose& p, F up = .26) {
  loopBand(mix(p.knee(-1), p.hip(-1), up), mix(p.knee(1), p.hip(1), up), .089);
}
void waist(Pose& p, V tether) {
  V a = p.p + p.trunk.y * .116;
  tube(30, [&](F t) { return a + p.trunk * V(.16 * sn(t * 360), 0, .12 * cs(t * 360)); }, .027, navy);
  V b = a + (tether - a).unit() * .15;
  band(tether, b, .017);
  rack({tether.x, 0, tether.z}, tether.y + .13, .385);
}
void hooks(F z, F height = 2.118, F w = .317) {
  rod({-w, height, z}, {w, height, z}, .028, blue);
  for (int s : both) rod({s * .128, height, z}, {s * .128, height - .057, z}, .016, teal);
}
void footLoop(Pose& p, int s) {
  B b = p.leg(s).shoe;
  V sole = p.ankle(s) + b * V(0, -.08, .104);
  for (int side : both) {
    V edge = sole + b.x * (side * .055);
    V guide = edge + b.y * .096;
    band(edge, guide, .01);
    band(guide, p.hand(s) + b.x * (side * .013), .01);
  }
  band(sole - b.x * .055, sole + b.x * .055, .01);
}
void harness(Pose& p, F z, F height = 2.118) {
  hooks(z, height);
  for (int s : both) strap({s * .128, height - .05, z}, p.hand(s));
}
void suspensionAssist(Pose& p, F dip, F hook = .896, F length = .911) {
  for (int s : both) {
    F z = .466 - .191 * dip;
    V target = {s * .242, 2.068 - sqrtf(max(.008f, length * length - powf(hook - z, 2))), z};
    p.reach(s, target, {s * .27, -.91, -.76});
  }
  harness(p, hook);
}
void rackHold(Pose& p, int s, bool dumbbell = true, F lifted = 0, bool upsideDown = false) {
  V pos =
      p.shoulder(s) + p.trunk * V(s * (.041 - .034 * lifted), .077 + .558 * lifted, .145 - .093 * lifted);
  p.reach(s, pos, p.trunk * V(s * .69, -1, .25));
  if (dumbbell)
    dumb(p.hand(s), p.trunk.z);
  else
    kb(p.hand(s), p.trunk * V(.63 * s, upsideDown ? 1 : -.97, -.48), p.trunk.z, .83);
}
void hinge(Pose& p, F bend, F depth = .19, F tilt = 65) {
  p.body(.952 - depth * bend, 2 + tilt * bend, -.295 * bend);
  p.feet(.19, 0, 11);
}
void march(Pose& p, F t, F height = .394) {
  p.body(.946 + .009 * wave(2 * t), 2, 0, -.057 * sn(t * 360));
  for (int s : both) {
    F k = max(0.f, s * sn(t * 360));
    p.foot(s, {s * .108, ankleY + k * k * height, .417 * k}, 4 * k);
  }
  swingArms(p, -sn(t * 360));
}
void crawl(Pose& p, F t, F advance, F side, F lift = .092) {
  V c = {side, .519 + lift * .19, advance};
  p.body(c.y, 74, c.z, c.x);
  p.gaze = -6;
  for (int s : both) {
    F phase = frac(t + (s == 1 ? .5f : 0));
    for (int h : both) {
      F q = frac(phase + (h == -1 ? .5f : 0)) * 2;
      F k = q < 1 ? 1 - 2 * q : 2 * smooth(q - 1) - 1, up = q < 1 ? 0 : wave(q - 1);
      V step = {side == 0 ? 0 : .096 * k, 0, side == 0 ? .115 * k : 0};
      if (h == 1)
        palm(p, s, V(side + s * .229, .046 + up * lift, .573 + advance) + step);
      else
        p.plant(s, V(side + s * .149, .211 + up * lift * .8, advance - .411) + step, {0, -1, .74},
                I.pitch(70));
    }
  }
}
void seatRise(Pose& p, F rise, F freeLeg = 0) {
  p.body(.523 + .415 * rise, 7 + 27 * wave(rise), -.312 + .312 * rise);
  p.foot(1, {.121, .087, 0});
  p.foot(-1, {-.125, .087 + .205 * freeLeg, .225 + .268 * freeLeg});
  stepper(-Z * .361, .397, .745, .429);
}
