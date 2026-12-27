#pragma once
// Parabolic flights between contacts, with separate hip and ankle flexion.
void shortHops(Pose& p, F t, F distance = 0, bool lateral = false, bool single = false) {
  F q = distance > 0 ? frac(t * 2) : t;
  F sign = t < .5 ? 1 : -1;
  F progress = sat((q - .322) / (distance > 0 ? .344 : .31));
  F air = rise(progress), bend = wave(q * 2), cross = sign * distance * (smooth(progress) - .5);
  F y = distance > 0 ? .151 : .088;
  F side = lateral ? cross : 0, z = lateral ? 0 : cross;
  p.body(.953 + y * air - .036 * bend, 4, z, side);
  for (int s : both) {
    F free = single && s < 0 ? .226 : 0;
    p.foot(s, {side + s * .108, ankleY + (y + .063) * air + free, z - free}, air * 19 + free * 120, 4);
    p.swing(s, -7 + 21 * air, 51 + 24 * air, 7, 0, false);
  }
}
void takeoff(Pose& p, F t, F crouch, F leap, F progress = 0, V distance = {}, F height = .272, F swing = 1,
             F one = 0, F turn = 0) {
  V c = distance * progress;
  p.body(.945 + height * leap - .339 * crouch, 5 + 33 * crouch, c.z - .207 * crouch, c.x + .138 * one, turn);
  for (int s : both) {
    F up = s < 0 ? one : 0;
    V end = c + p.hips * V(s * .159, ankleY + (height + .126) * leap + .234 * up, -.293 * up);
    p.foot(s, end, 33 * leap + 45 * up);
    p.swing(s, swing * 114 - 38 * crouch, 19 + 109 * swing - 49 * crouch, 6);
  }
}
void hopLanding(Pose& p, F t, bool lateral, bool single) {
  F leap = rise((t - .307) / .078);
  F go = sm(t, .29, .401);
  F bend = pulse(t, .067, .242, .255, .322) + pulse(t, .37, .447, .48, .681) * .83;
  F swing = pulse(t, .222, .356, .381, .546);
  F fold = single ? pulse(t, .336, .411, .687, .748) : 0;
  F step1 = sm(t, .738, .856), step2 = sm(t, .849, .985);
  V delta = lateral ? V(.744, 0, 0) : V(0, 0, .873);
  takeoff(p, t, bend, leap, go, delta, .256, swing, fold);
  if (t > .396 && t < .699)
    for (int s : both)
      p.swing(s, 114 * swing - 38 * bend, 19 + 109 * swing - 49 * bend,
              6 + 24 * pulse(t, .396, .452, .565, .698));
  if (t > .73) {
    F shift = (step1 + step2) * .5;
    p.body(.945 - .108 * wave(shift), 6, delta.z * (1 - shift), delta.x * (1 - shift) + .138 * fold);
    for (int s : both) {
      F q = s < 0 ? step1 : step2;
      p.foot(s, delta * (1 - q) + V(.159 * s, ankleY + .139 * wave(q) + .231 * (s < 0 ? fold : 0),
                                    -.293 * (s < 0 ? fold : 0)));
      p.swing(s, 6, 24 + 19 * wave(shift));
    }
  }
}
void stripe(bool lateral) {
  if (lateral)
    groundLine(-Z * .513, Z * .513, teal, .029);
  else
    groundLine(-X * .532, X * .532, teal, .029);
}
