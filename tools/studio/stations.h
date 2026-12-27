#pragma once
void stairMachine(Pose& p, F t) {
  F delta = frac(2 * t);
  F base = .471, h = .176, d = .285;
  for (int i = -2; i <= 2; i++) {
    F step = i + .5 - delta;
    V c = {0, base + h * step, d * step};
    board(c - Y * .051, I, .718, .102, d, ink);
    board(c + V(0, -.018, -d * .5), I, .707, .029, .012, teal);
    if (i < 2) board(c + V(0, h * .5 - .03, d * .487), I, .716, h, .023, blue);
    stage.shadow(c, .172);
  }
  footBar({0, .057, .54}, X, .382);
  footBar({0, .057, -.532}, X, .382);
  for (int s : both) {
    V low = {s * .381, .079, -.653}, high = {s * .381, .919, .67};
    B plane = I.pitch(-32);
    board((low + high) * .5, plane, .061, .239, 1.524, blue);
    post(low + Z * .234, {s * .381, 1.299, -.191});
    post(high - Y * .877, high + Y * 1.131);
    post({s * .381, 1.299, -.191}, {s * .381, 1.707, .646});
    post(high + Y * 1.131, {s * .147, 2.067, .691});
  }
  console({0, 2.064, .681}, .411);
  p.body(base + .86 + .021 * wave(t * 2), 11);
  for (int s : both) {
    F v = frac(t + (s > 0 ? .5f : 0.f)) * 2;
    F pos = v < 1 ? .5 - v : -.5 + smooth(v - 1);
    F up = v < 1 ? 0 : wave(v - 1);
    p.foot(s, {s * .142, base + ankleY + h * pos + .226 * up, d * pos}, 7 * up, 4);
    p.aim(s, {s * .381, 1.561, .351});
  }
}
void stackOfWeights(V o, F load, F height = 1.282) {
  for (int s : both) {
    V f = o + X * (s * .173);
    post(f + Y * .067, f + Y * height, .026, blue);
    post(o + X * (s * .058) + Y * .089, o + X * (s * .058) + Y * height, .011, silver);
  }
  footBar(o + Y * .044, X, .245);
  board(o + Y * height, I, .428, .066, .202, navy);
  for (int i = 0; i < 12; i++) {
    V pad = o + Y * (.096 + .037 * i + (i > 7 ? load : 0));
    board(pad, I, .267, .034, .111, i == 8 ? teal : ink);
    rod(pad + Z * .053, pad + Z * .061, .009, silver);
  }
  V top = o + Y * (.522 + load);
  post(top, o + Y * height, .006, black);
}
void legStation(Pose& p, F a) {
  F phi = 80 * a;
  p.body(.722, -9);
  supportPad({0, .999, -.194}, p.trunk, .63, .512);
  stepper({0, 0, .17}, .599, .576, .466);
  stackOfWeights({-.566, 0, -.347}, .259 * a);
  V pivot = {0, .69, .429}, dir = {0, -cs(phi), sn(phi)};
  V pad = pivot + dir * .372 + V(0, sn(phi), cs(phi)) * .124;
  roller(pad, .549, .071);
  for (int s : both) {
    V knee = pivot + X * (s * .121);
    p.leg(s) = {knee, knee + dir * .439, I.pitch(-phi + 7)};
    V h = {s * .349, .734, .024};
    p.aim(s, h);
    grip(h, Z, .16);
    post(h - Z * .121, {s * .217, .577, -.108}, .019, steel);
  }
  V side = -X * .349;
  rod(pivot + side - X * .029, pivot + side + X * .029, .094, navy);
  post(pivot + side, pad + side, .042, blue);
  post(pad + side, pad, .023);
  post(pivot + side, pivot + side - Y * .619);
  post(pivot + side - Y * .621, {-.574, .069, -.346}, .04);
}
void assistedChest(Pose& p, F k) {
  p.body(.14, 2);
  for (int s : both) {
    p.plant(s, {s * .237, .086, .742}, Y, I.pitch(-61));
    p.reach(s, p.shoulder(s) + V(s * .439, .139, -.039 - .205 * k), {s * .56, -.242, .876}, true);
  }
  Pose helper;
  helper.tee = teal;
  helper.seam = blue;
  helper.hair = 0x563931;
  helper.body(.697, 31, -.462);
  helper.feet(.367, -.471, 21);
  helper.gaze = 9;
  for (int s : both) helper.reach(s, p.elbow(s) + V(s * .042, -.022, -.018), V(s * .684, .05, -1), true);
  helper.draw();
}
void boxKnee(Pose& p, F t) {
  stepper({0, 0, .492}, .294, .72, .447);
  F up = pulse(t, .012, .224, .793, .995), tall = pulse(t, .197, .465, .557, .797),
    knee = pulse(t, .309, .503, .542, .711);
  p.body(.921 - .126 * up + .437 * tall, 4 + 11 * wave(tall), .159 * up + .281 * tall);
  p.foot(1, {.131, .087 + .294 * up + .236 * wave(up), .478 * up});
  p.foot(-1, {-.123, .087 + .302 * tall + .415 * knee + .155 * wave(tall), .412 * tall + .462 * knee},
         7 * knee);
  swingArms(p, 1.169 * knee - .69 * (up - tall));
}
void spider(Pose& p, F t, F u) {
  p.body(.39 + .027 * wave(t * 2), 83, 1.379 * u);
  p.gaze = -13;
  for (int s : both) {
    F f = frac(t + (s > 0 ? .5 : 0)), q = frac(f + .5);
    auto pos = [](F a) { return .168 * (a < .5 ? 1 - 4 * a : -1 + 2 * smooth(2 * a - 1)); };
    auto lift = [](F a) { return a < .5 ? 0.f : wave(2 * a - 1); };
    F side = wave(f + .5);
    V end = {s * (.182 + .331 * side), .209 + .079 * lift(f), p.p.z - .593 + pos(f) + .308 * side};
    p.plant(s, end, {s * (.31 + side * .69), -.381, .796}, I.yaw(24 * s).pitch(64));
    palm(p, s, {s * .252, .041 + .079 * lift(q), p.p.z + .604 + pos(q)}, V(s * .21, .113, -.973));
  }
}
