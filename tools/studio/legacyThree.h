bool legacyThree(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == -35) {
    sc.at(57, 11, 3);
    stairMachine(p, t);
  } else if (id == -5) {
    sc.at(27, 17, 4);
    p.stand(.12);
    for (int s : both) {
      V end = {s * .574, .266 * sn(360 * t), .266 * cs(360 * t)};
      p.reach(s, p.shoulder(s) + end, V(-.1 * s, -1, -.826), true);
    }
  } else if (id == -109) {
    sc.at(127, 24);
    tabletop(p);
    F angle = 360 * t;
    F drive = .143 + .766 * wave(t);
    V d = V(.093 + drive, -.873 + .512 * drive, .727 * sn(angle)).unit();
    V k = p.hip(1) + d * .441;
    V foot = V(-.208 * drive, .089 + .218 * drive - .08 * sn(angle), -1).unit();
    p.leg(1) = {k, k + foot * .439, I.pitch(171 - 48 * wave(t))};
  } else if (id == -53) {
    sc.at(56, 11);
    boxKnee(p, t);
  } else if (id == -54) {
    sc.at(36, 24);
    spider(p, t, u);
  } else if (id == -56) {
    sc.at(52, 14);
    F step = pulse(t, .023, .262, .716, .982), bend = pulse(t, .165, .452, .535, .868);
    forwardLunge(p, step, bend);
    for (int s : both) p.aim(s, p.hip(s) + V(.105 * s, .073, .063));
  } else if (id == -112) {
    sc.at(43, 19, 1);
    assistedChest(p, hold(t));
  } else if (id == -117) {
    sc.at(33, 47, 1);
    F k = hold(t);
    supine(p);
    p.stride(-1, 1, -6, 4, 6, 4);
    palm(p, -1, {-.539, .042, -.11}, V(-.126, -.02, -.712));
    B leg = I.yaw(9 + 51 * k).pitch(-147 + 46 * k);
    V knee = p.hip(1) - leg.y * .441;
    p.leg(1) = {knee, knee - leg.pitch(5).y * .439, leg.pitch(5)};
    p.reach(1, {.394 + .317 * k, .409 - .302 * k, -.086 - .19 * k}, {1, -.57, -.52});
    footLoop(p, 1);
  } else if (id == -44) {
    sc.at(47, 17);
    F dip = pulse(t, .031, .299, .334, .502) + pulse(t, .625, .724, .757, .976) * .596;
    F up = rise((t - .487) / .167);
    straight(p, .663 - .419 * dip + .187 * up);
    for (int s : both) palm(p, s, {s * .259, .043 + .215 * up, 1.33}, V(s * .65, .071, -.812));
  } else if (id == -46) {
    sc.at(64, 12, 1);
    hopLanding(p, t, false, false);
  } else if (id == -47) {
    sc.at(52, 13, 2);
    F f = frac(t * 2), swing = sm(f, .32, .63);
    F lead = (t < .5 ? 1 : -1) * (1 - 2 * swing);
    F fly = rise((f - .315) / .323);
    F dip = 1 - pulse(f, .15, .375, .583, .791);
    p.body(.841 + .225 * fly - .316 * dip, 5 + 8 * dip);
    for (int s : both) {
      F front = .5 * (1 + lead * s);
      p.foot(s, {s * .152, .087 + .122 * (1 - front) + .216 * fly, .734 * front - .36}, 58 * (1 - front));
    }
    swingArms(p, -lead);
  } else if (id == -3) {
    sc.at(59, 18);
    crunchPose(p, 31 * a);
    for (int s : both)
      p.reach(s, p.clavicle() + p.trunk * V(s * .154, .18, -.016), p.trunk * V(s * .831, -.227, .793),
              true);
  } else if (id == -25) {
    sc.at(23, 19, 1);
    F rot = sn(720 * t);
    p.body(.143, -36);
    p.trunk = p.trunk.yaw(rot * 57);
    p.gaze = 15;
    for (int s : both) {
      p.plant(s, {s * .118, .138, .69}, Y, I.pitch(-42));
      p.aim(s, p.clavicle() + p.trunk * V(s * .045, -.366 * abs(rot) - .037, .443));
    }
  } else if (id == -59) {
    sc.at(56, 17);
    coreFolds(p, a, false);
  } else if (id == -66) {
    sc.at(64, 16);
    F angle = 24 * a;
    supine(p, -angle, .136 + .532 * sn(angle), .532 * (cs(angle) - 1));
    p.hips = I.pitch(-90 - 35 * a);
    p.gaze = angle;
    for (int s : both) {
      p.stride(s, 89 + 12 * a, -2 + 17 * a, -74);
      palm(p, s, {s * .257, .043, .024});
    }
  } else if (id == -77) {
    sc.at(61, 19);
    coreFolds(p, a, false, 0, true);
  } else if (id == -101) {
    sc.at(52, 19);
    F drift = .136 * a;
    p.body(.204, -78, drift);
    p.trunk = p.trunk.yaw(39);
    p.gaze = 27;
    for (int s : both) {
      p.plant(s, {s * .137, .087, .653}, Y, I);
      p.reach(s, p.clavicle() + p.trunk * V(-s * .077, .016, .148), V(s * .437, .418, 1));
    }
    roller({0, .075, -.317}, .559);
  } else if (id == 0) {
    sc.at(48, 12);
    legStation(p, a);
  } else if (id == -4) {
    sc.at(39, 11);
    squat(p, a, .226, 18, .439, .222, 28);
    for (int s : both)
      p.reach(s, p.clavicle() + p.trunk * V(s * .106, .195, -.069), p.trunk * V(s * .846, .12, .382), true);
  } else
    return false;
  return true;
}
