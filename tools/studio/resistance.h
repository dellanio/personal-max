#pragma once
void seatedStation(Pose& p, F lean = -9, F high = .615, bool back = true) {
  sit(p, high, lean);
  stepper({0, 0, .133}, high - .123, .519, .424);
  if (back) supportPad(p.p + p.trunk * V(0, .303, -.177), p.trunk, .743, .379);
}
void sideGrips(Pose& p, F height = .698, F start = .016) {
  for (int s : both) {
    V h = {s * .329, height, start};
    p.aim(s, h);
    grip(h, Z, .136);
    post(h - Z * .123, h + V(0, -.214, -.123), .024, steel);
    post(h + V(0, -.214, -.123), V(0, height - .214, start + .014), .023, blue);
  }
}
void legPress(Pose& p, F a) {
  seatedStation(p, -21, .646);
  sideGrips(p, .669);
  stackOfWeights({-.52, 0, -.382}, .265 * a);
  F travel = .561 + .291 * a;
  V active = {.119, .592, travel};
  V mid = {0, .582, travel + .118};
  board(mid, I, .596, .411, .057, navy);
  board(mid - Z * .029, I, .568, .388, .011, teal);
  for (int i = -4; i <= 4; i++) board(mid + V(0, i * .039, -.036), I, .548, .023, .008, ink);
  p.plant(1, active, Y, I.pitch(-90));
  p.plant(-1, {-.253, .21, .333}, Y, I);
  stepper({-.253, 0, .383}, .123, .285, .293);
  for (int s : both) {
    V rail = {.225 * s, .19, 0};
    post(rail + Z * .39, rail + Z * 1.327, .023, silver);
    V carriage = rail + Z * (travel + .182);
    post(carriage - Z * .139, carriage + Z * .154, .044, blue);
    post(carriage, mid + V(s * .217, 0, .058), .044);
    post(rail, rail + Z * 1.347, .017, navy);
    for (F z : {.385f, 1.306f}) post(rail + Z * z, rail + Z * z - Y * .164, .038, navy);
  }
  for (F z : {.385f, 1.306f}) footBar({0, .04, z}, X, .307, .033);
}
void shoulderPads(Pose& p) {
  V center = p.clavicle();
  board(center + p.trunk * V(0, -.202, -.163), p.trunk, .37, .721, .082, navy);
  board(center + p.trunk * V(0, -.204, -.206), p.trunk, .374, .722, .011, teal);
  for (int s : both) {
    V pad = center + p.trunk * V(.211 * s, .121, -.072);
    board(pad, p.trunk, .137, .113, .343, ink);
    board(pad + p.trunk.y * .02, p.trunk, .14, .018, .345, teal);
    V h = pad + p.trunk * V(.083 * s, -.151, .242);
    post(pad + p.trunk.z * .128, h, .021, steel);
    grip(h, p.trunk.y, .071);
    p.aim(s, h);
  }
}
void pendulum(Pose& p, F a) {
  F theta = 2 + 17 * a;
  V pivot = {0, 1.632, -1.607};
  V end = pivot + I.pitch(theta).z * 1.382;
  B dir = I.pitch(-7 - 12 * a);
  V clav = end + dir.z * .21;
  V pelvis = clav - dir.y * .532;
  p.body(pelvis.y, -7 - 12 * a, pelvis.z);
  for (int s : both) p.foot(s, {s * .23, .219, .16}, 0, 14);
  stepper(Z * .148, .132, .779, .592);
  shoulderPads(p);
  V base = {0, .06, pivot.z};
  post(base, pivot, .063, navy);
  post(base, pivot + Y * .108, .034, steel);
  footBar(base, X, .381, .046);
  post(base, {0, .06, .133}, .053);
  rod(pivot - X * .307, pivot + X * .307, .057, navy);
  for (int s : both) {
    V slide = end + X * (s * .25);
    post(pivot + X * (s * .25), slide, .05, steel);
    post(slide, end - dir.y * .292, .036, blue);
    post(slide - X * (s * .103), slide + X * (s * .078), .024, blue);
    V load = slide - I.pitch(theta).z * .54;
    post(load, load + X * (s * .467), .034, silver);
    plateStack(load + X * (s * .082), X * s, .205, 2);
    rod(pivot + X * (s * .309), pivot + X * (s * .342), .094, teal);
  }
}
void thrustMachine(Pose& p, F k) {
  barBridge(p, k, true);
  V c = p.p + Y * .162, pivot = {0, .556, -.689};
  board(c, I, .478, .091, .193, navy);
  board(c + Y * .043, I, .465, .011, .174, teal);
  rod(pivot - X * .462, pivot + X * .462, .056, navy);
  footBar(V(0, .043, .642), X, .525, .035);
  for (int s : both) {
    V side = X * (.373 * s);
    V armEnd = c + side;
    rod(pivot + side, armEnd, .048, steel);
    rod(c, armEnd, .027, blue);
    V load = armEnd + side * .31;
    post(armEnd, load + X * (.226 * s), .023);
    plateStack(load, X * s, .172, 2);
    V base = pivot + side;
    base.y = .048;
    post(base, pivot + side, .045);
    post(base, side + V(0, .05, .65), .042, navy);
    V h = c + X * (.26 * s) + Y * .059;
    p.aim(s, h);
    grip(h, Z, .078);
    post(h, c + X * (.26 * s), .02);
  }
}
void hackCalves(Pose& p, F amount) {
  B b = I.pitch(-31);
  V mid = {0, .249, .045};
  board(mid, b, .773, .13, .411, blue);
  board(mid + b.y * .066, b, .723, .019, .398, navy);
  V ankle = mid + b * V(0, .16 + .112 * amount, -.053 + .089 * amount);
  p.p = ankle + b.y * .869;
  p.trunk = p.hips = b;
  for (int s : both) {
    p.plant(s, ankle + X * (.147 * s), b.z, b.pitch(39 * amount));
    V rail = X * (s * .336);
    V carriage = p.clavicle() + rail - b.z * .296;
    V guide = mid + b * V(0, 1.561, -.296) + rail;
    post(guide - b.y * 1.227, guide + b.y * .432, .029, silver);
    V low = guide - b.y * 1.22;
    post(low, rail + V(0, .05, .178), .036);
    post(low, rail + V(0, .05, guide.z - .275), .034);
    post(guide + b.y * .394, rail + V(0, .05, guide.z - .275), .043, navy);
    post(rail + V(0, .05, .178), rail + V(0, .05, guide.z - .275), .043);
    post(carriage - b.y * .38, carriage + b.y * .037, .049, blue);
    post(carriage - rail, carriage + rail * .821, .024);
    plateStack(carriage + rail * .135, X * s, .182);
  }
  shoulderPads(p);
}
void beltStation(Pose& p, F a) {
  squat(p, a, .283, 22, .426, .261, 23);
  p.p.y += .293;
  for (int s : both) {
    p.foot(s, {.283 * s, .38, 0}, 0, 22);
    stepper({s * .287, 0, 0}, .293, .325, .716);
    V h = {s * .241, 1.249, .387};
    p.aim(s, h);
    grip(h, Z, .111);
    post(h + Z * .084, h + Z * .084 - Y * 1.207, .032, steel);
    footBar({s * .241, .042, .411}, Z, .234, .037);
  }
  V c = p.p + Y * .032;
  tube(28, [&](F q) { return c + V(.158 * sn(q * 360), 0, .129 * cs(q * 360)); }, .044, ink);
  V link = c + V(0, -.302, -.055);
  for (int s : both) rod(c + X * (s * .159), link, .018, teal);
  V base = {0, .082, 0};
  post(link, base, .013, blue);
  footBar(base, X, .451, .051);
  post(base, {0, .083, -.791}, .032);
  V load = {0, .495 - .268 * a, -.79};
  post(load, base, .052);
  rod(load - X * .377, load + X * .377, .025, steel);
  for (int s : both) plateStack(load + X * (.155 * s), X * s, .186);
}
