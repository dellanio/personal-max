bool cardioField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 221) {
    sc.at(45, 12);
    F dip = pulse(t, .014, .199, .231, .467), knee = pulse(t, .416, .606, .793, .988);
    F kick = pulse(t, .545, .691, .714, .852);
    int lead = u < .5 ? 1 : -1;
    squat(p, dip, .193, 16, .421, .224, 26);
    p.p.x -= .088 * knee * lead;
    p.feet(.193);
    if (knee > 0) {
      B b = I.pitch(4 * kick + 41 * (knee - kick));
      F angle = 75 * knee + 8 * kick, bend = 77 * kick - 32 * (knee - kick);
      V k = p.hip(lead) + V(lead * .074, -.429 * cs(angle), .429 * sn(angle));
      p.leg(lead) = {k, k + V(0, -.439 * cs(bend), .439 * sn(bend)), b};
    }
    for (int s : both) p.aim(s, p.clavicle() + p.trunk * V(s * .117, -.079, .212));
  } else if (id == 222) {
    sc.at(26, 14, 3);
    march(p, t, .464);
    for (int s : both) {
      F k = max(0.f, -s * sn(t * 360));
      p.aim(s, mix(p.hip(s) + V(s * .131, -.054, .062), p.knee(-s) + V(.029 * s, .079, -.062), k), true);
    }
  } else if (id == 223) {
    sc.at(8, 34, 1);
    star(p, u);
  } else if (id == 224) {
    sc.at(9, 44, 6);
    figureEight(p, t, u);
  } else if (id == 225) {
    sc.at(41, 9, 5);
    ropeJump(p, t, 6);
  } else if (id == 227) {
    sc.at(53, 19, 2);
    lunge(p, t, .82f);
    ropes(p, t + .052, 115, 2.082);
  } else if (id == 228) {
    sc.at(19, 31, 4);
    square(.289);
    F one = pulse(t, 0, .237, .477, .748), two = pulse(t, .246, .498, .732, .996);
    p.body(.873 + .027 * wave(4 * t), 14, 0, .098 * (one - two));
    for (int s : both) {
      F k = s > 0 ? one : two;
      p.foot(s, {s * (.128 + .336 * k), .087 + .115 * wave(k), 0});
    }
    swingArms(p, sn(720 * t), .742);
  } else if (id == 229) {
    sc.at(14, 14, 3);
    int lead = (int)floor(u * 3) % 2 ? 1 : -1;
    crossJack(p, t, t < .5 ? lead : -lead);
  } else if (id == 230) {
    sc.at(29, 14, 1);
    march(p, t, .406);
    for (int s : both) {
      F k = max(0.f, -s * sn(360 * t));
      p.reach(s, p.shoulder(s) + V(-s * .085, .054, .18 + .448 * k), {s * .34, -1, -.67});
    }
  } else if (id == 231) {
    sc.at(76, 19, 1);
    F pos = sn(360 * t);
    p.body(.888, 9, .183 * abs(pos));
    for (int s : both) {
      F step = s * pos;
      p.foot(s, {s * .162, .087 + .086 * max(-step, 0.f), .591 * max(0.f, step)}, 33 * max(-step, 0.f));
    }
    swingArms(p, -pos);
  } else if (id == 232) {
    sc.at(24, 39, 1);
    walkSquare(p, u);
  } else
    return false;
  return true;
}
