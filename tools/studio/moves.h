#include "basics.h"
#include "cardioHome.h"
#include "cardioMachines.h"
#include "coreGym.h"
#include "coreHome.h"
#include "functionalGym.h"
#include "functionalHome.h"
#include "jumpsBasic.h"
#include "jumpsGym.h"
#include "legacyTwo.h"
#include "mobileGym.h"
#include "mobileHome.h"
#include "ropeCardio.h"
#include "seated.h"
#include "strengthGym.h"
#include "strengthHome.h"
#include "stretchGym.h"
#include "stretchHome.h"
void Scene::move(string id, F time) {
  u = time;
  if (pilot(*this, id)) return;
  const int code = id[0] == 'f' ? -stoi(id.substr(1)) : stoi(id.substr(2));
  if (seated(*this, code)) return;
  if (basics(*this, code)) return;
  if (cardioHome(*this, code)) return;
  if (mobileHome(*this, code)) return;
  if (functionalHome(*this, code)) return;
  if (stretchHome(*this, code)) return;
  if (jumpsBasic(*this, code)) return;
  if (coreHome(*this, code)) return;
  if (strengthHome(*this, code)) return;
  if (cardioMachines(*this, code)) return;
  if (legacyTwo(*this, code)) return;
  if (ropeCardio(*this, code)) return;
  if (mobileGym(*this, code)) return;
  if (functionalGym(*this, code)) return;
  if (stretchGym(*this, code)) return;
  if (jumpsGym(*this, code)) return;
  if (coreGym(*this, code)) return;
  if (strengthGym(*this, code)) return;
  throw runtime_error("Sem coreografia: " + id);
}
