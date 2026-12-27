#include "athlete.h"
struct Scene {
  Pose p;
  F u = 0, t = 0, a = 0;
  // u is normalized time, t is one repetition, a is smooth 0 -> 1 -> 0.
  void cycle(F repetitions = 2) {
    t = frac(u * repetitions);
    a = wave(t);
  }
  void at(F az, F el = 10, F reps = 2) {
    cam.view(az, el);
    cycle(reps);
  }
  void move(string id, F time);
};
// Scene components use helpers declared earlier in this translation unit.
#include "gym.h"
#include "motion.h"
#include "locomotion.h"
#include "mobility.h"
#include "loads.h"
#include "flight.h"
#include "bridges.h"
#include "cardioGym.h"
#include "pulley.h"
#include "ropes.h"
#include "mobilityGear.h"
#include "training.h"
#include "impact.h"
#include "stability.h"
#include "bench.h"
#include "stations.h"
#include "agility.h"
#include "barGear.h"
#include "barLifts.h"
#include "cableLifts.h"
#include "resistance.h"
#include "pilot.h"
#include "moves.h"
int main(int argc, char** argv) {
  if (argc < 5) return 1;
  string id = argv[1];
  int width = atoi(argv[2]), height = width * 3 / 4, n = atoi(argv[3]);
  auto draw = [&](F x) {
    stage.boundsOn = true;
    cam = Camera{};
    Scene scene;
    scene.move(id, x);
    scene.p.draw();
  };
  for (int i = 0; i < 48; i++) draw(i / 48.f);
  stage.init(width, height);
  if (!isfinite(stage.scale) || stage.scale <= 0) return 2;
  stage.measure = false;
  auto frame = [&](F u) {
    stage.begin();
    draw(u);
    stage.finish();
    fwrite(stage.out.data(), 1, stage.out.size(), stdout);
  };
  if (n > 0)
    for (int i = 0; i < n; i++) frame(F(i) / n);
  else
    for (int i = 4; i < argc; i++) frame(atof(argv[i]));
  return 0;
}
