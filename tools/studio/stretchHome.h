bool stretchHome(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 55) {
    sc.at(18, 32, 1);
    F k = hold(t);
    p.body(.132, 4 + 26 * k);
    for (int s : both) {
      V foot = {s * .087, .078, .411};
      p.plant(s, foot, V(1 * s, 1.16 - .91 * k, .28), I.roll(-88 * s).pitch(-6));
      p.aim(s, p.ankle(s) + V(.047 * s, .073, -.026));
    }
  } else if (id == 56) {
    sc.at(-37, 14, 1);
    F k = hold(t);
    p.body(.912, 3, .058 * k, .048 * k, -31 * k);
    p.feet(.184);
    V jamb = {.566, 0, .174};
    board(jamb + Y * .94, I, .101, 1.88, .167, blue);
    board(jamb + Y * .94 - Z * .083, I, .108, 1.88, .025, teal);
    forearm(p, 1, {.503, 1.428, .052}, Y);
    p.arm(1).open = true;
    p.swing(-1, -4, 12);
  } else if (id == 58) {
    sc.at(21, 13, 1);
    lateralSquat(p, hold(t), .606, 8, .315);
    handsChest(p);
  } else if (id == 59) {
    sc.at(62, 18, 1);
    F k = hold(t);
    supine(p);
    p.stride(1, 54 + 32 * k, 44 + 32 * k, 54 + 32 * k);
    p.stride(-1, 1, -8, 0, 3);
    V toe = p.ankle(1) + p.leg(1).shoe * V(0, -.108, .105);
    for (int s : both) {
      p.aim(s, p.shoulder(s) + V(.027 * s, .216, .325 - .033 * k));
      band(p.hand(s), toe + X * (s * .058), .011);
    }
    band(toe - X * .059, toe + X * .059, .012);
  } else if (id == 60 || id == 61) {
    sc.at(id == 60 ? 57 : -47, 20);
    p.stand();
    V end = p.shoulder(1) + V(-.212, -.125, .574);
    palm(p, 1, end, {.15, -.58, -.7}, I.pitch(89 + 61 * a).roll(id == 60 ? 0 : 180));
    V fingers = p.hand(1) + p.arm(1).wrist.y * .044;
    p.aim(-1, fingers + V(-.039, -.016, .013));
    p.look = -25;
    cam.mag = 3.4;
    cam.offsetY = .261;
    cam.offsetX = id == 60 ? -.293 : .25;
    if (id == 61) {
      p.arm(1).wrist = I.pitch(90 + 71 * a).roll(180);
      p.aim(-1, p.hand(1) + p.arm(1).wrist.y * .027 + V(-.017, .016, .039), true);
    }
  } else if (id == 62 || id == 63) {
    sc.at(id == 62 ? 12 : 32, 21);
    p.body(.133, id == 63 ? 3 + 24 * a : 0);
    for (int s : both)
      p.plant(s, {s * -.128, .115, .321 + .13 * s}, V(s, .27, .43), I.yaw(-s * 65).roll(s * 76));
    if (id == 62) {
      for (int s : both) palm(p, s, {s * .427, .041, -.011});
      p.tilt = 25 * a;
      cam.mag = 1.36;
      cam.offsetY = .114;
    } else
      for (int s : both) palm(p, s, {s * .452, .047, .29 + .215 * a});
  } else if (id == 64) {
    sc.at(114, 13);
    wall(.869, 1.57, .787);
    p.body(.927 - .065 * a, 19 + 53 * a, -.259 * a);
    p.feet(.167);
    for (int s : both) pressWall(p, s, {s * .18, 1.114, .829});
    p.gaze = 1;
  } else if (id == 65) {
    sc.at(63, 14);
    p.stand(.114);
    support(p);
    p.foot(1, {.153, .091 + .122 * a, -.261 * a}, 111 * a, 3);
  } else
    return false;
  return true;
}
