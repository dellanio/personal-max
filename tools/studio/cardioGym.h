#pragma once
void flywheel(V c, F angle, F r = .264, F thick = .12, bool fan = false) {
  rod(c - X * (thick * .5), c + X * (thick * .5), r, navy, 13, 30);
  for (int s : both) {
    V o = c + X * (s * thick * .5);
    rod(o, o + X * (.006 * s), r * .893, fan ? steel : blue, 10, 28);
    rod(o + X * (.006 * s), o + X * (.009 * s), r * .823, ink, 10, 28);
    for (int k = 0; k < (fan ? 17 : 6); k++) {
      V d = I.pitch(angle + 360.f * k / (fan ? 17 : 6)).y;
      rod(o + X * (.011 * s), o + X * (.011 * s) + d * (r * .786), r * (fan ? .04 : .061),
          fan ? steel : navy);
    }
    rod(o, o + X * (.024 * s), r * .236, teal);
  }
  stage.shadow(c, r * .68);
}
void grip(V at, V dir = Y, F span = .102) {
  V d = dir.unit() * span;
  rod(at - d, at + d, .022, black);
  rod(at + d, at + d * 1.08, .0225, teal);
}
void console(V c, F width = .235, F angle = 22) {
  B b = I.pitch(-angle);
  board(c, b, width, .141, .042, navy);
  board(c - b.z * .022, b, width * .84, .108, .007, steel);
  board(c - b.z * .026 + b.y * .022, b, width * .68, .04, .007, ink);
  for (int s : both)
    rod(c - b.z * .031 + b * V(s * .04, -.025, 0), c - b.z * .036 + b * V(s * .04, -.025, 0), .013,
        s == 1 ? teal : orange);
}
void post(V a, V b, F r = .035, int color = blue) { rod(a, b, r, color, 10, 12); }
void bicycle(Pose& p, F t, bool air) {
  F phase = t * 360;
  V fly = {0, air ? .34 : .293, .602}, axis = {0, .318, .165};
  footBar({0, .046, -.21}, X, .231);
  footBar({0, .046, .725}, X, .252);
  board({0, .06, .246}, I, .097, .079, .969, ink);
  post({0, .089, -.148}, axis, .047);
  post(axis, {0, .925, 0}, .032);
  post(axis, {0, .757, .529}, .049);
  post(axis + V(0, .02, -.035), {0, .605, .018}, .045, teal);
  post({0, .094, .721}, fly, .049);
  board({0, .875, 0}, I, .108, .081, .104, navy);
  oval({0, .911, 0}, I, .149, .055, .164, black);
  flywheel(fly, phase * 2, air ? .312 : .242, .134, air);
  flywheel(axis, phase, .117, .127);
  post({0, .3, .602}, {0, 1.413, .684}, .029);
  console({0, 1.405, .676});
  p.body(1.071, air ? 13 : 26);
  for (int s : both) {
    V axle = axis + X * (s * .088);
    V end = axle + V(0, s * .163 * cs(phase), s * .163 * sn(phase));
    V pedal = end + X * (s * .072);
    post(axle, end, .018, steel);
    post(end, pedal, .012, navy);
    board(pedal, I, .125, .029, .127, black);
    board(pedal + Y * .004, I, .127, .008, .13, teal);
    p.foot(s, pedal + V(0, .101, -.062), 0, 1);
    if (air) {
      V center = V(.256 * s, .663, .535);
      V dir = I.pitch(-7 - s * 12 * sn(phase)).y;
      V hold = center + dir * .623;
      post(center - dir * .312, center + dir * .703, .021, blue);
      grip(hold, dir);
      post(end, center - dir * .312, .011, steel);
      post({0, .658, .625}, center, .018, navy);
      p.aim(s, hold);
    } else {
      V h = {s * .205, 1.23, .566};
      post({0, 1.139, .661}, h - Z * .062, .018, steel);
      grip(h, Z);
      p.aim(s, h);
    }
  }
}
void treadmill(F t, bool curve = false) {
  int n = 26;
  F h = curve ? .173 : .105;
  for (int k = 0; k < n; k++) {
    F z = -.89 + (k + .5) * 1.78 / n;
    F rise = curve ? .205 * z * z : 0;
    B b = I.pitch(curve ? -21 * z : 0);
    board({0, h - .057 + rise, z}, b, .651, .105, .073, navy);
    board({0, h - .007 + rise, z}, b, .511, .013, .066, k % 3 == 0 ? rubber : ink);
    if (k % 6 == 0) stage.shadow({0, .057, z}, .209);
    for (int s : both) board({s * .296, h + rise, z}, b, .045, .008, .075, teal);
  }
  for (int s : both) {
    V base = {s * .336, h, .704}, upright = base + V(0, 1.083, .054);
    board({s * .258, h / 2, .668}, I, .11, h, .106, black);
    board({s * .258, h / 2, -.668}, I, .11, h, .106, black);
    post(base, upright, .029);
    if (curve) {
      post(upright, upright - Z * .316, .023, navy);
      grip(upright - Z * .299, -Z, .15);
    } else {
      post(upright, upright + Y * .21, .028);
      grip(upright - Z * .086, -Z, .112);
    }
    for (int j = 0; j < 3; j++) {
      F z = frac(j / 3.f - t) * 1.72 - .86;
      board({s * .211, h + .002 + (curve ? .205 * z * z : 0), z}, I, .041, .007, .032, white);
    }
  }
  post({-.337, h + 1.073, .755}, {.337, h + 1.073, .755}, .025);
  post({0, h + 1.076, .755}, {0, h + 1.362, .733}, .02);
  console({0, h + 1.381, .733}, curve ? .2 : .422, 32);
}
void treadmillUser(Pose& p, F t, bool walkMode = false, bool curve = false) {
  F air = walkMode ? 0 : .067 * rise((frac(t * 2) - .791) / .209);
  p.body(.909 + air + .016 * wave(2 * t), walkMode ? 5 : (curve ? 15 : 9));
  if (walkMode) {
    walk(p, t, .218, .124);
    swingArms(p, cs(360 * t), .61);
  } else
    runFeet(p, t, .224, .354, .115, air);
  V up = Y * (curve ? .173 : .105);
  p.p += up;
  for (int s : both) {
    p.leg(s).k += up;
    p.leg(s).a += up;
    p.arm(s).h += up;
    p.arm(s).e += up;
  }
}
void elliptical(Pose& p, F t) {
  F phase = t * 360;
  V fly = {0, .281, -.626};
  footBar({0, .055, -.74}, X, .28);
  footBar({0, .055, .638}, X, .255);
  board({0, .073, -.051}, I, .103, .108, 1.444, navy);
  flywheel(fly, phase, .223, .21);
  post({0, .095, .619}, {0, 1.503, .524}, .041);
  console({0, 1.534, .528}, .31);
  p.body(1.023 + .019 * wave(2 * t), 7);
  for (int s : both) {
    V axis = fly + X * (s * .151);
    V c = axis + V(0, s * .151 * cs(phase), .24 * s * sn(phase));
    V end = V(s * .151, .115, .624 + .216 * s * sn(phase));
    V pedal = mix(c, end, .52);
    post(axis, c, .024, silver);
    post(c, end, .026, blue);
    board(pedal + Y * .027, I, .164, .042, .312, black);
    board(pedal + Y * .047, I, .159, .01, .301, teal);
    p.foot(s, pedal + V(0, .138, -.054), 0, 1);
    V pivot = {s * .266, .877, .481};
    post({0, .877, .551}, pivot, .025, navy);
    V bottom = {s * .266, .186, end.z - .125};
    post(bottom, end, .022, silver);
    V pole = (pivot - bottom).unit();
    V hold = pivot + pole * .57;
    post(bottom, hold + pole * .132, .02, blue);
    grip(hold, pole, .159);
    p.aim(s, hold);
  }
}
void ergHandles(Pose& p, F t) {
  footBar({0, .044, .67}, X, .312);
  post({0, .044, .673}, {0, 1.103, .673}, .04);
  V c = {0, 1.045, .535};
  post({0, 1.045, .682}, c, .03);
  flywheel(c, 360 * t, .14, .217);
  stepper({0, 0, -.024}, .402, .497, .393);
  sit(p, .524, 5);
  for (int s : both) {
    V pin = c + X * (s * .155);
    V end = pin + I.pitch(360 * t).y * (s * .133);
    post(pin, end, .016, steel);
    post(end, end + X * (s * .081), .015, navy);
    p.aim(s, end + X * (s * .058));
  }
}
void climbMachine(Pose& p, F t) {
  footBar({0, .043, .378}, X, .39);
  footBar({0, .043, -.34}, X, .39);
  post({0, .052, -.34}, {0, .056, .414}, .038, blue);
  post({0, .074, .363}, {0, 2.303, .299}, .049, navy);
  console({0, 1.495, .335});
  p.body(1.077 + .036 * wave(t * 2), 7);
  for (int s : both) {
    F k = s * cs(360 * t);
    V foot = {s * .156, .305 + .171 * k, .016};
    V hand = {s * .239, 1.838 - .191 * k, .265};
    post({s * .156, .074, .247}, {s * .156, .719, .23}, .018, silver);
    post(foot, foot + Z * .295, .018, blue);
    board(foot, I, .14, .039, .277, ink);
    board(foot + Y * .017, I, .145, .012, .281, teal);
    p.foot(s, foot + V(0, .109, -.065), 0, 1);
    post({.093 * s, 1.314, .307}, {.093 * s, 2.157, .307}, .02, steel);
    post(hand, hand - X * (.143 * s), .017, ink);
    grip(hand, X, .076);
    p.aim(s, hand);
  }
}
