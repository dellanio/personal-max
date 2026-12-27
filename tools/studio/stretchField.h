bool stretchField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 265) {
    sc.at(141, 31, 1);
    F k = hold(t);
    F low = sqrtf(.441f * .441f - .329f * .329f - .185f * .185f * k * k);
    p.body(.064 + low, 87 - 6 * k, -.185 * k);
    p.gaze = 0;
    for (int s : both) {
      V knee = {s * .425, .064, 0};
      p.leg(s) = {knee, knee - Z * .439, I.yaw(s * 90).roll(-s * 90)};
      forearm(p, s, {s * .258, .044, .47}, Z);
      p.arm(s).open = true;
    }
  } else if (id == 266) {
    sc.at(-22, 19, 1);
    F k = hold(t);
    p.body(.886 - .165 * k, 10 + 21 * k, -.211 * k, -.075);
    p.foot(-1, {-.132, .087, 0});
    crossKnee(p, 1, .166 - .166 * k);
    support(p, -1, 1.121);
    p.aim(1, p.hip(1) + V(.094, .075, .072));
  } else if (id == 267) {
    sc.at(42, 13, 1);
    F k = hold(t);
    p.body(.928 - .069 * k, 5 + 65 * k, -.138 * k + .072);
    for (int s : both) {
      p.foot(s, {-.071 * s, .087, .149 + .178 * s}, 0, 1);
      p.reach(s, p.shoulder(s) + V(.012 * s, -.636, .086 - .176 * k), V(.26 * s, -.3, -.7), true);
    }
    p.gaze = -7;
  } else if (id == 268) {
    sc.at(114, 10, 1);
    F k = hold(t);
    p.bare = true;
    p.body(.067 + .438 * cs(52 * k), 7 + 5 * k, -.438 * sn(52 * k));
    for (int s : both) {
      p.leg(s) = {{s * .14, .067, 0}, {s * .14, .152, -.431}, I.pitch(90)};
      p.bigToe[s > 0] = p.littleToes[s > 0] = -88;
      p.aim(s, mix(p.hip(s), p.knee(s), .382 + .214 * k) + V(.039 * s, .069, .057), true);
    }

  } else if (id == 269) {
    sc.at(-15, 18);
    p.body(.135);
    p.trunk = I.roll(-36 * a).pitch(12 * a);
    p.gaze = 0;
    for (int s : both) p.plant(s, {s * .79, .086, .504}, Y, I.yaw(55 * s).pitch(-81));
    p.aim(1, mix(p.knee(1), p.ankle(1), .042 + .644 * a) + Y * .079, true);
    p.side(-1, 33 + 126 * a, 7);
  } else if (id == 270) {
    sc.at(-41, 52);
    sideLie(p, .171, 0, 1);
    p.stride(-1, 48, -17, 17);
    p.stride(1, 0, -34 - 111 * a, 34 + 111 * a);
    V ankle = p.ankle(1);
    if (a > .5)
      p.reach(1, ankle + Y * .039 + Z * .031, V(-.57, .504, -.58));
    else
      p.aim(1, p.hip(1) + Y * .09, true);
  } else if (id == 271) {
    sc.at(23, 17);
    p.body(.136);
    for (int s : both) {
      p.plant(s, {s * -.126, .111, .324 + .133 * s}, V(s * 1., .27, .432), I.yaw(-s * 65).roll(s * 76));
      p.aim(s, p.knee(s) + Y * .077, true);
    }
    p.look = 43 * a;
    p.gaze = 35 * a;
    p.tilt = -13 * a;
    p.shift[0] = -Y * (.032 * a);
    cam.mag = 1.426;
    cam.offsetY = .122;
  } else if (id == 272) {
    sc.at(68, 13);
    p.body(.858 - .075 * a, 1, .161 * a);
    p.foot(1, {.129, .087, .435});
    p.foot(-1, {-.131, .174, -.376}, 38);
    p.hips = p.hips.pitch(-6 * a);
    for (int s : both) p.aim(s, p.hip(s) + V(.078 * s, .068, .044));
  } else
    return false;
  return true;
}
