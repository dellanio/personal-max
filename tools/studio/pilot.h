bool pilot(Scene& sc, const string& id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  if (id == "pm002" || id == "f36") {
    sc.at(43, 9, id == "pm002" ? 3 : 4);
    F high = id == "f36";
    F lift = high * .055 * sat(-cs(t * 720));
    p.body(.945 + .012 * abs(sn(t * 360)) + lift, high * 4);
    p.p.x = -.039 * sn(t * 360);
    p.trunk = p.trunk.yaw(8 * sn(t * 360));
    for (int s : both) {
      F step = sn(t * 360) * s, drive = max(step, 0.f);
      p.foot(s, {.118 * s, ankleY + lift + drive * drive * (.402 + high * .076), drive * .425}, drive * 5);
      p.swing(s, -step * 41, 57 + high * 13 - step * 50, 5, 0, false);
    }
  } else if (id == "f148") {
    sc.at(36, 7, 6);
    ropeJump(p, t, 0);
  } else if (id == "f38") {
    sc.at(58, 10, 3);
    F x = sc.u * 2.04;
    p.body(.825 + .014 * wave(t * 2), 46, x);
    p.gaze = -20;
    V c = Z * (x + 1.16);
    sled(c);
    for (int s : both) {
      F k = frac(t + (s == 1 ? .5 : 0)) * 2;
      F h = k < 1 ? 0 : wave(k - 1);
      F d = k < 1 ? .06 - .34 * k : -.28 + .34 * smooth(k - 1);
      p.foot(s, {s * .13, ankleY + .12 * h - .29 * min(0.f, d), x + d}, max(0.f, -d) * 85 + h * 19, 2);
      p.reach(s, c + V(s * .235, .96, -.26), V(s, -1, -1));
    }
  } else if (id == "f49") {
    sc.at(56, 8, 2);
    F drop = pulse(t, .30, .51, .62, .91);
    F lift = pulse(t, 0, .22, .27, .425);
    p.body(.94 - drop * .39, 10 - 16 * lift + 55 * drop, -.285 * drop);
    p.feet(.311, 0, 27);
    V hi = p.clavicle() + p.trunk * V(0, .582, .17);
    V b = mix(p.clavicle() + p.trunk * V(0, -.15, .33), hi, lift);
    V low = {0, .14, .405};
    V target = mix(b, low, drop);
    if (t > .332 && t < .578) {
      F q = sat((t - .332f) / .125);
      med({0, .139 + 1.49 * (1 - q * q * .62 - .38 * q) + .064 * pulse(t, .457, .50, .50, .56), .405});
      for (int s : both)
        p.reach(s, target + V(s * (.121 + .069 * sn(180 * q)), .46 * pulse(t, .332, .40, .43, .55), 0),
                {s * .283, -.117, .98});
    } else {
      med(target);
      for (int s : both)
        p.reach(s, target + X * (s * .119),
                mix(p.trunk * V(.47 * s, -1, -.18), V(s * .283, -.117, .98), drop));
    }
  } else if (id == "f57") {
    sc.at(61, 10);
    F lean = 39 - 22 * a;
    p.body(ankleY + .872 * cs(lean), -lean, -.872 * sn(lean));
    p.gaze = 0;
    for (int s : both) {
      p.plant(s, {s * .125, ankleY, 0}, p.trunk.z, I);
      V hook = {s * .137, 2.055, .515};
      V goal = p.clavicle() + p.trunk * V(s * .21, -.139 * a, .632 - .474 * a);
      p.reach(s, goal, p.trunk * V(s * .27, -.83, -1));
      strap(hook, p.hand(s));
      rod(hook - Y * .035, hook + Y * .05, .018, teal);
    }
    rod({-.44, 2.10, .515}, {.44, 2.10, .515}, .03, ink);
  } else if (id == "f76") {
    sc.at(69, 12);
    swiss({0, .31, -.24});
    p.body(.692, -87 + 29 * a, 0);
    p.gaze = 15 + 10 * a;
    for (int s : both) {
      p.foot(s, {s * .21, .087, .53});
      p.reach(s, p.clavicle() + p.trunk * V(-s * .138, -.03, .145), p.trunk * V(.39 * s, -1, .23));
    }
  } else if (id == "f85") {
    sc.at(11, 14, 2);
    p.body();
    p.feet();
    p.swing(-1, -8, 12);
    p.swing(1, 0, 90, 6, -35 + 90 * a, false);
    // Keep the elbow alongside the ribs while the forearm rotates.
    p.arm(1).e = p.shoulder(1) + V(.045, -.305, .013);
    p.arm(1).h = p.arm(1).e + V(sn(-31 + 93 * a) * .337, 0, cs(-31 + 93 * a) * .337);
    rack({-.773, 0, .32}, 1.49, .28);
    band({-.773, 1.187, .31}, p.hand(1), .012);
  } else if (id == "pm001") {
    sc.at(58, 9, 1);
    F q = frac(t * 2), s = t < .5 ? 1 : -1;
    stepper(Z * .438, .28, .825, .44);
    F lift = pulse(q, .014, .245, .72, .98), up = pulse(q, .228, .486, .532, .79);
    p.body(.94 + .298 * up, pulse(q, .12, .23, .25, .47) * 14 + 3, .421 * up);
    F flag = pulse(q, .01, .125, .13, .255) + pulse(q, .714, .848, .858, .985);
    p.foot(s, {s * .137, ankleY + .28 * lift + .233 * flag, .426 * lift}, 0, 2);
    p.foot(-s, {-s * .137, ankleY + .28 * up + .236 * wave(up), .421 * up}, wave(up) * 9, 2);
    for (int i : both) {
      F phase = (.57 * lift - up) * s * i;
      p.swing(i, -phase * 49, 56 - phase * 52, 6, 0, false);
    }
  } else if (id == "pm003") {
    sc.at(14, 34, 1);
    F angle = cs(t * 360) * 73;
    p.body(.125, -19);
    supportBehind(p, .35);
    for (int s : both) {
      V foot = {s * .582, .105, .338};
      F l = sn(angle);
      p.plant(s, foot, Y * cs(angle) + V(.48, 0, -s * .75) * l,
              I.yaw(21 * s + angle * .58).pitch(-55).roll(-angle * .62));
    }
  } else if (id == "pm004") {
    sc.at(-43, 38, 1);
    F pull = pulse(t, .18, .44, .73, .98);
    supine(p, 0, .137);
    p.stride(-1, 91 + 31 * pull, -11 + 32 * pull, 24 + 21 * pull, 2);
    V target = p.knee(-1) + V(-.054, -.058, -.039);
    p.plant(1, target, {1, .36, .23}, I.yaw(85).pitch(-40));
    for (int s : both)
      p.reach(s, mix(p.hip(-1), p.knee(-1), .632 + .112 * pull) + V(s * .071, -.028, .006),
              {s * .33, -.4, .92}, false);
  } else if (id == "f40") {
    sc.at(79, 10, 1);
    F bend = pulse(t, .02, .16, .17, .235) * .33 + pulse(t, .245, .335, .401, .54) * .266;
    F advance = sm(t, .212, .386) - sm(t, .59, .944);
    F lift = sm(t, .193, .36) - sm(t, .556, .735);
    F fly = sat((t - .209) / .182);
    F jump = 4 * fly * (1 - fly);
    F back = pulse(t, .564, .663, .725, .929);
    p.body(.954 + .319 * lift + .345 * jump - bend - .109 * back, 4 + 107 * bend + 9 * back,
           .742 * advance - .23 - .70 * bend);
    for (int s : both) {
      F down = s == 1 ? sm(t, .58, .77) : sm(t, .773, .975);
      F contact = s == 1 ? sm(t, .609, .733) : sm(t, .853, .975);
      F rise = .082 * wave(down);
      V target = {s * .159, ankleY + .32 * (sm(t, .217, .333) - contact) + .327 * jump + rise,
                  .742 * (sm(t, .206, .375) - down) - .23};
      p.foot(s, target, 7 * jump + wave(down) * 9, 3);
      F swing = 120 * pulse(t, .148, .259, .307, .541) - 31 * pulse(t, .024, .13, .143, .21);
      p.swing(s, swing, 12 + swing * .91, 5);
    }
    plyobox({0, 0, .511}, .32, .63);
  } else if (id == "f97") {
    sc.at(47, 18, 2);
    p.body(.187, -28, .121 * a);
    supportBehind(p, .295);
    p.plant(1, {.108, .204, .867 + p.p.z}, Y, I.pitch(-84));
    p.foot(-1, {-.196, .087, .344 + p.p.z}, 0, 3);
    roller({.111, .078, .619 + .062 * a}, .36, .078);
  } else
    return false;
  return true;
}
