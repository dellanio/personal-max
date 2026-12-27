#pragma once
// The planted foot travels backward relative to the hips during stance.
void runFeet(Pose& p, F t, F span = .217, F lift = .36, F width = .114, F air = 0) {
  for (int s : both) {
    F q = frac(t + (s > 0 ? .5f : 0.f)), stance = min(1.f, q / .42f);
    F step = sat((q - .42f) / .58f);
    F kick = sn(step * 180), recover = sn(sm(step, 0, .62) * 180);
    F d = span * (1 - 2 * stance + 2 * smooth(step)) - .167 * recover;
    V end = p.p + Y * (ankleY - p.p.y + air + lift * (.31 * kick + .69 * recover)) +
            p.hips * (V(s * width, 0, d));
    p.plant(s, end, p.hips.z, p.hips.yaw(3 * s).pitch(56 * recover + 8 * kick));
  }
  swingArms(p, -cs(360 * t), 1.12);
}
void sideStep(Pose& p, F t, F distance, F knee = 0, F travel = 0, F lift = .062, F width = .136) {
  int dir = t < .5 ? 1 : -1;
  F q = frac(t * 2), e = sm(q, .03, .5), f = sm(q, .47, .97);
  F k = (e + f) * .5;
  p.body(.927 - .034 * wave(q * 2) + knee * .026 * wave(f), 6, travel * (1 - dir * (1 - 2 * k)) * .5,
         dir * distance * (k - .5));
  for (int s : both) {
    F step = s == dir ? e : f, r = wave(step), high = s == dir ? 0 : knee * r;
    p.foot(s,
           {s * width + dir * distance * (step - .5), ankleY + lift * r + high * .366,
            travel * (1 - dir * (1 - 2 * step)) * .5 + high * .356},
           high * 8, 3);
  }
  swingArms(p, dir * sn(q * 360), .76);
}
void ropeSweep(Pose& p, F q) {
  // One ordinary jump followed by a swing at the side of the body.
  F turn = frac(q * 2), phase = 360 * (turn - .5);
  F aside = pulse(q, .465, .663, .85, 1), fly = q < .5 ? pulse(turn, .15, .48, .52, .88) : 0;
  p.body(.931 + .113 * fly - .031 * wave(q * 2), 4);
  p.feet(.095);
  for (int s : both) {
    p.foot(s, {s * .086, ankleY + .152 * fly, 0}, fly * 11);
    V end = p.p + V(s * (.328 - .231 * aside) + .406 * aside, .062 - .047 * cs(phase),
                    .139 + .052 * sn(phase) + aside * (.222 - s * .062));
    p.reach(s, end, {s * .3, -.25, -1});
    rod(p.hand(s) - Z * .054, p.hand(s) + Z * .055, .016, navy);
  }
  V middle = (p.hand(-1) + p.hand(1)) * .5 + Z * .055, rad = p.hand(1) + Z * .055 - middle;
  tube(
      50,
      [&](F v) {
        return middle + rad * cs(180 * v) +
               V(aside * .277, -cs(phase), -sn(phase)) * ((1.01 - .086 * cs(phase)) * sn(180 * v));
      },
      .008, teal);
}
