bool releaseField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id >= 290 && id <= 292) {
    F r = .041;
    V c;
    if (id == 290) {
      sc.at(99, 9);
      p.body(.901, 4, 0, -.073);
      p.bare = true;
      p.foot(-1, {-.176, .087, -.093});
      p.foot(1, {.177, .163 - .008 * sn(180 * a), -.038 + .327 * a}, 0, 0);
      p.rest();
      c = {.177, r, .108 + .1635 * a};
      cam.mag = 3.539;
      cam.offsetY = -.719;
      cam.offsetX = -.023;
    } else if (id == 291) {
      sc.at(91, 10);
      p.body(.924 - .137 * a, 14, .071);
      p.foot(-1, {-.175, .087, -.094});
      p.foot(1, {.149, .087, .209});
      p.swing(1, -21, 1, 31);
      p.look = -56;
      p.gaze = -12;
      pressWall(p, -1, {-.354, 1.301, .308});
      wall(.356, 1.791, .871);
      c = {.128, 1.326 - .069 * a, .316};
      cam.mag = 1.96;
      cam.offsetY = .397;
    } else {
      sc.at(84, 7);
      p.body(.872 - .151 * a, 3, -.009);
      p.feet(.182, .287);
      p.trunk = p.trunk.yaw(-8);
      for (int s : both) p.reach(s, p.clavicle() + V(s * .074, -.182, .279), {s * .58, -1, -.538});
      c = {.081, .849 - .075 * a, -.169};
      wall(-.265, 1.469, .922);
      cam.mag = 1.04;
      cam.offsetY = 0;
    }
    ball(c, r, teal, 19, 28);
    stage.shadow(c, .055);
    B b = I.pitch((id == 290 ? 228 : 92) * a);
    for (int s : both)
      tube(
          48, [&](F q) { return c + b * V(.04 * sn(q * 360), .007 * s, .04 * cs(q * 360)); }, .0013,
          0x6ce3cf);
  } else
    return false;
  return true;
}
