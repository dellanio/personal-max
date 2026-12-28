bool basics(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == -24 || id == 9) {
    sc.at(id == 9 ? 42 : 62, 19, 3);
    plank(p);
    for (int s : both) {
      F k = wave(t + (s < 0 ? .5 : 0));
      F d = sm(k, .13, 1);
      V target = {s * (.114 - (id == 9 ? .215 : .02) * d), .212 + .123 * sn(k * 180) + .026 * d, .744 * k};
      p.plant(s, target, V(id == 9 ? -.46 * s : .06 * s, -1, .68), I.pitch(70 + 32 * k));
    }
  } else if (id == -31) {
    sc.at(72, 13, 2);
    F drive = pulse(t, .02, .295, .78, 1);
    F hinge = pulse(t, .191, .377, .56, .862);
    F draw = pulse(t, .27, .433, .46, .693);
    p.body(.412, 21 - 34 * hinge, .475 - .48 * drive);
    V fly = {0, .281, 1.119};
    footBar({0, .046, 1.093}, X, .292);
    footBar({0, .046, -.389}, X, .245);
    board({0, .195, .286}, I, .094, .095, 1.61, blue);
    board({0, .099, -.389}, I, .108, .161, .075, ink);
    board({0, .254, p.p.z}, I, .323, .072, .242, navy);
    board({0, .286, p.p.z}, I, .325, .012, .24, teal);
    for (int s : both) {
      V end = {s * .158, .178, .837};
      p.plant(s, end, Y, I.pitch(-41));
      board(end + V(0, -.06, .056), I.pitch(-41), .152, .065, .322, black);
      board(end + V(0, .067, .06), I.pitch(-41), .149, .021, .038, teal);
      V grip = p.clavicle() + p.trunk * V(s * .19, -.12, .606 - .416 * draw);
      p.reach(s, grip, V(s * .68, -.39, -1));
    }
    rod(fly - X * .084, fly + X * .084, .247, ink);
    for (int s : both) {
      V c = fly + X * (s * .083);
      rod(c, c + X * (s * .009), .193, steel);
      rod(c, c + X * (s * .013), .17, black);
      for (int q = 0; q < 8; q++)
        rod(c + X * (s * .013), c + I.pitch(q * 45 + drive * 144).y * .159 + X * (s * .013), .008, blue);
      rod(c, c + X * (s * .021), .044, teal);
    }
    rod(p.hand(1) + X * .057, p.hand(-1) - X * .057, .016, black);
    rod((p.hand(-1) + p.hand(1)) * .5, fly + Y * .225, .006, rubber);
    rod(fly + Y * .09, fly + V(0, .435, .013), .016, blue);
    board(fly + Y * .441, I.pitch(15), .144, .105, .03, black);
    board(fly + Y * .446 - Z * .016, I.pitch(15), .122, .062, .009, teal);
  } else if (id == -16) {
    // Side-lying, with the top foot in a loop pulled up behind the shoulder.
    sc.at(-56, 44, 1);
    F k = hold(t);
    sideLie(p, .184, 0, 8);
    p.stride(-1, 5, 2, 12);
    p.stride(1, 1, -101 - 41 * k, 94 + 28 * k, 1);
    p.swing(-1, 172, 180, 0);
    p.reach(1, {-.202, .355, .593 + .245 * k}, {.13, .39, 1});
    footLoop(p, 1);
  } else if (id == -7 || id == -106 || id == 270) {
    sc.at(id == -7 ? 41 : 62, 11, id == 270 ? 1 : 2);
    p.stand(.116);
    support(p);
    if (id == -7) {
      p.stride(1, 49, 8, 0, 11);
      circleFoot(p, 1, t);
    } else if (id == -106) {
      F angle = 19 - 43 * cs(360 * t);
      p.stride(1, angle, angle - 11, 2 - .59 * angle, 4);
    } else {
      F k = hold(t);
      if (k > 0) {
        p.stride(1, -2, -6 - 134 * k, 6 + 101 * k, 2);
        p.shift[1] = {0, -.054 * k, -.054 * k};
        V hand = mix(p.hand(1), p.ankle(1) + V(.03, .018, .021), sm(k, .3, 1));
        p.reach(1, hand, {1, -.52, -.79}, k < .92);
      }
    }
  } else if (id == -9) {
    sc.at(76, 10);
    tabletop(p);
    p.spine = .059 - .154 * a;
    p.hips = I.pitch(67 + 34 * a);
    p.gaze = -31 + 72 * a;
  } else if (id == -12) {
    sc.at(59, 16, 1);
    F k = hold(t);
    supine(p);
    p.plant(-1, {-.143, .087, .47}, Y, I);
    p.stride(1, 51 + 36 * k, 40 + 33 * k, -7 + 30 * k, 3);
    for (int s : both) p.reach(s, mix(p.hip(1), p.knee(1), .765) + X * (s * .086), {s * .81, -.3, .31});
  } else if (id == -111 || id == 57) {
    sc.at(id == 57 ? 34 : 70, id == 57 ? 47 : 15, 1);
    baby(p, hold(t), id == 57 ? pulse(t, .33, .601, .75, .92) : 0);
  } else if (id == -43) {
    sc.at(21, 12, 2);
    F kr = frac(t * 2), s = t < .5 ? 1.f : -1.f;
    F q = sm(kr, .227, .722), height = rise((kr - .226) / .496), k = .9 - .8 * height;
    F travel = s * (q * 1.03 - .515);
    p.body(.936 + .166 * height - .237 * k, 12 + 24 * k, .05 - .15 * k, travel);
    p.trunk = p.trunk.yaw(-26 * s * (2 * q - 1));
    for (int i : both) {
      F side = i * s, load = side == 1 ? q : 1 - q;
      F cross = (1 - load) * (1 - height);
      p.foot(i, {travel + i * (.134 - .416 * cross), .087 + .297 * height + .197 * cross, -.403 * cross},
             23 * height + 57 * cross, 2);
      p.swing(i, (.5 - load) * 90, 44 + (.5 - load) * 95, 19, load < .5 ? -28 : 6, false);
    }
  } else if (id == -1) {
    sc.at(69, 16, 1);
    F k = hold(t);
    straight(p, .355);
    p.p.y -= .09 * (1 - k);
    p.p.z += .086 * (1 - k);
    p.trunk = I.pitch(75 + 9 * k);
    for (int s : both) {
      forearm(p, s, {s * .204, .045, 1.395});
      V knee = {s * .113, .061 + .242 * k, .579 - .141 * k};
      p.leg(s) = {knee, {s * .116, .212, .167 - .167 * k}, I.pitch(70)};
    }
  } else if (id == -23 || id == 75 || id == 81) {
    sc.at(66, 17, id == 75 ? 2 : 1);
    lateralPlank(p, id == 75 ? .26 + .74 * a : hold(t), id == 81);
  } else
    return false;
  return true;
}
