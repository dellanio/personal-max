#pragma once
void swissPass(Pose& p, F t) {
  F k = pulse(t, .01, .43, .57, .989), arms = sm(t, .426, .574);
  supine(p, 35 * k);
  F theta = 8 + 86 * k;
  V between = {0, .138 + .797 * sn(theta), .797 * cs(theta)};
  F angle = 8 + 121 * k;
  V above = p.clavicle() + V(0, .616 * sn(angle), -.616 * cs(angle));
  for (int s : both) {
    F gap = .191 + .069 * (1 - k) * (1 - arms) + .086 * k;
    V ankle = between + X * (s * gap);
    p.plant(s, ankle, Y + Z, I.pitch(-65 + 76 * k));
    p.reach(s, above + X * (s * (.238 - .068 * arms)), V(s * .46, .099, -1), false);
  }
  swiss(mix(between, above, arms), .227);
}
void supportFeet(Pose& p, F hook, F high = 1.653) {
  hooks(hook, high, .273);
  for (int s : both) {
    V q = p.ankle(s) + p.leg(s).shoe * V(0, -.025, .071);
    strap({s * .128, high - .05, hook}, q);
    tube(
        28, [&](F v) { return q + p.leg(s).shoe * V(.061 * sn(v * 360), .077 * cs(v * 360), 0); }, .011,
        navy);
  }
}
void coreFolds(Pose& p, F amount, bool up, int side = 0, bool useBall = false) {
  F z = .841 + (up ? .219 : .188) * amount;
  F y = .536 + (up ? .56 : .119) * amount;
  F lean = 90 + angleUp(y - .679, .532);
  F shift = side * amount;
  p.body(y, lean, z, .078 * shift);
  p.gaze = -5;
  p.hips = I.yaw(23 * shift);
  p.trunk = p.trunk.roll(-8 * shift);
  for (int s : both) {
    V foot = {s * .153 + .311 * shift, .354 + amount * (up ? .104 : .163) + s * .056 * shift,
              .008 + (up ? .476 : .527) * amount};
    p.plant(s, foot, {shift * .88, -.48, 1}, I.yaw(31 * shift).pitch(66 + 45 * amount));
    palm(p, s, {s * .22, .043, 1.396 + .019 * amount});
  }
  if (useBall) {
    V center = {0, .247, .056 + .419 * amount};
    swiss(center, .247);
    for (int s : both)
      p.plant(s, {s * .133, .542, -.032 + .618 * amount}, V(0, -.561, 1), I.pitch(82 + 56 * amount));
  } else
    supportFeet(p, .149);
}
void ballPlank(Pose& p, F t) {
  straight(p, .874, .211);
  V c = {.083 * cs(360 * t), .291, 1.243 + .104 * sn(360 * t)};
  for (int s : both) {
    V elbow = c + V(s * .153, .292, -.054);
    forearm(p, s, elbow, V(-.282 * s, .192, 1));
  }
  swiss(c, .291);
}
void ballRoll(Pose& p, F k) {
  F thigh = 20 + 34 * k;
  p.body(.062 + .437 * cs(thigh), 42 + 16 * k, .437 * sn(thigh));
  p.gaze = -8;
  for (int s : both) {
    ankleKnee(p, s, {.16 * s, .062, 0});
    V sh = p.shoulder(s);
    F reach = sqrtf(max(.001f, .31f * .31f - powf(sh.y - .573f, 2)));
    V e = {s * .168, .573, sh.z + reach};
    forearm(p, s, e, V(-.229 * s, .094, 1));
  }
  swiss({0, .281, p.elbow(1).z + .106}, .281);
}
void armRelease(Pose& p, F k, bool front, bool fore) {
  F h = fore ? 0 : .557, z = fore ? .734 : .65;
  F move = .188 * k;
  if (!fore) stepper(Z * z, h, .91, .584);
  if (fore) {
    p.body(.471, 85, move - .18);
    p.gaze = -12;
    for (int s : both) ankleKnee(p, s, {s * .147, .064, move - .18});
    V e = p.shoulder(1) + V(0, -.31, .017);
    forearm(p, 1, e, Z);
    p.arm(1).open = true;
    p.arm(1).wrist = I.pitch(90).yaw(180);
    palm(p, -1, {-.261, .042, p.shoulder(-1).z + .069}, V(-.382, -.123, -1));
    roller({.192, .078, e.z + .254 - .166 * k}, .335, .078);
  } else {
    p.body(.49, 61, move - .171);
    p.gaze = -21;
    for (int s : both) ankleKnee(p, s, {s * .144, .063, move - .171});
    V e = p.shoulder(1) + V(.107, -.019, .292);
    forearm(p, 1, e, front ? V(.095, .165, 1) : V(-.039, .975, -.196));
    p.arm(1).open = front;
    if (front) p.arm(1).wrist = I.pitch(81);
    palm(p, -1, {-.326, h + .043, z - .087 + move * .5}, V(-.708, -.228, -1));
    roller({.259, h + .075, e.z - .077 - .122 * k}, .367, .075);
  }
}
