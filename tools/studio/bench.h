#pragma once
void supportPad(V mid, B b, F span, F width = .376, F depth = .087) {
  auto skin = [&](F amount, F h, F pad, int color) {
    board(mid + b.z * amount, b, width + pad, span + pad, h, color);
  };
  skin(0, depth, 0, ink);
  skin(0, .017, .003, teal);
  skin(depth * .498, .008, -.008, navy);
  for (int s : both) {
    V point = mid + b.y * (s * (span * .5 - .173));
    V below = {0, 0, point.z};
    post(below + Y * .071, point, .039, steel);
    post(below + Y * .062, mix(point, below, .437), .048, blue);
    footBar(below + Y * .044, X, .235, .037);
  }
}
void inclined(Pose& p, F angle = -37) {
  sit(p, .578, angle, .024);
  supportPad(p.p + p.trunk * V(0, .366, -.167), p.trunk, .977, .341);
  stepper(Z * .156, .447, .453, .337);
  for (int s : both) p.foot(s, {s * .264, .087, .504}, 0, 12);
}
void facePad(Pose& p) {
  p.body(.776, 47);
  p.gaze = -8;
  p.feet(.293, -.263, 12);
  B dir = p.trunk.yaw(180);
  supportPad(p.p + dir * V(0, .172, -.169), dir, .687, .324);
}
void flatBench(Pose& p, F angle) {
  supine(p, angle, angle == 0 ? .587 : .804);
  p.gaze = -angle * .49;
  supportPad(p.p + p.trunk * V(0, .328, -.18), p.trunk, 1.174, .392);
  for (int s : both) {
    if (angle == 0)
      p.plant(s, {s * .296, .087, .515}, {s * .187, 1, .347}, I.yaw(s * 13));
    else
      p.plant(s, {s * .167, .337, .562}, Y, I.pitch(-34));
  }
  if (angle != 0) {
    V a = {0, .437, .615};
    roller(a, .527, .069);
    post(a - V(0, .06, 0), {0, .229, .608}, .029, silver);
    post({0, .229, .608}, {0, .607, .166}, .032, steel);
  }
}
void chestWeights(Pose& p, F k, int variation) {
  for (int s : both) {
    F spaced = variation == 199 ? .093 : .379 - .219 * k;
    F high = variation == 199 ? .241 + .377 * k : .291 + .335 * k;
    V c = p.clavicle() + p.trunk.y * (-.132 + .065 * k) + V(s * spaced, high, 0);
    if (variation == 200) {
      F angle = 12 + 77 * k;
      c = p.shoulder(s) + V(s * .618 * cs(angle) - s * .139 * k, .618 * sn(angle), 0);
    }
    if (variation == 217) {
      c = p.clavicle() + V(s * (.401 - .201 * k), .269 + .36 * k, .127 - .061 * k);
    }
    p.reach(s, c, V(s * .632, -1, .593));
    if (variation == 217)
      kb(p.hand(s), V(.72 * s, -.92, -.32), Z, .79);
    else
      dumb(p.hand(s), variation == 198 ? X : Z);
  }
}
void onPelvis(Pose& p, F k, bool bell = false) {
  bridge(p, k, .459, .456);
  V h = p.p + Y * (bell ? .303 : .196) - Z * (bell ? .058 : .014 * k);
  if (bell)
    for (int s : both) p.shift[s > 0] = V(-s * .042, .065, .079) * k;
  if (bell)
    kb(h, -Y, X, .691);
  else
    dumb(h, X, .904);
  for (int s : both) p.aim(s, h + X * (s * (bell ? .069 : .129)));
}
void dumbSide(Pose& p) {
  for (int s : both) {
    p.reach(s, p.shoulder(s) + V(.106 * s, -.636, -.016), V(s * .54, .14, -1));
    dumb(p.hand(s), Z);
  }
}
void flatCurl(Pose& p, F flex, F elbow = 0, F start = 8) {
  for (int s : both) {
    p.swing(s, elbow, elbow + start + (128 - start) * flex, 6, 0, false);
    dumb(p.hand(s), X, .878);
  }
}
void kneelHang(Pose& p, F k, bool curl) {
  F tilt = 40 - 17 * k;
  F pitch = curl ? -tilt : tilt;
  F floor = curl ? .087 : .19;
  p.body(floor + .872 * cs(pitch), pitch, .872 * sn(pitch));
  p.gaze = 0;
  for (int s : both) {
    p.plant(s, {s * .126, floor, 0}, p.trunk.z, I.pitch(curl ? 0 : 53));
    V elbow = p.shoulder(s) + p.trunk * V(s * (curl ? .03 : .061), -.021, .302);
    F angle = curl ? 128 * k : 119 * (1 - k);
    forearm(p, s, elbow, p.trunk * V(0, sn(angle), cs(angle)));
  }
  if (curl)
    harness(p, .513, 2.284);
  else {
    post({-.489, 2.267, -.295}, {.489, 2.267, -.295}, .027, blue);
    for (int s : both) strap({s * .383, 2.266, -.295}, p.hand(s));
  }
}
