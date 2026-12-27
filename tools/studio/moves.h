#include "seated.h"
void Scene::move(string id,F time){
 u=time;
 if(pilot(*this,id))return;
 const int code=id[0]=='f'?-stoi(id.substr(1)):stoi(id.substr(2));
 if(seated(*this,code))return;
 throw runtime_error("Sem coreografia: "+id);
}
