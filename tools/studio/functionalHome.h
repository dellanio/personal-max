bool functionalHome(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 36) {
    sc.at(27, 13);
    stepper({.543, 0, 0}, .246, .633, .592);
    F lift = pulse(t, .02, .22, .79, .979), up = pulse(t, .184, .478, .519, .82);
    p.body(.932 + .258 * up, 6 + 9 * wave(up), 0, .446 * up);
    p.foot(1, {.126 + .423 * lift, ankleY + .246 * lift + .2 * wave(lift), 0});
    p.foot(-1, {-.122 + .440 * up, ankleY + .248 * up + .194 * wave(up), .074 * up});
    swingArms(p, -1.21 * (lift - up));
  } else if (id == 37 || id == 95) {
    sc.at(54, 12);
    F k = id == 37 ? a : 1 - a;
    seatRise(p, k, id == 37 ? .89 : 1);
    if (id == 37) p.foot(-1, {-.131, .113 + .163 * k, .316}, -27, 4);
    for (int s : both) p.swing(s, id == 37 ? 73 - 46 * k : 65, 100 - 48 * k, 7);
  } else if (id == 38) {
    sc.at(67, 11);
    lunge(p, t);
    p.trunk = I.pitch(61 - 9 * a);
    p.gaze = -17;
    stepper(Z * .679, .652, .783, .49);
    for (int s : both) palm(p, s, {s * .246, .692, .518}, V(s * .45, .21, -1));
  } else if (id == 39 || id == 42) {
    sc.at(id == 39 ? 64 : 28, 18, 2);
    crawl(p, t, id == 39 ? u * .92 : 0, id == 42 ? (u - .5f) * .768 : 0);
  } else if (id == 40) {
    sc.at(62, 20, 2);
    F z = u * .884;
    p.body(.29 + .04 * wave(2 * t), -54, z);
    p.hips = I.pitch(-81);
    p.gaze = 26;
    for (int s : both) {
      F q = sn(360 * t) * s;
      p.plant(s, {s * .196, ankleY + .092 * max(0.f, q), z + .548 - .132 * cs(360 * t) * s}, Y, I);
      palm(p, s, {s * .24, .044 + .083 * max(0.f, -q), z - .472 + .112 * cs(360 * t) * s},
           V(s * .25, .08, -1), I.pitch(-90));
    }
  } else if (id == 41) {
    sc.at(58, 13, 1);
    F one = pulse(t, .012, .199, .81, .988), two = pulse(t, .164, .419, .58, .831);

    p.body(.491 + .46 * two, 7 + 21 * wave(two), .398 * two);
    ankleKnee(p, -1, {-.136, .063, 0});
    if (two > 0)
      p.foot(-1, {-.134, .087 + .13 * sm(two, 0, .11) + .126 * wave(two) - .13 * two, -.435 + .831 * two},
             (166 - 99 * sm(two, 0, .18)) * (1 - two), 1);
    V k = V(.137, .064, 0), end = {.137, .087, .407};
    p.plant(1, mix(V(.13, .069, -.433), end, one) + Y * (.232 * wave(one)),
            V(.41 + .34 * wave(one), -.53 + one, 1), I.pitch(165 - 165 * one));
    if (one == 0) ankleKnee(p, 1, k);
    for (int s : both) p.swing(s, 4 + s * 11 * (one - two), 68 + s * 17 * (one - two), 17, 0, false);
  } else if (id == 43 || id == 44) {
    sc.at(id == 43 ? 33 : 17, 16, 2);
    sideStep(p, t, .542, .23, id == 43 ? .419 : 0, .083, .184);
    if (id == 43)
      kneesBand(p);
    else
      waist(p, {-1.16, 1.029, 0});
  } else if (id == 45) {
    sc.at(56, 16, 2);
    F step = pulse(t, 0, .287, .724, 1);
    F bend = pulse(t, .12, .377, .619, .88), press = pulse(t, .279, .479, .568, .76);
    p.body(.939 - .112 * step - .272 * bend, 5, .467 * step);
    p.foot(-1, {-.138, ankleY + .104 * step, 0}, 52 * step, 2);
    p.foot(1, {.132, ankleY + .131 * wave(step), .829 * step}, 0, 3);
    for (int s : both) {
      p.reach(s, p.shoulder(s) + V(.066 * s, -.089, .166 + .459 * press), {s * .49, -.49, -1});
      band({s * .334, 1.173, -.49}, p.hand(s), .011);
    }
    rack({0, 0, -.49}, 1.329);
    rod({-.36, 1.173, -.49}, {.36, 1.173, -.49}, .018, blue);
  } else if (id == 46 || id == 47) {
    sc.at(55, 12);
    if (id == 46)
      squat(p, a, .212, 17, .442, .26, 13);
    else
      lunge(p, t);
    suspensionAssist(p, a, .896, id == 47 ? .975 : .911);
  } else if (id == 48) {
    sc.at(61, 13);
    F tilt = 29 + 16 * a;
    p.body(.158 + .872 * cs(tilt), tilt, .872 * sn(tilt));
    p.gaze = 0;
    for (int s : both) {
      p.plant(s, {s * .121, .158, 0}, p.trunk.z, I.pitch(31));
      p.reach(s, p.clavicle() + p.trunk * V(s * (.225 + .096 * a), -.098 * a, .635 - .413 * a),
              p.trunk * V(s, -.66, -1));
    }
    harness(p, .837);
  } else if (id == 49) {
    sc.at(-47, 15, 1);
    // Roll onto the forearm, bridge, sweep the leg into a half-kneel and stand.
    F roll = sm(u, .04, .194), seat = sm(u, .17, .355), bridge = sm(u, .32, .469), sweep = sm(u, .43, .61),
      tall = sm(u, .572, .729), rise = sm(u, .735, .947);
    F height = .149 + .037 * seat + .27 * bridge + .041 * tall + .454 * rise;
    F forward = .106 * bridge - .072 * sweep + .394 * rise;
    p.body(height, -90 + 32 * roll + 34 * seat + 10 * bridge + 14 * tall + 15 * wave(rise), forward,
           -.077 * roll + .077 * tall);
    p.trunk = p.trunk.roll(29 * roll + 17 * bridge - 46 * tall);
    p.gaze = 16 * roll - 16 * tall;
    p.look = 12 * seat - 12 * tall;
    V foot = {.157, ankleY, .431};
    p.plant(1, foot, {.18, 1, .48}, I.yaw(7));
    V left = mix(V(-.346, .085, .811), V(-.176, .088, -.408), sweep) +
             V(-.343 * wave(sweep), .153 * wave(sweep), 0);
    left += V(.049 * rise, .151 * wave(rise), .821 * rise);
    p.plant(-1, left, V(-.26 - .61 * wave(sweep) + .26 * sweep, .73 - 1.72 * sweep + rise, .41 + .6 * rise),
            I.pitch(-83 + 249 * sweep - 166 * rise));
    V hand = mix(V(-.818, .056, -.43), V(-.627, .042, -.223), seat);
    p.reach(-1, mix(hand, p.p + V(-.303, .031, .113), tall), {-.34, -1, -.61}, true);
    if (tall < .34) p.arm(-1).wrist = I.pitch(-93);
    p.reach(1, p.shoulder(1) + Y * .646, {1, 0, -.16});
    kb(p.hand(1), {.76, -1, -.17}, Z, .837);
  } else if (id == 50 || id == 51) {
    sc.at(id == 50 ? 62 : 29, 13, 3);
    F up = wave(t), load = 1 - sm(up, 0, .821);
    hinge(p, load, id == 50 ? .25 : .296, id == 50 ? 52 : 44);
    if (id == 50) {
      F angle = -32 + 119 * up;
      p.reach(1, p.shoulder(1) + V(-.178, -.613 * cs(angle), .613 * sn(angle)), {1, -.23, -1});
      kb(p.hand(1), I.pitch(-angle).y * (-1), X, .877);
      p.swing(-1, -23 + 36 * up, 22 + 47 * up, 22);
    } else {
      F pull = sm(up, .404, 1);
      for (int s : both)
        p.reach(s, p.clavicle() + V(.064 * s, -.61 + .491 * pull, -.207 + .432 * up), {s * 1., 1, -.41});
      kb((p.hand(-1) + p.hand(1)) * .5);
    }
  } else if (id == 52) {
    sc.at(44, 11, 1);
    p.body(.918 + .019 * wave(t * 2), 3, u * .855);
    walk(p, t, .214);
    for (int s : both) rackHold(p, s);
  } else if (id == 53 || id == 54) {
    sc.at(39, 10);
    march(p, t);
    if (id == 54)
      goblet(p);
    else {
      p.swing(1, 0, 2, 15, 0, false);
      dumb(p.hand(1), Z);
    }
  } else
    return false;
  // Keep the leading toe clear while the lower leg rotates from kneeling to standing.
  if (id == 41 || id == 49)
    for (int s : both) {
      auto& leg = p.leg(s);
      F ey = leg.shoe.y.y, ez = leg.shoe.z.y;
      F h = max({.087f * ey - .207f * ez, .043f * ey - .216f * ez, -.026f * ey - .146f * ez});
      if (leg.a.y < h) p.plant(s, {leg.a.x, h, leg.a.z}, leg.k - p.hip(s), leg.shoe);
    }
  return true;
}
