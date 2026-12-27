#pragma once
void anklePulley(Pose& p, F a, int id) {
  bool ab = id == 308, add = id == 309;
  int side = ab ? -1 : 1;
  V hook = add || ab ? V(.791 * side, .183, .171) : V(0, .198, .691);
  V normal = add || ab ? -X * side : -Z;
  p.body(.927, add || ab ? 3 : 11, 0, -.073);
  p.foot(-1, {-.119, .087, 0});
  if (add || ab) {
    F angle = ab ? 9 + 38 * a : 33 - 52 * a;
    p.plant(1, p.hip(1) + V(.844 * sn(angle), -.821 * cs(angle), .178), Z, I.roll(angle));
    V rail = {.581 * side, 1.09, .168};
    post(rail, rail + X * (side * .446), .02, blue);
    grip(rail, Y, .113);
    p.aim(side, rail);
    p.aim(-side, p.hip(-side) + V(-side * .089, .069, .022));
  } else {
    p.stride(1, 2, -17 - 89 * a, 17 + 75 * a, 3);
    post({-.473, 1.221, .694}, {.473, 1.221, .694}, .019, steel);
    post({0, 1.221, .694}, {0, 1.221, .925}, .021, steel);
    for (int s : both) p.aim(s, {s * .302, 1.221, .694});
  }
  V d = (p.knee(1) - p.ankle(1)).unit();
  V c = p.ankle(1) + d * .085;
  rod(c - d * .044, c + d * .044, .055, navy);
  rod(c - d * .018, c + d * .018, .056, teal);
  V clip = c + (hook - c).unit() * .058;
  cable(hook, clip, .442 * a, normal, false);
}
void ropeHandle(Pose& p, V eye) {
  for (int s : both) {
    V h = p.hand(s);
    rod(eye, h, .019, black);
    rod(h, h + (h - eye).unit() * .034, .031, teal);
  }
}
void sideHandle(V pin, V hand, F travel, V normal, V grasp = Y) {
  V clip = hand + (pin - hand).unit() * .107;
  cable(pin, clip, travel, normal, false);
  grip(hand, grasp, .074);
  for (int s : both) rod(clip, hand + grasp * (s * .069), .008, blue);
}
void wristCable(Pose& p, F k) {
  halfKneel(p, 0, 25);
  p.gaze = 11;
  p.aim(-1, p.hip(-1) + V(-.104, .111, .028));
  V e = p.shoulder(1) + V(-.047, -.301, .058);
  B hand = I.pitch(120 - 77 * k);
  V h = e + Z * .276 + hand.y * .061;
  p.arm(1) = {e, h, hand, false, true};
  cable({.144, .105, 1.082}, h, .081 * k);
}
