#pragma once
#include "render.h"
constexpr int navy = 0x172740, black = 0x141a29, ink = 0x253853, blue = 0x365171, steel = 0x9aafbf,
              ice = 0xeff3f6, white = 0xfdfdfc, orange = 0xff581b, green = 0x077f89, lime = 0x97e3b5;
const int skin = 0xbd7854, shadeSkin = 0xa66243, hair = 0x221e24, tee = 0xf44b18, seam = 0xb83217,
          shorts = 0x213956;
const F hipY = .958f, ankleY = .087f;
const int both[] = {-1, 1};
struct Link {
  V bend, end;
};
Link ik(V root, V target, V pole, F l1, F l2) {
  V ray = target - root;
  F len = clamp(ray.len(), abs(l1 - l2) + .003f, l1 + l2 - .0004f);
  V d = ray.len() < .0001 ? Y : ray.unit();
  V n = (pole - d * (pole.dot(d))).unit();
  if (n.q() < .1) n = axis(d).z;
  F a = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
  F alt = sqrtf(max(.0f, l1 * l1 - a * a));
  return {root + d * a + n * alt, root + d * len};
}
struct Arm {
  V e, h;
  B wrist;
  bool open = true, hinge = false;
};
struct Leg {
  V k, a;
  B shoe;
};
struct Pose {
  V p{0, hipY, 0};
  B trunk, hips;
  F gaze = 0, look = 0, tilt = 0, twist = 0, spine = 0;
  V chest{}, shift[2]{};
  Arm arms[2];
  Leg legs[2];
  bool hide = false, bare = false;
  int tee = ::tee, seam = ::seam, hair = ::hair;
  F bigToe[2] = {}, littleToes[2] = {}, arch[2] = {};
  Arm& arm(int s) { return arms[s > 0]; }
  Leg& leg(int s) { return legs[s > 0]; }
  V hip(int s) const { return p + hips.x * (s * .096); }
  V clavicle() const { return p + trunk.y * .532 + chest; }
  V shoulder(int s) const { return clavicle() + trunk.x * (s * .199) + shift[s > 0]; }
  V hand(int s) { return arm(s).h; }
  V elbow(int s) { return arm(s).e; }
  V ankle(int s) { return leg(s).a; }
  V knee(int s) { return leg(s).k; }
  void body(F height = hipY, F lean = 0, F forward = 0, F offset = 0, F yaw = 0) {
    p = {offset, height, forward};
    hips = I.yaw(yaw);
    trunk = hips.pitch(lean);
    gaze = -.43f * lean;
  }
  void plant(int s, V ankle, V pole, B shoe) {
    auto j = ik(hip(s), ankle, pole, .441, .439);
    leg(s) = {j.bend, j.end, shoe};
  }
  void foot(int s, V end, F pitch = 0, F yaw = 5) {
    auto b = hips.yaw(s * yaw);
    plant(s, end, b.z, b.pitch(pitch));
  }
  void feet(F width = .153, F z = 0, F yaw = 7) {
    for (int s : both) foot(s, {width * s, ankleY, z}, 0, yaw);
  }
  void stride(int s, F thigh, F shin, F shoe = 0, F side = 0, F outward = 0) {
    B dir = hips.yaw(s * outward).roll(s * side);
    V k = hip(s) - dir.pitch(-thigh).y * .441;
    leg(s) = {k, k - dir.pitch(-shin).y * .439, hips.yaw(s * outward).pitch(shoe)};
  }
  void reach(int s, V palm, V pole, bool open = false) {
    auto link = ik(shoulder(s), palm, pole, .310, .337);
    arm(s) = {link.bend, link.end, axis(link.end - link.bend, trunk.x), open};
  }
  void aim(int s, V target, bool open = false) { reach(s, target, trunk * V(s * .38, -1, -.45), open); }
  void swing(int s, F upper, F fore, F ab = 3, F lat = 0, bool open = true) {
    auto rot = trunk.yaw(s * lat).roll(s * ab);
    V e = shoulder(s) - rot.pitch(-upper).y * .310;
    V h = e - rot.pitch(-fore).y * .337;
    arm(s) = {e, h, axis(h - e, rot.x), open};
  }
  void side(int s, F angle, F bend = 0, bool open = true) {
    V e = shoulder(s) - trunk.roll(s * angle).y * .31;
    V h = e - trunk.roll(s * (angle + bend)).y * .337;
    arm(s) = {e, h, axis(h - e, trunk.z), open};
  }
  void rest() {
    for (int s : both) swing(s, -5, 12, 4);
  }
  void stand(F width = .153) {
    feet(width);
    rest();
  }
  void face() {
    B neck = trunk.pitch(gaze * .50);
    V base = clavicle(), h = base + neck.y * .174 + neck.z * .014;
    B b = trunk.pitch(gaze).yaw(look).roll(tilt);
    V front = b.z, up = b.y, side = b.x;
    oval(base + neck.y * .068, neck, .063, .084, .068, skin);
    // Sculpted jaw, brow, ears, hairline and low-profile training headband.
    loft(h, b,
         {{-.110, .017, .024, .053},
          {-.103, .046, .052, .035},
          {-.069, .069, .078, .013},
          {-.032, .080, .093, .002},
          {.009, .084, .096, 0},
          {.056, .081, .087, -.003},
          {.091, .057, .058, -.008},
          {.104, 0, 0}},
         skin, 8, 28);
    loft(h, b,
         {{-.076, .046, .031, -.052},
          {-.029, .077, .064, -.038},
          {.029, .089, .09, -.016},
          {.065, .089, .095, -.003},
          {.099, .073, .085, -.001},
          {.122, .037, .044},
          {.126, 0, 0}},
         hair, 9, 28);
    oval(h + up * .087 + front * .021, b.roll(-10), .082, .04, .087, hair, 8, 22);
    oval(h + up * .095 + front * .056 - side * .022, b.roll(-16), .064, .033, .063, hair, 6);
    for (int s : both) {
      oval(h + side * (s * .081) - up * .021, b, .014, .026, .014, skin);
      oval(h + side * (s * .032) + front * .089 - up * .013, b.yaw(s * 19), .01, .005, .004, 0x2a2025, 3, 10);
      capsule(h + side * (s * .016) + front * .095 + up * .004,
              h + side * (s * .048) + front * .082 + up * .007, .0043, hair);
      oval(h + side * (s * .079) + front * .018 + up * .022, b, .007, .033, .022, hair, 6, 12);
    }
    oval(h + front * .093 - up * .038, b.pitch(-23), .014, .024, .013, skin, 6, 14);
    oval(h + front * .093 - up * .067, b, .021, .003, .004, 0x6f3a31, 3, 12);
  }
  void torso() {
    const V origin = p;
    V torsoDir = clavicle() - p;
    B f = axis(torsoDir, trunk.x);
    F l = torsoDir.len();
    oval(origin + hips.y * .006 - hips.z * .018, hips, .18, .118, .134, shorts, 6, 24);
    loft(origin, hips,
         {{-.07, .133, .1, -.015},
          {-.018, .177, .128, -.015},
          {.073, .15, .109},
          {.107, .144, .095},
          {.11, 0, 0}},
         shorts, 4, 24);
    // Fitted training shirt with shoulder yoke and contrast binding.
    loft(origin, f,
         {{.036, .01, .009},
          {.052, .164, .122, -.006},
          {.063, .165, .121, -.005},
          {.081, .159, .116, .12 * spine},
          {.107, .162, .11, .29 * spine},
          {.13, .153, .106, .47 * spine},
          {.211, .146, .102, .006 + .86 * spine},
          {.278, .164, .109, .002 + spine},
          {.38, .19, .127, .002 + .81 * spine},
          {.438, .198, .132, .012 + .52 * spine},
          {.48, .202, .124, .009 + .21 * spine},
          {l, .199, .093, -.003},
          {l + .027, .168, .081, -.009},
          {l + .068, .072, .079, -.005},
          {l + .073, .025, .044}},
         tee, 7, 32);
    oval(clavicle() + f.y * .061 - f.z * .005, f, .088, .018, .087, navy, 6, 24);
    V logo = clavicle() + f * V(.082, -.063, .136);
    for (int i = 0; i < 3; i++) {
      V pin = logo + f * V(i * .013, i * .003, -i * .007);
      box(pin, f.yaw(32).roll(-22), {.0043, .012 + i * .003, .002}, white);
    }
    stage.shadow(p, .147);
    stage.shadow(clavicle(), .165);
    stage.shadow((p + clavicle()) * .5, .156);
  }
  void drawArm(int s) {
    V a = shoulder(s), b = elbow(s), c = hand(s);
    auto ar = arm(s);
    auto d = (b - a).unit(), g = (c - b - (ar.hinge ? ar.wrist.y * .061 : O)).unit();
    B upper = axis(d, trunk.x), lower = axis(g, ar.wrist.x);
    // Seamless cap, sleeve, biceps, forearm, wrist.
    oval(a + d * .02, upper, .083, .083, .091, tee);
    loft(a, upper,
         {{-.01, .081, .09}, {.044, .082, .089}, {.119, .071, .078}, {.136, .073, .078}, {.14, .063, .063}},
         tee);
    loft(a, upper, {{.126, .073, .079}, {.140, .073, .079}, {.143, .063, .062}}, navy);
    loft(a, upper,
         {{.112, .06, .065},
          {.178, .06, .068},
          {.212, .058, .065},
          {.255, .046, .052},
          {.294, .04, .043},
          {.31, .037, .04}},
         skin);
    ball(b, .041, skin);
    loft(b, lower,
         {{-.008, .037, .038},
          {.024, .047, .045},
          {.084, .045, .047},
          {.13, .039, .042},
          {.187, .032, .035},
          {.253, .027, .024},
          {.292, .027, .025}},
         skin);
    if (s == 1) {
      loft(b, lower, {{.215, .031, .032}, {.218, .034, .034}, {.249, .033, .032}, {.251, .029, .029}}, navy);
      oval(b + lower * V(.028, .235, 0), lower, .011, .023, .019, black, 32, 12);
    }
    B grip = ar.wrist;
    if (ar.hinge) {
      capsule(c - grip.y * .064, c - grip.y * .017, .026, skin);
      g = grip.y;
    }
    if (ar.open) {
      oval(c - grip.y * .019, grip, .046, .066, .028, skin);
      for (int k = -1; k <= 2; k++) {
        V off = grip.x * ((k - .5) * .018);
        F dist = .077 - .009 * abs(k);
        capsule(c + off + grip.y * .006, c + off + grip.y * dist + grip.z * .005, .0094, skin);
      }
      capsule(c - grip.y * .046, c + grip.x * (s * .047) + grip.z * .012, .014, skin);
    } else {
      oval(c - g * .011, grip, .047, .054, .045, skin);
      oval(c + grip.x * (s * .021) + grip.z * .023, grip, .025, .033, .026, skin, 8, 12);
      for (int k = -1; k <= 2; k++) {
        oval(c + grip.x * ((k - .5) * .018) + grip.y * .026 - grip.z * .011, grip, .012, .017, .027, skin, 5,
             10);
      }
    }
    stage.shadow(b, .05);
    stage.shadow(c, .05);
  }
  void barefoot(int s, V c, B f) {
    F curve = arch[s > 0];
    // Heel and metatarsals stay planted while the medial arch shortens.
    B forward = f.pitch(90);
    loft(c, forward,
         {{-.073, 0, 0, .048},
          {-.072, .005, .012, .048},
          {-.066, .022, .028, .047},
          {-.052, .032, .04, .044},
          {-.029, .036, .045, .042},
          {-.008, .037, .047, .039},
          {.014, .036, .041, .037 - .004 * curve, .004 * s},
          {.041, .036, .035, .036 - .02 * curve, .006 * s},
          {.071 - .005 * curve, .041, .032, .043 - .017 * curve, .004 * s},
          {.098 - .009 * curve, .049, .03, .053 - .004 * curve},
          {.117 - .012 * curve, .055, .026, .061},
          {.136 - .012 * curve, .053, .02, .064},
          {.149 - .012 * curve, .042, .013, .07, -.005 * s},
          {.154 - .012 * curve, 0, 0, .072, -.013 * s}},
         skin, 6, 28);
    oval(c + f * V(.031 * s, -.002, -.005), f, .008, .015, .012, skin);
    oval(c + f * V(-.029 * s, .004, .004), f, .008, .013, .012, skin);
    for (int k = 0; k < 5; k++) {
      F w = k == 0 ? .0147 : .0115 - .00067 * k;
      F len = .051 - .0031 * k - .00065 * k * k;
      F x = k == 0 ? -.04 : -.034 + .0199 * k;
      V pin = c + f * V(x * s, -.0683, .136 - .012 * curve - .0012 * k);
      B toe = f.pitch(k ? littleToes[s > 0] : bigToe[s > 0]).yaw((k - 1) * s * 1.9);
      V knuckle = pin + toe.z * (len * .496);
      V end = pin + toe.z * len - toe.y * .003;
      capsule(pin, knuckle, w, skin);
      capsule(knuckle, end, w * .911, skin);
      oval(end + toe.y * (w * .885) - toe.z * .003, toe, w * .621, .0018, w * .754, 0xdb9c7c, 9, 14);
      stage.shadow(end, .022);
    }
    stage.shadow(c, .075);
    stage.shadow(c + f.z * .121, .063);
  }
  void drawLeg(int s) {
    auto& legS = leg(s);
    V a = hip(s), b = legS.k, c = legS.a;
    B thigh = axis(b - a, hips.x), shin = axis(c - b, legS.shoe.x);
    // Outer leg facing down. Shorts end just above the kneecap.
    loft(a, thigh,
         {{-.061, .065, .09, .018},
          {-.008, .09, .121, .011},
          {.067, .092, .123, .006},
          {.154, .089, .117},
          {.259, .081, .105},
          {.29, .083, .103},
          {.296, .071, .088}},
         shorts, 4);
    for (F off : {0.f, .017f}) {
      tube(
          9, [&](F t) { return a + thigh * V(s * (.091 - .010 * t), .05 + t * .232, -.009 - off); }, .0048,
          off == 0 ? orange : steel);
    }
    loft(a, thigh,
         {{.249, .076, .093}, {.301, .071, .087}, {.36, .063, .073}, {.409, .053, .061}, {.44, .052, .054}},
         skin);
    oval(b, thigh, .054, .059, .061, skin);
    loft(b, shin,
         {{-.02, .049, .054},
          {.047, .049, .054, .003},
          {.137, .061, .067, .018},
          {.20, .056, .060, .019},
          {.26, .042, .046, .017},
          {.34, .032, .034, .008},
          {.433, .031, .033}},
         skin);
    if (bare) {
      oval(c, legS.shoe, .035, .041, .039, skin);
      barefoot(s, c, legS.shoe);
      stage.shadow(b, .064);
      return;
    }
    loft(b, shin,
         {{.287, .040, .043, .014},
          {.293, .043, .045, .012},
          {.32, .038, .041, .01},
          {.385, .033, .035},
          {.45, .035, .035}},
         ice, 5);
    for (F offset : {.306f, .32f})
      loft(b, shin, {{offset, .042, .043, .011}, {offset + .008, .041, .043, .011}}, navy, 5);
    B f = legS.shoe;
    loft(c, f,
         {{-.087, .047, .126, .057},
          {-.08, .057, .147, .066},
          {-.063, .062, .152, .067},
          {-.055, .06, .149, .066}},
         navy);
    loft(c, f,
         {{-.078, .056, .145, .066},
          {-.055, .064, .154, .067},
          {-.046, .06, .151, .066},
          {-.043, .05, .14, .067}},
         white, 6);
    loft(c, f,
         {{-.05, .058, .149, .066},
          {-.018, .059, .14, .061},
          {-.002, .053, .122, .048},
          {.021, .045, .084, .018},
          {.031, .038, .053, -.008},
          {.033, .016, .021}},
         black);
    loft(c, f,
         {{-.055, .06, .077, .14},
          {-.033, .057, .078, .14},
          {-.015, .048, .058, .135},
          {.005, .04, .041, .11},
          {.01, .031, .011, .111}},
         orange, 6);
    for (int k = 0; k < 4; k++) {
      F step = .012f * k;
      capsule(c + f * V(-.026, .029 - step * .45, .063 + step),
              c + f * V(.026, .029 - step * .45, .063 + step), .0038, ice);
    }
    for (int side : both)
      for (int j = 0; j < 2; j++)
        capsule(c + f * V(side * .06, -.04, .026 * j), c + f * V(side * .051, .004, .026 * j + .034), .006,
                ice);
    stage.shadow((a + b) * .5, .096);
    stage.shadow(b, .061);
    stage.shadow((b + c) * .5, .063);
    for (F i : {-.013f, .068f, .143f}) stage.shadow(c + f * V(0, -.039, i), .063, 1.23);
  }
  void draw() {
    if (hide) return;
    torso();
    face();
    for (int s : both) {
      drawArm(s);
      drawLeg(s);
    }
  }
};
