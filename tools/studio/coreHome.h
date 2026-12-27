bool coreHome(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 74) {
    sc.at(16, 3);
    plank(p);
    for (int s : both) {
      F k = pulse(frac(t + (s < 0 ? .5 : 0)), 0, .196, .269, .484);
      V end = p.shoulder(-s) + V(s * .021, -.105, .026);
      palm(p, s, mix(p.hand(s), end, k), {s * .64, -.86, -.42}, I.pitch(90).yaw(-s * 81 * k));
    }
  } else if (id == 76) {
    sc.at(71, 16, 1);
    F k = hold(t);
    tabletop(p, 0, .082 * k, 7 * k);
    for (int s : both) {
      V knee = p.knee(s);
      p.leg(s) = {knee, {s * .142, .212, -sqrtf(.439 * .439 - powf(.212 - knee.y, 2))}, I.pitch(70)};
    }
  } else if (id == 77) {
    sc.at(48, 16, 1);
    F q = frac(t * 2);
    int lead = t < .5 ? 1 : -1;
    F first = pulse(q, .01, .27, .527, .763), last = pulse(q, .219, .482, .743, .999);
    straight(p, .351 + .153 * (first + last));
    p.trunk = p.trunk.yaw(19 * lead * (first - last));
    for (int s : both) {
      F k = s == lead ? first : last;
      V hand = {s * .225, .046, 1.711 - .405 * sm(k, 0, .78)};
      p.reach(s, hand, {s * .66, -1, -1}, true);
      p.arm(s).wrist = I.pitch(90);
      if (k == 0 && abs(first - last) < .12) forearm(p, s, {s * .225, .046, 1.374});
    }
  } else if (id == 78 || id == 79 || id == 83) {
    sc.at(66, 16);
    F k = a;
    supine(p, (id == 78 ? 19 : (id == 79 ? 34 : 0)) * k);
    for (int s : both) {
      F leg = id == 78 ? 67 - 43 * k : (id == 83 ? 23 + 61 * k : 84);
      p.stride(s, leg, leg - 7, leg - 6, 1);
      if (id == 78)
        p.swing(s, 68 + 99 * k, 72 + 102 * k);
      else if (id == 79)
        p.reach(s, mix(p.shoulder(s) + V(.018 * s, .611, .101), p.ankle(s), k), {s * .84, .14, -1}, true);
      else
        palm(p, s, {s * .303, .052, .069}, V(.46 * s, -1, .1));
    }
  } else if (id == 80) {
    sc.at(62, 19);
    straight(p, .353);
    for (int s : both) forearm(p, s, {s * .212, .046, 1.394});
    p.stride(1, -18 * a, -22 * a, -9 * a);
  } else if (id == 82) {
    sc.at(39, 27);
    supine(p, 2);
    bentKnees(p);
    p.plant(-1, mix(p.ankle(-1), V(-.124, .57, .34), a), Y, I.pitch(67 * a));
    p.reach(1, mix(p.hip(1) + V(.165, -.062, .017), p.knee(-1) + V(.024, .011, -.057), a), {1, -.12, .17},
            true);
    palm(p, -1, {-.357, .054, .024});
  } else if (id == 84) {
    sc.at(-28, 46);
    p.body(.216, 78, .22, .121 * a);
    p.hips = I.pitch(90);
    p.gaze = 1;
    for (int s : both) forearm(p, s, p.shoulder(s) + V(s * .069, -.281, .043));
    p.plant(-1, p.p + V(-.14, -.12, -.869), -Y, I.pitch(166));
    V k = p.hip(1) + V(.433, -.021, .079);
    p.leg(1) = {k, k + V(.014, -.115, -.421), I.pitch(166)};
    roller({.426 + .061 * a, .079, .256}, .426, .079, Z);
  } else if (id == 85) {
    sc.at(46, 21);
    sideLie(p, .202, .137 * a, 25);
    for (int s : both) p.stride(s, 38, -32, 82);
    p.swing(-1, 169, 169);
    palm(p, 1, {.388, .053, .407 + p.p.z});
    roller({.018, .085, .384 + .068 * a}, .58, .085);
  } else if (id == 86) {
    sc.at(128, 21);
    sideLie(p, .315, .195 * a, 19);
    forearm(p, -1, {0, .044, .733 + p.p.z}, X);
    p.plant(-1, {0, .18, -.848 + p.p.z}, X, I.yaw(90).roll(90));
    p.plant(1, {.357, .09, -.236 + p.p.z}, X, I.yaw(106));
    p.shift[1] = V(.058, -.069, 0);
    palm(p, 1, {.319, .046, .396 + p.p.z});
    roller({0, .078, -.649 + .095 * a}, .395, .078);
  } else
    return false;
  return true;
}
