bool stretchGym(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 159) {
    sc.at(61, 13, 1);
    F k = hold(t);
    p.body(.492 - .028 * k, 14 - 11 * k, -.081 + .185 * k);
    p.foot(1, {.14, .087, .529});
    V back = {-.135, .065, -.026};
    p.leg(-1) = {back, {-.135, .438, -.257}, I.pitch(191)};
    stepper(-Z * .386, .397, .665, .368);
    for (int s : both) p.aim(s, p.knee(1) + V(s * .069, .083, -.072), true);
  } else if (id == 160) {
    sc.at(-63, 22, 1);
    F k = hold(t);
    stepper(-Z * .534, .547, .576, 1.165);
    supine(p, 0, .688);
    p.stride(-1, 55 - 63 * k, -58 - 26 * k, 4);
    p.stride(1, 110 + 16 * k, -9 + 27 * k, -72);
    V shin = mix(p.knee(1), p.ankle(1), .074);
    for (int s : both) p.aim(s, shin + V(s * .072, .034, 0), true);
  } else if (id == 161) {
    sc.at(21, 11, 1);
    F k = hold(t);
    stepper(X * .804, .411, .568, .459);
    p.body(.911 - .094 * k, 4 + 19 * k, -.043 - .069 * k, -.009 - .044 * k);
    p.foot(-1, {-.138, .087, 0});
    p.plant(1, {.853, .491, 0}, Y, I.yaw(90).pitch(-79));
    for (int s : both) p.aim(s, p.hip(s) + V(s * .084, .096, .102));
  } else if (id == 162) {
    sc.at(29, 20, 1);
    F k = hold(t);
    sit(p, .534, 4 + 33 * k);
    stepper(-Z * .054, .407, .821, .429);
    crossKnee(p, 1, .38 - .366 * k);
    p.aim(1, p.knee(1) + Y * .073, true);
    p.aim(-1, p.ankle(1) + Y * .047, true);
  } else if (id == 163) {
    sc.at(61, 14, 1);
    F k = hold(t);
    p.body(.922 - .133 * k, 17 + 55 * k, -.121 - .214 * k);
    p.feet(.197);
    p.gaze = -7;
    for (int s : both)
      p.reach(s, p.shoulder(s) + V(.021 * s, .046 + .204 * k, .622 - .044 * k), V(s * .39, -1, -.449));
    harness(p, 1.377, 2.14);
  } else if (id == 164) {
    sc.at(52, 16);
    p.body(.887, 6 + 9 * a, .137 * a);
    p.foot(1, {.146, .087, .416});
    p.foot(-1, {-.133, .162, -.235}, 26);
    for (int s : both)
      p.reach(s, p.shoulder(s) + V(s * (.487 + .089 * a), -.323 + .243 * a, -.219 - .046 * a),
              V(s * .39, -1, -.449));
    harness(p, -.618, 2.168);
  } else if (id == 165) {
    sc.at(48, 19);
    p.body(.149, 9 - .9 * a);
    p.hips = I.pitch(-84);
    for (int s : both) {
      p.plant(s, {s * .122, .086, .868}, Y, I.pitch(-62 - 37 * a));
      p.reach(s, {s * .199, .345 + .115 * a, .592 - .198 * a}, V(.318 * s, -.119, -1));
      V over = p.ankle(s) + p.leg(s).shoe * V(s * .055, -.068, .158);
      band(p.hand(s), over, .012);
      if (s == 1) band(over, over - X * (over.x * 2), .012);
    }
  } else if (id == 166) {
    sc.at(66, 15);
    F k = a;
    p.body(.626 + .174 * k, -48 - 57 * k, .167 - .091 * k);
    p.hips = I.pitch(-51);
    p.gaze = -2;
    for (int s : both) {
      p.plant(s, {s * .237, .087, .554}, Y + Z, I);
      p.swing(s, 95 + 72 * k, 101 + 76 * k, 9);
    }
    swiss({0, .303, -.124}, .303);
  } else if (id == 167) {
    sc.at(38, 52);
    supine(p, 12, .156);
    p.gaze = -11;
    roller({0, .071, -.437}, .622, .071);
    bentKnees(p);
    for (int s : both) {
      V v = {s * (.426 + .188 * a), .35 - .51 * a, .078 - .078 * a};
      p.reach(s, p.shoulder(s) + v, V(s * .517, 0, 1), true);
    }
  } else if (id == 168) {
    sc.at(152, 14);
    p.stand();
    V grip = {.104, 1.685 - .159 * a, -.157};
    p.reach(1, grip, {.136, 1, .138});
    p.reach(-1, grip + V(-.166, -.576, 0), {-.658, -.693, -.343});
    stick(p, .914);
  } else
    return false;
  return true;
}
