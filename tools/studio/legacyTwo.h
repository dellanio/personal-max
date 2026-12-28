bool legacyTwo(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == -86) {
    sc.at(13, 17);
    p.body();
    p.stand();
    V e = p.shoulder(1) + V(.048, -.305, .014);
    forearm(p, 1, e, I.yaw(62 - 96 * a).z);
    rack({.892, 0, .31}, 1.423, .276);
    band({.892, 1.187, .31}, p.hand(1), .013);
  } else if (id == -104) {
    sc.at(31, 25);
    p.stand();
    p.trunk = I.pitch(1 - 5 * a);
    for (int s : both) {
      F angle = -17 + 119 * a;
      p.reach(s, p.shoulder(s) + V(s * .628 * sn(angle), -.074 + .068 * s * (1 - a), .628 * cs(angle)),
              {s * 1., -1, -.3}, true);
    }
  } else if (id == -143) {
    sc.at(144, 9);
    post({-.556, 2.335, 0}, {.556, 2.335, 0}, .024, ink);
    for (int s : both) {
      V pole = {s * .551, 0, 0};
      footBar(pole + Y * .04, Z, .34);
      post(pole + Y * .05, pole + Y * 2.327, .025);
    }
    p.body(1.114 + .068 * a, 0, -.011);
    for (int s : both) {
      p.shift[s > 0] = Y * (.056 - .068 * a);
      p.stride(s, 13, -37, 29);
      p.reach(s, {s * .331, 2.335, 0}, V(.23 * s, -.02, -1));
      grip(p.hand(s), X);
    }
  } else if (id == -89) {
    sc.at(12, 14);
    sideStep(p, t, .546, 0, 0, .1, .177);
    loopBand(mix(p.ankle(-1), p.knee(-1), .282), mix(p.ankle(1), p.knee(1), .282), .053);
    handsChest(p);
  } else if (id == -58) {
    sc.at(64, 14);
    // The rear foot stays in the sling as the front knee bends.
    p.body(.939 - .437 * a, 3 + 13 * a, -.215 * a);
    p.foot(1, {.11, ankleY, .076}, 0, 3);
    F back = -.464 - .342 * a;
    F h = 1.893 - sqrtf(1.397 * 1.397 - (back + .623) * (back + .623));
    p.plant(-1, {-.126, h, back}, {.016, -1, .49}, I.pitch(143 + 27 * a));
    p.rest();
    V foot = p.ankle(-1) + p.leg(-1).shoe * V(0, -.025, .059);
    hooks(-.623, 1.963, .207);
    strap({-.128, 1.913, -.623}, foot);
    tube(
        28, [&](F v) { return foot + p.leg(-1).shoe * V(.064 * sn(v * 360), .075 * cs(v * 360), 0); }, .012,
        navy);
  } else if (id == -122) {
    sc.at(36, 11);
    F bend = pulse(t, 0, .235, .268, .506), press = pulse(t, .32, .57, .69, .942);
    squat(p, bend);
    for (int s : both) rackHold(p, s, false, press);
  } else if (id == -13) {
    sc.at(146, 13, 1);
    p.stand();
    F k = hold(t);
    F open = 1 - sm(t, 0, .28) + sm(t, .81, 1);
    V e = p.shoulder(1) + V(.177 - .177 * k, .235 + .066 * k, .087);
    forearm(p, 1, e, V(-.23, -.7 + open * 1.05, -.66));
    p.arm(1).open = true;
    p.reach(-1, e + V(-.033 - .36 * open, .022 - .037 * open, .006), {-.43, 1, .18});
  } else if (id == -14) {
    sc.at(-22, 14, 1);
    F k = hold(t);
    p.stand();
    p.reach(1, p.shoulder(1) + V(-.364 - .239 * k, -.147 + .098 * k, .501 - .323 * k), {0, -1, .86}, true);
    p.reach(-1, p.elbow(1) + V(-.048, .029, .039), {-.8, -1, .32});
  } else if (id == -110) {
    sc.at(58, 15, 1);
    halfKneel(p, .939 * hold(t));
    for (int s : both) p.aim(s, p.hip(s) + V(.081 * s, .083, .079));
  } else if (id == -45) {
    sc.at(58, 11);
    F crouch = pulse(t, .049, .249, .266, .39) + .821 * pulse(t, .51, .631, .657, .873);
    takeoff(p, t, crouch, rise((t - .369) / .158));
    handsChest(p);
  } else if (id == -50) {
    sc.at(64, 13, 1);
    twinPass(p, t, false);
  } else if (id == -60) {
    sc.at(47, 24);
    F angle = sn(360 * t);
    supine(p, 27 + .04 * a);
    p.trunk = p.trunk.yaw(-29 * angle);
    p.look = -12 * angle;
    for (int s : both) {
      F k = .5 + .5 * s * angle;
      p.stride(s, 28 + 88 * k, 23 - 32 * k, 14 + 24 * k);
      p.reach(s, p.clavicle() + p.trunk * V(.098 * s, .162, .028), p.trunk * V(.94 * s, -.2, 1.07), true);
    }
  } else if (id == -70) {
    sc.at(34, 13);
    p.body(.92);
    p.feet(.254);
    pallof(p, a);
  } else if (id == -71) {
    sc.at(23, 13);
    chop(p, a);
  } else if (id == -72) {
    sc.at(63, 13);
    p.body(.488 - .049 * a, 12 + 47 * a, -.058 - .139 * a);
    p.spine = -.077 * a;
    p.gaze = 14 * a;
    for (int s : both) {
      ankleKnee(p, s, {s * .159, .062, 0});
      p.reach(s, p.clavicle() + p.trunk * V(s * .125, .147, .083), p.trunk * V(.84 * s, -1, .86));
    }
    V c = (p.hand(-1) + p.hand(1)) * .5 + V(0, .238, .203);
    for (int s : both) rod(c, p.hand(s), .016, navy);
    cable({0, 1.85, .792}, c, .28 * a, -Z, false);
  } else if (id == -100) {
    sc.at(31, 23);
    p.body(.271, -42, .188 * a);
    p.trunk = p.trunk.roll(-9);
    p.gaze = 16;
    p.foot(-1, {-.176, .087, .488 + p.p.z});
    crossKnee(p, 1);
    supportBehind(p, .341);
    roller({.061, .077, .09 * a}, .519);
  } else if (id == -2) {
    sc.at(58, 13);
    plank(p, .677 - .353 * a, 0, .275);
  } else
    return false;
  return true;
}
