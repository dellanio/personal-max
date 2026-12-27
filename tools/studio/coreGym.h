bool coreGym(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 177) {
    sc.at(53, 26, 2);
    ballPlank(p, t);
  } else if (id == 178) {
    sc.at(67, 15, 2);
    ballRoll(p, a);
  } else if (id == 179) {
    sc.at(68, 16, 1);
    swissPass(p, t);
  } else if (id == 180 || id == 181) {
    sc.at(id == 180 ? 36 : 65, id == 180 ? 27 : 16);
    coreFolds(p, a, id == 181, id == 181 ? 0 : (u < .5 ? 1 : -1));
  } else if (id == 182) {
    sc.at(33, 17);
    p.body(.496);
    for (int s : both) ankleKnee(p, s, {s * .19, .064, 0});
    pallof(p, a, 0, true);
  } else if (id == 183) {
    sc.at(62, 20);
    supine(p);
    for (int s : both) {
      armsOver(p, 111 - 22 * a, .137);
      F k = s > 0 ? a : 0;
      p.stride(s, 87 - 69 * k, -6 + 8 * k, -74 + 42 * k);
    }
    rack({0, 0, -1.231}, .74, .639);
    for (int s : both) band({s * .091, .42, -1.231}, p.hand(s), .011);
  } else if (id == 184) {
    sc.at(41, 20);
    plank(p, .58, 0, .314);
    for (int s : both) p.plant(s, {s * .231, .212, 0}, p.trunk.z, I.pitch(70));
    V d = {-.141 + .534 * a, .097, 1.141};
    p.reach(1, d, V(.28, .29, -1));
    hexWeight(d);
  } else if (id == 185) {
    sc.at(27, 16);
    chop(p, a, true);
  } else if (id == 186) {
    sc.at(58, 18);
    crunchPose(p, 48 * a);
    V c = p.clavicle() + p.trunk * V(0, .089, .269 + .349 * a);
    medicine(p, c, .13, .91 + .22 * a, a > .88);
    med(c + Z * (.484 * a) + Y * .022 * a);
  } else if (id == 187) {
    sc.at(28, 12);
    p.stand(.211);
    p.trunk = p.trunk.roll(-27 * a);
    p.aim(-1, p.hip(-1) + V(-.103, .084, 0));
    p.reach(1, p.shoulder(1) - Y * .64, V(.541, 0, -1));
    dumb(p.hand(1), Z);
  } else if (id >= 188 && id <= 190) {
    sc.at(id == 189 ? 49 : 63, 30);
    armRelease(p, a, id == 189, id == 190);
  } else
    return false;
  return true;
}
