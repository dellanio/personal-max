#pragma once
void pole(V c, V dir, F length = 1.136) {
  V d = dir.unit() * (length * .5);
  post(c - d, c + d, .017, teal);
  for (int s : both) post(c + d * (.91 * s), c + d * s, .019, navy);
}
void stick(Pose& p, F length = 1.163) { pole((p.hand(-1) + p.hand(1)) * .5, p.hand(1) - p.hand(-1), length); }
void ballSeat(Pose& p, F x, F z, F tilt = 0) {
  swiss({x * .48, .307, z * .48}, .307);
  p.body(.729 - .136 * (x * x + z * z), tilt, z, x);
  p.hips = I.pitch(tilt);
  p.trunk = I.pitch(tilt * .418);
  p.gaze = 0;
  for (int s : both) {
    p.plant(s, {s * .322, .088, .428}, {s * .427, 0, 1}, I.yaw(13 * s));
    p.aim(s, p.p + p.hips * V(.179 * s, .08, .078));
  }
}
void torsoBench(Pose& p, F bend, F h = .423) {
  p.body(.548 - bend * .097, 56 + 25 * bend, -.131 * bend);
  p.gaze = -8;
  for (int s : both) ankleKnee(p, s, {.148 * s, .061, 0});
  stepper(Z * .877, h, .832, .556);
}
void tiltRoll(Pose& p, F angle) {
  supine(p, 0, .278);
  roller({0, .076, -.23}, 1.017, .076, Z);
  bentKnees(p, .187, .552);
  for (int s : both) p.side(s, angle);
}
void turnStraps(Pose& p, F angle) {
  F tilt = 16;
  p.body(.923, -tilt, -.213);
  p.trunk = p.trunk.yaw(angle);
  p.feet(.171);
  p.gaze = 0;
  for (int s : both) p.aim(s, p.clavicle() + p.trunk * V(s * .102, -.102, .626));
  harness(p, .786);
}
void pressBench(Pose& p, F lean, F amount) {
  p.body(.492, lean, .142 * amount);
  for (int s : both) {
    ankleKnee(p, s, {s * .143, .06, .143 * amount});
    palm(p, s, {s * .219, .431, .714}, V(s * .36, .06, -1));
  }
  stepper(Z * .758, .389, .747, .38);
}
void rollerSlide(Pose& p, F u) {
  F z = .497;
  wall(z, 2.05, .857);
  p.body(.922, 5 + 6 * u, -.031);
  p.feet(.16);
  F y = 1.324 + .415 * u;
  V roll = {0, y, z - .071};
  roller(roll, .688, .071);
  for (int s : both) {
    V e = roll + V(.227 * s, -.065 + .042 * u, -.119);
    forearm(p, s, e, {-.088 * s, .976, -.043});
    p.arm(s).open = true;
  }
}
void halo(Pose& p, F time) {
  F phi = time * 360;
  V dir = {sn(phi), 0, cs(phi)};
  V side = I.yaw(45 * sn(phi)).x;
  F h = .227 + .038 * sn(phi) * sn(phi) - .085 * cs(phi);
  V c = p.clavicle() + Y * h + dir * .264;
  for (int s : both)
    p.reach(s, c + side * (.087 * s), p.trunk * V(s * 1.23, -.361 + .572 * (1 - cs(phi)), .86));
  kb(c, Y, side, .722);
}
