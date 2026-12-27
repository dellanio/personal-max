// Scene components use helpers declared earlier in this translation unit.
#include "machineField.h"
#include "cableField.h"
#include "barField.h"
#include "releaseField.h"
#include "coreField.h"
#include "jumpsField.h"
#include "stretchField.h"
#include "functionalField.h"
#include "mobileField.h"
#include "cardioField.h"
#include "legacyThree.h"
#include "strengthGym.h"
#include "coreGym.h"
#include "jumpsGym.h"
#include "stretchGym.h"
#include "functionalGym.h"
#include "mobileGym.h"
#include "ropeCardio.h"
#include "legacyTwo.h"
#include "cardioMachines.h"
#include "strengthHome.h"
#include "coreHome.h"
#include "jumpsBasic.h"
#include "stretchHome.h"
#include "functionalHome.h"
#include "mobileHome.h"
#include "cardioHome.h"
#include "basics.h"
#include "seated.h"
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
  if (legacyThree(*this, code)) return;
  if (cardioField(*this, code)) return;
  if (mobileField(*this, code)) return;
  if (functionalField(*this, code)) return;
  if (stretchField(*this, code)) return;
  if (jumpsField(*this, code)) return;
  if (coreField(*this, code)) return;
  if (releaseField(*this, code)) return;
  if (barField(*this, code)) return;
  if (cableField(*this, code)) return;
  if (machineField(*this, code)) return;
  throw runtime_error("Sem coreografia: " + id);
}
