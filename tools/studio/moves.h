#include "gym.h"
#include "pilot.h"
void Scene::move(string id,F time){
 u=time;
 if(pilot(*this,id))return;
 throw runtime_error("Sem coreografia: "+id);
}
