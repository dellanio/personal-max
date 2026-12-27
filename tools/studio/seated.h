bool seated(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id != 15) return false;
  sc.at(52, 11);
  sit(p, .514);
  stepper(Z * .055, .393, .72, .42);
  for (int s : both) {
    F l = std::max(0.f, s * sn(360 * t));
    p.foot(s, {s * .14, .087 + .218 * l, .432 - .077 * l});
    p.swing(s, 7 + l * 131, 16 + l * 127, 6, 0, true);
  }
  return true;
}
