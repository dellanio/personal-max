#pragma once
void bridge(Pose& p, F lift, F top = .432, F leg = .474, F surface = 0) {
  F h = .142 + lift * (top - .142);
  F tilt = angleUp(h - .137 - surface, .532);
  supine(p, -tilt, h, .53 * (cs(tilt) - 1));
  p.gaze = tilt * .95;
  for (int s : both) {
    p.plant(s, {s * .158, .087, leg}, Y, I.yaw(7 * s));
    palm(p, s, {s * .308, .052 + surface, .063});
  }
}
void calf(Pose& p, F lift, bool one = false) {
  p.body(.955 + .108 * lift, 3, .088 * lift, one ? .062 : 0);
  for (int s : both) {
    if (one && s < 0)
      p.stride(-1, 8, -54, 37);
    else
      p.foot(s, {s * .109, .087 + .118 * lift, .098 * lift}, 44 * lift, 3);
  }
  p.rest();
}
void behindLeg(Pose& p) {
  V end = {.242, .087, .077};
  p.plant(1, end, X, I.yaw(101));
  palm(p, 1, {.377, .041, .34});
}
void lieSideLegs(Pose& p) {
  sideLie(p, .192, 0, 32);
  forearm(p, -1, {0, .045, .455}, X);
  palm(p, 1, {.33, .042, .368});
  for (int s : both) {
    p.leg(s).shoe = I.yaw(90).roll(90);
  }
}
void bandCurl(Pose& p, F a, F sep = .28) {
  p.stand(.153);
  for (int s : both) {
    p.swing(s, 2 + 3 * a, 11 + 114 * a, 7, 1, false);
    band({s * .153, .018, .04}, p.hand(s), .011);
  }
}
void wallRaise(Pose& p, F lift) {
  F tip = -32 * lift;
  p.body(.912, 0, 0);
  for (int s : both) {
    p.foot(s, {s * .16, ankleY + .023 * lift, .288 + .064 * lift}, tip);
  }
  p.rest();
  wall(-.19, 1.669, .92);
}
void bandPress(Pose& p, F amount) {
  for (int s : both) {
    p.reach(s, p.shoulder(s) + V(.068 * s, -.067, .161 + .466 * amount), {s * .69, -.31, -1});
    band({.326 * s, 1.369, -.565}, p.hand(s), .011);
  }
  rack({0, 0, -.565}, 1.526);
  rod({-.36, 1.369, -.565}, {.36, 1.369, -.565}, .019, blue);
}
