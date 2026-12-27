#pragma once
void square(F size) {
  for (int s : both) {
    groundLine({s * size, 0, -size}, {s * size, 0, size});
    groundLine({-size, 0, s * size}, {size, 0, s * size});
  }
}
void star(Pose& p, F u) {
  F phase = frac(u * 6);
  int step = min(5, int(u * 6)), s = step % 2 ? -1 : 1;
  F tilt = 37 + 53 * floor(step * .5);
  F amount = pulse(phase, .02, .425, .571, .97);
  V d = {s * sn(tilt), 0, cs(tilt)};
  p.body(.918 - .123 * amount, 6 + 9 * amount, d.z * .168 * amount, d.x * .226 * amount);
  p.foot(s, d * (amount * .528) + V(s * .156, .087 + .121 * wave(amount), 0));
  p.foot(-s, V(-s * .156, .087, 0));
  swingArms(p, -s * amount, .74);
  for (int side : both)
    for (F angle : {37.f, 90.f, 143.f}) {
      V place = {side * (.156 + sn(angle) * .528), .004, .528 * cs(angle)};
      rod(place, place + Y * .007, .075, s == side && angle == tilt ? orange : teal, 8, 22);
      groundLine(place * .822, place * .451, steel);
    }
}
void figureEight(Pose& p, F t, F u) {
  F angle = u * 360;
  F phi = atan2f(1.25 * cs(angle), 1.27 * cs(2 * angle)) / deg;
  F air = .054 * rise((frac(t * 2) - .79) / .21);
  p.body(.899 + air, 9, .635 * sn(angle * 2), 1.25 * sn(angle), phi);
  runFeet(p, t, .186, .358, .107, air);
  for (int s : both) cone({s * .688, 0, 0}, .153);
  for (int i = 0; i < 46; i++) {
    F k = 360.f * i / 46;
    groundLine({1.25 * sn(k), 0, .635 * sn(k * 2)}, {1.25 * sn(k + 4), 0, .635 * sn(2 * (k + 4))}, teal,
               .021);
  }
}
void crossJack(Pose& p, F t, int lead) {
  F wide = wave(t);
  F crossed = 1 - wide;
  F jump = .115 * wave(2 * t);
  p.body(.932 - .063 * wide + jump, 4);
  for (int s : both) {
    F front = s * lead;
    p.foot(s, {s * (-.065 + .49 * wide), .087 + jump * 1.21, .145 * front * crossed});
    V d = mix(V(-s * .525, .038 + front * .096, .328 + front * .073), V(s * .626, .051, .051), wide);
    p.reach(s, p.shoulder(s) + d + Z * (.401 * wave(wide)), {.442 * s, -.46, .85 - .96 * wide}, true);
  }
}
void walkSquare(Pose& p, F u) {
  square(.544);
  F k = frac(u * 4), step = smooth(k);
  int n = min(3, int(u * 4));
  V path[] = {{-.537, 0, -.537}, {-.537, 0, .537}, {.537, 0, .537}, {.537, 0, -.537}, {-.537, 0, -.537}};
  V c = mix(path[n], path[n + 1], step);
  p.body(.897, 8, c.z, c.x);
  F gait = frac(k * 2);
  for (int s : both) {
    F r = frac(gait + (s == 1 ? .5 : 0)), k2 = 2 * r;
    F z = .137 * (r < .5 ? 1 - 2 * k2 : -1 + 2 * smooth(k2 - 1));
    V d = (path[n + 1] - path[n]).unit();
    p.foot(s, c + V(.203 * s, .087 + (r < .5 ? 0 : .112 * wave(k2 - 1)), 0) + d * z);
  }
  swingArms(p, cs(360 * gait));
  for (int i = 0; i < 4; i++) {
    V dir = (path[i + 1] - path[i]).unit(), middle = (path[i + 1] + path[i]) * .5;
    for (int s : both)
      groundLine(middle + dir * .061, middle - dir * .062 + dir.cross(Y) * (.068 * s), teal, .031);
  }
}
