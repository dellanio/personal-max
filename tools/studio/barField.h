bool barField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 293) {
    sc.at(44, 22);
    trapBar(p, a);
  } else if (id == 294) {
    sc.at(61, 15);
    F k = 1 - a;
    p.body(.95 - .284 * k, 4 + 46 * k, -.258 * k);
    p.feet(.167, 0, 11);
    V h = p.clavicle() - Y * .625;
    h.z = .175 + .072 * k + .021 * wave(a);
    for (int s : both) {
      plyobox({s * .788, 0, .247}, .182, .419);
      p.reach(s, h + X * (s * .306), V(s * .241, .11, -1));
    }
    barbell(h, X, .201, 2.102, 2);
  } else if (id == 295) {
    sc.at(61, 15);
    hinge(p, a, .132, 56);
    p.gaze = -10;
    backBar(p, .124);
  } else if (id == 296) {
    sc.at(49, 19);
    barBridge(p, a);
  } else if (id == 297) {
    sc.at(58, 13);
    plyobox(-Z * .423, .393, .524);
    squat(p, a, .238, 17, .427, .305, 29);
    backBar(p);
  } else if (id == 298) {
    sc.at(44, 17);
    squat(p, a, .287, 26, .393, .275, 18);
    for (int s : both) {
      V elbow = p.shoulder(s) + V(s * .016, -.268, .155);
      forearm(p, s, elbow, V(-s * .459, .876, .113));
    }
    V h = (p.elbow(1) + p.elbow(-1)) * .5 + V(0, .067, .034);
    barbell(h, X, .175, 1.934);
    rod(h - X * .273, h + X * .273, .041, blue);
  } else if (id == 299) {
    sc.at(36, 14);
    squat(p, a, .238, 21, .398, .194, 19);
    V bar = p.clavicle() + Y * .534;
    bar.z = .048;
    for (int s : both) p.reach(s, bar + X * (s * .548), V(s * .722, .116, -.588));
    barbell(bar, X, .118, 1.998);
  } else if (id == 300) {
    sc.at(52, 15);
    F step = pulse(t, .028, .282, .708, .982), down = pulse(t, .211, .44, .519, .819);
    p.body(.934 - .111 * step - .335 * down, 5 + 8 * down, -.365 * step);
    p.foot(1, {.139, .087, 0});
    p.foot(-1, {-.142, .087 + .122 * step + .117 * wave(step), -.823 * step}, 62 * step);
    backBar(p, .146);
  } else if (id == 301 || id == 302) {
    sc.at(id == 301 ? 31 : 29, id == 301 ? 31 : 32);
    benchPress(p, a, id == 302);
  } else if (id == 303) {
    sc.at(51, 17);
    p.body(.767, 52, -.291);
    p.feet(.274, 0, 16);
    V end = pivotBar(0, .501 + .411 * a, 2.637, 2.403, .197);
    V handle = end + V(0, .039, -.096);
    rod(end, handle, .022, steel);
    grip(handle, X, .192);
    for (int s : both) p.reach(s, handle + X * (s * .123), {s * .532, .576, -.977});
  } else if (id == 304) {
    sc.at(47, 15);
    hinge(p, 1, .206, 53);
    V h = p.clavicle() + V(0, -.612 + .404 * a, .076 - .12 * a);
    for (int s : both) p.reach(s, h + X * (s * .264), {s * .262, .395, -1});
    barbell(h, X, .172, 1.969);
  } else if (id == 305) {
    sc.at(48, 21);
    facePad(p);
    p.gaze = 3;
    for (int s : both) p.swing(s, 47, 49 + 109 * a, 6, 0, false);
    barbell((p.hand(-1) + p.hand(1)) * .5, X, .124, 1.289);
  } else if (id == 306) {
    sc.at(61, 13);
    p.stand(.179);
    V h = p.clavicle() + V(0, -.619 + .502 * a, .173 + .018 * wave(a));
    for (int s : both) p.reach(s, h + X * (s * .247), V(s * .283, -.867, -1));
    barbell(h, X, .113, 1.46);
  } else
    return false;
  return true;
}
