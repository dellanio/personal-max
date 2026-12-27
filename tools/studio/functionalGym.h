bool functionalGym(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 141) {
    sc.at(51, 16, 2);
    F z = -1.438 * u;
    p.body(.848 + .018 * wave(2 * t), -14, z);
    walk(p, t, .18, .119, .184, true);
    for (int s : both) p.reach(s, {s * .208, .971, z + .282}, V(s * .34, -1, -.476));
    sledLine({0, 0, z + 1.453}, p.hand(-1), p.hand(1));
  } else if (id == 142) {
    sc.at(49, 19, 1.5);
    rowRope(p, t, u);
  } else if (id == 143) {
    sc.at(18, 21, 2);
    sledSide(p, t, u);
  } else if (id == 144 || id == 145) {
    sc.at(id == 145 ? 60 : 115, 14);
    wallPass(p, t, id == 145);
  } else if (id == 146) {
    sc.at(29, 12, 1);
    F step = pulse(t, .008, .245, .743, .991), bend = pulse(t, .145, .332, .714, .863),
      turn = pulse(t, .287, .478, .563, .735);
    forwardLunge(p, step, bend, 4);
    p.trunk = p.trunk.yaw(67 * turn);
    slamHold(p, p.clavicle() + p.trunk * V(0, -.138, .34));
  } else if (id == 147 || id == 152) {
    sc.at(id == 147 ? 47 : 34, 12, 2);
    carry(p, u, t);
    if (id == 147)
      slamHold(p, p.clavicle() + p.trunk * V(0, -.116, .258), .164);
    else
      for (int s : both) rackHold(p, s, false);
  } else if (id == 148) {
    sc.at(68, 18, 2);
    assistedRow(p, a);
  } else if (id == 149) {
    sc.at(35, 18, 2);
    F step = pulse(t, 0, .29, .708, .998);
    p.body(.943 - .439 * a, 5 + 17 * a, -.147 * a, .587 * a);
    p.foot(-1, {-.157, .087, 0}, 0, 8);
    p.foot(1, {.159 + .611 * step, .087 + .114 * wave(step), .081 * step}, 0, 17);
    for (int s : both)
      p.reach(s, {.049 + s * .17 + .277 * a, 1.23 + .077 * a, .421 - .187 * a}, V(.41 * s, -1, -.36));
    harness(p, .927);
  } else if (id == 150) {
    sc.at(48, 14, 4);
    F rise = wave(t), angle = -35 + 126 * rise;
    hinge(p, 1 - sm(rise, 0, .785), .241, 54);
    V bottom = V(0, -cs(angle), sn(angle));
    V h = p.clavicle() + bottom * .61;
    int lead = (int)floor(u * 4) % 2 ? 1 : -1;
    for (int s : both) {
      F guide = s == lead ? sm(t, 0, .469) : 1 - sm(t, .532, 1);
      V free = p.shoulder(s) + V(s * .241, -.37, -.36);
      p.reach(s, mix(free, h + X * (s * .047), guide), V(s * .634, -.365, -.44), guide < .968);
    }
    kb(h, bottom, X, .913);
  } else if (id == 151) {
    sc.at(44, 13, 2);
    F up = pulse(t, .067, .386, .687, .959), curl = sm(up, .379, .995);
    hinge(p, 1 - up, .358, 58);
    p.feet(.278, 0, 21);
    V start = {.032, .237, .186}, finish = {.239, 1.53, .161};
    V h = mix(start, finish, up) + V(.02, .019, .134) * wave(up);
    p.reach(1, h, V(.226, -.756, .45));
    p.swing(-1, -27 + 38 * up, 23 + 41 * up, 23);
    kb(p.hand(1), V(.953 * curl, -1 + .349 * curl, -.549 * curl), I.yaw(-89 * curl).x, .916);
  } else if (id == 153) {
    sc.at(31, 10, 1);
    F dip = pulse(t, .033, .238, .279, .502), top = pulse(t, .397, .626, .706, .948);
    squat(p, dip, .224, 20, .43, .21, 22);
    for (int s : both) rackHold(p, s, true, top);
  } else if (id == 154) {
    sc.at(34, 23, 1);
    F push = pulse(t, .013, .178, .213, .377), right = pulse(t, .373, .519, .552, .689),
      left = pulse(t, .685, .816, .848, .987);
    plank(p, .659 - .366 * push, .058, .223);
    for (int s : both) {
      p.plant(s, {s * .209, .212, 0}, p.trunk.z, I.pitch(70));
      F r = s == 1 ? right : left;
      V target = {s * .223, .101 + .473 * r, 1.33 - .376 * r};
      p.reach(s, target, {s * .39, .11, -1});
      hexWeight(p.hand(s));
    }
  } else if (id == 155) {
    sc.at(21, 12, 2);
    F step = pulse(t, 0, .29, .708, .998);
    p.body(.944 - .417 * a, 5 + 28 * a, -.189 * a, .61 * a);
    p.foot(-1, {-.146, .087, 0}, 0, 6);
    p.foot(1, {.159 + .618 * step, .087 + .13 * wave(step), 0}, 0, 16);
    goblet(p, true);
  } else if (id == 156) {
    sc.at(55, 12);
    lunge(p, t);
    for (int s : both) {
      p.swing(s, 0, 8 + 125 * a, 13, 0, false);
      dumb(p.hand(s), X, .853);
    }
  } else if (id == 157) {
    sc.at(52, 13);
    squat(p, a);
    for (int s : both)
      p.reach(s, p.shoulder(s) + V(s * .04, -.107 - .175 * a, .615 - .491 * a), V(s * .41, -.483, -1));
    hangBand(p, 1.073, 1.25, .148);
  } else if (id == 158) {
    sc.at(58, 12);
    p.body(.859 - .362 * a, 5, 0);
    p.feet(.209, .4);
    handsChest(p);
    swiss({0, p.p.y + .164, -.392}, .291);
    board({0, .979, -.716}, I, 1.08, 1.958, .061, 0xb8c9d7);
  } else
    return false;
  return true;
}
