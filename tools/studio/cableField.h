bool cableField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 307) {
    sc.at(61, 14);
    F down = 1 - a;
    hinge(p, down, .193, 62);
    p.feet(.286, 0, 22);
    V c = p.p + V(0, -.071 - .174 * down, .202 - .132 * down);
    for (int s : both) p.reach(s, c + X * (.069 * s), {s * .65, -.183, -.94});
    V eye = c + V(0, -.088, -.198);
    ropeHandle(p, eye);
    cable({0, .154, -1.244}, eye, .461 * a, Z, false);
  } else if (id >= 308 && id <= 310) {
    sc.at(id == 310 ? 63 : (id == 308 ? 23 : -18), 12);
    anklePulley(p, a, id);
  } else if (id == 311) {
    sc.at(51, 17);
    F k = 1 - a;
    squat(p, k, .241, 19, .405, .307, 18);
    V h = p.clavicle() + V(0, -.222 - .075 * k, .451);
    for (int s : both) p.aim(s, h + X * (s * .113));
    cable({0, .091, 1.166}, h, .183 * a);
  } else if (id == 322) {
    sc.at(69, 15);
    flatBench(p, 0);
    for (int s : both) p.swing(s, 169 - 77 * a, 158 - 75 * a, -3, 0, false);
    V h = (p.hand(-1) + p.hand(1)) * .5;
    grip(h, X, .236);
    cable({0, .21, -1.463}, h, .512 * a, Z, false);
  } else if (id == 323) {
    sc.at(147, 16);
    p.body(.945, 4);
    p.stand(.146);
    F angle = -12 + 99 * a;
    V hand = p.shoulder(1) + V(.612 * sn(angle), -.612 * cs(angle), -.189);
    p.reach(1, hand, {.772, .088, -.769});
    p.aim(-1, p.hip(-1) + V(-.105, .09, .051));
    sideHandle({-.799, .117, -.283}, p.hand(1), .559 * a, X, Z);
  } else if (id == 324) {
    sc.at(48, 19);
    p.stand(.184);
    for (int s : both) {
      V pos = mix(V(s * .089, .899, .243), V(s * .306, 1.269, .259), a);
      p.reach(s, pos, V(s * 1., a * .483, -.651));
    }
    V eye = {0, .726 + .443 * a, .372};
    ropeHandle(p, eye);
    cable({0, .118, .912}, eye, .44 * a, -Z, false);
  } else if (id == 325) {
    sc.at(59, 14);
    halfKneel(p, 0, 5);
    p.aim(-1, p.hip(-1) + V(-.079, .091, .068));
    V h = p.shoulder(1) + mix(V(.033, .398, .489), V(.039, -.164, .154), a);
    p.reach(1, h, V(.41, -.566, -1));
    sideHandle({.217, 1.84, .967}, p.hand(1), .381 * a, -Z);
  } else if (id == 326 || id == 327) {
    int side = id == 326 ? -1 : 1;
    sc.at(side * 24, 27);
    p.stand(.183);
    V e = p.shoulder(1) + V(.029, -.305, .031);
    F phi = side * (34 - 83 * a);
    forearm(p, 1, e, {sn(phi), 0, cs(phi)});
    p.aim(-1, p.hip(-1) + V(-.115, .071, .047));
    sideHandle({1.023 * side, e.y, .289}, p.hand(1), .398 * a, -X * side);
  } else if (id == 328) {
    sc.at(63, 13);
    p.stand(.174);
    p.swing(1, -14, -11 + 118 * a, 7, 0, false);
    p.aim(-1, p.hip(-1) + V(-.107, .093, .06));
    sideHandle({.261, .091, -.855}, p.hand(1), .492 * a, Z, X);
  } else if (id == 329) {
    sc.at(74, 19);
    wristCable(p, a);
    cam.mag = 1.896;
    cam.offsetY = -.175;
    cam.offsetX = -.021;
  } else if (id == 330) {
    sc.at(17, 14);
    p.stand(.219);
    for (int s : both) {
      V e = p.shoulder(s) + V(.302 * s, -.039, .045);
      F phi = 12 + 121 * a;
      forearm(p, s, e, V(s * cs(phi), sn(phi), .065));
      sideHandle({1.219 * s, 1.795, .173}, p.hand(s), .432 * a, -X * s, Z);
    }
  } else
    return false;
  return true;
}
