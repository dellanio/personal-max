bool mobileField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 233) {
    sc.at(57, 16);
    F k = a;
    p.body(.376 + .53 * k, 52 + 54 * k, -.197 - .086 * k);
    p.feet(.268, 0, 23);
    p.gaze = -7;
    for (int s : both) p.reach(s, {.208 * s, .118 + .082 * k, .139}, V(s * .11, .032, .846), true);
  } else if (id == 234) {
    sc.at(21, 19);
    F up = pulse(t, .024, .25, .731, .977), rot = pulse(t, .201, .471, .544, .794);
    p.body(.937, 1, 0, -.073 * up);
    p.stand(.126);
    B b = I.yaw(73 * rot);
    V k = p.hip(1) + b * V(.039, -.438 * cs(up * 86), .438 * sn(up * 86));
    p.leg(1) = {k, k + V(0, -.439, 0), b.pitch(21 * up)};
    p.side(1, 56);
    p.side(-1, 56);
  } else if (id == 235) {
    sc.at(23, 15, 1);
    F step = pulse(t, .021, .202, .782, .982), bend = pulse(t, .149, .324, .744, .889),
      reach = pulse(t, .286, .474, .579, .732);
    forwardLunge(p, step, bend, 2);
    p.trunk = p.trunk.roll(-24 * reach);
    p.swing(-1, 175 * reach, 12 + 164 * reach, 9);
    p.aim(1, p.hip(1) + V(.097, .098, .057));
  } else if (id == 236) {
    sc.at(26, 26);
    F phi = 81 * a;
    p.body(.125 + .362 * sn(phi), 19 - 16 * a, .227 * cs(phi), -.336 * cs(phi), -15 - 25 * a);
    for (int s : both) {
      V knee = {s * .183, .066, s * .152};
      V out = s == 1 ? V(-.118, .028, -.42) : V(-.373, .029, -.231);
      V shin = mix(out, V(.336, .022, -.39), a).unit();
      p.leg(s) = {knee, knee + shin * .439, I.yaw((s == 1 ? 16 : 57) * (1 - a) - 40 * a).pitch(168)};
      p.swing(s, 43 - 32 * a, 89 - 71 * a, 27 - 19 * a);
    }
  } else if (id == 237) {
    sc.at(21, 19);
    halfKneel(p, .158 + .789 * a, 12 + 15 * a);
    p.p.x = .139 * a;
    p.plant(1, {.164, .087, .453}, {.159 + .432 * a, .19, 1}, I.yaw(23));
    V other = p.hip(-1);
    F behind = sqrtf(max(.001f, .441f * .441f - powf(other.y - .061f, 2) - powf(other.x + .134f, 2)));
    ankleKnee(p, -1, {-.134, .061, other.z - behind});
    for (int s : both) p.aim(s, p.knee(1) + V(.063 * s, .084, -.06), true);
  } else if (id == 238) {
    sc.at(144, 26);
    tabletop(p);
    F spread = sn(360 * t), shrug = cs(360 * t);
    p.chest = {0, .046 * spread, .012 * shrug};
    for (int s : both) {
      p.shift[s > 0] = V(s * .039 * spread, -.037 * spread, .054 * shrug);
      palm(p, s, {s * .238, .042, .516});
    }
    p.spine = -.039 * spread;
    cam.mag = 1.031;
    cam.offsetY = .018;
  } else if (id == 239) {
    sc.at(27, 64);
    downFace(p, .141);
    p.gaze = -5;
    for (int s : both) p.side(s, 11 + 153 * a, 3);
  } else if (id == 240) {
    sc.at(154, 37);
    downFace(p, .139);
    p.look = 53;
    for (int s : both) p.reach(s, p.clavicle() + V(s * .189, -.09, .316), {s * .64, .13, -.409}, true);
    V k = {.167, .069, -.429};
    V d = V(-sn(34 * a), cs(34 * a), 0);
    p.leg(1) = {k, k + d * .439, I.roll(34 * a).pitch(162)};
  } else if (id == 241) {
    sc.at(58, 18, 1);
    supine(p);
    for (int s : both) {
      F k = (t < .5 ? 1 : -1) == s ? wave(2 * t) : 0;
      p.stride(s, 89, 84 * k, -83 + 82 * k);
      palm(p, s, {s * .312, .045, .032});
    }
  } else if (id == 242) {
    sc.at(65, 16);
    F toe = pulse(t, .027, .215, .269, .466), heel = pulse(t, .488, .669, .764, .978);
    p.body(.912 + .108 * toe, 6 + .04 * toe, .114 * toe);
    wall(.656, 1.753, .853);
    for (int s : both) {
      p.foot(s, {s * .134, .087 + .121 * toe + .017 * heel, .093 * toe + .059 * heel}, 41 * toe - 29 * heel,
             2);
      pressWall(p, s, {s * .229, 1.36, .618});
    }
  } else if (id == 243 || id == 244) {
    sc.at(id == 243 ? 22 : 112, id == 243 ? 22 : 9);
    p.stand(id == 243 ? .118 : .148);
    p.bare = true;
    cam.mag = id == 243 ? 3.96 : 5.671;
    cam.offsetY = id == 243 ? -.718 : -.785;
    for (int s : both) {
      if (id == 243) {
        p.bigToe[s > 0] = -53 * a;
        p.littleToes[s > 0] = -49 * (1 - a);
      } else
        p.arch[s > 0] = a;
    }
  } else if (id == 245) {
    sc.at(10, 17);
    p.body(.136, 1);
    for (int s : both) {
      p.plant(s, {s * -.126, .111, .324 + .133 * s}, V(s * 1., .27, .432), I.yaw(-s * 65).roll(s * 76));
      p.aim(s, p.knee(s) + Y * .077, true);
    }
    p.look = 57 * a;
    cam.mag = 1.28;
    cam.offsetY = .099;
  } else if (id == 246) {
    sc.at(78, 9);
    supine(p, 0, .143);
    p.hips = I.pitch(-74 - 27 * a);
    p.spine = .061 - .103 * a;
    bentKnees(p);
    for (int s : both) p.aim(s, p.hip(s) + V(.018 * s, .152, 0), true);
  } else
    return false;
  return true;
}
