bool ropeCardio(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id >= 111 && id <= 113) {
    sc.at(id == 112 ? 14 : 24, 7, 3);
    ropePractice(p, t, id);
  } else if ((id >= 114 && id <= 116) || id == 226) {
    sc.at(id == 116 ? 35 : 58, id == 116 ? 22 : 14, 6);
    squat(p, .47, .244, 17, .297, .191, 27);
    ropes(p, t, id);
  } else if (id == 122 || id == 123) {
    sc.at(63, 12, 1);
    F dir = id == 122 ? -1 : 1;
    p.body(.915 + .017 * wave(t * 2), id == 122 ? -2 : 12, u * .817 * dir);
    walk(p, t, .213, .135, .13, id == 122);
    swingArms(p, dir * cs(360 * t));
    if (id == 123)
      waist(p, {0, 1.013, -.829});
    else {
      V end = {-.373, .004, -.889};
      groundLine(end + Z * .839, end, teal, .022);
      for (int i : both) groundLine(end, end + V(i * .076, 0, .147), teal, .022);
    }
  } else if (id == 124) {
    sc.at(11, 34, 1);
    F x = .459 * sn(540 * t);
    p.body(.865 + .037 * wave(t * 6), 14, 1.26 * t, x);
    p.trunk = p.trunk.roll(-11 * cs(540 * t));
    for (int s : both) {
      F step = s * sn(t * 1080);
      p.foot(s, {x + s * .24 + .085 * step, .087 + .201 * max(step, 0.f), p.p.z - .137 * step},
             22 * sat(step), 11);
    }
    swingArms(p, sn(1080 * t));
    for (int i = 0; i < 3; i++) cone({(i == 1 ? -.721 : .721), 0, .21 + .42 * i}, .092);
  } else
    return false;
  return true;
}
