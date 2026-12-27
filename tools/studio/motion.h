#pragma once
// Contact helpers. +Z forward, Y up. Distances in metres.
F angleUp(F h, F length) { return asin(clamp(h / length, -.999f, .999f)) / deg; }
F rise(F k) { return 4 * sat(k) * (1 - sat(k)); }
F hold(F t) { return pulse(t, .03, .39, .78, .98); }
void palm(Pose& p, int s, V pos, V pole = {}, B wrist = I.pitch(90)) {
  if (pole.q() < .0001) pole = V(s * .56, .1, -1);
  p.reach(s, pos, pole, true);
  p.arm(s).wrist = wrist;
}
void forearm(Pose& p, int s, V e, V dir = Z) { p.arm(s) = {e, e + dir.unit() * .337f, axis(dir, X), false}; }
void pressWall(Pose& p, int s, V pos) { palm(p, s, pos, {s * .67, -1, -1}, I); }
void support(Pose& p, int s = -1, F height = 1.16) {
  V c = {s * .56, height, .164};
  rack(c - Y * height, height, .32);
  p.aim(s, c);
}
void squat(Pose& p, F k, F width = .21, F yaw = 18, F down = .427, F back = .222, F tilt = 32) {
  p.body(.947 - down * k, 3 + tilt * k, -back * k);
  p.feet(width, 0, yaw);
}
void ankleKnee(Pose& p, int s, V knee, F angle = 0) {
  V ankle = knee + V(0, sn(angle + 3) * .439, -.439 * cs(angle + 3));
  p.leg(s) = {knee, ankle, I.pitch(166 - angle * .4)};
}
void halfKneel(Pose& p, F advance = 0, F lean = 0, F yaw = 0) {
  p.body(.497 - .056 * advance, lean, .193 * advance);
  p.foot(1, {.141, ankleY, .456}, 0, 3);
  V h = p.hip(-1);
  F z = h.z - sqrtf(max(0.f, .441f * .441f - powf(h.y - .06, 2)));
  ankleKnee(p, -1, {-.131, .06, z});
  p.trunk = p.trunk.yaw(yaw);
}
void tabletop(Pose& p, F advance = 0, F hover = 0, F bend = 0) {
  p.body(.499 + hover, 74 + bend, advance);
  p.gaze = 2;
  for (int s : both) {
    V k = {s * .143, .063 + hover, advance};
    if (hover > 0) {
      p.leg(s) = {k, k + V(0, .216 - k.y, -sqrtf(.439 * .439 - powf(.216 - k.y, 2))), I.pitch(70)};
    } else
      ankleKnee(p, s, k);
    palm(p, s, {s * .223, .044, advance + .527});
  }
}
void straight(Pose& p, F shoulders = .665, F toes = .212, F z = 0, F x = 0) {
  F tilt = angleUp(shoulders - toes, 1.406f);
  B b = I.pitch(90 - tilt);
  p.p = V(x, toes, z) + b.y * .874;
  p.trunk = p.hips = b;
  p.gaze = -3;
  for (int s : both) p.plant(s, {x + .114 * s, toes, z}, b.z, I.pitch(70));
}
void plank(Pose& p, F y = .666, F ground = 0, F width = .225, F z = 0) {
  straight(p, y + ground, .212, z);
  for (int s : both) palm(p, s, {s * width, .043 + ground, 1.33 + z}, V(s * .58, .1, -1));
}
void baby(Pose& p, F amount, F lateral = 0) {
  F k = amount;
  p.body(.063 + sqrtf(.434 * .434 - powf(.383 * k, 2)), 74 + 23 * k, -.383 * k, .01 * lateral);
  p.trunk = I.yaw(lateral * 24).pitch(74 + 23 * k);
  p.gaze = 2;
  for (int s : both) {
    ankleKnee(p, s, {s * .169, .063, 0});
    palm(p, s, {s * .194 + .366 * lateral, .043, .58 + .135 * k - .076 * lateral}, V(s * .65, .1, -1),
         I.yaw(lateral * 26).pitch(90));
  }
}
void lateralPlank(Pose& p, F lift, bool knee = false, F surface = 0) {
  // The lower elbow, feet or lower knee stay fixed as the hips rise.
  F y = .175 + lift * (.206 + surface * .25), z = 0;
  F e = 1.327;
  if (knee) {
    e = .855;
    y = .167 + lift * .159;
  }
  F up = angleUp(.532 - y, .532);
  B b = I.pitch(90 - up).yaw(90);
  p.trunk = b;
  p.gaze = 0;
  p.p = V(0, .536, e) - b.y * .532;
  p.hips = I.pitch(90 - angleUp(y - .148 - surface, .872)).yaw(90);
  for (int s : both) {
    V end = {0, .122 + surface + s * .059, 0};
    if (knee && s < 0) {
      V k = {0, .065, p.hip(s).z - sqrtf(.441 * .441 - powf(p.hip(s).y - .065, 2))};
      p.leg(s) = {k, k + V(-.41, .015, -.157), I.yaw(19).pitch(7).roll(90)};
    } else if (knee)
      p.stride(s, 5, -4, 72);
    else
      p.plant(s, end, X, I.yaw(90).roll(90).pitch(0));
  }
  V lowShoulder = p.shoulder(-1);
  forearm(p, -1, {0, .045, lowShoulder.z - .045}, X);
  p.aim(1, p.hip(1) + V(.034, .094, 0), false);
}
void sideLie(Pose& p, F height = .175, F z = 0, F lean = 5) {
  p.body(height, 0, z);
  p.hips = I.pitch(90).yaw(90);
  p.trunk = I.pitch(90 - lean).yaw(90);
  p.gaze = 0;
  for (int s : both) {
    p.stride(s, 2, -2, 76);
    p.swing(s, 169, 179);
  }
  p.aim(1, p.hip(1) + Y * .065);
}
void reversePlank(Pose& p, F lift, F z = 0) {
  p.body(.21 + lift * .25, -28 - lift * 37, z);
  p.hips = I.pitch(-78);
  for (int s : both) {
    p.plant(s, {s * .145, ankleY, .533 + z}, Y, I);
    palm(p, s, {s * .232, .041, z - .417}, V(s * .25, .23, -1), I.pitch(-90));
  }
}
void downFace(Pose& p, F h = .139, F tilt = 0) {
  p.body(h, 90 + tilt);
  p.hips = I.pitch(90);
  p.gaze = 0;
  for (int s : both) p.stride(s, 3, -10, 55);
}
void bentKnees(Pose& p, F width = .153, F end = .454) {
  for (int s : both) p.plant(s, {s * width, .087, p.p.z + end}, Y, I.yaw(s * 5));
}
void lateralSquat(Pose& p, F step, F width = .56, F turn = 8, F depth = .395) {
  F a = abs(step);
  p.body(.818 - a * depth, 6 + 27 * a, -.158 * a, (width - .201) * step);
  for (int s : both) {
    F open = s * step < 0 ? turn : 21;
    p.foot(s, {s * width, ankleY, 0}, s * step < 0 ? -(open - 8) * a : 0, 15);
  }
}
void split(Pose& p, F depth, F behind = .41, F front = .401, F x = 0, F z = 0) {
  p.body(.882 - .371 * depth, 4 + 8 * depth, z - .065 * depth, x);
  p.foot(1, {x + .137, ankleY, z + front}, 0, 3);
  p.foot(-1, {x - .137, .204, z - behind}, 58, 1);
}
void lunge(Pose& p, F t, F scale = 1) {
  F step = pulse(t, .015, .254, .748, .989), bend = pulse(t, .163, .465, .546, .824);
  p.body(.949 - .122 * step - .333 * bend, 4 + 7 * bend, -.362 * step * scale);
  p.foot(1, {.137, ankleY, 0}, 0, 4);
  p.foot(-1, {-.137, ankleY + .126 * step + .115 * wave(step), -.84 * step * scale}, 66 * step, 2);
}
void swingArms(Pose& p, F phase, F lift = 1) {
  for (int s : both) p.swing(s, s * phase * 32 * lift, 64 + s * phase * 44 * lift, 5, 0, false);
}
void circleFoot(Pose& p, int s, F t) {
  B b = I.pitch(-18 - 32 * sn(t * 360)).roll(24 * cs(360 * t)).yaw(16 * cs(360 * t));
  p.leg(s).shoe = b;
}
void hangBand(Pose& p, F high, F z, F width = .06) {
  rack({0, 0, z}, max(high + .08f, .4f), .49);
  rod({-width - .016, high, z}, {width + .016, high, z}, .018, navy);
  for (int s : both) band({s * width, high, z}, p.hand(s), .011);
}
