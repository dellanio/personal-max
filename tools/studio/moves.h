#include "basics.h"
#include "cardioHome.h"
#include "coreHome.h"
#include "functionalHome.h"
#include "jumpsBasic.h"
#include "mobileHome.h"
#include "seated.h"
#include "strengthHome.h"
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
  throw runtime_error("Sem coreografia: " + id);
}
