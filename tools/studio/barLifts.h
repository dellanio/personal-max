#pragma once
void trapBar(Pose& p, F k) {
  p.body(.568 + .377 * k, 41 - 36 * k, -.295 + .295 * k);
  p.feet(.166, 0, 11);
  V origin = p.clavicle() - Y * .75f;
  origin.z = .067;
  V h = origin + Y * .117;
  for (int s : both) {
    V side = origin + X * (s * .52);
    for (int r : both) {
      V corner = origin + V(.268 * s, 0, .363 * r);
      post(side, corner, .019, steel);
      post(corner, corner - X * (.268 * s), .019, silver);
      V stand = origin + V(.334 * s, 0, .233 * r);
      post(stand, stand + Y * .117, .018, steel);
      post(stand, stand + X * (s * .027), .021, navy);
    }
    post(side, side + X * (s * .397), .026, silver);
    F radius = .215;
    plateStack(side + X * (s * .126), X * s, radius, 2);
    V palm = h + X * (s * .334);
    grip(palm, Z, .256);
    p.reach(s, palm, {s * .54, .238, -.98});
  }
}
void backBar(Pose& p, F r = .167) {
  V bar = p.clavicle() + p.trunk * V(0, .012, -.095);
  barbell(bar, X, r, 1.969);
  for (int s : both) p.reach(s, bar + X * (s * .407), p.trunk * V(s * .508, -1, -.579));
}
void barBridge(Pose& p, F k, bool machine = false) {
  F h = .265 + .276 * k;
  F angle = angleUp(.551 - h, .532);
  supine(p, angle, h, .532 * (cs(angle) - 1));
  p.gaze = 19 - angle * .21;
  stepper(-Z * .618, .409, .969, .373);
  for (int s : both) {
    if (s == 1 || machine)
      p.plant(s, {s * .156, .087, .454}, Y, I.yaw(s * 7));
    else
      p.stride(s, 42 + 7 * k, -41 + 3 * k, 33);
  }
  if (!machine) {
    V bar = p.p + V(0, .176, -.043);
    barbell(bar, X, .201, 1.92);
    rod(bar - X * .203, bar + X * .203, .059, blue);
    for (int s : both) p.reach(s, bar + X * (s * .255), V(s * .905, -.369, -.691));
  }
}
void benchPress(Pose& p, F k, bool floorPress) {
  if (floorPress) {
    supine(p);
    bentKnees(p);
  } else
    flatBench(p, -15);
  F depth = floorPress ? .231 : .198;
  V h = p.clavicle() + V(0, depth + (.613 - depth) * k, .114 - .108 * k);
  for (int s : both) p.reach(s, h + X * (s * .352), V(s * .542, -.943, .653));
  barbell(h, X, .192, 2.086, 1);
}
