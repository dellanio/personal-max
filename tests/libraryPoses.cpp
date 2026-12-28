// Compare the position of the athlete with the original 1.1 photo pairs.
// These are geometric regressions, not a substitute for a coach's review.
#define main renderer
#include "../tools/studio/frame.cpp"
#undef main

int main() {
  for (int i = 0; i < 144; i++) {
    F time = i / 144.f;
    auto pose = [time](const string& id) {
      Scene sc;
      cam = Camera{};
      sc.move(id, time);
      return sc.p;
    };
    // f16 is the side-lying stretch. The standing variation has its own ID.
    auto side = pose("f16");
    assert(side.p.y < .25 && side.hips.x.y > .92);
    if (i == 72) {
      assert((side.hip(1) - side.ankle(1)).len() < .34);
      assert(side.hand(1).z > side.shoulder(1).z);
    }
    auto standing = pose("pm270");
    assert(standing.p.y > .85 && standing.ankle(-1).y < .10);
    if (i == 72) assert((standing.hand(1) - standing.ankle(1)).len() < .12);
    // f117 is performed on the back, with the free leg on the ground.
    auto lower = pose("f117");
    assert(lower.trunk.z.y > .95 && lower.ankle(-1).y < .15);
    if (i == 72) assert(lower.ankle(1).x > .55);
    // f58 suspends the rear foot rather than both hands.
    auto splitSquat = pose("f58");
    assert(splitSquat.ankle(-1).y > .3 && splitSquat.ankle(1).y < .10);
    // In the double kettlebell thruster both arms press simultaneously.
    auto press = pose("f122");
    assert(abs(press.hand(1).y - press.hand(-1).y) < .03);
  }
}
