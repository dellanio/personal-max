#pragma once
// Jump from a seat or one foot, stabilize on the box and step down in two contacts.
void boxLeap(Pose& p, F t, bool one) {
  F h = one ? .166 : .294, z = one ? .584 : .636;
  plyobox(Z * z, h, .536);
  if (!one) stepper(-Z * .387, .399, .739, .364);
  F pre = sm(t, .092, .244), drive = sm(t, .24, .339);
  F q = sat((t - .327) / .087), air = rise(q), on = smooth(q);
  F catchIt = pulse(t, .376, .465, .496, .622), swing = pulse(t, .235, .365, .399, .624);
  F backA = sm(t, .686, .824), backB = sm(t, .829, .973);
  F step = sm(t, .716, .936);
  F bend = (one ? .278 * pre : .414) * (1 - drive) + .313 * catchIt;
  F x = one ? .081 * (1 - step) : 0;
  F c = z * (on - step);
  F shift = (one ? -.156 * pre : -.335 + .114 * pre) * (1 - drive) - .149 * catchIt;
  F high = .942 + h * (on - step) + .212 * air - bend - .135 * wave(step);
  p.body(high, 5 + 33 * pre * (1 - drive) + 27 * catchIt + 11 * wave(step), c + shift, x);
  for (int s : both) {
    F back = s > 0 ? backB : backA;
    F free = one && s < 0 ? 1 - back : 0;
    F up = h * (sm(q, 0, .67) - sm(back, .43, .98)) + .318 * air + .152 * wave(back) +
           free * (.173 + .106 * air);
    F pitch = 16 * air + free * (35 - 19 * air);
    p.foot(s, {.144 * s, .087 + up, z * (on - back) - .177 * free}, pitch, 4);
    p.swing(s, -34 * pre * (1 - drive) + 124 * swing + 13 * wave(step),
            19 - 26 * pre * (1 - drive) + 119 * swing + 21 * wave(step), 6);
  }
}
void depthJump(Pose& p, F t) {
  F down = .182, z = .667;
  plyobox(-Z * z, down, .54);
  F start = sm(t, .119, .313), drop = sm(t, .281, .349), bend = pulse(t, .33, .388, .403, .478);
  F rise1 = rise((t - .467) / .086), land = pulse(t, .542, .622, .655, .874);
  F swing = pulse(t, .397, .503, .545, .692);
  F ct = bend + land, step = sm(t, .181, .339);
  p.body(.945 + down * (1 - drop) - .099 * wave(step) - .254 * ct + .309 * rise1,
         5 + 8 * wave(step) + 23 * ct, -z * (1 - step) - .164 * ct);
  for (int s : both) {
    F across = s == 1 ? start : sm(t, .234, .35);
    V end = {s * .159, .087 + down * (1 - drop) + .083 * wave(across) + .377 * rise1, -z * (1 - across)};
    p.foot(s, end, 22 * rise1 + 11 * wave(across));
    p.swing(s, -43 * bend + 133 * swing + 39 * land, 22 - 56 * bend + 118 * swing + 35 * land, 8);
  }
}
void heave(Pose& p, F t) {
  F load = pulse(t, .064, .299, .374, .543), arms = pulse(t, .354, .556, .594, .924);
  p.body(.936 - .286 * load, 5 + 37 * load - 12 * arms, -.183 * load);
  p.feet(.284, 0, 22);
  F angle = -18 * load + 14 + 162 * arms;
  V c = p.clavicle() + p.trunk * V(0, -.62 * cs(angle), .62 * sn(angle));
  medicine(p, c, .13, 1 + sm(t, .556, .611) * .21, t > .556);
  if (t > .556) {
    F q = sat((t - .556) / .282);
    V from = {0, 2.05, -.099};
    c = mix(from, V(0, .134, -2.065), q) + Y * (.963 * rise(q));
  }
  med(c);
}
void airborneThrow(Pose& p, F t) {
  F dip = pulse(t, .038, .292, .363, .494), jump = rise((t - .481) / .089);
  F land = pulse(t, .559, .641, .689, .904);
  F turn = pulse(t, .331, .523, .684, .921);
  F twist = 55 * dip - 33 * turn;
  F flight = sat((t - .523) / .274);
  F extend = pulse(t, .411, .523, .581, .873);
  F y = .923 - .247 * dip + .24 * jump - .298 * land;
  p.body(y, 4 + 21 * (dip + land), -.147 * (dip + land), .115 * dip - .086 * turn, -30 * turn);
  p.trunk = p.trunk.yaw(twist);
  for (int s : both) {
    p.foot(
        s,
        mix(V(.215 * s, 0, 0), I.yaw(-31) * V(.215 * s, 0, 0), sm(t, .475, .581)) + Y * (.087 + .302 * jump),
        18 * jump, 15);
  }
  V b = p.clavicle() + p.trunk * V(0, -.135 - .124 * dip + .186 * extend, .32 + .288 * extend);
  medicine(p, b, .13, .941 + .14 * flight, flight > .015);
  if (flight > 0) {
    V release = {-.614, 1.676, .319};
    b = mix(release, V(-2.028, .135, 1.127), flight) + Y * (.586 * rise(flight));
  }
  med(b);
}
