bool jumpsBasic(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 66 || id == 67 || id == 68) {
    sc.at(id == 68 ? 64 : 23, 16, id == 66 ? 7 : 3);
    shortHops(p, t, id == 66 ? 0 : (id == 67 ? .538 : .46), id == 67);
    if (id != 66) stripe(id == 67);
  } else if (id == 69 || id == 72) {
    sc.at(58, 10, 2);
    F bend = pulse(t, .051, id == 72 ? .202 : .297, id == 72 ? .433 : .321, .419 + (id == 72 ? .11 : 0));
    F start = id == 72 ? .509 : .413;
    F fly = rise((t - start) / .162);
    bend += .84 * pulse(t, start + .147, start + .227, start + .243, start + .418);
    F swing = pulse(t, start - .189, start + .066, start + .115, start + .356);
    takeoff(p, t, bend, fly, 0, {}, .286, swing);
    if (id == 72) handsChest(p);
  } else if (id == 70 || id == 71) {
    sc.at(id == 70 ? 57 : 17, 13, 1);
    hopLanding(p, t, id == 71, true);
  } else if (id == 73) {
    sc.at(63, 14, 1);
    plyobox({0, 0, -.383}, .199, .573);
    F land = sm(t, .23, .482), bend = pulse(t, .442, .55, .65, .853);
    p.body(.941 + .199 * (1 - land) - .298 * bend, 5 + 33 * bend, -.38 + .741 * land - .16 * bend);
    for (int s : both) {
      F step = s == 1 ? sm(t, .09, .439) : sm(t, .299, .493);
      p.foot(s, {s * .158, .087 + .199 * (1 - step) + .073 * wave(step), -.381 + .742 * step});
      p.swing(s, 6 + 42 * bend, 17 + 41 * bend, 8);
    }
  } else
    return false;
  return true;
}
