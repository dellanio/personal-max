bool strengthGym(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 191 || id == 192) {
    sc.at(58, 11);
    if (id == 191) {
      hinge(p, a, .238, 63);
      for (int s : both) {
        p.reach(s, p.shoulder(s) + V(.031 * s, -.609, .181 - .141 * a), V(s * .59, .145, -1));
        dumb(p.hand(s), X);
      }
    } else {
      p.body(.951 - .127 * a, 2 + 68 * a, -.234 * a, .068 * a);
      p.gaze = -9;
      p.foot(1, {.128, .087, 0});
      p.stride(-1, -74 * a, -6 - 74 * a, 6 + 66 * a, 6);
      for (int s : both) {
        p.reach(s, p.shoulder(s) + V(.054 * s, -.64, -.048), V(s * .53, .092, -1));
        dumb(p.hand(s), Z);
      }
    }
  } else if (id == 193 || id == 215) {
    sc.at(47, 19);
    onPelvis(p, a, id == 215);
  } else if (id == 194) {
    sc.at(53, 12);
    p.body(.898 - .336 * a, 7 + 9 * a, -.024 * a);
    p.foot(1, {.137, .217, .348}, 0, 4);
    p.foot(-1, {-.167, .214, -.541}, 66, 1);
    stepper({.134, 0, .387}, .13, .484, .492);
    dumbSide(p);
  } else if (id == 195) {
    sc.at(16, 12);
    F step = pulse(t, 0, .28, .732, .998);
    p.body(.94 - .394 * a, 5 + 33 * a, -.136 * a, .604 * a);
    p.foot(-1, {-.141, .087, 0}, 0, 6);
    p.foot(1, {.151 + .637 * step, .087 + .125 * wave(step), 0}, 0, 14);
    for (int s : both) {
      p.reach(s, p.shoulder(s) + V(.144 * s, -.609, .135 * a), V(s * .431, -.039, -1));
      dumb(p.hand(s), Z);
    }
  } else if (id == 196) {
    sc.at(42, 12);
    calf(p, a, true);
    p.swing(1, 1, 5, 14, 0, false);
    dumb(p.hand(1), Z);
    p.side(-1, 34);
  } else if (id >= 197 && id <= 200) {
    sc.at(id == 199 ? 14 : 38, 26);
    flatBench(p, id == 198 || id == 200 ? -15 : 0);
    chestWeights(p, a, id);
  } else if (id == 201) {
    sc.at(21, 10);
    p.stand();
    for (int s : both) {
      p.reach(s, p.clavicle() + V(s * (.213 + .022 * a), -.587 + .383 * a, .241),
              V(s * .971, .252 - .217 * a, -.278));
      dumb(p.hand(s), X);
    }
  } else if (id == 202 || id == 213) {
    sc.at(id == 202 ? 138 : 146, 24);
    facePad(p);
    for (int s : both) {
      V dir = id == 202 ? (p.trunk.y * .754 + X * (s * .652)) : V(s * 1., .104, 0);
      V h = p.shoulder(s) + mix(-Y, dir, a).unit() * .624;
      p.reach(s, h, p.trunk * V(s * .588, -.507, -.879));
      dumb(p.hand(s), id == 202 ? X : Z, .847);
    }
  } else if (id == 203) {
    sc.at(42, 14);
    inclined(p);
    flatCurl(p, a, -37);
  } else if (id == 204) {
    sc.at(25, 13, 1);
    p.stand();
    for (int s : both) {
      F k = (t < .5 ? -1 : 1) == s ? wave(t * 2) : 0;
      V elbow = p.shoulder(s) + V(.02 * s, -.298, .081);
      F angle = 6 + 126 * k;
      forearm(p, s, elbow, V(-s * .778 * sn(angle), -cs(angle), .628 * sn(angle)));
      dumb(p.hand(s), {-.51 * s * sn(angle), -sn(angle), cs(angle)}, .903);
    }
  } else if (id == 205) {
    sc.at(138, 12);
    p.stand(.209);
    p.swing(1, 175, 185 + 117 * (1 - a), 13, 0, false);
    dumb(p.hand(1), Z, .807);
    p.aim(-1, p.hip(-1) + V(-.096, .108, .067));
  } else if (id == 206) {
    sc.at(46, 12);
    F k = 1 - a;
    p.body(.946 - .387 * k, 4 + 47 * k, -.243 * k);
    p.feet(.296, 0, 23);
    V handle = p.clavicle() + V(0, -.601 - .044 * k, .139 - .142 * k);
    for (int s : both) p.aim(s, handle + X * (s * .071));
    kb((p.hand(1) + p.hand(-1)) * .5);
  } else if (id == 207) {
    sc.at(28, 12);
    halfKneel(p);
    rackHold(p, -1, false, a);
    p.aim(1, p.hip(1) + V(.111, .111, .147));
  } else if (id == 208) {
    sc.at(54, 12);
    facePad(p);
    flatCurl(p, a, 47);
  } else if (id == 209) {
    sc.at(62, 12);
    sit(p, .543, 8);
    stepper(-Z * .077, .414, .576, .376);
    V front = {0, .867, .235};
    B pad = I.pitch(-44);
    supportPad(front, pad, .424, .721, .067);
    flatCurl(p, a, 52, 5);
  } else if (id == 210) {
    sc.at(23, 11, 1);
    p.stand();
    for (int s : both) rackHold(p, s, true, (t < .5 ? -1 : 1) == s ? wave(2 * t) : 0);
  } else if (id == 211) {
    sc.at(49, 19);
    p.stand();
    for (int s : both) {
      p.swing(s, 6 + 78 * a, 15 + 77 * a, 4, 58, false);
      dumb(p.hand(s), V(s * .858 * sn(84 * a), sn(43 * a), cs(75 * a)), .865);
    }
  } else if (id == 212 || id == 214) {
    sc.at(id == 212 ? 27 : 44, 23);
    lieSideLegs(p);
    if (id == 212) {
      V e = p.shoulder(1) + V(.027, -.011, -.304);
      forearm(p, 1, e, {cs(-18 + 77 * a), sn(-18 + 77 * a), 0});
      dumb(p.hand(1), Z, .752);
    } else {
      p.side(1, 8 + 75 * a, 3, false);
      dumb(p.hand(1), X, .834);
    }
  } else if (id == 216) {
    sc.at(45, 15);
    lunge(p, t);
    goblet(p);
  } else if (id == 217) {
    sc.at(44, 23);
    supine(p);
    bentKnees(p);
    chestWeights(p, a, id);
  } else if (id == 218 || id == 219) {
    sc.at(59, 13);
    kneelHang(p, a, id == 218);
  } else if (id == 220) {
    sc.at(54, 18);
    bridge(p, 1, .463 + .102 * a);
    for (int s : both) p.plant(s, {s * .147, .317 + .058 * a, .721 - .498 * a}, Y, I.pitch(-68 + 57 * a));
    supportFeet(p, .707);
  } else
    return false;
  return true;
}
