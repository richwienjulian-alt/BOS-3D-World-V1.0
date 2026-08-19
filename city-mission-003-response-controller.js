/* Mission BOS - Build 012M.1
   Multi-agency response coordinator for Mission 003.
   Owns orchestration only; vehicle renderers own movement.
*/
(function () {
  "use strict";
  function copy(v){return v==null?v:JSON.parse(JSON.stringify(v));}
  function createFailed(message){var safety={title:"MISSION BOS MISSION 003 RESPONSE RUNTIME SAFETY",status:"FAILED",dependencyErrors:1,trafficYieldErrors:0,profileErrors:0,dispatchErrors:0,returnErrors:0,releaseErrors:0,errors:[message]};return{prepare:function(){return false;},dispatch:function(){return false;},returnToBases:function(){return false;},update:function(){},reset:function(){return false;},getState:function(){return"FAILED";},isPrepared:function(){return false;},isTrafficYieldConfirmed:function(){return false;},isTrafficReleased:function(){return false;},allAtScene:function(){return false;},allAtBase:function(){return false;},getSafetyStatus:function(){return copy(safety);}};}
  function create(options){
    options=options||{};var plan=options.plan,validation=options.validation,traffic=options.trafficRuntime,response=options.responseVehicleRuntime,utility=options.stadtwerkeRuntime;
    if(!plan||!validation||validation.status!=="PASSED"||!traffic||!response||!utility||typeof traffic.requestYieldAtDistance!=="function"||typeof response.setRouteProfile!=="function"||typeof utility.prepareMission003!=="function")return createFailed("Mission 003 response dependencies are incomplete.");
    var state="IDLE",yieldRequested=false,dispatchIssued=false,returnIssued=false,released=false,profilePrepared=false;
    var safety={title:"MISSION BOS MISSION 003 RESPONSE RUNTIME SAFETY",status:"PASSED",dependencyErrors:0,trafficYieldErrors:0,profileErrors:0,dispatchErrors:0,returnErrors:0,releaseErrors:0,errors:[]};
    function trafficYielded(){return typeof traffic.isYielded==="function"?traffic.isYielded(plan.trafficYield.vehicleId):!!((traffic.getYieldStatus(plan.trafficYield.vehicleId)||{}).yielded);}
    function responseAtScene(){return response.getState&&response.getState()==="HOLDING";}
    function responseAtBase(){return response.getState&&response.getState()==="AT_STATIONS";}
    function allAtScene(){return responseAtScene()&&utility.isAtScene&&utility.isAtScene();}
    function allAtBase(){return responseAtBase()&&utility.isAtBase&&utility.isAtBase();}
    function prepare(){
      if(state!=="IDLE"||!allAtBase())return false;
      if(!response.setRouteProfile(plan.routeProfile.id,plan.routeProfile)){safety.profileErrors+=1;safety.errors.push("Mission 003 response profile could not be prepared.");safety.status="FAILED";return false;}
      profilePrepared=true;
      if(!utility.prepareMission003()){safety.profileErrors+=1;safety.errors.push("Stadtwerke route could not be prepared.");safety.status="FAILED";return false;}
      if(!traffic.requestYieldAtDistance(plan.trafficYield.vehicleId,plan.trafficYield.holdDistance)){safety.trafficYieldErrors+=1;safety.errors.push("Civilian traffic yield request failed.");safety.status="FAILED";return false;}
      yieldRequested=true;state="PREPARING";return true;
    }
    function dispatch(){
      if(state!=="PREPARING"||!trafficYielded())return false;
      if(!response.dispatch()||!utility.dispatchMission003()){safety.dispatchErrors+=1;safety.errors.push("Multi-agency dispatch failed.");safety.status="FAILED";return false;}
      dispatchIssued=true;state="ENROUTE";return true;
    }
    function returnToBases(){
      if(state!=="AT_SCENE"||!allAtScene())return false;
      if(!response.returnToStations()||!utility.returnMission003ToBase()){safety.returnErrors+=1;safety.errors.push("Multi-agency return failed.");safety.status="FAILED";return false;}
      returnIssued=true;state="RETURNING";return true;
    }
    function releaseAndRestore(){
      if(!allAtBase())return false;
      if(yieldRequested&&!traffic.releaseYield(plan.trafficYield.vehicleId)){safety.releaseErrors+=1;safety.errors.push("Civilian traffic release failed.");safety.status="FAILED";return false;}
      yieldRequested=false;released=true;
      if(!response.restoreDefaultRouteProfile()){safety.profileErrors+=1;safety.errors.push("Mission 001 default response profile was not restored.");safety.status="FAILED";return false;}
      profilePrepared=false;state="COMPLETE";return true;
    }
    function update(){if(state==="ENROUTE"&&allAtScene())state="AT_SCENE";if(state==="RETURNING"&&allAtBase())releaseAndRestore();}
    function reset(){
      if(!allAtBase()&&state!=="IDLE")return false;
      if(yieldRequested)traffic.releaseYield(plan.trafficYield.vehicleId);
      yieldRequested=false;dispatchIssued=false;returnIssued=false;released=false;
      if(response.getRouteProfileId&&response.getRouteProfileId()!=="MISSION_001_DEFAULT")response.restoreDefaultRouteProfile();
      if(utility.getState&&utility.getState()==="PARKED"&&utility.resetMission003)utility.resetMission003();
      profilePrepared=false;state="IDLE";safety.status=safety.errors.length?"FAILED":"PASSED";return safety.status==="PASSED";
    }
    function getSafetyStatus(){var result=copy(safety);var responseSafety=response.getSafetyStatus&&response.getSafetyStatus(),utilitySafety=utility.getSafetyStatus&&utility.getSafetyStatus();if(!responseSafety||responseSafety.status!=="PASSED"||!utilitySafety||utilitySafety.status!=="PASSED"){result.dependencyErrors+=1;result.errors.push("Vehicle dependency is unsafe.");result.status="FAILED";}if(state==="RETURNING"&&released){result.releaseErrors+=1;result.errors.push("Traffic was released before all responders returned.");result.status="FAILED";}return result;}
    return{prepare:prepare,dispatch:dispatch,returnToBases:returnToBases,update:update,reset:reset,getState:function(){return state;},isPrepared:function(){return profilePrepared;},isTrafficYieldConfirmed:trafficYielded,isTrafficReleased:function(){return released;},allAtScene:allAtScene,allAtBase:allAtBase,getSafetyStatus:getSafetyStatus};
  }
  window.MissionBosMission003ResponseController={create:create};
})();
