bool cardioMachines(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == -26 || id == 118) {
    sc.at(64, 12, 4);
    bicycle(p, t, id == 118);
  } else if (id == -30) {
    sc.at(57, 11, 3);
    elliptical(p, t);
  } else if (id == -33 || id == -32 || id == 120) {
    sc.at(70, 12, id == -32 ? 3 : 5);
    treadmillUser(p, t, id == -32, id == 120);
    treadmill(t, id == 120);
  } else if (id == 117) {
    sc.at(63, 11, 3);
    F k = sm(a, .09, .92);
    hinge(p, k, .234, 46);
    for (int s : both) {
      F angle = 154 - 131 * k;
      p.swing(s, angle - 11, angle + 14, 9, 0, false);
      V pin = {s * .329, 2.215, .828};
      post({s * .241, .065, .752}, pin, .033);
      post(pin, p.hand(s), .005, navy);
      grip(p.hand(s), p.trunk.x, .072);
      ball(pin, .052, teal);
    }
    footBar({0, .053, .791}, X, .355);
    post({-.33, 2.217, .828}, {.33, 2.217, .828}, .028, ink);
    flywheel({0, .311, .77}, 360 * t * 2, .231, .126, true);
  } else if (id == 119) {
    sc.at(56, 16, 4);
    ergHandles(p, t);
  } else if (id == 121) {
    sc.at(74, 14, 3);
    climbMachine(p, t);
  } else
    return false;
  return true;
}
