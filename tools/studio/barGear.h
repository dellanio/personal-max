#pragma once
void plateStack(V from, V along, F radius = .189, int count = 1) {
  V d = along.unit();
  rod(from, from + d * .023, radius * .58, navy);
  V face = from + d * .021;
  for (int i = 0; i < count; i++) {
    V end = face + d * .046;
    weight(face, end, radius, i == 0 ? ink : blue);
    rod(face + d * .009, end - d * .025, radius + .0008, teal);
    face = end + d * .003;
  }
  rod(face - d * .003, face + d * .006, radius * .552, blue);
  rod(face + d * .005, face + d * .016, radius * .306, black);
  rod(face, face + d * .026, .035, silver);
  rod(face + d * .027, face + d * .032, .018, navy);
}
void barbell(V h, V axisBar = X, F radius = .198, F span = 2.112, int plates = 1) {
  V dir = axisBar.unit();
  F grip = span * .349;
  post(h - dir * (span * .5), h + dir * (span * .5), .017, silver);
  for (int s : both) {
    V end = dir * s;
    post(h + end * .358, h + end * .525, .0178, steel);
    post(h + end * (grip - .016), h + end * (span * .5), .025, steel);
    plateStack(h + end * grip, end, radius, plates);
    rod(h + end * (grip + .053 * plates + .019), h + end * (grip + .053 * plates + .033), .038, teal);
  }
}
V pivotBar(F x, F height, F z, F length = 2.336, F rad = .174) {
  V anchor = {0, .082, z};
  board(anchor - Y * .045, I, .38, .071, .332, navy);
  rod(anchor - X * .114, anchor + X * .114, .062, blue);
  V end = {x, height, z - sqrtf(max(.019f, length * length - powf(height - .082f, 2) - x * x))};
  V d = (end - anchor).unit();
  post(anchor, end + d * .124, .019, silver);
  post(anchor, anchor + d * .224, .034, ink);
  post(end - d * .487, end + d * .138, .025, steel);
  plateStack(end - d * .372, d, rad);
  rod(end - d * .14, end + d * .106, .027, black);
  rod(end + d * .103, end + d * .125, .028, teal);
  stage.shadow(anchor, .223);
  return end;
}
void landmine(Pose& p, int id, F t, F a) {
  bool clean = id == 247, turn = id == 248, squatPress = id == 249, step = id == 250;
  F x = 0, h = 1.316, z = 2.143;
  int hand = 0;
  if (clean) {
    F k = pulse(t, .023, .389, .588, .968), bottom = 1 - k;
    p.body(.933 - .429 * bottom, 5 + 53 * bottom, -.349 * bottom, .066 * k);
    p.feet(.29, 0, 37);
    x = .043 + .192 * k;
    h = .231 + 1.237 * k;
    z = 2.451;
  } else if (turn) {
    F reach = a;
    p.body(.87 + .07 * reach, 9, -.091 * (1 - a), .034, 12);
    p.foot(-1, {-.232, .087, .12});
    p.plant(1, {.267, .087 + .088 * a, -.166 + .064 * a}, I.yaw(19 - 57 * a).z,
            I.yaw(19 - 57 * a).pitch(31 * a));
    p.trunk = p.trunk.yaw(7 - 59 * a);
    p.look = -14 + 37 * a;
    hand = 1;
    x = .244 - .297 * a;
    h = 1.411 + .439 * a;
  } else if (squatPress) {
    F down = pulse(t, .022, .251, .291, .518), reach = pulse(t, .386, .642, .761, .952);
    squat(p, down, .24, 18, .431, .447, 19);
    z = 2.083;
    h = 1.388 - .412 * down + .408 * reach;
  } else if (step) {
    F reach = pulse(t, .44, .689, .74, .965);
    F back = pulse(t, .021, .179, .397, .592), down = pulse(t, .116, .271, .316, .485);
    p.body(.929 - .081 * back - .337 * down, 8 + 5 * down, -.352 * back);
    p.foot(1, {.156, .087, 0});
    p.foot(-1, {-.147, .087 + .121 * back + .113 * wave(back), -.843 * back}, 65 * back);
    z = 2.1;
    x = -.21;
    hand = -1;
    h = 1.418 - .094 * back - .414 * down + .405 * reach;
  } else {
    F tilt = cs(t * 360), top = 1 - tilt * tilt;
    p.body(.865 + .064 * top, 12 - 8 * top, -.065 * (1 - top), .146 * tilt);
    p.trunk = p.trunk.yaw(64 * tilt);
    for (int s : both) {
      F k = max(0.f, -s * tilt);
      B b = I.yaw(14 * s + 49 * tilt);
      p.plant(s, {s * .328, .087 + .074 * k, -.069 * k}, b.z, b.pitch(k * 23));
    }
    h = 1.085 + .658 * top;
    x = .66 * tilt;
  }
  V end = pivotBar(x, h, z);
  for (int s : both) {
    if (hand && s != hand)
      p.swing(s, 6, 43, 22);
    else
      p.reach(s, end + (hand == 0 ? X * (.021 * s) + (end - V(0, .082, z)).unit() * (s * .048) : O),
              V(s * (clean ? .34 : .714), -.982, clean ? .353 : -.541));
  }
}
void twinPass(Pose& p, F t, bool stepping = true) {
  Pose q;
  q.tee = teal;
  q.seam = blue;
  q.hair = 0x663b2c;
  F r = frac(t * 2);
  int dir = t < .5 ? 1 : -1;
  F step = stepping ? sm(r, .015, .308) : 0, close = stepping ? sm(r, .222, .491) : 0,
    k = (step + close) * .5;
  F offset = stepping ? dir * (k - .5) * .621 : 0;
  F flight = pulse(t, .288, .462, .788, .962);
  F press = pulse(r, .381, .574, .934, 1.132) + 1 - sm(r, -.066, .132);
  V targets[2];
  for (int facing : both) {
    Pose& actor = facing == 1 ? p : q;
    actor.body(.868 + .032 * wave(2 * r), 11, -1.238 * facing, offset, facing > 0 ? 0 : 180);
    for (int s : both) {
      if (!stepping) {
        actor.foot(s, {.206 * facing * s, ankleY, (-1.238 + s * .124) * facing});
        continue;
      }
      F weight = facing * s == dir ? step : close;
      actor.foot(s, {.172 * facing * s + dir * (weight - .5) * .621, ankleY + .102 * wave(weight),
                     -1.238 * facing});
    }
    auto c = actor.clavicle() + V(0, -.109, (.279 + .345 * press) * facing);
    targets[facing > 0] = c;
    medicine(actor, c, .13, 1, (facing == 1 ? flight : 1 - flight) > .16);
  }
  q.draw();
  med(mix(targets[1], targets[0], flight) + Y * (.198 * rise(flight)));
}
