bool functionalField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id >= 247 && id <= 251) {
    sc.at(id == 251 ? 24 : 48, 16, id == 251 ? 1 : 2);
    landmine(p, id, t, a);
  } else if (id == 252) {
    sc.at(-37, 13, 2);
    carry(p, u, t);
    p.swing(-1, -24 * sn(360 * t), 46 - 36 * sn(360 * t), 9);
    p.reach(1, p.shoulder(1) + V(.084, .068, .277), V(.37, -1, .106));
    kb(p.hand(1), Y, Z, .754);
  } else if (id == 253) {
    sc.at(23, 12, 1);
    lateralSquat(p, sn(360 * t), .505, 9, .297);
    goblet(p);
  } else if (id == 254) {
    sc.at(57, 16);
    F back = 61 * a;
    p.body(.064 + .433 * cs(back), 4 + 27 * a, -.433 * sn(back));
    for (int s : both) ankleKnee(p, s, {s * .18, .064, 0});
    goblet(p);
  } else if (id == 255) {
    sc.at(36, 21, 1);
    tabletop(p, 0, .079, 7);
    F take = pulse(t, .034, .148, .422, .536), give = pulse(t, .543, .648, .886, .998);
    F slide = pulse(t, .148, .422, .648, .886);
    p.chest = {.074 * (give - take), -.047 * (give + take), -.042 * (give + take)};
    V pos = {-.224 + .448 * slide, .1, .35};
    hexWeight(pos);
    for (int s : both) {
      F k = s == 1 ? take : give;
      V hand = mix(V(s * .274, .044, .572), pos, k) + Y * (.067 * wave(k));
      p.reach(s, hand, V(s * .562, .056, -.715), k < .946);
      p.arm(s).wrist = I.pitch(90);
    }
  } else if (id == 256) {
    sc.at(54, 12, 1);
    F up = pulse(t, .024, .201, .772, .985), rise = pulse(t, .188, .41, .677, .813),
      press = pulse(t, .411, .547, .577, .681);
    stepper(Z * .476, .279, .674, .421);
    p.body(.932 - .122 * up + .413 * rise, 3 + 16 * wave(rise), .181 * up + .266 * rise);
    p.foot(1, {.146, .087 + .279 * up + .214 * wave(up), .423 * up}, 0, 3);
    p.foot(-1, {-.133, .087 + .279 * rise + .246 * wave(rise), .413 * rise}, 0, 3);
    for (int s : both) rackHold(p, s, true, press);
  } else if (id == 257) {
    sc.at(43, 11);
    F up = pulse(t, .043, .315, .694, .981), pull = pulse(t, .172, .356, .681, .846),
      top = pulse(t, .293, .456, .566, .782);
    p.body(.941 - .492 * (1 - up), 5 + 56 * (1 - up), -.244 * (1 - up));
    p.feet(.287, 0, 24);
    V target = mix(V(.031, .099, .126), V(.183, .912, .185), up) + V(.051, .527, .058) * pull +
               V(-.034, .654, -.182) * top;
    p.reach(1, target, V(.971, .126 - .695 * top, -.263));
    p.swing(-1, 16 * up, 26 + 15 * up, 26);
    hexWeight(p.hand(1));
  } else if (id == 258) {
    sc.at(24, 12);
    F k = pulse(t, .051, .442, .578, .966);
    p.body(.903 - .469 * (1 - k), 4 + 57 * (1 - k), -.159 * (1 - k), -.216 + .339 * k);
    p.feet(.307, 0, 19);
    p.trunk = p.trunk.yaw(-46 + 78 * k);
    V center = mix(V(-.528, .139, .215), V(.359, 1.494, .218), k) + V(0, .115, .141) * wave(k);
    slamHold(p, center, .137);
  } else if (id == 259) {
    sc.at(61, 21, 1);
    twinPass(p, t);
  } else if (id == 260) {
    sc.at(51, 19, 6);
    squat(p, .814, .292, 19, .41, .202, 21);
    ropes(p, t, 114);
  } else if (id == 261) {
    sc.at(46, 15, 1);
    p.body(.841, -6, -.812 * a);
    walk(p, t, .184, .074, .179, true);
    footBar({0, .065, 1.628}, X, .203, .048);
    V start = p.p + V(0, .318, .483 - .224 * a), end = {0, .074, 1.63};
    for (int s : both) {
      p.aim(s, start + V(.054 * s, .044 * s, .067 * s));
    }
    tube(60, [&](F q) { return mix(start, end, q) - Y * (.341 * (1 - a) * sn(180 * q)); }, .025, navy);
    tube(
        53,
        [&](F q) {
          return mix(start + Z * .117, p.p + V(.273, -.838, -.028), q) +
                 V(.189 * sn(180 * q), .16 * sn(q * 360), 0);
        },
        .025, navy);
  } else if (id == 262) {
    sc.at(53, 13);
    p.body(.942 - .427 * a, 4 + 22 * a, -.177 * a, .064);
    p.foot(1, {.103, .087, 0});
    p.foot(-1, {-.134, .149 + .091 * a, .227 + .415 * a}, -41 * a);
    suspensionAssist(p, a, 1.035, 1.084);
  } else if (id == 263) {
    sc.at(29, 18);
    F lean = 33 - 21 * a;
    p.body(.087 + .87 * cs(lean), -lean, -.87 * sn(lean));
    p.gaze = 0;
    p.feet(.123);
    for (int s : both) {
      V dir = mix(V(s * .026, .197, .612), V(s * .394, .504, .067), a);
      p.reach(s, p.shoulder(s) + dir, V(.51 * s, -.667, -.484));
    }
    harness(p, .847, 2.42);
  } else if (id == 264) {
    sc.at(53, 18, 1);
    F z = .717 * a;
    p.body(.867, 28, z);
    walk(p, t, .277, .165, .132);
    swingArms(p, cs(360 * t));
    V mount = {0, 0, z - 1.348};
    sled(mount, false);
    V h = p.p + p.trunk.y * .108;
    tube(32, [&](F q) { return h + p.trunk * V(.162 * sn(q * 360), 0, .128 * cs(q * 360)); }, .036, navy);
    rod(mount + V(0, .101, .226), h - p.trunk.z * .13, .019, teal);
  } else
    return false;
  return true;
}
