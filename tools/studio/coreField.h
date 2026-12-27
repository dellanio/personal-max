bool coreField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 280) {
    sc.at(64, 13);
    F thigh = 18 + 47 * a;
    p.body(.063 + .435 * cs(thigh), 53 + 16 * a, .435 * sn(thigh));
    p.gaze = -8;
    F r = .189;
    F z = p.clavicle().z + sqrtf(max(.002f, .638f * .638f - powf(p.clavicle().y - r, 2)));
    barbell({0, r, z}, X, r, 1.586, 1);
    for (int s : both) {
      ankleKnee(p, s, {s * .154, .063, 0});
      p.reach(s, {s * .233, r, z}, {s * .327, .183, -1});
      V mid = V(s * .609, r, z);
      V mark = I.pitch(z / r / deg).z * .126;
      rod(mid + mark, mid + mark + X * (s * .011), .023, teal);
    }
  } else if (id == 281) {
    sc.at(12, 13);
    F k = pulse(t, .026, .414, .592, .986);
    int side = u < .5 ? 1 : -1;
    p.body(1.064 + .079 * k, -9 * k, .033 * k, .091 * k * side);
    p.hips = I.yaw(52 * side * k).roll(15 * k * side);
    p.gaze = 17 * k;
    V h = {0, 2.216, .087};
    post(h - X * .689, h + X * .689, .024, blue);
    for (int s : both) {
      V hand = h + X * (s * .287);
      grip(hand, X, .091);
      p.reach(s, hand, {s * .734, -.347, .491});
      p.stride(s, 6 + 98 * k, -21 + 32 * k, 24 - 25 * k, 0, 1);
    }
  } else if (id == 282) {
    sc.at(83, 21);
    F height = .337 + .099 * a;
    F up = angleUp(.543 - height, .532);
    p.trunk = I.pitch(90 - up).yaw(90);
    p.p = V(0, .543, 0) - p.trunk.y * .532;
    p.hips = I.pitch(90 - angleUp(height - .429, .431)).yaw(90);
    V knee = p.hip(1) - p.hips.y * .441;
    p.leg(1) = {knee, knee + V(-.436, 0, -.048), I.yaw(90).roll(90)};
    stepper({-.134, 0, -1.047}, .455, .912, .331);
    p.leg(-1).shoe = I.yaw(90).roll(90);
    V low = V(.029, .121 + .117 * a, -1.361);
    p.plant(-1, low, X, p.leg(-1).shoe);
    forearm(p, -1, {0, .047, p.shoulder(-1).z - .051}, X);
    p.aim(1, p.hip(1) + Y * .089);
  } else if (id == 283) {
    sc.at(72, 10);
    F offset = .079 - .213 * a;
    F y = .047 + sqrtf(.309 * .309 - offset * offset);
    straight(p, y, .314 + .028 * a, offset);
    for (int s : both) forearm(p, s, {s * .202, .047, 1.408}, V(-.139 * s, 0, 1));
    supportFeet(p, .047, 1.746);
  } else if (id == 284) {
    sc.at(33, 23, 1);
    plank(p, .634, 0, .289);
    for (int s : both) p.plant(s, {s * .236, .211, 0}, p.trunk.z, I.pitch(70));
    F take = pulse(t, .024, .142, .384, .492), give = pulse(t, .516, .622, .879, .996);
    F slide = pulse(t, .142, .384, .622, .879);
    V grip = {-.244 + .488 * slide, .255, 1.073};
    kb(grip, -Y, Z);
    for (int s : both) {
      F w = s > 0 ? take : give;
      V h = mix(p.hand(s), grip, w) + Y * (.068 * wave(w));
      p.reach(s, h, V(.69 * s, .123, -.887), w < .91);
      if (w < .8) p.arm(s).wrist = I.pitch(90);
    }
  } else if (id == 285) {
    sc.at(79, 17);
    lateralPlank(p, .652 + .404 * a, false, .442);
    swiss({.032, .217, .013}, .217);
  } else if (id == 286) {
    sc.at(33, 11);
    p.body(.872, 5, 0, .522 * a);
    for (int s : both) p.foot(s, {s * .259 + .522 * a, .087, 0});
    pallof(p, a, .522 * a);
  } else if (id == 287) {
    sc.at(27, 14);
    p.body(.497);
    p.trunk = I.roll(30 * a);
    for (int s : both) ankleKnee(p, s, {s * .157, .064, 0});
    p.aim(-1, p.hip(-1) + V(-.097, .033, .122));
    p.reach(1, p.clavicle() + p.trunk * V(.155, .108, .1), p.trunk * V(1, -.516, .534));
    cable({.995, 1.782, .06}, p.hand(1), .266 * a, -X);
  } else if (id == 288) {
    sc.at(66, 13);
    B b = I.pitch(-67);
    V o = {0, .521, 0};
    supportPad(o + b * V(0, .257, -.18), b, 1.405, .415);
    p.p = o + b * V(0, .122 * a, .152 * a);
    p.trunk = b.pitch(-21 * a);
    p.hips = b.pitch(-31 * a);
    p.gaze = 12;
    V bar = o + b * V(0, .91, -.042);
    post(bar - X * .356, bar + X * .356, .022, navy);
    for (int s : both) {
      post(bar + X * (.213 * s), bar + X * (.213 * s) - b.z * .148, .027, steel);
      p.reach(s, bar + X * (.286 * s), V(.89 * s, .266, .27));
      p.stride(s, 87 + 22 * a, -4 + 14 * a, 1);
    }
  } else if (id == 289) {
    sc.at(71, 12);
    F tilt = 10 + 24 * a;
    supine(p, tilt, .135, -.055 + .11 * a);
    p.gaze = 15;
    p.spine = -.042;
    for (int s : both) {
      p.stride(s, 45 - tilt, 42 - tilt, -23, 1);
      p.swing(s, 172, 177, 5);
    }
  } else
    return false;
  return true;
}
