bool jumpsGym(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 169 || id == 170) {
    sc.at(id == 169 ? 63 : 58, 11, 1);
    boxLeap(p, t, id == 170);
  } else if (id == 171) {
    sc.at(51, 12, 1);
    depthJump(p, t);
  } else if (id == 172) {
    sc.at(50, 10, 1);
    heave(p, t);
  } else if (id == 173) {
    sc.at(54, 16, 2);
    F lean = pulse(t, .063, .227, .241, .38);
    F press = pulse(t, .234, .385, .715, .881);
    F r = t <= .538 ? sat((t - .385) / .153) : 1 - sat((t - .538) / .177);
    p.body(.495, -8 * lean + 6 * press, -.017 * lean);
    for (int s : both) ankleKnee(p, s, {s * .168, .065, 0});
    V c = p.clavicle() + V(0, -.101 + .103 * press, .269 + .36 * press);
    wall(1.542, 1.798, 1.019);
    medicine(p, c, .127, .947 + .16 * r, r > .025);
    med(mix(c, V(0, 1.116, 1.412), r) + Y * (.177 * rise(r)));
  } else if (id == 174) {
    sc.at(26, 14, 1);
    airborneThrow(p, t);
  } else if (id == 175) {
    sc.at(32, 14);
    plank(p, .277 + .535 * a);
    for (int s : both) {
      p.reach(s, {s * (.294 - .267 * a), .041 + .342 * a, 1.323}, V(s * .359, .123, -1), true);
      p.arm(s).wrist = I.pitch(90 + 13 * a).yaw(-s * 90 * a);
    }
  } else if (id == 176) {
    sc.at(58, 11);
    F d = 1 - 2 * a, leap = wave(2 * t);
    p.body(.867 + .247 * leap, 11, 1.673 * u);
    for (int s : both) {
      F k = d * s;
      p.foot(s, {s * .116, .087 + .113 * (1 - k) + .24 * leap, p.p.z + .353 * k}, 34 * (1 - k));
      p.swing(s, -48 * k, 71 - 51 * k, 7);
    }
  } else
    return false;
  return true;
}
