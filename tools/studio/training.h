#pragma once
// A flat-sided dumbbell stays planted in supporting positions.
void hexWeight(V h) {
  rod(h - Z * .127, h + Z * .127, .016, silver);
  for (int s : both) {
    rod(h + Z * (.091 * s), h + Z * (.161 * s), .111, navy, 9, 6);
    rod(h + Z * (.119 * s), h + Z * (.134 * s), .112, teal, 9, 6);
    rod(h + Z * (.16 * s), h + Z * (.164 * s), .053, blue, 9, 6);
    stage.shadow(h + Z * (.13 * s), .082);
  }
}
void sledLine(V mount, V left, V right) {
  sled(mount, false);
  V joint = mount + V(0, .099, -.226);
  for (int s : both) rod(joint + V(s * .148, 0, .038), s > 0 ? right : left, .012, teal);
}
void rowRope(Pose& p, F t, F u) {
  p.body(.138, 8 + 4 * sn(720 * t));
  for (int s : both) {
    p.plant(s, {s * .214, .087, .824}, Y, I.pitch(-77).yaw(s * 14));
    F f = frac(t + (s == 1 ? .5f : 0.f));
    // The hand pulls in a straight line and circles outside during the return.
    F sweep = wave(2 * f - 1) * (f > .5);
    F z = .607 - .441 * (f < .5 ? f * 2 : 1 - smooth(f * 2 - 1));
    p.reach(s, {s * (.047 + .122 * sweep), .491 + .104 * sweep, z}, V(s * .62, -.624, -1), sweep > .38);
  }
  V mount = {0, 0, 2.635 - 1.27 * u};
  sled(mount, false);
  V knot = {0, .491, .61}, loose = {0, .491, .173};
  rod(mount + V(0, .105, -.216), knot, .018, teal);
  rod(knot, loose, .019, teal);
  tube(28, [&](F q) { return mix(loose, V(.389, .026, .17), q) + Y * (.084 * sn(360 * q)); }, .018, teal);
  tube(
      62,
      [&](F q) {
        return V(.541 - .152 * cs((1.5 + 1.24 * u) * 360 * q), .026 + .015 * q,
                 .17 + .145 * sn((1.5 + 1.24 * u) * 360 * q));
      },
      .017, teal);
}
void sledSide(Pose& p, F t, F u) {
  F step = sm(t, 0, .47), close = sm(t, .5, 1);
  F x = .468 * (floor(u * 2) + .5 * (step + close));
  p.body(.857 + .018 * wave(2 * t), 11, 0, x);
  p.foot(1, {.186 + .468 * (floor(u * 2) + step), ankleY + .093 * wave(step), 0});
  p.foot(-1, {-.186 + .468 * (floor(u * 2) + close), ankleY + .057 * wave(close), 0});
  p.trunk = p.trunk.yaw(-24);
  p.look = 31;
  for (int s : both) p.aim(s, p.clavicle() + p.trunk * V(.065 * s - .093, -.249, .228));
  V track = {x - 1.574, 0, .242};
  sled(track, false);
  rod(track + V(.272, .092, 0), (p.hand(-1) + p.hand(1)) * .5, .017, teal);
}
void medicine(Pose& p, V c, F rad = .126, F reach = .97, bool open = false) {
  for (int s : both) p.reach(s, c + p.trunk.x * (s * rad * reach), p.trunk * V(.672 * s, -.814, -.497), open);
}
void wallPass(Pose& p, F t, bool squatBall) {
  // The rebound comes back to the release point before the arms soften.
  F throwNow = squatBall ? .475 : .425, hit = throwNow + .119, land = hit + .144;
  F flight = t < hit ? sat((t - throwNow) / .119f) : 1 - sat((t - hit) / .144f);
  F extend = pulse(t, throwNow - .146, throwNow, land, land + .149);
  F sway = pulse(t, .036, .247, .259, throwNow) - .277 * pulse(t, throwNow - .066, throwNow, land, .997);
  V c, impact;
  if (squatBall) {
    F dip = pulse(t, .025, .269, .275, .449) + .375 * pulse(t, land, land + .127, land + .135, 1);
    squat(p, dip, .248, 22, .431, .248, 27);
    p.gaze -= 16;
    c = p.clavicle() + V(0, -.086 + .603 * extend, .301 + .092 * extend);
    impact = {0, 2.503, 1.359};
    wall(1.49, 2.77, .893);
  } else {
    p.body(.875 - .061 * abs(sway), 9, 0, .136 * sway, 22 + 13 * sway);
    for (int s : both) {
      F pivot = (s == 1 ? sm(extend, .41, 1) : 0);
      p.plant(s, {s * .32 - .052 * pivot, .087 + .063 * pivot, -.129 * s},
              I.yaw(27 + 16 * sway - 39 * pivot).z, I.yaw(25 + 15 * sway - 38 * pivot).pitch(18 * pivot));
    }
    p.trunk = p.trunk.yaw(58 * sway - 12 * extend);
    p.look = -21 - 42 * sway;
    c = p.clavicle() + p.trunk * V(0, -.209 - .142 * sway + .176 * extend, .406 + .197 * extend);
    impact = {0, 1.534, 1.367};
    wall(1.5, 1.987, .913);
  }
  medicine(p, c, .13, .88 + .24 * flight, flight > .03);
  med(mix(c, impact, flight) + Y * (.143 * rise(flight)));
}
void forwardLunge(Pose& p, F step, F bend, F lean = 7) {
  p.body(.948 - .124 * step - .326 * bend, 3 + lean * bend, .458 * step);
  p.foot(-1, {-.147, ankleY + .127 * step, 0}, 64 * step, 1);
  p.foot(1, {.142, ankleY + .152 * wave(step), .837 * step}, 0, 4);
}
void carry(Pose& p, F u, F t) {
  p.body(.917 + .022 * wave(t * 2), 3, u * 1.568);
  walk(p, t, .196, .139);
}
void assistedRow(Pose& p, F a) {
  F angle = 39 - 22 * a;
  p.body(.087 + .879 * cs(angle), -angle, -.879 * sn(angle));
  p.trunk = p.trunk.yaw(53 * (1 - a));
  p.gaze = 0;
  p.feet(.147);
  V pin = {-.128, 2.068, .725};
  p.reach(-1, p.shoulder(-1) + V(-.027, .227 + .019 * a, .599 - .449 * a), {-.42, -.731, -.893});
  p.reach(1, p.shoulder(1) + p.trunk * V(.39 - .324 * a, -.408 + .728 * a, -.309 + .796 * a),
          p.trunk * V(.56, -.841, -.45), true);
  hooks(.725);
  strap(pin, p.hand(-1));
}
