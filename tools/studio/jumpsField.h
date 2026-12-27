bool jumpsField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 273 || id == 274 || id == 276 || id == 277) {
    bool obstacles = id == 273, rotate = id == 274, triple = id == 276, single = id == 277;
    int n = single || rotate ? 2 : 3;
    sc.at(rotate ? 44 : single ? 56 : obstacles ? 48 : 54, obstacles ? 16 : 12, n);
    int part = min(n - 1, int(u * n));
    F w = obstacles ? .229 : triple ? .243 : .168;
    F begin = .411 - w * .21;
    F q = sat((t - begin) / w), air = rise(q);
    F bend = pulse(t, .046, begin - .164, begin - .141, begin + .018) * .807 +
             pulse(t, begin + w - .016, begin + w + .125, begin + w + .151, .975) * .881;
    F arms = pulse(t, begin - .167, begin + .095, begin + w - .022, .963);
    F z = rotate ? 0 : (single ? (part == 0 ? q : 1 - q) * .736 : (part + q) * (obstacles ? .689 : .878));
    F angle = rotate ? 90 * (part == 0 ? smooth(q) : 1 - smooth(q)) : 0;
    F height = obstacles ? .251 : triple ? .243 : .238;
    F free = single && !part ? 1 - sm(q, .066, .935) : 0;
    F face = single && part ? -1 : 1;
    V root = V(.131 * free, .946 + height * air - .277 * bend, z) - I.yaw(angle).z * (bend * .157);
    p.body(root.y, 4 + 28 * bend, root.z, root.x, angle);
    for (int s : both) {
      F fold = s < 0 ? free : 0;
      V foot = V(0, .087, z) +
               p.hips * V(.133 * s, (height + .132) * air + fold * .192, -.227 * fold - .093 * air * face);
      p.foot(s, foot, 21 * air + 29 * fold, 6);
      p.swing(s, 7 + 117 * arms - 48 * bend, 18 + 116 * arms - 37 * bend, 5);
    }
    if (obstacles) {
      for (int i = 0; i < 3; i++) {
        V c = Z * ((i + .5f) * .689);
        for (int s : both) {
          V o = c + X * (.373 * s);
          rod(o + Z * .08 + Y * .018, o - Z * .118 + Y * .018, .016, navy);
          rod(o, o + Y * .129, .015, teal);
        }
        for (int k = 0; k < 7; k++)
          rod(c + V(-.379 + .108 * k, .129, 0), c + V(-.379 + .108 * (k + 1), .129, 0), .016,
              k % 2 ? navy : teal);
      }
    } else if (rotate) {
      groundLine(V(-.419, 0, .335), V(.335, 0, .335), teal, .032);
      groundLine(V(.335, 0, -.419), V(.335, 0, .335), blue, .032);
    } else if (triple) {
      for (int i = 0; i < 4; i++) groundLine(V(-.36, 0, .878 * i), V(.36, 0, .878 * i), teal, .029);
    } else
      for (int i = 0; i < 2; i++) groundLine(V(-.335, 0, .736 * i), V(.335, 0, .736 * i), teal, .03);
  } else if (id == 275) {
    sc.at(31, 36, 8);
    for (auto d : {X, Z}) groundLine(-d * .873, d * .873, teal, .038);
    int n = min(7, int(u * 8));
    V dir[] = {Z, X, -Z, -X};
    F q = sat((t - .298) / .449), fly = rise(q);
    V v = dir[n / 2] * (.582 * (n % 2 ? 1 - q : q));
    F bend = pulse(t, 0, .11, .124, .318) + pulse(t, .716, .877, .883, 1);
    p.body(.929 + .147 * fly - .124 * bend, 7 + 14 * bend, v.z, v.x);
    for (int s : both) {
      p.foot(s, v + V(s * .111, .087 + .216 * fly, 0), 18 * fly);
      p.swing(s, 2 + 49 * wave(t) - 21 * bend, 22 + 45 * wave(t) - 11 * bend, 11);
    }
  } else if (id == 278) {
    sc.at(62, 11, 1);
    if (t < .318) {
      F r = 2 * t / .318;
      F gather = sm(t, .226, .318);
      F air = .048 * rise((frac(2 * r) - .755) / .245) * (1 - gather);
      F z = 1.941 * t / .318;
      p.body(.886 + .021 * wave(2 * r) + air, 12, z);
      runFeet(p, r, .224, .305, .13, air);
      for (int s : both)
        p.foot(s, mix(p.ankle(s), V(.152 * s, .087, 1.941), gather),
               p.leg(s).shoe.z.y * (-36) * (1 - gather));
      swingArms(p, cs(360 * r) * (1 - gather), 1.12);
    } else {
      F knee = pulse(t, .318, .418, .439, .551) + pulse(t, .645, .725, .757, .967);
      F air = rise((t - .544) / .112), arms = pulse(t, .427, .589, .657, .921);
      F finish = sm(t, .318, .424);
      p.body(.945 - .059 * (1 - finish) - .308 * knee + .337 * air, 5 + 7 * (1 - finish) + 31 * knee,
             1.941 - .19 * knee);
      for (int s : both) {
        p.foot(s, {.152 * s, .087 + .392 * air, 1.941}, 21 * air);
        p.swing(s, -42 * knee + 168 * arms, 64 - 45 * finish - 61 * knee + 153 * arms, 6);
      }
    }
  } else if (id == 279) {
    sc.at(58, 10, 1);
    p.body(.914 + .142 * a, 3, 0, .119);
    for (int s : both) {
      F free = s < 0 ? 1 : 0;
      p.foot(s, {.133 * s, .087 + .121 * a + .236 * free, -.267 * free}, 23 * a + 35 * free);
      p.aim(s, p.hip(s) + V(.091 * s, .076, .061));
    }
  } else
    return false;
  return true;
}
