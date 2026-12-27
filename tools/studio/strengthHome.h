bool strengthHome(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 87) {
    sc.at(47, 18);
    p.body(.146);
    for (int s : both) {
      p.plant(s, {s * .133, .104, .805}, Y, I.pitch(-76));
      p.reach(s, p.shoulder(s) + V(s * .034, -.119 - .103 * a, .619 - .483 * a), {s * .49, -.5, -1});
      band(p.ankle(s) + V(.045 * s, .095, .112), p.hand(s), .013);
    }
    band({-.177, .198, .917}, {.177, .198, .917}, .013);
  } else if (id == 88) {
    sc.at(41, 16);
    p.body(.5, -9);
    for (int s : both) {
      ankleKnee(p, s, {s * .158, .06, 0});
      p.reach(s, p.shoulder(s) + V(s * (.103 + .04 * a), .499 - .52 * a, .366 - .155 * a),
              {s * .62, -1, -.57});
    }
    hangBand(p, 2.038, .831, .16);
  } else if (id == 89) {
    sc.at(61, 13);
    p.body(.91, 4);
    p.foot(1, {.165, .087, .257});
    p.foot(-1, {-.155, .087, -.194});
    bandPress(p, a);
  } else if (id == 90) {
    sc.at(41, 13);
    bandCurl(p, a);
  } else if (id == 91) {
    sc.at(52, 13);
    p.body(.938, 9);
    p.feet(.164);
    for (int s : both) p.swing(s, 12, 117 - 106 * a, 5, 1, false);
    hangBand(p, 2.158, .724, .139);
  } else if (id == 92) {
    sc.at(14, 10);
    p.stand(.12);
    support(p);
    lateralLeg(p, 1, 8 + 31 * a, 0);
    loopBand(p.ankle(-1) + Y * .119, p.ankle(1) + (p.knee(1) - p.ankle(1)) * .272, .056);
  } else if (id == 93) {
    sc.at(32, 14);
    squat(p, a, .245, 17, .44, .24, 32);
    handsChest(p);
    kneesBand(p);
  } else if (id == 94) {
    sc.at(47, 20);
    bridge(p, a);
    for (int s : both) p.plant(s, {.223 * s, .087, .464}, V(.235 * s, 1, .45), I.yaw(10 * s));
    kneesBand(p);
  } else if (id == 96) {
    sc.at(55, 17);
    straight(p, 1.025 - .272 * a, .213);
    stepper(Z * 1.187, .389, .76, .49);
    for (int s : both) palm(p, s, {s * .103, .43, 1.209}, V(s * .29, 0, -1));
  } else if (id == 97) {
    sc.at(59, 19);
    bridge(p, 1, .405 + .153 * a);
    F z = .749 - .41 * a;
    swiss({0, .283, z}, .283);
    p.plant(1, {.066, .642, z + .011}, Y, I.pitch(-88 + 87 * a));
    p.stride(-1, 38, 34, 36);
  } else if (id == 98 || id == 101) {
    sc.at(19, 15);
    lateralSquat(p, a, id == 101 ? .648 : .536, id == 101 ? 46 : 8, id == 101 ? .467 : .343);
    if (id == 101) p.foot(-1, {-.648, .087 + .018 * a, 0}, -48 * a, 23);
    handsChest(p);
  } else if (id == 99) {
    sc.at(-26, 14);
    p.body(.949 - .409 * a, 5 + 15 * a, -.167 * a, .079 * a);
    p.foot(1, {.142, .087, 0});
    p.foot(-1, {-.142 + .52 * a, .087 + .129 * a, -.565 * a}, 62 * a, 5);
    handsChest(p);
  } else if (id == 100) {
    sc.at(55, 11);
    split(p, a);
    handsChest(p);
  } else if (id == 102 || id == 103) {
    sc.at(55, 15);
    lieSideLegs(p);
    if (id == 102) {
      behindLeg(p);
      p.stride(-1, 1, -4, 0, -17 * a);
      p.leg(-1).shoe = I.yaw(90).roll(90);
    } else {
      p.stride(1, 2, -4, 0, 6 + 33 * a);
      p.leg(1).shoe = I.yaw(90).roll(90 + 33 * a);
    }
  } else if (id == 104) {
    sc.at(61, 9);
    calf(p, a, true);
    support(p);
  } else if (id == 105) {
    sc.at(68, 15);
    p.body(.852 - .123 * a, 115 + 27 * a, .502 + .134 * a);
    p.gaze = -5;
    for (int s : both) {
      p.plant(s, {.14 * s, .137, 0}, Z, I.pitch(15));
      palm(p, s, {s * .241, .043, 1.003}, V(s * .68, .26, -1));
    }
  } else if (id == 106) {
    sc.at(59, 14);
    straight(p, .618 + .056 * a);
    p.spine = -.036 * a;
    p.shift[0] = p.shift[1] = Y * (.053 - .058 * a);
    for (int s : both) palm(p, s, {s * .224, .045, 1.337});
  } else if (id == 107) {
    sc.at(62, 19);
    downFace(p);
    for (int s : both) {
      p.stride(s, 3 - 11 * a, -10 - 8 * a, 47);
      palm(p, s, {s * .178, .046, .832}, V(s, 0, 0));
    }
    p.look = 35;
  } else if (id == 108) {
    sc.at(33, 24);
    bridge(p, a, .381);
    for (int s : both) p.plant(s, {s * .092, .075, .383}, V(s, .419, .446), I.roll(-s * 87));
  } else if (id == 109) {
    sc.at(57, 12);
    wallRaise(p, a);
  } else if (id == 110) {
    sc.at(62, 14, 1);
    bridge(p, 1, .384 - .073 * wave(t));
    for (int s : both) {
      F k = sm(t, (s == 1 ? .079 : .226), (s == 1 ? .27 : .46)) -
            sm(t, (s == 1 ? .711 : .52), (s == 1 ? .932 : .743));
      p.plant(s, {s * .144, .101 + .046 * wave(k), .471 + .277 * k}, Y, I.pitch(-18 - 37 * k));
    }
  } else
    return false;
  return true;
}
