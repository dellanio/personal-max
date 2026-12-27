bool machineField(Scene& sc, int id) {
  auto& p = sc.p;
  F &t = sc.t, &a = sc.a;
  F u = sc.u;
  if (id == 312) {
    sc.at(78, 23);
    legPress(p, a);
  } else if (id == 313) {
    sc.at(32, 13);
    pendulum(p, a);
  } else if (id == 314) {
    sc.at(48, 22);
    thrustMachine(p, a);
  } else if (id == 315) {
    sc.at(52, 10);
    hackCalves(p, a);
  } else if (id == 316) {
    sc.at(56, 11);
    beltStation(p, a);
  } else if (id == 317) {
    sc.at(41, 16);
    seatedStation(p, -14);
    stackOfWeights({-.611, 0, -.388}, .412 * a, 1.475);
    V pivot = p.clavicle() + V(0, -.913, .281);
    post(pivot - X * .482, pivot + X * .482, .033);
    for (int s : both) {
      V d = X * (s * .443);
      V h = pivot + X * (s * .326) + I.pitch(30.5 * a) * V(0, .744, -.084);
      p.reach(s, h, V(s * .639, -.785, -.741));
      post(pivot + d, h + X * (s * .117), .037);
      post(h - X * (s * .062), h + X * (s * .138), .024, steel);
      grip(h, X, .073);
      rod(pivot + d, pivot + d + X * (s * .045), .084, teal);
    }
  } else if (id == 318) {
    sc.at(52, 14);
    p.body(.633 + .282 * a, 14 - 9 * a, -.033);
    stackOfWeights({-.514, 0, -.593}, .272 * (1 - a), 1.696);
    V pad = {0, p.p.y - .536, -.186};
    board(pad, I, .468, .097, .546, teal);
    post(pad, pad - Z * .438, .043);
    for (int s : both) {
      ankleKnee(p, s, {.138 * s, p.p.y - .437, -.079}, 24);
      V h = {s * .318, .828, .067};
      p.reach(s, h, {s * .457, -.124, -.926});
      grip(h, Z, .159);
      V q = {s * .325, .067, -.493};
      footBar(q, Z, .62, .036);
      post(q, q + Y * 1.293, .039, silver);
      post(q + Y * .761, h + Z * .161, .033);
      post(pad + X * (.231 * s), q + Y * (pad.y - .067), .037, blue);
      rod(q + Y * (pad.y - .132), q + Y * (pad.y + .051), .056, navy);
    }
  } else if (id == 319 || id == 320) {
    sc.at(41, 17);
    bool ext = id == 319;
    seatedStation(p, ext ? -4 : -11);
    stackOfWeights({-.739, 0, -.328}, .386 * a, 1.474);
    for (int s : both) {
      V e = p.shoulder(s) + (ext ? V(.079, -.111, .281) : V(.081, -.297, .029));
      F angle = ext ? 129 - 66 * a : 19 + 121 * a;
      forearm(p, s, e, V(0, -cs(angle), sn(angle)));
      V pivot = e + X * (s * .152), rot = p.hand(s) + X * (s * .152);
      V pad = e - Y * .087;
      board(pad, I, .193, .095, .217, navy);
      post(pad, {s * .19, .459, .087}, .022);
      grip(p.hand(s), X, .158);
      post(pivot, rot, .032);
      post(pivot, V(s * .21, .444, -.153), .039, steel);
      rod(pivot - X * .038, pivot + X * .038, .081, teal);
    }
  } else if (id == 321) {
    sc.at(166, 24);
    seatedStation(p, 4, .644, false);
    board({0, .973, .181}, I, .324, .438, .085, navy);
    post({0, .574, .214}, {0, .904, .214}, .038);
    stackOfWeights({0, 0, .867}, .301 * a, 1.767);
    V hub = {0, 1.731, .798};
    for (int s : both) {
      F k = s == 1 ? a : 0;
      V joint = {.201 * s, 1.695, .076};
      post(hub, joint, .039, steel);
      V h = p.shoulder(s) + V(.617 * sn(7 + 79 * k) * s, -.017, .617 * cs(7 + 79 * k));
      V top = {h.x, 1.695, h.z};
      post(joint, top, .033);
      rod(joint - Y * .052, joint + Y * .057, .066, teal);
      post(top, h, .021, steel);
      grip(h, Y, .112);
      p.reach(s, h, V(s * .729, -.669, -.291));
    }
  } else
    return false;
  return true;
}
