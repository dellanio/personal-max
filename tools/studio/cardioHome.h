bool cardioHome(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 5) {
    sc.at(17, 10, 2);
    F k = wave(2 * t);
    int lead = t < .5 ? 1 : -1;
    p.body(.947 - .055 * k, 2, 0, lead * .12 * k);
    for (int s : both) {
      F out = s == lead ? k : 0;
      p.foot(s, {s * (.108 + .403 * out), ankleY + .085 * wave(out), 0});
      p.side(s, 9 + 144 * k, 4);
    }
  } else if (id == 6 || id == 18) {
    sc.at(id == 6 ? 19 : 38, 9, 2);
    sideStep(p, t, .563, id == 18 ? 1 : 0, 0, .066, id == 6 ? .079 : .13);
  } else if (id == 7) {
    sc.at(66, 10, 4);
    F air = .045 * wave(2 * t);
    p.body(.934 + air, 5);
    for (int s : both) {
      F k = max(0.f, sn(360 * t) * s);
      p.foot(s, {s * .106, ankleY + air + .616 * k * k, -.338 * k}, 67 * k, 1);
    }
    swingArms(p, sn(360 * t));
  } else if (id == 8) {
    sc.at(36, 11, 1);
    F z = .85 * wave(t);
    F front = sn(360 * 4 * t);
    p.body(.854 + .028 * abs(front), 6, z);
    p.trunk = p.trunk.yaw(-24 * front);
    p.look = 15 * front;
    for (int s : both) {
      F land = max(0.f, front * s);
      p.foot(s, {s * .142, ankleY + .064 * land + (s < 0 ? .082 : 0), z + s * .256 - .074 * front * s},
             s < 0 ? 27 : 0, 7);
      F hit = sat(s * front);
      p.aim(s, p.clavicle() + p.trunk * V(s * (.144 - .036 * hit), .092, .183 + .448 * hit));
    }
  } else if (id == 10) {
    sc.at(26, 15, 1);
    F bend = pulse(frac(2 * t), .14, .393, .548, .832);
    int s = t < .5 ? 1 : -1;
    F side = s * wave(2 * t);
    p.body(.926 - .452 * bend, 5 + 62 * bend, -.224 * bend, side * .507);
    p.trunk = p.trunk.yaw(-21 * side);
    p.foot(s, {s * (.162 + .562 * abs(side)), ankleY + .096 * wave(abs(side)), 0});
    p.foot(-s, {-s * (.147 - .224 * abs(side)), ankleY + .077 * wave(bend), 0});
    for (int b : both) {
      p.swing(b, 6 - 14 * bend, 36 - 41 * bend, 14 + 19 * bend);
      if (b == s) p.reach(b, mix(p.hand(b), V(s * .565, .041, .479), bend), {.28 * b, -.133, -.834}, true);
    }
  } else if (id == 11) {
    sc.at(44, 10, 3);
    F q = frac(t * 2);
    ropeJump(p, q, 0);
    F go = sn(360 * t);
    for (int s : both) {
      F lift = max(0.f, s * go);
      p.foot(s, {s * .102, ankleY + pulse(q, .16, .49, .51, .84) * .149 + .154 * lift, -.184 * lift},
             38 * lift);
    }
  } else if (id == 12) {
    sc.at(27, 13, 3);
    ropeSweep(p, t);
  } else if (id == 13) {
    sc.at(46, 9, 3);
    squat(p, a, .207, 13, .369);
    for (int s : both) p.swing(s, 165 - 91 * a, 173 - 61 * a);
  } else if (id == 14) {
    sc.at(61, 21, 1);
    F z = -1.435 + 2.87 * (sm(t, 0, .463) - sm(t, .49, .952));
    F yaw = 180 * (sm(t, .406, .527) + sm(t, .898, 1));
    F air = .065 * rise((frac(12 * t) - .79) / .21);
    p.body(.905 + air, 10, z, 0, yaw);
    runFeet(p, frac(6 * t), .187, .319, .108, air);
    for (int s : both) cone({-.302, 0, s * 1.445}, .109);
  } else if (id == 16) {
    sc.at(32, 29, 1);
    F x = pulse(t, .015, .24, .556, .741), y = pulse(t, .248, .48, .768, .998);
    p.body(.907 + .028 * wave(t * 4), 5, .167 * (x + y), .14 * (x - y));
    for (int s : both) {
      F k = s == 1 ? x : y;
      p.foot(s, {s * (.087 + .296 * k), ankleY + .126 * wave(k), .326 * k});
    }
    swingArms(p, -sn(t * 720));
  } else if (id == 17) {
    sc.at(63, 15, 2);
    stepper(Z * .444, .154, .661, .382);
    p.body(.941, 5);
    p.feet(.13);
    for (int s : both) {
      F k = pulse(frac(t + (s == 1 ? 0 : .5)), 0, .223, .308, .48);
      p.foot(s, {s * .13, ankleY + .212 * k + .136 * wave(k), .325 * k}, 17 * k);
    }
    swingArms(p, -sn(t * 360));
  } else
    return false;
  return true;
}
