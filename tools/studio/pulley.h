#pragma once
// The moving cable and plates share a reference to the handle position.
void cable(V hook, V handle, F travel = 0, V normal = -Z, bool gripBar = true) {
  B b = facing(normal);
  V o = V(hook.x, 0, hook.z) - b.z * .208;
  F height = max(1.75f, hook.y + .124f);
  footBar(o + Y * .05, b.x, .258, .042);
  for (int s : both) {
    V c = o + b.x * (.137 * s);
    post(c + Y * .06, c + Y * height, .021, navy);
    V q = o + b.x * (.052 * s);
    post(q + Y * .06, q + Y * (height - .02), .009, silver);
  }
  board(o + Y * height, b, .313, .059, .167, blue);
  for (int i = 0; i < 11; i++) {
    F lift = i > 6 ? max(.0f, travel) : 0;
    V c = o + Y * (.126 + .038 * i + lift);
    board(c, b, .217, .035, .134, i == 7 ? teal : ink);
    rod(c + b.z * .068, c + b.z * .075, .008, steel);
  }
  V rail = hook - b.z * .098;
  post(o + Y * .143 + b.z * .077, o + Y * (height - .035) + b.z * .077, .014, blue);
  post(rail - b.z * .107, rail + b.z * .1, .018, blue);
  rod(hook - b.x * .021, hook + b.x * .021, .052, black);
  for (int s : both) rod(hook + b.x * (s * .026), hook + b.x * (s * .032), .021, teal);
  post(hook, handle, .006, black);
  if (gripBar) grip(handle, b.x, .12);
  ball(handle + (hook - handle).unit() * .075, .023, black);
}
void palmPair(Pose& p, V center, V dir = X, F width = .051) {
  for (int s : both) p.reach(s, center + dir * (s * width), p.trunk * V(.56 * s, -.9, -.41));
}
void chop(Pose& p, F a, bool lift = false) {
  F up = lift ? a : 1 - a;
  p.body(.798 + .128 * up, 19 - 14 * up, -.074 * (1 - up), .119 - .238 * a);
  p.feet(.297, 0, 21);
  p.trunk = p.trunk.yaw(66 - 121 * a);
  F y = lift ? -.488 + .81 * a : .21 - .705 * a;
  V center = p.clavicle() + p.trunk * V(0, y, .406 + .148 * sn(180 * a));
  palmPair(p, center, p.trunk.x);
  V pin = {1.142, lift ? .165 : 1.873, .115};
  cable(pin, (p.hand(-1) + p.hand(1)) * .5, .5 * a, -X, false);
}
void pallof(Pose& p, F a, F x = 0, bool elastic = false) {
  V center = p.clavicle() + p.trunk * V(0, -.09, .19 + .423 * a);
  palmPair(p, center);
  V anchor = {-.993, center.y, .361};
  if (elastic) {
    rack({-.993, 0, .361}, center.y + .209, .3);
    band(anchor, center, .015);
  } else
    cable(anchor, center, .066 * a + x * .49, X, false);
}
void wallThrow(Pose& p, F t, V start, V finish, F release = .373, F flight = .245, F arc = .166) {
  F q = sat((t - release) / flight);
  V b = mix(start, finish, q) + Y * (arc * rise(q));
  med(b);
}
void crossedArms(Pose& p) {
  for (int s : both) p.aim(s, p.clavicle() + p.trunk * V(-s * .105, -.068, .159));
}
void crunchPose(Pose& p, F angle) {
  supine(p, angle);
  bentKnees(p);
  p.spine = -.031 * sat(angle / 28);
}
