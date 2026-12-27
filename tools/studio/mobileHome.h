bool mobileHome(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 19) {
    sc.at(30, 52, 1);
    F open = hold(t);
    sideLie(p, .16);
    p.trunk = I.pitch(90).yaw(90 + 87 * open);
    p.look = 31 * open;
    for (int s : both) {
      V k = p.hip(s) + V(.436, 0, -.056);
      p.leg(s) = {k, k + V(-.073, 0, -.431), I.yaw(90).roll(90)};
      F angle = s == 1 ? -18 + 188 * open : 8;
      V d = {cs(angle), sn(angle), .02};
      p.reach(s, p.shoulder(s) + d * .643, {0, 0, -1}, true);
    }
  } else if (id == 20) {
    sc.at(34, 21, 1);
    F k = hold(t);
    tabletop(p);
    p.trunk = I.pitch(74 + 30 * k).yaw(36 - 96 * k);
    p.gaze = 0;
    palm(p, -1, {-.248, .045, .642});
    p.reach(1, p.shoulder(1) + V(.492 - 1.094 * k, .377 - .517 * k, .047 - .14 * k), V(.22, -.19, -1), true);
  } else if (id == 21) {
    sc.at(111, 14);
    halfKneel(p, a, 17 + 15 * a);
    wall(.695, 1.23, .907);
    for (int s : both) pressWall(p, s, {s * .244, .93, .652});
  } else if (id == 22) {
    sc.at(22, 10);
    p.stand(.124);
    support(p);
    p.stride(1, 16, 8, 5);
    lateralLeg(p, 1, 12 - 35 * cs(360 * t));
    p.leg(1).a.z = .165;
    p.leg(1).k.z = .102;
  } else if (id == 23) {
    sc.at(27, 9);
    wall(-.177, 2.238, 1.534);
    p.body(.927);
    p.feet(.163, .203);
    for (int s : both) slidingArm(p, s, a);
  } else if (id == 24) {
    sc.at(27, 29, 1);
    sweepQuad(p, t);
  } else if (id == 25) {
    sc.at(36, 17, 1);
    F k = wave(2 * t);
    int s = t < .5 ? 1 : -1;
    squat(p, .96, .327, 31, .537, .196, 42);
    p.trunk = p.trunk.yaw(61 * k * s);
    p.look = 17 * k * s;
    p.gaze = -19 - 20 * k;
    for (int b : both) {
      V begin = {b * .174, .136, .256};
      p.reach(b, mix(begin, p.shoulder(b) + V(s * .183, .594, .142), s == b ? k : 0),
              V(-b * .382, -.604, .441), true);
    }
  } else if (id == 26) {
    sc.at(65, 14);
    supine(p, 25 - 28 * a, .138 + .061 * a);
    p.spine = -.031 + .072 * a;
    p.chest.y += .081 * a;
    p.gaze = 10 - 17 * a;
    bentKnees(p);
    roller({0, .075, -.325}, .525);
    for (int s : both) p.reach(s, p.clavicle() + p.trunk * V(s * .092, .15, -.045), {s * .72, 1, .12}, true);
  } else if (id == 27) {
    sc.at(50, 14, 1);
    p.stand();
    armsOver(p, 32 + 203 * a, .561);
    band(p.hand(-1), p.hand(1), .016);
  } else if (id == 28) {
    sc.at(151, 18);
    wall(.451, 2.156, .9);
    p.stand();
    for (int s : both) {
      V h = p.shoulder(s) + V(s * .046, .042 + .454 * a, .404);
      p.reach(s, h, {s * .06, -.9, 1}, true);
      p.arm(s).wrist = I;
    }
    for (F b : {.061f, .081f}) band(p.hand(-1) - Y * b, p.hand(1) - Y * b, .013);
  } else if (id == 29) {
    sc.at(156, 31, 1);
    F rot = sn(360 * t);
    kneelBench(p, .72, rot * 27);
    p.look = rot * 26;
  } else if (id == 30) {
    sc.at(77, 14);
    F d = cs(360 * t);
    tabletop(p, .116 * d);
    for (int s : both) palm(p, s, {s * .221, .046, .523}, V(s * .184, .01, -1), I.pitch(90));
  } else if (id == 31) {
    sc.at(61, 24);
    p.body(.14, -15);
    supportBehind(p);
    p.plant(-1, {-.18, .087, .412}, Y, I);
    p.leg(1) = {{.126, .388, .36}, {.195, .288, .782}, I};
    circleFoot(p, 1, t);
  } else if (id == 32) {
    sc.at(25, 23, 1);
    p.stand(.139);
    p.bare = true;
    cam.mag = 3.39;
    cam.offsetY = -.614;
    for (int s : both) p.bigToe[s > 0] = p.littleToes[s > 0] = -48 * wave(t + (s == 1 ? 0 : .5));
  } else if (id == 33) {
    sc.at(63, 15);
    pike(p, a);
    if (!a) tabletop(p);
  } else if (id == 34) {
    sc.at(34, 28);
    p.body(.061 + sqrtf(.436 * .436 - powf(.29 * a, 2)), 73 + 18 * a, -.29 * a);
    p.gaze = 0;
    ankleKnee(p, -1, {-.16, .061, 0});
    p.plant(1, {.854, .087, -.158 * a}, Z, I);
    for (int s : both) palm(p, s, {s * .201, .041, .539});
  } else if (id == 35) {
    sc.at(25, 13);
    p.stand();
    for (int s : both) {
      p.swing(s, 6, 91, 7, 3, a < .5);
      p.arm(s).wrist = axis(V(.09 * s, .19 - .61 * a, 1), X);
    }
    cam.offsetY = .243;
    cam.mag = 2.67;
  } else
    return false;
  return true;
}
