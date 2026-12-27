bool mobileGym(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 125) {
    sc.at(52, 15);
    halfKneel(p, a, 12 + 24 * a);
    V end = p.ankle(1) + Y * .038;
    band({.224, .117, -.538}, end, .014);
    rack({.224, 0, -.538}, .279, .222);
    tube(20, [&](F x) { return end + V(.046 * cs(360 * x), 0, .048 * sn(360 * x)); }, .012, teal);
    for (int s : both) p.aim(s, p.knee(1) + V(s * .067, .066, -.048));
  } else if (id == 126) {
    sc.at(13, 12, 1);
    int side = t < .5 ? 1 : -1;
    F pull = wave(2 * t);
    p.stand();
    for (int s : both) {
      F k = s * side;
      V d = {s * (.026 + .393 * pull), -.076 + k * .425 * pull, .585 - .402 * pull};
      p.reach(s, p.shoulder(s) + d, {s * .56, -1, -.47});
    }
    band(p.hand(1), p.hand(-1), .015);
  } else if (id == 127) {
    sc.at(128, 13);
    rollerSlide(p, a);
  } else if (id == 128) {
    sc.at(33, 19);
    ballSeat(p, .104 * cs(360 * t), .092 * sn(360 * t));
    p.chest = {-.068 * cs(360 * t), 0, -.052 * sn(360 * t)};
  } else if (id == 129) {
    sc.at(63, 16);
    p.body(.061 + sqrtf(.438 * .438 - .238 * .238 * a * a), 21 + 46 * a, -.238 * a);
    V center = {0, .301, .666 + .219 * a};
    swiss(center, .301);
    p.gaze = -8;
    for (int s : both) {
      ankleKnee(p, s, {s * .138, .064, 0});
      palm(p, s, center + V(s * .132, .306, -.047), {s * .72, .32, -1});
    }
  } else if (id == 130) {
    sc.at(57, 14, 1);
    F down = pulse(t, .01, .26, .77, .987), twist = pulse(t, .238, .485, .567, .814);
    squat(p, down, .27, 21, .426, .176, 18);
    p.trunk = p.trunk.yaw(67 * twist);
    p.look = 21 * twist;
    p.gaze -= 25 * twist;
    V pin = {-.128, 2.068, .921};
    F z = .413 - .185 * down;
    V target = {-.234 + .461 * twist, 2.068 - sqrtf(.961 * .961 - powf(pin.z - z, 2)), z + .153 * twist};
    p.aim(-1, target);
    hooks(pin.z);
    strap(pin, p.hand(-1));
    p.reach(1, mix(p.hip(1) + V(.115, .08, .108), p.shoulder(1) + V(.371, .368, -.341), twist),
            {1, -.71, -.26}, true);
  } else if (id == 131) {
    sc.at(22, 23, 1);
    turnStraps(p, sn(360 * t) * 38);
  } else if (id == 132) {
    sc.at(15, 15);
    sit(p, .611);
    stepper(O, .489, .77, .446);
    for (int s : both) p.aim(s, p.hip(s) + V(s * .053, .041, .298));
    V k = {.166, .593, .43};
    p.leg(1) = {k, k + V(.439 * sn(36 * a), -.439 * cs(36 * a), 0), I.roll(36 * a)};
  } else if (id == 133) {
    sc.at(69, 17);
    pressBench(p, 57 + 16 * a, a);
  } else if (id == 134) {
    sc.at(32, 14);
    halfKneel(p);
    halo(p, t);
  } else if (id == 135) {
    sc.at(19, 12, 1);
    F angle = sn(360 * t) * 57;
    p.stand();
    p.trunk = p.trunk.yaw(angle);
    V c = p.clavicle() + p.trunk * V(0, .079, -.091);
    pole(c, p.trunk.x, 1.491);
    for (int s : both) p.reach(s, c + p.trunk.x * (s * .529), p.trunk * V(s * .57, -1, .32));
  } else if (id == 136) {
    sc.at(54, 19, 1);
    supine(p);
    bentKnees(p);
    armsOver(p, 86 + 91 * a, .32);
    stick(p);
  } else if (id == 137) {
    sc.at(29, 22);
    p.stand();
    V e = p.shoulder(1) + V(.043, -.305, .022);
    forearm(p, 1, e, I.yaw(-17 + 64 * a).z);
    V d = I.yaw(13 * a).x;
    p.aim(-1, p.hand(1) - d * .545);
    stick(p, 1.03);
  } else if (id == 138) {
    sc.at(22, 34);
    tiltRoll(p, 90);
    for (int s : both) {
      V d = V(s * sn(105 * a), cs(105 * a), .1);
      p.reach(s, p.shoulder(s) + d * .629, {s * 1., .1, -1}, true);
    }
  } else if (id == 139) {
    sc.at(32, 22);
    p.stand();
    p.swing(1, 0, 89, 7, 0, false);
    dumb(p.hand(1), I.roll(-62 + 132 * a).x, .824);
    cam.mag = 1.879;
    cam.offsetY = .286;
  } else if (id == 140) {
    sc.at(71, 11);
    ballSeat(p, 0, .104 * cs(360 * t), -19 * cs(360 * t));
    p.spine = -.061 * cs(360 * t);
  } else
    return false;
  return true;
}
