#pragma once
void pike(Pose& p, F lift, F bent = 0) {
  F z = .873 - .366 * lift + .123 * bent, y = .49 + .362 * lift - .111 * bent;
  p.body(y, 70 + 58 * lift + 21 * bent, z);
  p.gaze = 4;
  for (int s : both) {
    V end = {s * .14, .213 - .077 * lift, 0};
    p.plant(s, end, {0, -.2, 1}, I.pitch(67 - 52 * lift));
    palm(p, s, {s * .231, .042, 1.361}, V(s * .74, 0, -1));
  }
}
void lateralLeg(Pose& p, int s, F a, F toes = 5) {
  B d = I.roll(a);
  V k = p.hip(s) - d.y * .439;
  p.leg(s) = {k, k - d.y * .438, d.pitch(toes)};
}
void slidingArm(Pose& p, int s, F lift) {
  V sh = p.shoulder(s);
  F b = sn(86 + 66 * lift), c = -cs(86 + 66 * lift);
  V e = sh + V(s * .298 * b, c * .298, -.106);
  V h = e + V(-.086 * lift * s, .327, .004);
  p.arm(s) = {e, h, axis(h - e, X), true};
}
void crossKnee(Pose& p, int s, F flex = 0) {
  V foot = p.knee(-s) + V(-.027 * s, .089, -.073);
  p.plant(s, foot, {s * 1.f, flex + .46, .42}, I.yaw(86 * s).pitch(-64));
}
void armsOver(Pose& p, F angle, F width = .425, bool open = false) {
  for (int s : both) {
    F r = sqrtf(.639f * .639f - (width - .199f) * (width - .199f));
    V end = p.shoulder(s) + p.trunk * V((width - .199) * s, -r * cs(angle), r * sn(angle));
    p.reach(s, end, p.trunk * V(s * .72, -1, -.35), open);
  }
}
void kneelBench(Pose& p, F lean, F rot) {
  p.body(.493 - .073 * lean, 70 + 23 * lean, -.216 * lean);
  p.trunk = p.trunk.yaw(rot);
  p.gaze = 2;
  stepper(Z * .741, .382, .76, .387);
  for (int s : both) {
    ankleKnee(p, s, {s * .17, .061, 0});
    V e = {s * .231, .427, .654};
    forearm(p, s, e, V(sn(rot) * .91 - s * .19, .88, -.16));
  }
}
void sweepQuad(Pose& p, F t) {
  tabletop(p);
  F phi = 360 * t;
  V dir = V(.64 + .26 * sn(phi), .75 * cs(phi), .94 * sn(phi)).unit();
  p.reach(1, p.shoulder(1) + dir * .64, {-1, .1, -1}, true);
}
