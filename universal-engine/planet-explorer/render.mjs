import {meshBounds,outsideView,floorHidesHangar,aboveForwardWorkshop,enclosedLowerView} from "./ship-visibility.mjs?v=1";
import {districtGLSL} from "./district-shader.mjs";
import {AerialScene,orbitFrame,plantSectors,visibleRanges} from "./aerial-scene.mjs";
import {precipitationProgram,particleCount} from "./precipitation.mjs";
import {wakeMesh,wakeShader,remoteWakes} from "./mech-wake.mjs";
import {shieldMesh,shieldShader} from "./mech-shield.mjs?v=ops1";
import {atmosphereMesh,atmosphereShader} from "./m01-atmosphere.mjs?v=m01-water7";
import {shipPlumes} from "./ship-thrust.mjs?v=manta1";
import {paired,underside,riser} from "./hull-clearance.mjs";
import {exhaustFragment} from "./m01-exhaust.mjs";
import {repairPose,finishPass,toolPath} from "./generator-core.mjs";
import {cockpitWeapons} from "./m01-weapons.mjs?v=m01-line5";
import {watchGeometry} from "./watch-case.mjs?v=orbitHD";
import {solarAtlas,shadowFragment} from "./solar-shadows.mjs?v=1";
import {sortiePose} from "./landing-m01.mjs?v=manta1";
import {scarUniform,inspectorPose} from "./landing-inspection.mjs?v=manta1";
import {detailedSphere,planetProgram} from "./planet-detail.mjs?v=wilds1";
import {createOrbitSky,flybyRocks} from "./terra-orbit.mjs?v=hd27";
import {planetDistance,bedCamera,approachCenter,cabinLight,skidMotion,preEntryPose} from "./monitor-opening.mjs?v=continuous-fall-2";
import {bridgePortraitFov,bridgeTouch} from "./bridge-layout.mjs?v=20270101-forward";
import {groundFacilities,facilityParts} from "./starway-facility-scene.mjs?v=20261231-physical";
import {largeShuttlePose} from "./large-ship.mjs?v=20261231-rescue-ring";
import {spokeGeometry,spokeLiftPose,spokeDistrictMatrix} from "./station-spokes.mjs";
import {ENGINE_ROOM,GENERATOR,RESERVE_BANK,ENGINE_PANEL} from "./ship-engine-room.mjs";

import {mechVisual,boardingPose} from "./crew-mech.mjs?v=m02-1-ops1";
import {cityGreeneryGeometry,ringGreenerySector,greenerySectorCenter,GREENERY_SECTOR_LENGTH} from "./station-greenery-geometry.mjs?v=flora2";
import {CREW_CABINS} from "./ship-cabin-life.mjs?v=orbit367";
import {personalCabinGeometry} from "./ship-personal-cabin-geometry.mjs?v=orbitHD";
import {stationExteriorGeometry} from "./station-exterior-geometry.mjs?v=20261227-city-expansion";
import {actingSpec,mealGesture,isMeal} from "./avatar-acting.mjs?v=portrait20";
import {avatarModelScale} from "./avatar-model-profiles.mjs?v=trio23-rin24-rin41c";
import {portAvatarProfile,portAvatarPose} from "./port-avatar-profiles.mjs?v=20261229-enterprise";
import {stationCityGeometry} from "./station-city-geometry.mjs?v=20261228-station-greenery";
import {RING_IDS,RING_STOPS,ringId,ringElevation,ringFrame,ringSpinMatrix,ringTrams,ringStop,ringDeltaZ,ringRideHeight,transferPose,inOriginalDistrict} from "./station-rings.mjs?v=20261231-starway-business";
import {ringStreetGeometry,ringNeighborhoodGeometry,ringShellGeometry,polarCapGeometry,ringTramGeometry,ringEVGeometry,ringTransferGeometry} from "./station-ring-geometry.mjs?v=20261228-water-core";
import {cityElevation} from "./station-terraces.mjs?v=20261228-terraces";
import {stationTerraceGeometry,elevateCityScenery} from "./station-terrace-geometry.mjs?v=20261228-rings";
import {rotatingHabitat,mapHabitatPoint,habitatFrame,spinHabitatMatrix,inverseHabitatFrame,curveHabitatGeometry} from "./rotating-habitat.mjs?v=20261228-terraces";
import {rotatingShellGeometry,fixedHabitatShaftGeometry,rotatingHabitatLandscape,habitatDistrictScenery} from "./rotating-habitat-geometry.mjs?v=20261228-water-core";
import {waterCoreGeometry,waterCoreCageGeometry,innerTransferGuideGeometry,coreFishGeometry} from "./station-water-core-geometry.mjs?v=20261228-water-core";
import {FISH_PENS,coreFishPose} from "./station-water-core.mjs?v=20261228-water-core";
import {isCity,cityResidents,CITY_BUILDINGS,cityLineOfSight} from "./station-city.mjs?v=20261231-starway-business";
import {largeInteriorGeometry} from "./large-ship-geometry.mjs?v=20261226-city";
import {largeLayout} from "./large-ship.mjs?v=20261231-rescue-ring";
import {YARD_CENTER,activeYardShip,jobProgress,shipRatings} from "./shipyard.mjs?v=20261231-rescue-ring";
import {shipyardGeometry,shipyardCraneGeometry,shipyardShipGeometry} from "./shipyard-geometry.mjs?v=20261226-city";
import {STATION_ID,STATION_CONTACTS,isStationPort,stationHasShipyard,stationOccupied,isDockPort,dockPortId} from "./space-station.mjs?v=20261231-orbital-nav";
import {ARMORY_SHELVES,ARMORY_SLOTS} from "./ship-armory-layout.mjs?v=20261224-access";
import {armoryDisplayHits} from "./armory-display.mjs?v=20261225-rack-select";
import {encounterAltitude} from "./surface-security.mjs?v=20261231-personal-combat";
import {portableAvatarView} from "./portable-view-aim.mjs?v=20261226-aim";
import {appearanceColors} from "./gear-appearance.mjs?v=20261231-personal-combat";
import {deckFlightVisuals,turretMuzzle} from "./turret-flight.mjs?v=manta1";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {radarGridGeometry,RADAR_RADIUS,normalizeRadarRange,SENSOR_COLORS} from "./ship-radar.mjs?v=20261223-defense-watch";
import {SECURITY_HANGAR_PADS,RADAR_MOUNT,OPTICAL_MOUNT,ROOF_DECK_Y,ROOF_RAMP,ROOF_INNER_Z,ROOF_OUTER_Z,BARRIER_MOUNT,INNER_HATCH_Z,turretShotVisual,roofEquipmentNear} from "./ship-deck-operations.mjs?v=20261231-m01-utility";
import {buggyChaseCamera,cameraInRenderPatch} from "./buggy-camera.mjs?v=m01-center6";
import {PORT_BERTHS,PORT_OCCUPIED,PORT_FLOOR,officerFor,portStaff} from "./carrier-port.mjs?v=20261231-orbital-nav";
import {crewEyeAffinity,stationEyeAffinity,mrEyeAffinity} from "./avatar-eye-contact.mjs?v=portrait21";
import {guideGaze} from "./monitor-guide.mjs?v=20261231-polish";
import {STORY_SMELTER} from "./monitor-story.mjs?v=detail27";
import {MONITOR_BUGGY_LAYOUT} from "./buggy-spec.mjs?v=20261230-follow";
import {CAROUSEL,CAROUSEL_SLOTS} from "./hangar-carousel.mjs?v=20261222-walk-clearance";
import {fastenerGeometry,FASTENER_SHAPES} from "./buggy-fastener-geometry.mjs";
import {shipGroundHeight,rampEndHeight} from "./ship-ramp-ground.mjs?v=20270101-bridge-five";
import {normalizeTurrets,CIWS_MOUNT} from "./ship-turrets.mjs?v=20270101-bridge-five";
import {shipTurretGeometry,TURRET_TRUNNION_Y} from "./ship-turret-geometry.mjs?v=20270101-bridge-five";
import {UPPER_Y,deckHeight,lowerDeck,BUGGY_TURNTABLE,SHIP_STERN,EXIT_RAMP,HATCH_HEIGHT} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {partQuat,quaternionMatrix} from "./assembly-pose.mjs";
import {WORKPIECE_SHELF,shelfSlot,chainTravel,GRIPPER} from "./workshop-cell.mjs?v=20261222-walk-clearance";
import {machineButtonPoints,visibleWorkshopControls} from "./workshop-view-hud.mjs?v=20261222-walk-clearance";
import {HOTPLATE,hotplateButton,HOTPLATE_TARGET} from "./wax-hotplate.mjs?v=20261221-center-lock";
import {GAUGES,rackPoint} from "./machining-metrology.mjs?v=20261222-walk-clearance";
import {zoomWorkpiecePose} from "./workshop-local-controls.mjs?v=20261222-walk-clearance";
import {machinePoseFor,stockPoint,spindleState,chipParticles} from "./manual-machining-visual.mjs?v=20261222-walk-clearance";
import {ManualMachine,MACHINES,handwheelPoints,nearMachine,isTurning,isLive,spindleHandwheelPoints,machineDialAngle,FIVE_AXIS_HOLDERS} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {ownerMechanismPoseOverrides} from "./cad-world-motion.mjs?v=20261124";
import {HenshinSceneRenderer} from "./henshin-renderer.mjs?v=20261121-native";
import {xrBodyAnchors} from "./xr-physical-controls.mjs?v=0.9z-pockets";
import {MODELING_BENCH,ASSEMBLY_BENCH} from "./ship-modeling-bench.mjs?v=20261222-walk-clearance";
import {screwDepth} from "./workshop-joints.mjs?v=20261222-walk-clearance";
import {PILOT_SEAT_Z,SHIP_CREW} from "./ship-interior.mjs?v=acting19";
import {AvatarV10Assets} from "./avatar-v10-assets.mjs?v=m01-water7-trio23-rin24-rin41c-points3";
import {normalizeAvatarRoster,normalizeAvatarV10} from "./avatar-v10.mjs?v=trio23-rin24-rin41c-points3";
import {createShipCrewStandIn} from "./ship-interior-3d.mjs?v=manta1";
import {CREW_CUSHION,PILOT_CUSHION,cushionTop,crewSeatYaw} from "./ship-seat-alignment.mjs?v=20261231-bridge-decisions";
import {geoNormal,geoOffset,geoLocal,eastNorthUp,DEG,clamp,wrapLon,samplePatch,terrainSurface} from "./geo.mjs?v=wilds1";
import {buildRiverWaterPatch} from "./landscape-relief.mjs?v=wilds1";
import {regionalLakeMesh} from "./regional-landforms.mjs";
import {buildDistantLandscape} from "./distant-landscape.mjs?v=approach2";
import {cloudRanges,cloudScratch} from "./cloud-visibility.mjs";
import {groundCloudGeometry,cloudWind,cloudBand,cloudFragment} from "./ground-clouds.mjs?v=weather2";
import {BUILD_KINDS} from "./construction-system.mjs?v=0.8h-church";
import {OWNER_BUILDING_KINDS} from "./owner-world.mjs?v=0.9c-asset-v2";
import {ownerRoadGeometry} from "./owner-road-geometry.mjs";
import {cadMeshGeometry} from "./cad-mesh-geometry.mjs";
import {ownerPrimitiveGeometry} from "./owner-primitive-geometry.mjs?v=0.8y-solids";
import {placedBuildingGeometry} from "./placed-buildings-geometry.mjs?v=0.8h-church";
import {TREE_FALL_SECONDS,fallingTreeYaw,fallingTreeAngle,scaledMatrix} from "./tree-fall.mjs";
import {noise3} from "../planet/planet-core.mjs";
import {faunaGeometry} from "./fauna-geometry.mjs?v=ecology1";
import {agricultureGeometry} from "./agriculture-geometry.mjs?v=0.8g-crops";
import {RIG_SEGMENTS,samplePose,jointTransforms,matrixMultiply,translate,rotX,bowDrawState} from "./rig.mjs?v=0.8p-fishing-motion";
import {pickSurface} from "./picking.mjs";
import {pickOrbitalGeo} from "./orbit-landing.mjs";
import {projectOrbitalCities} from "./orbital-city-markers.mjs?v=0.8u-city-globe";
import {ORBIT_GROUND_CUTOFF_M} from "./descent-visuals.mjs";
import {waterProgram,oceanSurfaceMesh} from "./water-surface.mjs";
import {fishAt} from "./marine.mjs?v=0.8k-sailing-ship";
import {sailingShipGeometry} from "./sailing-ship-geometry.mjs?v=0.8k-ship-deck";
import {shipCabinGeometry,CABIN_FURNITURE} from "./ship-cabin-geometry.mjs?v=0.8m-living-cabin-r2";
import {shipLocalToWorld,shipWorldToLocal,isShipWalkable,SHIP_HELM,SHIP_DOOR} from "./shipboard.mjs?v=0.8n-crew-walking";
import {isAquaticAction,swimmingPresentation} from "./swim-motion.mjs?v=0.8q-splash";
import {SEA_SITE_TYPES,seabedPatch,waterSurfaceHeight} from "./ocean-exploration.mjs?v=m01-water7";
import {orbitalTerrainTier,buildOrbitalTerrainTile} from "./orbit-terrain-lod.mjs?v=approach2";
import {globeIslandGeometry} from "./island-visuals.mjs?v=0.8p-island-globe";
import {buildOriginalModel} from "../original-assets/original-models.mjs";
import {jointTransformsV2} from "./rig-v2.mjs";
import {SmoothAnimator} from "./animator.mjs?v=20261118-extended-motion";
import {makeJointCovers} from "./joint-covers.mjs";
import {createAppearance,restoreAppearance,buildAppearanceParts} from "./wardrobe.mjs";
import {ExpressionController,makeFaceParts,expressionPoseValues} from "./expression.mjs";
import {rotZ} from "./rig.mjs?v=0.8p-fishing-motion";
import {CameraController} from "./camera-controller.mjs";
import {fogForGround,normalizeFogMode,sceneryRadiusForQuality,AdaptiveTerrainLOD} from "./atmosphere-lod.mjs";
import {environmentOptics,opticalFog,colonyHaze,softShadowGeometry,SKY_VERT,SKY_FRAG} from "./environment-optics.mjs?v=continuous-fall-2";
import {SkinnedFrontierAsset} from "./frontier-skinned-renderer.mjs?v=m01-water7-trio23-rin24-rin41c-points3";
import {CATALOG} from "./lifestyle.mjs";
import {enemyMotion,HUMANOID_MONSTERS} from "./enemy-motion.mjs";
import {furnitureGeometry,campGeometry,flameGeometry,dishGeometry} from "./lifestyle-geometry.mjs";
import {plantSpec,planetHasFlora} from "./plant-catalog.mjs?v=ecology1";
import {patchContactHeight} from "./monitor-tutorial.mjs?v=20261230-guide";
import {planWorldScenery,patchSceneryHeight} from "./world-scenery.mjs?v=ecology1";
import {buildSceneryMeshes,buildSceneryInstances,sceneryPrototype,GroundPlants} from "./scenery-geometry.mjs?v=flora2";
import {observationTowerGeometry,settlementResidentsGeometry,townInteriorGeometry} from "./settlement-geometry.mjs?v=0.8s-rooms";
import {serenoteHarborGeometry,passengerSteamerGeometry,passengerSteamerInteriorGeometry} from "./harbor-geometry.mjs?v=0.8y-harbor";
import {ferryLocation} from "./passenger-ferry.mjs?v=0.8y-ferry";
import {railwayStationGeometry,railwayConcourseGeometry,steamTrainGeometry,trainInteriorGeometry,railwayJailGeometry} from "./railway-geometry.mjs?v=0.8y-station";
import {custodyFacilityGeometry,custodyFacilityDoorGeometry,custodyAtriumGuardrailGeometry} from "./custody-facility-geometry.mjs?v=0.9z-twofloor-jail-foothold-ledge-v09zb";
import {railwayJourneyPose,railwayTrackSamples,railwayStationCoordinates} from "./railway-world.mjs?v=0.8x-rail-safety";
import {trackGeometry,trackFenceGeometry,trackCrossingGeometry,wheelSpokesGeometry,connectingRodGeometry,steamPuffGeometry,locomotiveMotion} from "./railway-animated-geometry.mjs?v=0.8z-crossing";
import {guardGeometry,guardPostGeometry} from "./guard-geometry.mjs?v=0.9e-guard";
import {carrierGeometry,stationGeometry,carrierGateGeometry,carrierOfficerGeometry} from "./carrier-geometry.mjs?v=20261231-orbital-nav";
import {CARRIER_GATE,dockingPosition,dockingPoint} from "./carrier-docking.mjs?v=20261231-orbital-nav";
import {bridgeSurround,roofLeaves,roofShieldClosed,roofShieldGeometry,spacecraftGroundGeometry,spacecraftCockpitCrewWindowGeometry} from "./spacecraft-ground-geometry.mjs?v=manta1";
import {COCKPIT_SWITCHES,COCKPIT_LEVER} from "./ship-control-hit.mjs?v=20270101-bridge-five";
import {XR_HOLO_PANELS,XR_HOLO_BUTTONS,XR_HOLO_SLIDERS,XR_HOLO_Z,XR_HOLO_READOUT_X,XR_HOLO_READOUT_Y,xrHologramReadouts} from "./ship-hologram-vr.mjs?v=20270101-bridge-five";
import {XR_HOTAS,XR_HOTAS_TRAVEL_M} from "./ship-hotas-vr.mjs?v=20270101-bridge-five";
import {windshieldTelemetry,windshieldBodyId,compassLabel,pitchLadderOffset} from "./ship-windshield-hud.mjs?v=roof-motion-1";
import {starshipDescentHeight} from "./surface-starship-landing.mjs?v=20261222-walk-clearance";
import {triangleSoupToIndexed,sharedShipInteriorGeometry,celestialBallGeometry,groundScenePhase} from "./ship-shared-scene.mjs?v=manta1";
import {openingLandscapePhase,airborneTerrainGeometry,flightCloudLayers,cloudCrossingHaze} from "./ship-entry-landscape.mjs?v=weather2";
import {shipCameraPose} from "./ship-view-controls.mjs?v=20270101-bridge-five";
import {starfieldGeometry,shipSensorContacts} from "./ship-space-visuals.mjs?v=20270101-departure-rescue";
import {shipContactPosition,combatEligible,missileTrailPoint,encounterPointToShip,shipEncounterPosition} from "./space-combat.mjs?v=manta1";
import {bodyById} from "./solar-system.mjs?v=ecology1";
import {CAPTURE_DURATION_SECONDS,capturePose,captureStars,captureStarGeometry} from "./custody-effects.mjs?v=0.9i-capture";
import {GUARD_POSTS} from "./law-system.mjs?v=0.9e-guard";
import {sub,dot,cross,norm,lookAt,multiply4,perspective} from "./camera-matrix.mjs?v=points3";
const CONTACT_HULL_SCALE={fighter:[.55,.6,.6],carrier:[3.4,1.5,3.6],battleship:[2.0,1.5,2.8],cargo:[1.65,1.7,2.5]};
// The cockpit gun uses a different FOV. Lift its projected tip onto the
// physical muzzle depth plane once, then keep the offset fixed in world axes.
// Origin arrays stay identical across simulation ticks and are unique per shot.
const muzzleOffsets=new WeakMap();
export function alignCockpitTracer(m,vp,tip,{origin,travel,aimDistance},length){
 let offset=muzzleOffsets.get(origin);
 if(!offset){
  if(!tip||travel>0||!(m[15]-.5*m[11]>.01))return;
  // Cube vertices span y=0..1. Project the centre of its rear face.
  const w=m[15]+.5*(m[7]-m[11]);
  offset=[0,0,0];
  for(const [i,ndc] of [[0,2*tip.u-1],[1,1-2*tip.v]]){
   const row=[vp[i],vp[4+i],vp[8+i]];
   const scale=(ndc*w-(m[12+i]+.5*(m[4+i]-m[8+i])))/dot(row,row);
   for(let j=0;j<3;j++)offset[j]+=row[j]*scale;
  }
  muzzleOffsets.set(origin,offset);
 }
 // Interpolate in metres before perspective division. Both ends of every
 // segment belong to the same line, even after recoil or camera rotation.
 for(let i=0;i<4;i++){
  const shift=vp[i]*offset[0]+vp[4+i]*offset[1]+vp[8+i]*offset[2];
  m[12+i]+=shift*(1-(travel+.5*length)/aimDistance);
  m[8+i]-=shift*length/aimDistance;
 }
}
// The same local camera, sill, seat and ground path run in both directions.
export function accessCamera(job,camera,cx=0,cz=0){
 const {at,spot,item}=job,pose=boardingPose(item.boardTime);
 const sn=Math.sin(at.yaw),cs=Math.cos(at.yaw);
 const local=(x,y,z)=>[at.x-cx+x*cs-z*sn,(at.y||0)+y,at.z-cz+x*sn+z*cs];
 const high=job.exit?Math.max(0,1-job.elapsed/1.25)*job.stance:0;
 camera.eye=local(2.65+high,1.95+high,-4.3-high*1.8);
 camera.target=local(0,1.38+high,-.53);camera.fovDeg=61;
 const f=Math.min(1,item.boardTime/.2),pos=local(0,pose.y+pose.step,pose.z);
 pos[0]+=(spot.x-cx-pos[0])*(1-f);pos[2]+=(spot.z-cz-pos[2])*(1-f);
 return {pose,pos,yaw:-at.yaw+pose.turn,concealed:pose.hatch<.15&&item.boardTime>.88||job.exit&&job.elapsed<1.25};
}
export function projectScreen(vp,p){
 const x=vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12];
 const y=vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13];
 const w=vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15];
 if(!(w>.00001)||!Number.isFinite(w))return null;
 const u=.5+x/w*.5,v=.5-y/w*.5;
 if(!Number.isFinite(u)||!Number.isFinite(v))return null;
 return {u,v,depth:w,onScreen:u>=0&&u<=1&&v>=0&&v<=1};
}
export {lookAt,multiply4,perspective};
const VERT=["#version 300 es","precision highp float;","layout(location=0) in vec3 aPos;","layout(location=1) in vec3 aNorm;","layout(location=2) in vec3 aColor;","layout(location=3) in vec4 aInstance;","layout(location=4) in vec2 aFacing;","uniform mat4 uMvp;uniform float uInstanced;uniform float uPlantWind;uniform float uPlantClock;uniform vec4 uBreeze;","uniform float uHull;out vec3 vLocal,vEye;out vec3 vN;out vec3 vC;out float vDepth;","void main(){"," vec3 p=aPos,n=aNorm;"," if(uInstanced>0.5){","  float c=aFacing.x,s=aFacing.y;","  p=vec3((aPos.x*c+aPos.z*s)*aInstance.w,aPos.y*aInstance.w,(-aPos.x*s+aPos.z*c)*aInstance.w)+aInstance.xyz;","  n=vec3(aNorm.x*c+aNorm.z*s,aNorm.y,-aNorm.x*s+aNorm.z*c);",
`  if(uPlantWind>0.){
   // Bending increases with height, but the roots stay planted. The phase
   // follows the world coordinates across snaps of the local terrain grid.
   float height=max(0.,aPos.y);
   float sway=min(2.,height*.21);
   float phase=uPlantClock*1.65-dot(aInstance.xz+uBreeze.zw,uBreeze.xy)*.17;
   vec2 crosswind=vec2(-uBreeze.y,uBreeze.x);
   vec2 shift=uBreeze.xy*(.46+.57*sin(phase))+crosswind*.19*cos(phase*.78);
   // Small, faster tip motion is confined to foliage near the viewer.
   if(height>.12&&aColor.g>aColor.r*.87&&abs((uMvp*vec4(p,1.)).w)<30.){
    float tip=min(1.,length(aPos.xz)*.65);
    shift+=crosswind*tip*.078*sin(phase*2.1+dot(aPos,vec3(4.,3.,6.)));
   }
   p.xz+=shift*uPlantWind*sway;
  }`," }"," vLocal=p;vEye=vec3(0.);"," if(uHull>.5){vec4 eye=inverse(uMvp)*vec4(0.,0.,-1.,0.);vEye=eye.xyz-p*eye.w;}"," vN=n;vC=aColor;gl_Position=uMvp*vec4(p,1.0);vDepth=gl_Position.w;","}"].join("\n");
const FRAG=["#version 300 es","precision highp float;",
"uniform float uHull;uniform vec3 uPartSize;uniform vec3 uTerrain;uniform vec4 uSkid;uniform float uWeather;in vec3 vLocal,vEye;","in vec3 vN;in vec3 vC;in float vDepth;",
"uniform vec3 uLight;uniform float uAlpha;uniform vec3 uTint;uniform vec3 uDistrict;",
"uniform float uAmbient;",
"uniform vec3 uFogParams;uniform vec3 uFogColor;uniform vec4 uSceneTint;uniform float uSoftShadow;",
"uniform float uXROcclusionEnabled;uniform vec4 uXROcclusionViewport;",
"uniform sampler2D uXROcclusionDepth;",
"out vec4 fragColor;",districtGLSL,shadowFragment,exhaustFragment,wakeShader,shieldShader,atmosphereShader,
`
float soilNoise(vec2 p){
 vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 q=cell.x+vec4(0.,1.,0.,1.)+317.*(cell.y+vec4(0.,0.,1.,1.));
 vec4 h=fract(q*.1031);
 h*=h+33.33;h=fract(h*(h+h));
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
// Unit primitives have different scales. Work in part-local metres so seams
// move with the joint and bolt heads stay circular on rectangular plates.
vec3 mechFinish(vec3 base){
 vec3 n=normalize(vN/uPartSize),eye=normalize(vEye*uPartSize);
 if(dot(n,eye)<0.)n=-n;
 vec3 a=abs(n),p=(vLocal-vec3(0.,.5,0.))*uPartSize;
 float rough=uHull>3.5?.19:.41;
 float rim=0.,bolt=0.;
 if(uHull<2.5){
  bool top=a.y>max(a.x,a.z),side=a.x>a.z;
  vec2 size=top?uPartSize.xz:(side?uPartSize.yz:uPartSize.xy);
  vec2 pos=top?p.xz:(side?p.yz:p.xy);
  vec2 span=size/max(vec2(1.),floor(size/vec2(.39,.32)+.5));
  vec2 uv=(pos+.5*size)/span;
  float aa=max(.0006,max(length(dFdx(pos)),length(dFdy(pos))));
  float fade=(1.-smoothstep(.008,.035,aa))*smoothstep(.095,.19,min(size.x,size.y));
  vec2 edge=(.5-abs(fract(uv)-.5))*span;
  float d=min(edge.x,edge.y);
  float seam=1.-smoothstep(.001,.004+aa,d);
  rim=fade*(1.-seam)*(1.-smoothstep(.005,.011+aa,d));
  vec2 delta=edge-.029;
  float radius=length(delta);
  float socket=1.-smoothstep(.012,.016+aa,radius);
  float cap=1.-smoothstep(.008,.011+aa,radius);
  float recess=1.-smoothstep(.002,.004+aa,radius);
  bolt=fade*(cap-recess);
  float seed=fract(dot(floor(uv),vec2(.621,.387))+dot(size,vec2(3.7,5.1)));
  float repairPanel=step(.74,seed)*fade;
  base*=mix(vec3(1.),vec3(.82,.89,.98),repairPanel)*(1.+fade*(seed-.5)*.19);
  base*=1.-fade*(.67*seam+.7*socket);
  rough=.52-.22*repairPanel;
 }
 vec3 r=reflect(-eye,n);
 float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),4.);
 vec3 sky=mix(vec3(.15,.12,.10),vec3(.39,.61,.86),smoothstep(-.15,.18,r.y));
 sky+=.45*exp(-abs(r.y)*(18.-rough*14.));
 float shine=pow(max(dot(r,normalize(uLight)),0.),mix(180.,18.,rough))*(1.-rough);
 return base+sky*(.15-.21*rough+.32*fresnel)+vec3(1.,.94,.81)*shine+vec3(.15*rim+.48*bolt);
}
// Match the exterior mesh palette. Keep lights, caution paint and crew uncoated.
vec3 hullFinish(vec3 base){
 vec3 n=normalize(vN), eye=normalize(vEye);
 if(dot(n,eye)<0.) n=-n;
 vec3 axis=abs(n);
 vec2 uv=axis.y>max(axis.x,axis.z)?vLocal.xz:
         (axis.x>axis.z?vLocal.yz:vLocal.yx);
 uv/=vec2(1.45,3.2);
 float footprint=max(length(dFdx(uv)),length(dFdy(uv)));
 float detail=1.-smoothstep(.045,.23,footprint);
 uv.y+=.5*mod(floor(uv.x),2.);
 vec2 cell=floor(uv),q=fract(uv);
 vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 float seed=fract((h.x+h.y)*h.z);
 float repair=step(.86,seed)*detail;
 vec2 edge=min(q,1.-q)*vec2(1.45,3.2);
 float d=min(edge.x,edge.y);
 float aa=clamp(footprint,.004,.08);
 float seam=1.-smoothstep(.006,.017+aa,d);
 float lip=smoothstep(.015,.026+aa,d)*(1.-smoothstep(.035,.049+aa,d));
 float bolt=1.-smoothstep(.018,.026+aa,length(edge-.085));
 bool glass=distance(vC,vec3(.07,.29,.46))<.01||distance(vC,vec3(.045,.21,.31))<.01;
 if(!glass && distance(vC,vec3(.44,.56,.63))>.01 &&
    distance(vC,vec3(.20,.32,.42))>.01)return base;
 vec3 r=reflect(-eye,n);
 float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),4.);
 float rough=glass?.08:mix(.53+.22*seed,.23,repair);
 float sun=max(dot(r,normalize(uLight)),0.);
 vec3 sky=mix(vec3(.15,.12,.10),vec3(.39,.61,.86),smoothstep(-.15,.18,r.y));
 sky+=.45*exp(-abs(r.y)*(18.-rough*14.));
 float shine=pow(sun,mix(240.,18.,rough))*(1.-rough);
 vec3 metal=base;
 if(!glass){
  metal*=1.+detail*(seed-.5)*.17;
  metal=mix(metal,base*vec3(1.29,1.07,.89),repair);
 }
 metal+=uTint*(sky*((glass?.22:.055)+.38*fresnel+.09*repair)+vec3(1.,.94,.81)*shine);
 if(!glass)metal=metal*(1.-.62*detail*seam)+uTint*detail*(.09*lip+.25*bolt);
 return metal;
}
`,"void main(){",
" if(uSoftShadow>1.5){float c=uSoftShadow>2.5?uAlpha*sqrt(abs(vN.y)):0.;fragColor=vec4(c,0.,0.,1.);return;}",
" if(uXROcclusionEnabled>0.5){",
"  vec2 uv=(gl_FragCoord.xy-uXROcclusionViewport.xy)/uXROcclusionViewport.zw;",
"  float realMeters=texture(uXROcclusionDepth,clamp(uv,0.001,0.999)).r;",
"  if(realMeters>0.02&&vDepth>realMeters+0.08)discard;",
" }",
" if(uSoftShadow>0.5){fragColor=vec4(0.015,0.020,0.028,uAlpha*pow(clamp(vC.r,0.,1.),1.5));return;}",
 cloudFragment,
 " if(uHull>6.5){if(uPartSize.z>7.5){fragColor=wakeFx(vLocal,vEye,uPartSize);return;}if(uPartSize.z>4.5){fragColor=shieldFx(vLocal,vEye,vN,uPartSize);return;}if(uPartSize.z>1.5){fragColor=atmosphereFx(vLocal,vEye,uPartSize);return;}if(gl_FrontFacing)discard;fragColor=exhaust(vLocal,vEye,uPartSize);return;}",
 " float b=max(dot(normalize(vN),normalize(uLight)),0.0);",
" vec3 lit=vC*uTint*(uAmbient+(1.0-uAmbient)*b);",
` if(uHull>4.5){
  vec3 n=normalize(vN),eye=normalize(vEye);
  float facing=abs(dot(n,eye));
  vec3 reflected=reflect(-eye,n);
  float strip=pow(max(0.,1.-abs(reflected.y-.53)),22.);
  if(uHull>5.5){
   fragColor=vec4(vec3(.38,.75,.94)+.4*strip,.035+.19*pow(1.-facing,3.)+.09*strip);
   return;
  }
  bool floorPanel=distance(vC,vec3(.17,.25,.29))<.008;
  bool wallPanel=distance(vC,vec3(.15,.25,.33))<.008;
  if(floorPanel||wallPanel){
   vec2 uv=floorPanel?vLocal.xz:vec2(abs(n.x)>.5?vLocal.z:vLocal.x,vLocal.y);
   uv/=floorPanel?vec2(1.2,1.8):vec2(2.2,1.1);
   vec2 edge=abs(fract(uv+.5)-.5);
   float d=min(edge.x,edge.y),aa=max(.001,fwidth(d));
   float seam=1.-smoothstep(.003,.003+aa,d);
   float grain=sin(uv.x*340.)*sin(uv.y*245.)*(1.-smoothstep(1.,5.,vDepth));
   lit*=1.-.38*seam+.035*grain;
   lit+=vec3(.18,.25,.32)*strip*(floorPanel?.32:.09);
  }else{
   float shine=smoothstep(.20,.50,vC.r);
   lit+=vec3(.54,.72,.85)*shine*(strip*.52+.19*pow(1.-facing,3.));
  }
 }else if(uHull>1.5)lit=mechFinish(lit);else if(uHull>.5)lit=hullFinish(lit);`,
` if(uTerrain.x>.5 && vC.b<vC.r*1.65){
 vec2 p=vLocal.xz+uTerrain.yz;
 // Only sample grains resolvable by this pixel. At altitude use
 // larger stands, ridges and shaded gaps between the crowns instead.
 float pixel=max(length(dFdx(p)),length(dFdy(p)));
 float fine=1.-smoothstep(12.,85.,vDepth);
 float grit=0.,bands=0.;
 if(pixel<8.){
  grit=(soilNoise(p*.85)-.5)*(1.-smoothstep(.45,2.,pixel));
  bands=(soilNoise(p*.14+grit)-.5)*(1.-smoothstep(1.5,8.,pixel));
  float sparkle=(soilNoise(p*9.)-.5)*fine;
  lit*=1.+.26*bands+.19*grit+.23*sparkle;
  lit+=vec3(.044,.022,.009)*bands;
 }
 float altitude=smoothstep(48.,650.,vDepth);
 if(altitude>0.){
  float wood=smoothstep(.015,.16,vC.g-max(vC.r,vC.b));
  vec2 q=mat2(.8,.6,-.6,.8)*p;
  float province=soilNoise(q/3900.);
  float ridge=soilNoise(p/900.+province*2.);
  float belt=soilNoise(q/240.+ridge*2.);
  float trees=(soilNoise(p/79.+belt)-.5)*(1.-smoothstep(30.,165.,pixel));
  float leaf=(soilNoise(q/18.+trees)-.5)*(1.-smoothstep(6.,38.,pixel));
  float grove=smoothstep(.38,.68,province*.38+ridge*.28+belt*.34+trees*.33+leaf*.25);
  float gaps=1.-smoothstep(.24,.50,.52*ridge+.48*belt+trees*.27+leaf*.18);
  float contrast=.30*(ridge-.5)+.28*(belt-.5)+.37*trees+.42*leaf;
  vec3 cover=lit*(1.+contrast);
  cover*=mix(vec3(1.),vec3(.63,.77,.75),grove*wood);
  cover+=vec3(.19,.115,.023)*gaps*wood*(.3+.7*b);
  lit=mix(lit,cover,altitude);
 }
 if(uDistrict.z>0.&&vC.b<vC.g+.07){
  vec2 local=vLocal.xz-uDistrict.xy;
  if(dot(local,local)<9000000.)
   lit=mix(lit,district(lit,local,uDistrict.z,pixel,smoothstep(-.13,.21,uLight.y)),
     smoothstep(60.,490.,vDepth)*mix(smoothstep(300.,3200.,vDepth),.80,smoothstep(uDistrict.z*.68,uDistrict.z*1.6,length(local))));
 }
 // Thin snow settles on upward-facing slopes. Wet soil loses brightness.
 if(uWeather<0.){
  float snow=smoothstep(.48,.93,vN.y+bands*.32+grit*.18);
  lit=mix(lit,vec3(.78,.86,.93)*(.6+.4*b),snow*(-uWeather)*.78);
 }else lit*=1.-(.26+.12*bands)*uWeather;
 // Coordinates are in metres relative to the original stopping point.
 if(uSkid.w>0. && abs(vLocal.x-uSkid.x)<7.){
  vec2 q=vLocal.xz-uSkid.xy;
  float along=smoothstep(uSkid.z-1.,uSkid.z+1.,q.y)*(1.-smoothstep(uSkid.w-4.,uSkid.w,q.y));
  float rough=soilNoise(q*vec2(1.9,.48))-.5;
  float edge=abs(q.x+.14*sin(q.y*.17))-(3.5+.46*rough+.24*bands);
  float groove=soilNoise(q*vec2(6.,.19));
  float rut=1.-smoothstep(.06,.24,abs(abs(q.x)-2.24+.06*rough));
  vec3 soil=vec3(.29,.17,.09)*(.73+groove*.44+grit*.22)*(1.-.62*rut);
  lit=mix(lit,soil,along*(1.-smoothstep(-.32,.14,edge))*.87);
  float ridge=1.-smoothstep(.07,.62,abs(edge-.28));
  lit=mix(lit,vec3(.52,.35,.18)*(.88+rough),along*ridge*.76);
 }
 }`,
 " lit*=mix(vec3(1.),uSceneTint.rgb,uSceneTint.a*(1.-smoothstep(.90,.99,uAmbient)));",
" if(uTerrain.x>.5 && uSunStrength>0.)lit*=surfaceShade(vLocal);",
" float f=clamp((vDepth-uFogParams.x)/max(1.0,uFogParams.y-uFogParams.x),0.0,1.0);",
" float haze=(1.0-exp(-2.6*f))/(1.0-exp(-2.6))*uFogParams.z;",
" fragColor=vec4(mix(lit,uFogColor,haze),uAlpha);",
"}"].join("\n");
function shader(gl,mode,src){
 const sh=gl.createShader(mode);gl.shaderSource(sh,src);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error("Shader compile: "+gl.getShaderInfoLog(sh));
 return sh;
}
class Mesh{
 constructor(gl,b,hull=false){this.hull=hull;
  // Instances have additional world transforms and must not use prototype bounds.
  this.clipBounds=new.target===Mesh?meshBounds(b.positions??b.vertices):null;
  this.gl=gl;this.vao=gl.createVertexArray();this.buffers=[];
  gl.bindVertexArray(this.vao);
  for(const [i,values]of [[0,b.positions],[1,b.normals],[2,b.colors]]){
   const buffer=gl.createBuffer();this.buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values ?? b.vertices),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);
  }
  this.indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(b.indices),gl.STATIC_DRAW);
  this.count=b.indices.length;gl.bindVertexArray(null);
 }
 draw(ranges){
  const gl=this.gl;gl.bindVertexArray(this.vao);
  if(!ranges)gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0);
  else for(let i=0;i<ranges.length;i+=2)
   gl.drawElements(gl.TRIANGLES,ranges[i+1],gl.UNSIGNED_SHORT,ranges[i]*2);
 }
 destroy(){const gl=this.gl;for(const v of this.buffers)gl.deleteBuffer(v);gl.deleteBuffer(this.indices);gl.deleteVertexArray(this.vao)}
}
class InstancedMesh extends Mesh{
 constructor(gl,geometry,transforms,staticPlants=false){
  super(gl,geometry);
  if(transforms.length%6)throw new RangeError("Invalid scenery instance transforms");
  this.instanceCount=transforms.length/6;
  // Older GL mocks lack WebGL2 instancing APIs; keep nonvisual unit tests
  // compatible. Production WebGL2 browsers use the fast instanced path.
  this.supported=typeof gl.vertexAttribDivisor==="function"&&
    typeof gl.drawElementsInstanced==="function";
  if(!this.supported)return;
  gl.bindVertexArray(this.vao);
  const buffer=gl.createBuffer();this.buffers.push(buffer);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  if(staticPlants&&this.instanceCount>=256){
   const bins=plantSectors(transforms,geometry);
   this.sectors=bins.sectors;this.visible=[];transforms=bins.ordered;
  }
  gl.bufferData(gl.ARRAY_BUFFER,transforms,staticPlants?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
  this.instanceBuffer=buffer;
  gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,24,0);
  gl.vertexAttribDivisor(3,1);
  gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.FLOAT,false,24,16);
  gl.vertexAttribDivisor(4,1);
  gl.bindVertexArray(null);
 }
 draw(vp){
  if(!this.instanceCount)return;
  if(!this.supported){super.draw();return;}
  const gl=this.gl;gl.bindVertexArray(this.vao);
  if(!this.sectors){
   gl.drawElementsInstanced(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0,this.instanceCount);
   return;
  }
  // The shadow map, both eyes and the main camera have different frusta.
  // Only rebind attribute offsets, never re-upload vegetation on a turn.
  const ranges=visibleRanges(this.sectors,vp,this.visible);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.instanceBuffer);
  for(let i=0;i<ranges.length;i+=2){
   const offset=ranges[i]*24;
   gl.vertexAttribPointer(3,4,gl.FLOAT,false,24,offset);
   gl.vertexAttribPointer(4,2,gl.FLOAT,false,24,offset+16);
   gl.drawElementsInstanced(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0,ranges[i+1]);
  }
 }
 updateTransforms(transforms){
  if(transforms.length!==this.instanceCount*6)throw new RangeError("Instance count mismatch");
  if(!this.supported||!this.instanceBuffer||typeof this.gl.bufferSubData!=="function")return;
  this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.instanceBuffer);
  this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,transforms);
 }
}

const builder=()=>({positions:[],normals:[],colors:[],indices:[]});
const rotateY=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]};
const scale3=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
function triangle(b,a,c,d,col){
 const n=norm(cross(sub(c,a),sub(d,a))),k=b.positions.length/3;
 b.positions.push(...a,...c,...d);b.normals.push(...n,...n,...n);b.colors.push(...col,...col,...col);b.indices.push(k,k+1,k+2);
}
function quad(b,a,c,d,e,col){triangle(b,a,c,d,col);triangle(b,a,d,e,col)}
function box(b,x,y,z,rx,hh,rz,col){
 const a=[[x-rx,y,z-rz],[x+rx,y,z-rz],[x+rx,y+hh,z-rz],[x-rx,y+hh,z-rz],
 [x-rx,y,z+rz],[x+rx,y,z+rz],[x+rx,y+hh,z+rz],[x-rx,y+hh,z+rz]];
 for(const [i,j,k,l]of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[1,5,6,2],[4,0,3,7]])quad(b,a[i],a[j],a[k],a[l],col);
}

/** Mesh-native 3×5 monospaced glyphs appear in WebXR without relying on DOM overlays. */
const HOLO_FONT=Object.freeze({
 A:["010","101","111","101","101"],B:["110","101","110","101","110"],C:["011","100","100","100","011"],
 D:["110","101","101","101","110"],E:["111","100","110","100","111"],F:["111","100","110","100","100"],
 G:["011","100","101","101","011"],H:["101","101","111","101","101"],I:["111","010","010","010","111"],
 K:["101","101","110","101","101"],L:["100","100","100","100","111"],M:["101","111","111","101","101"],
 N:["101","111","111","111","101"],O:["111","101","101","101","111"],P:["110","101","110","100","100"],
 R:["110","101","110","101","101"],S:["011","100","010","001","110"],T:["111","010","010","010","010"],
 U:["101","101","101","101","111"],V:["101","101","101","101","010"],W:["101","101","111","111","101"],
 X:["101","101","010","101","101"],Y:["101","101","010","010","010"],Z:["111","001","010","100","111"],"0":["111","101","101","101","111"],"1":["010","110","010","010","111"],
 "2":["110","001","111","100","111"],"3":["110","001","110","001","110"],"4":["101","101","111","001","001"],
 "5":["111","100","110","001","110"],"6":["011","100","111","101","111"],"7":["111","001","010","010","010"],
 "8":["111","101","111","101","111"],"9":["111","101","111","001","110"],
 ".":["000","000","000","000","010"],"-":["000","000","111","000","000"],"%":["101","001","010","100","101"]
});
function holoLetters(mesh,text,x,y,z,{size=.009,color=[.68,.95,1]}={}){
 const word=String(text).toUpperCase().slice(0,10),cell=4*size;
 const start=x-(word.length*cell-size)*.5;
 for(let i=0;i<word.length;i++){
  const glyph=HOLO_FONT[word[i]];
  if(!glyph)continue;
  for(let r=0;r<5;r++)for(let col=0;col<3;col++)if(glyph[r][col]==="1")
   box(mesh,start+i*cell+col*size+size*.5,y-r*size,z,size*.44,size*.9,size*.1,color);
 }
}
/** Quest tablet: original 3D button geometry (no remote video textures). */
function vrWorldTabletGeometry(){
 const b=builder();
 box(b,0,-.255,-.030,.242,.510,.024,[.10,.16,.21]);
 box(b,0,-.241,-.004,.226,.482,.004,[.014,.065,.092]);
 box(b,0,.207,.006,.214,.044,.003,[.10,.34,.43]);
 holoLetters(b,"WORLD",0,.218,.018,{size:.007,color:[.66,.96,1]});
 const groups=[
  ["VIDEO",-.15,.14],["WEB",0,.14],["CHAT",.15,.14],
  ["SET",-.15,0],["MOTION",0,0],["RTS",.15,0],
  ["WALL",-.15,-.14],["HAND",0,-.14],["OFF",.15,-.14]
 ];
 for(const [label,x,y]of groups){
  const col=label==="OFF"?[.43,.13,.19]:
   label==="WALL"?[.19,.39,.30]:[.11,.31,.42];
  box(b,x,y-.054,.010,.064,.108,.006,col);
  holoLetters(b,label,x,y+.012,.021,{size:.0057,color:[.78,.98,1]});
 }
 box(b,0,-.247,.004,.21,.006,.003,[.27,.67,.71]);
 return b;
}

function shipHoloPlateGeometry(){
 const mesh=builder();
 for(const p of XR_HOLO_PANELS){
  const left=p.x-p.width*.5,right=p.x+p.width*.5;
  // Remove the filled slab; panel controls and slim frame remain visible.
  for(const x of [left,right])box(mesh,x,p.y-p.height*.5,p.z+.014,.008,p.height,.015,[.18,.85,.95]);
  for(const yy of [p.y-p.height*.5,p.y+p.height*.5])
   box(mesh,p.x,yy,p.z+.014,p.width,.013,.015,[.18,.85,.95]);
 }
 for(const s of XR_HOLO_SLIDERS){
  box(mesh,s.x,s.minY,s.z+.028,.026,s.maxY-s.minY,.012,[.15,.65,.80]);
  holoLetters(mesh,s.id==="main"?"MAIN":"VOL",s.x,.87,s.z+.04,{size:.009});
 }
 for(const b of XR_HOLO_BUTTONS){
  box(mesh,b.x,b.y-.065,b.z+.023,.135,.13,.015,[.09,.49,.58]);
  holoLetters(mesh,b.label,b.x,b.y-.13,b.z+.045,{size:.010});
 }
 const xs=XR_HOLO_READOUT_X;
 for(let i=0;i<xs.length;i++){
  holoLetters(mesh,["SPD","ALT","GRV","FUEL"][i],xs[i],XR_HOLO_READOUT_Y,XR_HOLO_Z+.04,{size:.006});
  box(mesh,xs[i],XR_HOLO_READOUT_Y-.07,XR_HOLO_Z+.024,.067,.012,.008,[.24,.74,.84]);
 }
 return mesh;
}

/** Mesh-native windscreen symbology: visible in stereoscopic Quest 3S WebXR.
 * Transparent boxes sit just in front of the physical front canopy.
 */
function shipWindshieldMesh(t){
 const mesh=builder(),z=-12.945,cy=1.55,green=[.40,.96,.80],white=[.82,1,.93];
 const bar=(x,y,half,thickness=.013,col=green)=>
  box(mesh,x,y-thickness*.5,z,half,thickness,.003,col);
 const ladderBar=(x,y,half,thickness,col)=>{
  const bank=-Math.max(-30,Math.min(30,t.rollDeg||0))*DEG;
  const tilt=Math.tan(bank),left=x-half,right=x+half;
  quad(mesh,[left,y+left*tilt-thickness/2,z],
   [right,y+right*tilt-thickness/2,z],
   [right,y+right*tilt+thickness/2,z],
   [left,y+left*tilt+thickness/2,z],col);
 };
 // 0-degree horizon runs nearly the entire front pane; the other pitch ticks
 // climb / fall relative to the fixed boresight when pitch changes.
 for(let deg=-90;deg<=90;deg+=5){
  const y=cy-pitchLadderOffset(t.pitchDeg,deg,.043);
  if(y<.68||y>2.57)continue;
  const horizon=deg===0,major=deg%10===0;
  const half=horizon?1.28:major?.52:.31,inner=horizon?.16:.13;
  ladderBar(-half-inner,y,half,horizon?.018:.011,horizon?white:green);
  ladderBar(half+inner,y,half,horizon?.018:.011,horizon?white:green);
  if(major)holoLetters(mesh,String(deg),half*2+inner+.25,y+.02,z+.013,{size:.014});
 }
 // Unique W-shaped aircraft reference at the middle of the glass.
 holoLetters(mesh,"W",0,cy+.065,z+.018,{size:.037,color:white});
 holoLetters(mesh,t.pitchDeg.toFixed(1),0,cy+.24,z+.018,{size:.013,color:white});
 // Top compass ruler with 8-point direction labels and tick marks.
 for(let a=-2;a<=2;a++){
  const compassDeg=Math.round(t.headingDeg/45)*45+a*45;
  const relative=((compassDeg-t.headingDeg+540)%360)-180;
  const x=relative*.033;
  if(Math.abs(x)>2.75)continue;
  bar(x,2.63,.018,.075,green);
  holoLetters(mesh,compassLabel(compassDeg),x,2.81,z+.015,{size:.018,color:white});
 }
 bar(0,2.57,.028,.060,white);
 holoLetters(mesh,String(Math.round(t.headingDeg)),0,2.95,z+.015,{size:.015,color:white});
 // Port SPD, starboard ALT: no central panel to block the world.
 holoLetters(mesh,"SPD",-2.50,1.94,z+.018,{size:.027,color:white});
 holoLetters(mesh,t.speedMps===null?"----":String(Math.round(t.speedMps)),-2.50,1.72,z+.018,{size:.033});
 holoLetters(mesh,"ALT",2.50,1.94,z+.018,{size:.027,color:white});
 holoLetters(mesh,t.altitudeM===null?"----":String(Math.round(t.altitudeM)),2.50,1.72,z+.018,{size:.033});
 // Latitude/longitude remain attached to the lower portion of the canopy.
 holoLetters(mesh,"LAT",-1.92,.56,z+.015,{size:.022,color:white});
 holoLetters(mesh,t.lat===null?"----":t.lat.toFixed(3),-.85,.56,z+.015,{size:.020});
 holoLetters(mesh,"LON",.33,.56,z+.015,{size:.022,color:white});
 holoLetters(mesh,t.lon===null?"----":t.lon.toFixed(3),1.42,.56,z+.015,{size:.020});
 return mesh;
}
function cone(b,x,y,z,h,r,col,sides=7){
 for(let i=0;i<sides;i++){
  const a=i*2*Math.PI/sides,c=(i+1)*2*Math.PI/sides;
  triangle(b,[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(c),y,z+r*Math.sin(c)],[x,y+h,z],col);
 }
}

// Light, procedural marine assets: no external models required.
export function boatGeometry(kind="raft"){
 const b=builder(),wood=[.49,.29,.13],dark=[.28,.19,.12],sail=[.81,.78,.64];
 if(kind==="canoe"){
  box(b,0,-.27,0,.69,.37,2.35,dark);
  box(b,0,.06,0,.47,.13,1.9,wood);
  box(b,0,.2,-.53,.50,.10,.18,sail);
  box(b,0,.2,.58,.50,.10,.18,sail);
  for(const sign of [-1,1])box(b,sign*.59,.05,0,.08,.24,2.25,wood);
 }else{
  for(let x=-2;x<=2;x++)box(b,x*.37,-.14,0,.175,.25,2.12,wood);
  for(const z of [-1.3,1.3])box(b,0,.13,z,1.05,.12,.17,dark);
  box(b,0,.18,0,.1,.2,.7,dark);
 }
 return b;
}
export function fishGeometry(){
 const b=builder(),body=[.27,.66,.72],back=[.12,.42,.52],fin=[.84,.69,.24];
 triangle(b,[-.30,0,0],[.10,.18,.12],[.46,0,0],body);
 triangle(b,[-.30,0,0],[.46,0,0],[.10,-.18,-.12],back);
 triangle(b,[-.26,0,0],[-.56,.22,0],[-.56,-.22,0],fin);
 triangle(b,[-.03,.05,.03],[.16,.31,.02],[.23,.05,.03],fin);
 return b;
}
export function divingEquipmentGeometry(kind){
 const b=builder(),steel=[.46,.58,.62],cloth=[.21,.32,.42],gold=[.78,.68,.22];
 if(kind==="snorkel"){
  for(const x of [-.2,.2])box(b,x,.08,-.18,.19,.08,.42,[.21,.56,.74]);
  box(b,.30,1.45,-.01,.038,.44,.038,[.75,.81,.89]);
 }else if(kind==="scuba"){
  for(const x of [-.17,.17])box(b,x,.68,-.26,.14,.90,.15,steel);
  box(b,0,.68,-.38,.38,.11,.06,cloth);
  box(b,0,1.6,.11,.26,.12,.12,[.45,.78,.92]);
  for(const x of [-.19,.19])box(b,x,.03,-.18,.20,.08,.44,[.20,.52,.65]);
 }else if(kind==="suit"){
  box(b,0,.72,0,.47,.68,.35,[.30,.38,.42]);
  box(b,0,1.40,0,.35,.43,.36,[.41,.50,.54]);
  box(b,0,1.50,.32,.24,.19,.025,gold);
  for(const x of [-.62,.62])box(b,x,.89,0,.13,.55,.18,steel);
  for(const x of [-.22,.22])box(b,x,.14,0,.17,.55,.25,[.40,.49,.52]);
  box(b,0,.82,-.43,.34,.87,.23,steel);
 }
 return b;
}
export function submergedSiteGeometry(kind){
 const b=builder(),wood=[.38,.22,.10],stone=[.38,.51,.49],gold=[.93,.73,.20];
 if(kind==="wreck"){
  box(b,0,0,0,3,.40,6,wood);
  for(const side of [-1,1])box(b,side*2.5,.2,0,.18,1.1,5.6,wood);
  box(b,0,.2,-2.4,2.5,.45,.21,wood);box(b,0,.2,2.2,2.5,.45,.21,wood);
  box(b,.9,.3,-.8,.13,4.1,.13,wood);
 }else if(kind==="treasure"){
  box(b,0,0,0,.95,.65,.57,wood);box(b,0,.65,0,1.02,.21,.61,gold);
  for(const x of [-.74,.74])box(b,x,.14,0,.09,.43,.63,gold);
 }else if(kind==="ruins"){
  box(b,0,0,0,4,.35,3.2,stone);
  for(const x of [-2.6,2.6])for(const z of [-1.7,1.7]){
   box(b,x,.35,z,.35,3.7,.35,stone);box(b,x,4.05,z,.52,.20,.52,[.57,.61,.55]);
  }
  box(b,0,0,-2.4,3.7,1.1,.22,[.42,.47,.43]);
 }else{
  box(b,0,0,0,3.2,.55,3.2,[.18,.39,.48]);
  for(const x of [-2.1,2.1])for(const z of [-2.1,2.1]){
   box(b,x,.6,z,.42,3,.42,[.18,.48,.54]);
   cone(b,x,3.5,z,1.5,.63,[.39,.85,.90],8);
  }
  cone(b,0,.7,0,4.3,1.25,[.25,.80,.83],8);
 }
 return b;
}
export function deepWaterFishGeometry(){
 const b=builder(),glow=[.37,.94,.75],fin=[.18,.55,.72];
 triangle(b,[-.45,0,0],[.22,.28,0],[.68,0,0],glow);
 triangle(b,[-.45,0,0],[.68,0,0],[.22,-.28,0],fin);
 triangle(b,[-.45,0,0],[-.79,.40,0],[-.79,-.40,0],glow);
 box(b,.40,.10,.09,.06,.06,.06,[.96,.89,.24]);
 return b;
}
// Local equipment geometries are in metres; character forward is +Z.
export const EQUIPMENT_SCALE=Object.freeze({sword:.42,axe:.40,pickaxe:.32,hammer:.38});
function spearGeometry(){
 const b=builder(),wood=[.43,.27,.13],leather=[.22,.17,.12],steel=[.78,.84,.87];
 box(b,0,-.38,0,.027,1.97,.027,wood);
 box(b,0,-.28,0,.039,.38,.036,leather);
 box(b,0,1.55,0,.052,.14,.044,steel);
 cone(b,0,1.67,0,.48,.083,steel,8);
 for(const x of [-.08,.08])cone(b,x,1.61,0,.18,.038,steel,6);
 return b;
}
function greatswordGeometry(){
 const b=builder(),leather=[.28,.17,.11],iron=[.49,.52,.56],steel=[.80,.85,.92],edge=[.91,.93,.96];
 box(b,0,-.52,0,.040,.77,.041,leather);
 box(b,0,-.57,0,.087,.085,.073,iron);
 box(b,0,.21,0,.33,.070,.060,iron);
 for(const x of [-.31,.31])cone(b,x,.22,0,.12,.035,iron,6);
 box(b,0,.30,0,.128,1.10,.030,steel);
 for(const x of [-.125,.125])box(b,x,.33,0,.018,1.03,.032,edge);
 box(b,0,.32,.032,.016,1.10,.008,iron);
 cone(b,0,1.39,0,.34,.128,edge,6);
 return b;
}
function shieldGeometry(){
 const b=builder(),face=[.36,.43,.49],rim=[.79,.68,.43],center=[.64,.67,.72];
 box(b,0,-.10,.06,.23,.55,.035,face);
 box(b,0,-.10,.10,.025,.55,.05,rim);
 for(const x of [-.22,.22])box(b,x,-.10,.09,.025,.55,.045,rim);
 box(b,0,.38,.09,.24,.035,.05,rim);
 box(b,0,-.08,.14,.10,.18,.065,center);
 return b;
}
function bowGeometry(){
 const b=builder(),wood=[.51,.29,.15],wrapping=[.27,.18,.11];
 // Curved upper and lower limbs with a taut string and central wrapped grip.
 for(let i=0;i<16;i++){
  const y=-.64+i*.08,mid=y+.04;
  const z=.17*(1-(mid/.64)**2);
  box(b,0,y,z,.023,.082,.025,wood);
 }
 box(b,0,-.105,.16,.041,.21,.047,wrapping);
 return b;
}
function bowStringGeometry(draw=0){
 const b=builder(),thread=[.88,.82,.70];
 const nock=[0,0,-.018-Math.max(0,Math.min(1,draw))*.30];
 const beam=(a,c)=>{
  const w=.006;
  quad(b,[-w,a[1],a[2]],[w,a[1],a[2]],[w,c[1],c[2]],[-w,c[1],c[2]],thread);
  quad(b,[0,a[1],a[2]-w],[0,a[1],a[2]+w],[0,c[1],c[2]+w],[0,c[1],c[2]-w],thread);
 };
 beam([0,.64,-.018],nock);
 beam(nock,[0,-.64,-.018]);
 return b;
}
function trainingTargetGeometry(){
 const b=builder();
 box(b,0,.05,0,.09,1.55,.10,[.45,.29,.13]);
 box(b,0,1.11,.12,.86,1.05,.08,[.85,.81,.65]);
 box(b,0,1.26,.213,.66,.74,.025,[.63,.20,.18]);
 box(b,0,1.40,.245,.42,.46,.025,[.91,.89,.78]);
 box(b,0,1.51,.278,.20,.24,.025,[.65,.21,.16]);
 return b;
}
function arrowGeometry(type="wood"){
 const b=builder(),wood=type==="iron"?[.46,.50,.58]:[.65,.46,.25],
  steel=type==="fire"?[.95,.44,.1]:[.81,.88,.91],
  fletch=type==="fire"?[.98,.43,.12]:type==="iron"?[.39,.55,.72]:[.84,.25,.16];
 // Shaft and nock run along +Z: the arrowhead is pointed away from the avatar.
 box(b,0,-.008,0,.011,.016,.47,wood);
 for(const sign of [-1,1]){
  triangle(b,[0,-.008,.56],[sign*.050,-.010,.43],[0,.034,.43],steel);
  triangle(b,[0,-.008,.56],[0,-.050,.43],[sign*.050,-.010,.43],steel);
  triangle(b,[sign*.008,0,-.33],[sign*.10,.002,-.47],[sign*.008,.012,-.45],fletch);
 }
 if(type==="fire"){
  cone(b,0,-.005,.51,.23,.065,[1,.43,.10],7);
  cone(b,0,.08,.51,.17,.041,[1,.77,.13],6);
 }
 return b;
}
/** Arrow orientation is defined by the actor facing (+Z), NEVER the wrist.
 * Both nocked and launched arrows share this world-space forward frame.
 */
export function projectileTransform(actorFacing,progress=0,hand="right"){
 const state=bowDrawState(progress);
 const side=hand==="right"?-1:1;
 const x=side*.37*(1-state.nocked);
 const y=1.42-.21*(1-state.nocked)+.11*state.raised;
 const z=.51+.19*(1-state.nocked)-.31*state.tension+state.flight;
 return matrixMultiply(actorFacing,translate(x,y,z));
}
/** Keep the stave vertical in actor space even when the wrist pitches up
 * during the draw. Wrist position supplies the hand anchor; actor yaw supplies
 * orientation. The arrow continues to use that same actor-facing frame.
 */
export function uprightBowTransform(wristWorld,actorFacing){
 const yaw=Math.atan2(actorFacing[8],actorFacing[10]);
 return matrixMultiply(
  translate(wristWorld[12],wristWorld[13],wristWorld[14]),
  matrixMultiply(rotateY(yaw),heldItemTransform("bow"))
 );
}
function enemyGeometry(kind){
 const b=builder(),eye=[.11,.13,.12],steel=[.64,.68,.72];
 if(["skeleton","orc","lizardman","demon"].includes(kind))return humanoidMonsterGeometry(kind);
 if(kind==="slime"){
  const blue=[.34,.80,.68],dark=[.13,.48,.45];
  cone(b,0,.09,0,.95,.73,blue,12);
  box(b,0,.07,0,.55,.18,.50,dark);
  for(const side of [-1,1])box(b,side*.24,.48,.52,.065,.13,.025,eye);
 }else if(kind==="goblin"){
  const green=[.31,.58,.28],cloth=[.38,.27,.18];
  box(b,0,.48,0,.31,.79,.22,cloth);
  box(b,0,1.19,.025,.32,.39,.29,green);
  for(const side of [-1,1]){
   box(b,side*.35,.30,0,.12,.55,.14,green);
   box(b,side*.47,.87,0,.11,.55,.13,green);
   cone(b,side*.43,1.35,0,.21,.16,green,5);
   box(b,side*.13,1.39,.31,.052,.065,.025,eye);
  }
 }else{
  const coat=[.46,.20,.14],hood=[.24,.23,.24],skin=[.73,.51,.33];
  box(b,0,.54,0,.35,.90,.25,coat);
  box(b,0,1.38,0,.27,.34,.27,skin);
  box(b,0,1.64,-.05,.34,.15,.31,hood);
  for(const side of [-1,1]){
   box(b,side*.23,0,0,.13,.57,.15,hood);
   box(b,side*.46,.69,0,.13,.73,.17,coat);
  }
  box(b,0,1.46,.27,.22,.07,.08,hood);
 }
 return b;
}
/** Unique low-poly silhouettes for four upright fantasy adversaries.
 * Geometry is original and shares the small coloured vertex-buffer format.
 * Every creature has a recognisable head, torso, arms, legs and equipment.
 */
export function humanoidMonsterGeometry(kind){
 const b=builder();
 if(kind==="skeleton"){
  const bone=[.87,.83,.70],shade=[.60,.61,.56],voidColor=[.09,.13,.16],glow=[.36,.95,.94];
  // Separate bones / rib cage for an unmistakably skeletal silhouette.
  box(b,0,.88,0,.16,.48,.12,bone);
  for(let y=.97;y<1.52;y+=.14){
   box(b,0,y,.02,.32,.052,.14,bone);
   box(b,0,y,-.10,.23,.045,.07,shade);
  }
  box(b,0,.70,0,.26,.17,.17,shade);
  for(const side of [-1,1]){
   box(b,side*.22,0,0,.075,.48,.088,bone);
   box(b,side*.22,.52,0,.09,.25,.09,bone);
   box(b,side*.42,1.01,0,.065,.42,.075,bone);
   box(b,side*.42,1.47,0,.073,.34,.083,shade);
   box(b,side*.16,1.82,.28,.075,.075,.025,voidColor);
   box(b,side*.16,1.84,.307,.04,.035,.013,glow);
  }
  box(b,0,1.70,0,.26,.39,.25,bone);
  box(b,0,1.73,.20,.19,.12,.055,shade);
  box(b,0,1.71,.268,.13,.065,.019,voidColor);
  // Rusty one-handed sword + dark round shield.
  box(b,.44,.95,.17,.032,.85,.035,shade);
  box(b,.44,1.77,.17,.11,.17,.055,bone);
  box(b,.44,1.19,.17,.16,.055,.065,voidColor);
  cone(b,-.49,.85,.18,.66,.26,voidColor,9);
  box(b,-.49,1.05,.43,.23,.13,.035,shade);
 }else if(kind==="orc"){
  const skin=[.34,.52,.22],darkSkin=[.21,.35,.19],armor=[.38,.37,.34],
   iron=[.65,.65,.60],tusk=[.93,.88,.67],eye=[.87,.23,.12];
  // Wide heavy-set body, thick arms and broad jaw.
  box(b,0,.73,0,.53,1.00,.39,armor);
  box(b,0,.64,.39,.48,.20,.078,iron);
  box(b,0,1.73,0,.29,.16,.25,darkSkin);
  box(b,0,1.87,.05,.42,.48,.38,skin);
  box(b,0,1.89,.38,.31,.16,.21,darkSkin);
  for(const side of [-1,1]){
   box(b,side*.35,0,0,.22,.72,.22,darkSkin);
   box(b,side*.70,1.05,0,.22,.64,.24,skin);
   box(b,side*.72,1.68,0,.30,.28,.30,iron);
   box(b,side*.73,.88,.04,.23,.18,.22,darkSkin);
   cone(b,side*.24,1.97,.39,.29,.10,tusk,6);
   box(b,side*.17,2.12,.41,.064,.075,.026,eye);
  }
  // Broad iron-headed war club in one hand.
  box(b,.73,.38,.16,.070,1.21,.072,[.40,.26,.16]);
  box(b,.73,1.56,.16,.22,.42,.24,iron);
  for(let i=0;i<3;i++)cone(b,.60+i*.15,1.91,.16,.16,.055,iron,5);
 }else if(kind==="lizardman"){
  const scale=[.19,.55,.47],belly=[.65,.68,.36],dark=[.08,.30,.30],
   claw=[.91,.86,.65],eye=[.89,.71,.16],steel=[.62,.74,.73];
  box(b,0,.78,0,.34,.91,.23,scale);
  box(b,0,.80,.23,.22,.80,.035,belly);
  for(const side of [-1,1]){
   box(b,side*.22,0,0,.145,.74,.18,dark);
   box(b,side*.45,1.08,0,.14,.55,.17,scale);
   box(b,side*.44,1.59,0,.16,.16,.16,dark);
   box(b,side*.13,1.99,.37,.050,.07,.025,eye);
   cone(b,side*.25,2.14,-.04,.19,.13,scale,6);
  }
  box(b,0,1.69,0,.20,.18,.19,dark);
  box(b,0,1.82,.05,.28,.40,.29,scale);
  box(b,0,1.87,.33,.25,.14,.25,scale);
  box(b,0,1.80,.37,.23,.07,.21,belly);
  // The long counterbalancing tail extends behind the legs.
  triangle(b,[-.23,.76,-.19],[.23,.76,-.19],[0,.28,-1.37],scale);
  triangle(b,[0,.98,-.18],[-.23,.76,-.19],[0,.28,-1.37],dark);
  triangle(b,[.23,.76,-.19],[0,.98,-.18],[0,.28,-1.37],scale);
  // Trident carried by the right hand.
  box(b,.47,.27,.15,.036,2.04,.038,[.43,.31,.20]);
  for(const offset of [-.15,0,.15])
   cone(b,.47+offset,2.28,.15,.32,.072,steel,6);
  box(b,.47,2.18,.15,.22,.06,.055,steel);
  for(const sign of [-1,1])cone(b,sign*.19,2.18,.04,.14,.06,claw,5);
 }else if(kind==="demon"){
  const skin=[.39,.19,.29],armor=[.22,.17,.32],trim=[.67,.34,.50],
   horn=[.21,.14,.18],eye=[1,.25,.32],blade=[.78,.47,.64];
  // Armoured humanoid with horns, imposing pauldrons, cape and sword.
  box(b,0,.73,0,.42,1.02,.31,armor);
  box(b,0,1.17,.31,.35,.11,.04,trim);
  box(b,0,.74,.33,.44,.13,.065,trim);
  for(const side of [-1,1]){
   box(b,side*.27,0,0,.18,.73,.20,armor);
   box(b,side*.28,.67,.10,.21,.13,.23,trim);
   box(b,side*.54,1.06,0,.16,.63,.18,skin);
   box(b,side*.55,1.68,0,.32,.27,.28,armor);
   cone(b,side*.65,1.82,-.03,.32,.16,trim,7);
   cone(b,side*.29,2.08,-.07,.58,.125,horn,7);
   box(b,side*.14,2.12,.31,.067,.09,.027,eye);
  }
  box(b,0,1.74,0,.22,.16,.21,trim);
  box(b,0,1.86,.02,.28,.42,.27,skin);
  box(b,0,2.17,.02,.31,.15,.33,armor);
  // Large cape: visible dark wings behind the body.
  triangle(b,[-.44,1.68,-.25],[-.66,.20,-.49],[0,1.01,-.29],armor);
  triangle(b,[.44,1.68,-.25],[0,1.01,-.29],[.66,.20,-.49],armor);
  box(b,.55,.77,.23,.07,1.20,.055,horn);
  box(b,.55,1.95,.23,.17,.22,.075,blade);
  box(b,.55,.94,.23,.24,.07,.10,trim);
 }
 return b;
}
/** Each part is its own vertex mesh with a named local pivot.
 * Root/hip/shoulder/elbow/knee transforms can be animated separately.
 * Colors and face/weapon accents keep the species visually distinguishable.
 */
export function articulatedMonsterGeometry(kind){
 const palette={
  goblin:{skin:[.30,.58,.24],armor:[.46,.32,.16],metal:[.64,.62,.49],eye:[.80,.19,.12],w:.29},
  bandit:{skin:[.75,.57,.41],armor:[.39,.21,.17],metal:[.66,.68,.71],eye:[.12,.17,.17],w:.34},
  skeleton:{skin:[.88,.83,.72],armor:[.36,.36,.38],metal:[.73,.74,.72],eye:[.07,.10,.12],w:.24},
  orc:{skin:[.35,.56,.27],armor:[.38,.37,.31],metal:[.70,.68,.60],eye:[.82,.23,.14],w:.49},
  lizardman:{skin:[.20,.57,.47],armor:[.25,.42,.36],metal:[.67,.78,.75],eye:[.95,.70,.15],w:.34},
  demon:{skin:[.43,.23,.35],armor:[.23,.17,.32],metal:[.77,.42,.56],eye:[.98,.25,.30],w:.40}
 };
 const p=palette[kind];if(!p)throw RangeError("Unknown humanoid monster: "+kind);
 const out=Object.fromEntries(["torso","head","leftUpper","leftLower","rightUpper","rightLower",
  "leftThigh","leftShin","rightThigh","rightShin","weapon","shield"].map(n=>[n,builder()]));
 const isBone=kind==="skeleton";
 const W=p.w;
 // Main body is local to a pelvis joint at 1.18m.
 box(out.torso,0,-.24,0,W,.68,.23,p.armor);
 box(out.torso,0,-.23,.24,W*.77,.09,.035,p.metal);
 if(isBone){
  box(out.torso,0,-.20,.26,.06,.43,.045,p.skin);
  for(let y=-.14;y<.28;y+=.125){
   box(out.torso,0,y,.28,.21,.04,.055,p.skin);
  }
 }else{
  box(out.torso,0,.18,.24,W*.8,.065,.045,p.metal);
  if(kind==="orc")box(out.torso,0,-.12,.28,W*.85,.25,.10,p.skin);
 }
 if(kind==="demon"){
  triangle(out.torso,[-W,.28,-.18],[-W*1.5,-.65,-.32],[0,-.47,-.34],p.armor);
  triangle(out.torso,[W,.28,-.18],[0,-.47,-.34],[W*1.5,-.65,-.32],p.armor);
 }
 if(kind==="lizardman"){
  triangle(out.torso,[-.15,-.37,-.17],[.15,-.37,-.17],[0,-.72,-1.25],p.skin);
  triangle(out.torso,[0,-.18,-.12],[-.15,-.37,-.17],[0,-.72,-1.25],p.armor);
 }
 // Head mesh lives in neck-relative coordinates.
 box(out.head,0,0,.02,W*.74,.37,.25,p.skin);
 box(out.head,-W*.31,.20,.28,.052,.073,.023,p.eye);
 box(out.head,W*.31,.20,.28,.052,.073,.023,p.eye);
 if(isBone){
  box(out.head,0,-.09,.27,W*.56,.095,.052,p.armor);
  box(out.head,0,-.20,.20,W*.48,.06,.08,p.skin);
 }else if(kind==="orc"){
  box(out.head,0,-.10,.29,W*.67,.17,.19,p.skin);
  for(const sign of [-1,1])cone(out.head,sign*W*.44,-.03,.46,.21,.072,[.92,.85,.65],6);
 }else if(kind==="lizardman"){
  box(out.head,0,-.02,.28,W*.65,.125,.25,p.skin);
  for(const sign of [-1,1])cone(out.head,sign*W*.5,.27,-.05,.18,.1,p.skin,6);
 }else if(kind==="demon"){
  for(const sign of [-1,1])cone(out.head,sign*W*.53,.29,-.04,.43,.12,p.metal,7);
 }else if(kind==="bandit"){
  box(out.head,0,.28,-.06,W*.92,.15,.33,p.armor);
 }else{
  for(const sign of [-1,1])cone(out.head,sign*W*.65,.15,-.08,.17,.085,p.skin,6);
 }
 // Joint-local arm segments; negative Y extends toward the next hinge.
 for(const side of ["left","right"]){
  const upper=out[side+"Upper"],lower=out[side+"Lower"];
  box(upper,0,-.36,-.01,W*.40,.38,.17,p.skin);
  box(upper,0,-.08,0,W*.54,.18,.20,p.armor);
  box(lower,0,-.33,0,W*.36,.34,.15,p.skin);
  box(lower,0,-.31,.01,W*.43,.12,.16,p.armor);
  const thigh=out[side+"Thigh"],shin=out[side+"Shin"];
  box(thigh,0,-.41,0,W*.46,.43,.19,p.armor);
  box(shin,0,-.35,0,W*.38,.36,.16,p.skin);
  box(shin,0,-.39,.12,W*.49,.085,.23,p.armor);
  if(isBone){
   box(thigh,0,-.34,.205,W*.16,.32,.045,p.skin);
   box(shin,0,-.28,.17,W*.13,.31,.05,p.skin);
  }
 }
 // Right-hand weapon follows wrist/elbow movement, with a defined blade axis.
 if(kind==="lizardman"){
  box(out.weapon,0,-.13,.03,.033,1.56,.035,[.47,.31,.17]);
  for(const o of [-.12,0,.12])cone(out.weapon,o,1.41,.03,.31,.055,p.metal,6);
  box(out.weapon,0,1.36,.03,.20,.06,.07,p.metal);
 }else if(kind==="orc"){
  box(out.weapon,0,-.12,0,.055,1.09,.06,[.46,.33,.18]);
  box(out.weapon,0,.86,0,.20,.33,.24,p.metal);
  for(const x of [-.13,.13])cone(out.weapon,x,1.14,0,.17,.070,p.metal,5);
 }else{
  box(out.weapon,0,-.20,0,.05,.44,.06,[.39,.27,.19]);
  box(out.weapon,0,.12,0,.22,.075,.09,p.metal);
  box(out.weapon,0,.19,0,.095,.72,.052,p.metal);
  cone(out.weapon,0,.87,0,.19,.095,p.metal,5);
 }
 // Left arm can raise a shield to block the player's swing.
 const shield=p.armor,iron=p.metal;
 box(out.shield,0,-.14,.20,W*.73,.43,.075,shield);
 box(out.shield,0,-.06,.283,W*.58,.09,.018,iron);
 if(kind==="skeleton")cone(out.shield,0,-.26,.24,.52,W*.67,iron,8);
 return out;
}
function enemyHealthMesh(fill){
 const b=builder();box(b,0,0,0,.49,.085,.042,fill?[.27,.91,.43]:[.11,.16,.20]);return b;
}
export function heldItemTransform(kind){
 const grip=translate(0,-.155,.05);
 // Blades point ahead at rest, instead of hanging downward from the wrist.
 // A bow retains its vertical shape while the arrow points ahead.
 return ["bow","shield","fishingRod"].includes(kind)?grip:multiply4(grip,rotX(Math.PI/2));
}
function sphereGeometry(terrain,planet){
 const ground=builder(),clouds=builder(),R=600,resLat=64,resLon=128;
 for(let j=0;j<resLat;j++)for(let i=0;i<resLon;i++){
  const la=-90+j*180/resLat,lb=-90+(j+1)*180/resLat,lo=-180+i*360/resLon,lp=-180+(i+1)*360/resLon;
  const coords=[[la,lo],[la,lp],[lb,lp],[lb,lo]],ss=coords.map(([a,b])=>terrainSurface(terrain,a,b));
  const mean=ss.reduce((a,b)=>a+b.elevationM,0)/4,lat=(la+lb)/2,lon=(lo+lp)/2;
  const temp=28-Math.abs(lat)*.61-Math.max(0,mean)*.006;
  const sea=ss.filter(s=>s.water).length>=2;
  const col=sea?[.07,.26,.51]:temp<-3||mean>3200?[.86,.90,.91]:mean>1900?[.51,.49,.42]:
   temp>29?[.60,.56,.35]:mean>1200?[.34,.49,.24]:[.15,.43,.24];
  const points=coords.map(([a,b],k)=>geoNormal(a,b).map(v=>v*(R+Math.max(0,ss[k].elevationM)*3/planet.radiusM*R)));
  quad(ground,points[0],points[3],points[2],points[1],col);
  const n=geoNormal(lat,lon);
  if(noise3(n[0]*8+3,n[1]*8,n[2]*8-1,planet.seed+91)>.20){
   // Cloud deck near 13 km, rather than the old 85 km shell.
   const pp=coords.map(c=>geoNormal(...c).map(v=>v*(R+1.2)));
   quad(clouds,pp[0],pp[3],pp[2],pp[1],[.91,.95,1]);
  }
 }
 return {ground,clouds,R};
}
// Original world meshes share the same vertex-color format as the WebGL adapter.
// Each tree is a compact triangle hierarchy; no third-party model imports.
const natureModelCache=new Map();
function original(id){
 if(!natureModelCache.has(id))natureModelCache.set(id,buildOriginalModel(id));
 return natureModelCache.get(id);
}
function appendModel(b,model,x,y,z,scale=1,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle);
 for(const part of model.parts){
   const mesh=part.geometry, offset=b.positions.length/3;
   for(let k=0;k<mesh.positions.length;k+=3){
     const px=mesh.positions[k]*scale,pz=mesh.positions[k+2]*scale;
     b.positions.push(x+c*px-s*pz,y+mesh.positions[k+1]*scale,z+s*px+c*pz);
     const nx=mesh.normals[k],ny=mesh.normals[k+1],nz=mesh.normals[k+2];
     b.normals.push(c*nx-s*nz,ny,s*nx+c*nz);
   }
   b.colors.push(...mesh.colors);
   for(const idx of mesh.indices)b.indices.push(idx+offset);
 }
}

export function shipJetTransforms(v,input,cube){
 return shipPlumes(v,input).map(({origin,axis,sign,width,length,jet})=>{
  // The shared exhaust volume runs from y=1 (lip) to y=0 (tip).
  const aim=axis===0?rotZ(sign*Math.PI/2):axis===1?rotX(sign<0?0:Math.PI):rotX(-sign*Math.PI/2);
  const volume=multiply4(translate(0,-length,0),scale3(width,length,width));
  const m=multiply4(translate(...origin),multiply4(aim,volume));
  return {m,mesh:cube,q:{jet}};
 });
}

import {crewStyle,pocketMeshes} from "./pocket-crew.mjs?v=8";
import {present} from "./multiplayer.mjs?v=13-ops1";
import {playerLook,animalStyle} from "./player-animal.mjs?v=9";
export class ExplorerRenderer{
 // The emergency landing site deliberately has no pioneer village in
 // the introductory mission. Keep its approach and on-foot views in sync.
 approachTowns(locations=this.railwayLocations){
  const list=locations||[];
  return this.monitorStory?.stage&&this.monitorStory.stage!=="done"?
   list.filter(t=>t.id!=="pioneer"):list;
 }
 constructor(canvas,planet,terrain){
  const gl=canvas.getContext("webgl2",{antialias:true,alpha:true,powerPreference:"high-performance"});
  if(!gl)throw Error("WebGL2が利用できません。対応ブラウザを利用してください。");
  this.gl=gl;this.canvas=canvas;this.planet=planet;this.terrain=terrain;
  this.uniformMatrix=new Float32Array(16);
  this.uniformLight=new Float32Array(3);
  this.uniformTint=new Float32Array(3);
  this.xrView=null; // ephemeral per-eye WebXR pass, never serialized
  const vrBox=builder();box(vrBox,0,0,0,.5,1,.5,[1,1,1]);
  this.vrBodySegment=new Mesh(gl,vrBox);
  this.vrTabletMesh=new Mesh(gl,vrWorldTabletGeometry());

  this.cameraController=new CameraController();
  this.fogMode="auto";this.adaptiveTerrainLOD=new AdaptiveTerrainLOD();this.lastFog=null;
  this.actorMarker=null;
  this.screenActors=[];this.screenResources=[];this.resourceNodes=[];this.selectedResource=null;this.mapFocus=null;
  this.screenAnimals=[];this.fauna=null;this.farm=null;this.screenFarms=[];this.farmMeshes=new Map();this.animalGrazeMeshes=new Map();
  this.animalMeshes=Object.fromEntries(["horse","cattle","sheep","goat","chicken","dog","cat","stag","ibex","oryx","lumen"].map(k=>
   [k,new Mesh(gl,faunaGeometry(k))]));this.horseTackMeshes=new Map();
   this.fallingTrees=new Map();this.cloudEast=0;this.cloudNorth=0;this.cloudOriginEast=0;this.cloudOriginNorth=0;this.cloudCoverBand=null;
  this.squad=null;
  this.npcAnimators=new Map();
  const ring=builder();
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
   quad(ring,[Math.cos(a)*1.15,.06,Math.sin(a)*1.15],
     [Math.cos(b)*1.15,.06,Math.sin(b)*1.15],
     [Math.cos(b)*1.40,.06,Math.sin(b)*1.40],
     [Math.cos(a)*1.40,.06,Math.sin(a)*1.40],[.15,.96,1]);
  }
  this.selectionRing=new Mesh(gl,ring);
   this.custodyStarMesh=new Mesh(gl,captureStarGeometry());
   this.captureFX=null;
   this.custodyCell=null;this.custodyKind=null;this.custodyFacility=null;
  const pg=gl.createProgram();gl.attachShader(pg,shader(gl,gl.VERTEX_SHADER,VERT));
  gl.attachShader(pg,shader(gl,gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(pg);
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error("Shader link: "+gl.getProgramInfoLog(pg));
  this.program=pg;this.uMvp=gl.getUniformLocation(pg,"uMvp");this.uLight=gl.getUniformLocation(pg,"uLight");
  this.uAlpha=gl.getUniformLocation(pg,"uAlpha");this.uAmbient=gl.getUniformLocation(pg,"uAmbient");this.uTint=gl.getUniformLocation(pg,"uTint");this.uInstanced=gl.getUniformLocation(pg,"uInstanced");this.uPlantWind=gl.getUniformLocation(pg,"uPlantWind");this.uPlantClock=gl.getUniformLocation(pg,"uPlantClock");
  this.uBreeze=gl.getUniformLocation(pg,"uBreeze");
  this.uDistrict=gl.getUniformLocation(pg,"uDistrict");
  this.uPartSize=gl.getUniformLocation(pg,"uPartSize");  this.uTerrain=gl.getUniformLocation(pg,"uTerrain");this.uSkid=gl.getUniformLocation(pg,"uSkid");this.uWeather=gl.getUniformLocation(pg,"uWeather");this.uHull=gl.getUniformLocation(pg,"uHull");
  this.uFogParams=gl.getUniformLocation(pg,"uFogParams");this.uFogColor=gl.getUniformLocation(pg,"uFogColor");
   this.uSceneTint=gl.getUniformLocation(pg,"uSceneTint");this.uSoftShadow=gl.getUniformLocation(pg,"uSoftShadow");
   this.sunAtlas=solarAtlas(gl,pg,globalThis.devicePixelRatio>2?768:1024);
   this.softShadowMesh=new Mesh(gl,softShadowGeometry());this.skyProgram=null;
  this.uXROcclusionEnabled=gl.getUniformLocation(pg,"uXROcclusionEnabled");
  this.uXROcclusionViewport=gl.getUniformLocation(pg,"uXROcclusionViewport");
  this.uXROcclusionDepth=gl.getUniformLocation(pg,"uXROcclusionDepth");
  this.planetDetail=gl.uniform1i&&gl.deleteShader?planetProgram(gl,shader,planet,()=>this.approachTowns()):null;
  this.water=gl.uniform1i&&gl.deleteShader?waterProgram(gl,shader):null;
  this.aerial=new AerialScene(geometry=>new Mesh(gl,geometry));
  this.precipitation=precipitationProgram(gl,shader);this.precipitationClock=0;
  const earth=this.planetDetail?detailedSphere(terrain,planet,geoNormal,terrainSurface):sphereGeometry(terrain,planet);this.R=earth.R;
  this.globeIslands=new Mesh(gl,globeIslandGeometry(terrain,this.R));
  this.globe=new Mesh(gl,earth.ground);this.cloud=earth.clouds?new Mesh(gl,earth.clouds):null;
  this.orbitDetail=null;this.orbitDetailCenter=null;this.orbitDetailRadius=0;
  this.patch=null;this.distantLandscape=null;this.distantCenter=null;this.distantKey=null;this.lakeWater=null;this.riverWater=null;this.oceanWave=null;this.marineClock=0;this.marine=null;this.groundClouds=null;this.trees=[];this.meadow=[];this.settlement=[];this.settlementDecor=[];this.residentMeshes=[];this.settlementId="pioneer";this.townInterior=null;this.townRoomMeshes=new Map();this.townIndoorAvatarMesh=null;this.screenTownResidents=[];this.screenTownBuildings=[];this.townSites=[];this.sceneryStats=null;this.patchKey=null;
   this.railway=null;this.railwaySecurity=null;this.trainInterior=null;this.trainClock=0;
  this.ferry=null;this.harborMesh=new Mesh(gl,serenoteHarborGeometry());
  this.passengerSteamerMesh=new Mesh(gl,passengerSteamerGeometry());
  this.ferryCabinMesh=new Mesh(gl,passengerSteamerInteriorGeometry());
   this.railwayStationMesh=new Mesh(gl,railwayStationGeometry());
   this.railwayConcourseMesh=new Mesh(gl,railwayConcourseGeometry());
   this.railwayJailMesh=new Mesh(gl,railwayJailGeometry());
   this.custodyFacilityMesh=new Mesh(gl,custodyFacilityGeometry());
   this.custodyRailMesh=new Mesh(gl,custodyAtriumGuardrailGeometry());
   this.custodyDoorMesh=new Mesh(gl,custodyFacilityDoorGeometry());
   this.railGuardMesh=new Mesh(gl,settlementResidentsGeometry([{id:"rail-guard",x:0,z:0,clothing:5}],()=>0));
   this.law=null;this.screenGuards=[];
   this.lawGuardMeshes=Object.fromEntries(["guard","knight"].map(kind=>[kind,
    {calm:Array.from({length:4},(_,phase)=>new Mesh(gl,guardGeometry(kind,phase))),
     fighting:Array.from({length:4},(_,phase)=>new Mesh(gl,guardGeometry(kind,phase,{hostile:true})))}]));
   this.lawPostMeshes={crown:new Mesh(gl,guardPostGeometry()),
    player:new Mesh(gl,guardPostGeometry({occupied:true}))};
   this.railWheelSpokes=new Mesh(gl,wheelSpokesGeometry());
   this.railConnectingRod=new Mesh(gl,connectingRodGeometry());
   this.railSmokePuff=new Mesh(gl,steamPuffGeometry());
   this.railCrossingMesh=new Mesh(gl,trackCrossingGeometry());
   this.railJourneyPatch=null;this.railJourneyTrack=null;this.railJourneyTrees=[];
   this.railJourneyGrass=[];this.railJourneyOrigin=null;this.railJourneyGeo=null;
   this.railJourneyData=null;this.railJourney=null;this.railCameraFixed=null;
   this.railJourneyHorizon=null;this.railJourneyHorizonGeo=null;
   this.trainWindowHorizon=null;this.trainWindowHorizonGeo=null;this.railwayLocations=null;this.stationTrackMesh=null;this.stationFenceMesh=null;this.stationTrackId=null;
   this.trainWindowPatch=null;this.trainWindowGeo=null;this.trainPersonMesh=null;this.trainPersonKey=null;
   this.railwayTrainMesh=new Mesh(gl,steamTrainGeometry());this.trainRoomMeshes=new Map();
   this.resourceHarvest=null;
  // Original segmented humanoid; each mesh is parented to a semantic joint.
  this.avatarStyle="pioneer";
  this.rigParts=[];
  this.animator=new SmoothAnimator();
   this.avatarDailyMotion=null;
   const avatarProp=builder();box(avatarProp,0,-.11,0,.19,.22,.17,[.68,.47,.26]);
   this.avatarActionProp=new Mesh(gl,avatarProp);
  this.expression=new ExpressionController();
  this.appearance=createAppearance("pioneer","pioneer");
  this.setAppearance(this.appearance);
  this.tools={};
  for(const [tool,scale] of Object.entries(EQUIPMENT_SCALE)){
    const src=original(tool).parts[0].geometry;
    // Reduce oversized display meshes; retain the original tool geometry for exports.
    const b={positions:[],normals:[...src.normals],colors:[...src.colors],indices:[...src.indices]};
    for(let k=0;k<src.positions.length;k+=3){
      b.positions.push(src.positions[k]*scale,src.positions[k+1]*scale,src.positions[k+2]*scale);
    }
    this.tools[tool]=new Mesh(gl,b);
  }
  this.tools.spear=new Mesh(gl,spearGeometry());
   this.tools.greatsword=new Mesh(gl,greatswordGeometry());
   this.tools.bow=new Mesh(gl,bowGeometry());
  this.tools.shield=new Mesh(gl,shieldGeometry());
  this.bowStrings=Array.from({length:9},(_,i)=>new Mesh(gl,bowStringGeometry(i/8)));
  this.tools.arrow=new Mesh(gl,arrowGeometry());
   this.typedArrows={wood:this.tools.arrow,iron:new Mesh(gl,arrowGeometry("iron")),
    fire:new Mesh(gl,arrowGeometry("fire"))};
  this.practiceTargetMesh=new Mesh(gl,trainingTargetGeometry());
  this.arrowWorld=null;this.screenArrows=[];this.screenTargets=[];
  this.battle=null;
  // Humanoids now use 12 articulated meshes each; only slime needs a static mesh.
  this.enemyMeshes={slime:new Mesh(gl,enemyGeometry("slime"))};
  this.animatedEnemies=Object.fromEntries(HUMANOID_MONSTERS.map(kind=>
   [kind,Object.fromEntries(Object.entries(articulatedMonsterGeometry(kind))
    .map(([name,g])=>[name,new Mesh(gl,g)]))]));
  this.enemyHealthTrack=new Mesh(gl,enemyHealthMesh(false));
  this.enemyHealthFill=new Mesh(gl,enemyHealthMesh(true));
  this.buildingMeshes=this.makeBuildingMeshes(gl);
  this.roomMeshes=this.makeRoomMeshes(gl);this.doorAngles=new Map();this.screenDoors=[];this.screenShelves=[];this.interiorBuildingId=null;
  this.lifeMeshes={};
  for(const kind of Object.keys(CATALOG).filter(k=>CATALOG[k].inside))this.lifeMeshes[kind]=new Mesh(gl,furnitureGeometry(kind));
  this.campMeshes={tent:new Mesh(gl,campGeometry("tent")),tentCutaway:new Mesh(gl,campGeometry("tent",true)),
   bedroll:new Mesh(gl,campGeometry("bedroll")),fire:new Mesh(gl,flameGeometry())};
  this.dishMeshes={};
  for(const kind of ["plate","bowl","cup","pot"])this.dishMeshes[kind]=new Mesh(gl,dishGeometry(kind));
  this.sceneLife=null;this.screenFurniture=[];this.screenCamps=[];
  this.boatMeshes={raft:new Mesh(gl,boatGeometry("raft")),canoe:new Mesh(gl,boatGeometry("canoe"))};
   this.sailingShipMeshes=[0,.5,1].map(trim=>new Mesh(gl,sailingShipGeometry(trim)));
   this.shipCabinShell=new Mesh(gl,shipCabinGeometry());
   const shipDoor=builder();
   box(shipDoor,0,0,0,.53,1.69,.07,[.40,.24,.12]);
   box(shipDoor,.37,.81,.085,.052,.14,.035,[.91,.72,.38]);
   this.shipDoorMesh=new Mesh(gl,shipDoor);
   this.screenShipCrew=[];this.screenShipDoor=null;this.screenShipHelm=null;
   this.surfaceStarship=null;
   this.shipVoyage=null;this.shipArrivalPreview=null;this.shipCombat=null;this.shipTargets=[];
   this.shipCameraMode="cockpit";this.shipHUDMode="glass";this.shipRemotePilot=false;this.shipWideView=true;this.shipCockpitFov=108;this.shipChaseDistance=52;
   this.shipOrbitYaw=0;this.shipOrbitPitch=.31;
   this.avatarV10=normalizeAvatarRoster();
   this.avatarV10Assets=new AvatarV10Assets(gl);
   this.shipCrewFallbacks=new Map();
   this.shipCrewView=false;
   this.shipCrewHitPoints=[];this.shipCrewSpeechPoints=[];this.shipArmoryHitPoints=[];
   this.shipCrewCamera=null;
   this.shipUnifiedMeshes=[
    new Mesh(gl,sharedShipInteriorGeometry(false)),
    new Mesh(gl,sharedShipInteriorGeometry(true)),
    new Mesh(gl,sharedShipInteriorGeometry(true,0))
   ];
   this.shipPlanetSphere=new Mesh(gl,celestialBallGeometry([1,1,1]));
   this.shipTurretMeshes=Object.fromEntries(["pulse","missile","ciws","machinegun"].map(kind=>
    [kind,Object.fromEntries(Object.entries(shipTurretGeometry(kind)).map(([part,g])=>[part,new Mesh(gl,g)]))]));
   this.defaultGroundTurrets=normalizeTurrets();
   this.shipCrewWindow=new Mesh(gl,spacecraftCockpitCrewWindowGeometry());
   this.shipCrewWindowFrame=new Mesh(gl,spacecraftCockpitCrewWindowGeometry({frame:true}),true);
   // Small luminous three-dot radio bubbles stay in the same world-space
   // coordinate frame as each speaker (including stereoscopic Quest VR).
   const crewChatGlyph=builder();
   for(const x of [-.16,0,.16])box(crewChatGlyph,x,0,0,.035,.035,.012,[.56,.96,.87]);
   box(crewChatGlyph,0,-.065,0,.28,.009,.008,[.20,.65,.68]);
   this.shipCrewTalkMarker=new Mesh(gl,crewChatGlyph);
   this.shipCockpitButtons=new Mesh(gl,celestialBallGeometry([1,1,1],10,16));
   this.shipHoloPlate=new Mesh(gl,shipHoloPlateGeometry());
   this.shipRadarGrid=new Mesh(gl,radarGridGeometry());this.shipRadarReadout=null;this.shipRadarKey="";
   this.shipWindshieldHUD=null;this.shipWindshieldHUDKey="";
    this.shipHoloReadout=null;this.shipHoloReadoutKey="";
    // Premium compact HOTAS. Model grip centres coincide with XR_HOTAS targets.
    const hotasPedestal=builder(),throttleGrip=builder(),flightStick=builder();
    box(hotasPedestal,0,0,0,.135,.09,.135,[.11,.17,.22]);
    box(hotasPedestal,0,.073,0,.105,.028,.110,[.48,.60,.67]);
    for(const x of [-.092,.092])box(hotasPedestal,x,.093,-.06,.010,.009,.013,[.11,.90,.82]);
    // Port: compact sliding power lever with machined detent rail and rubber grip.
    box(throttleGrip,0,.06,0,.022,.175,.024,[.52,.62,.68]);
    box(throttleGrip,0,.166,0,.074,.075,.076,[.14,.25,.31]);
    box(throttleGrip,0,.226,-.012,.070,.025,.070,[.35,.48,.53]);
    for(const x of [-.053,.053])box(throttleGrip,x,.176,.004,.006,.036,.034,[.32,.62,.67]);
    // Starboard: tapered fly-by-wire stick, thumb hat and index trigger.
    box(flightStick,0,.035,0,.026,.150,.028,[.48,.61,.68]);
    box(flightStick,0,.137,.003,.057,.105,.055,[.12,.24,.33]);
    box(flightStick,0,.216,-.018,.050,.034,.050,[.31,.46,.55]);
    box(flightStick,.012,.194,-.067,.023,.022,.026,[.95,.68,.25]);
    box(flightStick,-.052,.139,-.026,.012,.046,.015,[.33,.73,.77]);
    this.shipHotasBase=new Mesh(gl,hotasPedestal);
    this.shipHotasLevers={left:new Mesh(gl,throttleGrip),right:new Mesh(gl,flightStick)};
    this.shipVRHotas=null;
   const contactGem=builder();
   cone(contactGem,0,0,0,.78,.41,[1,1,1],4);
   cone(contactGem,0,0,0,-.78,.41,[1,1,1],4);
   this.shipContactGem=new Mesh(gl,contactGem);
   this.shipScannedIds=new Set();
   this.shipCockpitControls=[];this.shipControlLayout=["scan","weapon","fire","hatch"];
   this.shipShieldSphere=new Mesh(gl,celestialBallGeometry([.30,.68,1]));
   this.shipStars=new Mesh(gl,starfieldGeometry());
   this.orbitSky=gl.isEnabled&&gl.deleteShader?createOrbitSky(gl,shader,Mesh):null;
   this.flybyDebris=new Mesh(gl,flybyRocks());

   this.shipTerrainPatch=null;this.shipTerrainKey="";
   this.shipFlightClouds=[];this.shipFlightCloudKey="";
   this.carrierMesh=new Mesh(gl,carrierGeometry());this.stationMeshes=new Map(STATION_CONTACTS.map(c=>[c.id,new Mesh(gl,stationGeometry(c.id))]));this.stationMesh=this.stationMeshes.get(STATION_ID);this.stationExteriorMeshes=new Map(STATION_CONTACTS.map(c=>[c.id,new Mesh(gl,stationExteriorGeometry(c.shape))]));this.stationCityMesh=new Mesh(gl,stationCityGeometry());this.habitatCityMesh=new Mesh(gl,curveHabitatGeometry(elevateCityScenery(stationCityGeometry({openSky:true,terraced:true,loop:true}))));this.habitatTerraceMeshes=stationTerraceGeometry({loop:true}).map(g=>new Mesh(gl,curveHabitatGeometry(g)));this.habitatRingMeshes=RING_IDS.map(id=>({id,shell:new Mesh(gl,ringShellGeometry(id)),streets:ringStreetGeometry(id).map(g=>new Mesh(gl,g)),blocks:ringNeighborhoodGeometry(id).map(g=>new Mesh(gl,g))}));this.habitatPolarMeshes=polarCapGeometry().map(g=>new Mesh(gl,g));this.habitatTramMesh=new Mesh(gl,ringTramGeometry());this.habitatEVMesh=new Mesh(gl,ringEVGeometry());this.habitatBridgeMesh=new Mesh(gl,ringTransferGeometry());this.habitatShaftMesh=new Mesh(gl,fixedHabitatShaftGeometry());this.habitatLandscapeMesh=new Mesh(gl,rotatingHabitatLandscape());this.habitatWaterMesh=new Mesh(gl,waterCoreGeometry());this.habitatWaterCageMesh=new Mesh(gl,waterCoreCageGeometry());this.habitatInnerGuides=innerTransferGuideGeometry().map(g=>new Mesh(gl,g));this.habitatFishMesh=new Mesh(gl,coreFishGeometry());this.yardMesh=new Mesh(gl,shipyardGeometry());this.yardCraneMesh=new Mesh(gl,shipyardCraneGeometry());this.yardShipMesh=null;this.yardShipKey="";this.largeInteriorMeshes=[];this.largeInteriorKey="";this.carrierOfficerMesh=new Mesh(gl,carrierOfficerGeometry());this.carrierGateMesh=new Mesh(gl,carrierGateGeometry());
   this.roofShieldMeshes=roofLeaves.map(leaf=>new Mesh(gl,roofShieldGeometry(leaf),true));
   this.bridgeSurround=new Mesh(gl,bridgeSurround(),true);
   this.freighterMesh=new Mesh(gl,spacecraftGroundGeometry(false,false,-2,true),true);
   this.shipGearUpMesh=new Mesh(gl,spacecraftGroundGeometry(false,false),true);
   this.surfaceShipMeshes=[new Mesh(gl,spacecraftGroundGeometry(false),true),new Mesh(gl,spacecraftGroundGeometry(true),true),new Mesh(gl,spacecraftGroundGeometry(true,false,0),true)];
   this.screenMarineFurniture=[];
   const rod=builder();
   box(rod,0,.05,0,.019,2.8,.019,[.53,.35,.16]);
   box(rod,0,2.63,0,.009,.38,.009,[.82,.80,.71]);
   this.fishingRod=new Mesh(gl,rod);
   this.tools.fishingRod=new Mesh(gl,rod);
   const float=builder();
   cone(float,0,0,0,.23,.13,[.90,.22,.15],8);
   box(float,0,-.13,0,.08,.13,.08,[.96,.94,.74]);
   this.fishingFloat=new Mesh(gl,float);
  this.fishMesh=new Mesh(gl,fishGeometry());
  this.seabedMesh=null;this.seabedAnchor=null;this.screenUnderseaSites=[];
  this.divingEquipmentModels=Object.fromEntries(["snorkel","scuba","suit"]
   .map(kind=>[kind,new Mesh(gl,divingEquipmentGeometry(kind))]));
  this.deepFishMesh=new Mesh(gl,deepWaterFishGeometry());
  this.underseaModels=Object.fromEntries(Object.keys(SEA_SITE_TYPES)
   .map(kind=>[kind,new Mesh(gl,submergedSiteGeometry(kind))]));
  this.placedMeshes=Object.fromEntries([...new Set([...BUILD_KINDS,...OWNER_BUILDING_KINDS])].map(kind=>[kind,new Mesh(gl,placedBuildingGeometry(kind))]));
   this.ownerCadMeshes=new Map();this.ownerWorld=null;this.ownerRoadMesh=null;this.ownerSelectedId=null;this.mechanismElapsed=0;
   this.ownerPrimitiveMeshes=Object.fromEntries(["cube","cylinder","sphere","cone"].map(kind=>[kind,new Mesh(gl,ownerPrimitiveGeometry(kind))]));
   this.ownerPrimitiveMeshes["air-wake"]=new Mesh(gl,wakeMesh());
   this.ownerPrimitiveMeshes["air-shield"]=new Mesh(gl,shieldMesh());
   for(const kind of ["plasma","cone","wave"])this.ownerPrimitiveMeshes["air-"+kind]=new Mesh(gl,atmosphereMesh(kind));
  this.constructionSystem=null;
  this.sceneActions=null;this.sceneFrontier=null;this.glbMeshes={};this.animatedGlb={};this.glbStatuses={};this.socialAnimations=new Map();this.handEquipment={};this.actionHand={};this.glbFor={player:'male',scout:'female',artisan:'male'};this.rtsHeadingUp=false;this.rtsHeadingYaw=0;
   this.fwResourceMeshes={};
   const colors={wood:[.40,.24,.15],stone:[.54,.59,.62],fiber:[.27,.64,.35],food:[.80,.31,.23],water:[.22,.59,.84]};
   for(const [kind,color] of Object.entries(colors)){
    const geo=builder();box(geo,0,0,0,.48,.85,.48,color);
    if(kind==='wood'||kind==='fiber')cone(geo,0,.86,0,.6,.55,color);
    this.fwResourceMeshes[kind]=new Mesh(gl,geo);
   }
  this.pickVP=null;this.groundPatchData=null;
  this.orbitVP=null;this.orbitOffsetDeg=0;this.selectedLanding=null;this.screenLanding=null;
  this.orbitPan=null;this.lastOrbitCenter=null;this.orbitFocus=null;
  gl.enable(gl.DEPTH_TEST);
 }
 setFogMode(mode){this.fogMode=normalizeFogMode(mode);return this.fogMode;}
 setOpticalFog(fog){
   this.gl.uniform3fv(this.uFogParams,new Float32Array([fog.startM,fog.endM,fog.opacity]));
   this.gl.uniform3fv(this.uFogColor,new Float32Array(fog.color));
  }
  drawAtmosphereSky(vp,optics,opacity=1){
   const gl=this.gl;
   if(this.xrView?.mode?.startsWith("mr-")||["drawArrays","uniform2f","isEnabled","deleteShader"].some(key=>typeof gl[key]!=="function"))return;
   if(!this.skyProgram&&!this.skyUnavailable){
    let program,vert,frag;
    try{
     program=gl.createProgram();vert=shader(gl,gl.VERTEX_SHADER,SKY_VERT);frag=shader(gl,gl.FRAGMENT_SHADER,SKY_FRAG);
     gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
     this.skyProgram=program;
     this.skyUniforms=Object.fromEntries(["uVP","uZenith","uHorizon","uSun","uSunColor","uAirHalo","uSkyOpacity"].map(k=>[k,gl.getUniformLocation(program,k)]));
    }catch(e){this.skyUnavailable=true;if(program)gl.deleteProgram(program);console.warn("Atmosphere sky fallback",e);}
    finally{if(vert)gl.deleteShader(vert);if(frag)gl.deleteShader(frag);}
   }
   if(!this.skyProgram){if(opacity>=1){gl.clearColor(...optics.horizon,1);gl.clear(gl.COLOR_BUFFER_BIT);}return;}
   const depth=gl.isEnabled(gl.DEPTH_TEST),blend=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE);
   try{
    gl.disable(gl.DEPTH_TEST);if(opacity<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}else gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(this.skyProgram);
    const u=this.skyUniforms;
    gl.uniformMatrix4fv(u.uVP,false,new Float32Array(vp));
    for(const [k,v] of [["uZenith",optics.zenith],["uHorizon",optics.horizon],["uSun",optics.sun],["uSunColor",optics.sunColor]])gl.uniform3fv(u[k],new Float32Array(v));
    gl.uniform1f(u.uSkyOpacity,opacity);gl.uniform2f(u.uAirHalo,optics.scattering,optics.halo);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
   }finally{gl.useProgram(this.program);if(depth)gl.enable(gl.DEPTH_TEST);if(blend)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);if(cull)gl.enable(gl.CULL_FACE);}
  }
  drawSoftContact(vp,x,z,radius,opacity){
   if(!this.groundPatchData||opacity<=0||["isEnabled","getParameter","depthMask","blendFunc"].some(key=>typeof this.gl[key]!=="function"))return;
   const h=patchSceneryHeight(this.groundPatchData,x,z);
   const hs=[h,...Array.from({length:8},(_,i)=>patchSceneryHeight(this.groundPatchData,x+radius*Math.cos(i*Math.PI/4),z+radius*Math.sin(i*Math.PI/4)))];
   if(!hs.every(Number.isFinite)||Math.max(...hs)-Math.min(...hs)>.10)return;
   const gl=this.gl,blend=gl.isEnabled(gl.BLEND),write=gl.getParameter(gl.DEPTH_WRITEMASK);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(this.uSoftShadow,1);
   try{this.drawMesh(this.softShadowMesh,multiply4(vp,multiply4(translate(x,Math.max(...hs)+.018,z),scale3(radius,1,radius))),[0,1,0],opacity,1);}
   finally{gl.uniform1f(this.uSoftShadow,0);gl.depthMask(write);if(!blend)gl.disable(gl.BLEND);}
  }
 reportFPS(fps,elapsedSeconds){return this.adaptiveTerrainLOD.observe(fps,elapsedSeconds);}
 setAvatarStyle(id){
   if(!["pioneer","scout","artisan"].includes(id))throw new RangeError("Unknown avatar style");
   this.setAppearance(createAppearance(id,id));
   return id;
 }
 setAppearance(input){
   const appearance=restoreAppearance(input);
   const parts=[...buildAppearanceParts(appearance),...makeFaceParts()];
   const meshes=[];
   try{for(const part of parts)meshes.push({mesh:new Mesh(this.gl,part.geometry),part});}
   catch(e){for(const entry of meshes)entry.mesh.destroy();throw e;}
   for(const entry of this.rigParts||[])entry.mesh.destroy();
   this.rigParts=meshes;
   this.appearance=appearance;
   this.avatarStyle=appearance.baseModelId;
   return {...appearance};
 }
 makeBuildingMeshes(gl){
   const parts=original("hut").parts;
   return {
     base:new Mesh(gl,parts[0].geometry),
     walls:new Mesh(gl,parts[1].geometry),
     roof:new Mesh(gl,parts[2].geometry),
     details:new Mesh(gl,parts[3].geometry)
   };
 }
 makeRoomMeshes(gl){
   const door=builder(),floor=builder(),furniture=builder(),bookshelf=builder();
   box(door,.64,.29,0,.64,2.03,.065,[.37,.23,.16]);
   box(door,1.04,1.36,.095,.065,.105,.045,[.86,.68,.35]);
   box(floor,0,.27,0,2.58,.12,2.22,[.50,.34,.22]);
   box(floor,0,.395,0,1.55,.015,1.25,[.36,.48,.42]);
   const items=[
    [-1.72,.42,-.88,.58,.29,1.05,[.40,.25,.17]],
    [-1.72,.72,-1.1,.54,.16,.58,[.81,.78,.62]],
    [-1.72,.61,-.48,.54,.08,.48,[.65,.24,.18]],
    [1.67,.40,-1.2,.60,.70,.43,[.37,.23,.12]],
    [1.67,1.07,-1.2,.62,.08,.46,[.68,.51,.28]],
    [1.67,1.18,-.89,.13,.055,.05,[.90,.72,.37]],
    [.62,.54,0,.78,.76,.53,[.40,.27,.16]],
    [.62,1.28,0,.90,.10,.62,[.69,.48,.28]],
    [.62,.43,-1.05,.38,.48,.38,[.36,.25,.16]],
    [.62,.84,-1.28,.38,.47,.10,[.43,.29,.17]],
    [.62,.43,1.03,.38,.48,.38,[.36,.25,.16]],
    [.62,.84,1.26,.38,.47,.10,[.43,.29,.17]],
    [-.7,.41,-1.78,.32,.75,.25,[.42,.29,.15]],
    [-.7,1.17,-1.78,.12,.35,.12,[.96,.82,.42]]];
   for(const item of items)box(furniture,...item);
   // Shelf built from separate planks and rows of upright colored books.
   const wood=[.43,.29,.18],edge=[.27,.18,.12];
   box(bookshelf,.28,.40,-1.98,.94,2.12,.33,wood);
   box(bookshelf,.28,.46,-1.60,.86,.13,.06,edge);
   for(const y of [.61,1.26,1.91]){
    box(bookshelf,.28,y,-1.62,.88,.10,.30,[.61,.39,.22]);
    for(let i=0;i<7;i++){
     const colors=[[.23,.45,.51],[.62,.30,.22],[.66,.56,.28],[.25,.44,.32],[.58,.34,.48]];
     const color=colors[(i+Math.round(y*5))%colors.length];
     box(bookshelf,-.39+i*.22,y+.11,-1.62,.085,.45+(i%3)*.035,.15,color);
     box(bookshelf,-.39+i*.22,y+.25,-1.46,.05,.012,.018,[.9,.78,.54]);
    }
   }
   return {door:new Mesh(gl,door),floor:new Mesh(gl,floor),furniture:new Mesh(gl,furniture),
    bookshelf:new Mesh(gl,bookshelf)};
  }
  pickTownTarget(clientX,clientY){
   const rect=this.canvas.getBoundingClientRect();
   if(!rect.width||!rect.height||this.townInterior||this.trainInterior)return null;
   let nearest=null,best=36;
   for(const target of [...this.screenTownResidents,...this.screenTownBuildings]){
    if(!target.onScreen)continue;
    const distance=Math.hypot(target.u*rect.width-(clientX-rect.left),
     target.v*rect.height-(clientY-rect.top));
    if(distance<best){nearest=target;best=distance;}
   }
   return nearest;
  }
  orbitCityMarkers(locations=[]){
   return this.orbitVP&&this.orbitCamera?
    projectOrbitalCities(locations,{viewProjection:this.orbitVP,
     camera:this.orbitCamera,radius:this.R,
     // Cities, landing picks, terrain and clouds all use body coordinates.
     spinOffsetDeg:0}):[];
  }
  pickArrow(clientX,clientY){
   const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
   let nearest=null,dist=35;
   for(const arrow of this.screenArrows||[]){
    if(!arrow.onScreen)continue;
    const d=Math.hypot(arrow.u*r.width-(clientX-r.left),arrow.v*r.height-(clientY-r.top));
    if(d<dist){nearest=arrow;dist=d;}
   }
   return nearest;
  }
  pickTarget(clientX,clientY){
   const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
   let nearest=null,dist=52;
   for(const target of this.screenTargets||[]){
    if(!target.onScreen)continue;
    const d=Math.hypot(target.u*r.width-(clientX-r.left),target.v*r.height-(clientY-r.top));
    if(d<dist){nearest=target;dist=d;}
   }
   return nearest;
  }
  pickAnimal(clientX,clientY){
   const rect=this.canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;
   const u=(clientX-rect.left)/rect.width,v=(clientY-rect.top)/rect.height;
   let nearest=null,range=56;
   for(const a of this.screenAnimals||[]){
    if(!a.onScreen)continue;
    const d=Math.hypot((a.u-u)*rect.width,(a.v-v)*rect.height);
    if(d<range){range=d;nearest=a;}
   }
   return nearest;
  }
  drawAgriculture(vp,light,actor,radius){
   this.screenFarms=[];
   if(!this.farm)return;
   for(const p of this.farm.plots){
    const x=p.x-this.cx,z=p.z-this.cz;
    if(Math.abs(x)>radius||Math.abs(z)>radius)continue;
    const coord=geoOffset(actor.origin.lat,actor.origin.lon,p.x,p.z,this.planet.radiusM);
    const ground=terrainSurface(this.terrain,coord.lat,coord.lon);
    if(ground.water||ground.river)continue;
    const stage=Math.round(this.farm.growth(p,this.planet.timeDays)*10);
    const kind=p.crop||"field",key=kind+":"+stage;
    if(!this.farmMeshes.has(key))this.farmMeshes.set(key,
     new Mesh(this.gl,agricultureGeometry(kind,stage/10)));
    const y=Math.max(0,ground.elevationM);
    this.drawMesh(this.farmMeshes.get(key),multiply4(vp,translate(x,y+.04,z)),light,1,.86);
    const screen=projectScreen(vp,[x,y+(kind==="apple"?1.4:.38),z]);
    if(screen?.onScreen)this.screenFarms.push({...screen,id:p.id});
   }
  }
  pickFarm(clientX,clientY){
   const rect=this.canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;
   let best=null,range=44;
   for(const p of this.screenFarms){
    const d=Math.hypot(p.u*rect.width-(clientX-rect.left),p.v*rect.height-(clientY-rect.top));
    if(d<range){best=p;range=d;}
   }
   return best;
  }
  drawFauna(vp,light,actor,radius){
   this.screenAnimals=[];
   if(!this.fauna||!planetHasFlora(this.planet.id))return;
   for(const a of this.fauna.animals){
    const x=a.x-this.cx,z=a.z-this.cz;
    if(Math.abs(x)>radius||Math.abs(z)>radius)continue;
    const geo=geoOffset(actor.origin.lat,actor.origin.lon,a.x,a.z,this.planet.radiusM);
    const surf=terrainSurface(this.terrain,geo.lat,geo.lon);
    if(surf.water||surf.river||surf.lake)continue;
    const y=Math.max(0,surf.elevationM),height=a.kind==="horse"||a.kind==="cattle"?2.0:a.kind==="chicken"?.8:1.4;
    const projected=projectScreen(vp,[x,y+height,z]);
    if(projected?.onScreen)this.screenAnimals.push({...projected,id:a.id,kind:a.kind});
    const mounted=this.fauna.mountId===a.id;
    const active=mounted?Boolean(actor.moving):Boolean(a.moving);
    const gait=mounted?this.fauna.gait:a.fleeing?"gallop":"walk";
    const frequency=gait==="gallop"?12:gait==="trot"?8:4;
    const phase=this.fauna.elapsed*frequency+(a.phase||0);
    const bounce=active?(gait==="gallop"?.085:.035)*Math.abs(Math.sin(phase)):0;
    const pitch=active?(gait==="gallop"?.065:.022)*Math.sin(phase):0;
    const model=multiply4(translate(x,y+bounce,z),multiply4(rotateY(a.yaw),rotX(pitch)));
    let mesh=this.animalMeshes[a.kind];
    if(active||a.grazing||a.kind==="horse"&&Object.values(a.gear).some(Boolean)){
     const frame=active?Math.floor((phase%(Math.PI*2)+Math.PI*2)%(Math.PI*2)/(Math.PI*2)*12):0;
     const key=a.kind+":"+Object.values(a.gear).map(Boolean).join("/")+":"+gait+":"+frame+":"+Number(active)+":"+Number(a.grazing);
     if(!this.horseTackMeshes.has(key)){
      const gaitPhase=frame/12*Math.PI*2;
      // Bounded shared cache across all animals (including different tack).
      if(this.horseTackMeshes.size>=96){const oldest=this.horseTackMeshes.keys().next().value;this.horseTackMeshes.get(oldest).destroy();this.horseTackMeshes.delete(oldest);}
      this.horseTackMeshes.set(key,new Mesh(this.gl,faunaGeometry(a.kind,a.gear,{gait,phase:gaitPhase,moving:active,grazing:a.grazing})));
     }
     mesh=this.horseTackMeshes.get(key);
    }
    this.drawMesh(mesh,multiply4(vp,model),light,1,.77);
    if(this.fauna.selectedId===a.id)this.drawMesh(this.selectionRing,
     multiply4(vp,translate(x,y+.05,z)),light,1,.90,[.78,.92,.42]);
   }
  }
  pickResource(clientX,clientY){
   const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
   const u=(clientX-r.left)/r.width,v=(clientY-r.top)/r.height;
   let best=null,distance=44;
   for(const resource of this.screenResources||[]){
    if(!resource.onScreen)continue;
    const d=Math.hypot((resource.u-u)*r.width,(resource.v-v)*r.height);
    if(d<distance){best=resource;distance=d;}
   }
   return best;
  }
  pickLife(clientX,clientY){
   const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
   const u=(clientX-r.left)/r.width,v=(clientY-r.top)/r.height;
   let found=null,nearest=48;
   for(const item of [...this.screenFurniture,...this.screenCamps]){
    if(!item.onScreen)continue;
    const d=Math.hypot((item.u-u)*r.width,(item.v-v)*r.height);
    if(d<nearest){nearest=d;found=item;}
   }
   return found;
  }
  pickBookshelf(clientX,clientY){
   const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
   const u=(clientX-r.left)/r.width,v=(clientY-r.top)/r.height;
   let hit=null,distance=58;
   for(const shelf of this.screenShelves){
    if(!shelf.onScreen)continue;
    const d=Math.hypot((shelf.u-u)*r.width,(shelf.v-v)*r.height);
    if(d<distance){distance=d;hit=shelf;}
   }
   return hit;
  }
  /** Guard tap selection uses the same view projection as enemy/resource picking. */
 pickGuard(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  const u=(clientX-rect.left)/rect.width,v=(clientY-rect.top)/rect.height;
  let selected=null,best=37;
  for(const guard of this.screenGuards||[]){
   if(!guard.onScreen)continue;
   const d=Math.hypot((guard.u-u)*rect.width,(guard.v-v)*rect.height);
   if(d<best){selected=guard;best=d;}
  }
  return selected;
 }
 pickDoor(clientX,clientY){
   const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
   const u=(clientX-r.left)/r.width,v=(clientY-r.top)/r.height;
   let best=null,distance=42;
   for(const d of this.screenDoors){
    if(!d.onScreen)continue;
    const gap=Math.hypot((d.u-u)*r.width,(d.v-v)*r.height);
    if(gap<distance){distance=gap;best=d;}
   }
   return best;
  }
  /** Pick any visible point on the orbital globe. Doesn't affect the actor. */
  /** Planet drag rotates the *view* across all latitudes and longitudes. */
  setOrbitLandingFocus(lat,lon){
   if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)return;
   const here=this.lastOrbitCenter||{lat,lon};
   this.orbitPan={lat:here.lat,lon:here.lon};
   this.orbitFocus={lat,lon:wrapLon(lon)};
  }
  panOrbit(dx,dy){
   if(![dx,dy].every(Number.isFinite))return;
   this.orbitFocus=null;
   if(!this.orbitPan)this.orbitPan={...(this.lastOrbitCenter||{lat:0,lon:0})};
   this.orbitPan.lat=clamp(this.orbitPan.lat+dy*.23,-89.5,89.5);
   this.orbitPan.lon=wrapLon(this.orbitPan.lon-dx*.25);
  }
  pickOrbit(clientX,clientY){
   if(!this.orbitVP)return null;
   const r=this.canvas.getBoundingClientRect();
   if(!r.width||!r.height)return null;
   const nx=((clientX-r.left)/r.width)*2-1;
   const ny=1-((clientY-r.top)/r.height)*2;
   return pickOrbitalGeo(this.orbitVP,nx,ny,this.R,this.orbitOffsetDeg);
  }
  pickGround(clientX,clientY){
   if(!this.pickVP||!this.groundPatchData)return null;
   const r=this.canvas.getBoundingClientRect();
   if(!r.width||!r.height)return null;
   const nx=((clientX-r.left)/r.width)*2-1,ny=1-((clientY-r.top)/r.height)*2;
   const hit=pickSurface(this.groundPatchData.vertices,this.groundPatchData.indices,this.pickVP,nx,ny);
   return hit?{x:hit[0]+this.cx,z:hit[2]+this.cz,elevationM:hit[1]}:null;
 }
 drawArticulated(vp,avatarTransform,s,light,dt=1/60,animator=this.animator,expression=this.expression,motion=this.sceneActions?.getAnimation()||{action:"idle",progress:0},tint=[1,1,1],actorId="player"){
   const face=expression.update(dt);
   const pose=animator.update(dt,{
      moving:s.moving,phase:s.totalDistanceM*2.7,
      speedMps:s.moving?(s.movementSpeed?.()||s.walkSpeed):0,
      jumpHeight:s.jumpY||0,action:motion.action,progress:motion.progress,variant:motion.variant||"overhead",
      emotion:expression.preset,faceDirection:face.gazeX*.27,hand:motion?.hand||this.actionHand?.[actorId]||"right",
      equipped:this.handEquipment?.[actorId]||{}
   });
   Object.assign(pose,expressionPoseValues(face));
   const wet=isAquaticAction(motion?.action);
   const splash=motion.action==="splash"&&this.marine?.entrySeconds>0;
   const pitch=splash ? .50+(1-this.marine.entrySeconds/this.marine.entryDuration)*.8 :
    wet?swimmingPresentation(s.travelMode,s.moving,0,this.marine?.depthM||0,this.marineClock,this.marine?.swimStyle,this.marine?.seabedWalking).pitch:0;
   const rigRoot=wet?matrixMultiply(avatarTransform,matrixMultiply(rotateY(s.yaw||0),rotX(pitch))):avatarTransform;
   const joints=jointTransformsV2(pose,wet?0:s.yaw);
   for(const {mesh,part} of this.rigParts){
     let m=matrixMultiply(rigRoot,joints[part.pivot]);
     if(part.faceKind==="lid"){
       const openScale=Math.max(.015,Math.min(1,face.blink));
       m=matrixMultiply(m,[1,0,0,0,0,openScale,0,0,0,0,1,0,0,0,0,1]);
     }else if(part.faceKind==="leftBrow"||part.faceKind==="rightBrow"){
       const angle=face.brow*(part.faceKind==="leftBrow"?1:-1);
       m=matrixMultiply(m,rotZ(angle));
     }else if(part.faceKind==="mouth"){
       const x=Math.max(.5,Math.min(1.4,face.mouthWidth));
       m=matrixMultiply(m,[x,0,0,0,0,1,0,0,0,0,1,0,0,face.mouthHeight,0,1]);
     }
     this.drawMesh(mesh,multiply4(vp,m),light,1,.72,tint);
   }
   if(wet)return; // Hands are paddling, not swinging handheld weapons underwater.
   const equipment=this.handEquipment?.[actorId]||{};
   const activeHand=motion?.hand||this.actionHand?.[actorId]||"right";
    const paired=["spear","greatsword"].includes(equipment.right)&&equipment.left===equipment.right;
   for(const hand of ["right","left"]){
    // The other hand must be free to place the arrow and draw the bowstring.
    if(paired&&hand==="left")continue;
     if(motion?.action==="bow"&&hand!==activeHand)continue;
    const kind=hand===activeHand&&pose.tool?pose.tool:equipment[hand];
    if(!this.tools[kind])continue;
    const wrist=joints[hand+"Wrist"];if(!wrist)continue;
    const attached=matrixMultiply(avatarTransform,wrist);
    // Hand position follows the animation, but the bow stays upright.
    const held=kind==="bow"?
      uprightBowTransform(attached,matrixMultiply(avatarTransform,rotateY(s.yaw||0))):
      matrixMultiply(attached,heldItemTransform(kind));
    if(kind==="bow")this.drawBow(vp,held,light,hand===activeHand?motion:null,tint);
    else this.drawMesh(this.tools[kind],multiply4(vp,held),light,1,.68,tint);
    if(kind==="bow"&&hand===activeHand&&motion?.action==="bow")
      this.drawFlyingArrow(vp,matrixMultiply(avatarTransform,rotateY(s.yaw||0)),light,motion.progress,tint,hand);
   }
 }
 drawBow(vp,held,light,motion=null,tint=[1,1,1]){
   const tension=motion?.action==="bow"?bowDrawState(motion.progress).tension:0;
   this.drawMesh(this.tools.bow,multiply4(vp,held),light,1,.68,tint);
   this.drawMesh(this.bowStrings[Math.round(tension*8)],multiply4(vp,held),light,1,.80,tint);
 }
 drawFlyingArrow(vp,actorFacing,light,progress=0,tint=[1,1,1],hand="right"){
   // Wrist rotations may point vertically when aiming; launch along the actor's +Z.
   // The real flight mesh takes over at release; avoid showing two arrows.
  if(progress>=.81||!bowDrawState(progress).visible)return;
   this.drawMesh(this.tools.arrow,multiply4(vp,projectileTransform(actorFacing,progress,hand)),light,1,.88,tint);
 }
 drawArticulatedEnemy(vp,light,base,enemy){
  const meshes=this.animatedEnemies[enemy.type];
  if(!meshes)return;
  const pose=enemyMotion(enemy),scale=Math.max(.75,(enemy.height||2.10)/2.15);
  const tint=pose.state==="hit"?[1,.48,.48]:pose.state==="death"?[.56,.53,.50]:[1,1,1];
  const scaled=[scale,0,0,0,0,scale,0,0,0,0,scale,0,0,0,0,1];
  // Fall forward around the feet, then leave a prone body on the ground.
  const root=multiply4(multiply4(multiply4(base,rotateY(enemy.yaw)),rotX(pose.rootFall)),scaled);
  const hip=multiply4(root,translate(0,.84+pose.rootBob,0));
  const torso=multiply4(hip,multiply4(translate(0,.36,0),
   multiply4(rotX(pose.bodyX),multiply4(rotateY(pose.bodyY),rotZ(pose.bodyZ)))));
  const draw=(name,transform)=>{
   const mesh=meshes[name];if(mesh)this.drawMesh(mesh,multiply4(vp,transform),light,pose.opacity,.77,tint);
  };
  draw("torso",torso);
  const head=multiply4(torso,multiply4(translate(0,.48,0),rotX(pose.headX)));
  draw("head",head);
  const width=enemy.type==="orc"?.56:enemy.type==="skeleton"?.32:.43;
  for(const side of ["left","right"]){
   const sign=side==="left"?-1:1;
   const shoulder=multiply4(torso,multiply4(translate(sign*width,.25,0),
    multiply4(rotZ(pose[side+"ArmZ"]),rotX(pose[side+"ArmX"]))));
   draw(side+"Upper",shoulder);
   const elbow=multiply4(shoulder,multiply4(translate(0,-.34,0),rotX(pose[side+"ElbowX"])));
   draw(side+"Lower",elbow);
   const wrist=multiply4(elbow,translate(0,-.30,0));
   draw(side==="right"?"weapon":"shield",wrist);
   const thigh=multiply4(hip,multiply4(translate(sign*.22,-.04,0),rotX(pose[side+"LegX"])));
   draw(side+"Thigh",thigh);
   const shin=multiply4(thigh,multiply4(translate(0,-.40,0),rotX(pose[side+"KneeX"])));
   draw(side+"Shin",shin);
  }
 }
 drawPhysicalArrows(vp,light){
  this.screenArrows=[];this.screenTargets=[];
  if(!this.arrowWorld)return;
  for(const target of this.arrowWorld.targets){
   const model=multiply4(translate(target.x-this.cx,target.y,target.z-this.cz),rotateY(target.yaw));
   this.drawMesh(this.practiceTargetMesh,multiply4(vp,model),light,1,.86);
   const p=projectScreen(vp,[target.x-this.cx,target.y+1.6,target.z-this.cz]);
   if(p)this.screenTargets.push({...p,...target});
  }
  for(const shot of [...this.arrowWorld.flying,...this.arrowWorld.embedded]){
   const moving=Object.hasOwn(shot,"vx"),dir=moving?{x:shot.vx,y:shot.vy,z:shot.vz}:
    {x:shot.dx,y:shot.dy,z:shot.dz};
   const len=Math.hypot(dir.x,dir.y,dir.z)||1;
   const yaw=Math.atan2(dir.x,dir.z),pitch=Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
   const x=shot.x-this.cx-dir.x/len*.54;
   const y=shot.y-dir.y/len*.54;
   const z=shot.z-this.cz-dir.z/len*.54;
   const model=multiply4(translate(x,y,z),multiply4(rotateY(yaw),rotX(-pitch)));
   this.drawMesh(this.typedArrows[shot.arrowType]||this.tools.arrow,multiply4(vp,model),light,1,.96);
   if(!moving){
    const p=projectScreen(vp,[shot.x-this.cx,shot.y,shot.z-this.cz]);
    if(p)this.screenArrows.push({...p,...shot});
   }
  }
 }
 /** Render patrols and the physical spawn/return post in the active jurisdiction.
  * Shared meshes are built once, not created per guard or per animation frame. */
 drawLawGuards(vp,light,s,radius){
  this.screenGuards=[];
  const post=GUARD_POSTS[this.settlementId],garrison=this.law?.district(this.settlementId);
  if(!post||!garrison||this.monitorStory?.version===2&&this.monitorStory.stage!=="done")return;
  const gx=post.x-this.cx,gz=post.z-this.cz;
  const getY=(x,z)=>{
   if(this.groundPatchData&&Math.abs(x-this.cx)<radius&&Math.abs(z-this.cz)<radius)
    return patchSceneryHeight(this.groundPatchData,x-this.cx,z-this.cz);
   const at=geoOffset(s.origin.lat,s.origin.lon,x,z,this.planet.radiusM);
   return Math.max(0,terrainSurface(this.terrain,at.lat,at.lon).elevationM);
  };
  // A visible station sentry speaks warnings even before any arrest warrant.
  // Keep them on-screen for the "それでいい" acknowledgement after leaving the rails.
  const security=this.railwaySecurity;
  const showSentry=security?.state==="warned"||
   (security?.sentryUntil>security?.elapsed);
  const officer=security?.guard||(showSentry?security?.sentry:null);
  if(officer&&officer.stationId===this.settlementId&&
     Math.hypot(officer.x-s.x,officer.z-s.z)<135){
   const y=getY(officer.x,officer.z);
   if(!security.guard){
    const mesh=this.lawGuardMeshes.guard.calm[0];
    this.drawMesh(mesh,multiply4(vp,multiply4(
     translate(officer.x-this.cx,y,officer.z-this.cz),rotateY(Math.PI))),light,1,.85);
   }
   const screen=projectScreen(vp,[officer.x-this.cx,y+1.85,officer.z-this.cz]);
   if(screen?.onScreen)this.screenGuards.push({...screen,id:"railway-security:"+this.settlementId,
    x:officer.x,z:officer.z,hp:officer.hp??100,name:"鉄道保安員",kind:"railsecurity"});
  }
  if(Math.abs(gx)<radius&&Math.abs(gz)<radius){
   const mesh=this.lawPostMeshes[garrison.owner==="player"?"player":"crown"];
   this.drawMesh(mesh,multiply4(vp,translate(gx,getY(post.x,post.z),gz)),light,1,.74);
  }
  for(const guard of garrison.deployed){
   if(guard.hp<=0||Math.hypot(guard.x-s.x,guard.z-s.z)>radius)continue;
   const groundY=getY(guard.x,guard.z);
   const hostile=guard.mode==="defend"||(garrison.hostile&&(guard.mode==="attack"||guard.mode==="chase"));
   const phases=this.lawGuardMeshes[guard.kind]||this.lawGuardMeshes.guard;
   const frame=((Math.floor(guard.walkPhase||0)%4)+4)%4;
   const mesh=(hostile?phases.fighting:phases.calm)[frame];
   const model=multiply4(translate(guard.x-this.cx,groundY,guard.z-this.cz),rotateY(guard.yaw||0));
   this.drawMesh(mesh,multiply4(vp,model),light,1,.82);
   if(Math.hypot(guard.x-s.x,guard.z-s.z)>135)continue;
   const screen=projectScreen(vp,[guard.x-this.cx,groundY+1.8,guard.z-this.cz]);
   if(screen?.onScreen)this.screenGuards.push({...screen,id:guard.id,x:guard.x,z:guard.z,
     name:guard.kind==="knight"?"騎士":"衛兵",kind:guard.kind,
     hp:guard.hp,factionId:this.settlementId});
  }
 }
 drawTestEnemies(vp,light,s,radius){
  this.screenEnemies=[];
  if(!this.battle)return;
  for(const enemy of this.battle.enemies){
   if(enemy.hp<=0&&(enemy.deathTime||0)>5)continue;
   if(Math.abs(enemy.x-s.x)>radius||Math.abs(enemy.z-s.z)>radius)continue;
   const geo=geoOffset(s.origin.lat,s.origin.lon,enemy.x,enemy.z,this.planet.radiusM);
   const height=Math.max(0,terrainSurface(this.terrain,geo.lat,geo.lon).elevationM);
   const bob=enemy.type==="slime"&&enemy.hp>0?Math.abs(Math.sin(enemy.walkPhase||0))*.025:0;
   const base=multiply4(translate(enemy.x-this.cx,height+bob,enemy.z-this.cz),rotZ((enemy.mechStagger??0)*Math.sin((enemy.mechStagger??0)*19)*.22));
   if(enemy.hp>0){
    const screen=projectScreen(vp,[enemy.x-this.cx,height+(enemy.height||1.8)*.67,enemy.z-this.cz]);
    if(screen){this.screenEnemies.push({...screen,id:enemy.id,name:enemy.name,hp:enemy.hp});if(this.playerPortableAimActive)(this.playerPortableScreenContacts??=[]).push({...screen,id:"conquest:"+enemy.id});}
    if(enemy.id===this.combatTargetId||this.playerPortableTargetId==="conquest:"+enemy.id){
     this.drawMesh(this.selectionRing,multiply4(vp,translate(enemy.x-this.cx,height+.04,enemy.z-this.cz)),light,1,.96,[1,.68,.25]);
    }
   }
   if(enemy.type==="mech"&&enemy.hp>0)this.drawHostileMech(vp,base,{...enemy,yaw:Math.PI-enemy.yaw,gaitPhase:(enemy.walkPhase??0)*.46,gaitBlend:enemy.anim==="walk"?1:0,gaitForward:1,actionTime:enemy.anim==="attack"&&enemy.animTime>.45&&enemy.animTime<.68?.2:0});
   else if(enemy.type==="mech")continue;
   else if(this.animatedEnemies[enemy.type])
    this.drawArticulatedEnemy(vp,light,base,enemy);
   else if(enemy.hp>0)
    this.drawMesh(this.enemyMeshes[enemy.type],multiply4(vp,multiply4(base,rotateY(enemy.yaw))),light,1,.75,
     enemy.anim==="hit"?[1,.52,.52]:[1,1,1]);
   if(enemy.hp<=0)continue;
   const ratio=enemy.hp/enemy.maxHp,head=enemy.height||2.1;
   const hpAt=multiply4(base,translate(0,head,0));
   this.drawMesh(this.enemyHealthTrack,multiply4(vp,hpAt),light,1,1);
   const scale=[ratio,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
   const fill=multiply4(hpAt,multiply4(translate(-.49*(1-ratio),0,.013),scale));
   this.drawMesh(this.enemyHealthFill,multiply4(vp,fill),light,1,1);
  }
 }
 drawBuildings(vp,light,s,radius,dt=1/60){
   if(!this.sceneActions)return;
   this.screenDoors=[];this.screenShelves=[];
   for(const hut of this.sceneActions.structures){
     const offset=geoLocal(s.origin.lat,s.origin.lon,hut.lat,hut.lon,this.planet.radiusM);
     const bx=offset.eastM,bz=offset.northM;
     if(Math.abs(bx-s.x)>radius||Math.abs(bz-s.z)>radius)continue;
     const model=translate(bx-this.cx,hut.height,bz-this.cz);
     const mvp=multiply4(vp,model);
     this.drawMesh(this.buildingMeshes.base,mvp,light,1,.64);
     if(hut.progress>=.3)this.drawMesh(this.buildingMeshes.walls,mvp,light,1,.64);
     if(hut.progress>=.75&&hut.id!==this.interiorBuildingId)this.drawMesh(this.buildingMeshes.roof,mvp,light,1,.64);
     if(hut.progress>=.92)this.drawMesh(this.buildingMeshes.details,mvp,light,1,.64);
     if(hut.progress>=1){
      this.drawMesh(this.roomMeshes.floor,mvp,light,1,.72);
      if(!this.sceneLife&&(hut.doorOpen||hut.id===this.interiorBuildingId)){
        this.drawMesh(this.roomMeshes.furniture,mvp,light,1,.73);
        this.drawMesh(this.roomMeshes.bookshelf,mvp,light,1,.78);
        if(hut.id===this.interiorBuildingId){
         const target=projectScreen(vp,[bx-this.cx+.28,hut.height+1.6,bz-this.cz-1.61]);
         if(target)this.screenShelves.push({...target,id:hut.id});
        }
       }
      const target=hut.doorOpen?1.4:0,prev=this.doorAngles.get(hut.id)??0;
      const angle=prev+(target-prev)*Math.min(1,Math.max(0,dt)*5.5);
      this.doorAngles.set(hut.id,angle);
      const hinge=translate(bx-this.cx-.69,hut.height,bz-this.cz+2.59);
      this.drawMesh(this.roomMeshes.door,multiply4(vp,multiply4(hinge,rotateY(-angle))),light,1,.68);
      const point=projectScreen(vp,[bx-this.cx,hut.height+1.48,bz-this.cz+2.68]);
      if(point)this.screenDoors.push({...point,id:hut.id});
     }
   }
 }
 clearFrontierGlb(sex){
  this.animatedGlb[sex]?.destroy();
  for(const mesh of this.glbMeshes[sex]||[])mesh.destroy();
  delete this.animatedGlb[sex];delete this.glbMeshes[sex];delete this.glbStatuses[sex];
 }
 setFrontierGlb(sex,data,source=null){
  if(!["male","female"].includes(sex)||!data?.chunks?.length)throw Error("Invalid GLB avatar");
  let animated=null,reason="";
  if(source){
   try{animated=new SkinnedFrontierAsset(this.gl,source);}
   catch(error){reason=String(error.message||error);console.warn("Animated GLB fallback:",error);}
  }
  const list=[];
  if(!animated){
   try{for(const chunk of data.chunks)list.push(new Mesh(this.gl,chunk));}
   catch(error){for(const mesh of list)mesh.destroy();throw error;}
  }
  this.animatedGlb[sex]?.destroy();
  for(const mesh of this.glbMeshes[sex]||[])mesh.destroy();
  this.animatedGlb[sex]=animated;
  this.glbMeshes[sex]=list;
  this.glbStatuses[sex]=animated?{animated:true,triangles:animated.triangles,clips:animated.rig.clips.map(c=>c.name)}:
   {animated:false,triangles:data.triangles,reason};
  return animated?.meshes.length||list.length;
 }
 triggerSocial(from,to,kind="talk"){
  const action=kind==="gift"?"gift":"talk";
  for(const id of [from,to])if(["player","scout","artisan"].includes(id))this.socialAnimations.set(id,{kind:action,remaining:2.1});
 }
 drawSkinnedHandEquipment(rig,id,vp,characterTransform,light,motion={}){
   const pose=rig.instances?.get(id)?.previous;
   if(!pose||!rig.rig?.nodes?.length)return;
   const info=rig.rig,gear=this.handEquipment?.[id]||{};
   const x=info.scale*(rig.instances.get(id)?.avatarScale||1),c=info.center;
   const normalize=[
    x,0,0,0,0,x,0,0,0,0,x,0,
    -c[0]*x,-c[1]*x,-c[2]*x,1
   ];
   const activeHand=motion?.hand||this.actionHand?.[id]||"right";
    const paired=["spear","greatsword"].includes(gear.right)&&gear.left===gear.right;
   for(const hand of ["right","left"]){
    if(paired&&hand==="left")continue;
     if(motion?.action==="bow"&&hand!==activeHand)continue;
    const item=motion?.action==="mine"&&hand===activeHand?"pickaxe":gear[hand],mesh=this.tools[item];
    if(!mesh)continue;
    const right=hand==="right";
    const joint=info.jointsByName?.get(right?"Hand_R":"Hand_L")??info.nodes.findIndex(n=>{
     const name=(n.name||"").toLowerCase().replace(/[^a-z0-9]/g,"");
     return right?/(righthand|rightwrist|handright|bip.*rhand|handr$)/.test(name):
       /(lefthand|leftwrist|handleft|bip.*lhand|handl$)/.test(name);
    });
    if(joint<0||!pose.world[joint])continue;
    const attach=multiply4(characterTransform,multiply4(normalize,pose.world[joint]));
    const held=item==="bow"?uprightBowTransform(attach,characterTransform):
      multiply4(attach,heldItemTransform(item));
    if(item==="bow")this.drawBow(vp,held,light,hand===activeHand?motion:null);
    else this.drawMesh(mesh,multiply4(vp,held),light,1,.68);
    if(item==="bow"&&hand===activeHand&&motion?.action==="bow")
      this.drawFlyingArrow(vp,characterTransform,light,motion.progress,[1,1,1],hand);
   }
 }
 henshinScene(){
  this.henshinMeshes??=new HenshinSceneRenderer(this,geometry=>new Mesh(this.gl,geometry));
  return this.henshinMeshes;
 }
 drawHenshinAvatar(vp,transform,unit={}){
  if(!this.henshin?.enabled)return false;
  this.henshinScene().avatar(vp,transform,this.henshin,{moving:Boolean(unit.moving),phase:(unit.totalDistanceM||0)*2.7});
  return this.henshin.transformed;
 }
 drawHenshinXR(xr){
  if(!this.henshin?.enabled||!["vr","mr-henshin"].includes(xr?.mode))return;
  const gl=this.gl;gl.useProgram(this.program);
  gl.uniform1f(this.uXROcclusionEnabled,0);gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  this.henshinScene().room(xr,this.henshin);
 }
 drawPocketCrew(id,vp,transform,light,o){
  const style=o.animalIndex??crewStyle(id),key="pocket-"+style;
  if(!this.shipCrewFallbacks.has(key+"head")){
   for(const [name,data] of Object.entries(pocketMeshes(style)))
    this.shipCrewFallbacks.set(key+name,new Mesh(this.gl,data));
  }
  const t=performance.now()/1000+style*.83+id.length*.31;
  const sit=Number.isFinite(o.shipSeatTop)||["Seated","sit"].includes(o.motion);
  const sleeping=o.motion==="sleep",walk=!sit&&o.moving?Math.sin(t*10):0;
  const move=o.gesture?.motion||o.reaction?.motion||o.motion;
  const wave=["salute","wave","thumbsUp","doubleThumbs"].includes(move);
  const work=move==="crew_hologram"||move?.startsWith("crew_")||move==="mine";
  const base=sit?(o.shipSeatTop??.5)+.28:.595+Math.abs(walk)*.038;
  const mm=multiply4,root=mm(vp,transform);
  const body=sleeping?mm(root,mm(translate(0,.32,0),rotX(-Math.PI/2))):
    mm(root,translate(0,base+.009*Math.sin(t*2.4),0));
  const draw=(part,m)=>this.drawMesh(this.shipCrewFallbacks.get(key+part),m,light,1,.76);
  const tilt=sleeping?.42:move==="formalBow"?.32:o.talking?.07*Math.sin(t*8):-.025*Math.sin(t*2);
  const head=mm(body,mm(translate(0,.555,.018),mm(rotateY(o.lookAt?.yaw||0),rotX(tilt-(o.lookAt?.pitch||0)))));
  draw("body",body);
  draw("head",head);
  draw(sleeping||t%4.17<.145?"blink":"eyes",head);
  draw(o.talking&&Math.sin(t*16)>-.25?"talk":"smile",head);
  for(const side of [-1,1]){
   const reaching=work||move==="hug"||side===-1&&["handshake","handhold"].includes(move);
   const arm=wave&&side===-1?-2.54+.26*Math.sin(t*10):reaching?-1.42+.19*Math.sin(t*5+side):side*walk*.62-.12;
   draw("arm",mm(body,mm(translate(side*.235,.115,.025),rotX(arm))));
   draw("leg",mm(body,mm(translate(side*.108,-.194,sit?.074:0),rotX(sit?-1.16:-side*walk*.69))));
  }
  return true;
 }
 drawAvatarV10(id,vp,transform,light,dt,options={}) {
  if(!this.xrView&&(id==="player"||id==="monitor-port-player"||id==="buggy-seat:player")){
   const animalIndex=animalStyle(this.playerAnimal);
   if(animalIndex>=0)return this.drawPocketCrew(id,vp,transform,light,{...options,animalIndex});
  }
  if(this.pocketCrew&&!this.xrView&&typeof id==="string"&&id!=="player"&&options.motion!=="crew_sword"){
   const crewId=id.startsWith("buggy-seat:")?id.slice(11):
    id==="monitor-ground-guide"||id==="monitor-port-guide"?"navigator":
    id.startsWith("hull-tech-")?"engineer":id;
   if(SHIP_CREW.some(m=>m.id===crewId))return this.drawPocketCrew(crewId,vp,transform,light,options);
  }
  const savedFit=options.fitOverride||this.avatarV10[id];
  const fit=options.spaceSuit&&savedFit?{...savedFit,outfit:"space",appearance:{...savedFit.appearance,outfit:"space"}}:savedFit;
  if(!fit||fit.model==="classic")return null;
  const asset=this.avatarV10Assets.get(fit.model);
  if(!asset){this.avatarV10Assets.prefetch(fit.model);return null;}
  try{
   asset.draw(vp,transform,light,id,dt,{...options,fit,
    viseme:this.shipVoiceSpeakerId===id?this.shipViseme:null,
    watchHand:id==="player"?this.watchRuntime?.hand:"left",watchDisplay:this.watchRuntime?.currentDisplay,
    hideWatch:id==="player"&&(!!this.xrView||this.watchRuntime?.equipped===false)});
   return asset;
  }catch(error){
   // A model/shader failure must not make the navigator or other crew vanish.
   this.avatarDrawWarnings??=new Set();
   if(!this.avatarDrawWarnings.has(fit.model)){
    this.avatarDrawWarnings.add(fit.model);
    console.warn("Ship avatar draw failed, using crew stand-in:",fit.model,error);
   }
   return null;
  }finally{this.gl.useProgram(this.program);}
 }
 /** Render the same edited V10 crew models in the exterior cockpit panes.
  * When models cannot load, the external window retains its seated stand-ins.
  */
 drawShipTurret(vp,mount,light=[.8,.9,1]){
  if(!mount.enabled)return;
  const parts=this.shipTurretMeshes[mount.weapon]||this.shipTurretMeshes.pulse;
  if(!mount.ventral&&paired(mount)){
   const idle={pitch:0,yaw:0,flash:0,recoil:0,shotAt:undefined,aligned:false};
   this.drawShipTurret(vp,{...underside(mount),...(mount.lower||idle)},light);
   if(mount.lower)mount={...mount,...idle};
  }
  let base=multiply4(vp,translate(mount.x,mount.y,mount.z));
  if(riser(mount)){
   const h=riser(mount);
   this.drawMesh(this.ownerPrimitiveMeshes.cylinder,multiply4(base,multiply4(translate(0,-.5,0),scale3(1.6,h,1.6))),light,1,.8,[.31,.42,.51]);
   base=multiply4(base,translate(0,h,0));
  }
  if(mount.ventral){
   base=multiply4(base,scale3(1,-1,1));
   mount={...mount,pitch:-mount.pitch};
  }
  const yaw=multiply4(base,rotateY(mount.yaw||0));
  const effect=turretShotVisual(mount);
  const axis=multiply4(yaw,multiply4(translate(0,TURRET_TRUNNION_Y,0),rotX(mount.pitch||0)));
  const pitch=multiply4(axis,translate(0,0,mount.weapon==="missile"?0:effect.recoil));
  this.drawMesh(parts.base,base,light,1,.9);
  this.drawMesh(parts.housing,yaw,light,1,.9);
  this.drawMesh(parts.emitter,pitch,light,1,.9);
  this.drawMesh(parts.indicator,yaw,light,1,mount.aligned?1:.62);
  if(effect.flash>0||effect.smoke>0){
   const primitive=this.ownerPrimitiveMeshes.sphere,muzzles=mount.weapon==="missile"?[0]:["ciws","machinegun"].includes(mount.weapon)?[0]:[-.39,.39],z=mount.weapon==="missile"?-1.88:mount.weapon==="machinegun"?-1.95:-2.65;
   const draw=(x,y,mz,w,h,d,alpha,color)=>this.drawMesh(primitive,multiply4(pitch,multiply4(translate(x,y,mz),scale3(w,h,d))),[1,1,1],alpha,1,color);
   for(const x of muzzles){
    if(effect.flash>0){const a=effect.flash;draw(x,0,z-.25,.50*a+.18,.50*a+.18,.90*a+.20,.96,[1,.68,.17]);draw(x,0,z-.50,.24,.24,1.1*a+.35,.95,[1,.96,.76]);}
    if(effect.smoke>0){const a=effect.smoke;draw(x,.16+effect.age*.48,z-.34-effect.age*2.2,.24+effect.age,.24+effect.age,.38+effect.age*1.1,a*.34,[.55,.61,.65]);}
   }
  }
 }
 drawDeckFlights(vp,combat,scene,transform=p=>p,project=false){
  const flights=combat?.turretFlights;if(!flights)return;
  const dot=(p,r,color,alpha=1,kind)=>{
   const local=transform(p),screen=projectScreen(vp,local);
   const radius=Math.max(r,screen?.depth?screen.depth*.002:0);
   this.drawMesh(this.shipPlanetSphere,multiply4(vp,multiply4(translate(...local),scale3(radius,radius,radius))),[1,1,1],alpha,1,color);
   if(project&&screen?.onScreen&&["shell","muzzle","impact"].includes(kind))this.shipDeckShotMarkers.push({...screen,kind,alpha});
  };
  for(const shot of flights.shots.filter(s=>s.scene===scene)){
   for(const d of deckFlightVisuals(shot))dot(d.position,d.radius,d.color,d.alpha,d.kind);
  }
  for(const e of flights.impacts.filter(e=>e.scene===scene)){
   const alpha=e.remaining/e.duration,age=1-alpha;
   if(e.kind==="range"){dot(e.position,.48+age*.25,[1,.85,.42],alpha*.65,"impact");continue;}
   dot(e.position,.65+age*2.7,[1,.52,.16],alpha*.72);
   dot(e.position,.35+age*.95,[1,.93,.61],alpha,"impact");
   for(let k=0;k<7;k++){const a=k*2.4;const q=e.position.map((n,i)=>n+(i===0?Math.cos(a):i===2?Math.sin(a):.3+Math.abs(Math.cos(a)))*age*2.2);dot(q,.22+age*.4,[.72,.65,.52],alpha*.48);}
  }
 }
 drawDeckMechs(vp,ops,y,status){
  const light=[.8,.9,1];
  const roof=status?.roofProtection,t=roof?.travel??Number(roofShieldClosed(status?.status??status));
  const seal=t*t*(3-2*t),hot=Math.max(0,Math.min(1,((roof?.temperature??20)-180)/550));
  const orbital=["origin-orbit","orbit","cruise","flyby","approach"].includes(status?.status);
  const padSeal=i=>Math.max(seal,ops?.padSeals?.[i]??Number(orbital));
  for(const [i,{pivot,x}] of roofLeaves.entries()){
   const travel=x===ROOF_RAMP.x?seal:padSeal(i>>1);
   if(travel<=.001)continue;
   const model=multiply4(translate(pivot*(1-travel),y,0),scale3(travel,1,1));
   this.drawMesh(this.roofShieldMeshes[i],multiply4(vp,model),light,1,.76,[1+hot,1-.48*hot,1-.77*hot]);
  }
  if(this.monitorStory?.inspection?.launch>0&&!this.monitorStory.inspection.done&&this.monitorStory.scar?.bodyId===this.planet.id)return;
  for(const [i,pad] of SECURITY_HANGAR_PADS.entries()){
   if(i<(ops?.storyM01Deployed??0)||padSeal(i)>=.999)continue;
   this.drawHostileMech(vp,translate(pad.x,y+.09,pad.z),{yaw:0,security:true,utility:i===1&&!orbital});
  }
 }
 drawRoofSensors(vp,ops,external=true,elapsed=0,status="landed"){
  const y=ROOF_DECK_Y+(external?2:0),light=[.8,.9,1];
  this.drawDeckMechs(vp,ops,y,status);
  for(const m of [RADAR_MOUNT,OPTICAL_MOUNT]){
   const part=ops?.modules?.[m.id];if(part?.installed===false)continue;
   const online=part?.integrity!==0,base=multiply4(vp,translate(m.x,y,m.z)),draw=(shape,transform,color)=>this.drawMesh(this.ownerPrimitiveMeshes[shape],multiply4(base,transform),light,1,.90,color);
   const component=(shape,x,h,z,w,hh,d,color)=>draw(shape,multiply4(translate(x,h,z),scale3(w,hh,d)),color);
   component("cylinder",0,.12,0,1.24,.24,1.24,[.24,.35,.42]);component("cylinder",0,.55,0,.38,.78,.38,[.40,.49,.55]);
   const selected=ops?.turrets?.[ops.selected],yaw=online?(m.id==="radar"?elapsed*1.45:selected?.yaw||0):0;
   if(m.id==="radar"){
    // A rotating radar dish and illuminated receiver on the roof.
    const spin=multiply4(rotateY(yaw),translate(0,1.11,-.08));
    draw("sphere",multiply4(spin,multiply4(rotX(-.38),scale3(1.38,.84,.22))),[.40,.60,.67]);
    draw("cylinder",multiply4(spin,multiply4(translate(0,0,-.30),multiply4(rotX(Math.PI/2),scale3(.13,.42,.13)))),[.62,.72,.75]);
    draw("sphere",multiply4(spin,multiply4(translate(0,0,-.55),scale3(.13,.13,.13))),online?[.18,1,.76]:[.62,.15,.10]);
   }else{
    const spin=multiply4(translate(0,1.04,0),multiply4(rotateY(yaw),rotX(online?selected?.pitch||0:0)));
    draw("sphere",multiply4(spin,scale3(.74,.65,.74)),[.39,.49,.55]);
    draw("cylinder",multiply4(spin,multiply4(translate(0,0,-.36),multiply4(rotX(Math.PI/2),scale3(.42,.22,.42)))),[.13,.23,.28]);
    draw("cylinder",multiply4(spin,multiply4(translate(0,0,-.49),multiply4(rotX(Math.PI/2),scale3(.30,.035,.30)))),online?[.15,.73,1]:[.65,.16,.10]);
   }
  }
 }
 drawCockpitRadar(vp,v){
  const m=this.shipCombat;if(!m||v.radarHologram===false||v.isCrewTest)return;
  // True 3D sphere in front of the pilot, below the forward eye line.
  const center=multiply4(vp,translate(0,.88,PILOT_SEAT_Z-1.18)),range=normalizeRadarRange(v.radarRange);
  const online=m.sensorReady("radar",v),lock=m.lockSensorsReady(v),contacts=m.radarContacts(v,range);
  const color=online?[.54,1,1]:[.95,.30,.24];
  this.drawMesh(this.shipRadarGrid,center,[1,1,1],1,1,color);
  // Miniature uses the very same exterior hull geometry as the chase view.
  const mini=multiply4(scale3(.0027,.0027,.0027),translate(0,-4,-5));
  this.drawMesh(this.shipGearUpMesh,multiply4(center,mini),[1,1,1],1,1,[.35,.94,1]);
  if(online){
   const sweep=m.radarAngle||0;
   const marker=multiply4(translate(-Math.sin(sweep)*RADAR_RADIUS,0,-Math.cos(sweep)*RADAR_RADIUS),scale3(.012,.012,.012));
   this.drawMesh(this.shipContactGem,multiply4(center,marker),[1,1,1],1,1,[.62,1,.91]);
   for(const c of contacts){
    const tint=SENSOR_COLORS[c.locked?"locked":c.faction]||SENSOR_COLORS.neutral;
    const size=c.locked?.020:.013;
    this.drawMesh(this.shipContactGem,multiply4(center,multiply4(translate(...c.point),scale3(size,size,size))),[1,1,1],1,1,tint);
   }
  }
  const key=[range,contacts.length,online,lock,m.sensorReady("optical",v),v.isGrounded?.(),m.groundRadar?.active].join("/");
  if(key!==this.shipRadarKey){
   this.shipRadarReadout?.destroy();const b=builder();
   holoLetters(b,online?(m.groundRadar?.active?"GROUND ALERT ":v.isGrounded?.()?"GROUND ":"RADAR ")+String(contacts.length):"RADAR OFF",0,-.34,.16,{size:.0058,color:online?[.6,1,1]:[1,.35,.24]});
   holoLetters(b,String(range)+"M "+(lock?"LOCK":"OFF"),0,-.38,.16,{size:.0055,color:lock?[.6,1,.8]:[1,.46,.32]});
   this.shipRadarReadout=new Mesh(this.gl,b);this.shipRadarKey=key;
  }
  if(this.shipRadarReadout)this.drawMesh(this.shipRadarReadout,center,[1,1,1],1,1);
 }
 drawRoofBarrier(vp,ops,external=true){
  if(ops?.modules?.barrier?.installed===false)return;
  const y=ROOF_DECK_Y+(external?2:0),p=BARRIER_MOUNT,light=[.8,.9,1],core=ops?.barrierOn===false||ops?.modules?.barrier?.integrity===0?[.30,.36,.40]:[.10,.85,.92];
  const draw=(shape,dy,w,h,d,col)=>this.drawMesh(this.ownerPrimitiveMeshes[shape],multiply4(vp,multiply4(translate(p.x,y+dy,p.z),scale3(w,h,d))),light,1,.90,col);
  draw("cylinder",.14,2.02,.28,2.02,[.30,.40,.48]);draw("cylinder",.57,1.56,.6,1.56,[.15,.22,.28]);draw("cylinder",.99,1.22,.26,1.22,core);
  for(const sign of [-1,1])this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(vp,multiply4(translate(p.x+sign*.66,y+.78,p.z),scale3(.20,.80,.72))),light,1,.86,[.56,.65,.72]);
 }
 drawShipWindowCrew(vp,hull,light,dt){
  const exterior=multiply4(vp,hull),cabin=multiply4(exterior,translate(0,2,0));
  const person=this.shipVoyage?.interior;
  this.drawMesh(this.shipUnifiedMeshes[this.shipVoyage?.hatchOpen?1:0],cabin,light,1,.83);
  if(person?.greetings)this.drawShipAvatars(cabin,person,dt,true,true);
  this.drawCanopy(exterior,light);
 }
 drawCanopy(exterior,light){
  const gl=this.gl,blend=gl.isEnabled(gl.BLEND);
  this.drawMesh(this.shipCrewWindowFrame,exterior,light,1,.8);
  gl.uniform1f(this.uHull,6);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  this.drawMesh(this.shipCrewWindow,exterior,light);
  gl.depthMask(true);if(!blend)gl.disable(gl.BLEND);gl.uniform1f(this.uHull,0);
 }
 // Driver is rendered only in the desktop/mobile third-person view.
 drawMiningCrewDriver(vp,p,light,dt,cx=0,cz=0,time=0){
  const root=multiply4(translate(p.x-cx,p.y,p.z-cz),rotateY(-p.yaw));
  const seat=multiply4(root,multiply4(translate(.38,0,-.86),rotateY(Math.PI)));
  const gesture={motion:"crew_engine",time};
  if(!this.drawAvatarV10("engineer",vp,seat,light,dt,{motion:"Seated",shipSeatTop:1.16,gesture,time})){
   const key="crew-miner";if(!this.shipCrewFallbacks.has(key))this.shipCrewFallbacks.set(key,new Mesh(this.gl,triangleSoupToIndexed(createShipCrewStandIn({id:"engineer"},true))));
   this.drawMesh(this.shipCrewFallbacks.get(key),multiply4(vp,multiply4(seat,translate(0,1.16-cushionTop(CREW_CUSHION),0))),light,1,.85);
  }
 }
 drawBuggyDriver(vp,driver,light,dt,cx=0,cz=0){
  if(driver.kind==="mech")return;
  const p=driver.pose,pitch=p.pitch??0;
  const seatZ=driver.kind==="sample"?.35:driver.kind==="motorcycle"?.26:-.19;
  const seatTop=driver.kind==="sample"?1.01+((p.spec?.wheelRadius??.32)-.32):driver.kind==="motorcycle"?.885:.795;
  const root=multiply4(translate(p.x-cx,p.y,p.z-cz),multiply4(rotateY(-p.yaw),multiply4(rotX(pitch),rotZ(-(p.bank??0)))));
  for(const [id,x] of driver.online?[["player",-MONITOR_BUGGY_LAYOUT.seatOffset]]:driver.twoSeats?(this.monitorStory?.stage==="return"?[["player",-MONITOR_BUGGY_LAYOUT.seatOffset],["navigator",MONITOR_BUGGY_LAYOUT.seatOffset]]:[["navigator",-MONITOR_BUGGY_LAYOUT.seatOffset],["player",MONITOR_BUGGY_LAYOUT.seatOffset]]):[["player",0]]){
   const seat=multiply4(root,multiply4(translate(x,0,seatZ),rotateY(Math.PI)));
   if(this.drawAvatarV10("buggy-seat:"+id,vp,seat,light,dt,{fitOverride:this.avatarV10[id],motion:"Seated",shipSeatTop:seatTop}))continue;
   const key="buggy-driver-"+id;if(!this.shipCrewFallbacks.has(key))this.shipCrewFallbacks.set(key,new Mesh(this.gl,triangleSoupToIndexed(createShipCrewStandIn({id},true))));
   this.drawMesh(this.shipCrewFallbacks.get(key),multiply4(vp,multiply4(seat,translate(0,seatTop-cushionTop(CREW_CUSHION),0))),light,1,.85);
  }
 }
 // Stylised original game-unit meshes; reuse pooled primitive geometry.
 drawHostileMech(vp,base,unit){
  const root=multiply4(base,rotateY(-unit.yaw)),tint=unit.checking?[1,.74,.34]:unit.security?[.48,.82,1]:unit.flash>0?[1,.55,.35]:[.68,.37,.30];
  const jets=[];
  const parts=mechVisual({id:"hostile",spec:{frame:unit.frame},gear:unit.utility?{hand:"drill",left:"grapple",shoulder:"none"}:{hand:"autocannon",shoulder:"cannon"}},{x:0,y:0,z:0,yaw:0,mechStance:unit.stance??(unit.utility?.8:unit.security?0:1),thrust:unit.thrust,boost:unit.boost,jetTime:performance.now()*.001,gaitPhase:unit.gaitPhase??0,gaitBlend:unit.gaitBlend??0,gaitForward:1,actionTime:unit.actionTime??0,actionSlot:"hand"});
  for(const p of parts)for(const q of p.details??[]){const mesh=this.ownerPrimitiveMeshes[q.shape];if(!mesh)continue;
   const rotation=multiply4(rotateY(q.ry??0),q.axis==="x"?rotZ(-Math.PI/2):rotX(q.rx??0)),scale=scale3(q.w,q.h,q.d),local=q.center?multiply4(translate(0,-q.h/2,0),scale):scale;
   const m=multiply4(root,multiply4(translate(q.x,q.y,q.z),multiply4(rotation,local)));
   if(q.jet){jets.push({mesh,m,q});continue;}
   this.drawMesh(mesh,multiply4(vp,m),[.64,.89,.42],1,.88,q.color.map((c,i)=>c*tint[i]),q);
  }
  this.drawExhaustJets(vp,jets);
 }
 drawExhaustJets(vp,jets){
  if(!jets.length)return;
  const gl=this.gl,blend=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE),mask=gl.getParameter(gl.DEPTH_WRITEMASK);
  const factors=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(id=>gl.getParameter(id));
  // Owner cubes wind inward. Keep the near wall only, and add light without writing depth.
  gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
  gl.uniform1f(this.uHull,7);
  try{
   for(const {mesh,m,q} of jets){
    gl.uniform3fv(this.uPartSize,q.jet);
    this.drawMesh(mesh,multiply4(vp,m),[0,1,0]);
   }
  }finally{
   gl.uniform1f(this.uHull,0);gl.depthMask(mask);gl.blendFuncSeparate(...factors);
   if(!blend)gl.disable(gl.BLEND);
   if(cull)gl.enable(gl.CULL_FACE);
  }
 }
 drawSurfaceSecurityUnit(vp,base,unit){
  const light=[.64,.89,.42],root=multiply4(vp,multiply4(base,multiply4(rotateY(unit.yaw),rotZ((unit.mechStagger??0)*Math.sin((unit.mechStagger??0)*19)*.22)))),tint=unit.flash>0?[1,.48,.34]:unit.faction==="hostile"?[.50,.24,.17]:[.48,.53,.34];
  const part=(kind,x,y,z,w,h,d,col=tint)=>this.drawMesh(this.ownerPrimitiveMeshes[kind],multiply4(root,multiply4(translate(x,y,z),scale3(w,h,d))),light,1,.88,col);
  if(unit.kind==="mech"){this.drawHostileMech(vp,base,unit);}
  else if(unit.kind==="infantry"){
   part("cube",0,1.12,0,.52,.65,.34);part("sphere",0,1.63,0,.37,.37,.37,[.42,.44,.46]);
   const stride=Math.sin(Math.hypot(unit.x,unit.z)*3)*.19;
   for(const side of [-1,1]){part("cube",side*.15,.44,side*stride,.22,.82,.24);part("cube",side*.36,1.10,-side*stride,.18,.62,.18);}
  }else if(unit.kind==="armor"||unit.kind==="light"){
   const heavy=unit.kind==="armor",w=heavy?2.7:1.8,d=heavy?4.6:3.1;
   part("cube",0,.8,0,w,1.15,d);part("cube",0,1.55,0,w*.66,.56,d*.48,[.32,.36,.38]);
   for(const side of [-1,1])part("cube",side*w*.51,.44,0,.43,.75,d,[.15,.18,.20]);
  }else{
   const size=unit.kind==="ship"?5:unit.kind==="aircraft"?3:1.2;
   part("sphere",0,0,0,size*.55,size*.22,size,[.28,.35,.43]);
   part("cube",0,0,0,size,.12,size*.36);for(const side of [-1,1])part("sphere",side*size*.41,0,0,size*.20,.25,size*.20,[.32,.70,.78]);
  }
  const flying=encounterAltitude(unit.kind)>0;
  if(this.playerPortableAimActive){const screen=projectScreen(root,[0,flying?0:unit.kind==="mech"?2.7:1.15,0]);if(screen)(this.playerPortableScreenContacts??=[]).push({...screen,id:"patrol:"+unit.id});}
  part("cube",0,flying?1.4:unit.kind==="mech"?4.95:2.10,0,Math.max(.03,unit.hp/unit.maxHp)*1.2,.075,.075,[.95,.61,.27]);
  if(unit.shield){part("cube",0,2.24,0,Math.max(.03,unit.shield.charge/100)*1.2,.065,.06,[.24,.8,1]);if(unit.shield.flash>0)part("cube",0,1.14,.20,.56,.66,.03,[.30,.85,1]);if(unit.attackClock<=.65)part("sphere",0,1.96,0,.12,.12,.12,[1,.78,.24]);}
  if(this.playerPortableTargetId==="patrol:"+unit.id)part("sphere",0,flying?1.8:unit.kind==="mech"?5.2:2.55,0,.27,.27,.27,[.35,1,.87]);
 }
 drawInspectors(deckVP,site,dt){
  const team=this.monitorStory?.inspection;
  if(!team||team.done||this.monitorStory.scar?.bodyId!==this.planet.id)return;
  const light=[.48,.87,.32];
  const ground=(x,z)=>shipGroundHeight(this.terrain,site,x,z);
  const toe=rampEndHeight(ground);
  if(team.launch>0)for(const index of [0,1]){
   const unit=sortiePose(team,index,ground);
   this.drawHostileMech(deckVP,translate(unit.x,unit.y+2,unit.z),unit);
   if(unit.checking){
    // Sweep the inspection light inward along the starboard plating.
    for(let j=0;j<14;j++){
     const x=unit.x-2-j*.83,y=unit.y+5.25+(.14+.10*unit.scan)*j;
     const beam=multiply4(translate(x,y,unit.z),scale3(.55,.055,.12+.045*j));
     this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(deckVP,beam),light,1,.98,[.25,.97,1]);
    }
   }
  }
  for(const side of [-1,1]){
   const p=inspectorPose(team.time,side,team.returning);
   const onRamp=Math.abs(p.x)<=EXIT_RAMP.halfWidth&&p.z<=EXIT_RAMP.end;
   const y=onRamp?toe*Math.max(0,p.z-SHIP_STERN)/(EXIT_RAMP.end-SHIP_STERN):ground(p.x,p.z)??toe;
   const body=multiply4(translate(p.x,y+2,p.z),multiply4(rotateY(p.yaw),rotX(p.checking ? .14+.06*p.sweep:0)));
   const id="hull-tech-"+side;
   if(!this.drawAvatarV10(id,deckVP,body,light,dt,{fitOverride:this.avatarV10[side<0?"engineer":"companion"],spaceSuit:true,moving:p.moving,motion:p.moving?"walk":"idle"})){
    if(!this.shipCrewFallbacks.has(id))this.shipCrewFallbacks.set(id,new Mesh(this.gl,triangleSoupToIndexed(createShipCrewStandIn({id:"engineer"},false))));
    this.drawMesh(this.shipCrewFallbacks.get(id),multiply4(deckVP,body),light,1,.86);
   }
   const part=(base,x,y,z,w,h,d,c)=>this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(base,multiply4(translate(x,y,z),scale3(w,h,d))),light,1,.98,c);
   const local=multiply4(deckVP,body);
   part(local,0,1.16,-.21,.34,.4,.18,[.87,.39,.06]);
   part(local,0,1.32,-.315,.32,.05,.02,[1,.87,.37]);
   const handY=1.02+p.sweep*.17;
   part(local,.29,handY,.32,.2,.14,.29,[.17,.21,.24]);
   part(local,.29,handY+.075,.32,.16,.02,.19,[.12,.92,1]);
   if(p.checking){
    // Sweep a light across the scraped lower edge of the aft plating.
    const targetY=2.34+.24*p.sweep,x=p.x-.29;
    for(let j=0;j<5;j++){
     part(deckVP,x+.16*Math.sin(j*7),2.1+j*.11,SHIP_STERN+.16,1.1-j*.14,.048,.018,[.21,.14,.095]);
    }
    const fromY=y+2+handY,dy=targetY-fromY,dz=SHIP_STERN+.18-(p.z-.32);
    const beam=multiply4(deckVP,multiply4(translate(x,fromY,p.z-.32),rotX(Math.atan2(-dy,dz))));
    const reach=Math.hypot(dy,dz);
    part(beam,0,0,reach/2,.012,.012,reach,[.23,1,.92]);
    part(deckVP,x,targetY,SHIP_STERN+.19,.51,.027,.025,[.4,1,.94]);
   }
  }
 }
 drawImpactScars(vp,site){
  for(const scar of site?.impactScars||[]){
   const [x,,z]=scar.position,scale=scar.weapon==="missile"?3:scar.weapon==="machinegun"?.32:1.25;
   for(let k=0;k<9;k++){const a=k*2.39996,r=k?scale*.34*Math.sqrt(k):0,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,h=shipGroundHeight(this.terrain,site,px,pz);
    if(!Number.isFinite(h))continue;
    const w=scale*(k?.42:.72);
    const model=multiply4(translate(px,h+2+.045,pz),scale3(w,.045,w));
    this.drawMesh(this.shipPlanetSphere,multiply4(vp,model),[1,1,1],.94,1,k?[.25,.18,.13]:[.11,.08,.065]);
   }
  }
 }
 drawSurfaceSecurity(vp,{shipLocal=false,state=null}={}){
  const site=this.surfaceStarship;if(!site?.present(this.planet.id))return;
  const pad=site.padElevationM??terrainSurface(this.terrain,site.lat,site.lon).elevationM;
  const offset=shipLocal?null:geoLocal(state.origin.lat,state.origin.lon,site.lat,site.lon,this.planet.radiusM);
  for(const unit of site.surfaceEncounter?.living||[]){
   const h=shipGroundHeight(this.terrain,site,unit.x,unit.z),y=(Number.isFinite(h)?h:-2)+encounterAltitude(unit.kind);
   if(shipLocal)this.drawSurfaceSecurityUnit(vp,translate(unit.x,y,unit.z),unit);
   else{const world=shipLocalToWorld(offset.eastM,offset.northM,site.yaw||0,unit.x,unit.z);
    if(Math.hypot(world.x-state.x,world.z-state.z)>650)continue;
    this.drawSurfaceSecurityUnit(vp,multiply4(translate(world.x-this.cx,y+pad+2,world.z-this.cz),rotateY(site.yaw||0)),unit);}
  }
 }
 drawSecurityArmory(vp,person,interactive=false){
  const armory=this.surfaceStarship?.securityArmory;
  if(person.deck!=="upper"||!armory||Math.abs(person.z-14.97)>8)return;
  // Stylised fictional inventory props and sealed supply cases; the stock
  // counter remains the authoritative quantity (cases are visual markers).
  const weaponZ=ARMORY_SHELVES[0].z,ammoZ=ARMORY_SHELVES[1].z,light=[.7,.9,1];
  const part=(shape,x,y,z,w,h,d,c)=>this.drawMesh(this.ownerPrimitiveMeshes[shape],multiply4(vp,multiply4(translate(x,UPPER_Y+y,z),scale3(w,h,d))),light,1,.85,c);
  const dark=[.17,.22,.27];
  if(interactive)this.shipArmoryHitPoints=armoryDisplayHits(p=>projectScreen(vp,p),person,UPPER_Y);
  ARMORY_SLOTS.forEach(({key,x},i)=>{
   const style=appearanceColors(key,armory.appearance('player',key)),color=style.body,accent=style.accent,stock=armory.stock[key]||0;
   // Green = carried, cyan = available, grey = unavailable. This is a shelf status indicator.
   const carried=armory.player.equipped===key;
   part("cube",x,2.32,weaponZ-.34,.70,.08,.025,carried?[.23,.95,.53]:stock?[.22,.69,.83]:[.22,.28,.32]);
   // Equipment models on display, distinct from ammunition stock.
   for(const y of [1.22,1.99]){
    if(key==="drone"){
     part("sphere",x,y,weaponZ,.36,.19,.30,color);part("cube",x,y,weaponZ,.70,.06,.27,dark);part("sphere",x,y+.08,weaponZ-.13,.07,.07,.07,accent);
     for(const dx of [-.30,.30])part("sphere",x+dx,y,weaponZ,.17,.07,.20,color);
    }else{
     const long=key==="sniper"||key==="aa"||key==="at",size=long?.83:style.design==="ward"?.38:style.design==="bastion"?.86:.66;
     part("cube",x,y,weaponZ,size,style.design==="bastion"?.22:.15,.20,color);
     part("cube",x,y+.045,weaponZ-.105,size*.55,.035,.02,accent);
     part("cube",x-size*.30,y-.095,weaponZ,.14,.16,.16,dark);
     part("cube",x+size*.35,y+.10,weaponZ,.12,.05,.16,dark);
    }
   }
   const crates=Math.min(4,Math.ceil(stock/Math.max(1,({smg:30,aa:5,at:5,sniper:12,drone:8})[key])));
   for(let n=0;n<crates;n++){
    const cx=x+(n%2-.5)*.47,y=n<2?.48:1.21;
    part("cube",cx,y,ammoZ,.43,.43,.49,color);part("cube",cx,y+.22,ammoZ,.45,.055,.51,dark);part("cube",cx,y,ammoZ+.25,.23,.10,.02,[.83,.76,.43]);
   }
  });
 }
 drawSecurityGear(vp,transform,actor,light){
  const armory=this.surfaceStarship?.securityArmory,primary=actor.id==="security-engine"?{equipped:"smg",flash:0}:actor.id==="player"?armory?.player:armory?.members[actor.id];
  const drill=actor.training;
  if(drill?.shield){const root=multiply4(vp,transform),col=[.22,.77,1];
   for(const [x,y,w,h] of [[-.45,1.15,.045,1.02],[.45,1.15,.045,1.02],[0,1.66,.90,.045],[0,.64,.90,.045]])this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(root,multiply4(translate(x,y,.48),scale3(w,h,.035))),light,1,.92,col);
  }
  const gear=drill?(drill.equipment?{equipped:drill.equipment,flash:(drill.flash||drill.kind==="blade"&&drill.active)?.11:0,ready:true}:null):primary;
  for(const [m,side] of actor.id==="player"?[[primary,1],[armory?.left,-1]]:[[gear,1]]){if(!m?.equipped)continue;
  const key=m.equipped,flash=m.flash>0,raised=flash||m.ready,root=multiply4(vp,transform),part=(shape,x,y,z,w,h,d,color)=>this.drawMesh(this.ownerPrimitiveMeshes[shape],multiply4(root,multiply4(translate(x*side,y,z),scale3(w,h,d))),light,1,.9,color);
  const style=appearanceColors(key,armory?.appearance?.(actor.id,key)),color=style.body,accent=style.accent;
  if(key==="blade"){
   const guard=drill?!drill.active:actor.id==="player"&&armory.shield.guard,y=raised?1.35:1.08,z=raised?.35:-.15;
   part("cube",.33,y,z,.10,.20,.10,color);
   const swing=flash?Math.sin(m.flash/.22*Math.PI):0;
   part("cube",.33+(guard?.15:swing*.24),y+.49,z+(guard?.10:swing*.22),guard?.58:.07,guard?.08:.86,.08,accent);
  }else if(key==="drone"){
   part("sphere",.46,raised?1.75:1.30,-.34,.34,.16,.32,color);part("cube",.46,raised?1.75:1.30,-.34,.65,.07,.24,color);
   part("sphere",.46,raised?1.82:1.37,-.34,.09,.07,.09,accent);
  }else{
   const long=key==="sniper"||key==="aa"||key==="at",ward=style.design==="ward",bastion=style.design==="bastion";
   const y=raised?1.30:1.10,z=raised?.22:-.18,length=long?.76:ward?.25:bastion?.60:.42,width=bastion?.21:.13,height=bastion?.21:.15;
   // Abstract decorative game silhouettes; strictly presentation only.
   part("cube",.30,y,z,width,height,length,color);
   part("cube",.30,y+height*.5,z,width*.65,.025,length*.58,accent);
  }
  if(flash&&key!=="blade")part("sphere",.33,1.32,.60,.19,.19,.19,[1,.72,.29]);
  }
 }
 drawShipAvatars(vp,person,dt,showPlayer,exterior=false){
  const light=[-.30,.9,.52];
  const actors=person.greetings.actors(person);
  for(const sourceActor of actors){
   const player=sourceActor.id==="player",member=player?null:person.crew.find(c=>c.id===sourceActor.id);
   const room=member?.cabinOrder?.kind==="room"&&member.cabinOrder.route.length===0&&person.distance(member)>1.5&&!person.greetings.pair?CREW_CABINS.find(r=>r.id===member.id):null;
   const cabinPose=player?person.cabinActivity?.pose:room?{x:room.bed.x,z:room.bed.z,yaw:Math.PI/2,baseY:.54,motion:"sleep"}:person.cabinActivity?.guestId===sourceActor.id?{x:member.x,z:member.z,yaw:sourceActor.yaw,motion:"eat"}:null;
   const meal=cabinPose&&(player||person.cabinActivity?.guestId===sourceActor.id)?mealGesture(person.cabinActivity):null;
   const actor=cabinPose?{...sourceActor,...cabinPose,time:null,seated:cabinPose.motion==="Seated",...meal}:sourceActor;
   if(player&&!showPlayer||sourceActor.id==="navigator"&&person.buggyMounted&&this.monitorStory?.version===2)continue;
   const distance=Math.hypot(actor.x-person.x,actor.z-person.z);
   const sameRoom=person.canReachCrew(actor)||!player&&actor.deck==="roof"&&person.deck==="roof";
   if(exterior){
    if(actor.z>-6.8||(player?person.deck:actor.deck??"upper")!=="upper")continue;
   }else if(!player&&!sameRoom&&distance>6&&!this.shipRemotePilot)continue;
   if(!player){
    const screen=projectScreen(vp,[actor.x,deckHeight(actor.deck||"upper",actor.z)+1.33,actor.z]);
    if(!exterior&&screen?.onScreen&&sameRoom)this.shipCrewHitPoints.push({...screen,id:actor.id});
   }
   const y=player?deckHeight(person.deck??"upper",person.z,person.hatchPassable,person.rampEndY)+(cabinPose?.baseY||0):deckHeight(actor.deck||"upper",actor.z,...(member?.monitorGuide?[person.hatchPassable,person.rampEndY]:[]))+(cabinPose?.baseY||0);
   const seated=actor.motion==="Seated"||actor.seated===true;
   const home=!player&&seated?SHIP_CREW.find(item=>item.id===actor.id):null;
   const yaw=cabinPose?actor.yaw:home?crewSeatYaw(home):player&&seated?Math.PI:actor.yaw;
   const acting=actingSpec(actor.motion)&&actor.time!==null;
   if(!player&&!exterior&&!this.xrView&&this.displayRatio<2&&!actor.speaking&&!actor.talking&&!acting&&
      outsideView(vp,[home?.x??actor.x,y+1.1,home?.z??actor.z,1.45,1.45,1.45]))continue;
   const transform=multiply4(translate(home?.x??actor.x,y,home?.z??actor.z),rotateY(yaw));
   if(sameRoom||player){
    const point=projectScreen(vp,[home?.x??actor.x,y+(seated?1.72:1.98),home?.z??actor.z]);
    if(point?.onScreen)this.shipCrewSpeechPoints.push({...point,id:actor.id});
   }
   if(home&&!home.bridgeRole&&(this.shipVoyage?.departurePending||this.shipVoyage?.status==="ascent")){
    const seat=multiply4(vp,transform);
    for(const [x,y,z,w,h,d] of [[0,CREW_CUSHION.centerY,0,.72,CREW_CUSHION.height,.70],[0,1.04,-.31,.75,.98,.15],[0,.27,0,.17,.48,.17]]){
     this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(seat,multiply4(translate(x,y,z),scale3(w,h,d))),light,1,.92,[.16,.28,.38]);
    }
   }
   const operating=home?.bridgeRole&&!member.moving&&!member.following;
   const clock=(person.duties?.clock||0)+actor.x*.7;
   const saluting=actor.motion==="salute";
   const gesture=saluting&&operating?{...actor,consoleTime:clock}:acting?actor:
    operating?{motion:"crew_hologram",time:clock}:actor.time===null?null:actor;
   if(operating&&!acting){
    const board=multiply4(vp,transform);
    for(const side of [-1,1]){
     const [px,py,,press]=bridgeTouch(clock,side),size=.035+.035*press;
     this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(board,multiply4(translate(px,py,.529),scale3(size,size,.009))),light,1,1,[.56+.44*press,1,1]);
    }
   }
   const bearing=Math.atan2(person.x-actor.x,person.z-actor.z)-yaw;
   const facing=Math.cos(bearing)>.25;
   const attentive=facing&&distance>.65&&distance<3.4&&sameRoom;
   const calm=!player&&!exterior&&!acting&&!member?.reaction&&!cabinPose&&!operating&&!person.greetings.pair&&
    !actor.talking&&!actor.speaking&&!member?.moving&&["idle","Seated"].includes(actor.motion);
   const gaze=meal?null:operating&&!acting?{yaw:0,pitch:-.06}:member?.monitorGuide?guideGaze(actor,person,yaw):!player&&actor.talking?{yaw:0,pitch:.04+.035*Math.sin((person.routine?.clock||0)*2)}:
    !player&&attentive?{
    yaw:Math.max(-.45,Math.min(.45,Math.atan2(Math.sin(bearing),Math.cos(bearing)))),
    pitch:Math.max(-.30,Math.min(.22,Math.atan2((person.seated?1.19:1.59)-1.59,Math.max(.35,distance))))
   }:null;
   if(player&&!person.suitOn&&this.henshin?.enabled){
    if(this.xrView?.mode==="vr"&&!this.xrView.showAvatar&&this.henshin.transformed)continue;
    if(this.drawHenshinAvatar(vp,transform,{moving:person.greetings.playerMoving}))continue;
   }
   const voiceSpeaking=!player&&(this.shipVoiceSpeakerId===actor.id||person.bridge?.reports?.has(actor.id));
   const alert=!player&&Boolean(this.shipCombat?.groundRadar?.active||this.shipCombat?.visible?.size||
     this.shipVoyage?.status==="entry"||(this.shipVoyage?.monitorBelly&&this.shipVoyage?.status==="atmosphere"));
   const asset=this.drawAvatarV10(actor.id,vp,transform,light,dt,{motion:actor.motion,moving:actor.motion==="walk",
    expression:calm&&attentive&&!alert&&!voiceSpeaking?"smile":undefined,
    talking:Boolean(actor.speaking||voiceSpeaking),time:actor.time,gesture,lookAt:gaze,
    reaction:!acting&&!cabinPose&&!person.greetings.pair?member?.reaction:null,
    listening:actor.talking,alert,
    eyeContact:!player&&sameRoom&&(attentive||actor.talking||voiceSpeaking)&&!this.shipRemotePilot&&!["sleep","rest"].includes(actor.motion)?{affinity:crewEyeAffinity(person.social?.status(actor.id)),talking:Boolean(actor.speaking||voiceSpeaking||actor.talking),busy:Boolean(operating||member?.moving)}:null,
    shipSeatTop:cabinPose?.seatTop??(seated?cushionTop(player?PILOT_CUSHION:CREW_CUSHION):undefined),
    spaceSuit:player?person.suitOn:actor.suitOn,firstPerson:player&&this.xrView?.mode==="vr"&&!this.xrView.showAvatar});
   if(!player&&(actor.speaking||voiceSpeaking)&&!person.bridge?.reports?.has(actor.id)){
    const floatY=y+2.18+.055*Math.sin((person.routine?.clock||0)*3);
    const mark=multiply4(vp,translate(actor.x,floatY,actor.z));
    this.drawMesh(this.shipCrewTalkMarker,mark,light,1,.98);
   }
   this.drawSecurityGear(vp,transform,actor,light);
   if(player&&!person.suitOn){
    const gs=person.personalCabin?.life?.gadgets||{},root=multiply4(vp,transform);
    const prop=(x,y,z,w,h,d,color)=>this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(root,multiply4(translate(x,y,z),scale3(w,h,d))),light,1,.92,color);
    if(!asset&&gs.watch?.equipped)prop(this.watchRuntime?.hand==="right"?.35:-.35,1.03,.01,.10,.06,.11,[.76,.63,.32]);
    if(gs.glasses?.equipped){for(const dx of [-.07,.07])prop(dx,1.64,.145,.115,.07,.035,[.22,.47,.56]);}
    if(gs.scanner?.equipped)prop(.25,1.05,-.12,.12,.20,.06,[.12,.62,.68]);
    if(gs.tablet?.equipped)prop(-.23,1.10,-.15,.24,.34,.035,[.17,.38,.48]);
    if(gs.lamp?.equipped)prop(.23,1.12,.10,.08,.16,.08,[.75,.75,.46]);
    if(gs.pen?.equipped)prop(-.13,1.35,.15,.025,.12,.025,[.77,.68,.37]);
    if(!asset&&person.cabinActivity?.action==="eat")prop(.21,1.27,.28,.24,.07,.18,[.82,.55,.28]);
    if(!asset&&person.cabinActivity?.action==="drink")prop(.21,1.30,.28,.10,.18,.10,[.48,.76,.84]);
   }
   if(asset)continue;
   if(player){
     // XR renders one authored player plus tracked hands, never the old rig.
     if(this.xrView?.mode==="vr")continue;
     this.drawArticulated(vp,translate(actor.x,y,actor.z),{yaw:actor.yaw,moving:person.greetings.playerMoving,totalDistanceM:0,walkSpeed:2.6},
     light,dt,this.animator,this.expression,{action:cabinPose?(cabinPose.motion==="Seated"?"sit":cabinPose.motion):person.seated?"sit":"idle",progress:0});
    continue;
   }
   const fallbackKey=actor.id+":"+(seated?"seat":"stand");
   if(!this.shipCrewFallbacks.has(fallbackKey)){
    const member=SHIP_CREW.find(item=>item.id===actor.id);
    this.shipCrewFallbacks.set(fallbackKey,new Mesh(this.gl,triangleSoupToIndexed(createShipCrewStandIn(member,seated))));
   }
   this.drawMesh(this.shipCrewFallbacks.get(fallbackKey),multiply4(vp,transform),light,1,.83);
  }
 }
 drawGroundAvatarV10(vp,transform,unit,light,dt,motion){
  if(this.drawHenshinAvatar(vp,multiply4(transform,rotateY(unit.yaw||0)),unit))return true;
  // On the ground V10 owns daily and mining poses. Combat, swimming, capture
  // and mounted rigs still use their existing specialized paths.
  if((this.xrView&&motion.action!=="mine")||this.captureFX||this.fauna?.mount||this.marine?.boardedId||
   (unit.moving&&!["idle","run","crouch","mine"].includes(motion.action))||
   !actingSpec(motion.action)&&!["idle","sit","eat","sleep","run","crouch","pickup","lift","holdBaby","mine",
    "wave","stretch","kneel","pelvicTilt","supportedSquat","laborBreathing","sideRest","rockBaby"].includes(motion.action))return false;
  const animation=this.socialAnimations.get("player");
  if(animation&&motion.action!=="mine")return false;
  const action={sit:"Seated"}[motion.action]||motion.action;
  const character=multiply4(transform,rotateY(unit.yaw||0));
  const gesture=actingSpec(action)&&Number.isFinite(motion.elapsed)?{motion:action,time:motion.elapsed}:null;
  const asset=this.drawAvatarV10("player",vp,character,light,dt,{motion:action,gesture,moving:Boolean(unit.moving),
   motionProgress:Number.isFinite(motion.progress)?motion.progress:null,hand:motion.hand||this.actionHand?.player||"right"});
  if(asset)this.drawSkinnedHandEquipment(asset,"player",vp,character,light,motion);
  return Boolean(asset);
 }
 drawFrontierAvatar(sex,vp,transform,unit,light,dt=1/60,motion={action:"idle"},id="player"){
  const animation=this.socialAnimations.get(id);
  if(animation){
   animation.remaining-=Math.max(0,dt);
   if(animation.remaining<=0)this.socialAnimations.delete(id);
  }
  const aquatic=isAquaticAction(motion?.action);
  const rig=this.animatedGlb[sex];
  // Imported rigs without semantic limb joints cannot execute swim strokes.
  // Show the procedural swimmer instead of an upright, motionless GLB.
  if(aquatic&&(!rig||!["leftshoulder","rightshoulder","lefthip","righthip"]
    .every(name=>rig.rig?.nodes?.some(node=>node.name?.toLowerCase()===name))))return false;
  if(rig){
   const splash=motion.action==="splash"&&this.marine?.entrySeconds>0;
   const pitch=splash ? .50+(1-this.marine.entrySeconds/this.marine.entryDuration)*.8 :
    aquatic?swimmingPresentation(unit.travelMode,unit.moving,0,this.marine?.depthM||0,this.marineClock,this.marine?.swimStyle,this.marine?.seabedWalking).pitch:0;
   const characterTransform=multiply4(transform,multiply4(rotateY(unit.yaw||0),rotX(pitch)));
   let drawn=true;
   try{rig.draw(vp,characterTransform,light,id,dt,{
    moving:Boolean(unit.moving),motion:motion?.action||"idle",
    motionProgress:Number.isFinite(motion?.progress)?motion.progress:null,
    variant:motion?.variant||"overhead",
    hand:motion?.hand||this.actionHand?.[id]||"right",
    talking:animation?.kind==="talk"&&animation.remaining>0,
    giving:animation?.kind==="gift"&&animation.remaining>0
   });}
   catch(error){
    console.warn("GLB runtime animation failed; restoring procedural avatar:",error);
    rig.destroy();this.animatedGlb[sex]=null;
    this.glbStatuses[sex]={animated:false,reason:String(error.message||error)};
    drawn=false;
   }finally{this.gl.useProgram(this.program);}
   if(drawn&&!aquatic)this.drawSkinnedHandEquipment(rig,id,vp,characterTransform,light,motion);
   return drawn;
  }
  const meshes=this.glbMeshes[sex];if(!meshes?.length||aquatic)return false;
  const mvp=multiply4(vp,multiply4(transform,rotateY(unit.yaw||0)));
  for(const mesh of meshes)this.drawMesh(mesh,mvp,light,1,.83);
  return true;
 }
 drawPlacedStructures(vp,light,s,radius){
   if(!this.constructionSystem)return;
   for(const site of this.constructionSystem.structures){
    if(Math.abs(site.x-s.x)>radius||Math.abs(site.z-s.z)>radius)continue;
    const mesh=this.placedMeshes[site.kind];if(!mesh)continue;
    const model=multiply4(translate(site.x-this.cx,site.height,site.z-this.cz),
      rotateY(site.rotation||0));
    this.drawMesh(mesh,multiply4(vp,model),light,1,.72);
   }
 }
 renderRailwayConcourse(asp){
  const gl=this.gl,pose=this.railway?.concoursePose||{x:0,z:8};
  gl.clearColor(.07,.09,.08,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const vp=this.xrInteriorVP(pose)||
   multiply4(perspective(57*DEG,asp,.25,1000),lookAt([pose.x+14,11,pose.z+14],[pose.x,1.3,pose.z]));
  this.pickVP=null;
  this.drawMesh(this.railwayConcourseMesh,vp,[.43,.86,.73],1,.87);
  // Stationmaster and arriving passengers are anchored to the ticket window.
  for(const [x,z] of [[-4.0,-6.9],[1.3,4.4],[-4.2,4.0]]){
   this.drawMesh(this.railGuardMesh,multiply4(vp,translate(x,0,z)),[.43,.86,.73],1,.84);
  }
  this.drawMesh(this.railGuardMesh,multiply4(vp,translate(pose.x,0,pose.z)),
   [.43,.86,.73],1,.88,[.86,.92,1]);
  this.drawMesh(this.selectionRing,multiply4(vp,translate(pose.x,.12,pose.z)),
   [.43,.86,.73],1,.94,[.15,.95,.85]);
  return "railway-concourse";
 }
 renderFerryInterior(asp,dt){
  const gl=this.gl,p=this.ferry?.pose||{x:0,z:0};
  this.trainClock+=Math.max(0,Math.min(.10,dt));
  gl.clearColor(.06,.11,.14,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const sway=Math.sin(this.trainClock*1.3)*.08;
  const vp=this.xrInteriorVP(p)||
   multiply4(perspective(58*DEG,asp,.2,1000),
    lookAt([11+sway,9.0,14],[p.x,1.2,p.z]));
  this.pickVP=null;
  this.drawMesh(this.ferryCabinMesh,vp,[.38,.84,.72],1,.82);
  for(const [x,z] of [[-2.2,-7],[2.1,4],[-2.3,3]]){
   this.drawMesh(this.railGuardMesh,multiply4(vp,translate(x,0,z)),[.38,.84,.72],1,.89);
  }
  this.drawMesh(this.selectionRing,multiply4(vp,translate(p.x,.08,p.z)),
   [.38,.84,.72],1,.94,[.22,.9,.92]);
  return "ferry-interior";
 }
 drawHarbor(vp,light,s,radius){
  const anchor=this.terrain.harborAnchor;
  if(!anchor||this.settlementId!=="port")return;
  const at=geoLocal(s.origin.lat,s.origin.lon,anchor.lat,anchor.lon,this.planet.radiusM);
  if(Math.hypot(at.eastM-s.x,at.northM-s.z)>1800)return;
  const land=multiply4(vp,translate(at.eastM-this.cx,0,at.northM-this.cz));
  this.drawMesh(this.harborMesh,land,light,1,.77);
  const p=ferryLocation(this.planet.timeDays);
  const ship=multiply4(translate(at.eastM+p.x-this.cx,.15,at.northM+p.z-this.cz),rotateY(p.yaw));
  this.drawMesh(this.passengerSteamerMesh,multiply4(vp,ship),light,1,.86);
 }
 drawCompanyFacility(vp,f,light){
   for(const p of facilityParts(f,this.mechanismElapsed||0)){
    const mesh=this.ownerPrimitiveMeshes[p.shape];if(!mesh)continue;
    const transform=multiply4(translate(p.x,p.y,p.z),multiply4(rotateY(p.yaw),scale3(p.w,p.h,p.d)));
    this.drawMesh(mesh,multiply4(vp,transform),light,1,.86,p.color);
   }
 }
 drawCompanyGround(vp,light,s,radius){
   for(const f of groundFacilities(this.companyIndustries,this.companyBody)){
    const p=geoLocal(s.origin.lat,s.origin.lon,f.anchor.lat,f.anchor.lon,this.planet.radiusM);
    if(Math.abs(p.eastM-s.x)>radius||Math.abs(p.northM-s.z)>radius)continue;
    const site=terrainSurface(this.terrain,f.anchor.lat,f.anchor.lon);
    if(site.water||site.river)continue;
    const model=multiply4(translate(p.eastM-this.cx,site.elevationM,p.northM-this.cz),rotateY(f.anchor.yaw));
    this.drawCompanyFacility(multiply4(vp,model),f,light);
   }
 }
 drawOwnerWorld(vp,light,s,radius){
   if(!this.ownerWorld)return;
   const mechanismOverrides=ownerMechanismPoseOverrides(this.ownerWorld,this.mechanismElapsed||0);
   const cadIds=new Set((this.ownerWorld.primitives||[]).filter(p=>p.cadMesh).map(p=>p.id));for(const [id,entry] of this.ownerCadMeshes){if(!cadIds.has(id)){entry.mesh?.destroy();this.ownerCadMeshes.delete(id);}}
   if(this.ownerRoadMesh)this.drawMesh(this.ownerRoadMesh,multiply4(vp,translate(-this.cx,0,-this.cz)),light,1,.9);
   for(const building of this.ownerWorld.buildings){
    const p=geoLocal(s.origin.lat,s.origin.lon,building.lat,building.lon,this.planet.radiusM);
    if(Math.abs(p.eastM-s.x)>radius||Math.abs(p.northM-s.z)>radius)continue;
    const site=terrainSurface(this.terrain,building.lat,building.lon);
    if(site.water||site.river)continue;
    const x=p.eastM-this.cx,z=p.northM-this.cz,height=site.elevationM;
    const model=multiply4(translate(x,height,z),rotateY(building.rotation||0));
    const mesh=this.placedMeshes[building.kind];
    if(mesh)this.drawMesh(mesh,multiply4(vp,model),light,1,.77);
    if(this.ownerSelectedId===building.id)this.drawMesh(this.selectionRing,multiply4(vp,translate(x,height+.15,z)),light,1,.98,[.95,.77,.18]);
   }
   for(const stored of this.ownerWorld.primitives||[]){
    const part=mechanismOverrides.get(stored.id)||stored;
    const p=geoLocal(s.origin.lat,s.origin.lon,part.lat,part.lon,this.planet.radiusM);
    if(Math.abs(p.eastM-s.x)>radius||Math.abs(p.northM-s.z)>radius)continue;
    const site=terrainSurface(this.terrain,part.lat,part.lon);
    if(site.water||site.river)continue;
    const x=p.eastM-this.cx,z=p.northM-this.cz;
    const rotation=multiply4(rotateY(part.rz??part.rotation??0),
     multiply4(rotZ(part.ry||0),rotX(part.rx||0)));
    const transform=multiply4(translate(x,site.elevationM+part.offsetY,z),
     multiply4(rotation,scale3(part.width,part.height,part.depth)));
    let mesh=this.ownerPrimitiveMeshes[part.shape];
    if(part.cadMesh){let entry=this.ownerCadMeshes.get(part.id);if(entry?.data!==part.cadMesh){entry?.mesh?.destroy();try{entry={data:part.cadMesh,mesh:new Mesh(this.gl,cadMeshGeometry(part.cadMesh))};}catch(_){entry={data:part.cadMesh,mesh:null};}this.ownerCadMeshes.set(part.id,entry);}mesh=entry.mesh||mesh;}
    if(mesh)this.drawMesh(mesh,multiply4(vp,transform),light,1,.82,part.color);
    if(this.ownerSelectedId===part.id)this.drawMesh(this.selectionRing,
     multiply4(vp,translate(x,site.elevationM+.13,z)),light,1,.98,[.95,.77,.18]);
   }
 }
 drawDesignGhost(vp,light,s,radius){
   const preview=this.designPreview?.(),cache=this.designGhostMeshes??=new Map();
   const meshKeys=new Set(preview?.parts.filter(p=>p.cadMesh).map(p=>p.cadMesh)||[]);
   for(const [key,mesh] of cache){if(!meshKeys.has(key)){mesh?.destroy();cache.delete(key);}}
   if(!preview)return;
   const gl=this.gl,tint=preview.valid?[.18,.83,1]:[1,.24,.2],blend=gl.isEnabled(gl.BLEND),depth=gl.getParameter(gl.DEPTH_WRITEMASK);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   try{
    for(const part of preview.parts){
     if(Math.abs(part.lat)>90||Math.abs(part.lon)>180)continue;
     const p=geoLocal(s.origin.lat,s.origin.lon,part.lat,part.lon,this.planet.radiusM);
     if(Math.abs(p.eastM-s.x)>radius||Math.abs(p.northM-s.z)>radius)continue;
     const surface=terrainSurface(this.terrain,part.lat,part.lon);
     const model=multiply4(translate(p.eastM-this.cx,Math.max(0,surface.elevationM)+part.offsetY+.015,p.northM-this.cz),
      multiply4(multiply4(rotateY(part.rz||0),multiply4(rotZ(part.ry||0),rotX(part.rx||0))),scale3(part.width,part.height,part.depth)));
     let mesh=this.ownerPrimitiveMeshes[part.shape];
     if(part.cadMesh){if(!cache.has(part.cadMesh)){try{cache.set(part.cadMesh,new Mesh(gl,cadMeshGeometry(part.cadMesh)));}catch{cache.set(part.cadMesh,null);}}mesh=cache.get(part.cadMesh)||mesh;}
     if(mesh)this.drawMesh(mesh,multiply4(vp,model),light,.42,.95,tint);
    }
    const loc=preview.point,p=geoLocal(s.origin.lat,s.origin.lon,loc.lat,loc.lon,this.planet.radiusM);
    if(Math.abs(p.eastM-s.x)<=radius&&Math.abs(p.northM-s.z)<=radius){const y=Math.max(0,terrainSurface(this.terrain,loc.lat,loc.lon).elevationM);
      this.drawMesh(this.selectionRing,multiply4(vp,translate(p.eastM-this.cx,y+.07,p.northM-this.cz)),light,.8,.98,tint);}
   }finally{gl.depthMask(depth);if(!blend)gl.disable(gl.BLEND);}
 }
 drawFrontier(vp,light,s,radius){
   if(!this.sceneFrontier)return;
   for(const n of this.sceneFrontier.nodes){
    if(n.quantity<=0||Math.abs(n.x-s.x)>radius||Math.abs(n.z-s.z)>radius)continue;
    const geo=geoOffset(s.origin.lat,s.origin.lon,n.x,n.z,this.planet.radiusM);
    const elevation=terrainSurface(this.terrain,geo.lat,geo.lon).elevationM;
    const mesh=this.fwResourceMeshes[n.kind];if(!mesh)continue;
    this.drawMesh(mesh,multiply4(vp,translate(n.x-this.cx,Math.max(0,elevation),n.z-this.cz)),light,1,.75);
   }
  }
  drawLifestyle(vp,light,s,radius){
   this.screenFurniture=[];this.screenCamps=[];
   if(!this.sceneLife||!this.sceneActions)return;
   for(const hut of this.sceneActions.structures){
    if(hut.progress<1)continue;
    const at=geoLocal(s.origin.lat,s.origin.lon,hut.lat,hut.lon,this.planet.radiusM);
    if(Math.abs(at.eastM-s.x)>radius||Math.abs(at.northM-s.z)>radius)continue;
    for(const f of this.sceneLife.atHut(hut)){
     const mesh=this.lifeMeshes[f.kind];if(!mesh)continue;
     const x=at.eastM+f.x-this.cx,z=at.northM+f.z-this.cz;
     const model=multiply4(translate(x,hut.height,z),rotateY((f.rotation||0)*DEG));
     this.drawMesh(mesh,multiply4(vp,model),light,1,f.kind==="lamp"?(f.lit?.98:.40):.76);
     if(f.kind==="table"){
      if(this.sceneLife.count("served")>0)this.drawMesh(this.dishMeshes.plate,multiply4(vp,model),light,1,.89);
      if(this.sceneLife.count("servedBowl")>0)this.drawMesh(this.dishMeshes.bowl,multiply4(vp,model),light,1,.89);
      if(this.sceneLife.count("cup")>0)this.drawMesh(this.dishMeshes.cup,multiply4(vp,model),light,1,.89);
     }else if(f.kind==="kitchen"&&this.sceneLife.count("pot")>0)
      this.drawMesh(this.dishMeshes.pot,multiply4(vp,model),light,1,.84);
     if(f.lit&&f.kind==="fireplace")this.drawMesh(this.campMeshes.fire,multiply4(vp,model),[.7,.6,.2],1,.92);
     if(hut.id===this.interiorBuildingId){
      const point=projectScreen(vp,[x,hut.height+(f.kind==="bookshelf"?1.55:1.05),z]);
      if(point)this.screenFurniture.push({...point,id:f.id,kind:f.kind,type:"furniture"});
     }
    }
   }
   for(const camp of this.sceneLife.deployments){
    const at=geoLocal(s.origin.lat,s.origin.lon,camp.lat,camp.lon,this.planet.radiusM);
    if(Math.abs(at.eastM-s.x)>radius||Math.abs(at.northM-s.z)>radius)continue;
    const x=at.eastM-this.cx,z=at.northM-this.cz;
    const cut=camp.kind==="tent"&&this.sceneLife.insideTentId===camp.id;
    const mesh=this.campMeshes[cut?"tentCutaway":camp.kind];
    if(!mesh)continue;
    const model=multiply4(translate(x,camp.height,z),rotateY(camp.rotation||0));
    this.drawMesh(mesh,multiply4(vp,model),light,1,.72);
    const point=projectScreen(vp,[x,camp.height+(camp.kind==="tent"?1.20:.35),z]);
    if(point)this.screenCamps.push({...point,id:camp.id,kind:camp.kind,type:"camp"});
   }
  }
  groundedRampMesh(site,exterior=false){
   const toe=rampEndHeight((x,z)=>shipGroundHeight(this.terrain,site,x,z)),key=exterior?"exteriorRamp":"interiorRamp";
   if(this[key]?.toe!==toe){this[key]?.mesh.destroy();this[key]={toe,mesh:new Mesh(this.gl,exterior?spacecraftGroundGeometry(true,true,toe):sharedShipInteriorGeometry(true,toe),exterior)};}
   return this[key].mesh;
  }
  drawHangarBuggy(vp){
   const buggy=this.hangarBuggy?.();if(!buggy)return;
   const t=buggy.turntable,light=[.72,.9,1],radius=t.radius;
   const draw=(shape,root,x,y,z,w,h,d,color,yaw=0)=>{
    const mesh=this.ownerPrimitiveMeshes[shape];if(!mesh)return;
    const model=multiply4(root,multiply4(translate(x,y,z),multiply4(rotateY(yaw),scale3(w,h,d))));
    this.drawMesh(mesh,multiply4(vp,model),light,1,.86,color);
   };
   const root=translate(CAROUSEL.x,0,CAROUSEL.z),parent=multiply4(root,rotateY(-buggy.carousel.currentAngle));
   draw("cylinder",root,0,.001,0,CAROUSEL.radius*2,.012,CAROUSEL.radius*2,[.48,.33,.12]);
   draw("cylinder",parent,0,.005,0,CAROUSEL.radius*2-.13,.016,CAROUSEL.radius*2-.13,[.16,.23,.28]);
   for(let k=0;k<24;k++){const a=k*Math.PI/12,r=CAROUSEL.radius-.17;draw("cube",parent,Math.sin(a)*r,.023,Math.cos(a)*r,.08,.012,.29,k%2?[.18,.25,.28]:[.91,.66,.18],a);}
   draw("cylinder",root,0,.021,0,2*CAROUSEL.hub,.018,2*CAROUSEL.hub,[.42,.51,.55]);
   for(const i of CAROUSEL_SLOTS.keys())if(i>0){const p=buggy.carousel.slot(i),base=translate(p.x,0,p.z),child=multiply4(base,rotateY(-p.yaw));
    draw("cylinder",base,0,.021,0,2*radius,.015,2*radius,[.59,.42,.13]);
    draw("cylinder",child,0,.027,0,2*radius-.16,.018,2*radius-.16,[.29,.37,.40]);
    draw("cube",child,0,.05,0,.07,.009,2.72,[.39,.8,.78]);draw("cube",child,0,.052,-1.28,.95,.012,.08,[.87,.7,.25]);}
   const fixed=translate(t.x,.022,t.z),disk=multiply4(fixed,rotateY(buggy.turntableAngle));
   // Recessed-looking flush annulus, moving steel disk and fixed warning markings.
   draw("cylinder",fixed,0,.002,0,2*radius,.014,2*radius,[.48,.33,.12]);
   draw("cylinder",disk,0,.005,0,2*radius-.16,.018,2*radius-.16,[.22,.29,.33]);
   for(let n=0;n<16;n++){
    const a=n*Math.PI/8,x=Math.sin(a)*(radius-.045),z=-Math.cos(a)*(radius-.045);
    draw("cube",fixed,x,.019,z,.12,.008,.065,n%2?[.12,.15,.17]:[.95,.65,.17],a);
   }
   for(let n=0;n<8;n++){
    const a=n*Math.PI/4,x=Math.sin(a)*.98,z=-Math.cos(a)*.98;
    draw("cube",disk,x,.025,z,.025,.006,1.45,[.37,.49,.54],a);
   }
   draw("cube",disk,0,.027,0,.065,.009,1.85,[.46,.78,.82]);
   // Stationary exit chevron points at the centre of the stern hatch.
   const exitMark=multiply4(fixed,rotateY(-t.yaw));
   draw("cube",exitMark,0,.017,-radius-.23,.065,.010,.35,[.31,.88,.74]);
   for(const side of [-1,1])draw("cube",exitMark,side*.13,.017,-radius-.36,.055,.010,.25,[.31,.88,.74],side*.8);
   this.drawBuggyParts(vp,buggy.visualParts(),buggy);
  }
  drawMechPilot(pilotEntry,vp,dt,suitOn){
   if(pilotEntry){
    if(pilotEntry.concealed)return;
    const {pose,pos,yaw}=pilotEntry;
    const base=multiply4(translate(...pos),multiply4(rotateY(yaw),rotX(.10*pose.grip)));
    if(!this.drawAvatarV10("player",vp,base,[.72,.9,1],dt,{motion:pose.sit>0?"Seated":pose.walking?"walk":"idle",moving:pose.walking,gesture:pose.grip>0?{motion:"mech_ladder",time:pose.phase,grip:pose.grip}:null,spaceSuit:suitOn,seatBlend:pose.sit,shipSeatTop:pose.sit>0?.53:undefined})){
     this.drawArticulated(vp,translate(...pos),{yaw,moving:pose.walking||pose.grip>0,totalDistanceM:pose.climb*2,walkSpeed:1.6},[.72,.9,1],dt,this.animator,this.expression,{action:pose.sit>0?"sit":"idle",progress:pose.enter});
    }
   }
  }
  drawMechWeapons(mech){
   const gl=this.gl,aspect=gl.drawingBufferWidth/gl.drawingBufferHeight;
   const p=mech.pose,gear={...mech.gear};
   if(mech.cargo)delete gear[mech.cargo.hand??"hand"];
   const tips={},parts=cockpitWeapons({...p,...gear},aspect,tips);
   if(!parts.length)return;
   const projection=perspective(74*DEG,aspect,.04,6);
   // Give the cockpit foreground a small depth interval, preserving self-occlusion.
   gl.depthRange(0,.015);
   try{
    for(const q of parts){
     const mesh=this.ownerPrimitiveMeshes[q.shape];if(!mesh)continue;
     const rotation=multiply4(rotateY(q.ry??0),rotX(q.rx??0));
     const local=multiply4(translate(0,-q.h/2,0),scale3(q.w,q.h,q.d));
     const model=multiply4(translate(q.x,q.y,q.z),multiply4(rotation,local));
     this.drawMesh(mesh,multiply4(projection,model),[.72,.9,1],1,.78,q.color,q);
    }
   }finally{gl.depthRange(0,1);}
   return Object.fromEntries(Object.entries(tips).map(([slot,tip])=>[slot,projectScreen(projection,tip)]));
  }
  drawBuggyParts(vp,parts,buggy){
   const cache=this.buggyCadMeshes??=new Map(),active=new Set(parts.filter(p=>p.cadMesh).map(p=>p.cadMesh));
   for(const [key,mesh] of cache){if(!active.has(key)){mesh?.destroy();cache.delete(key);}}
   const selected=this.hangarBuggyControl?.()?.maintenanceSelection;
   const selectedBolt=this.hangarBuggyControl?.()?.maintenanceBolt;
   const highlight=[1,.79,.23];
   const mech=this.hangarBuggyControl?.()?.activeMech;
   let tips;
   if(mech?.firstPerson&&!this.xrView&&mech.pose.engine&&!(mech.pose.bootRemaining>0)&&parts.some(q=>q.id===mech.id+"-mech-frame"))tips=this.drawMechWeapons(mech);
   const transparent=[],jets=[];
   for(const p of parts){
    // Keep the cockpit viewing aperture clear of the external shock shell.
    if(mech?.firstPerson&&p.id?.startsWith(mech.id+"-mech-shotFx-")&&p.details?.[0]?.jet)continue;
    if(mech?.firstPerson&&p.id?.startsWith(mech.id+"-mech-")&&!p.id.endsWith("-landingFx")&&(!p.id.includes("-shotFx-")||p.id.includes("-shotFx-flash-")))continue;
    const selectedPart=p.id===selectedBolt||p.id===selected||(selected==="engine"&&buggy.floor.engine?.location==="mounted"&&buggy.floor.engine.parts.some(part=>part.id===p.id));
    if(p.fastenerType){
     this.buggyFastenerMeshes??=Object.fromEntries(FASTENER_SHAPES.map(type=>[type,new Mesh(this.gl,fastenerGeometry(type))]));
     const mesh=this.buggyFastenerMeshes[p.fastenerType];if(!mesh)continue;
     const axis=p.axis==="x"?rotZ(-(p.axisSign??1)*Math.PI/2):rotateY(0);
     const rotation=multiply4(rotateY(p.yaw??0),multiply4(axis,rotateY(p.spin??0)));
     const matrix=multiply4(translate(p.x,p.y,p.z),multiply4(rotation,scale3(p.w,p.h,p.d)));
     this.drawMesh(mesh,multiply4(vp,matrix),[.72,.9,1],1,.86,selectedPart?highlight:p.color);
     continue;
    }
    if(p.details?.length&&!p.cadMesh){
     // Root is the wheel centre (not its inner face), so front wheels steer in place.
     const root=multiply4(translate(p.x,p.y,p.z),multiply4(rotateY(p.yaw??0),multiply4(rotX(p.pitch??0),multiply4(rotZ(-(p.bank??0)),multiply4(rotateY(p.steer??0),rotX(p.wheelAngle??0))))));
     for(const q of p.details){
      const mesh=this.ownerPrimitiveMeshes[q.jet?.[2]>1?"air-"+q.shape:q.shape];if(!mesh)continue;
      const rotation=q.rz!=null?rotZ(q.rz):multiply4(rotateY(q.ry??0),q.axis==="x"?rotZ(-Math.PI/2):rotX(q.rx??0));
      const scale=scale3(q.w,q.h,q.d),local=q.center?multiply4(translate(0,-q.h/2,0),scale):scale;
      const m=multiply4(root,multiply4(translate(q.x,q.y,q.z),multiply4(rotation,local)));
      if(q.jet){jets.push({mesh,m,q});continue;}
      if(q.alpha<1){transparent.push({mesh,m,q});continue;}
      const clip=multiply4(vp,m);
      if(p.tracer&&mech?.firstPerson&&!this.xrView)alignCockpitTracer(clip,vp,tips?.[p.tracer.slot],p.tracer,q.d);
      this.drawMesh(mesh,clip,[.72,.9,1],1,.86,selectedPart?highlight:q.color,selectedPart?null:q);
     }
     continue;
    }
    if(p.cadMesh&&!cache.has(p.cadMesh)){try{cache.set(p.cadMesh,new Mesh(this.gl,cadMeshGeometry(p.cadMesh)));}catch{cache.set(p.cadMesh,null);}}
    const mesh=p.cadMesh?cache.get(p.cadMesh):this.ownerPrimitiveMeshes[p.shape];if(!mesh)continue;
    const spin=rotX(p.wheelAngle??0),turn=multiply4(rotateY(p.yaw??0),multiply4(rotX(p.pitch??0),rotateY(p.steer??0)));
    const rotation=p.cadAxis==="x"?multiply4(turn,spin):multiply4(turn,p.axis==="x"?multiply4(spin,rotZ(-Math.PI/2)):rotateY(0));
    const shape=scale3(p.w,p.h,p.d);
    // Lathe mesh is already X-axial; move its bottom-origin to the shaft centre.
    const local=p.cadAxis==="x"&&!p.detached?multiply4(translate(p.w/2,-p.h/2,0),shape):shape;
    // Gantry jaws and loose stock use a rigid quaternion about the same
    // geometric centre; legacy floor/vehicle parts keep their prior transform.
    const m=p.orientation?multiply4(translate(p.x,p.y+p.h/2,p.z),multiply4(quaternionMatrix(p.orientation),multiply4(translate(0,-p.h/2,0),shape))):
     multiply4(translate(p.x,p.y,p.z),multiply4(rotation,local));
    this.drawMesh(mesh,multiply4(vp,m),[.72,.9,1],1,.86,selectedPart?highlight:p.color);
   }
   if(transparent.length){
    const gl=this.gl,blend=gl.isEnabled(gl.BLEND),mask=gl.getParameter(gl.DEPTH_WRITEMASK);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    try{for(const {mesh,m,q} of transparent)this.drawMesh(mesh,multiply4(vp,m),[.72,.9,1],q.alpha,1,q.color);}
    finally{gl.depthMask(mask);if(!blend)gl.disable(gl.BLEND);}
   }
   this.drawExhaustJets(vp,jets);
  }
  advanceSpindle(anim,kind,machine,now){
   const phase=spindleState(anim.get(kind),machine,now);
   anim.set(kind,phase);
   if(machine)machine.visualStockPhase=phase.stock;
   return phase;
  }
  drawShipModelingBench(vp,vrControls=[]){
   const b=MODELING_BENCH,light=[.72,.9,1],draw=(shape,x,y,z,w,h,d,color,rotation=0)=>{const mesh=this.ownerPrimitiveMeshes[shape];if(mesh)this.drawMesh(mesh,multiply4(vp,multiply4(translate(x,y,z),multiply4(rotateY(rotation),scale3(w,h,d)))),light,1,.86,color);};
   if(this.monitorStory?.version===2&&this.monitorStory.stage!=="done"){
    const sm=STORY_SMELTER,stage=this.monitorStory.stage,heat=stage==="smelting"?Math.min(1,this.monitorStory.workElapsed/6):0;
    draw("cube",sm.x,0,sm.z,sm.width,.92,sm.depth,[.25,.36,.42]);
    draw("cylinder",sm.x,.92,sm.z,.7,.48,.7,[.53,.57,.63]);
    draw("cylinder",sm.x,1.40,sm.z,.47,.08,.47,[.28+.68*heat,.42-.22*heat,.45-.31*heat]);
    draw("cube",sm.x-.415,.78,sm.z,.035,.22,.30,stage==="smelting"?[.98,.43,.12]:[.18,.74,.58]);
    if(stage==="bar")draw("cylinder",sm.x,1.5,sm.z,.16,.28,.16,[.72,.75,.81]);
   }
   draw("cube",b.x,b.top-.10,b.z,b.width,.10,b.depth,[.27,.43,.51]);
   for(const dx of [-.53,.53])for(const dz of [-.59,.59])draw("cube",b.x+dx,0,b.z+dz,.10,b.top-.10,.10,[.36,.48,.54]);
   for(let i=-6;i<=6;i++)draw("cube",b.x+i*.10,b.top+.001,b.z,.003,.004,b.depth-.06,[.22,.76,.78]);
   for(let i=-7;i<=7;i++)draw("cube",b.x,b.top+.001,b.z+i*.10,b.width-.06,.004,.003,[.22,.76,.78]);
   const m=this.shipModeling?.(),assembly=m?.assembly,parts=m?.parts||[],assemblyParts=assembly?.parts||[],cache=this.benchCadMeshes??=new Map();
   const ab=ASSEMBLY_BENCH;
   draw("cube",ab.x,ab.top-.10,ab.z,ab.width,.10,ab.depth,[.45,.36,.24]);
   for(const dx of [-.53,.53])for(const dz of [-.59,.59])draw("cube",ab.x+dx,0,ab.z+dz,.10,ab.top-.10,.10,[.38,.43,.47]);
   for(let i=-6;i<=6;i++)draw("cube",ab.x+i*.10,ab.top+.001,ab.z,.003,.003,ab.depth-.06,[.85,.70,.36]);
   for(let i=-7;i<=7;i++)draw("cube",ab.x,ab.top+.001,ab.z+i*.10,ab.width-.06,.003,.003,[.85,.70,.36]);
   if(!this.assemblyDeskSign){const sign=builder();holoLetters(sign,"ASSEMBLY",0,.025,0,{size:.009,color:[.98,.83,.42]});this.assemblyDeskSign=new Mesh(this.gl,sign);}
   this.drawMesh(this.assemblyDeskSign,multiply4(vp,multiply4(translate(ab.x-.705,ab.top-.075,ab.z),rotateY(-Math.PI/2))),[1,1,1],1,1);
   const hp=HOTPLATE,h=m?.hotplate,heat=Math.max(0,Math.min(1,((h?.temperature??25)-25)/(HOTPLATE_TARGET-25))),button=hotplateButton();
   draw("cube",hp.x,.0,hp.z,hp.width,.88,hp.depth,[.26,.33,.37]);
   draw("cube",hp.x,.88,hp.z,.64,.07,.58,[.48,.53,.57]);
   draw("cube",hp.x,.95,hp.z,.46,.07,.44,[.25+.62*heat,.27-.12*heat,.29-.20*heat]);
   draw("cube",button.x,button.y-.025,button.z,.06,.05,.09,h?.enabled?[.2,.85,.45]:[.7,.35,.18]);
   if(h?.stage!=="idle"&&h){draw("cube",hp.x,hp.top,hp.z,.18,.012,.18,[.65,.69,.72]);if(h.operation==="release"||["cooling","done"].includes(h.stage)&&!h.cancelled)draw("cube",hp.x,hp.top+.012,hp.z,.125,.003,.125,[.92,.65,.21]);}
   const plateLabel=h?({idle:"LOAD",placed:"HEAT",heating:"HEATING",ready:h.operation==="release"?"MELT":"BOND",cooling:"COOLING",done:"RETURN"})[h.stage]:"HOT PLATE";
   const plateText="HOT PLATE "+plateLabel+" "+Math.round(h?.temperature??25)+"C";
   if(this.hotplateLabel?.key!==plateText){this.hotplateLabel?.mesh.destroy();const sign=builder();holoLetters(sign,plateText,0,.025,0,{size:.005,color:[1,.79,.45]});this.hotplateLabel={key:plateText,mesh:new Mesh(this.gl,sign)};}
   this.drawMesh(this.hotplateLabel.mesh,multiply4(vp,multiply4(translate(hp.x-.46,1.025,hp.z),rotateY(-Math.PI/2))),[1,1,1],1,1);
   if(m?.showDatums){
    const y=b.top+b.datumHeight,r=.09,t=.0015;
    const red=[.95,.30,.30],green=[.25,.85,.45],blue=[.30,.60,1],gold=[1,.82,.25];
    // CAD XY: horizontal; XZ and YZ: mutually perpendicular upright planes.
    for(const d of [-r,r]){
     draw("cube",b.x+d,y-t/2,b.z,t,t,2*r,blue);
     draw("cube",b.x,y-t/2,b.z+d,2*r,t,t,blue);
     draw("cube",b.x+d,y-r,b.z,t,2*r,t,green);
     draw("cube",b.x,y+d-t/2,b.z,2*r,t,t,green);
     draw("cube",b.x,y-r,b.z+d,t,2*r,t,red);
     draw("cube",b.x,y+d-t/2,b.z,t,t,2*r,red);
    }
    draw("cube",b.x,y-.003,b.z,.006,.006,.006,gold);
   }
   const machineParts=[],now=performance.now(),anim=this.machineAnimation??=new Map(),chips=this.machineChips??=new Map();
   const I=rotateY(0),mul=multiply4,rz=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]};
   const solid=(shape,point,size,color,rotation=I,center=false)=>{
    const mesh=this.ownerPrimitiveMeshes[shape];if(!mesh)return;
    const shift=center?translate(0,-size[1]/2,0):translate(0,0,0);
    const matrix=mul(translate(...point),mul(rotation,mul(shift,scale3(...size))));
    this.drawMesh(mesh,mul(vp,matrix),light,1,.86,color);
   };
   for(const [kind,station] of Object.entries(MACHINES)){
    const {x,z,width,depth}=station,machine=m?.machines?.[kind],body=[.24,.40,.39],metal=[.63,.68,.72],dark=[.12,.18,.20],gold=[.88,.69,.28];
    const pose=machinePoseFor(machine,station,kind),[ox,oy,oz]=pose.origin,[tx,ty,tz]=pose.tip;
    const phase=this.advanceSpindle(anim,kind,machine,now);
    draw("cube",x,0,z,width,.78,depth,body);draw("cube",x,.78,z,width,.10,depth,metal);
    if(kind==="lathe"){
     const [sx,sy,sz]=pose.stock,live=isLive(machine?.tool),auto=machine?.automation,u=auto?auto.elapsed/auto.duration:0,atc=auto?.kind==="atc",work=auto?.kind==="work",exchange=work&&auto.style==="spindle"?auto.pose:null,chain=!!machine?.chainRack,armMounted=!!(machine?.manualGripper||exchange?.gripper),moving=atc&&u>=.4;
     draw("cube",x,.88,z,1.20,.045,1.34,dark);
     draw("cube",sx,.925,sz,.72,.055,1.04,metal);
     for(const dx of [-.25,0,.25])draw("cube",sx+dx,.981,sz,.008,.005,.95,dark);
     draw("cube",x+.58,.88,z,.22,1.22,.43,body);
     draw("cube",x+.25,1.94,z,.82,.16,.34,body);
     draw("cube",ox+.13,1.30,oz,.07,.64,.10,metal);
     if(!machine?.fiveAxisMode){draw("cube",sx,.98,sz-.47,.54,.38,.29,body);draw("cube",sx,.98,sz+.47,.46,.19,.26,body);}
     for(const dx of [-.18,.18])draw("cube",sx+dx,.98,sz,.045,.035,.82,metal);
     const tilt=rotX((pose.bAngle??0)*Math.PI/180),chuckR=mul(tilt,mul(rz(phase.stock),rotX(Math.PI/2))),chuckShift=(120-(machine?.stockSize??120))*.0005;
     const tiltPoint=(dx,dy,dz)=>stockPoint(kind,{...pose,stockOffset:[0,0]},[dz*1000,dx*1000,dy*1000],0);
     const pivot=pose.bPivot??[sx,sy,sz-.1575+chuckShift];
     // The B bearing is fixed to the XY carriage; its shaft is parallel to machine Y (world X).
     solid("cube",[pivot[0],(pivot[1]+.98)/2,pivot[2]],[.28,Math.max(.04,pivot[1]-.98),.19],body,I,true);
     solid("cylinder",pivot,[.19,.26,.19],dark,rz(Math.PI/2),true);
     solid("cylinder",[pivot[0]-.135,pivot[1],pivot[2]],[.12,.012,.12],gold,rz(Math.PI/2),true);
     solid("cylinder",tiltPoint(0,0,-.125+chuckShift),[.20,.065,.20],metal,chuckR,true);
     const independent=machine?.chuckMode==="independent4",jawCount=independent?4:3,jawOrder=[0,2,1,3];for(let j=0;j<jawCount;j++){const a=phase.stock+j*2*Math.PI/jawCount,rad=independent?((machine.chuckJaws?.[jawOrder[j]]??machine.stockSize/2)*.001+.0225):((machine?.stockSize??120)*.0005+((exchange?exchange.clamped:machine?.clamped&&!(work&&u>.35&&u<.90)||work&&u>=.90) ? .011 : .032));
      solid("cube",tiltPoint(rad*Math.cos(a),rad*Math.sin(a),-.086+chuckShift),[.045,.028,.052],dark,mul(tilt,rz(a)),true);}
     if(machine?.runoutGauge){const g=machine.runoutGauge,rad=(g.reading??machine.stockSize/2)*.001,ax=g.axial*.001,baseRad=(machine.stockSize/2+95)*.001,stemEnd=baseRad-.028,stemLength=Math.max(.005,stemEnd-rad);solid("cube",tiltPoint(baseRad,0,ax),[.045,.06,.045],dark,tilt,true);solid("cylinder",tiltPoint(baseRad-.025,0,ax),[.048,.024,.048],metal,tilt,true);solid("cube",tiltPoint(rad+stemLength/2,0,ax),[stemLength,.006,.006],metal,tilt,true);if(g.reading!==null)solid("sphere",tiltPoint(rad,0,ax),[.006,.006,.006],gold,tilt,true);}
     {
      const [tx,ty,tz]=pose.millTip??[ox,oy+.065,oz],tool=machine?.fiveAxisMode?machine.tool:machine?.millTool??"live-mill",len=machine?.fiveAxisMode?.08:isTurning(tool)?.05:tool==="live-face"?.003:tool==="live-drill"?.06:.025,d=(machine?.diameter??20)*.001,r=rotateY(live?phase.tool:0);
      if(!moving&&!armMounted){if(tool==="probe"){solid("cylinder",[tx,ty+.043,tz],[.008,.074,.008],metal,I,true);solid("sphere",[tx,ty+.0025,tz],[.005,.005,.005],[.95,.28,.35],I,true);}else if(tool==="bore"){solid("cylinder",[tx,ty+.04,tz],[.012,.08,.012],metal,I,true);solid("cube",[tx,ty+.004,tz],[.016,.008,.009],gold,I,true);}else if((machine?.fiveAxisMode||machine?.toolPostAttached===false)&&isTurning(machine.tool)){solid("cube",[tx,ty+len/2,tz],[.024,len,.033],dark,I,true);solid("cube",[tx,ty,tz],[.014,.014,.019],gold,I,true);}else{solid("cylinder",[tx,ty+len/2,tz],[d,len,d],metal,r,true);solid("cube",[tx,ty+len/2,tz],[d*.20,len,d*.9],dark,r,true);}
      if(machine?.fiveAxisMode){const hy=ty+len+.023;solid("cylinder",[tx,hy,tz],[.064,.046,.064],metal,r,true);solid("cylinder",[tx,hy+.017,tz],[.082,.012,.082],dark,r,true);for(const sign of [-1,1]){const a=live?phase.tool:0;solid("cube",[tx+sign*.037*Math.cos(a),hy+.017,tz-sign*.037*Math.sin(a)],[.017,.014,.019],gold,r,true);}}
      }solid("cylinder",[tx,ty+len+.07,tz],[.062,.14,.062],metal,I,true);
      draw("cube",tx,ty+len+.14,tz,.20,.14,.20,body);
     }
     if(machine?.fiveAxisMode){
      const rackX=chain?x+.15:x+.43,rackZ=chain?z:z-.46,pockets=machine.chain?.pockets??FIVE_AXIS_HOLDERS.map(h=>h.tool),nSlots=pockets.length,chainShift=atc&&auto.style==="chain"?auto.chainFrom+chainTravel(auto.chainFrom,auto.chainTo,nSlots)*Math.max(0,Math.min(1,(u-.2)/.2)):machine.chain?.index??0,slotIndex=i=>{const a=Math.PI+2*Math.PI*(i-chainShift)/nSlots;return [rackX+.16*Math.cos(a),1.64,rackZ+.24*Math.sin(a)];},slot=h=>chain?slotIndex(Math.max(0,pockets.indexOf(h.tool))):[rackX,1.48,rackZ+(FIVE_AXIS_HOLDERS.indexOf(h)-(FIVE_AXIS_HOLDERS.length-1)/2)*.085],lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)));
      const holderDraw=(h,p)=>{solid("cylinder",p,[.064,.046,.064],metal,I,true);solid("cylinder",[p[0],p[1]+.017,p[2]],[.082,.012,.082],dark,I,true);solid("cube",[p[0]+.035,p[1]+.017,p[2]],[.012,.014,.017],gold,I,true);solid(h.rotary||h.tool==="probe"||h.tool==="bore"?"cylinder":"cube",[p[0],p[1]-.063,p[2]],[h.tool==="probe"?.008:.018,.08,h.tool==="probe"?.008:.018],h.rotary||h.tool==="probe"||h.tool==="bore"?metal:gold,I,true);if(h.tool==="probe")solid("sphere",[p[0],p[1]-.100,p[2]],[.005,.005,.005],[.95,.28,.35],I,true);};
      const link=(a,b,w,color)=>{const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d);if(l<.00001)return;const yaw=Math.atan2(d[0],d[2]),pitch=Math.atan2(Math.hypot(d[0],d[2]),d[1]);solid("cube",lerp(a,b,.5),[w,l,w],color,mul(rotateY(yaw),rotX(pitch)),true);};
      const grip=(p,closed)=>{solid("cube",[p[0],p[1]+.022,p[2]],[.065,.03,.065],gold,I,true);for(const sign of [-1,1])solid("cube",[p[0]+sign*(closed ? .041 : .065),p[1]-.004,p[2]],[.018,.045,.027],metal,I,true);};
      const drawFour=(p,closed,q)=>{const wx=(q?.depth??.12)/2+(closed?.006:.026),wz=(q?.height??.12)/2+(closed?.006:.026);solid("cylinder",[p[0],p[1]+.047,p[2]],[.072,.055,.072],metal,I,true);solid("cube",[p[0],p[1]+.014,p[2]],[Math.max(.07,2*wx+.018),.018,Math.max(.07,2*wz+.018)],gold,I,true);for(const sign of [-1,1]){solid("cube",[p[0]+sign*wx,p[1]-.009,p[2]],[.012,.042,.018],metal,I,true);solid("cube",[p[0],p[1]-.009,p[2]+sign*wz],[.018,.042,.012],metal,I,true);}};
      if(chain){for(let i=0;i<32;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16;link([rackX+.16*Math.cos(a),1.70,rackZ+.24*Math.sin(a)],[rackX+.16*Math.cos(b),1.70,rackZ+.24*Math.sin(b)],.024,dark);}}else draw("cube",rackX,1.34,rackZ,.18,.07,FIVE_AXIS_HOLDERS.length*.085+.03,dark);
      if(chain){for(let i=0;i<nSlots;i++){const p=slotIndex(i),tool=pockets[i];solid("cylinder",[p[0],p[1]+.043,p[2]],[.066,.015,.066],dark,I,true);if(!tool||moving&&i===auto.chainTo)continue;if(tool===GRIPPER)drawFour([p[0],p[1]-.105,p[2]],false,{depth:.065,height:.065});else{const h=FIVE_AXIS_HOLDERS.find(h=>h.tool===tool);if(h)holderDraw(h,p);}}}else{for(const h of FIVE_AXIS_HOLDERS){const p=slot(h);if(h.id===machine.holder?.id&&!armMounted||moving&&h.id===auto.to.id)continue;holderDraw(h,p);}if(!armMounted)drawFour([rackX-.1,1.48,rackZ-.33],false,{depth:.065,height:.065});}
      if(machine.manualGripper)drawFour(pose.millTip,machine.gripperClosed,machine.preview);
      const idle=[x+.35,1.65,z-.64];
      if(atc&&auto.style==="chain"){
       const tip=pose.millTip,sp=[tip[0],tip[1]+.104,tip[2]],oldSlot=slotIndex(auto.chainTo),nextSlot=oldSlot;
       if(moving){const t=Math.max(0,Math.min(1,(u-.4)/.46)),v=t,side=.055*Math.sin(Math.PI*t),p=lerp(sp,oldSlot,t),q=lerp(nextSlot,sp,v);p[2]+=side;q[2]-=side;const pivot=[(p[0]+q[0])/2,Math.max(p[1],q[1])+.04,(p[2]+q[2])/2];link([rackX,1.78,rackZ],pivot,.03,body);link(pivot,p,.025,gold);link(pivot,q,.025,gold);grip(p,t<.95);grip(q,t<.95);holderDraw(auto.from,p);holderDraw(auto.to,q);}
      }else if(atc){
       const tip=pose.millTip,oldLen=.08,sp=[tip[0],tip[1]+oldLen+.024,tip[2]],rp=slot(auto.to),mid=lerp(sp,rp,.5),t=Math.max(0,Math.min(1,(u-.46)/.22)),a=Math.PI*t,dx=sp[0]-mid[0],dz=sp[2]-mid[2],dy=sp[1]-mid[1];
       let p=[mid[0]+dx*Math.cos(a)+dz*Math.sin(a),mid[1]+dy*Math.cos(a)-.07*Math.sin(a),mid[2]+dz*Math.cos(a)-dx*Math.sin(a)],q=[2*mid[0]-p[0],2*mid[1]-p[1],2*mid[2]-p[2]];
       if(u<.4){const k=(u-.2)/.2;p=lerp(idle,sp,k);q=lerp(idle,rp,k);}else if(u<.46){const drop=.045*Math.min(1,(u-.4)/.06);p=[sp[0],sp[1]-drop,sp[2]];q=[rp[0],rp[1]-drop,rp[2]];}else if(u>=.68){p=lerp(rp,slot(auto.from),(u-.68)/.18);q=sp;}
       const pivot=[(p[0]+q[0])/2,Math.max(p[1],q[1])+.055,(p[2]+q[2])/2];link([rackX,1.78,rackZ],pivot,.045,body);link(pivot,p,.032,metal);link(pivot,q,.032,metal);grip(p,u>=.4&&u<.86);grip(q,u>=.4&&u<.86);
       if(moving){holderDraw(auto.from,p);holderDraw(auto.to,q);}
      }else if(!chain){link([rackX,1.78,rackZ],idle,.042,body);grip(idle,false);}
      if(!exchange){for(const dy of [-140,140])draw("cube",pose.stock[0]+dy*.001,.982,pose.stock[2]+(97.5+machine.stockSize/2)*.001,.135,.025,.135,dark);}
      if(auto?.kind==="probe"){const completed=auto.operation==="z"?Math.floor(auto.elapsed/.32)>=2?1:0:Math.max(0,Math.floor((auto.elapsed/.32-2)/5));const contacts=Array.isArray(auto.result?.contacts)?auto.result.contacts:[];for(const q of contacts.slice(0,completed).filter(q=>Array.isArray(q?.point)&&q.point.length===3&&q.point.every(Number.isFinite))){const pt=[pose.stock[0]+q.point[1]*.001,pose.stock[1]+q.point[2]*.001,pose.stock[2]+q.point[0]*.001];solid("sphere",pt,[.008,.008,.008],[.25,.95,.85],I,true);}}if(exchange){
       const world=p=>p.map((v,i)=>pose.origin[i]+v*.001),rotation=mul(rotX(-Math.PI/2),rotateY(-Math.PI/2)),put=(q,c)=>{if(q&&c){const pt=world(c);machineParts.push({q,point:pt.map((v,i)=>v-rotation[4+i]*q.height/2),rotation});}};
       const nest=(q,c)=>{const pt=world(c);draw("cube",pt[0],pose.origin[1]-.101,pt[2],.135,.025,.135,dark);};nest(auto.incoming,exchange.inNest);nest(auto.old,exchange.outNest);
       if(exchange.oldOwner!=="chuck")put(auto.old,exchange.oldCenter);put(auto.incoming,exchange.newCenter);
       const q=exchange.oldOwner==="chuck"||exchange.oldOwner==="gripper"?auto.old:auto.incoming;

       if(exchange.gripper)drawFour(pose.millTip,exchange.closed,q);
      }else if(work){const home=[x+.48,1.05,z+.58],table=stockPoint(kind,pose,[0,0,0],0),tray=[x+.40,1.10,z+.66],out=[x+.40,1.10,z+.86],lift=p=>[p[0],p[1]+.19,p[2]],route=(a,b,t)=>t<.25?lerp(a,lift(a),t*4):t<.75?lerp(lift(a),lift(b),(t-.25)*2):lerp(lift(b),b,(t-.75)*4);let hand;
       if(u<.35)hand=lerp(home,table,(u-.2)/.15);else if(u<.52&&auto.hasOld)hand=route(table,out,(u-.35)/.17);else if(u<.63)hand=auto.hasOld?lerp(out,tray,(u-.52)/.11):lerp(table,tray,(u-.35)/.28);else if(u<.9)hand=route(tray,table,(u-.63)/.27);else hand=lerp(table,home,(u-.9)/.1);
       const elbow=[home[0]-.10,Math.max(1.49,hand[1]+.12), (home[2]+hand[2])/2],shoulder=[home[0],1.28,home[2]];solid("cylinder",home,[.18,.13,.18],dark,I,true);link(home,shoulder,.09,body);link(shoulder,elbow,.065,gold);link(elbow,hand,.055,gold);solid("sphere",elbow,[.085,.085,.085],metal,I,true);grip(hand,u>=.35&&u<.52||u>=.63&&u<.90);
       draw("cube",tray[0],tray[1]-.11,tray[2]+.1,.26,.05,.42,dark);
       if(auto.incoming){const q=auto.incoming,center=u<.63?tray:u<.9?hand:table,rotation=mul(rotX(Math.PI/2),rotateY(-Math.PI/2));machineParts.push({q,point:center.map((v,i)=>v-rotation[4+i]*q.height/2),rotation});}
       if(auto.hasOld&&machine.preview&&u>=.35){const q=machine.preview,center=u<.52?hand:out,rotation=mul(rotX(Math.PI/2),rotateY(-Math.PI/2));machineParts.push({q,point:center.map((v,i)=>v-rotation[4+i]*q.height/2),rotation});}
      }
     }
     if(machine?.toolPostAttached!==false){
     const [tx,ty,tz]=pose.latheTip??pose.tip,tool=machine?.latheTool??"turn";
     draw("cube",sx-.13,.98,tz,.32,.045,.17,dark);
     draw("cube",tx-.095,1.025,tz,.17,.045,.12,metal);
     if(isTurning(tool)||!machine){
      solid("cube",[tx-.045,ty,tz],[.09,.024,.033],dark,I,true);
      const t=tool,r=Math.min(machine?.profileSize??5,(machine?.diameter??20)/2)*.001;
      if(t==="fillet"||t==="sphere")solid("sphere",[tx,ty,tz],[2*r,2*r,2*r],gold,I,true);
      else solid("cube",[tx,ty,tz],[.014,.014,t==="chamfer"?2*r:.019],gold,t==="chamfer"?rotateY(Math.PI/4):I,true);
     }else{
      const a=machine.angle*Math.PI/180,rot=rotX(Math.PI/2+a),r=mul(rot,rotateY(live?0:phase.tool)),len=.06,center=[tx,ty-Math.sin(a)*len/2,tz+Math.cos(a)*len/2],d=machine.diameter*.001;
      solid("cylinder",center,[d,len,d],metal,r,true);
      solid("cube",center,[d*.18,len,d*.90],dark,r,true);
     }}
    }else{
     draw("cube",x+.43,.88,z,.32,.96,.47,body);
     draw("cube",x+.04,1.64,z,.78,.22,.45,body);
     const [sx,,sz]=pose.stock;
     draw("cube",ox,.88,sz,.72,.055,.42,dark);
     draw("cube",sx,.935,sz,.60,.065,.40,metal);
     for(const dx of [-.20,0,.20])draw("cube",sx+dx,1.001,sz,.007,.003,.38,dark);
     if(!machine?.waxBond&&!machine?.waxHotplate)for(const dz of [-1,1].map(sign=>sign*((machine?.stockSize??120)*.0005+.025)))draw("cube",sx,1.00,sz+dz,.20,.03,.025,machine?.clamped?metal:dark);
     const a=(machine?.angle??0)*Math.PI/180,r=mul(rz(a),rotateY(phase.tool)),len=machine?.tool==="face"?.003:machine?.tool==="mill"?.025:.06,d=(machine?.diameter??20)*.001;
     const center=[tx-Math.sin(a)*len/2,ty+Math.cos(a)*len/2,tz];
     solid("cylinder",center,[d,len,d],metal,r,true);
     solid("cube",center,[d*.18,len,d*.95],dark,r,true);
     const head=[tx-Math.sin(a)*(len+.095),ty+Math.cos(a)*(len+.095),tz];
     solid("cylinder",head,[.075,.19,.075],metal,rz(a),true);
     draw("cube",ox+.04,ty+.23,tz,.24,.17,.24,body);
    }
    for(const c of [...handwheelPoints(kind),...spindleHandwheelPoints(kind)]){
     draw("cube",c.x,c.y-.016,c.z,.040,.032,.095,dark);
     const angle=machineDialAngle(machine,c.axis);solid("cube",[c.x,c.y,c.z],[.026,.094,.020],metal,rotX(angle),true);
     draw("sphere",c.x-.021,c.y+.042*Math.cos(angle),c.z+.042*Math.sin(angle),.029,.029,.029,gold);
    }
    const btnColor={"nc-menu":[.2,.65,.95],"nc-stop":[.95,.25,.2],"probe-menu":[.2,.85,.8],"probe-parallel":[.2,.85,.8],"probe-center":[.2,.85,.8],"probe-z":[.2,.85,.8],"c-start":[.18,.85,.38],"c-stop":[.93,.25,.22],clamp:[.85,.67,.25],unclamp:[.46,.67,.90],start:[.18,.85,.38],stop:[.93,.25,.22],"lathe-start":[.18,.85,.38],"lathe-stop":[.93,.25,.22],"mill-start":[.18,.85,.38],"mill-stop":[.93,.25,.22],tool:[.38,.65,.95],angle:[.72,.40,.92],load:[.8,.8,.8],store:[.20,.82,.82],"inv-next":[.38,.65,.95],mount:[.22,.9,.9],preview:[.22,.9,.9],zoom:machine?.zoomWorkpiece?[.25,.95,.55]:[.35,.55,.65]};
    draw("cube",station.x-.74,.67,station.z,.055,.19,kind==="lathe"?.76:.64,dark);
    for(const c of machineButtonPoints(kind,machine))draw("cube",c.x,c.y-.017,c.z,.043,.034,.065,btnColor[c.id]);
    // Stereo world-space labels use the same projected controls, not an invisible DOM overlay.
    const labelCache=this.workshopLabelMeshes??=new Map(),names={"nc-menu":"NC","nc-stop":"NC STOP","probe-menu":"MEASURE","probe-parallel":"PARALLEL","probe-center":"XY CENTER","probe-z":"Z TOUCH","c-start":"C ON","c-stop":"C OFF",clamp:"LOCK",unclamp:"UNLOCK",start:"START",stop:"STOP","lathe-start":"LATHE ON","lathe-stop":"LATHE OFF","mill-start":"MILL ON","mill-stop":"MILL OFF",preview:"INSPECT",load:"NEW",angle:"ANGLE",store:"STORE",mount:"MOUNT",tool:"TOOL","inv-next":"INV",zoom:"ZOOM"};
    for(const c of [...handwheelPoints(kind),...spindleHandwheelPoints(kind),...machineButtonPoints(kind,machine)]){
     const label=c.id==="probe-menu"?(machine?.probeMenuOpen?"CLOSE":"MEASURE"):c.id==="tool"?(machine?.tool??"TOOL").replace("live-","L-").toUpperCase():c.id==="inv-next"?"INV "+(machine?.inventoryIndex??0)+"/"+(machine?.inventoryTotal??0):c.id==="zoom"?(machine?.zoomWorkpiece?"ZOOM ON":"ZOOM OFF"):names[c.id]??c.id;
     if(!labelCache.has(label)){const b=builder();holoLetters(b,label,0,.025,0,{size:.006,color:[.68,.95,1]});labelCache.set(label,new Mesh(this.gl,b));}
     const panelY=c.y+(c.axis===undefined?.030:.058);
     solid("cube",[c.x-.035,panelY-.003,c.z],[.005,.018,.084],[.08,.22,.28],I,true);
     this.drawMesh(labelCache.get(label),mul(vp,mul(translate(c.x-.039,panelY,c.z),rotateY(-Math.PI/2))),[1,1,1],1,1);
    }
    if(machine?.preview&&!(machine.automation?.kind==="work"&&(machine.automation.style==="spindle"?machine.automation.pose?.oldOwner!=="chuck":machine.automation.elapsed/machine.automation.duration>=.35))){const q=machine.preview,base=[(q.min[0]+q.max[0])/2,(q.min[1]+q.max[1])/2,q.min[2]],grip=machine.inspectionGrip?.point;
     let point=stockPoint(kind,pose,base,phase.stock),rotation=kind==="lathe"?mul(rotX((pose.bAngle??0)*Math.PI/180),mul(rz(phase.stock),rotateY(-Math.PI/2))):I;
     if(machine.waxHotplate){point=[HOTPLATE.x,HOTPLATE.top+.015,HOTPLATE.z];rotation=I;}else if(machine.waxBond&&kind==="mill"){draw("cube",point[0],point[1]-.003,point[2],q.width,.003,q.depth,[.92,.65,.21]);}
     if(grip){rotation=grip.rotation??rotateY(grip.yaw??0);point=[grip.x-rotation[4]*q.height/2,grip.y-rotation[5]*q.height/2,grip.z-rotation[6]*q.height/2];}
     const lesson=this.monitorStory;
     if(kind==="lathe"&&lesson?.stage==="cutting"&&lesson.cutStep>=10){
      const step=lesson.cutStep-10,path=toolPath(step,Math.min(1,lesson.workElapsed/.45));
      if(step===0)path[1]=39;
      const tip=stockPoint(kind,pose,path,phase.stock);
      const side=step===0||step>=2&&step<10;
      const angle=side?Math.atan2(tip[1]-pose.stock[1],tip[0]-pose.stock[0]):0;
      const axis=side?[Math.cos(angle),Math.sin(angle),0]:[0,0,1];
      const size=step===1?.026:side?.016:.008;
      solid("cylinder",tip.map((v,i)=>v+axis[i]*.08),[size,.16,size],[.9,.67,.29],side?rz(angle-Math.PI/2):rotX(Math.PI/2),true);
     }
     machineParts.push({q,point,rotation});
     if(machine.zoomWorkpiece&&!grip&&!machine.waxHotplate){const view=machine.zoomView??{yaw:0,pitch:0},turn=mul(rotateY(view.yaw),rotX(view.pitch)),zoomRotation=mul(turn,rotation),zoom=zoomWorkpiecePose(station,q,zoomRotation);if(zoom){machineParts.push({q,point:zoom.point,rotation:zoomRotation,factor:zoom.factor});const center=zoom.point.map((v,i)=>v+zoomRotation[4+i]*q.height*zoom.factor/2),origin=stockPoint(kind,pose,base.map((v,i)=>i===2?v+q.height*500:v),phase.stock),tip=pose.tip;if(tip&&Math.hypot(...tip.map((v,i)=>v-origin[i]))<machine.stockSize*.0011){const d=tip.map((v,i)=>(v-origin[i])*zoom.factor),shift=[0,1,2].map(i=>turn[i]*d[0]+turn[4+i]*d[1]+turn[8+i]*d[2]),t=center.map((v,i)=>v+shift[i]),width=Math.max(.003,Math.min(.04,machine.diameter*.001*zoom.factor));const latheTool=kind==="lathe"&&!String(machine.tool).startsWith("live-");const axis=latheTool?[-1,0,0]:[0,1,0],dir=[0,1,2].map(i=>turn[i]*axis[0]+turn[4+i]*axis[1]+turn[8+i]*axis[2]),len=.028*zoom.factor;solid("cube",t.map((v,i)=>v+dir[i]*len/2),latheTool?[len,.008*zoom.factor,.008*zoom.factor]:[width,len,width],[.9,.65,.3],turn,true);}const key="ZOOM X"+zoom.factor.toFixed(1);if(!labelCache.has(key)){const b=builder();holoLetters(b,key,0,.025,0,{size:.007,color:[.68,.95,1]});if(labelCache.size>256){for(const [k,v] of labelCache)if(k.startsWith("ZOOM X")){v.destroy();labelCache.delete(k);}}labelCache.set(key,new Mesh(this.gl,b));}this.drawMesh(labelCache.get(key),mul(vp,mul(translate(station.x-.40,1.57,station.z+.25),rotateY(-Math.PI/2))),[1,1,1],1,1);}}

     const labels=this.workshopInspectionLabels??=new Map();
     if(grip||vrControls.some(c=>c.kind===kind)){const lines=["X"+(q.width*1000).toFixed(3),"Y"+(q.depth*1000).toFixed(3),"Z"+(q.height*1000).toFixed(3),(machine.precision&&kind==="mill"?"Z ":machine.grid.local?"MIN ":"MM ")+machine.resolution.toFixed(3)],key=lines.join("|");let entry=labels.get(kind);if(entry?.key!==key){entry?.mesh.destroy();const b=builder();lines.forEach((line,i)=>holoLetters(b,line,0,.055-i*.025,.006,{size:.0037,color:[.68,.95,1]}));entry={key,mesh:new Mesh(this.gl,b)};labels.set(kind,entry);}const p=grip?[grip.x-.11,grip.y+.12,grip.z]:[station.x-.32,1.28,station.z+.58];solid("cube",p,[.009,.115,.19],[.08,.22,.28],I,true);this.drawMesh(entry.mesh,mul(vp,mul(translate(p[0]-.006,p[1],p[2]),rotateY(-Math.PI/2))),[1,1,1],1,1);}
     else if(labels.has(kind)){labels.get(kind).mesh.destroy();labels.delete(kind);}
    }
    // Instrument rack and measurement overlays, aligned to the actual stock surface.
    const beam=(a,b,w,d,tint)=>{const delta=b.map((v,i)=>v-a[i]),l=Math.hypot(...delta);if(l<1e-6)return;const u=delta.map(v=>v/l),ref=Math.abs(u[0])<.8?[1,0,0]:[0,0,1],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],v=cross(u,ref),n=Math.hypot(...v),z=v.map(x=>x/n),x=cross(u,z),rot=[...x,0,...u,0,...z,0,0,0,0,1];solid("cube",a.map((v,i)=>(v+b[i])/2),[w,l,d],tint,rot,true);};
    const gaugeDraw=(type,a,b,offset)=>{
     const c=a.map((v,i)=>v+offset[i]),d=b.map((v,i)=>v+offset[i]),silver=[.76,.82,.84],black=[.16,.20,.23];
     if(type==="indicator"){beam(a,c,.006,.006,silver);solid("cylinder",c,[.045,.012,.045],silver,rotX(Math.PI/2),true);solid("cylinder",[c[0],c[1],c[2]+.007],[.038,.004,.038],[.92,.92,.86],rotX(Math.PI/2),true);const angle=(machine?.gauge?.value??0)*Math.PI*2;beam([c[0],c[1],c[2]+.01],[c[0]+Math.sin(angle)*.014,c[1]+Math.cos(angle)*.014,c[2]+.01],.002,.002,black);}
     else{beam(c,d,.012,.007,silver);beam(a,c,.009,.009,silver);beam(b,d,.009,.009,silver);if(type==="caliper"){const center=c.map((v,i)=>(v+d[i])/2);solid("cube",center,[.030,.018,.014],black,I,true);}else{const mid=c.map((v,i)=>(v+d[i])/2);solid("cube",mid,[.025,.022,.018],black,I,true);}}
    };
    for(const type of GAUGES){const r=rackPoint(station,type);draw("cube",r.x,r.y-.055,r.z,.11,.025,.10,dark);draw("cube",r.x,r.y-.025,r.z,.05,.025,.055,[.32,.65,.68]);}
    if(machine?.gauge&&!machine.running){const g=machine.gauge,[a,b]=g.contacts.map(p=>stockPoint(kind,pose,p,phase.stock)),offset=g.axis===2?(kind==="lathe"?[-.065,0,0]:[.065,0,0]):[0,.065,0];gaugeDraw(g.kind,a,b,offset);for(const p of [a,b])solid("sphere",p,[.008,.008,.008],[.25,.95,.95],I,true);}

    const event=machine?.cutEvent;
    if(!event)chips.delete(kind);
    else if(chips.get(kind)?.id!==event.id){const point=kind==="lathe"&&isTurning(machine.tool)?pose.tip:stockPoint(kind,pose,event.point,phase.stock);chips.set(kind,{id:event.id,event,point,at:now});}
    const batch=chips.get(kind);if(batch)for(const c of chipParticles(batch.event,batch.point,(now-batch.at)*.001))solid("cube",[c.x,c.y,c.z],[c.size,c.size*.6,c.size*2.8],c.color,rz(c.angle),true);
   }
   const shelf=WORKPIECE_SHELF;for(const dx of [-shelf.width/2,shelf.width/2])for(const dz of [-shelf.depth/2,shelf.depth/2])draw("cube",shelf.x+dx,0,shelf.z+dz,.04,1.54,.04,[.34,.43,.46]);for(const y of shelf.levels)draw("cube",shelf.x,y,shelf.z,shelf.width,.035,shelf.depth,[.45,.52,.55]);for(const [i,q] of (m?.shelfParts??[]).entries())if(q){const origin=shelfSlot(i);if(q.assemblyParts){const f=q.factor;for(const p of q.assemblyParts){const point=[origin[0]+p.x*f,origin[1]+p.y*f,origin[2]+p.z*f];if(p.cadMesh)machineParts.push({q:p,point,rotation:rotateY(p.rotation),factor:f});else draw(p.shape,...point,p.width*f,p.height*f,p.depth*f,p.color,p.rotation);}}else machineParts.push({q,point:origin,rotation:I});}
   const activeBench=assembly?.showDatums?assembly:m,labelBench=activeBench?.station??b,j=activeBench?.jointFor?.(activeBench.selected),oldLabel=this.assemblyJointLabel;if(j&&activeBench.showDatums){const a=activeBench.parts.find(p=>p.id===j.a),lines=j.type==="fixed"?[j.feature==="bore"?"BORE FIXED":"FACE FIXED",j.axis.toUpperCase(),"GAP "+j.gapMM.toFixed(3)+" MM"]:j.type==="gear"?["GEAR "+j.teethA+":"+j.teethB,"R "+j.ratio.toFixed(3)]:["HOLE "+j.hole.diameter.toFixed(3),"SHAFT "+j.shaft.diameter.toFixed(3),"GAP "+j.fit.clearance.toFixed(3),"DEPTH "+(j.type==="screw"?screwDepth(j,j.value):j.type==="slider"?j.value:j.depth).toFixed(3)],key=lines.join("|");if(oldLabel?.key!==key){oldLabel?.mesh.destroy();const label=builder();lines.forEach((line,i)=>holoLetters(label,line,0,.054-i*.025,.006,{size:.0037,color:[.68,.95,1]}));this.assemblyJointLabel={key,mesh:new Mesh(this.gl,label)};}if(a){const p=[labelBench.x-.23,labelBench.top+.32,labelBench.z+a.z+.16];this.drawMesh(this.assemblyJointLabel.mesh,mul(vp,mul(translate(...p),rotateY(-Math.PI/2))),[1,1,1],1,1);}}else if(oldLabel){oldLabel.mesh.destroy();this.assemblyJointLabel=null;}
   const active=new Set([...parts,...assemblyParts].filter(p=>p.cadMesh).map(p=>p.cadMesh).concat(machineParts.map(p=>p.q.cadMesh)));
   for(const {q,point,rotation,factor=1} of machineParts){
    if(!cache.has(q.cadMesh)){try{cache.set(q.cadMesh,new Mesh(this.gl,cadMeshGeometry(q.cadMesh)));}catch{cache.set(q.cadMesh,null);}}
    const mesh=cache.get(q.cadMesh);if(mesh)this.drawMesh(mesh,mul(vp,mul(translate(...point),mul(rotation,scale3(q.width*factor,q.height*factor,q.depth*factor)))),light,1,.86,q.color);
   }
   for(const [key,mesh] of cache)if(!active.has(key)){mesh?.destroy();cache.delete(key);}
   for(const [desk,model,deskParts] of [[b,m,parts],[ab,assembly,assemblyParts]])for(const p of deskParts){
    const tint=desk===ab?p.color:p.id===model.selected?[.28,.9,1]:p.color;
    if(p.orientation){let mesh=this.ownerPrimitiveMeshes[p.shape];if(p.cadMesh){if(!cache.has(p.cadMesh)){try{cache.set(p.cadMesh,new Mesh(this.gl,cadMeshGeometry(p.cadMesh)));}catch{cache.set(p.cadMesh,null);}}mesh=cache.get(p.cadMesh);}if(mesh){const matrix=mul(translate(desk.x+p.x,desk.top+.005+p.y+p.height/2,desk.z+p.z),mul(quaternionMatrix(partQuat(p)),mul(translate(0,-p.height/2,0),scale3(p.width,p.height,p.depth))));this.drawMesh(mesh,mul(vp,matrix),light,1,.86,tint);}continue;}
    if(!p.cadMesh){draw(p.shape,desk.x+p.x,desk.top+.005+p.y,desk.z+p.z,p.width,p.height,p.depth,tint,p.rotation);continue;}
    if(!cache.has(p.cadMesh)){try{cache.set(p.cadMesh,new Mesh(this.gl,cadMeshGeometry(p.cadMesh)));}catch{cache.set(p.cadMesh,null);}}
    const mesh=cache.get(p.cadMesh);if(!mesh)continue;
    const matrix=multiply4(translate(desk.x+p.x,desk.top+.005+p.y,desk.z+p.z),multiply4(rotateY(p.rotation),scale3(p.width,p.height,p.depth)));
    this.drawMesh(mesh,multiply4(vp,matrix),light,1,.86,tint);
   }
  }
  drawMesh(mesh,mvp,light,alpha=1,ambient=.25,tint=[1,1,1],part=null,ranges=null){
  if(this.clipShipMeshes&&outsideView(mvp,mesh.clipBounds))return;
  // WebGL copies these inputs synchronously. Reuse the upload buffers.
  const gl=this.gl;
  this.uniformMatrix.set(mvp);
  for(let i=0;i<3;i++){
   this.uniformLight[i]=light[i];
   this.uniformTint[i]=tint[i];
  }
  gl.uniformMatrix4fv(this.uMvp,false,this.uniformMatrix);
  gl.uniform3fv(this.uLight,this.uniformLight);gl.uniform3fv(this.uTint,this.uniformTint);
  gl.uniform1f(this.uAlpha,alpha);gl.uniform1f(this.uAmbient,ambient);gl.uniform1f(this.uInstanced,0);
  if(part?.metal){
   gl.uniform3f(this.uPartSize,part.w,part.h,part.d);
   gl.uniform1f(this.uHull,part.metal==="plate"?2:part.metal==="polished"?4:3);
  }else if(mesh.hull)gl.uniform1f(this.uHull,1);
  const terrain=mesh===this.patch||mesh===this.shipTerrainPatch||mesh===this.shipNearTerrainPatch;
  if(terrain)gl.uniform3fv(this.uTerrain,mesh===this.patch?[1,this.cx||0,this.cz||0]:[1,this.flightCenterEast||0,this.flightCenterNorth||0]);
  mesh.draw(ranges);
  if(terrain)gl.uniform3fv(this.uTerrain,[0,0,0]);
  if(mesh.hull||part?.metal)gl.uniform1f(this.uHull,0);
 }

 beginTreeFall(node){
   if(!node||node.kind==="stone"||node.type==="fallen-log"||
      node.type==="rubble"||this.fallingTrees.has(node.id))return false;
   if(this.fallingTrees.size>=8)return false;
   const mesh=new Mesh(this.gl,sceneryPrototype(node.type));
   this.fallingTrees.set(node.id,{node:{...node},mesh,age:0,yaw:fallingTreeYaw(node.id)});
   this.patchKey=null;return true;
  }
 drawFallingTrees(vp,light,dt){
   let rebuild=false;
   for(const [id,fall] of this.fallingTrees){
    fall.age+=Math.max(0,Math.min(.1,dt));
    if(fall.age>=TREE_FALL_SECONDS){
     fall.mesh.destroy();this.fallingTrees.delete(id);rebuild=true;continue;
    }
    const node=fall.node;
    const model=multiply4(translate(node.x-this.cx,node.elevationM,node.z-this.cz),
      multiply4(rotateY(fall.yaw),
       multiply4(rotZ(-fallingTreeAngle(fall.age)),scaledMatrix((node.scale||1)*(node.growth||1)))));
    this.drawMesh(fall.mesh,multiply4(vp,model),light,1,.62);
   }
   if(rebuild)this.patchKey=null;
  }
 landingPose(s,radius){
   const starship=this.surfaceStarship;
   if(starship?.visible(this.planet.id)){
    const flightPose=starship.renderPose?.()||{lat:starship.lat,lon:starship.lon,yaw:starship.yaw,altitudeM:0,bankDeg:0};
    const land=geoLocal(s.origin.lat,s.origin.lon,flightPose.lat,flightPose.lon,this.planet.radiusM);
    if(Math.hypot(land.eastM-s.x,land.northM-s.z)<radius+125){
     const gx=land.eastM-this.cx,gz=land.northM-this.cz;
     const height=starship.flight==="recall"?
     Math.max(0,terrainSurface(this.terrain,flightPose.lat,flightPose.lon).elevationM)+.12:
     Number.isFinite(starship.padElevationM)?starship.padElevationM:
      Math.max(0,terrainSurface(this.terrain,starship.lat,starship.lon).elevationM);
     const descent=starship.flight==="recall"?flightPose.altitudeM:
      starship.flight==="landing"?starshipDescentHeight(starship.landingProgress):0;
     const matrix=multiply4(translate(gx,height+descent,gz),
      multiply4(rotateY(flightPose.yaw||0),rotZ((flightPose.bankDeg||0)*DEG)));
     return {gx,gz,height,descent,matrix,mesh:starship.hatchOpen&&starship.flight==="parked"?this.groundedRampMesh(starship,true):this.surfaceShipMeshes[starship.hatchOpen?1:0]};
    }
   }
   return null;
 }
 castMechs(vp,parts){
  for(const p of parts){
   if(!p.id?.includes("-mech-")||!p.details||/Fx|shot|flame/.test(p.id))continue;
   const root=multiply4(translate(p.x,p.y,p.z),multiply4(rotateY(p.yaw??0),multiply4(rotX(p.pitch??0),multiply4(rotZ(-(p.bank??0)),multiply4(rotateY(p.steer??0),rotX(p.wheelAngle??0))))));
   for(const q of p.details){
    if(q.jet||Math.max(q.w,q.h,q.d)<.16)continue;
    const mesh=this.ownerPrimitiveMeshes[q.shape];if(!mesh)continue;
    const rotation=q.rz!=null?rotZ(q.rz):multiply4(rotateY(q.ry??0),q.axis==="x"?rotZ(-Math.PI/2):rotX(q.rx??0));
    const scale=scale3(q.w,q.h,q.d),local=q.center?multiply4(translate(0,-q.h/2,0),scale):scale;
    const m=multiply4(root,multiply4(translate(q.x,q.y,q.z),multiply4(rotation,local)));
    this.drawMesh(mesh,multiply4(vp,m),[0,1,0]);
   }
  }
 }
 cloudMesh(geometry){
   const mesh=new Mesh(this.gl,geometry);
   mesh.cells=geometry.cells;mesh.cloudScratch=cloudScratch();
   return mesh;
 }
 drawCloudBank(mesh,vp,light,opacity,ambient){
   const ranges=mesh.cells?.length?cloudRanges(mesh.cells,vp,mesh.cloudScratch,ambient===undefined):null;
   if(ranges&&!ranges.length)return;
   this.drawMesh(mesh,vp,light,opacity,ambient,undefined,null,ranges);
 }
 advanceClouds(s,geo,radius,dt){
   if(!this.sceneWeather)return;
   const climate=this.sceneWeather.sample(s.lat,s.lon,
    Math.max(0,terrainSurface(this.terrain,s.lat,s.lon).elevationM));
   const wind=cloudWind(climate,s.lat,this.planet.timeDays);
   const ds=Math.max(0,Math.min(dt,.1));
   this.cloudEast+=wind.eastMps*ds;this.cloudNorth+=wind.northMps*ds;
   const speed=Math.hypot(wind.eastMps,wind.northMps)||1;
   this.plantWindStrength=Math.min(.28,.07+speed*.013);
   this.windX=wind.eastMps/speed;this.windZ=wind.northMps/speed;
   if(wind.coverage<.04||(bodyById(this.planet.id)?.pressure??1)<.05)return;
   const band=cloudBand(climate),quality=this.adaptiveTerrainLOD.level;
   const moved=Math.hypot(this.cloudEast-this.cloudOriginEast,
     this.cloudNorth-this.cloudOriginNorth)>185;
   if(band!==this.cloudCoverBand||moved||this.cloudRadius!==radius||this.cloudQuality!==quality){
    const clouds=groundCloudGeometry({seed:this.planet.seed,cx:this.cx,cz:this.cz,radius,
      baseElevation:terrainSurface(this.terrain,geo.lat,geo.lon).elevationM,
      driftEast:this.cloudEast,driftNorth:this.cloudNorth,airborne:radius>9000,
      cloudCover:climate.cloudCover,precipitation:climate.precipitation,
      precipitationIntensity:climate.precipitationIntensity,quality,
      latitude:s.lat,timeDays:this.planet.timeDays});
    this.groundClouds?.destroy();
    this.groundClouds=clouds.indices.length?this.cloudMesh(clouds):null;
    this.cloudOriginEast=this.cloudEast;this.cloudOriginNorth=this.cloudNorth;
    this.cloudCoverBand=band;this.cloudRadius=radius;this.cloudQuality=quality;
   }
   if(!this.groundClouds)return;
   const offset=translate(this.cloudEast-this.cloudOriginEast,0,
     this.cloudNorth-this.cloudOriginNorth);
   return {offset,opacity:wind.opacity};
 }
 renderWeatherClouds(vp,light,bank){
   if(!bank)return;
   const gl=this.gl;
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   gl.blendFuncSeparate?.(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   gl.uniform1f(this.uHull,10);
   this.drawCloudBank(this.groundClouds,multiply4(vp,bank.offset),light,bank.opacity,.87);
   gl.uniform1f(this.uHull,0);
   gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.depthMask(true);gl.disable(gl.BLEND);
  }
 drawInstancedMesh(mesh,vp,light,alpha=1,ambient=.25){
   const gl=this.gl;gl.uniformMatrix4fv(this.uMvp,false,new Float32Array(vp));
   gl.uniform3fv(this.uLight,new Float32Array(light));
   gl.uniform3fv(this.uTint,new Float32Array([1,1,1]));
   gl.uniform1f(this.uAlpha,alpha);gl.uniform1f(this.uAmbient,ambient);
   gl.uniform1f(this.uPlantWind,mesh.plantWind?(this.plantWindStrength??.10):0);gl.uniform1f(this.uPlantClock,this.windClock||0);
   if(mesh.plantWind)gl.uniform4f?.(this.uBreeze,this.windX??1,this.windZ??0,this.cx||0,this.cz||0);
   gl.uniform1f(this.uInstanced,1);mesh.draw(vp);
 }
 beginCapture(kind="law"){
  this.captureFX={kind,elapsed:0,duration:CAPTURE_DURATION_SECONDS};
 }
 clearCapture(){this.captureFX=null;}
 // Batch rigid M01 details once per gait phase. All pilots share these meshes.
 drawFleetMech(vp,p){
  const frame=p.walk?1+Math.floor(this.windClock*10)%8:0;
  const cache=this.fleetMechs??=new Map();
  if(!cache.has(frame)){
   const b=builder(),solids=new Map();
   const parts=mechVisual({id:"fleet",gear:{hand:"autocannon",shoulder:"cannon"}},
    {x:0,y:0,z:0,yaw:0,mechStance:1,gaitPhase:(frame-1)*Math.PI/4,gaitBlend:frame?1:0,gaitForward:1,actionTime:0,actionSlot:"hand"});
   for(const part of parts)for(const q of part.details??[]){
    if(!this.ownerPrimitiveMeshes[q.shape]||q.jet)continue;
    if(!solids.has(q.shape))solids.set(q.shape,ownerPrimitiveGeometry(q.shape));
    const g=solids.get(q.shape),off=b.positions.length/3;
    const r=multiply4(rotateY(q.ry??0),q.axis==="x"?rotZ(-Math.PI/2):rotX(q.rx??0));
    for(let i=0;i<g.positions.length;i+=3){
     const x=g.positions[i]*q.w,y=(g.positions[i+1]-(q.center?.5:0))*q.h,z=g.positions[i+2]*q.d;
     b.positions.push(q.x+r[0]*x+r[4]*y+r[8]*z,q.y+r[1]*x+r[5]*y+r[9]*z,q.z+r[2]*x+r[6]*y+r[10]*z);
     const a=g.normals[i]/(q.w||1),c=g.normals[i+1]/(q.h||1),d=g.normals[i+2]/(q.d||1),n=Math.hypot(a,c,d)||1;
     for(let j=0;j<3;j++)b.normals.push((r[j]*a+r[j+4]*c+r[j+8]*d)/n);
     b.colors.push(...q.color.slice(0,3));
    }
    for(const i of g.indices)b.indices.push(off+i);
   }
   cache.set(frame,new Mesh(this.gl,b));
  }
  const root=multiply4(translate(p.x,0,p.z),rotateY(Math.PI-p.yaw));
  this.drawMesh(cache.get(frame),multiply4(vp,root),[.64,.89,.42],1,.88,p.hit?[1,.45,.35]:p.team?[1,.65,.48]:[.68,.92,1]);
 }
 drawFleet({scene,me,marks,models,sites,zoom},asp,dt){
  const mul=multiply4,L=[.52,.91,.42],t=this.windClock;
  const range=(me.form===0?21:me.form===2?13:8.5)*zoom;
  const vp=mul(perspective(59*DEG,asp,.1,3000),lookAt([me.x,range,me.z+range*.88],[me.x,1,me.z]));
  const colors=[[.12,.89,1],[1,.44,.24]],cube=this.ownerPrimitiveMeshes.cube;
  const box=(x,y,z,w,h,d,tint,mesh=cube)=>this.drawMesh(mesh,mul(vp,mul(translate(x,y,z),scale3(w,h,d))),L,1,.85,tint);
  this.drawMesh(this.shipStars,mul(vp,scale3(2,2,2)),L,1,1);
  this.drawMesh(this.globe,mul(vp,mul(translate(-20,-45,-108),scale3(42/this.R,42/this.R,42/this.R))),L,1,.44);
  box(0,-.65,0,101,.64,75,[.1,.18,.24]);
  for(let i=-45;i<=45;i+=5)box(i,0,0,.035,.015,74,[.22,.44,.51]);
  for(let i=-35;i<=35;i+=5)box(0,0,i,100,.015,.035,[.22,.44,.51]);
  for(const side of [-1,1]){
   const color=colors[side>0?1:0];
   box(side*49.8,0,0,.3,.3,74,color);
   box(0,0,side*37,100,.24,.28,color);
   for(const z of [-7,7])box(side*47,0,z,.35,3,.35,color);
   box(side*47,3,0,.35,.3,14,color);
  }
  const mark=(p,y,extra)=>{const pt=projectScreen(vp,[p.x,y,p.z]);if(pt?.onScreen)marks.push({...pt,...extra});};
  sites.forEach(({x,z},i)=>{
   const f=scene.flags[i],color=f?colors[Number(f<0)]:[.57,.78,.7];
   box(x,.015,z,11.8,.08,11.8,[.18,.29,.34],this.ownerPrimitiveMeshes.cylinder);
   box(x,.1,z,.12,2.8,.12,color);
   box(x+.64,2.35,z,1.3,.55,.12,color);
   mark({x,z},3.2,{site:i});
  });
  for(const p of scene.posts){
   box(p.x,0,p.z,3,1.3,3,[.42,.55,.65]);
   box(p.x,1.31,p.z,3.2,.22,3.2,colors[p.team]);
   box(p.x,1.53,p.z,.5,1.5,.5,colors[p.team]);
  }
  const ball=scene.ball;
  box(ball.x,.12,ball.z,.95,.95,.95,[1,.86,.32],this.ownerPrimitiveMeshes.sphere);
  for(const p of scene.players){
   const {x,z,yaw}=p,c=p.hit?[1,.18,.08]:colors[p.team],moving=p.walk;
   if(!p.down){
    const dock=p.form!==0,site=dock?p.ship:p;
    const hull=mul(translate(site.x,dock?.3:3.4+.13*Math.sin(t*2+p.id),site.z),mul(rotateY(Math.PI+yaw),scale3(.096,.096,.096)));
    if(Math.hypot(site.x-me.x,site.z-me.z)<range*2.5&&(!dock||Math.hypot(site.x-x,site.z-z)>4)){
     this.drawMesh(this.shipGearUpMesh,mul(vp,hull),L,1,.86,c.map(a=>.77+.43*a));
     if(!dock)for(const side of [-1,1]){
      const motor=mul(hull,mul(translate(side*7,0,21),scale3(2.9,2.2,moving?12:4)));
      this.drawMesh(this.ownerPrimitiveMeshes.sphere,mul(vp,motor),L,1,1,c);
     }
    }
    if(Math.hypot(x-me.x,z-me.z)>range*2.5)continue;
    if(p.form===2)this.drawFleetMech(vp,p);
    if(p.form===1){
     const root=mul(translate(x,.1,z),rotateY(yaw)),idx=animalStyle(models[p.id]);
     this.drawPocketCrew("fleet-"+p.id,vp,root,L,{animalIndex:idx<0?(p.id-1)%6:idx,moving,motion:p.fx?"wave":"idle"});
     const tint=p.tool===2?[.18,1,1]:p.tool>=3?[.45,1,.6]:[.86,.88,.91];
     const weapon=mul(root,mul(translate(.42,.68,.24),mul(rotX(p.tool===1?1.57:p.fx?1.3:.38),scale3(.09,p.tool===1?.72:1,.12))));
     this.drawMesh(cube,mul(vp,weapon),L,1,1,tint);
    }
    if(p.bag[5])box(x+1.4,2+.2*Math.sin(t*3),z,.61,.28,.58,c);
    box(x,.13,z,1.6,.035,1.6,c,this.ownerPrimitiveMeshes.cylinder);
   }
   mark(p,p.form===0?6.5:p.form===1?2.35:4.65,{id:p.id});
  }
 }
 drawRemoteWakes(vp,base){
  const contacts=this.onlineUniverse?.contacts;
  if(!contacts){this.wakeHistory?.clear();return;}
  const project=point=>{
   const q=geoLocal(base.lat,base.lon,point.lat,point.lon,base.radius);
   return [q.eastM-base.cx,point.y-(base.originY||0),q.northM-base.cz];
  };
  const details=remoteWakes(this.wakeHistory??=new Map(),contacts,base.body,performance.now()/1000,project,[base.x,base.y??0,base.z]);
  const mesh=this.ownerPrimitiveMeshes["air-wake"];
  if(details.length)this.drawExhaustJets(vp,details.map(q=>{
   const rotation=multiply4(rotateY(q.ry),rotX(q.rx));
   return {mesh,q,m:multiply4(translate(q.x,q.y,q.z),multiply4(rotation,scale3(q.w,q.h,q.d)))};
  }));
 }
 drawUniverse(vp,base=null){
  const state=this.onlineUniverse;
  if(!state)return;
  if(base)this.drawRemoteWakes(vp,base);
  const mul=multiply4,L=[.58,.96,.43],radius=base?.radius;
  const local=point=>{
   const {eastM,northM}=geoLocal(base.lat,base.lon,point.lat,point.lon,radius);
   const x=eastM-base.cx,z=northM-base.cz;
   return Number.isFinite(x+z)&&Math.hypot(x-base.x,z-base.z)<3500?[x,point.y,z]:null;
  };
  const mark=(id,p,text,locked)=>{
   if(this.xrView)return;
   const screen=projectScreen(vp,p);
   if(!screen?.onScreen)return;
   const tags=this.universeTags??=new Map();
   if(!tags.has(id)){
    const el=document.createElement("span");el.className="crew-tag";
    this.canvas.parentElement.append(el);tags.set(id,el);
   }
   const tag=tags.get(id);
   tag.hidden=false;tag.style.left=100*screen.u+"%";tag.style.top=100*screen.v+"%";
   tag.style.color=locked?"#ffe993":"#8ff8e4";
   tag.textContent=(locked?"◎ ":"◇ ")+text;
  };
  for(const {nav:n,name,id,pos,locked} of state.contacts){
   if(base&&n.body!==base.body)continue;
   const point=base?n.pad&&local(n.pad):pos;
   const shipYaw=base?n.pad?.yaw:(n.yaw-(this.shipVoyage?.attitudeYawDeg||0))*DEG;
   if(point){
    const docked=base&&["ground","docked","landed"].includes(n.phase);
    const model=mul(translate(...point),mul(rotateY(shipYaw),rotX(docked?0:n.pitch*DEG)));
    this.drawMesh(docked?this.surfaceShipMeshes[n.open?1:0]:this.shipGearUpMesh,mul(vp,model),L,1,.83,[.85,1,1]);
    const metres=Math.hypot(point[0]-(base?.x||0),point[2]-(base?.z||0),base?0:point[1]);
    mark("ship"+id,[point[0],point[1]+10,point[2]],name+" 艦　"+Math.round(metres)+" m",locked);
   }
   const m=n.mech;
   if(!m||!!base===m.space)continue;
   let p;
   if(base&&n.ground){p=local(n.ground);if(p)p[1]=m.y;}
   if(!base&&point){
    const q=shipLocalToWorld(point[0],point[2],shipYaw,m.x,m.z);
    p=[q.x,point[1]+m.y,q.z];
   }
   if(!p)continue;
   this.drawHostileMech(vp,translate(...p),{security:true,stance:1,yaw:m.yaw-(base?0:shipYaw),frame:m.frame,
    thrust:m.space,gaitPhase:this.windClock*7,gaitBlend:m.moving?1:0});
   mark("mech"+id,[p[0],p[1]+5,p[2]],name+" "+m.frame,locked);
  }
 }
 frame(state,dt=1/60){
  if(this.universeTags)for(const tag of this.universeTags.values())tag.hidden=true;
  this.windClock=(globalThis.performance?.now?.()||0)/1000%10000;
  // Visual-only frame time continues while law simulation is paused in custody.
  if(this.captureFX)this.captureFX.elapsed=Math.min(CAPTURE_DURATION_SECONDS,
    this.captureFX.elapsed+Math.max(0,Math.min(dt,.10)));
  const gl=this.gl,xr=this.xrView,dpr=Math.min(xr?2:(this.displayRatio??2),globalThis.devicePixelRatio||1);
  const w=xr?xr.viewport.width:Math.max(1,Math.floor(this.canvas.clientWidth*dpr));
  const h=xr?xr.viewport.height:Math.max(1,Math.floor(this.canvas.clientHeight*dpr));
  // WebXR owns the framebuffer size; resizing the canvas inside a headset
  // pass may detach its XRWebGLLayer and corrupt stereo presentation.
  if(!xr&&(this.canvas.width!==w||this.canvas.height!==h)){
   this.canvas.width=w;this.canvas.height=h;
  }
  const inOrbit=xr?.planetMode??(state.altitudeM>ORBIT_GROUND_CUTOFF_M);
  if(xr){
   gl.viewport(xr.viewport.x,xr.viewport.y,w,h);
   gl.scissor(xr.viewport.x,xr.viewport.y,w,h);
  }else gl.viewport(0,0,w,h);
  // Passthrough MR requires an alpha-zero background; meshes remain opaque.
  if(xr?.mode==="vr"&&!inOrbit)gl.clearColor(.40,.64,.78,1);
  else gl.clearColor(.011,.032,.071,xr?.mode.startsWith("mr-")?0:inOrbit||xr?1:0);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
  // Sensor depth is per-eye, ephemeral, and only ever used in passthrough MR.
  const mask=Boolean(xr?.mode.startsWith("mr-")&&xr?.depthTexture);
  gl.uniform1f(this.uXROcclusionEnabled,mask?1:0);
  if(mask){
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,xr.depthTexture);
   gl.uniform1i(this.uXROcclusionDepth,7);
   gl.uniform4f(this.uXROcclusionViewport,xr.viewport.x,xr.viewport.y,w,h);
   gl.activeTexture(gl.TEXTURE0);
  }
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0])); // default: vacuum and enclosed interiors
   gl.uniform4f?.(this.uSceneTint,1,1,1,0);gl.uniform1f(this.uSoftShadow,0);
  const asp=w/h;
  if(state.sector)return this.drawFleet(state.sector,asp,dt);
  this.actorMarker=null;
  if(!inOrbit){
   this.orbitVP=null;this.orbitCamera=null;this.screenLanding=null;
   this.orbitFocus=null;this.orbitPan=null;this.lastOrbitCenter=null;
   if(this.orbitDetail){this.orbitDetail.destroy();this.orbitDetail=null;}
   this.orbitDetailCenter=null;this.orbitDetailRadius=0;this.orbitHeight=null;
  }
  this.playerPortableScreenContacts=[];
  this.screenActors=[];this.screenEnemies=[];this.screenGuards=[];this.screenResources=[];this.screenAnimals=[];this.screenArrows=[];this.screenTargets=[];this.screenDoors=[];this.screenShelves=[];this.screenFurniture=[];this.screenCamps=[];this.screenTownResidents=[];this.screenTownBuildings=[];
  if(xr?.mode==="vr"&&!inOrbit){
   if((this.custodyCell||this.railwaySecurity?.jailed)&&
     (!this.captureFX||this.captureFX.elapsed>=CAPTURE_DURATION_SECONDS))return this.renderRailwayJail(asp);
   if(this.railway?.concourse===this.settlementId&&!this.railway?.platform&&!this.railway?.boarded)
    return this.renderRailwayConcourse(asp);
   if(this.trainInterior)return this.renderTrainInterior(asp,dt);
   if(this.ferry?.boarded)return this.renderFerryInterior(asp,dt);
   if(this.townInterior)return this.renderTownInterior(asp);
  }
  if(xr?.mode==="vr"&&this.shipVoyage?.active)return this.renderUnifiedShip(asp,dt);
  if(!xr){
   if(this.shipVoyage?.active)return this.renderUnifiedShip(asp,dt);
  if((this.custodyCell||this.railwaySecurity?.jailed)&&
     (!this.captureFX||this.captureFX.elapsed>=CAPTURE_DURATION_SECONDS))return this.renderRailwayJail(asp);
  if(!inOrbit&&this.railway?.concourse===this.settlementId&&!this.railway?.platform&&!this.railway?.boarded)
   return this.renderRailwayConcourse(asp);
  if(this.trainInterior?.camera==="interior"||this.trainInterior&&!this.trainInterior.camera)return this.renderTrainInterior(asp,dt);
  if(this.trainInterior&&this.railJourney)return this.renderRailJourney(asp,dt);
  if(this.ferry?.boarded)return this.renderFerryInterior(asp,dt);
  if(this.townInterior)return this.renderTownInterior(asp);
  }
  return inOrbit?this.orbit(state,asp,dt):this.ground(state,asp,dt);
 }
  /** Cabin, exterior ground and celestial sphere share the WORLD WebGL2 framebuffer. */
  drawShipyard(vp,hideShip=false){
   this.drawMesh(this.yardMesh,vp,[.85,.92,1],1,.97);
   const y=this.shipyardState,ship=activeYardShip(y),progress=jobProgress(y?.job);
   // Gantry traverses the rail during the serialized construction/service job.
   const craneZ=y?.job?-135+270*progress:0;
   this.drawMesh(this.yardCraneMesh,multiply4(vp,translate(YARD_CENTER[0],0,craneZ)),[.9,.95,1],1,1);
   const key=ship?JSON.stringify(ship):"";
   if(this.yardShipKey!==key){this.yardShipMesh?.destroy();this.yardShipMesh=null;this.yardShipKey=key;
    if(ship&&ship.structure>0)this.yardShipMesh=new Mesh(this.gl,shipyardShipGeometry(ship));
   }
   if(this.yardShipMesh&&!hideShip){
    const session=y?.session,model=session?multiply4(translate(...session.position),rotateY(-session.yaw)):translate(...YARD_CENTER);
    this.drawMesh(this.yardShipMesh,multiply4(vp,model),[.92,.97,1],1,1);
   }
  }
  drawStationGreenery(vp,curved,interior,person,ring=null){
   const gl=this.gl;
   if(!ring){
    const key=curved?"habitatGreenery":"stationGreenery",lod=interior?"near":"far";
    const cache=this[key]??=new Map();
    if(!cache.has(lod))cache.set(lod,cityGreeneryGeometry(curved,lod).map(g=>new Mesh(gl,g)));
    for(const m of cache.get(lod))this.drawMesh(m,vp,[1,1,1],1,.97);
    return;
   }
   if(!ring.greenery)ring.greenery=Array.from({length:RING_STOPS},(_,sector)=>({
    sector,center:greenerySectorCenter(sector),far:ringGreenerySector(ring.id,sector,"far").map(g=>new Mesh(gl,g)),near:null
   }));
   const visiting=interior&&person&&ringId(person)===ring.id&&!person.ringTransfer;
   for(const sec of ring.greenery){
    const detail=visiting&&Math.abs(ringDeltaZ(sec.center,person.z))<GREENERY_SECTOR_LENGTH/2+85;
    if(detail&&!sec.near)sec.near=ringGreenerySector(ring.id,sec.sector,"near").map(g=>new Mesh(gl,g));
    if(visiting&&!detail&&sec.near){for(const m of sec.near)m.destroy();sec.near=null;}
    for(const m of detail?sec.near:sec.far)this.drawMesh(m,vp,[1,1,1],1,.97);
   }
  }
  drawStationHabitat(vp,portId,seconds=Date.now()/1000,interior=false,person=null){
   if(!rotatingHabitat(portId)){
    this.drawMesh(this.stationCityMesh,vp,[.86,.93,1],1,.95);
    this.drawStationGreenery(vp,false,interior,person);
    if(!interior)this.drawMesh(this.stationExteriorMeshes.get(portId),vp,[.88,.94,1],1,.95);
    return;
   }
   const spinning=multiply4(vp,spinHabitatMatrix(seconds));
   this.stationSpokesMesh??=new Mesh(this.gl,spokeGeometry());this.drawMesh(this.stationSpokesMesh,spinning,[.95,.97,1],1,.95);
   this.drawMesh(this.habitatShaftMesh,vp,[.92,.96,1],1,.91);
   for(const m of this.habitatPolarMeshes)this.drawMesh(m,vp,[.88,.94,1],1,.86);
   for(const m of this.habitatInnerGuides)this.drawMesh(m,vp,[.92,.96,1],1,.94);this.drawMesh(this.habitatWaterCageMesh,vp,[.94,.97,1],1,.94);
   this.drawMesh(this.habitatLandscapeMesh,spinning,[.87,.97,.85],1,.94);
   for(const ring of this.habitatRingMeshes){
    const id=ring.id,rvp=multiply4(vp,ringSpinMatrix(id,seconds));
    this.drawMesh(ring.shell,rvp,[.89,.96,1],1,.89);
    for(const m of ring.streets)this.drawMesh(m,rvp,[.95,.98,1],1,.97);
    for(const m of ring.blocks)this.drawMesh(m,rvp,[.97,.98,1],1,.95);
    this.drawStationGreenery(rvp,true,interior,person,ring);
    const model=(x,z,y=0)=>multiply4(multiply4(rvp,ringFrame(id,x,z)),translate(x,PORT_FLOOR+ringElevation(id,x,z)+y,z));
    for(const t of ringTrams(seconds))this.drawMesh(this.habitatTramMesh,model(t.x,t.z),[.92,.98,1],1,.98);
    if(person&&isCity(person)&&ringId(person)===id&&!person.ringTransfer){
     for(let i=0;i<RING_STOPS;i++){const z=ringStop(i);if(Math.abs(ringDeltaZ(z,person.z))<180&&!(person.ringRide?.kind==="ev"&&Math.abs(ringDeltaZ(z,person.z))<8))this.drawMesh(this.habitatEVMesh,model(3.1,z),[.92,.98,1],1,.98);}
     if(person.ringRide?.kind==="ev")this.drawMesh(this.habitatEVMesh,model(person.x,person.z),[.92,.98,1],1,.98);
    }
   }
   const transfer=person&&transferPose(person,seconds);
   if(transfer)this.drawMesh(this.habitatBridgeMesh,multiply4(multiply4(vp,habitatFrame(transfer.x,transfer.z)),translate(transfer.x,PORT_FLOOR+transfer.height,transfer.z)),[.93,.98,1],1,.98);
   for(const m of this.habitatTerraceMeshes)this.drawMesh(m,spinning,[.96,.99,1],1,.97);
   this.drawMesh(this.habitatCityMesh,spinning,[.96,.99,1],1,.97);
   // Distinct inner/HQ floors, drawn in the same rotating chart.
   for(const level of ["inner","hq"]){
    const district=multiply4(spinning,spokeDistrictMatrix(level));
    this.drawMesh(this.habitatCityMesh,district,level==="hq"?[.83,.91,1]:[.96,.99,1],1,.97);
    for(const m of this.habitatTerraceMeshes)this.drawMesh(m,district,[.96,.99,1],1,.97);
   }
   this.drawStationGreenery(spinning,true,interior&&(!person||(ringId(person)===0&&inOriginalDistrict(0,person.z))),person);
   if(transfer&&transfer.radius<450)for(let pen=0;pen<FISH_PENS.length;pen++)for(let fish=0;fish<8;fish++){const pose=coreFishPose(seconds,pen,fish);this.drawMesh(this.habitatFishMesh,multiply4(vp,multiply4(translate(...pose.position),rotateY(pose.yaw))),[.9,.97,1],1,.98);}
   const gl=this.gl,wasBlend=gl.isEnabled(gl.BLEND),wasDepth=gl.getParameter(gl.DEPTH_WRITEMASK);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   this.drawMesh(this.habitatWaterMesh,vp,[.75,.94,1],.42,.96);
   gl.depthMask(wasDepth);if(!wasBlend)gl.disable(gl.BLEND);
  }
  renderLargeShip(asp,ship,s){
   const gl=this.gl,spec=shipRatings(ship),l=largeLayout(spec),p=s.person,xr=this.xrView;
   gl.clearColor(.006,.012,.025,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));gl.uniform1f(this.uXROcclusionEnabled,0);
   const shuttle=largeShuttlePose(s);
   if(shuttle){
    const pos=shuttle.position,eye=pos.map((n,i)=>n+[-25,17,30][i]),vp=multiply4(perspective(68*DEG,asp,.1,6500),lookAt(eye,pos));
    this.drawMesh(this.stationMesh,vp,[.85,.94,1],1,.95);this.drawStationHabitat(vp,STATION_ID);this.drawShipyard(vp,false);
    this.drawMesh(this.freighterMesh,multiply4(vp,translate(...pos)),[.95,.98,1],1,1);this.shipTargets=[];return "ship-interior";
   }
   const chase=s.seated&&s.view==="chase"&&xr?.mode!=="vr";
   const distance=spec.length*Math.max(1,.9/Math.max(.35,asp));
   const eye=chase?[distance*.67,distance*.42,distance*.92]:[p.x,l.deckY[p.deck]+(s.seated?1.4:1.62),p.z];
   const yaw=p.yaw,pitch=p.pitch,target=chase?[0,9,0]:[eye[0]+Math.sin(yaw)*Math.cos(pitch),eye[1]+Math.sin(pitch),eye[2]-Math.cos(yaw)*Math.cos(pitch)];
   // In a standard first-person camera, move the external scenery using the inverse vessel transform.
   const localVP=xr?.mode==="vr"?multiply4(xr.projection,multiply4(xr.view,multiply4(rotateY(yaw),translate(-p.x,-l.deckY[p.deck],-p.z)))):multiply4(perspective((chase?55:75)*DEG,asp,.08,12000),lookAt(eye,target));
   const worldVP=multiply4(localVP,multiply4(rotateY(s.yaw),translate(...s.position.map(v=>-v))));
   this.pickVP=null;this.orbitVP=null;this.actorMarker=null;this.shipTargets=[];this.shipCockpitControls=[];
   if(this.orbitSky)this.orbitSky.draw(multiply4(localVP,multiply4(translate(...eye),rotateY(s.yaw))),1,this.program);
   else this.drawMesh(this.shipStars,multiply4(localVP,multiply4(translate(...eye),rotateY(s.yaw))),[1,1,1],1,1);
   this.drawMesh(this.stationMesh,worldVP,[.8,.88,1],1,.94);
   this.drawStationHabitat(worldVP,STATION_ID);
   this.drawShipyard(worldVP,!chase);
   if(!chase){
    const key=JSON.stringify(spec);
    if(this.largeInteriorKey!==key){for(const m of this.largeInteriorMeshes)m?.destroy();this.largeInteriorMeshes=[0,1].map(deck=>new Mesh(gl,largeInteriorGeometry(spec,deck)));this.largeInteriorKey=key;}
    this.drawMesh(this.largeInteriorMeshes[p.deck],localVP,[.93,.98,1],1,1);
   }
   this.shipModelingControl?.()?.updateHUD?.([]);this.hangarBuggyControl?.()?.updateSpatial?.(null);
   return "ship-interior";
  }
  drawPortAvatar(vp,p,n,dt,detail=true,elevation=0){
   const distance=Math.hypot(n.x-p.x,n.z-p.z);if(distance>100)return;
   const light=[.86,.93,1],id="port:"+n.id;
   this.portAvatarFits??=new Map();this.portAvatarYaws??=new Map();
   if(!this.portAvatarFits.has(id))this.portAvatarFits.set(id,normalizeAvatarV10(id,portAvatarProfile(n.id)));
   const pose=portAvatarPose(p,n,this.portAvatarYaws.get(id),dt);
   this.portAvatarYaws.set(id,pose.yaw);
   const position=translate(n.x,PORT_FLOOR+elevation,n.z),transform=multiply4(position,rotateY(pose.yaw));
   const scale=avatarModelScale(this.portAvatarFits.get(id)?.model),fallbackPosition=multiply4(position,scale3(scale,scale,scale));
   if(detail&&distance<35&&this.drawAvatarV10(id,vp,transform,light,dt,{fitOverride:this.portAvatarFits.get(id),motion:pose.moving?"walk":"idle",moving:pose.moving,talking:pose.talking,lookAt:pose.lookAt,
    eyeContact:distance<9&&(!isCity(p)||cityLineOfSight(p,n))?{affinity:stationEyeAffinity(p,n.id),talking:pose.talking,busy:pose.moving}:null}))return;
   // Loading / WebGL fallback is articulated too, retaining the resident's silhouette.
   if(detail&&distance<45){
    if(!this.npcAnimators.has(id))this.npcAnimators.set(id,{animator:new SmoothAnimator(),expression:new ExpressionController()});
    const ctx=this.npcAnimators.get(id);
    this.drawArticulated(vp,fallbackPosition,{yaw:pose.yaw,moving:pose.moving,totalDistanceM:p.elapsed*1.5+(n.offset||0),walkSpeed:1.5},light,dt,ctx.animator,ctx.expression,{action:"idle",progress:0},[1,1,1],id);
    return;
   }
   // Low-cost distant silhouettes; detailed models are restricted to nearby actors.
   const base=multiply4(vp,multiply4(transform,scale3(scale,scale,scale))),pieces=this.ownerPrimitiveMeshes;
   const draw=(shape,x,y,z,w,h,d,color,tilt=0)=>this.drawMesh(pieces[shape],multiply4(base,multiply4(translate(x,y,z),multiply4(rotX(tilt),scale3(w,h,d)))),light,1,.95,color);
   const swing=pose.moving?Math.sin(p.elapsed*7.3+(n.offset||0))*.36:0,color=n.color||[.12,.29,.45],skin=n.skin||[.85,.72,.58];
   draw("cube",0,1.18,0,.47,.68,.29,color);
   draw("sphere",0,1.72,0,.33,.38,.34,skin);
   for(const side of [-1,1]){
    draw("cube",side*.31,1.12,0,.15,.56,.16,color,side*swing);
    draw("cube",side*.13,.38,side*swing*.22,.20,.74,.23,[.18,.23,.29],-side*swing);
   }
  }
  drawStationResidents(vp,p,dt,curved=false){
   const project=(x,y,z)=>projectScreen(vp,curved?mapHabitatPoint(x,y+cityElevation(x,z),z):[x,y,z]);
   const nearby=cityResidents(p.elapsed,p.cityChat,p.cityPauses,p.monitorOwen).map(n=>({...n,distance:Math.hypot(n.x-p.x,n.z-p.z)})).filter(n=>n.distance<=100).sort((a,b)=>a.distance-b.distance);
   for(const [i,n] of nearby.entries()){
    const distance=n.distance;
    this.drawPortAvatar(curved?multiply4(vp,habitatFrame(n.x,n.z)):vp,p,n,dt,i<8,curved?cityElevation(n.x,n.z):0);
    if(distance<=15&&cityLineOfSight(p,n)&&(!p.cityChat||p.cityChat.id===n.id)){
     const screen=project(n.x,PORT_FLOOR+2.14,n.z);if(screen?.onScreen)this.stationCityLabels.push({...screen,id:"city-npc-"+n.id,name:n.name});
    }
   }
   for(const b of CITY_BUILDINGS){
    const x=b.side*16.1,dist=Math.hypot(x-p.x,b.z-p.z);if(dist>46)continue;
    // Only label storefronts from the street-facing side.
    if(Math.sign(b.x)*(p.x-x)>0)continue;
    const screen=project(x,PORT_FLOOR+5.0,b.z);if(screen?.onScreen)this.stationCityLabels.push({...screen,id:b.id,name:b.name,building:true});
   }
  }
  renderCarrierDeck(asp,dt=1/60){
   const gl=this.gl,v=this.shipVoyage,d=v.carrierDocking,p=d.visitor,xr=this.xrView;
   const yard=this.shipyardState,ship=activeYardShip(yard);
   const lift=spokeLiftPose(p);
   if(lift){
    gl.clearColor(.013,.021,.038,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));gl.uniform1f(this.uXROcclusionEnabled,0);
    const eye=lift.position,heading=lift.angle+p.yaw,look=[eye[0]+Math.cos(heading)*100,eye[1]+Math.sin(heading)*100+Math.sin(p.pitch)*60,eye[2]+65*Math.cos(p.yaw)];
    const vp=multiply4(perspective(75*DEG,asp,.1,6000),lookAt(eye,look,[0,0,1]));
    this.drawStationHabitat(vp,dockPortId(d),Date.now()/1000,true);
    this.drawMesh(this.stationMeshes.get(dockPortId(d)),vp,[.85,.94,1],1,.94);
    this.pickVP=null;this.shipTargets=[];this.stationCityLabels=[];return "ship-interior";
   }
   if(p.largeShipBoarded&&ship&&yard.session&&stationHasShipyard(dockPortId(d)))return this.renderLargeShip(asp,ship,yard.session);
   gl.clearColor(.014,.026,.047,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));gl.uniform1f(this.uXROcclusionEnabled,0);
   const yardView=stationHasShipyard(dockPortId(d))&&xr?.mode!=="vr"&&p.yardView;
   const cameras={overview:[720,190,275],bow:[575,115,-335],top:[410,440,14]},yardTarget=[410,3,0],fit=Math.max(1,.85/Math.max(.35,asp));
   const yardEye=(cameras[yardView]||cameras.overview).map((n,i)=>yardTarget[i]+(n-yardTarget[i])*fit);
   const portId=dockPortId(d),curved=rotatingHabitat(portId)&&isCity(p)&&!yardView,seconds=Date.now()/1000;
   const id=ringId(p),transfer=curved?transferPose(p,seconds):null,cx=transfer?.x??p.x,cz=transfer?.z??p.z,eyeHeight=curved?ringRideHeight(p):1.62;
   const eye=[cx,PORT_FLOOR+eyeHeight,cz],target=[eye[0]+Math.sin(p.yaw)*Math.cos(p.pitch),eye[1]+Math.sin(p.pitch),eye[2]-Math.cos(p.yaw)*Math.cos(p.pitch)];
   const monitorWalk=this.monitorStory?.version===2&&!p.monitorRide&&!p.ringRide&&!p.ringTransfer&&!yardView&&!xr;
    if((p.monitorRide||monitorWalk)&&!xr){const distance=p.monitorRide?5.5:2.9;eye[0]=cx-Math.sin(p.yaw)*distance;eye[1]=PORT_FLOOR+(p.monitorRide?3:2.15);eye[2]=cz+Math.cos(p.yaw)*distance;target[0]=cx+Math.sin(p.yaw)*.6;target[1]=PORT_FLOOR+1.2;target[2]=cz-Math.cos(p.yaw)*.6;}
   const desired=curved?(transfer?.height??ringElevation(id,p.x,p.z)):0;
   if(transfer||!curved||this.terraceVisitor!==p||!Number.isFinite(this.terraceEye)){this.terraceEye=desired;this.terraceVisitor=curved?p:null;}
   else if(xr?.mode!=="vr"||xr?.eye!=="right")this.terraceEye+=(desired-this.terraceEye)*Math.min(1,Math.max(0,dt)*30);
   const elevation=curved?this.terraceEye:0;
   eye[1]+=elevation;target[1]+=elevation;
   const localVP=yardView?multiply4(perspective(55*DEG,asp,.3,5200),lookAt(yardEye,yardTarget)):xr?.mode==="vr"?multiply4(xr.projection,multiply4(xr.view,multiply4(xr.stage,translate(p.x-cx,-elevation-(eyeHeight-1.62),p.z-cz)))):multiply4(perspective(75*DEG,asp,.08,rotatingHabitat(portId)?5200:1000),lookAt(eye,target));
   // Camera and residents ride the spherical rotating reference frame. The
   // dock remains inertial. XR stage is transformed by the same inverse.
   const planetFrame=curved?(transfer?habitatFrame(cx,cz):multiply4(ringSpinMatrix(id,seconds),ringFrame(id,p.x,p.z))):null;
   const radial=curved&&!transfer&&p.spokeLevel&&p.spokeLevel!=="outer";
   const districtSpin=spokeDistrictMatrix(p.spokeLevel);
   const vp=curved?multiply4(localVP,radial?multiply4(multiply4(inverseHabitatFrame(ringFrame(id,p.x,p.z)),spokeDistrictMatrix(p.spokeLevel,true)),inverseHabitatFrame(ringSpinMatrix(id,seconds))):inverseHabitatFrame(planetFrame)):localVP;
   this.pickVP=null;this.orbitVP=null;this.actorMarker=null;this.shipTargets=[];this.shipCockpitControls=[];
   this.drawMesh(this.stationMeshes.get(portId)||this.carrierMesh,vp,[.8,.88,1],1,.94);
   this.stationCityLabels=[];
   if(isStationPort(portId)){
    if(curved&&!transfer)this.setOpticalFog(colonyHaze(this.fogMode));
    this.drawStationHabitat(vp,portId,seconds,!yardView,p);if(stationHasShipyard(portId))this.drawShipyard(vp);
    if(isCity(p)&&(!curved||(!transfer&&inOriginalDistrict(id,p.z))))this.drawStationResidents(curved?multiply4(multiply4(vp,spinHabitatMatrix(seconds)),districtSpin):vp,p,dt,curved);
   }
   for(const b of PORT_BERTHS){
    if(b.id===d.berthId||d.occupied.includes(b.id))this.drawMesh(this.surfaceShipMeshes[b.id===d.berthId?1:0],multiply4(vp,translate(b.x,PORT_FLOOR+2,b.z)),[.85,.92,1],1,.95);
    const officer=officerFor({...d,berthId:b.id});
    if(!yardView&&!isCity(p)){
     this.drawPortAvatar(vp,p,{...officer,id:"officer-"+b.id,z:officer.z+(officer.moving?0:.8)},dt);
     if(b.id===d.berthId&&Math.hypot(officer.x-p.x,officer.z-p.z)<15){
      const screen=projectScreen(vp,[officer.x,PORT_FLOOR+2.1,officer.z+.8]);if(screen?.onScreen)this.stationCityLabels.push({...screen,id:"officer",name:officer.name});
     }
    }
   }
   // The buggy and characters share the same rotating floor reference as the viewer.
   const monitorFloor=loc=>rotatingHabitat(portId)&&isCity(loc)?ringElevation(ringId(loc),loc.x,loc.z):0;
   const monitorVP=loc=>rotatingHabitat(portId)&&isCity(loc)?multiply4(multiply4(multiply4(vp,ringSpinMatrix(ringId(loc),seconds)),districtSpin),ringFrame(ringId(loc),loc.x,loc.z)):vp;
   const monitorAvatar=(key,loc,fit,moving,yaw,gaze=null)=>{
    const lv=monitorVP(loc),py=PORT_FLOOR+monitorFloor(loc)+.035,t=multiply4(translate(loc.x,py,loc.z),rotateY(yaw));
    if(!this.drawAvatarV10(key,lv,t,[.72,.9,1],dt,{fitOverride:fit,motion:moving?"walk":"idle",moving:!!moving,lookAt:gaze,
      eyeContact:key==="monitor-port-guide"?{affinity:crewEyeAffinity(this.shipVoyage?.interior?.social?.status("navigator")),busy:!!moving}:null})){
     if(!this.npcAnimators.has(key))this.npcAnimators.set(key,{animator:new SmoothAnimator(),expression:new ExpressionController()});
     const ctx=this.npcAnimators.get(key);this.drawArticulated(lv,translate(loc.x,py,loc.z),{yaw,moving,totalDistanceM:p.elapsed*1.5,walkSpeed:1.5},[.72,.9,1],dt,ctx.animator,ctx.expression,{action:"idle",progress:0},[1,1,1],key);
    }
    return projectScreen(lv,[loc.x,py+2.1,loc.z]);
   };
   if(!radial&&(p.monitorRide||p.monitorParkedBuggy)){const ctrl=this.hangarBuggyControl?.(),buggy=this.hangarBuggy?.(),location=p.monitorRide?p:p.monitorParkedBuggy,lv=monitorVP(location),pose=ctrl?.monitorPortPose(location.x,location.z,location.yaw??0,PORT_FLOOR+monitorFloor(location),p.monitorRide?p.elapsed*12:0);if(pose&&buggy){this.drawBuggyParts(lv,ctrl.monitorPortParts(pose),buggy);if(p.monitorRide)this.drawBuggyDriver(lv,{pose,kind:"sample",twoSeats:true},[.72,.9,1],dt);}}
   if(p.monitorGuide){const n=p.monitorGuide,yaw=Math.PI-n.yaw,mark=monitorAvatar("monitor-port-guide",n,this.avatarV10.navigator,n.moving,yaw,guideGaze(n,p,yaw));if(mark?.onScreen)this.stationCityLabels.push({...mark,id:"monitor-guide",name:"副官"});}
   if(monitorWalk)monitorAvatar("monitor-port-player",p,this.avatarV10.player,p.monitorWalking,Math.PI-p.yaw);
   if(!yardView&&!isCity(p)){
    const crew=portStaff(p).map(n=>({...n,distance:Math.hypot(p.x-n.x,p.z-n.z)})).sort((a,b)=>a.distance-b.distance);
    for(const [i,n] of crew.entries()){
     if(n.distance>100)continue;this.drawPortAvatar(vp,p,n,dt,i<6);
     if(n.distance<15){const screen=projectScreen(vp,[n.x,PORT_FLOOR+2.1,n.z]);if(screen?.onScreen)this.stationCityLabels.push({...screen,id:n.id,name:n.name});}
    }
   }
   this.shipModelingControl?.()?.updateHUD?.([]);this.hangarBuggyControl?.()?.updateSpatial?.(null);
   return "ship-interior";
  }
  renderUnifiedShip(asp,dt=1/60){
   const previous=this.clipShipMeshes;
   this.clipShipMeshes=!this.shipVoyage?.carrierDocking?.visitor;
   try{return this.renderShipView(asp,dt);}
   finally{this.clipShipMeshes=previous;}
  }
  renderShipView(asp,dt){
   const gl=this.gl,v=this.shipVoyage;
   this.shipCrewHitPoints=[];this.shipCrewSpeechPoints=[];this.shipDeckShotMarkers=[];this.shipArmoryHitPoints=[];
   if(!v?.interior)return "ground";
   if(v.carrierDocking?.visitor)return this.renderCarrierDeck(asp,dt);
   const opening=this.monitorStory?.stage==="opening"?this.monitorStory.opening:null;
   const preEntry=v.status==="orbit"&&opening?.phase==="recovery"&&opening.time>2?preEntryPose(opening):null;
   const phase=openingLandscapePhase(groundScenePhase(v),opening,preEntry),person=v.interior;
   // Keep the terrain and cloud LOD from the skid through the post-landing survey.
   if(this.monitorStory?.scar&&v.isGrounded?.())phase.airborneLandscape=true;
   const arriving=!!preEntry||["entry","atmosphere","vtol","touchdown"].includes(v.status);
   const viewBody=bodyById(arriving?v.flightBodyId:v.originId);
   const pressure=viewBody?.pressure??1,sky=pressure<.05?0:phase.sky;
   gl.clearColor(.012+sky*.39,.023+sky*.58,.051+sky*.71,1);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
   gl.uniform1f(this.uXROcclusionEnabled,0);
   // Exterior follow camera is allowed only from the pilot seat. Neither
   // the camera nor the exterior hull is a second spacecraft simulation.
   const portableReady=this.playerPortableAimActive&&person.deck==="roof";
   const remote=!portableReady&&this.shipRemotePilot&&!v.seated&&!person.buggyMounted;
   const survey=this.monitorStory?.stage==="crash"&&this.monitorStory.inspection&&this.monitorStory.workElapsed<11&&v.seated&&!this.xrView;
   const chase=!opening&&!person.buggyMounted&&this.xrView?.mode!=="vr"&&(survey||this.shipCameraMode==="chase")&&Boolean(v.seated||remote||person.mode==="cockpit");
   const landingAttitude=v.status==="touchdown"&&v.seated?-.08*(1-(v.touchdownElapsed||0)/1.7):0;
   const camera=shipCameraPose({mode:chase?"chase":"cockpit",
    wide:this.shipWideView,fovDeg:this.shipCockpitFov,distance:(this.shipChaseDistance||52)*Math.max(1.35,1.65/asp),
    orbitYaw:this.shipOrbitYaw,orbitPitch:this.shipOrbitPitch,
    interior:{...person,deck:remote?"upper":person.deck,hatchPassable:person.hatchPassable,
     x:remote?0:person.x,z:remote?PILOT_SEAT_Z:person.z,
     seated:remote?true:person.seated},landingAttitude});
   const xr=this.xrView;
   const buggyDriver=!xr&&person.buggyMounted?this.hangarBuggyControl?.()?.chaseCamera:null;
   if(buggyDriver){
    const p=buggyDriver.pose;
    Object.assign(camera,buggyChaseCamera(p,{inside:!p.space,lookYaw:person.buggyLookYaw??0,lookPitch:person.pitch??0,
     allowed:(x,y,z,r)=>{
      if(p.space)return Math.abs(x)>12||z>EXIT_RAMP.end||z<-17||y>ROOF_DECK_Y+4||y<-4;
      if(Math.abs(x)>SHIP_HALF_WIDTH-.3||z< -12.65)return false;
      if(z>=SHIP_STERN-.18&&z<=EXIT_RAMP.end+.2&&(!v.hatchOpen||Math.abs(x)>EXIT_RAMP.halfWidth-.14||y>HATCH_HEIGHT-.12))return false;
      return r<1.45||z>SHIP_STERN||person.canOccupy(x,z,{deck:"lower",ignoreCrew:true});
     }}));
   }
   const interaction=person.greetings.pair;
   const monitorWalk=!opening&&this.monitorStory?.version===2&&!person.buggyMounted&&!xr&&!chase&&!remote&&!person.seated&&!interaction;
    const crewCamera=monitorWalk||!person.buggyMounted&&!xr&&!chase&&!remote&&!person.seated&&!["ramp","roof","roof-ramp"].includes(person.deck)&&person.z<INNER_HATCH_Z-.28&&!(person.deck==="upper"&&person.z>=ROOF_INNER_Z-1)&&!opening&&Boolean(this.shipCrewView||interaction||person.cabinActivity);
   if(!crewCamera)this.shipCrewCamera=null;
   if(crewCamera){
    const yaw=monitorWalk?Math.PI-person.yaw:person.greetings.playerYaw??(Math.PI-person.yaw);
    const focus=interaction?{
     x:(person.x+interaction.member.x)*.5,z:(person.z+interaction.member.z)*.5
    }:person;
    const pairGap=interaction?person.distance(interaction.member):0;
    const cameraDistance=pairGap>1.55?2.65:2.30;
    const offsets=interaction?[[cameraDistance,0],[-cameraDistance,0],[0,-2.8]]:monitorWalk?[[0,-2.25],[0,-1.65],[0,-1.1],[0,-.65]]:[[1.15,-2.1],[-1.15,-2.1],[0,2.3]];
    const candidates=offsets.map(([side,behind])=>[
     focus.x+Math.cos(yaw)*side+Math.sin(yaw)*behind,(monitorWalk?2.03:1.55)+deckHeight(person.deck,person.z,person.hatchPassable,person.rampEndY),
     focus.z-Math.sin(yaw)*side+Math.cos(yaw)*behind
    ]);
    camera.eye=candidates.find(([x,,z])=>person.canOccupy(x,z,{ignoreCrew:true})&&
     [-4.8,7.6].every(wall=>(focus.z-wall)*(z-wall)>=0||Math.abs(x)<1.1))||
     (monitorWalk?[person.x-Math.sin(yaw)*.4,2.13+deckHeight(person.deck,person.z,person.hatchPassable,person.rampEndY),person.z-Math.cos(yaw)*.4]:[Math.max(-3.4,Math.min(3.4,focus.x+1.95)),2.05+deckHeight(person.deck,person.z,person.hatchPassable,person.rampEndY),Math.max(-12.6,Math.min(12.5,focus.z+.65))]);
    camera.target=[focus.x,.97+deckHeight(person.deck,person.z,person.hatchPassable,person.rampEndY),focus.z];
    camera.fovDeg=76;
    const previous=this.shipCrewCamera;
    if(!monitorWalk&&previous&&previous.interaction===interaction&&
       Math.hypot(previous.eye[0]-camera.eye[0],previous.eye[2]-camera.eye[2])<1.6){
     const blend=Math.min(1,Math.max(0,dt)*12);
     camera.eye=previous.eye.map((value,index)=>value+(camera.eye[index]-value)*blend);
     camera.target=previous.target.map((value,index)=>value+(camera.target[index]-value)*blend);
    }
    this.shipCrewCamera={eye:camera.eye,target:camera.target,interaction};
   }
   if(crewCamera&&person.cabinActivity?.pose){
    const pose=person.cabinActivity.pose,y=deckHeight(person.deck,person.z),target=[pose.x,y+(pose.motion==="sleep"?.72:pose.motion==="Seated"?1.0:1.32),pose.z];
    const spots=[[person.x,person.z],[person.x+.8,person.z],[person.x-.8,person.z],[person.x,person.z+.8],[person.x,person.z-.8]];
    const spot=spots.find(([x,z])=>Math.hypot(x-pose.x,z-pose.z)>.70&&person.canOccupy(x,z,{ignoreCrew:true}));
    if(spot){camera.eye=[spot[0],y+1.68,spot[1]];camera.target=target;camera.fovDeg=83;}
   }
   // Optional shell-follow view rotates the camera only; walking position and
   // the user's physical VR head pose are never overridden.
   const followScene=v.isGrounded?.()?"ground":"space",nearTurret=roofEquipmentNear(person,this.shipCombat?.turrets);
   const sight=this.shipCombat?.deckSight,scoped=!portableReady&&!xr&&!chase&&!remote&&sight?.view&&sight.id===nearTurret;
   if(scoped){
    const mount=this.shipCombat.turrets.find(m=>m.id===nearTurret),t=this.shipCombat.deckOps.turrets[nearTurret];
    if(mount&&t){const side=mount.weapon==="pulse"?(this.shipCombat.turretFlights.sequence%2===0?-.39:.39):0;const {origin,direction}=turretMuzzle(mount,t.yaw,t.pitch,side);
     camera.eye=origin.map((n,k)=>n+(k===1?-2:0)+direction[k]*.12);
     camera.target=camera.eye.map((n,k)=>n+direction[k]*100);camera.fovDeg=62;
    }
   }
   const follow=!portableReady&&!scoped&&!xr&&!chase&&!remote&&nearTurret&&this.shipCombat?.deckOps?.turrets?.[nearTurret]&&this.shipCombat.turretFlights?.tracked(followScene);
   if(follow&&follow.mountId===nearTurret){
    const local=followScene==="ground"?follow.position:encounterPointToShip(follow.position.map((n,k)=>n-shipEncounterPosition(v)[k]),v);
    const point=[local[0],local[1]-2,local[2]];
    if(Math.hypot(...point.map((n,k)=>n-camera.eye[k]))>.25){
     if(Math.hypot(point[0]-camera.eye[0],point[2]-camera.eye[2])<.1)point[2]-=.1;
     camera.target=point;
    }
   }
   if(!xr&&opening&&["wake","stand","rise"].includes(opening.phase))Object.assign(camera,bedCamera(opening,deckHeight("upper",person.z)));
   if(v.seated&&!chase&&!remote&&!xr)camera.fovDeg=bridgePortraitFov(camera.fovDeg,asp);
   // Exterior optical reveal: frame the actual freighter, then return control
   // before the first wave. Never override the head-tracked VR view.
   const rescueStage=this.monitorStory?.stage;
   const cargo=this.shipCombat?.nonHostiles.find(t=>t.id==="trade-caravan");
   const preview=!xr&&cargo&&v.seated&&["distress","federal","civilian","help","warning"].includes(rescueStage);
   if(preview){
    const t=this.monitorStory.workElapsed||0,raw=rescueStage==="distress"?Math.min(1,t/2.3):rescueStage==="warning"?Math.min(1,Math.max(0,(4-t)/1.6)):1;
    const zoom=raw*raw*(3-2*raw),target=shipContactPosition(cargo,v);
    const eye=[0,7,-22];
    camera.eye=camera.eye.map((n,k)=>n+(eye[k]-n)*zoom);
    camera.target=camera.target.map((n,k)=>n+(target[k]-n)*zoom);
    camera.fovDeg=camera.fovDeg+(Math.min(48,32/Math.max(.65,asp))-camera.fovDeg)*zoom;
   }
   if(survey){
    const t=this.monitorStory.inspection.time;
    // Frame both launches before settling on the stern inspection.
    const u=Math.min(1,Math.max(0,(t-7)/4)),pan=u*u*(3-2*u);
    const distance=Math.max(52,42/Math.max(.35,asp));
    camera.eye=[-5+pan*16,22-20.6*pan,17+distance+(19-distance)*pan];
    camera.target=[-5+9*pan,8*(1-pan),17+(9+Math.sin(t*.41)*3)*pan];
    camera.fovDeg=(asp<1?86:64)-pan*(asp<1?14:11);
   }
   const skid=v.monitorBelly&&v.status==="atmosphere"?v.skidTime:null;
   if(skid!=null&&!xr){
    const a=skidMotion(skid).shake,dy=a*(Math.cos(74*skid)+.45*Math.sin(143*skid));
    camera.eye[1]+=dy;camera.target[1]+=dy+a*.38*Math.sin(96*skid);
    camera.target[0]+=a*.24*Math.sin(58*skid);
   }
   const access=!xr&&!chase&&!remote&&person.deck==="lower"?this.hangarBuggyControl?.()?.mechAccess:null;
   const pilotEntry=access&&!access.surface?accessCamera(access,camera):null;
   const view=lookAt(camera.eye,camera.target),baseVP=multiply4(perspective(camera.fovDeg*DEG,asp,.12,42000),view);
   const zoom=!portableReady&&!person.buggyMounted&&!chase&&!remote&&!v.seated&&!crewCamera&&xr?.mode!=="vr"?(this.shipModelingControl?.()?.assemblyZoom??1):1;
   const fov=2*Math.atan(Math.tan(camera.fovDeg*DEG/2)/zoom);
   const vp=xr?.mode==="vr"?multiply4(xr.projection,multiply4(xr.view,xr.stage)):zoom===1?baseVP:multiply4(perspective(fov,asp,.12,42000),view);
   const inside=!xr&&!chase&&!remote&&!scoped&&!follow&&!pilotEntry&&!buggyDriver;
   const sealedView=inside&&enclosedLowerView(vp,camera.eye,v);
   this.hangarBuggyControl?.()?.updateMechTargets?.(!xr&&person.mechEVA&&!chase&&!remote?t=>projectScreen(vp,[t.x,t.y,t.z]):null,camera);
   this.hangarBuggyControl?.()?.updateSpatial?.(!chase&&!remote&&!v.seated&&!crewCamera&&xr?.mode!=="vr"&&lowerDeck(person)?p=>projectScreen(vp,p):null);
   const workshopControls=!person.buggyMounted&&lowerDeck(person)&&!chase&&!remote&&!v.seated&&!crewCamera?visibleWorkshopControls(xr?.mode==="vr"?[person.x,1.62,person.z]:camera.eye,p=>projectScreen(vp,p),k=>nearMachine(person,k)):[];
   this.shipModelingControl?.()?.updateHUD?.(xr?.mode==="vr"?[]:workshopControls);this.shipModelingControl?.()?.updateSpatial?.(!chase&&!remote&&!v.seated&&!crewCamera&&xr?.mode!=="vr"?Object.assign(p=>projectScreen(vp,p),{right:[vp[0],vp[4],vp[8]],up:[vp[1],vp[5],vp[9]],baseProject:p=>projectScreen(baseVP,p)}):null);
   this.pickVP=null;this.orbitVP=null;this.actorMarker=null;
   // Inertial sky moves in the opposite direction to the ship's manual
   // yaw/pitch. This same frame is used by the contact-marker overlay.
   const yaw=(Number.isFinite(v.attitudeYawDeg)?v.attitudeYawDeg:0)*DEG;
   const nose=(Number.isFinite(v.pitchDeg)?v.pitchDeg:0)*DEG;
   const bank=(v.monitorBelly||v.status==="atmosphere"?(v.rollDeg||0):0)*DEG;
   const inertialModel=multiply4(rotZ(-bank),multiply4(rotX(-nose),rotateY(yaw)));
   const sunlight=[0,1,2].map(i=>.86*inertialModel[i]+.65*inertialModel[i+4]+.52*inertialModel[i+8]);
   if(sky<.91){
    // Keep the star shell behind the distant globe and drift outward on approach.
    const stars=opening&&phase.showGlobe
     ?multiply4(inertialModel,multiply4(translate(0,0,(16000-planetDistance(opening))*.14),scale3(14,14,14)))
     :inertialModel;
    if(this.orbitSky)this.orbitSky.draw(multiply4(vp,inertialModel),Math.min(1,(.91-sky)*2),this.program);
    else this.drawMesh(this.shipStars,multiply4(vp,stars),[1,1,1],1,1);
    if(opening&&phase.showGlobe){
     const offset=(16000-planetDistance(opening))*.14;
     this.drawMesh(this.flybyDebris,multiply4(vp,multiply4(inertialModel,translate(0,0,offset))),[1,1,1],1,1);
    }
   }
   if(this.onlineUniverse&&v.canTranslate)this.drawUniverse(vp);
   const contacts=shipSensorContacts(v,this.shipCombat);
   this.shipTargets=[];
   if(phase.showGlobe&&opening){
    const r=600/this.R;
    const planetVP=multiply4(vp,multiply4(translate(...approachCenter(opening)),scale3(r,r,r)));
    const sun=sunlight;
    if(this.planetDetail)this.planetDetail.draw(this.globe,planetVP,sun,0,bodyById(this.planet.id),this.program);
    else this.drawMesh(this.globe,planetVP,sun,1,.14);
    this.drawMesh(this.globeIslands,planetVP,sun,1,.56);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    if(this.planetDetail)this.planetDetail.draw(this.globe,planetVP,sun,1,bodyById(this.planet.id),this.program);
    else this.drawMesh(this.cloud,planetVP,sun,.42,.32);
    gl.depthMask(true);gl.disable(gl.BLEND);
   }else if(phase.showGlobe){
    const progress=v.progress||0;
    const target=v.destinationId&&bodyById(v.destinationId);
    const origin=bodyById(v.originId);
    let hex=(target?.color||origin?.color||"#95bee5");
    if(v.status==="ascent"||v.status==="origin-orbit"&&!v.destinationId)hex=origin?.color||hex;
    hex=hex.replace("#","");
    const rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    const remaining=Math.hypot(1-(v.routeAlong??progress),v.crossTrack||0);
    const proximity=Math.max(0,1-Math.min(1,remaining));
    const radius=contacts.find(c=>c.id==="planet")?.routeView?(v.status==="orbit"&&v.autopilot?80:300):v.status==="ascent"?120:
     ["cruise","approach","flyby","orbit"].includes(v.status)?
      10+Math.pow(proximity,2.5)*210:120;
    const planetContact=contacts.find(c=>c.id==="planet");
    const celestial=planetContact?.position||[0,-50,-420];
    const planetProjection=projectScreen(vp,celestial);
    if(planetProjection)this.shipTargets.push({...planetProjection,id:"planet",name:planetContact?.name||"目的惑星"});
    const globe=multiply4(translate(...celestial),scale3(radius,radius,radius));
    if(this.planetDetail){
     const body=(planetContact?.type==="origin"?origin:target)||origin;
     const local=body?.id===this.planet.id;
     const matrix=multiply4(vp,multiply4(translate(...celestial),scale3(radius/this.R,radius/this.R,radius/this.R)));
     const sun=sunlight;
     this.planetDetail.draw(this.globe,matrix,sun,local?0:2,body,this.program,rgb);
     if(local)this.drawMesh(this.globeIslands,matrix,sun,1,.56);
     if((body?.pressure??1)>0){
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      this.planetDetail.draw(this.globe,matrix,sun,1,body,this.program);
      gl.depthMask(true);gl.disable(gl.BLEND);
     }
    }else this.drawMesh(this.shipPlanetSphere,multiply4(vp,globe),[.86,.65,.52],1,.88,rgb);
   }
   if(phase.showGlobe&&phase.showGround)gl.clear(gl.DEPTH_BUFFER_BIT);
   // Entry needs the *destination's* terrain before the player reaches it.
   // Exactly the same geodetic pad is later used to place the visible hull.
   const arrival=(arriving||v.sharedReplica&&v.isGrounded())&&
    this.shipArrivalPreview?.bodyId===v.flightBodyId?this.shipArrivalPreview:null;
   const groundTerrain=arrival?.terrain||this.terrain;
   let site=(v.sharedReplica&&(arriving||v.status==="landed"?v.landingSite:v.launchSite))||arrival?.site||(arriving&&v.flightBodyId!==this.planet.id?null:
    this.surfaceStarship?.present(this.planet.id)?this.surfaceStarship:
    v.launchSite?.bodyId===this.planet.id?v.launchSite:null);
   let residualEast=preEntry?.airEast??v.airEast??0,residualNorth=preEntry?.airNorth??v.airNorth??0,cloudCenterEast=0,cloudCenterNorth=0;
   // The scripted course travels along -Z; the terrain patch stores +Z north.
   const northSign=v.monitorBelly||preEntry?-1:1;
   if((arrival||v.status==="ascent")&&site&&(preEntry||["ascent","atmosphere","vtol"].includes(v.status)||v.monitorBelly&&v.status==="entry")){
    const east=Math.round(residualEast/500)*500,north=Math.round(residualNorth/500)*500;
    cloudCenterEast=east;cloudCenterNorth=northSign*north;
    const r=groundTerrain.planet.radiusM;
    site={...site,lat:site.lat+northSign*north/r*180/Math.PI,
     lon:site.lon+east/(r*Math.max(.05,Math.cos(site.lat*Math.PI/180)))*180/Math.PI};
    residualEast-=east;residualNorth-=north;
   }
   if(phase.showGround&&site&&groundTerrain){
    const radius=phase.airborneLandscape?32000:phase.lift>1800?18000:phase.lift>350?6200:phase.lift>80?1850:650;
    const key=[groundTerrain.planet.id,site.lat.toFixed(5),site.lon.toFixed(5),
     radius,site.yaw?.toFixed(3)||0,phase.airborneLandscape?"approach":v.isGrounded?.()?"ground":"air"].join(":");
    if(key!==this.shipTerrainKey||this.flightTerrain!==groundTerrain){
     this.shipTerrainPatch?.destroy();this.shipTerrainPatch=null;
     this.shipNearTerrainPatch?.destroy();this.shipNearTerrainPatch=null;
     const patch=phase.airborneLandscape?
      airborneTerrainGeometry((r,n)=>samplePatch(groundTerrain,site.lat,site.lon,r,n),groundTerrain.planet.radiusM):
      samplePatch(groundTerrain,site.lat,site.lon,radius,radius>650?60:104);
     if(v.isGrounded?.()&&radius===650){
      // 12.5 m far grid, 1.5625 m near grid. The central square is replaced, not overdrawn.
      const kept=[];for(let i=0;i<patch.indices.length;i+=3){const tri=Array.from(patch.indices.subarray(i,i+3));if(!tri.every(k=>Math.abs(patch.vertices[k*3])<=100&&Math.abs(patch.vertices[k*3+2])<=100))kept.push(...tri);}
      patch.indices=new Uint16Array(kept);this.shipNearTerrainPatch=new Mesh(gl,samplePatch(groundTerrain,site.lat,site.lon,100,128));
     }
     this.shipTerrainPatch=new Mesh(gl,patch);
     this.flightHeight=patch.heightAt||((x,z)=>patchContactHeight(patch,x,z));
     this.shipTerrainKey=key;this.flightTerrain=groundTerrain;
    }
    const pad=Number.isFinite(site.padElevationM)?site.padElevationM:
     terrainSurface(groundTerrain,site.lat,site.lon).elevationM;
    const groundMatrix=multiply4((preEntry||v.monitorBelly&&["entry","atmosphere"].includes(v.status))&&!chase?inertialModel:multiply4(rotX(["entry","atmosphere","ascent"].includes(v.status)?-nose:0),rotateY(["entry","atmosphere","vtol","ascent"].includes(v.status)?yaw:-(site.yaw||0))),
     translate(-residualEast,-pad-2.0-phase.lift,-northSign*residualNorth));
    if(this.onlineUniverse)this.drawUniverse(multiply4(vp,groundMatrix),{lat:site.lat,lon:site.lon,radius:groundTerrain.planet.radiusM,
     body:groundTerrain.planet.id,cx:0,cz:0,x:residualEast,z:residualNorth});
    const approachWeather=arrival?.weather?.sample?.(site.lat,site.lon,pad)||(!arrival?this.sceneWeather?.sample(site.lat,site.lon,pad):{});
    const localPressure=bodyById(groundTerrain.planet.id)?.pressure??1;
    const approachOptics=environmentOptics({planet:groundTerrain.planet,lat:site.lat,lon:site.lon,pressure:localPressure,weather:approachWeather,heightM:phase.lift,quality:this.adaptiveTerrainLOD.level});
    // Shader rays use the same tangent frame as the terrain, including pitch/yaw.
    // In vacuum keep the existing black sky and stars instead of blue haze.
    if(phase.airborneLandscape&&localPressure>=.05)this.drawAtmosphereSky(multiply4(vp,groundMatrix),approachOptics,phase.groundBlend);
    let fog=opticalFog(fogForGround({mode:this.fogMode,weather:approachWeather,illumination:Math.max(0,approachOptics.sun[1]),cameraHeightM:phase.lift}),approachOptics);
    if(phase.airborneLandscape){
     const driftX=this.flightWindX||0,driftZ=this.flightWindZ||0;
     const quality=this.adaptiveTerrainLOD.level;
     const cloudKey=[groundTerrain.planet.id,(arrival?.site?.lat??site.lat).toFixed(5),(arrival?.site?.lon??site.lon).toFixed(5),
      cloudCenterEast,cloudCenterNorth,cloudBand(approachWeather),localPressure,quality,
      Math.round(driftX/500),Math.round(driftZ/500)].join(":");
     if(cloudKey!==this.shipFlightCloudKey){
      const layers=flightCloudLayers({pressure:localPressure,weather:approachWeather,seed:groundTerrain.planet.seed,
       centerEast:cloudCenterEast-driftX,centerNorth:cloudCenterNorth-driftZ,quality,latitude:site.lat,timeDays:groundTerrain.planet.timeDays});
      const meshes=layers.map(({geometry,...layer})=>({...layer,mesh:this.cloudMesh(geometry)}));
      for(const layer of this.shipFlightClouds)layer.mesh.destroy();
      this.shipFlightClouds=meshes;this.shipFlightCloudKey=cloudKey;
     }
     // In a cloud bank, distant terrain is obscured progressively; cabin
     // and HUD remain clear because fog is reset before these are drawn.
     const haze=cloudCrossingHaze(this.shipFlightClouds,phase.lift,residualEast-driftX,northSign*residualNorth-driftZ);
     if(fog.enabled&&haze>0)fog={...fog,startM:fog.startM*(1-haze*.85),
      endM:Math.max(650,fog.endM*(1-haze*.75)),opacity:Math.min(.96,fog.opacity+haze*.20)};
    }
    this.setOpticalFog(fog);
    const grounded=v.isGrounded?.(),localSun=approachOptics.sun;
    const flightAtlas=localSun[1]>0&&phase.lift<4500?this.sunAtlas:null;
    const drift=cloudWind(approachWeather||{},site.lat,groundTerrain.planet.timeDays);
    const elapsed=Math.min(.1,Math.max(0,dt));
    this.flightWindX=((this.flightWindX||0)+drift.eastMps*elapsed);
    this.flightWindZ=((this.flightWindZ||0)+drift.northMps*elapsed);
    const cloudPose=translate(this.flightWindX,pad,this.flightWindZ);
    const padOffset=!arrival&&this.shipGroundState?.origin&&Number.isFinite(this.cx)?
     geoLocal(this.shipGroundState.origin.lat,this.shipGroundState.origin.lon,site.lat,site.lon,this.planet.radiusM):null;
    const parkedClouds=grounded&&padOffset&&this.sceneWeather?
     this.advanceClouds(site,geoOffset(this.shipGroundState.origin.lat,this.shipGroundState.origin.lon,this.cx,this.cz,this.planet.radiusM),650,dt):null;
    const cloudLocal=parkedClouds?multiply4(translate(this.cx-padOffset.eastM,0,this.cz-padOffset.northM),parkedClouds.offset):null;
    flightAtlas?.begin(localSun,residualEast,pad,northSign*residualNorth,Math.min(5500,220+phase.lift*3),map=>{
     if(phase.lift<390){
      const hullPose=multiply4(translate(residualEast,pad+phase.lift,northSign*residualNorth),rotateY(site.yaw||0));
      this.drawMesh(this.surfaceShipMeshes[v.hatchOpen?1:0],multiply4(map,hullPose),localSun);
      const local=multiply4(map,multiply4(hullPose,translate(0,2,0)));
      this.drawDeckMechs(local,this.shipCombat?.deckOps,ROOF_DECK_Y,v);
      if(grounded)this.drawSurfaceSecurity(local,{shipLocal:true});
      this.castMechs(local,this.hangarBuggy?.()?.fleet?.visualParts?.()||[]);
      if(padOffset){
       const forest=multiply4(map,translate(this.cx-padOffset.eastM,0,this.cz-padOffset.northM));
       for(const mesh of this.trees.slice(0,20))if(mesh.plantWind)this.drawInstancedMesh(mesh,forest,localSun);
      }
     }
    },map=>{
     if(cloudLocal)this.drawCloudBank(this.groundClouds,multiply4(map,cloudLocal),localSun,parkedClouds.opacity);
     if(phase.airborneLandscape)for(const layer of this.shipFlightClouds)this.drawCloudBank(layer.mesh,multiply4(map,cloudPose),localSun,layer.opacity);
    });
    gl.uniform4f?.(this.uSkid,...scarUniform(this.monitorStory,groundTerrain.planet,site));
    const terrainAlpha=phase.airborneLandscape?phase.groundBlend:1;
    // A cockpit needs a close near plane. Give the distant landscape its own
    // precision above 700 m, then restore the cockpit depth buffer.
    const distantPass=!xr&&phase.lift>700;
    const flightVP=distantPass?multiply4(perspective(fov,asp,phase.lift*.01,52000),view):vp;
    const groundVP=multiply4(flightVP,groundMatrix);
    const near=phase.lift<390&&padOffset&&this.patch&&this.groundPatchData?.radiusM<=4100&&
     Math.hypot(this.cx-padOffset.eastM,this.cz-padOffset.northM)<180;
    const locations=this.approachTowns(arrival?.locations);
    this.aerial.update(this.shipTerrainPatch,{terrain:groundTerrain,center:site,locations,
     cx:cloudCenterEast,cz:cloudCenterNorth,radius,height:phase.lift,
     quality:this.adaptiveTerrainLOD.level,inner:near?this.sceneryReach:0,
     excludeId:near?this.settlementId:null,heightAt:this.flightHeight});
    this.flightCenterEast=cloudCenterEast;this.flightCenterNorth=cloudCenterNorth;
    gl.uniform3fv(this.uDistrict,this.aerial.district);
    if(terrainAlpha<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
    this.drawMesh(this.shipTerrainPatch,groundVP,
     approachOptics.sun,terrainAlpha,.68);
    if(terrainAlpha<1)gl.disable(gl.BLEND);
    if(this.shipNearTerrainPatch)this.drawMesh(this.shipNearTerrainPatch,groundVP,approachOptics.sun,1,.68);
    flightAtlas?.end();gl.uniform3fv(this.uDistrict,[0,0,0]);
    gl.uniform4f?.(this.uSkid,0,0,0,0);
    if(terrainAlpha<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
    this.aerial.draw(this,groundVP,localSun,terrainAlpha);
    if(terrainAlpha<1)gl.disable(gl.BLEND);
    if(near){
     const local=multiply4(groundVP,translate(this.cx-padOffset.eastM,0,this.cz-padOffset.northM));
     for(const mesh of this.settlement)this.drawMesh(mesh,local,localSun,1,.64);
     for(const mesh of this.settlementDecor)this.drawMesh(mesh,local,localSun,1,.69);
     for(const mesh of this.trees)this.drawInstancedMesh(mesh,local,localSun,1,.63);
    }
    if(cloudLocal)this.renderWeatherClouds(groundVP,localSun,{...parkedClouds,offset:cloudLocal});
    if(phase.airborneLandscape&&this.shipFlightClouds.length){
     const cloudVP=multiply4(groundVP,cloudPose);
     // Back-to-front layers with depth testing against the terrain; clouds
     // never write depth over the ship, windows or pilot.
     gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
     gl.blendFuncSeparate?.(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
     gl.uniform1f(this.uHull,10);
     for(const layer of [...this.shipFlightClouds].sort((a,b)=>Math.abs(b.height-phase.lift)-Math.abs(a.height-phase.lift))){
      const ranges=cloudRanges(layer.mesh.cells,cloudVP,layer.mesh.cloudScratch);
      if(ranges.length)this.drawMesh(layer.mesh,cloudVP,approachOptics.sun,layer.opacity*terrainAlpha,.78,undefined,null,ranges);
     }
     gl.uniform1f(this.uHull,0);
     gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
     gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(distantPass)gl.clear(gl.DEPTH_BUFFER_BIT);
    this.setOpticalFog({startM:0,endM:1,opacity:0,color:[0,0,0]});
   }
   if(!phase.airborneLandscape&&this.shipFlightCloudKey){
    for(const layer of this.shipFlightClouds)layer.mesh.destroy();
    this.shipFlightClouds=[];this.shipFlightCloudKey="";
   }
   if(v.isGrounded?.()&&phase.showGround&&!arrival&&site)this.drawInspectors(multiply4(vp,translate(0,-2,0)),site,dt);
   if(v.isGrounded?.()&&phase.showGround&&!arrival){this.drawSurfaceSecurity(vp,{shipLocal:true});this.drawImpactScars(multiply4(vp,translate(0,-2,0)),this.surfaceStarship);}
   if(skid!=null){
    // Dust rolling off the two sides of the belly, carried aft as the ship slows.
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    for(let j=0;j<44;j++){
     const age=(skid*1.25+j*.618)%1,side=j%2?1:-1;
     if(age>skid*1.25)continue;
     const radius=1.2+age*4,travel=age*(22+v.airSpeed*.6);
     const model=multiply4(translate(side*(3.5+age*8+Math.sin(j*9)),-1+age*(7+2*Math.cos(j)),-19+travel),scale3(radius*1.6,radius,radius*2));
     this.drawMesh(this.ownerPrimitiveMeshes.sphere,multiply4(vp,model),[.5,1,.2],.19*(1-age)*Math.min(1,v.airSpeed/7),.91,[.75,.54,.32]);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
   }
   for(const star of contacts.filter(contact=>contact.type==="star"&&(!phase.airborneLandscape||pressure<.05))){
    const projection=projectScreen(vp,star.position);
    if(projection)this.shipTargets.push({...projection,id:star.id,name:star.name});
    if(v.canTranslate){const point=multiply4(translate(...star.position),scale3(5,5,5));
     this.drawMesh(this.shipPlanetSphere,multiply4(vp,point),[.8,.9,1],1,1);}
   }
   for(const c of contacts.filter(c=>c.charted&&isDockPort(c.id)||c.type==="waypoint")){
    const projection=projectScreen(vp,c.position);
    if(projection)this.shipTargets.push({...projection,id:c.id,name:c.name,faction:c.faction,type:c.type,distance:c.rangeM});
   }
   if(xr?.mode==="vr")for(const c of contacts.filter(c=>c.charted&&(!c.visual||c.rangeM>5000))){
    const length=Math.hypot(...c.position)||1;
    const point=c.position.map(n=>n*Math.min(1,1200/length));
    const size=Math.max(2,Math.hypot(...point)*.004);
    this.drawMesh(this.shipContactGem,multiply4(vp,multiply4(translate(...point),scale3(size,size,size))),[1,1,1],1,.99,[.27,.78,1]);
   }
   // Every hologram/sensor glyph shares the corresponding 3D target position.
   // Non-hostiles have no weapon locks and are drawn once, never as duplicate ships.
   if(!sealedView)for(const c of contacts.filter(c=>c.visual&&c.faction!=="hostile")){
    if(isDockPort(c.id)){
     // Fixed carrier frame: its bow points toward +Z encounter. Use the
     // same world-to-ship transform as its radar mark (including pitch).
     const base=encounterPointToShip([0,0,0],v);
     const axes=[[1,0,0],[0,1,0],[0,0,-1]].map(axis=>encounterPointToShip(axis,v).map((n,i)=>n-base[i]));
     const model=[...axes[0],0,...axes[1],0,...axes[2],0,...c.position,1];
     const portVP=multiply4(vp,model);
     this.drawMesh(this.stationMeshes.get(c.id)||this.carrierMesh,portVP,[.7,.9,.8],1,.88);
     if(isStationPort(c.id)){this.drawStationHabitat(portVP,c.id,v.carrierDocking?.portId===c.id&&v.carrierDocking.stage.startsWith("ring-")?v.carrierDocking.ringTime:Date.now()/1000);if(stationHasShipyard(c.id))this.drawShipyard(portVP);}
     const selectedDock=v.carrierDocking&&dockPortId(v.carrierDocking)===c.id?v.carrierDocking:null;
     const occupied=selectedDock?.occupied||(isStationPort(c.id)?stationOccupied(c.id):PORT_OCCUPIED);
     for(const b of PORT_BERTHS.filter(b=>occupied.includes(b.id)))this.drawMesh(this.freighterMesh,multiply4(vp,multiply4(model,translate(b.x,PORT_FLOOR+2,b.z))),[.8,.9,1],1,.90);
     if(selectedDock&&["countdown","approach"].includes(selectedDock.stage))
      this.drawMesh(this.carrierGateMesh,multiply4(vp,model),[1,1,1],1,1);
     continue;
    }
    const heading=c.hull==="cargo"&&c.velocity?.some(n=>Math.abs(n)>0)?encounterPointToShip(c.velocity,v):null;
    const orientation=heading?multiply4(rotateY(Math.atan2(-heading[0],-heading[2])),rotX(Math.atan2(heading[1]-2,Math.hypot(heading[0],heading[2])))):rotateY(0);
    const model=multiply4(translate(...c.position),multiply4(orientation,
     scale3(...(c.type==="resource"?[2.5,2.1,2.4]:CONTACT_HULL_SCALE[c.hull]||[.8,.8,.8]))));
    if(c.hull==="solar-facility"){
     const f=this.companyIndustries?.facilities.find(f=>c.id==="starway-solar-"+f.id);
     if(f)this.drawCompanyFacility(multiply4(vp,translate(...c.position)),f,[.85,.95,1]);
     continue;
    }
    if(c.hull==="mech"&&c.id.startsWith("story-m01-")){
     const mech=this.shipCombat?.nonHostiles.find(m=>m.id===c.id);
     if(mech){
      const p=shipContactPosition(mech,v);
      const parent=chase?multiply4(vp,rotZ((v.rollDeg||0)*DEG)):multiply4(vp,translate(0,-2,0));
      this.drawHostileMech(parent,translate(...p),{security:true,yaw:0,thrust:true,stance:1});
      continue;
     }
    }
    if(c.hull==="mech"){
     const base=multiply4(vp,translate(...c.position)),cube=this.ownerPrimitiveMeshes.cube;
     for(const [x,y,z,w,h,d] of [[0,0,0,3,4,2],[0,2.7,0,1.3,1.2,1.3],[-2,0,0,1,4,1],[2,0,0,1,4,1],[-.9,-3,0,1.3,3,1.5],[.9,-3,0,1.3,3,1.5]])this.drawMesh(cube,multiply4(base,multiply4(translate(x,y,z),scale3(w,h,d))),[.85,.95,1],1,.95,[.5,.7,.85]);
     continue;
    }
    const mesh=c.type==="resource"?this.shipPlanetSphere:this.freighterMesh;
    const color=c.faction==="friendly"?[.45,.77,1]:
     c.faction==="neutral"?[.45,.93,.65]:[.88,.75,.42];
    this.drawMesh(mesh,multiply4(vp,model),[.7,.9,.8],1,.88,color);
    if(preview&&c.id==="trade-caravan"){
     // Visible damage and intermittent incoming fire are an establishing shot,
     // not a second damage simulation.
     const seconds=this.monitorStory.workElapsed||0;
     const enemies=contacts.filter(t=>t.faction==="hostile");
     for(const [i,e] of enemies.entries()){
      const f=(seconds*.85+i*.37)%1,p=e.position.map((n,k)=>n+(c.position[k]-n)*f);
      const blast=multiply4(translate(...p),scale3(.85,.85,2.5));
      this.drawMesh(this.shipPlanetSphere,multiply4(vp,blast),[1,.7,.22],1,1,[1,.45,.12]);
     }
     const f=(seconds*1.4)%1,hit=c.position.map((n,k)=>n+[8,5,-12][k]);
     this.drawMesh(this.shipPlanetSphere,multiply4(vp,multiply4(translate(...hit),scale3(2+f*5,2+f*5,2+f*5))),[1,.6,.2],1-f,1,[1,.45,.12]);
    }
    // Asteroid mining impacts are visible in chase/cockpit/Quest stereo views.
    const impact=this.shipCombat?.flashes?.find(f=>f.id===c.id&&f.seconds>0);
    if(impact&&c.type==="resource"){
     const pulse=multiply4(translate(...c.position),scale3(3.3+impact.seconds*4,3.3+impact.seconds*4,3.3+impact.seconds*4));
     this.drawMesh(this.shipPlanetSphere,multiply4(vp,pulse),[1,.84,.51],
      Math.min(.52,impact.seconds*1.4),1,[1,.77,.33]);
    }
   }
   // Match the hull bank; fixed and rotating parts use separate transforms.
   const mountVP=chase?multiply4(vp,rotZ((v.status==="atmosphere"?(v.rollDeg||0):0)*DEG)):multiply4(vp,translate(0,-2,0));
   if(!sealedView&&(chase||this.shipCombat)){
    for(const mount of this.shipCombat?.turrets||v.turrets||this.defaultGroundTurrets){const t=this.shipCombat?.deckOps?.turrets?.[mount.id];this.drawShipTurret(mountVP,{...mount,...(t?.mode==="manual"?{yaw:t.yaw,pitch:t.pitch}:{}),enabled:mount.enabled&&this.shipCombat?.deckOps?.modules?.[mount.id]?.installed!==false,flash:t?.flash||0,recoil:t?.recoil||0,shotAt:t?.shotAt});}
    this.drawRoofBarrier(chase?mountVP:vp,this.shipCombat?.deckOps,chase);
    this.drawRoofSensors(chase?mountVP:vp,this.shipCombat?.deckOps,chase,(this.shipCombat?.radarAngle??(performance.now()/1000*1.45))/1.45,v);
    if(!this.shipCombat)this.drawShipTurret(mountVP,CIWS_MOUNT);
   }
   if(this.shipCombat){
    const encounterVisible=person.mechEVA||combatEligible(v)||this.shipCombat.manualEligible(v)||(!v.isGrounded?.()&&!v.inWarp&&!v.carrierDocking&&person.deck==="roof");
    this.drawDeckFlights(mountVP,this.shipCombat,v.isGrounded?.()?"ground":"space",v.isGrounded?.()?p=>p:p=>encounterPointToShip(p.map((n,k)=>n-shipEncounterPosition(v)[k]),v),!xr&&person.deck==="roof");
    for(const contact of encounterVisible?this.shipCombat.allContacts:[]){
     const pos=shipContactPosition(contact,v);
     const category=contact.faction||"hostile";
     const projected=projectScreen(vp,pos);
     if(projected&&!isDockPort(contact.id))this.shipTargets.push({...projected,id:contact.id,name:contact.name,
      faction:category,type:contact.type||"ship",distance:Math.hypot(
       pos[0],pos[1]-2,pos[2])});
     if(category==="hostile"){
      const direction=encounterPointToShip(contact.velocity,v);
      const yaw=Math.atan2(-direction[0],-direction[2]);
      const pitch=Math.atan2(direction[1]-2,Math.hypot(direction[0],direction[2]));
      const model=multiply4(translate(...pos),multiply4(rotateY(yaw),
       multiply4(rotX(pitch),scale3(...(CONTACT_HULL_SCALE[contact.hull]||[.9,.9,.9])))));
      const locked=this.shipCombat.lockSensorsReady(v)&&this.shipCombat.locked.includes(contact.id);
      const hit=this.shipCombat.flashes.some(f=>f.id===contact.id);
      const tint=contact.surrendered?[.72,.88,.95]:hit?[1,.95,.56]:
       locked?[1,.85,.42]:[1,.50,.37];
      this.drawMesh(this.freighterMesh,multiply4(vp,model),[.8,.76,.65],1,.87,tint);
      if(contact.shieldFlash>0){
       const bubble=multiply4(translate(...pos),scale3(2.2,2.2,2.2));
       this.drawMesh(this.shipShieldSphere,multiply4(vp,bubble),[.6,.9,1],
        Math.min(.38,contact.shieldFlash*1.1),.96,[.55,.85,1]);
      }
      for(const flash of this.shipCombat.flashes.filter(f=>f.id===contact.id&&!f.shield)){
       const blast=multiply4(translate(...pos),scale3(1.1+flash.seconds*3,1.1+flash.seconds*3,1.1+flash.seconds*3));
       this.drawMesh(this.shipPlanetSphere,multiply4(vp,blast),[1,.65,.2],
        Math.min(.85,flash.seconds*2),1,[1,.55,.12]);
      }
     }
     // The diamond is a true 3D marker visible in both Quest stereo eyes.
     if(this.shipCombat.sensorReady("radar",v)&&this.shipScannedIds?.has(contact.id)){
      const tint=(this.shipCombat.locked.includes(contact.id)||category==="resource"&&v.navigationTarget?.id===contact.id)?[1,.19,.17]:
       category==="hostile"?[1,.53,.21]:category==="friendly"?[.27,.70,1]:
       category==="neutral"?[.27,.95,.42]:[.95,.8,.38];
      const markerPos=[pos[0],pos[1]+Math.max(5,Math.min(11,Math.abs(pos[2])*.012)),pos[2]];
      const markerModel=multiply4(translate(...markerPos),
       scale3(3.2,3.2,3.2));
      this.drawMesh(this.shipContactGem,multiply4(vp,markerModel),[1,1,1],1,.99,tint);
     }
    }
    // Ship destroyed: explosion persists even after hp reaches zero and the
    // destroyed ship has disappeared from the live target list.
    for(const effect of encounterVisible?this.shipCombat.explosions:[]){
     const target=this.shipCombat.targets.find(t=>t.id===effect.id);
     if(!target)continue;
     const pos=shipContactPosition(target,v);
     const age=effect.total-effect.seconds,fade=Math.max(0,effect.seconds/effect.total);
     const outer=multiply4(translate(...pos),scale3(3+age*12,2.8+age*11,3+age*12));
     this.drawMesh(this.shipPlanetSphere,multiply4(vp,outer),[1,.68,.27],
      fade*.68,1,[1,.48,.09]);
     const core=multiply4(translate(...pos),scale3(1.8+age*3,1.8+age*3,1.8+age*3));
     this.drawMesh(this.shipPlanetSphere,multiply4(vp,core),[1,.92,.62],
      fade*.82,1,[1,.83,.45]);
     for(let k=0;k<9;k++){
      const angle=k*2.39996+effect.id.length*.37;
      const travel=(age*17)*(1+(k%3)*.27);
      const spark=[pos[0]+Math.cos(angle)*travel,
       pos[1]+Math.sin(angle*.69)*travel*.68,
       pos[2]+Math.sin(angle)*travel];
      const size=(.40+(k%3)*.22)*fade;
      const p=multiply4(translate(...spark),scale3(size,size,size*2));
      this.drawMesh(this.shipPlanetSphere,multiply4(vp,p),[1,.61,.20],fade,1,
       k%2?[1,.53,.13]:[1,.91,.50]);
     }
    }
    const defensePoint=point=>encounterPointToShip(point.map((n,i)=>n-shipEncounterPosition(v)[i]),v);
    const defenseDot=(point,size,color,alpha=1)=>{
     const model=multiply4(translate(...point),scale3(size,size,size));
     this.drawMesh(this.shipPlanetSphere,multiply4(vp,model),[1,1,1],alpha,1,color);
    };
    // Roof-mounted close-in defense gun tracks its latest incoming threat.
    const trace=this.shipCombat.defenseTraces.at(-1);
    const end=trace?defensePoint(trace.end):[CIWS_MOUNT.x,CIWS_MOUNT.y,-20];
    const dx=end[0]-CIWS_MOUNT.x,dy=end[1]-CIWS_MOUNT.y,dz=end[2]-CIWS_MOUNT.z;
    if(!sealedView)this.drawShipTurret(mountVP,{...CIWS_MOUNT,yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz)),aligned:Boolean(trace)});
    for(const burst of this.shipCombat.defenseBursts){
     const age=1-burst.seconds/burst.total;
     defenseDot(defensePoint(burst.position),1+age*6,[1,.55,.15],1-age);
    }
    for(const tracer of this.shipCombat.defenseTraces){
     const a=defensePoint(tracer.start),b=defensePoint(tracer.end);
     for(let k=0;k<12;k++)defenseDot(a.map((n,i)=>n+(b[i]-n)*k/12),.16,[1,.95,.55]);
    }
    for(const flare of this.shipCombat.flares)defenseDot(defensePoint(flare.position),.6,[1,.62,.16],Math.min(1,flare.seconds));
    for(const shot of encounterVisible?this.shipCombat.projectiles:[]){
     if(shot.weapon==="enemy-missile"){
      defenseDot(defensePoint(shot.position),.8,[1,.2,.12]);
      for(const point of shot.trail||[])defenseDot(defensePoint(point),.4,[1,.65,.2],.6);
      continue;
     }
     const target=this.shipCombat.targets.find(t=>t.id===shot.id)||this.shipCombat.nonHostiles.find(t=>t.id===shot.id);
     if(!target)continue;
     const destination=shipContactPosition(target,v);
     const progress=1-Math.max(0,shot.seconds)/Math.max(.01,shot.total);
     const relativePoint=point=>encounterPointToShip(point.map((n,i)=>n-shipEncounterPosition(v)[i]),v);
     const start=shot.origin?relativePoint(shot.origin):shot.enemy?destination:(shot.muzzle||[0,2,-7]);
     const end=shot.decoy?relativePoint(shot.decoy):shot.impact?relativePoint(shot.impact):shot.enemy?[0,2,-7]:destination;
     const seed=shot.id.length*.7;
     const point=shot.weapon==="missile"?missileTrailPoint(start,end,progress,seed):
      start.map((n,i)=>n+(end[i]-n)*progress);
     const radius=shot.weapon==="missile"?.80:.21;
     const model=multiply4(translate(...point),scale3(radius,radius,radius*2.8));
     this.drawMesh(this.shipPlanetSphere,multiply4(vp,model),
      shot.enemy?[1,.28,.15]:[1,.84,.35],1,1,
      shot.enemy?[1,.35,.18]:[1,.95,.55]);
     if(shot.weapon!=="missile"){
      for(let k=1;k<=7;k++){const f=progress-k*.014/Math.max(.1,shot.total);if(f<0)continue;defenseDot(start.map((n,i)=>n+(end[i]-n)*f),.20*(1-k/10),[1,.78,.32],1-k/9);}
     }
     if(shot.weapon==="missile"){
      // A visible tapering exhaust trail follows the curved guided body.
      for(let k=1;k<=15;k++){
       const f=Math.max(0,progress-k*.018);
       if(f<=0)continue;
       const q=missileTrailPoint(start,end,f,seed);
       const smokeSize=(.22+k*.14);
       const trail=multiply4(translate(...q),scale3(smokeSize,smokeSize,smokeSize));
       const flame=k<=4;
       this.drawMesh(this.shipPlanetSphere,multiply4(vp,trail),
        flame?[1,.76,.43]:[.58,.68,.79],
        (flame?.85:.23)*(1-k/17),.94,
        flame?[1,.69,.21]:[.55,.62,.68]);
      }
     }
    }
    if(chase&&this.shipCombat.player.shieldFlash>0){
     const bubble=multiply4(translate(0,0,0),scale3(19,10,25));
     this.drawMesh(this.shipShieldSphere,multiply4(vp,bubble),[.55,.85,1],
      Math.min(.28,this.shipCombat.player.shieldFlash),.97,[.6,.85,1]);
    }
   }
   if(chase){
    // Chase camera is ship-local: swiping orbits the camera; ship heading
    // rotates the inertial sky, not the camera's stored orbit offset.
    const bank=(v.monitorBelly||v.status==="atmosphere"?(v.rollDeg||0):0)*DEG;
    const bankedVP=multiply4(vp,rotZ(bank));
    this.drawMesh(v.interior.orbitalExterior?this.surfaceShipMeshes[2]:v.gearDown===false?this.shipGearUpMesh:v.hatchOpen&&v.isGrounded?.()&&site?this.groundedRampMesh(site,true):this.surfaceShipMeshes[v.hatchOpen?1:0],
     bankedVP,[.57,.89,.49],1,.83);
    this.drawShipWindowCrew(vp,rotZ(bank),[1,1,1],dt);
    const jets=shipJetTransforms(v,this.wingInput,this.ownerPrimitiveMeshes.cube);
    this.drawExhaustJets(bankedVP,jets);
   }else{
    const lightLevel=cabinLight(opening);
    // The sky and globe are already drawn. Tint only the cabin and its occupants.
    if(lightLevel<1)gl.uniform4f(this.uSceneTint,.10,.22,.36,1-lightLevel);
    gl.uniform1f(this.uHull,5);
    this.drawMesh(v.hatchOpen&&v.isGrounded?.()&&site?this.groundedRampMesh(site):this.shipUnifiedMeshes[v.interior.orbitalExterior?2:v.hatchOpen?1:0],vp,[.57,.89,.49],1,.83);
    gl.uniform1f(this.uHull,0);
    const exteriorVP=multiply4(vp,translate(0,-2,0));
    this.drawMesh(this.bridgeSurround,exteriorVP,[.57,.89,.49],1,.83);
    this.drawCanopy(exteriorVP,[.57,.89,.49]);
    const cabinKey=JSON.stringify(v.interior.personalCabin);
    if(this.personalCabinKey!==cabinKey||!this.personalCabinMesh){
     this.personalCabinMesh?.destroy();this.personalCabinMesh=new Mesh(this.gl,personalCabinGeometry(v.interior.personalCabin,UPPER_Y));this.personalCabinKey=cabinKey;
    }
    this.drawMesh(this.personalCabinMesh,vp,[.57,.89,.49],1,.83);
    if(v.roofAirlock&&!v.roofAirlock.inner){const gate=multiply4(translate(0,UPPER_Y+1.35,ROOF_INNER_Z),scale3(ROOF_RAMP.halfWidth*2,2.7,.22));this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(vp,gate),[.75,.9,1],1,.86,[.24,.34,.40]);}
    if(!v.roofHatchOpen){const gate=multiply4(translate(0,UPPER_Y+1.35,ROOF_OUTER_Z),scale3(ROOF_RAMP.halfWidth*2,2.7,.22));this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(vp,gate),[.75,.9,1],1,.86,[.24,.34,.40]);}
    if(v.airlock&&!v.airlock.inner){const gate=multiply4(translate(0,HATCH_HEIGHT/2,INNER_HATCH_Z),scale3(EXIT_RAMP.halfWidth*2,HATCH_HEIGHT,.22));this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(vp,gate),[.75,.9,1],1,.86,[.24,.34,.40]);}
    // Use the final camera, including third-person and cutscene offsets.
    // Keep both VR eyes, manual sights and vehicle transitions conservative.
    const hiddenFloor=inside&&floorHidesHangar(vp,camera.eye,person);
    const hiddenWorkshop=hiddenFloor||(inside&&aboveForwardWorkshop(camera.eye,person));
    if(!hiddenWorkshop){const er=ENGINE_ROOM,plant=v.powerPlant,draw=(x,y,z,w,h,d,color)=>this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(vp,multiply4(translate(x,y,z),scale3(w,h,d))),[.75,.9,1],1,.86,color);
     if(!v.interior.engineRoomDoorOpen)draw(0,er.doorHeight/2,er.wallZ,er.doorHalf*2,er.doorHeight,.22,[.24,.34,.40]);
     const color=plant?.failed?[.95,.18,.10]:plant?.load>100?[1,.6,.12]:[.15,.8,.85];
     // The service port faces the engine-room aisle (+Z).
     const lesson=this.monitorStory,repair=lesson?.stage==="repairing";
     const p=repairPose(repair?lesson.workElapsed:16);
     const cx=GENERATOR.x,cy=1.46,cz=GENERATOR.z+1.31;
     const steel=[.62,.71,.79],dark=[.09,.13,.17],gold=[.94,.59,.2];
     const place=(shape,x,y,z,w,h,d,tint,rot=rotZ(0))=>{
      const model=multiply4(translate(x,y,z),multiply4(rot,multiply4(scale3(w,h,d),translate(0,-.5,0))));
      this.drawMesh(this.ownerPrimitiveMeshes[shape],multiply4(vp,model),[.65,.82,.65],1,.86,tint);
     };
     const disk=(x,y,z,d,h,c)=>place("cylinder",x,y,z,d,h,d,c,rotX(Math.PI/2));
     disk(cx,cy,cz,1.82,.18,dark);
     for(let i=0;i<16;i++){
      const a=i*Math.PI/8,x=cx+.69*Math.cos(a),y=cy+.69*Math.sin(a);
      place("cube",x,y,cz+.13,.39,.23,.28,i%2?steel:[.29,.38,.45],rotZ(a));
      place("cube",x,y,cz+.28,.27,.04,.025,repair?(p.power*16>i?[.1,.9,1]:dark):color,rotZ(a));
     }
     disk(cx,cy,cz+.105,1.04,.04,[.025,.042,.06]);
     if(repair||!plant?.failed||lesson?.generatorReady){
      const u=p.seat,h=this.hangarBuggy?.()?.handling,lift=repair&&this.coreLift&&h&&p.travel<1;
      const x=lift?h.x:cx*u,y=lift?h.y-.42:1.83+(cy-1.83)*u,z=lift?h.z:-8.15+(cz+.16+8.15)*u;
      if(lift)place("cube",x,h.y-.1,z,.055,.2,.055,gold);
      const meshes=this.ownerPrimitiveMeshes;
      if(!meshes.generatorCore||this.coreSource!==this.coreShape){
       let data=this.coreShape;
       if(!data){
        const blank=new ManualMachine("lathe",.5);blank.clampStock();
        for(let i=0;i<18;i++)finishPass(blank,i);
        data=blank.previewPart().cadMesh;
       }
       meshes.generatorCore?.destroy();meshes.generatorCore=new Mesh(this.gl,cadMeshGeometry(data));this.coreSource=this.coreShape;
      }
      place("generatorCore",x,y,z,.72,.72,.72,steel,rotateY(-Math.PI/2));
      if(u===1)disk(cx,cy,cz+.43+.56*(1-p.shaft),.15,.28,gold);
      for(const b of p.bolts){
       if(!b.active&&!b.depth)continue;
       const a=b.id*Math.PI/4,bx=cx+.282*Math.cos(a),by=cy+.282*Math.sin(a),bz=cz+.54+.13*(1-b.depth);
       disk(bx,by,bz-.06,.042,.15,dark);
       disk(bx,by,bz,.079,.04,gold);
       place("cube",bx,by,bz+.022,.045,.012,.006,dark,rotZ(b.depth*19));
       if(b.active){
        disk(bx,by,bz+.12,.063,.21,steel);
        place("cube",bx+.09,by,bz+.26,.27,.095,.14,gold);
        place("cube",bx+.18,by-.08,bz+.26,.07,.2,.1,dark);
       }
      }
     }
     draw(ENGINE_PANEL.x,1.4,ENGINE_PANEL.z,.9,.08,.48,color);
     draw(RESERVE_BANK.x,1.6,RESERVE_BANK.z+RESERVE_BANK.depth/2+.02,RESERVE_BANK.width*Math.max(.03,(plant?.reserveSeconds??60)/60),.10,.06,[.2,.75,.95]);
    }
    const shop=this.shipModeling?.();
    // Player-built CAD assemblies, held parts and active cuts can extend
    // beyond the fixed benches. Keep their normal per-mesh visibility path.
    if(!hiddenWorkshop||shop?.parts?.length||shop?.assembly?.parts?.length||
       Object.values(shop?.machines??{}).some(m=>m?.inspectionGrip||m?.zoomWorkpiece||m?.running||m?.automation||m?.cutEvent)){
     this.drawShipModelingBench(vp,xr?.mode==="vr"?workshopControls:[]);
    }else{
     // Preserve spindle phase used by metrology and stop/restart even off screen.
     const machines=shop?.machines,now=performance.now();
     const anim=this.machineAnimation??=new Map();
     for(const kind of Object.keys(MACHINES)){
      const machine=machines?.[kind];
      if(machine)this.advanceSpindle(anim,kind,machine,now);
     }
    }
    if(!hiddenFloor)this.drawHangarBuggy(vp);
    const npcPose=this.crewSortie?.();if(npcPose){if(npcPose.parts?.length){const buggy=this.hangarBuggy?.();if(buggy)this.drawBuggyParts(vp,npcPose.parts,buggy);}this.drawMiningCrewDriver(vp,npcPose,[.72,.9,1],dt,0,0,npcPose.time);}
    if(buggyDriver&&buggyDriver.kind!=="mech")this.drawBuggyDriver(vp,buggyDriver,[.72,.9,1],dt);
    const xrBody=xr?.mode==="vr",playerV10Ready=this.avatarV10Assets.get(this.avatarV10.player.model);
   this.drawSecurityArmory(vp,person,!xr&&!crewCamera&&!chase&&!remote&&!v.seated);
   if(pilotEntry)this.drawMechPilot(pilotEntry,vp,dt,person.suitOn);
   this.drawGuests(vp,[-.3,.9,.52],dt,{
    zone:"ship:"+(person.deck||"upper"),x:person.x,z:person.z,
    y:deckHeight(person.deck||"upper",person.z,person.hatchPassable,person.rampEndY),
    yaw:person.yaw||0,motion:v.seated?"Seated":person.greetings?.playerMoving?"walk":"idle"
   },t=>({x:t.x,y:t.y,z:t.z}));
   this.drawShipAvatars(vp,person,dt,!pilotEntry&&!person.buggyMounted&&(xrBody?Boolean(xr.showAvatar||playerV10Ready):Boolean(crewCamera)));
   // Desktop roof view: show the same stylised carried game prop in first person.
   if(!xr&&!crewCamera&&!person.buggyMounted&&person.deck==="roof"&&(this.surfaceStarship?.securityArmory?.player.ready||this.surfaceStarship?.securityArmory?.left.ready)){
    const dx=camera.target[0]-camera.eye[0],dz=camera.target[2]-camera.eye[2],yaw=Math.atan2(dx,dz);
    this.drawSecurityGear(vp,multiply4(translate(camera.eye[0]+Math.sin(yaw)*.51,camera.eye[1]-1.52,camera.eye[2]+Math.cos(yaw)*.51),rotateY(yaw)),{id:"player"},[.72,.9,1]);
   }
    const cockpitVP=multiply4(vp,translate(0,UPPER_Y,0));

    if(this.monitorStory?.stage==="inspect"&&this.monitorStory.partShown){
     const t=Math.min(1,this.monitorStory.workElapsed/1.1);
     const shaft=multiply4(translate(-3.15+1.82*t,1.06+.27*t,-10.3+.53*t),rotZ(1.42));
     for(const [y,r,h,c] of [[-.16,.095,.27,[.64,.67,.7]],[.16,.095,.26,[.32,.34,.36]],[-.035,.108,.035,[.8,.23,.065]],[.26,.145,.06,[.44,.48,.53]]]){
      this.drawMesh(this.ownerPrimitiveMeshes.cylinder,multiply4(vp,multiply4(shaft,multiply4(translate(0,y,0),scale3(r,h,r)))),[.6,.92,.5],1,.76,c);
     }
    }
    if(lightLevel<1)gl.uniform4f(this.uSceneTint,1,1,1,0);
    if(v.seated&&lightLevel>.5)this.drawCockpitRadar(cockpitVP,v);
    // Quest stereoscopic holograms share the same ship-local space and cockpit
    // state as physical controls. The 2D overlays remain desktop-only.
    if(xr?.mode==="vr"&&v.seated){
     this.drawMesh(this.shipHoloPlate,cockpitVP,[.72,.92,1],.75,1);
     const gravBody=bodyById(v.flightBodyId||v.originId);
     const height=phase.lift;
     const gravity=gravBody?gravBody.gravity*Math.pow(gravBody.radiusM/(gravBody.radiusM+height),2):null;
     const readouts=xrHologramReadouts(v,{height,gravity});
     const key=readouts.map(r=>r.text).join("/");
     if(this.shipHoloReadoutKey!==key){
      this.shipHoloReadout?.destroy();
      const digits=builder(),centers=XR_HOLO_READOUT_X;
       readouts.forEach((r,i)=>holoLetters(digits,r.text,centers[i],XR_HOLO_READOUT_Y-.042,XR_HOLO_Z+.05,
        {size:.0055,color:[.91,1,.94]}));
      this.shipHoloReadout=new Mesh(gl,digits);this.shipHoloReadoutKey=key;
     }
     if(this.shipHoloReadout)this.drawMesh(this.shipHoloReadout,cockpitVP,[1,1,1],1,1);
     for(const lever of XR_HOLO_SLIDERS){
      const raw=lever.vol?(v.volThrottle||0)*100:v.warpEngaged?125:(v.throttle||0)*100;
      const frac=Math.max(0,Math.min(1,(raw+100)/(lever.vol?200:225)));
      const transform=multiply4(translate(lever.x,lever.minY+frac*(lever.maxY-lever.minY),lever.z+.057),
       scale3(.086,.055,.04));
      this.drawMesh(this.shipCockpitButtons,multiply4(cockpitVP,transform),[.95,.95,1],.96,1,
       lever.vol?[.52,.66,1]:[.43,1,.81]);
     }
     for(const button of XR_HOLO_BUTTONS){
      const model=this.shipCombat;
      const active=button.id==="autopilot"?v.autopilot:
       button.id==="lock"?model?.lockSensorsReady(v)&&model?.fireControl:button.id==="radar"?v.radarHologram!==false:button.id==="autoFire"?model?.autoFire:
       button.id==="ciws"?model?.ciwsEnabled:button.id==="gear"?v.gearDown:
       button.id==="hatch"?v.hatchOpen:false;
      const color=active?[.19,1,.54]:
       button.id==="primary"?[1,.83,.29]:
       button.id.startsWith("repair")?[.31,.77,1]:
       button.id==="autoFire"?[1,.30,.31]:[.27,.80,.98];
      const tr=multiply4(translate(button.x,button.y,button.z+.08),scale3(.085,.047,.04));
      this.drawMesh(this.shipCockpitButtons,multiply4(cockpitVP,tr),[1,1,1],.95,1,color);
     }
    }
    // VR-native clearance countdown and docking status; no DOM dependency.
    if(v.seated&&(v.carrierDocking||isDockPort(v.navigationTarget?.id))){
     const d=v.carrierDocking,range=d?Math.round(Math.hypot(...dockingPoint(d,CARRIER_GATE).map((n,i)=>n-dockingPosition(v)[i]))):0;
     const label=d?{countdown:"CLEAR "+Math.ceil(d.countdown),approach:"GATE "+(range>50?Math.round(range/10)*10:range)+" M",align:"AUTO DOCK",descend:"DESCENDING",berth:"TO BERTH",docked:"DOCKED "+d.berthId,"depart-rise":"DEPARTURE","depart-align":"DEPARTURE","depart-exit":"DEPARTURE"}[d.stage]:"DOCK - PRIMARY";
     if(this.carrierReadout?.key!==label){this.carrierReadout?.mesh.destroy();const b=builder();holoLetters(b,label,0,2.63,-13.0,{size:.027,color:[.25,1,.58]});this.carrierReadout={key:label,mesh:new Mesh(gl,b)};}
     this.drawMesh(this.carrierReadout.mesh,cockpitVP,[1,1,1],1,1);
    }
    // Pitch ladder and navigation tape live on the transparent forward glass,
    // not on a screen-space DOM overlay (WebXR cannot see those overlays).
    const telemetry=v.monitorBelly&&["entry","atmosphere"].includes(v.status)
     ?{status:"atmosphere",attitudeYawDeg:v.attitudeYawDeg,pitchDeg:v.pitchDeg,rollDeg:v.rollDeg,
       airSpeed:v.airSpeed,airEast:v.airEast,airNorth:-v.airNorth,landingSite:v.landingSite}:v;
    const glass=v.seated&&(xr?.mode==="vr"||this.shipHUDMode==="glass")?windshieldTelemetry(telemetry,{
     body:bodyById(windshieldBodyId(v)),height:phase.lift}):null;
    if(glass){
     const key=[glass.pitchDeg.toFixed(1),Math.round(glass.rollDeg||0),Math.round(glass.headingDeg),
      glass.speedMps===null?"—":Math.round(glass.speedMps/3),
      glass.altitudeM===null?"—":Math.round(glass.altitudeM/10),
      glass.lat===null?"—":glass.lat.toFixed(3),glass.lon===null?"—":glass.lon.toFixed(3)].join("/");
     if(key!==this.shipWindshieldHUDKey){
      this.shipWindshieldHUD?.destroy();
      this.shipWindshieldHUD=new Mesh(gl,shipWindshieldMesh(glass));
      this.shipWindshieldHUDKey=key;
     }
     this.drawMesh(this.shipWindshieldHUD,cockpitVP,[.75,1,.94],.91,1);
    }
    // Reachable physical HOTAS in the existing ship-local coordinate system.
     if(v.seated){
      const commands=this.shipVRHotas||{};
      for(const side of ["left","right"]){
       const base=XR_HOTAS[side];
       const value=side==="left"?(v.throttle||0):(commands.pitch||0);
       const yaw=side==="right"?(commands.yaw||0):0;
       this.drawMesh(this.shipHotasBase,multiply4(cockpitVP,translate(base.x,.79,base.z)),[.8,.89,1],1,.93);
       const lever=side==="left"?
        translate(base.x,.88,base.z+(commands.leverTravel??value*XR_HOTAS_TRAVEL_M)):
        multiply4(translate(base.x,.88,base.z),multiply4(rotZ(-yaw*.29),rotX(value*.32)));
       this.drawMesh(this.shipHotasLevers[side],multiply4(cockpitVP,lever),[.9,.92,1],1,.96);
      }
     }
     // Physical switch caps share one set of positions with Quest ray picking.
    this.shipCockpitControls=[];
    if(!v.seated&&v.isNearSeat?.()){
     const seat=projectScreen(cockpitVP,[0,1.1,PILOT_SEAT_Z+.55]);
     if(seat)this.shipCockpitControls.push({...seat,id:"seat"});
    }
    if(v.seated||person.mode==="cockpit"){
     const leverProjection=projectScreen(cockpitVP,COCKPIT_LEVER);
     if(leverProjection)this.shipCockpitControls.push({...leverProjection,id:"throttle"});
     // Windshield combiner bars replace the large central instrument panel.
     for(const [y,amount,color] of [[1.8,this.shipCombat?.player.shield??100,[.2,.8,1]],[1.65,this.shipCombat?.player.hp??100,[.3,1,.4]]]){
      const bar=multiply4(translate(-.9+amount*.009,y,-13.04),scale3(Math.max(.001,amount*.009),.025,.006));
      this.drawMesh(this.shipCockpitButtons,multiply4(cockpitVP,bar),[1,1,1],.8,1,color);
     }
     for(const {id,position} of COCKPIT_SWITCHES){
      const mapped=this.shipControlLayout?.[COCKPIT_SWITCHES.findIndex(s=>s.id===id)]||"none";
      const color=mapped==="scan"?[.18,.86,1]:mapped==="weapon"?[1,.8,.2]:
       mapped==="fire"?[1,.22,.15]:mapped==="hatch"?[.27,.92,.55]:
       mapped==="auto"?[.65,.75,1]:mapped==="camera"?[.70,.70,1]:
       mapped==="wide"?[.85,.95,1]:[.20,.23,.27];
      const transform=multiply4(translate(...position),scale3(.085,.04,.085));
      this.drawMesh(this.shipCockpitButtons,multiply4(cockpitVP,transform),[.9,.9,1],1,.98,color);
      const projected=projectScreen(cockpitVP,position);
      if(projected)this.shipCockpitControls.push({...projected,id});
     }
    }
   }
   return chase?"ship-exterior":"ship-interior";
  }

 /** A train follows its actual geodesic rail path, never a free-flight camera proxy. */
 renderRailJourney(asp,dt=1/60){
  const pose=this.railJourney?.pose,locations=this.railJourney?.locations||[];
  if(!pose)return this.renderTrainInterior(asp,dt);
  const R=this.planet.radiusM,gl=this.gl;
  this.trainClock+=Math.max(0,Math.min(.1,dt));
  const start=this.railJourneyOrigin;
  const moved=start?geoLocal(start.lat,start.lon,pose.lat,pose.lon,R):null;
  if(!start||!moved||Math.hypot(moved.eastM,moved.northM)>270){
   const station=pose.state.mode==="stopped"?pose.state.station:
    pose.progress>.996?pose.state.nextStation:pose.progress<.004?pose.state.fromStation:null;
   const home=station?locations.find(p=>p.id===station.id):null;
   const anchor=home&&Math.hypot(...Object.values(geoLocal(home.lat,home.lon,pose.lat,pose.lon,R)).slice(0,2))<600?
    {lat:home.lat,lon:home.lon}: {lat:pose.lat,lon:pose.lon};
   this.railJourneyOrigin=anchor;
   this.railJourneyGeo={lat:pose.lat,lon:pose.lon};
   this.railJourneyPatch?.destroy();this.railJourneyTrack?.destroy();
   for(const mesh of [...this.railJourneyTrees,...this.railJourneyGrass])mesh.destroy();
   this.railJourneyTrees=[];this.railJourneyGrass=[];
   this.railJourneyData=samplePatch(this.terrain,anchor.lat,anchor.lon,880,58);
   this.railJourneyPatch=new Mesh(gl,this.railJourneyData);
   const center=geoLocal(anchor.lat,anchor.lon,pose.lat,pose.lon,R);
   const railRows=railwayTrackSamples(this.terrain,locations,pose,{spanM:1550,steps:60}).map(p=>
    ({...p,x:p.x+center.eastM,z:p.z+center.northM}));
   const geom=trackGeometry(railRows);
   this.railJourneyTrack=geom.indices.length?new Mesh(gl,geom):null;
   // LOD: native grass/trees from the same planetary seed as free exploration.
   const groundAt=(x,z)=>patchSceneryHeight(this.railJourneyData,x,z);
   const plan=planWorldScenery({seed:this.planet.seed,cx:0,cz:0,radius:880,barren:!planetHasFlora(this.planet.id),planetId:this.planet.id,day:Math.floor(this.planet.timeDays),
    groundAt,settlementId:"wilderness",
    biomeAt:(x,z)=>{
     const p=geoOffset(anchor.lat,anchor.lon,x,z,R);
     return terrainSurface(this.terrain,p.lat,p.lon);
    }});
   const scenery=buildSceneryInstances({...plan,trees:plan.trees.slice(0,850),
    grass:plan.grass.slice(0,2000)});
   this.railJourneyTrees=scenery.woods.map(g=>Object.assign(new InstancedMesh(gl,sceneryPrototype(g.kind),g.transforms,true),{plantWind:Boolean(plantSpec(g.kind.split("|")[0]))||g.kind.startsWith("grass-")}));
   this.railJourneyGrass=scenery.meadow.map(g=>Object.assign(new InstancedMesh(gl,sceneryPrototype(g.kind),g.transforms,true),{plantWind:Boolean(plantSpec(g.kind.split("|")[0]))||g.kind.startsWith("grass-")}));
  }
  const pos=geoLocal(this.railJourneyOrigin.lat,this.railJourneyOrigin.lon,pose.lat,pose.lon,R);
  const tx=pos.eastM,tz=pos.northM,ty=pose.elevationM,heading=pose.yaw;
  const mode=this.trainInterior.camera||"follow";
  let eye,target=[tx,ty+2.7,tz+3];
  if(mode==="rts")eye=[tx+90,ty+205,tz-80];
  else if(mode==="fixed"){
   const fixed=this.railCameraFixed;
   const far=fixed?geoLocal(fixed.at.lat,fixed.at.lon,pose.lat,pose.lon,R):null;
   if(!fixed||fixed.fromId!==pose.fromId||fixed.toId!==pose.toId||
     Math.hypot(far.eastM,far.northM)>470){
    const at=geoOffset(pose.lat,pose.lon,
     Math.cos(heading)*62+Math.sin(heading)*100,
     -Math.sin(heading)*62+Math.cos(heading)*100,R);
    this.railCameraFixed={at,fromId:pose.fromId,toId:pose.toId,
     elevationM:pose.elevationM};
   }
   const near=geoLocal(this.railJourneyOrigin.lat,this.railJourneyOrigin.lon,
    this.railCameraFixed.at.lat,this.railCameraFixed.at.lon,R);
   eye=[near.eastM,this.railCameraFixed.elevationM+32,near.northM];
  }else eye=[tx-Math.sin(heading)*58+Math.cos(heading)*26,ty+23,
    tz-Math.cos(heading)*58-Math.sin(heading)*26];
  const vp=multiply4(perspective((mode==="rts"?60:57)*DEG,asp,.65,55000),
   lookAt(eye,target,mode==="rts"?[0,1,0]:undefined));
  this.pickVP=null;this.actorMarker=null;
  const light=[.40,Math.max(.4,this.planet.illumination(pose.lat,pose.lon)),.24];
  const far=this.railJourneyHorizonGeo?geoLocal(this.railJourneyHorizonGeo.lat,
   this.railJourneyHorizonGeo.lon,pose.lat,pose.lon,R):null;
  if(!this.railJourneyHorizon||!far||Math.hypot(far.eastM,far.northM)>6200){
   this.railJourneyHorizon?.destroy();
   this.railJourneyHorizon=new Mesh(gl,buildDistantLandscape(this.terrain,pose.lat,pose.lon));
   this.railJourneyHorizonGeo={lat:pose.lat,lon:pose.lon};
  }
  const offset=geoLocal(this.railJourneyOrigin.lat,this.railJourneyOrigin.lon,
   this.railJourneyHorizonGeo.lat,this.railJourneyHorizonGeo.lon,R);
  this.drawMesh(this.railJourneyHorizon,multiply4(vp,translate(offset.eastM,0,offset.northM)),light,1,.52);
  this.drawMesh(this.railJourneyPatch,vp,light,1,.57);
  if(this.railJourneyTrack)this.drawMesh(this.railJourneyTrack,vp,light,1,.86);
  for(const mesh of this.railJourneyGrass)this.drawInstancedMesh(mesh,vp,light,1,.65);
  for(const mesh of this.railJourneyTrees)this.drawInstancedMesh(mesh,vp,light,1,.62);
  // On the last kilometre, station buildings are drawn on the same terrain tile.
  for(const station of this.railway?.live(this.planet.timeDays)?.map(s=>
    s.mode==="stopped"?s.station:s.nextStation)||[]){
   if(!station)continue;
   const at=railwayStationCoordinates(this.terrain,locations,station.id);
   if(!at)continue;
   const local=geoLocal(this.railJourneyOrigin.lat,this.railJourneyOrigin.lon,at.lat,at.lon,R);
   if(Math.hypot(local.eastM-tx,local.northM-tz)>800)continue;
   const g=terrainSurface(this.terrain,at.lat,at.lon);
   const world=multiply4(translate(local.eastM,Math.max(0,g.elevationM),local.northM),rotateY(heading));
   this.drawMesh(this.railwayStationMesh,multiply4(vp,world),light,1,.77);
  }
  this.drawRailwayVehicle(vp,light,tx,ty,tz,heading,pose);
  return "train-exterior";
 }
 drawRailwayVehicle(vp,light,x,y,z,yaw,pose){
  const world=multiply4(translate(x,y,z),rotateY(yaw));
  const frame=multiply4(vp,world);
  this.drawMesh(this.railwayTrainMesh,frame,light,1,.80);
  const ease=.5-.5*Math.cos(Math.PI*(pose.progress||0));
  const motion=locomotiveMotion((pose.totalM||0)*ease,this.trainClock,pose.speedMps||0);
  for(const side of [-1.83,1.83]){
   for(const z0 of [14.2,17.1,20.1]){
    const gear=multiply4(translate(side,1.02,z0),rotX(motion.phase));
    this.drawMesh(this.railWheelSpokes,multiply4(frame,gear),light,1,.93);
   }
  }
  for(const rod of motion.rod){
   const long=[1,0,0,0,0,1,0,0,0,0,rod.length,0,0,0,0,1];
   const model=multiply4(translate(rod.x,rod.y,rod.z),multiply4(rotX(rod.angle),long));
   this.drawMesh(this.railConnectingRod,multiply4(frame,model),light,1,.87);
  }
  const smokeLife=pose.state?.mode==="stopped"?.38:1;
  this.gl.enable(this.gl.BLEND);
  this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA);
  this.gl.depthMask(false);
  for(const puff of motion.smoke){
   const sc=puff.scale*smokeLife;
   const scale=[sc,0,0,0,0,sc,0,0,0,0,sc,0,0,0,0,1];
   const model=multiply4(translate(puff.x,puff.y,puff.z),scale);
   this.drawMesh(this.railSmokePuff,multiply4(frame,model),light,.40,.92);
  }
  this.gl.depthMask(true);this.gl.disable(this.gl.BLEND);
 }
 renderTrainInterior(asp,dt=1/60){
  const gl=this.gl,kind=this.trainInterior.carriage||"passenger";
  const actorPose=this.trainInterior.pose||{x:0,z:1.4,yaw:0};
  const roomKey=kind+":"+(this.trainInterior.hideWalls?"open":"closed");
  if(!this.trainRoomMeshes.has(roomKey))
   this.trainRoomMeshes.set(roomKey,new Mesh(gl,
    trainInteriorGeometry(kind,{hideWalls:this.trainInterior.hideWalls})));
  this.trainClock+=Math.min(.1,Math.max(0,dt));
  const moving=this.trainInterior.mode==="travel",sway=moving?Math.sin(this.trainClock*3.4)*.11:0;
  gl.clearColor(.055,.075,.073,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const vp=this.xrInteriorVP(actorPose)||
   multiply4(perspective(55*DEG,asp,.25,55000),
    lookAt([9+sway,7.1,11],[0,1.25,-.1]));
  this.pickVP=null;
  // The window background is a real, updated local planetary terrain mesh,
  // not a static illustration. It moves as the train progresses along the track.
  const pose=this.railJourney?.pose;
  if(pose){
   const moved=this.trainWindowGeo?geoLocal(this.trainWindowGeo.lat,this.trainWindowGeo.lon,
    pose.lat,pose.lon,this.planet.radiusM):null;
   if(!this.trainWindowPatch||!moved||Math.hypot(moved.eastM,moved.northM)>90){
    this.trainWindowPatch?.destroy();
    this.trainWindowPatch=new Mesh(gl,samplePatch(this.terrain,pose.lat,pose.lon,300,42));
    this.trainWindowGeo={lat:pose.lat,lon:pose.lon,elevationM:pose.elevationM};
   }
   const offset=geoLocal(this.trainWindowGeo.lat,this.trainWindowGeo.lon,pose.lat,pose.lon,this.planet.radiusM);
   const transform=translate(-offset.eastM,-this.trainWindowGeo.elevationM-.85,-offset.northM);
   const toFar=this.trainWindowHorizonGeo?geoLocal(this.trainWindowHorizonGeo.lat,
    this.trainWindowHorizonGeo.lon,pose.lat,pose.lon,this.planet.radiusM):null;
   if(!this.trainWindowHorizon||!toFar||Math.hypot(toFar.eastM,toFar.northM)>5800){
    this.trainWindowHorizon?.destroy();
    this.trainWindowHorizon=new Mesh(gl,buildDistantLandscape(this.terrain,pose.lat,pose.lon));
    this.trainWindowHorizonGeo={lat:pose.lat,lon:pose.lon,elevationM:pose.elevationM};
   }
   const backdrop=geoLocal(pose.lat,pose.lon,this.trainWindowHorizonGeo.lat,
    this.trainWindowHorizonGeo.lon,this.planet.radiusM);
   this.drawMesh(this.trainWindowHorizon,multiply4(vp,translate(backdrop.eastM,
    -this.trainWindowHorizonGeo.elevationM-.85,backdrop.northM)),[.55,.9,.4],1,.57);
   this.drawMesh(this.trainWindowPatch,multiply4(vp,transform),[.55,.9,.4],1,.65);
  }
  this.drawMesh(this.trainRoomMeshes.get(roomKey),vp,[.55,.88,.42],1,.84);
  const people=this.railway?.people(this.squad?.agents?.slice(1).map(a=>a.name)||[])||[];
  const peopleKey=kind+":"+people.map(p=>p.id+":"+p.name).join("|");
  if(peopleKey!==this.trainPersonKey){
   this.trainPersonMesh?.destroy();
   this.trainPersonMesh=people.length?new Mesh(gl,settlementResidentsGeometry(
    people.map((p,i)=>({id:p.id,x:p.x,z:p.z,clothing:i%6})),()=>0)):null;
   this.trainPersonKey=peopleKey;
  }
  if(this.trainPersonMesh)this.drawMesh(this.trainPersonMesh,vp,[.58,.86,.42],1,.83);
  if(!this.townIndoorAvatarMesh){
   const g=settlementResidentsGeometry([{id:"player",x:0,z:0,clothing:0}],()=>0);
   this.townIndoorAvatarMesh=new Mesh(gl,g);
  }

  const person=actorPose;
  const model=multiply4(translate(person.x,moving?.025*Math.sin(this.trainClock*6):0,person.z),rotateY(person.yaw||0));
  if(this.xrView?.mode!=="vr")
   this.drawMesh(this.townIndoorAvatarMesh,multiply4(vp,model),[.6,.9,.35],1,.88);
  return "train-interior";
 }
 renderRailwayJail(asp){
  const gl=this.gl,facility=this.custodyFacility,
   person=facility?.player||this.custodyCell||{x:.3,z:-.4,yaw:0};
  gl.clearColor(.15,.22,.29,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // Both city/rail arrests share one walkable facility. The world coordinates
  // and the planetary camera are never changed during custody.
  const xr=this.xrView;
  const vp=facility?
   (xr?.mode==="vr"?multiply4(xr.projection,multiply4(xr.view,
    multiply4(xr.stage,translate(-person.x,-(person.y||0),-person.z)))):
    multiply4(perspective(62*DEG,asp,.15,130),
     lookAt([person.x+6,person.y+4.9,person.z+8],
      [person.x,person.y+1.25,person.z]))):
   this.xrInteriorVP(person)||multiply4(perspective(55*DEG,asp,.22,120),
    lookAt([8,5.8,9],[person.x,1.35,person.z]));
  this.pickVP=null;this.actorMarker=null;
  this.drawMesh(facility?this.custodyFacilityMesh:this.railwayJailMesh,vp,[.64,.83,.52],1,.95);
  if(facility){
   // Four solid inner safety rails around the entire upper-floor drop.
   this.drawMesh(this.custodyRailMesh,vp,[.68,.84,.68],1,.95);
   const openAngle=facility.door*Math.PI*.48;
   for(const x of [-8,-4,0,4,8]){
    // Each cell is visibly opened by the scheduled guard shift.
    const model=multiply4(translate(x-.58,3.8,-6.15),rotateY(openAngle));
    this.drawMesh(this.custodyDoorMesh,multiply4(vp,model),[.63,.83,.58],1,.94);
   }
   const g=facility.guard;
   this.drawMesh(this.railGuardMesh,multiply4(vp,multiply4(
    translate(g.x,g.y,g.z),rotateY(g.yaw||0))),[.74,.88,.66],1,.94);
   for(const n of facility.inmates){
    this.drawMesh(this.railGuardMesh,multiply4(vp,multiply4(
     translate(n.x,n.y,n.z),rotateY(n.yaw||0))),[.72,.78,.90],1,.94);
   }
  }else{
   this.drawMesh(this.railGuardMesh,multiply4(vp,multiply4(translate(-1.1,0,6),rotateY(Math.PI))),
    [.58,.78,.34],1,.86);
  }
  if(!this.townIndoorAvatarMesh){
   this.townIndoorAvatarMesh=new Mesh(gl,settlementResidentsGeometry(
    [{id:"player",x:0,z:0,clothing:0}],()=>0));
  }
  if(xr?.mode!=="vr"){
   this.drawMesh(this.townIndoorAvatarMesh,multiply4(vp,multiply4(
    translate(person.x,person.y||0,person.z),rotateY(person.yaw||0))),
    [.58,.84,.46],1,.91);
  }
  return this.custodyKind==="law"?"guard-cell":"railway-jail";
 }
 renderTownInterior(asp){
  const gl=this.gl,kind=this.townInterior.type||"cabin";
  if(!this.townRoomMeshes.has(kind))
   this.townRoomMeshes.set(kind,new Mesh(gl,townInteriorGeometry(kind)));
  gl.clearColor(.08,.13,.15,1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const vp=this.xrInteriorVP(this.townInterior.pose||{x:0,z:2.4})||
   multiply4(perspective(55*DEG,asp,.1,90),
    lookAt([8,6.6,10],[0,1.0,-.2]));
  this.pickVP=null;
  this.drawMesh(this.townRoomMeshes.get(kind),vp,[.5,.9,.45],1,.86);
  if(!this.townIndoorAvatarMesh){
   const g=settlementResidentsGeometry([{id:"player",x:0,z:0,clothing:0}],()=>0);
   this.townIndoorAvatarMesh=new Mesh(gl,g);
  }
  const person=this.townInterior.pose||{x:0,z:2.4,yaw:0};
  const model=multiply4(translate(person.x,0,person.z),rotateY(person.yaw||0));
  if(this.xrView?.mode!=="vr")
   this.drawMesh(this.townIndoorAvatarMesh,multiply4(vp,model),[.6,.9,.35],1,.88);
  return "town-interior";
 }
 orbit(s,asp,dt=1/60){
  this.pickVP=null;
  if(this.orbitFocus&&this.orbitPan){
   const a=1-Math.exp(-Math.min(Math.max(dt,0),.1)*5.5);
   const deltaLon=wrapLon(this.orbitFocus.lon-this.orbitPan.lon);
   this.orbitPan.lat+=(this.orbitFocus.lat-this.orbitPan.lat)*a;
   this.orbitPan.lon=wrapLon(this.orbitPan.lon+deltaLon*a);
   if(Math.abs(this.orbitFocus.lat-this.orbitPan.lat)<.01&&
      Math.abs(wrapLon(this.orbitFocus.lon-this.orbitPan.lon))<.01){
    this.orbitPan={...this.orbitFocus};
    this.orbitFocus=null;
   }
  }
  const gl=this.gl,R=this.R,distance=R*(1+s.altitudeM/this.planet.radiusM);
  const c=this.cameraController.config;
  // Globe vertices and the orbit camera are both in planet coordinates.
  // Apply rotation only to sunlight. An extra camera spin here displaces
  // the selected cloud front, coast and landing site during descent.
  // Orbiting the view never changes the avatar's real lat/lon.
  const freeGeo=c.mode==="free"?
    geoOffset(s.origin.lat,s.origin.lon,c.freeX,c.freeZ,this.planet.radiusM):null;
  const centerLat=freeGeo?.lat??s.lat,centerLon=freeGeo?.lon??s.lon;
  const pitch=c.mode==="free"?c.freePitch:c.pitchRad;
  const yaw=c.mode==="free"?c.freeYaw:c.yawOffset;
  const t=clamp((s.altitudeM-480000)/3000000,0,1);
  const deflect=c.mode==="legacy"?0:t*t*(3-2*t);
  const orbitalLat=this.orbitPan?.lat??clamp(centerLat+deflect*pitch*30,-89.999,89.999);
  const orbitalLon=this.orbitPan?.lon??centerLon+deflect*yaw*35;
  this.lastOrbitCenter={lat:orbitalLat,lon:wrapLon(orbitalLon)};
  const n=geoNormal(orbitalLat,orbitalLon);
  let camera=n.map(v=>v*distance),view=lookAt(camera,[0,0,0],Math.abs(n[1])>.95?[0,0,1]:[0,1,0]),mechLocalVP=null,mechCamera=null,mechFov=108;
  const control=this.hangarBuggyControl?.(),flight=!this.xrView&&control?.surfaceDriving?control.activeMech:null;
  if(flight?.pose?.lift>ORBIT_GROUND_CUTOFF_M-5){
   const p=flight.pose,look=control.surfaceLook??{},basis=eastNorthUp(s.lat,s.lon),scale=R/this.planet.radiusM;
   const anchor=basis.up.map(v=>v*(R+Math.max(0,p.y)*scale));
   const base={...p,x:0,y:0,z:0},pitch=look.pitch??0,heading=s.yaw??0;
   const local=flight.firstPerson?{eye:[0,p.spec?.eyeHeight??4.42,0],target:[Math.sin(heading)*Math.cos(pitch), (p.spec?.eyeHeight??4.42)+Math.sin(pitch),Math.cos(heading)*Math.cos(pitch)],fovDeg:108}:buggyChaseCamera(base,{lookYaw:-(look.yaw??0),lookPitch:pitch});
   const transform=a=>anchor.map((v,i)=>v+scale*(basis.east[i]*a[0]+basis.up[i]*a[1]+basis.north[i]*a[2]));
   camera=transform(local.eye);const target=transform(local.target);
   view=lookAt(camera,target,basis.up);
   mechCamera=local;mechFov=local.fovDeg;mechLocalVP=multiply4(perspective(local.fovDeg*DEG,asp,.10,65000),lookAt(local.eye,local.target,[0,1,0]));
  }
  const vp=this.xrView?.planetMode?
   multiply4(this.xrView.projection,multiply4(this.xrView.view,this.xrView.stage)):
   multiply4(perspective((mechLocalVP?mechFov:c.mode==="legacy"?53:c.fieldOfViewDeg)*DEG,asp,
    Math.max(.01,(distance-R)*.10),distance+R*5),view);
  this.orbitVP=this.xrView?null:vp;
  this.orbitCamera=camera;this.orbitOffsetDeg=0;
  const landingPoint=this.selectedLanding?
   geoNormal(this.selectedLanding.lat,this.selectedLanding.lon).map(v=>v*(R+.7)):null;
  // A marker on the far side of the planet must not shine through the globe.
  this.screenLanding=landingPoint&&dot(camera,landingPoint)>R*R?
   projectScreen(vp,landingPoint):null;
  const spin=-this.planet.rotationAngle,tilt=-this.planet.axialTiltDeg*DEG,sun=this.planet.solarDirection;
  const cs=Math.cos(spin),ss=Math.sin(spin),x=cs*sun.x+ss*sun.z,z=-ss*sun.x+cs*sun.z;
  const ct=Math.cos(tilt),st=Math.sin(tilt),light=[x,ct*sun.y-st*z,st*sun.y+ct*z];
  if(this.orbitSky&&!this.xrView?.mode?.startsWith("mr-"))this.orbitSky.draw(multiply4(vp,translate(...camera)),1,this.program,light);
  if(this.planetDetail)this.planetDetail.draw(this.globe,vp,light,0,bodyById(this.planet.id),this.program);
    else this.drawMesh(this.globe,vp,light,1,.14);
  // The island overlay is an enlarged orbital silhouette. The approach
  // tile resolves the real shoreline as we descend.
  if(s.altitudeM>450000)this.drawMesh(this.globeIslands,vp,light,1,.56);
  // The global globe is coarse (degrees per triangle). Refine only the
  // visible landing neighbourhood as we move toward the cloud deck.
  const tier=orbitalTerrainTier(s.altitudeM);
  if(!tier){
   if(this.orbitDetail){this.orbitDetail.destroy();this.orbitDetail=null;}
   this.orbitDetailCenter=null;this.orbitDetailRadius=0;this.orbitHeight=null;this.aerial.clear();
  }else{
   const geo=mechLocalVP?{lat:s.lat,lon:s.lon}:{lat:orbitalLat,lon:wrapLon(orbitalLon)};
   const previous=this.orbitDetailCenter;
   const moved=previous?geoLocal(previous.lat,previous.lon,geo.lat,geo.lon,this.planet.radiusM):null;
   const farFromCenter=!moved||Math.hypot(moved.eastM,moved.northM)>tier.radiusM*.10;
   if(!this.orbitDetail||this.orbitDetailRadius!==tier.radiusM||farFromCenter){
    // Do not discard a valid mesh if a new tile cannot be allocated.
    const tile=buildOrbitalTerrainTile(this.terrain,{
     lat:geo.lat,lon:geo.lon,renderRadius:R,radiusM:tier.radiusM,resolution:tier.resolution,
     towns:this.approachTowns()
    });
    const mesh=new Mesh(gl,tile);
    this.orbitHeight=tile.heightAt;
    this.orbitDetail?.destroy();this.orbitDetail=mesh;
    this.orbitDetailCenter=geo;this.orbitDetailRadius=tier.radiusM;
   }
   if(this.planetDetail)this.planetDetail.draw(this.orbitDetail,vp,light,4,bodyById(this.planet.id),this.program);
   else this.drawMesh(this.orbitDetail,vp,light,1,.22);
   const center=this.orbitDetailCenter;
   const frame=orbitFrame(center,this.planet.radiusM,R,light);
   this.aerial.update(this.orbitDetail,{terrain:this.terrain,center,locations:this.approachTowns(),
    orbital:true,radius:tier.radiusM,height:s.altitudeM,quality:this.adaptiveTerrainLOD.level,
    heightAt:this.orbitHeight});
   this.aerial.draw(this,multiply4(vp,frame.matrix),frame.light,1,.20);
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  if(this.planetDetail)this.planetDetail.draw(this.globe,vp,light,1,bodyById(this.planet.id),this.program);
    else this.drawMesh(this.cloud,vp,light,.33,.32);
  gl.depthMask(true);gl.disable(gl.BLEND);
  control?.updateMechTargets?.(mechLocalVP? t=>projectScreen(mechLocalVP,[t.x-flight.pose.x,t.y-flight.pose.y,t.z-flight.pose.z]):null,mechCamera,flight&&[flight.pose.x,flight.pose.y,flight.pose.z]);
  if(mechLocalVP){
   // Draw metre-scale cockpit/chase objects in a second depth pass, avoiding
   // loss of precision when the planet is rendered at astronomical scale.
   const p=flight.pose,buggy=this.hangarBuggy?.(),parts=control.surfaceParts?.()??[];
   gl.clear(gl.DEPTH_BUFFER_BIT);
   this.drawRemoteWakes(mechLocalVP,{lat:s.lat,lon:s.lon,radius:this.planet.radiusM,body:this.planet.id,x:0,originY:p.y,z:0,cx:0,cz:0});
   if(buggy)this.drawBuggyParts(mechLocalVP,parts.filter(q=>q.id?.startsWith(flight.id+"-mech-")&&Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<(q.id.includes("shotFx-vapor")?60000:500)).map(q=>({...q,x:q.x-p.x,y:q.y-p.y,z:q.z-p.z})),buggy);
  }
  if(c.indicator&&!mechLocalVP){
   const actor=geoNormal(s.lat,s.lon).map(v=>v*(R+.15));
   const screen=projectScreen(vp,actor);
   this.actorMarker=screen?{...screen,altitudeM:s.altitudeM,label:"アバターの地表位置"}:null;
  }
  return "orbit";
 }
 /**
  * A small high-contrast calibration globe at start of VR. Drawn directly in
  * XR world meters, independent of planet altitude or terrain LOD. If this is
  * visible while the scene is black, headset projection and framebuffer work
  * and the missing imagery is in the scene renderer instead.
  */
 /**
  * Draw room-space XR geometry (metres), independently of planet/ship stage.
  * No iframe pixels or protected video are sampled.
  */
 drawVRWorldTablet(xr,model){
  if(!xr||!model||!this.vrTabletMesh)return;
  const vp=multiply4(xr.projection,multiply4(xr.view,model));
  const gl=this.gl;
  gl.useProgram(this.program);
  gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  this.drawMesh(this.vrTabletMesh,vp,[.66,1,.78],1,.89);
 }

 /** Dual-world/real-time 3D watch. Independent of planet stage and headset pause. */
 drawVRWatch(xr,watch){
  if(!xr||!watch?.model||!this.vrBodySegment)return;
  this.drawVRWorldTablet(xr,watch.model);
  if(watch.menuModel)this.drawVRWorldTablet(xr,watch.menuModel);
  const gl=this.gl,vp=multiply4(xr.projection,xr.view);
  gl.useProgram(this.program);
  gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  const light=[.9,1,.98],silver=[.87,.94,1],green=watch.awake?[.48,1,.74]:[.26,.46,.38],amber=watch.awake?[1,.72,.36]:[.48,.34,.20];
  const line=(model,x1,y1,x2,y2,tint=silver,width=.008)=>{
   const dx=x2-x1,dy=y2-y1,n=Math.hypot(dx,dy);
   if(n<.0001)return;
   // The VR body segment mesh grows along +Y from its first endpoint.
   const m=[dy/n*width,-dx/n*width,0,0,dx,dy,0,0,
    0,0,.012,0,x1,y1,.024,1];
   this.drawMesh(this.vrBodySegment,multiply4(vp,multiply4(model,m)),light,1,.89,tint);
  };
  const rect=(model,x,y,w,h,tint=silver)=>{
   line(model,x-w/2,y-h/2,x+w/2,y-h/2,tint);
   line(model,x+w/2,y-h/2,x+w/2,y+h/2,tint);
   line(model,x+w/2,y+h/2,x-w/2,y+h/2,tint);
   line(model,x-w/2,y+h/2,x-w/2,y-h/2,tint);
  };
  const circle=(model,x,y,r,tint=silver)=>{
   for(let j=0;j<16;j++){
    const a=j*2*Math.PI/16,b=(j+1)*2*Math.PI/16;
    line(model,x+r*Math.cos(a),y+r*Math.sin(a),x+r*Math.cos(b),y+r*Math.sin(b),tint,.006);
   }
  };
  const digits=(model,txt,y,tint=green)=>{
   const masks={0:63,1:6,2:91,3:79,4:102,5:109,6:125,7:7,8:127,9:111};
   const parts=[[-.016,.029,.016,.029],[.016,.029,.016,0],[.016,0,.016,-.029],
    [-.016,-.029,.016,-.029],[-.016,0,-.016,-.029],[-.016,.029,-.016,0],[-.016,0,.016,0]];
   const start=-(txt.length-1)*.026;
   for(let k=0;k<txt.length;k++){
    const chr=txt[k],x=start+k*.052;
    if(chr===":"){
     line(model,x,y+.015,x,y+.017,tint,.012);
     line(model,x,y-.016,x,y-.014,tint,.012);continue;
    }
    if(chr==="."){line(model,x,y-.028,x,y-.026,tint,.012);continue;}
    const mask=masks[chr];
    if(mask===undefined)continue;
    for(let j=0;j<7;j++)if((mask>>j)&1){
     const p=parts[j];line(model,x+p[0],y+p[1],x+p[2],y+p[3],tint,.006);
    }
   }
  };

  if(watch.wristFrame&&this.watchRuntime?.equipped!==false){
   if(!this.watchCase){
    const {body,dial}=watchGeometry(39);
    const m=body.positions.length/3;
    body.positions.push(...dial.positions);body.normals.push(...dial.normals);
    body.colors.push(...dial.colors.map((_,i)=>[.025,.065,.085][i%3]));
    body.indices.push(...dial.indices.map(x=>x+m));
    body.positions=body.positions.map(x=>x*.001);
    this.watchCase=new Mesh(gl,body);
   }
   const wrist=watch.wristFrame;
   this.drawMesh(this.watchCase,multiply4(vp,wrist),light,1,.92);
   // Physical readout below the existing enlarged interactive XR panel.
   const face=multiply4(wrist,multiply4(translate(0,0,.045),scale3(.078,.078,.078)));
   if(watch.display?.style==="mechanical"){
    for(const [k,len,w,color] of [["hour",.126,.022,silver],["minute",.193,.013,green],["second",.222,.006,amber]]){
     const a=(watch.display.gameHands?.[k]||0)*Math.PI/180;
     line(face,0,0,len*Math.sin(a),len*Math.cos(a),color,w);
    }
   }else digits(face,(watch.display?.local||"00:00").slice(0,5),0,green);
  }

  rect(watch.model,0,0,.42,.47,watch.display?.style==="mechanical"?silver:green);
  const d=watch.display||{};
  if(d.style==="mechanical"){
   for(const [y,hands,color] of [[.112,d.gameHands,green],[-.112,d.realHands,amber]]){
    circle(watch.model,0,y,.092,color);
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6;
     line(watch.model,Math.sin(a)*.078,y+Math.cos(a)*.078,
      Math.sin(a)*.087,y+Math.cos(a)*.087,color,.007);
    }
    for(const [key,size,thick] of [["hour",.052,.013],["minute",.071,.009],["second",.081,.004]]){
     const a=((hands?.[key]||0)*Math.PI/180);
     line(watch.model,0,y,Math.sin(a)*size,y+Math.cos(a)*size,color,thick);
    }
   }
  }else{
   digits(watch.model,d.local||"00:00:00",.115,green);
   digits(watch.model,d.real||"00:00:00",-.115,amber);
   line(watch.model,-.19,0,.19,0,silver,.006);
  }

  if(watch.menuModel){
   const rows=[.13,-.13],cols=[-.15,0,.15],model=watch.menuModel;
   const accents={menu:green,main:[.65,.85,1],settings:amber,xr:[.7,.76,1],time:[.8,1,.73]};
   const accent=accents[watch.page]||green;
   rect(model,0,0,.44,.48,accent);
   for(let i=0;i<6;i++)rect(model,cols[i%3],rows[Math.floor(i/3)],.135,.192,i===0?accent:silver);
   // Page-specific menu labels are a single batched mesh, not an HTML overlay.
   const font={
    A:"01110/10001/10001/11111/10001/10001/10001",
    B:"11110/10001/10001/11110/10001/10001/11110",
    C:"01111/10000/10000/10000/10000/10000/01111",
    D:"11110/10001/10001/10001/10001/10001/11110",
    E:"11111/10000/10000/11110/10000/10000/11111",
    F:"11111/10000/10000/11110/10000/10000/10000",
    H:"10001/10001/10001/11111/10001/10001/10001",
    I:"01110/00100/00100/00100/00100/00100/01110",
    L:"10000/10000/10000/10000/10000/10000/11111",
    M:"10001/11011/10101/10101/10001/10001/10001",
    N:"10001/11001/10101/10011/10001/10001/10001",
    O:"01110/10001/10001/10001/10001/10001/01110",
    P:"11110/10001/10001/11110/10000/10000/10000",
    R:"11110/10001/10001/11110/10100/10010/10001",
    S:"01111/10000/10000/01110/00001/00001/11110",
    T:"11111/00100/00100/00100/00100/00100/00100",
    U:"10001/10001/10001/10001/10001/10001/01110",
    V:"10001/10001/10001/10001/10001/01010/00100",
    W:"10001/10001/10001/10101/10101/10101/01010",
    X:"10001/10001/01010/00100/01010/10001/10001",
    Y:"10001/10001/01010/00100/00100/00100/00100",
    0:"01110/10011/10101/10101/11001/10001/01110",
    1:"00100/01100/00100/00100/00100/00100/01110",
    2:"01110/10001/00001/00010/00100/01000/11111",
    3:"11110/00001/00001/01110/00001/00001/11110",
    4:"00010/00110/01010/10010/11111/00010/00010",
    5:"11111/10000/10000/11110/00001/00001/11110",
    6:"01110/10000/10000/11110/10001/10001/01110",
    7:"11111/00001/00010/00100/01000/01000/01000",
    8:"01110/10001/10001/01110/10001/10001/01110",
    9:"01110/10001/10001/01111/00001/00001/01110",
    ".":"00000/00000/00000/00000/00000/00100/00100"
   };
   this.vrWatchLabelMeshes||=new Map();
   let letters=this.vrWatchLabelMeshes.get(watch.page);
   if(!letters){
    const positions=[],normals=[],colors=[],indices=[];
    const labels=watch.menuLabels();
    for(let i=0;i<6;i++){
     const word=labels[i]||"",x0=cols[i%3]-word.length*.018/2+.002,y0=rows[Math.floor(i/3)]+.014;
     for(let c=0;c<word.length;c++){
      const bits=font[word[c]]?.split("/")||[];
      for(let a=0;a<7;a++)for(let b=0;b<5;b++){
       if(bits[a]?.[b]!=="1")continue;
       const x=x0+c*.018+b*.0031,y=y0-a*.0034,z=.03,w=.0028;
       const k=positions.length/3;
       positions.push(x,y,z,x+w,y,z,x+w,y-w,z,x,y-w,z);
       for(let v=0;v<4;v++){normals.push(0,0,1);colors.push(1,1,1);}
       indices.push(k,k+1,k+2,k,k+2,k+3);
      }
     }
    }
    if(indices.length){letters=new Mesh(gl,{positions,normals,colors,indices});
     this.vrWatchLabelMeshes.set(watch.page,letters);}
   }
   if(letters)this.drawMesh(letters,multiply4(vp,model),light,1,.96,accent);
  }
 }
 drawVRGuide(xr,anchor){
  if(!xr||!anchor||!this.globe)return;
  const p=anchor.position;
  const y=anchor.vrFloor[1]+1.35;
  const model=multiply4(translate(p[0],y,p[2]),
   scale3(.11/this.R,.11/this.R,.11/this.R));
  const vp=multiply4(xr.projection,multiply4(xr.view,model));
  const gl=this.gl;
  gl.useProgram(this.program);
  gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  if(this.planetDetail)this.planetDetail.draw(this.globe,vp,[.64,.93,.49],3,bodyById(this.planet.id),this.program,[.38,1,.64]);
  else this.drawMesh(this.globe,vp,[.64,.93,.49],1,.92,[.38,1,.64]);
 }
 /**
  * Headset-space first-person body: the head is deliberately hidden so it
  * cannot cover the viewer's eyes. Every stereo eye uses its XR projection.
  * The procedural meshes are created once and reused without GPU allocations.
  */
 /**
  * One-headset MR NPCs: V10 uses the saved player/crew appearance from the
  * normal roster, with a lightweight fallback while the GLB is loading.
  * The compositor preserves the transparent real-world passthrough.
  */
 drawMRAvatars(xr,actors,dt=0){
  const gl=this.gl,{x,y,width,height}=xr.viewport;
  gl.viewport(x,y,width,height);gl.scissor(x,y,width,height);
  gl.colorMask(true,true,true,true);gl.depthMask(true);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(this.program);
  // The current V10 skinning shader has no WebXR camera-depth sampler.
  // Never claim or fake real-world occlusion on the skinned models.
  gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  const vp=multiply4(xr.projection,xr.view),light=[.65,.93,.57];
  const backup={
   navigator:{outer:"#3d647f",legs:"#273c57",feet:"#2d333c"},
   engineer:{outer:"#977449",legs:"#363e48",feet:"#303038"},
   companion:{outer:"#637c65",legs:"#373d51",feet:"#2f3038"},
   player:{outer:"#537f85",legs:"#333d4a",feet:"#32343a"}
  };
  for(const actor of actors||[]){
   const sourceId=actor.sourceId||actor.id;
   if(!["navigator","engineer","companion","player"].includes(sourceId))continue;
   const model=multiply4(translate(actor.x,actor.y,actor.z),
    multiply4(rotateY(actor.yaw),scale3(actor.size,actor.size,actor.size)));
   const active=actingSpec(actor.motion)||["thumbsUp","doubleThumbs","bow","hug","read","rest","watchTV"].includes(actor.motion);
   const poseName=actor.seatId?actor.seatPose:actor.standingPose;
   const gesture=active||poseName?{
    motion:active?actor.motion:poseName||"stand_neutral",
    time:isMeal(actor.motion)?(actor.time??0)%actingSpec(actor.motion).seconds:actor.time??0,
    x:actor.x,z:actor.z,yaw:actor.yaw,seatY:actor.seatY??0,grip:actor.handGrip||null,adjust:actor.poseAdjust||{}
   }:null;
   if(this.drawAvatarV10(sourceId,vp,model,light,dt,{
    motion:actor.motion==="Seated"?"sit":actor.motion,time:actor.time,moving:actor.motion==="walk",
    gesture,talking:this.shipVoiceSpeakerId===sourceId,
    eyeContact:actor.id!=="player"&&actor.motion!=="sleep"?{affinity:mrEyeAffinity(actor.gazeAffinity,actor.gazeAnger),avoid:actor.gazeAffinity< -25||actor.gazeAnger>45,talking:this.shipVoiceSpeakerId===sourceId,busy:actor.motion==="walk",camera:xr.gazeCamera}:null}))continue;
   // Draw a clearly temporary procedural stand-in rather than disappearing.
   const face=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,1.65,0,1];
   this.drawVRBody({...xr,stage:model},{social:true,head:face,left:null,right:null,
    anchors:xrBodyAnchors(face,{floorY:0}),appearance:backup[sourceId]});
  }
  gl.useProgram(this.program);gl.uniform1f(this.uXROcclusionEnabled,0);
 }
 /**
  * An actual stereo door frame at a calibrated XR-space position. Both MR and
  * VR paths use the same scene-space gateway; changing immersive session still
  * requires a deliberate user tap in Quest Browser.
  */
 /** Preview outlines only while the MR furniture editor is expanded.
  * They are virtual guides, not real-world collision geometry. */
 /** XR metre-space circles and a visible movement boundary. This renders as
  * thin geometry in both headset eyes, and never alters physical room data. */
 drawXRNavigation(xr,{points=[],cursor=null,closed=false,boundaryColor=[.20,.92,.64]}={}){
  if(!this.vrBodySegment||(!cursor&&!points.length))return;
  const gl=this.gl,{x,y,width,height}=xr.viewport,vp=multiply4(xr.projection,xr.view),light=[.7,.9,1];
  gl.viewport(x,y,width,height);gl.scissor(x,y,width,height);
  gl.useProgram(this.program);gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
  const line=(p,q,tint)=>{
   const v=sub(q,p),len=Math.hypot(...v);if(len<.005)return;
   const along=v.map(k=>k/len),side=norm(cross(Math.abs(along[1])>.9?[0,0,1]:[0,1,0],along)),
    depth=norm(cross(side,along)),w=.015;
   const m=[side[0]*w,side[1]*w,side[2]*w,0,
    v[0],v[1],v[2],0,depth[0]*w,depth[1]*w,depth[2]*w,0,
    p[0],p[1],p[2],1];
   this.drawMesh(this.vrBodySegment,multiply4(vp,m),light,1,.93,tint);
  };
  for(let i=1;i<points.length;i++)line(points[i-1],points[i],boundaryColor);
  if(closed&&points.length>=3)line(points[points.length-1],points[0],boundaryColor);
  const circle=(at,r,tint)=>{
   const y=at.y+.035;
   for(let k=0;k<24;k++){
    const a=k*Math.PI/12,b=(k+1)*Math.PI/12;
    line([at.x+Math.cos(a)*r,y,at.z+Math.sin(a)*r],
     [at.x+Math.cos(b)*r,y,at.z+Math.sin(b)*r],tint);
   }
  };
  for(const point of points)circle(point,.075,boundaryColor);
  if(cursor)circle(cursor,.25,[1,.82,.23]);
  gl.useProgram(this.program);
 }
 drawXRRoomGuides(xr,objects=[]){
  if(!objects.length||!this.vrBodySegment)return;
  const gl=this.gl,{x,y,width,height}=xr.viewport,vp=multiply4(xr.projection,xr.view),light=[.6,.85,1];
  gl.viewport(x,y,width,height);gl.scissor(x,y,width,height);
  gl.useProgram(this.program);gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
  const line=(p,q,color)=>{
   const d=sub(q,p),l=Math.hypot(...d);if(l<.002)return;
   const up=d.map(v=>v/l),right=norm(cross(Math.abs(up[1])>.9?[0,0,1]:[0,1,0],up));
   const back=norm(cross(right,up)),t=.026;
   const m=[right[0]*t,right[1]*t,right[2]*t,0,d[0],d[1],d[2],0,
    back[0]*t,back[1]*t,back[2]*t,0,p[0],p[1],p[2],1];
   this.drawMesh(this.vrBodySegment,multiply4(vp,m),light,1,.92,color);
  };
  for(const o of objects.slice(0,32)){
   const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
   const h=o.type==="cushion"?o.seatY+.06:
    ["chair","sofa"].includes(o.type)?o.seatY+.03:
    o.type==="table"?o.height+.03:.05;
   const p=(a,b)=>[o.x+c*a+s*b,h,o.z-s*a+c*b];
   const pts=[p(-o.width/2,-o.depth/2),p(o.width/2,-o.depth/2),
    p(o.width/2,o.depth/2),p(-o.width/2,o.depth/2)];
   const tint=o.type==="wall"?[.22,.68,1]:o.type==="cushion"?[.76,.48,1]:
    ["chair","sofa"].includes(o.type)?[1,.76,.22]:[.43,1,.58];
   for(let j=0;j<4;j++)line(pts[j],pts[(j+1)%4],tint);
   if(o.type==="wall")for(const corner of [pts[0],pts[1]])
    line(corner,[corner[0],o.height,corner[2]],tint);
  }
  gl.useProgram(this.program);
 }
 drawXRPortal(xr,gate,guests=[]){
  if(!gate||!this.vrBodySegment)return;
  const gl=this.gl,{x,y,width,height}=xr.viewport;
  gl.viewport(x,y,width,height);gl.scissor(x,y,width,height);
  gl.useProgram(this.program);gl.colorMask(true,true,true,true);
  gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  const vp=multiply4(xr.projection,xr.view),light=[.6,.9,1];
  const c=Math.cos(gate.yaw||0),s=Math.sin(gate.yaw||0);
  const w=gate.width||1.05,y0=Number.isFinite(gate.y)?gate.y:0;
  const lx=gate.x-c*w/2,lz=gate.z+s*w/2,rx=gate.x+c*w/2,rz=gate.z-s*w/2;
  const line=(p,q,thickness,tint)=>{
   const d=sub(q,p),dist=Math.hypot(...d);if(dist<.01)return;
   const up=d.map(n=>n/dist),right=norm(cross(Math.abs(up[1])>.9?[0,0,1]:[0,1,0],up)),
    back=norm(cross(right,up));
   const m=[right[0]*thickness,right[1]*thickness,right[2]*thickness,0,
    d[0],d[1],d[2],0,back[0]*thickness,back[1]*thickness,back[2]*thickness,0,
    p[0],p[1],p[2],1];
   this.drawMesh(this.vrBodySegment,multiply4(vp,m),light,1,.95,tint);
  };
  line([lx,y0,lz],[lx,y0+2.15,lz],.08,[.18,.82,1]);
  line([rx,y0,rz],[rx,y0+2.15,rz],.08,[.18,.82,1]);
  line([lx,y0+2.15,lz],[rx,y0+2.15,rz],.11,[.4,.9,1]);
  line([lx,y0+.03,lz],[rx,y0+.03,rz],.035,[.35,.75,.92]);
  for(const [i,actor] of guests.slice(0,7).entries()){
   const sourceId=actor.sourceId||actor.id;
   if(!["navigator","engineer","companion","player"].includes(sourceId))continue;
   const at=translate(gate.x+c*(i%3-1)*.55,
    y0,gate.z-s*(i%3-1)*.55-1.1-Math.floor(i/3)*.68);
   const m=multiply4(at,multiply4(rotateY(gate.yaw||0),scale3(.87,.87,.87)));
   this.drawAvatarV10(sourceId,vp,m,light,0,{motion:actor.motion==="Seated"?"idle":actor.motion||"idle"});
  }
  gl.useProgram(this.program);
 }
 drawSocialAvatars(xr,scene){
  const gl=this.gl,{x,y,width,height}=xr.viewport;
  gl.viewport(x,y,width,height);gl.scissor(x,y,width,height);
  gl.colorMask(true,true,true,true);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(!scene)return;
  gl.useProgram(this.program);
  const mask=Boolean(xr.depth?.available&&xr.depthTexture);
  if(mask){
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,xr.depthTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,xr.depth.width,xr.depth.height,0,gl.RED,gl.FLOAT,xr.depth.pixels);
   gl.uniform1i(this.uXROcclusionDepth,7);gl.uniform4f(this.uXROcclusionViewport,x,y,width,height);
   gl.activeTexture(gl.TEXTURE0);
  }
  gl.uniform1f(this.uXROcclusionEnabled,mask?1:0);
  for(const actor of scene.actors)this.drawVRBody({...xr,stage:scene.stage},actor);
  gl.uniform1f(this.uXROcclusionEnabled,0);
 }
 drawVRBody(xr,rig){
  if(this.henshin?.enabled&&this.henshin.transformed&&!rig?.social)return;
  if(!xr||!rig?.anchors||!this.vrBodySegment)return;
  const a=rig.anchors,gl=this.gl;
  gl.useProgram(this.program);
  if(!rig.social)gl.uniform1f(this.uXROcclusionEnabled,0);
  gl.uniform3fv(this.uFogParams,new Float32Array([0,1,0]));
  const view=rig.social?multiply4(xr.view,xr.stage):xr.view;
  const vp=multiply4(xr.projection,view),light=[.55,.9,.45];
  const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const scale=(a,n)=>a.map(x=>x*n),length=a=>Math.hypot(...a);
  const unit=a=>scale(a,1/(length(a)||1));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const segment=(p,q,width,depth,tint)=>{
   if(!p||!q)return;
   const d=sub(q,p),n=length(d);if(n<.001)return;
   const y=unit(d),x=unit(cross(Math.abs(y[1])>.92?[0,0,1]:[0,1,0],y)),z=unit(cross(x,y));
   const m=[x[0]*width,x[1]*width,x[2]*width,0,y[0]*n,y[1]*n,y[2]*n,0,
    z[0]*depth,z[1]*depth,z[2]*depth,0,p[0],p[1],p[2],1];
   this.drawMesh(this.vrBodySegment,multiply4(vp,m),light,1,.89,tint);
  };
  const rgb=(hex,fallback)=>typeof hex==="string"&&/^#[0-9a-fA-F]{6}$/.test(hex)?
   [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255):fallback;
  const clothing=rgb(rig.appearance?.outer,[.32,.45,.60]);
  const sleeve=clothing.map(c=>Math.min(1,c*1.15)),skin=[.89,.70,.55];
  const pants=rgb(rig.appearance?.legs,[.29,.34,.42]);
  const boot=rgb(rig.appearance?.feet,[.26,.22,.19]);
  const steel=[.83,.88,.92],leather=[.45,.30,.20],
   bowWood=[.59,.39,.22],string=[.95,.91,.78];
  const hand=side=>{
   const p=rig[side];
   return p?[p[12],p[13],p[14]]:add(a[side+"Elbow"],[0,-.2,-.15]);
  };
  const left=hand("left"),right=hand("right");
   // Draw tracked hands only when V10 already supplies the body mesh.
   if(rig.handsOnly){
    for(const side of ["left","right"]){
     const wrist=side==="left"?left:right;
     const aim=rig[side+"Ray"]?[-rig[side+"Ray"][8],-rig[side+"Ray"][9],-rig[side+"Ray"][10]]:a.forward;
     segment(wrist,add(wrist,scale(unit(aim),.10)),.11,.115,skin);
    }
    return;
   }
   segment(a.pelvis,a.chest,.43,.26,clothing);
  if(rig.backpack){
   const toolBag=rig.appearance?.bag==="toolbag";
   const carry=add(add(a.chest,scale(a.right,toolBag ? .28 : -.26)),[0,-.28,0]);
   const top=add(carry,[0,.11,0]),base=add(carry,[0,-.20,0]);
   segment(top,base,toolBag ? .30 : .25,toolBag ? .19 : .15,leather);
   const shoulder=toolBag?a.shoulderRight:a.shoulderLeft;
   segment(shoulder,top,.043,.035,[.30,.23,.17]);
   if(rig.bagOpen){
    segment(top,add(top,scale(a.forward,.19)),.24,.027,[.70,.52,.30]);
   }else{
    segment(top,add(top,[0,-.08,0]),.25,.032,[.33,.22,.13]);
   }
  }
  // Pocket flap and visible field note only when the object is stored.
  const pocket=rig.pocketSocket==="rightCoat"?a.rightCoat:a.rightPocket;
  if(!rig.social&&pocket){
   segment(add(pocket,[0,.035,0]),add(pocket,[0,-.075,0]),
    .135,.045,clothing);
   if(rig.pocketContainsNote)
    segment(add(pocket,[0,.05,0]),add(pocket,[0,.115,0]),
     .082,.012,[.90,.83,.64]);
  }
  for(const side of ["left","right"]){
   const sign=side==="left"?-1:1,
    restingKnee=a[side+"Knee"],restingFoot=a[side+"Foot"],
    // Quest lacks tracked feet. Only the left virtual leg is positioned
    // on the visible cell-door rung when a grip+left-trigger supports weight.
    foot=rig.custodyFootBraced&&side==="left"?
     add(restingFoot,add(scale(a.forward,.28),[0,.35,0])):restingFoot,
    knee=rig.custodyFootBraced&&side==="left"?
     add(restingKnee,add(scale(a.forward,.15),[0,.19,0])):restingKnee,
    shoulder=a["shoulder"+(side==="left"?"Left":"Right")],wrist=side==="left"?left:right;
   segment(add(a.pelvis,scale(a.right,sign*.13)),knee,.20,.21,pants);
   segment(knee,foot,.16,.18,pants);
   segment(foot,add(foot,scale(a.forward,.22)),.18,.19,boot);
   const mid=add(scale(add(shoulder,wrist),.5),add(scale(a.right,sign*.09),[0,-.08,0]));
   if(rig.social&&!rig[side]){
    segment(shoulder,a[side+"Elbow"],.17,.18,sleeve);
    continue;
   }
   segment(shoulder,mid,.17,.18,sleeve);
   segment(mid,wrist,.125,.14,skin);
   const aim=rig[side+"Ray"]?
    [-rig[side+"Ray"][8],-rig[side+"Ray"][9],-rig[side+"Ray"][10]]:a.forward;
   segment(wrist,add(wrist,scale(unit(aim),.105)),.11,.12,skin);
  }
  if(rig.social){
   segment(a.chest,a.head,.115,.12,skin);
   const headModel=multiply4(rig.head,[.24,0,0,0, 0,.27,0,0, 0,0,.22,0, 0,-.13,0,1]);
   this.drawMesh(this.vrBodySegment,multiply4(vp,headModel),light,1,.89,skin);
   for(const x of [-.046,.046]){
    const eye=multiply4(headModel,[.10,0,0,0, 0,.08,0,0, 0,0,.04,0, x/.24,.54,-.51,1]);
    this.drawMesh(this.vrBodySegment,multiply4(vp,eye),light,1,.89,[.15,.18,.22]);
   }
   return;
  }
  // Belt attachments and shoulder gear stay visible.
  const axePeg=a.toolBeltRight||a.rightHip;
  segment(axePeg,add(axePeg,[0,-.34,0]),.055,.06,leather);
  const pickPeg=a.pickShoulder||a.shoulderRight;
  segment(pickPeg,add(pickPeg,[0,-.40,0]),.056,.06,leather);
  const rodPeg=a.rodCarry||a.shoulderLeft;
  segment(rodPeg,add(rodPeg,[0,.60,0]),.023,.024,bowWood);
  if(!rig.bowHeld){
   const b=add(a.shoulderLeft,scale(a.forward,-.12));
   segment(add(b,[0,-.28,0]),add(b,[0,.35,0]),.03,.04,bowWood);
  }
  // Shoulder quiver and sword sheath remain visible when empty.
  const quiver=add(a.shoulderRight,scale(a.forward,-.10));
  segment(quiver,add(quiver,[0,.28,0]),.11,.11,leather);
  // Quiver shafts use the real Frontier World ammunition, never demo items.
  const shafts=Math.min(4,Math.max(0,Math.floor(rig.arrowCount||0)));
  for(let i=0;i<shafts;i++){
   const offset=scale(a.right,(i-1.5)*.038);
   const bottom=add(add(quiver,offset),[0,.18,0]);
   segment(bottom,add(bottom,[0,.27,0]),.014,.014,bowWood);
  }
  if(!rig.swordHeld){
   segment(a.leftHip,add(a.leftHip,[0,-.57,0]),.085,.085,leather);
   segment(a.leftHip,add(a.leftHip,[0,.10,0]),.12,.09,steel);
  }else{
   const aim=unit(rig.rightRay?[-rig.rightRay[8],-rig.rightRay[9],-rig.rightRay[10]]:a.forward);
   segment(add(right,scale(aim,-.12)),add(right,scale(aim,.10)),.065,.07,leather);
   segment(add(right,scale(aim,.10)),add(right,scale(aim,.88)),.054,.035,steel);
   segment(add(right,scale(a.right,-.16)),add(right,scale(a.right,.16)),.037,.05,steel);
  }
  // Tools follow the real Touch controller's tracked grip.
  for(const side of ["left","right"]){
   const item=rig.toolHeld?.[side];
   if(!item)continue;
   const wrist=side==="left"?left:right,ray=rig[side+"Ray"];
   const aim=unit(ray?[-ray[8],-ray[9],-ray[10]]:a.forward);
   const head=add(wrist,scale(aim,item==="fishingRod"?1.5:.52));
   segment(wrist,head,item==="fishingRod"?.022:.047,.045,
    item==="fishingRod"?bowWood:leather);
   if(["axe","pickaxe","hammer"].includes(item)){
    const crossbar=add(head,scale(a.right,.19));
    const opposite=add(head,scale(a.right,-.19));
    segment(opposite,crossbar,item==="hammer"?.13:.068,.09,steel);
   }
  }
  // First-person carried objects follow the tracked Touch grip in metres.
  for(const side of ["left","right"]){
   const item=rig.heldWearables?.[side];
   if(!item)continue;
   const wrist=side==="left"?left:right;
   const ray=rig[side+"Ray"];
   const aim=unit(ray?[-ray[8],-ray[9],-ray[10]]:a.forward);
   if(item.tag==="paper"){
    const start=add(wrist,scale(aim,.055)),end=add(start,scale(aim,.20));
    segment(start,end,.14,.018,[.89,.82,.65]);
    segment(add(start,[0,.015,0]),add(end,[0,.015,0]),.012,.024,[.41,.30,.18]);
   }else{
    segment(wrist,add(wrist,scale(aim,.16)),.10,.09,[.72,.52,.28]);
   }
  }
  if(rig.heldDrop){
   const wrist=rig.heldDrop.hand==="left"?left:right;
   const isArrow=rig.heldDrop.item?.kind==="arrow";
   const tint=isArrow?steel:rig.heldDrop.item?.kind==="stone"?[.59,.63,.67]:[.72,.52,.28];
   segment(add(wrist,[0,-.03,0]),add(wrist,[0,isArrow?.31:.14,0]),
    isArrow?.025:.14,isArrow?.028:.13,tint);
  }
  if(rig.bowHeld){
   const aim=unit(rig.leftRay?[-rig.leftRay[8],-rig.leftRay[9],-rig.leftRay[10]]:a.forward);
   const hi=add(add(left,[0,.39,0]),scale(aim,.08));
   const lo=add(add(left,[0,-.39,0]),scale(aim,.08));
   const up=add(left,[0,.19,0]),down=add(left,[0,-.19,0]);
   for(const [u,v] of [[left,up],[left,down],[up,hi],[down,lo]])
    segment(u,v,.04,.05,bowWood);
   const nock=rig.nocked?right:left;
   segment(hi,nock,.012,.012,string);segment(nock,lo,.012,.012,string);
   if(rig.arrowHeld){
    const tip=add(nock,scale(aim,.82));
    segment(nock,tip,.015,.015,bowWood);
    segment(add(tip,scale(aim,-.11)),tip,.035,.028,steel);
   }
   if(rig.drawing&&rig.nocked){
    const target=add(left,scale(aim,2.1));
    segment(add(target,scale(a.right,-.065)),add(target,scale(a.right,.065)),.012,.012,[1,.91,.29]);
    segment(add(target,[0,-.065,0]),add(target,[0,.065,0]),.012,.012,[1,.91,.29]);
   }
  }
 }
 xrInteriorVP(person={x:0,z:0}){
  const xr=this.xrView;
  if(!xr||xr.mode!=="vr")return null;
  // Keep the local actor at the headset's standing floor anchor. This does
  // not write to the gameplay camera, movement state, or any persisted data.
  return multiply4(xr.projection,multiply4(xr.view,
   multiply4(xr.stage,translate(-(person.x||0),0,-(person.z||0)))));
 }
 drawMarineSurface(vp,light,s,dt,climate,detail,buggyPose){
  this.marineClock+=Math.min(.1,Math.max(0,dt));
  if(!this.oceanWave&&!this.riverWater&&!this.lakeWater)return;
  if(this.water&&!this.xrView?.mode?.startsWith("mr-")){
   this.water.draw(this,vp,light,s,climate||{},cloudWind(climate,s.lat,this.planet.timeDays),detail,buggyPose);
  }else{
   if(this.riverWater)this.drawMesh(this.riverWater,vp,light,1,.86);
   if(this.lakeWater)this.drawMesh(this.lakeWater,vp,light,1,.88);
  }
 }
 drawShipCabin(vp,light,s,waterY){
  this.screenMarineFurniture=[];
  if(!this.marine?.cabinId||!this.marine.boarded||this.marine.boarded.id!==this.marine.cabinId)return;
  const cx=s.x-this.cx,cz=s.z-this.cz,yaw=this.marine.boarded.yaw;
  const base=multiply4(translate(cx,waterY+.23,cz),rotateY(yaw));
  this.drawMesh(this.shipCabinShell,multiply4(vp,base),light,1,.82);
  for(const f of CABIN_FURNITURE){
   const mesh=this.lifeMeshes[f.kind];
   if(!mesh)continue;
   const furniture=multiply4(base,multiply4(translate(f.x,.22,f.z),rotateY(f.yaw)));
   this.drawMesh(mesh,multiply4(vp,furniture),light,1,f.kind==="lamp"?.93:.86);
   const x=cx+Math.cos(yaw)*f.x+Math.sin(yaw)*f.z,
    z=cz-Math.sin(yaw)*f.x+Math.cos(yaw)*f.z;
   const screen=projectScreen(vp,[x,waterY+(f.kind==="bookshelf"?1.7:1.20),z]);
   if(f.kind!=="lamp"&&screen?.onScreen)this.screenMarineFurniture.push({...screen,kind:f.kind});
  }
 }
 pickMarineFurniture(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  let nearest=null,best=52;
  for(const f of this.screenMarineFurniture){
   const d=Math.hypot(f.u*rect.width-(clientX-rect.left),
    f.v*rect.height-(clientY-rect.top));
   if(d<best){best=d;nearest=f;}
  }
  return nearest;
 }
 drawFishingActivity(vp,light,s,waterY){
  if(!this.marine?.fishing?.casting||this.marine.cabinId||s.altitudeM>12)return;
  const p=this.marine.shipboard?.shipId===this.marine.boardedId?this.marine.shipboard.player:null;
  const position=p?shipLocalToWorld(s.x,s.z,s.yaw,p.x,p.z):{x:s.x,z:s.z};
  const heading=s.yaw+(p?.yaw||0);
  const rodX=position.x-this.cx+Math.cos(heading)*.50,rodZ=position.z-this.cz+Math.sin(heading)*.50;
  const cast=this.marine.fishing.castMotion||0,reel=this.marine.fishing.reelTurns||0;
  const pitch=-.35-.55*Math.sin(Math.PI*cast)+.20*Math.sin(reel*Math.PI*2);
  const rodBase=multiply4(translate(rodX,waterY+(this.marine.boarded?1.65:.25),rodZ),rotX(pitch));
  if(!Object.values(this.handEquipment?.player||{}).includes("fishingRod"))
   this.drawMesh(this.fishingRod,multiply4(vp,rodBase),light,1,.82);
  const distance=this.marine.fishing.lineOutM||5.2,fx=position.x-this.cx+Math.sin(heading)*distance,
   fz=position.z-this.cz+Math.cos(heading)*distance;
  const bounce=.07*Math.sin(this.marineClock*2.3);
  this.drawMesh(this.fishingFloat,multiply4(vp,translate(fx,waterY+.10+bounce,fz)),light,1,.88);
  // Fish approaches the float before the hit, then stays near the lure.
  const seek=this.marine.fishing.approach||0;
  const fishX=fx+Math.cos(heading)*Math.max(.6,9*(1-seek)),fishZ=fz+Math.sin(heading)*Math.max(.6,9*(1-seek));
  const fishY=waterY-1.1-.2*Math.sin(this.marineClock*2);
  const fishTransform=multiply4(translate(fishX,fishY,fishZ),rotateY(heading+this.marineClock*.12));
  this.drawMesh(this.fishMesh,multiply4(vp,fishTransform),light,1,.87);
 }
 drawShipboardObjects(vp,light,s,waterY){
  this.screenShipCrew=[];this.screenShipDoor=null;this.screenShipHelm=null;
  const board=this.marine?.shipboard,boat=this.marine?.boarded;
  if(boat?.kind!=="sailing_ship"||board?.shipId!==boat.id){this.shipFloorCenter=null;return;}
  this.shipFloorCenter={x:s.x,z:s.z,yaw:boat.yaw};
  const zone=board.player.zone;
  const d=SHIP_DOOR[zone],pos=shipLocalToWorld(s.x,s.z,boat.yaw,d.x,d.z);
  const y=waterY+(zone==="cabin"?.47:1.45);
  const hinge=multiply4(translate(pos.x-this.cx,y,pos.z-this.cz),rotateY(boat.yaw));
  const model=multiply4(hinge,multiply4(translate(-.53,0,0),
   multiply4(rotateY(-board.doorProgress*1.3),translate(.53,0,0))));
  this.drawMesh(this.shipDoorMesh,multiply4(vp,model),light,1,.88);
  const point=projectScreen(vp,[pos.x-this.cx,y+1.05,pos.z-this.cz]);
  if(point?.onScreen)this.screenShipDoor={...point,type:"door"};
  if(zone==="deck"){
   const wheel=shipLocalToWorld(s.x,s.z,boat.yaw,SHIP_HELM.x,SHIP_HELM.z);
   const screen=projectScreen(vp,[wheel.x-this.cx,waterY+2.47,wheel.z-this.cz]);
   if(screen?.onScreen)this.screenShipHelm={...screen,type:"helm"};
  }
 }
 pickShipboard(clientX,clientY){
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
  let best=null,range=44;
  for(const p of [...this.screenShipCrew,this.screenShipDoor,this.screenShipHelm]){
   if(!p)continue;
   const d=Math.hypot(p.u*r.width-(clientX-r.left),p.v*r.height-(clientY-r.top));
   if(d<range){best=p;range=d;}
  }
  return best;
 }
 pickShipboardFloor(clientX,clientY){
  if(!this.pickVP||this.marine?.boarded?.kind!=="sailing_ship")return null;
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
  const boat=this.marine.boarded,board=this.marine.shipboard;
  if(board?.shipId!==boat.id)return null;
  const cabin=board.player.zone==="cabin";
  const xMax=cabin?1.64:2.28,zMax=cabin?2.08:7.45,y=cabin?.46:1.65;
  const here=this.shipFloorCenter;
  if(!here)return null;
  const corners=[[-xMax,-zMax],[xMax,-zMax],[xMax,zMax],[-xMax,zMax]];
  const vertices=corners.flatMap(([x,z])=>{
   const v=shipLocalToWorld(here.x,here.z,boat.yaw,x,z);
   return [v.x-this.cx,y,v.z-this.cz];
  });
  const nx=((clientX-r.left)/r.width)*2-1,ny=1-((clientY-r.top)/r.height)*2;
  const hit=pickSurface(vertices,[0,1,2,0,2,3],this.pickVP,nx,ny);
  if(!hit)return null;
  const p=shipWorldToLocal(here.x-this.cx,here.z-this.cz,boat.yaw,hit[0],hit[2]);
  return isShipWalkable(p.x,p.z,cabin?"cabin":"deck")?p:null;
 }
 drawSeabed(vp,light,s,submerged=false){
  this.screenUnderseaSites=[];
  if((s.travelMode!=="dive"&&!submerged)||!this.marine)return;
  const key=this.seabedAnchor;
  if(!key||Math.hypot(s.x-key.x,s.z-key.z)>35||
    key.lat!==s.origin.lat||key.lon!==s.origin.lon){
   const patch=seabedPatch(this.terrain,s.origin,s.x,s.z,{radius:112,cells:16});
   this.seabedMesh?.destroy();
   this.seabedMesh=patch.indices.length?new Mesh(this.gl,patch):null;
   this.seabedAnchor={x:s.x,z:s.z,lat:s.origin.lat,lon:s.origin.lon};
  }
  if(this.seabedMesh)this.drawMesh(this.seabedMesh,
   multiply4(vp,translate(-this.cx,0,-this.cz)),light,1,.65);
  for(const site of this.marine.sitesNear(s,this.terrain,140)){
   if(this.marine.salvagedSites.has(site.id))continue;
   const mesh=this.underseaModels[site.kind];if(!mesh)continue;
   const x=s.x+site.eastM-this.cx,z=s.z+site.northM-this.cz;
   this.drawMesh(mesh,multiply4(vp,translate(x,-site.depthM+.25,z)),light,1,.72);
   const screen=projectScreen(vp,[x,-site.depthM+2,z]);
   if(screen?.onScreen)this.screenUnderseaSites.push({...screen,id:site.id,kind:site.kind,name:site.name});
  }
 }
 drawMarineWildlife(vp,light,s,radius){
  if(!this.marine)return;
  for(const boat of this.marine.nearby(s,Math.min(radius,1300))){
   const trim=boat.sailTrim||0;
   const mesh=boat.kind==="sailing_ship"?this.sailingShipMeshes[trim<.05?0:trim<.72?1:2]:this.boatMeshes[boat.kind];if(!mesh)continue;
   if(boat.id===this.marine.cabinId)continue;
   const location=terrainSurface(this.terrain,boat.lat,boat.lon);
   const waterY=Number.isFinite(location.waterLevelM)?location.waterLevelM:0;
   const transform=multiply4(translate(boat.x-this.cx,waterY+.06,boat.z-this.cz),rotateY(boat.yaw));
   this.drawMesh(mesh,multiply4(vp,transform),light,1,.73);
  }
  if(!["swim","dive","boat"].includes(s.travelMode))return;
  const deep=s.travelMode==="dive"&&(this.marine?.depthM||0)>7;
  const fish=fishAt(this.planet.seed,s.x,s.z,this.marineClock,deep?17:11);
  for(const f of fish){
   const geo=geoOffset(s.origin.lat,s.origin.lon,f.x,f.z,this.planet.radiusM);
   if(!terrainSurface(this.terrain,geo.lat,geo.lon).water)continue;
   const fishY=s.travelMode==="dive"?-(this.marine?.depthM||0)+Math.sin(this.marineClock*.7+f.kind)*2+.3:.14;
   const transform=multiply4(translate(f.x-this.cx,fishY,f.z-this.cz),rotateY(f.yaw));
   this.drawMesh(deep?this.deepFishMesh:this.fishMesh,multiply4(vp,transform),light,1,.86);
  }
 }
 // Network sampling must not depend on finishing a GPU frame within 750 ms.
 crewNetworkPose(){
  const v=this.shipVoyage;
  if(!v?.active)return undefined;
  const p=v.interior;
  const control=this.hangarBuggyControl?.();
  if(!p||v.carrierDocking?.visitor||control?.mechAccess?.inside&&!p.buggyMounted)return null;
  const {model,outfit}=playerLook(this);
  return {zone:"ship:"+(p.deck||"upper"),x:p.x,z:p.z,model,outfit:outfit||"work",
   y:deckHeight(p.deck||"upper",p.z,p.hatchPassable,p.rampEndY),
   yaw:p.yaw||0,motion:v.seated?"Seated":p.greetings?.playerMoving?"walk":"idle"};
 }
 drawGuests(vp,light,dt,local,locate){
  present(this,local,dt,locate,(id,a,t)=>{
   const animalIndex=animalStyle(t.model);
   const transform=multiply4(translate(a.x,a.y,a.z),rotateY(t.zone.startsWith("ship:")?Math.PI-a.yaw:a.yaw));
   if(animalIndex>=0){
    this.drawPocketCrew(id,vp,transform,light,{animalIndex,motion:t.motion,moving:t.motion==="walk"||t.motion==="run"});
    return projectScreen(vp,[a.x,a.y+(animalIndex===1?1.84:1.69),a.z]);
   }
   this.guestFits??=new Map();
   const key=JSON.stringify([t.model,t.outfit]);
   if(this.guestFits.get(id)?.key!==key){
    const fit=normalizeAvatarV10("player",{model:t.model==="classic"?"ren":t.model,outfit:t.outfit});
    this.guestFits.set(id,{key,fit});
   }
   this.drawAvatarV10(id,vp,transform,light,dt,{fitOverride:this.guestFits.get(id).fit,
    moving:t.motion==="walk"||t.motion==="run",motion:t.motion,shipSeatTop:t.rideSeat?1.01:undefined});
   return projectScreen(vp,[a.x,a.y+2.05,a.z]);
  });
 }
 ground(s,asp,dt=1/60){
  const drivingBuggy=this.hangarBuggyControl?.()?.surfaceDriving,buggyPose=this.hangarBuggyControl?.()?.surfaceRenderPose?.();
  const access=!this.xrView&&this.hangarBuggyControl?.()?.mechAccess;
  const aiming=!access&&!this.xrView&&!drivingBuggy&&!!this.playerPortableAimActive;
  const gl=this.gl,alt=s.altitudeM,cameraMode=drivingBuggy||aiming?"legacy":this.cameraController.mode;
  const cfg=this.cameraController.config;
  const cameraAltitude=cameraMode==="tactical"?cfg.tacticalHeightM:
    cameraMode==="free"?Math.max(2.5,cfg.freeHeightM):cameraMode==="legacy"?alt:
    Math.max(2.5,cfg.distanceM);
  const requestedRadius=Math.max(alt,cameraAltitude)*4+350;
  const requestedTier=clamp(450*Math.pow(2,Math.ceil(Math.log2(requestedRadius/450))),450,55000);
  // The two high-altitude bands share the same 32 km mesh and no ground
  // props. Keep it resident through that altitude change.
  const radius=requestedTier===14400?28800:requestedTier;
  const snap=radius<2200?110:radius<6500?600:3000;
  const focusX=cameraMode==="free"?cfg.freeX:s.x,focusZ=cameraMode==="free"?cfg.freeZ:s.z;
  const cx=Math.round(focusX/snap)*snap,cz=Math.round(focusZ/snap)*snap;
  const baseResolution=radius<=500?128:radius<=1000?116:radius<=2100?96:radius>8000?76:72;
  const detail=this.adaptiveTerrainLOD.level;
  const resolution=Math.max(28,Math.round(baseResolution*(detail===2?.6:detail===1?.8:1)));
  const high=radius>4100;
  const key=[s.origin.lat,s.origin.lon,cx,cz,Math.round(radius/90),resolution,detail,this.settlementId,planetHasFlora(this.planet.id)&&radius<=1800?Math.floor(this.planet.timeDays):0].join("/");
  if(key!==this.patchKey){
   const geo=geoOffset(s.origin.lat,s.origin.lon,cx,cz,this.planet.radiusM);
   this.patch?.destroy();this.riverWater?.destroy();this.lakeWater?.destroy();this.oceanWave?.destroy();this.oceanWave=null;this.groundClouds?.destroy();for(const mesh of [...this.trees,...this.meadow,...this.settlement,...this.settlementDecor,...this.residentMeshes])mesh.destroy();
   const approach=high?airborneTerrainGeometry((r,n)=>samplePatch(this.terrain,geo.lat,geo.lon,r,n),
    this.planet.radiusM,{wide:radius>32000}):null;
   // Retain regular-grid metadata for local picking, physics and interaction.
   this.groundPatchData=samplePatch(this.terrain,geo.lat,geo.lon,radius,high?32:resolution);
   this.aerialHeight=approach?.heightAt;
   this.ownerRoadMesh?.destroy();
   const ownerRoads=ownerRoadGeometry(this.ownerWorld,this.terrain,s.origin);
   this.ownerRoadMesh=ownerRoads.indices.length?new Mesh(gl,ownerRoads):null;
   this.patch=new Mesh(gl,approach||this.groundPatchData);
   if(!high&&this.water){
    const ocean=oceanSurfaceMesh(this.groundPatchData);
    if(ocean.indices.length)this.oceanWave=new Mesh(gl,ocean);
   }
   const channel=buildRiverWaterPatch(this.terrain,geo,radius);
   this.riverWater=channel.indices.length?new Mesh(gl,channel):null;
   const lake=regionalLakeMesh(this.terrain,geo,radius);
   this.lakeWater=lake.indices.length?new Mesh(gl,lake):null;
   // The weather pass below creates the bank once from the new ground origin.
   this.groundClouds=null;this.cloudCoverBand=null;
   const heightAt=(x,z)=>patchSceneryHeight(this.groundPatchData,x,z);
   // Large maps use the aerial batches even on the lowest quality setting.
   // Capping the radius first used to instantiate thousands of tiny ground
   // props from orbit and show less detail on the fastest devices.
   const reach=high?radius:sceneryRadiusForQuality(radius,detail);
   this.sceneryReach=high?0:Math.min(reach*.87,430);
   const plan=planWorldScenery({
    seed:this.planet.seed,cx,cz,radius:reach,groundAt:heightAt,settlementId:this.settlementId,barren:!planetHasFlora(this.planet.id),planetId:this.planet.id,day:Math.floor(this.planet.timeDays),
    biomeAt:(wx,wz)=>{
     const pos=geoOffset(s.origin.lat,s.origin.lon,wx,wz,this.planet.radiusM);
     return terrainSurface(this.terrain,pos.lat,pos.lon);
    }
   });
   // Keep roads and owner building plots visibly free of generated plants.
   const ownerPlots=(this.ownerWorld?.buildings||[]).map(b=>{
    const p=geoLocal(s.origin.lat,s.origin.lon,b.lat,b.lon,this.planet.radiusM);
    return {x:p.eastM,z:p.northM,r:11};
   }).filter(p=>Math.abs(p.x-cx)<radius+30&&Math.abs(p.z-cz)<radius+30);
   const ownerLanes=(this.ownerWorld?.roads||[]).flatMap(r=>r.points.slice(1).map((b,i)=>{
    const a=r.points[i],u=geoLocal(s.origin.lat,s.origin.lon,a.lat,a.lon,this.planet.radiusM),
     v=geoLocal(s.origin.lat,s.origin.lon,b.lat,b.lon,this.planet.radiusM);
    return {ax:u.eastM,az:u.northM,bx:v.eastM,bz:v.northM,r:r.width/2+2};
   })).filter(p=>Math.max(Math.abs(p.ax-cx),Math.abs(p.bx-cx))<radius+2100&&
    Math.max(Math.abs(p.az-cz),Math.abs(p.bz-cz))<radius+2100);
   const blockedByOwner=(x,z)=>{
    for(const p of ownerPlots)if((x-p.x)**2+(z-p.z)**2<p.r*p.r)return true;
    for(const r of ownerLanes){
     if(x<Math.min(r.ax,r.bx)-r.r||x>Math.max(r.ax,r.bx)+r.r||
        z<Math.min(r.az,r.bz)-r.r||z>Math.max(r.az,r.bz)+r.r)continue;
     const dx=r.bx-r.ax,dz=r.bz-r.az,t=clamp(((x-r.ax)*dx+(z-r.az)*dz)/(dx*dx+dz*dz||1),0,1);
     if(Math.hypot(x-r.ax-t*dx,z-r.az-t*dz)<r.r)return true;
    }
    return false;
   };
   const lessonNodes=(this.monitorResources||[]).flatMap(node=>{
    const p=geoLocal(s.origin.lat,s.origin.lon,node.lat,node.lon,this.planet.radiusM),x=p.eastM,z=p.northM;
    const localX=x-cx,localZ=z-cz;
    if(Math.abs(localX)>radius-1||Math.abs(localZ)>radius-1)return [];
    return [{id:node.id,type:"pebble",kind:"stone",name:node.id.startsWith("monitor-meteorite-")?"隕鉄":"小石（練習）",x,z,localX,localZ,
     elevationM:patchContactHeight(this.groundPatchData,localX,localZ,heightAt(localX,localZ)),scale:.86,rotation:0}];
   });
   const trees=[...plan.trees,...lessonNodes];
   const visible=(this.resourceHarvest?this.resourceHarvest.visible(trees,Math.floor(this.planet.timeDays)):trees)
    .filter(n=>!this.fallingTrees.has(n.id)&&(n.id.startsWith("monitor-stone-")||n.id.startsWith("monitor-meteorite-")||!blockedByOwner(n.x,n.z)));
   const ownerGrass=ownerPlots.length||ownerLanes.length?
    plan.grass.filter(g=>!blockedByOwner(g.x+cx,g.z+cz)):plan.grass;
   const instanced=buildSceneryInstances({...plan,grass:ownerGrass,trees:visible},{quality:detail,trackView:true});
   // Vegetation repeats tiny GPU prototypes; background settlement remains baked.
   const scenery=buildSceneryMeshes({trees:[],grass:[],buildings:plan.buildings});
   this.resourceNodes=visible;
   this.townSites=plan.buildings;
   this.sceneryStats={trees:visible.filter(n=>n.kind==="wood").length,
    rocks:visible.filter(n=>n.kind==="stone").length,
    grass:plan.grass.length,buildings:plan.buildings.length};
   this.groundPlants=new GroundPlants(instanced,
    (geometry,transforms,fixed)=>new InstancedMesh(gl,geometry,transforms,fixed),plantSectors);
   this.trees=this.groundPlants.meshes;
   this.meadow=instanced.meadow.map(g=>Object.assign(new InstancedMesh(gl,sceneryPrototype(g.kind),g.transforms,true),{plantWind:Boolean(plantSpec(g.kind.split("|")[0]))||g.kind.startsWith("grass-")}));
   this.settlement=scenery.settlement.map(g=>new Mesh(gl,g));
   this.settlementDecor=[];
   this.residentMeshes=[];
   // One moving crowd draw call per clothing variant rather than per person.
   for(let clothing=0;clothing<6;clothing++){
    const residents=plan.people.filter(p=>p.clothing===clothing);
    if(!residents.length)continue;
    const prototype=settlementResidentsGeometry([{id:"prototype",x:0,z:0,clothing}],()=>0);
    const transforms=new Float32Array(residents.length*6);
    for(let i=0;i<residents.length;i++){
     const p=residents[i],k=i*6;
     transforms.set([p.localX,p.elevationM,p.localZ,1,
      Math.cos(p.facing),Math.sin(p.facing)],k);
    }
    const mesh=new InstancedMesh(gl,prototype,transforms);
    mesh.residents=residents;mesh.dynamicTransforms=transforms;
    this.residentMeshes.push(mesh);
   }
   if(plan.landmark)this.settlementDecor.push(new Mesh(gl,observationTowerGeometry({
    x:plan.landmark.localX,z:plan.landmark.localZ,y:plan.landmark.elevationM
   })));
   this.patchKey=key;this.cx=cx;this.cz=cz;
   this.cameraController.smoothEye=null;this.cameraController.smoothTarget=null;
  }
  // Cache the low-poly 47 km panorama independently of the 110 m ground
  // patch snaps, minimizing rebuild cost on mobile WebGL2.
  const panoramaAllowed=radius<=6500;
  const farCx=Math.round(focusX/900)*900,farCz=Math.round(focusZ/900)*900;
  const farKey=[s.origin.lat,s.origin.lon,farCx,farCz,this.planet.seed].join("/");
  if(panoramaAllowed&&farKey!==this.distantKey){
   this.distantLandscape?.destroy();
   const farGeo=geoOffset(s.origin.lat,s.origin.lon,farCx,farCz,this.planet.radiusM);
   const panorama=buildDistantLandscape(this.terrain,farGeo.lat,farGeo.lon);
   this.distantLandscape=new Mesh(gl,panorama);
   this.panoramaHeight=panorama.heightAt;
   this.distantCenter={cx:farCx,cz:farCz};
   this.distantKey=farKey;
  }else if(!panoramaAllowed&&this.distantLandscape){
   this.distantLandscape.destroy();this.distantLandscape=null;this.distantCenter=null;this.distantKey=null;this.panoramaHeight=null;
  }
  const shipboard=this.marine?.shipboard;
  const onboard=Boolean(this.marine?.boarded?.kind==="sailing_ship"&&
   shipboard?.shipId===this.marine.boardedId);
  const person=onboard?shipboard.player:null;
  const worldPerson=person?shipLocalToWorld(s.x,s.z,s.yaw,person.x,person.z):{x:s.x,z:s.z};
  const viewS=person?{...s,x:worldPerson.x,z:worldPerson.z,
   yaw:s.yaw+person.yaw,moving:person.moving,
   totalDistanceM:shipboard.elapsed*2.6,movementSpeed:()=>2.65}:s;
  const px=viewS.x-this.cx,pz=viewS.z-this.cz;
  const currentSurface=terrainSurface(this.terrain,s.lat,s.lon);
  const ground=currentSurface.elevationM;
  const waterY=buggyPose?.inWater?waterSurfaceHeight(currentSurface):Number.isFinite(currentSurface.waterLevelM)?currentSurface.waterLevelM:0;
  let marinePose=["swim","dive"].includes(s.travelMode)?
    swimmingPresentation(s.travelMode,s.moving,waterY,this.marine?.depthM||0,this.marineClock,this.marine?.swimStyle,this.marine?.seabedWalking):null;
  if(s.travelMode==="swim"&&this.marine?.entrySeconds>0){
   const p=1-this.marine.entrySeconds/this.marine.entryDuration;
   marinePose={action:"splash",pitch:.50+.8*p,baseY:waterY-1.12+1.8*Math.sin(Math.PI*p)};
  }
  const feet=marinePose?.baseY??(s.travelMode==="boat"?waterY+(this.marine?.cabinId ? .46 : this.marine?.boarded?.kind==="sailing_ship"?1.65:.38):Math.max(0,patchContactHeight(this.groundPatchData,px,pz,ground))+.025);
  const focusGeo=cameraMode==="free"?
    geoOffset(s.origin.lat,s.origin.lon,focusX,focusZ,this.planet.radiusM):{lat:s.lat,lon:s.lon};
  const focusGround=Math.max(0,terrainSurface(this.terrain,focusGeo.lat,focusGeo.lon).elevationM);
  const room=this.sceneActions?.structures.find(b=>b.id===this.interiorBuildingId&&b.progress>=1);
  const cabinActive=Boolean(this.marine?.cabinId&&this.marine.boarded?.id===this.marine.cabinId);
  const camYaw=viewS.yaw||0;
  const buggyLook=this.hangarBuggyControl?.()?.surfaceLook;
  const buggyDriver=drivingBuggy&&!this.xrView?this.hangarBuggyControl?.()?.chaseCamera:null;
  const eyeY=(buggyPose?.y??feet)+(buggyPose?.spec?.eyeHeight??1.35),lookPitch=buggyLook?.pitch??0;
  const camera=aiming?portableAvatarView({px,pz,feet,yaw:camYaw,pitch:this.playerPortablePitch||0}):buggyDriver?cameraInRenderPatch(buggyChaseCamera(buggyDriver.pose,{
   lookYaw:-(buggyLook?.yaw??0),lookPitch:buggyLook?.pitch??0,
   ground:buggyPose?.inWater?null:(x,z)=>{const geo=geoOffset(s.origin.lat,s.origin.lon,x,z,this.planet.radiusM);return terrainSurface(this.terrain,geo.lat,geo.lon).elevationM;}
  }),this.cx,this.cz):drivingBuggy&&buggyPose?{eye:[px,eyeY,pz],target:[px+Math.sin(camYaw)*Math.cos(lookPitch),eyeY+Math.sin(lookPitch),pz+Math.cos(camYaw)*Math.cos(lookPitch)],fovDeg:108,heightM:2.5,marker:false}:room?{
   eye:[room.x-this.cx+1.5,room.height+8.1,room.z-this.cz+4.4],
   target:[s.x-this.cx,room.height+1,s.z-this.cz-.55],
   fovDeg:64,heightM:8,marker:false
  }:cabinActive?{
   eye:[px+Math.cos(camYaw)*4.4+Math.sin(camYaw)*5.8,waterY+6.9,
    pz-Math.sin(camYaw)*4.4+Math.cos(camYaw)*5.8],
   target:[px,waterY+1.55,pz],fovDeg:58,heightM:6,marker:false
  }:this.cameraController.groundView(viewS,{
    cx:this.cx,cz:this.cz,groundM:marinePose?.action==="swim"||marinePose?.action==="tread"?waterY-1:feet,focusGroundM:focusGround,dt
  });
  if(s.travelMode==="dive"&&!room&&!cabinActive&&cameraMode!=="free"&&cameraMode!=="tactical"){
   camera.eye[1]=Math.min(waterY-.35,feet+2.35);camera.target[1]=feet+.65;
  }
  const pilotEntry=access?.surface?accessCamera(access,camera,this.cx,this.cz):null;
  this.groundPlants?.update(this.xrView?[px,feet+1.6,pz]:camera.eye);
  // Headset pose supplies the per-eye perspective and view. The virtual
  // terrain is translated around the real actor and optionally miniaturized.
  const xrModel=this.xrView?multiply4(this.xrView.stage,
   translate(-px,-feet,-pz)):null;
  const vp=this.xrView?multiply4(this.xrView.projection,
   multiply4(this.xrView.view,xrModel)):
   multiply4(perspective(camera.fovDeg*DEG,asp,
    high&&!drivingBuggy?Math.max(.12,(camera.eye[1]-focusGround)*.008):.12,Math.max(radius*8,65000)),
    lookAt(camera.eye,camera.target,this.rtsHeadingUp&&cameraMode==='tactical'?[Math.sin(this.rtsHeadingYaw),0,Math.cos(this.rtsHeadingYaw)]:undefined));
  this.hangarBuggyControl?.()?.updateMechTargets?.(!this.xrView&&drivingBuggy?t=>projectScreen(vp,[t.x-this.cx,t.y,t.z-this.cz]):null,camera,[this.cx,0,this.cz]);
  this.pickVP=this.xrView?null:vp;
  // DOM-composited wall player projects with the identical camera as walls.
  this.wallScreenCamera=this.xrView?null:{
   x:camera.eye[0]+this.cx,z:camera.eye[2]+this.cz
  };
  const sunlight=this.planet.illumination(focusGeo.lat,focusGeo.lon);
   const climate=this.sceneWeather?.sample(focusGeo.lat,focusGeo.lon,focusGround);
   const underwater=s.travelMode==="dive"||!!(buggyPose?.inWater&&camera.eye[1]<waterY),mr=this.xrView?.mode?.startsWith("mr-");
   const heightM=Math.max(0,camera.eye[1]-focusGround);
   const optics=environmentOptics({planet:this.planet,lat:focusGeo.lat,lon:focusGeo.lon,pressure:bodyById(this.planet.id)?.pressure??1,weather:climate,heightM,quality:detail,underwater});
   const light=optics.sun;
   const fog=opticalFog(fogForGround({mode:mr?"off":this.fogMode,weather:climate,illumination:sunlight,cameraHeightM:heightM,underwater}),optics,{underwater});
   if(buggyPose?.spec?.mech&&buggyPose.lift>1000)fog.opacity=Math.min(fog.opacity,.26);
   if(!underwater&&heightM>450&&fog.enabled)fog.startM=Math.max(fog.startM,Math.min(fog.endM*.75,heightM*.86));
   this.lastFog=fog;
   if(!mr&&!underwater)this.drawAtmosphereSky(vp,optics);
   this.setOpticalFog(fog);
   if(!mr&&!underwater)gl.uniform4f?.(this.uSceneTint,...optics.tint,1);
   // Draw kilometer-scale mountains before the collision mesh, without writing
  // depth. The full-detail foreground always wins even where LODs overlap.
  if(this.distantLandscape&&!underwater){
   gl.depthMask(false);
   this.drawMesh(this.distantLandscape,multiply4(vp,translate(
     this.distantCenter.cx-this.cx,0,this.distantCenter.cz-this.cz)),light,1,.83);
   gl.depthMask(true);
  }
  const bank=this.advanceClouds(s,geoOffset(s.origin.lat,s.origin.lon,this.cx,this.cz,this.planet.radiusM),radius,dt);
  const landing=this.landingPose(s,radius);
  const groundVehicles=(this.hangarBuggyControl?.()?.surfaceParts?.()??[])
   .filter(p=>Math.hypot(p.x-s.x,p.z-s.z)<(p.id?.includes("shotFx-vapor")?60000:radius)).map(p=>({...p,x:p.x-this.cx,z:p.z-this.cz}));
  const atlas=!high&&!mr&&!underwater&&light[1]>0?this.sunAtlas:null;
  atlas?.begin(light,px,focusGround,pz,Math.min(740,Math.max(180,heightM*3)),map=>{
   for(const mesh of this.trees)if(mesh.plantWind)this.drawInstancedMesh(mesh,map,light);
   if(landing){
    const deck=multiply4(map,landing.matrix);
    this.drawMesh(landing.mesh,deck,light);
    this.drawDeckMechs(deck,this.surfaceStarship.shipSystems?.deckOps,ROOF_DECK_Y+2,"landed");
   }
   this.drawSurfaceSecurity(map,{state:s});
   this.castMechs(map,groundVehicles);
  },map=>{if(bank)this.drawCloudBank(this.groundClouds,multiply4(map,bank.offset),light,bank.opacity);});
  if(!mr&&!underwater&&!room&&!cabinActive){
   const center=this.groundPatchData.center;
   const terrainHeight=this.aerialHeight||((x,z)=>{
    if(Math.max(Math.abs(x),Math.abs(z))<=radius)return patchContactHeight(this.groundPatchData,x,z);
    const p=this.distantCenter;
    return p?this.panoramaHeight(x+this.cx-p.cx,z+this.cz-p.cz):0;
   });
   this.aerial.update(this.patch,{terrain:this.terrain,center,locations:this.approachTowns(),
    cx:this.cx,cz:this.cz,radius:high?32000:Math.max(radius,3000),inner:this.sceneryReach,
    excludeId:this.townSites.length?this.settlementId:null,quality:detail,height:heightM,heightAt:terrainHeight});
   gl.uniform3fv(this.uDistrict,this.aerial.district);
  }
  gl.uniform1f(this.uWeather,(climate?.precipitationIntensity||0)*(climate?.precipitation==="snow"?-1:1));
  gl.uniform4f?.(this.uSkid,...scarUniform(this.monitorStory,this.planet,s.origin,this.cx,this.cz));
  if(underwater||buggyPose?.inWater){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   this.drawMesh(this.patch,vp,light,.5,.66);
   gl.depthMask(true);gl.disable(gl.BLEND);
  }else this.drawMesh(this.patch,vp,light,1,.58);
  atlas?.end();
  gl.uniform1f(this.uWeather,0);gl.uniform3fv(this.uDistrict,[0,0,0]);
  gl.uniform4f?.(this.uSkid,0,0,0,0);
  if(!mr&&!underwater&&!room&&!onboard&&!drivingBuggy&&!currentSurface.water){
    const opacity=(.22+.34*Math.max(0,optics.sun[1]))*(1-optics.clouds*.45);
    if(this.xrView?.mode!=="vr"||this.xrView.showAvatar)this.drawSoftContact(vp,px,pz,.78,opacity/(1+Math.max(0,s.jumpY||0)*3));
    if(detail<2){let count=0;for(const a of this.squad?.agents||[]){
     if(a.id==="player"||a.hp<=0||!a.control||Math.hypot(a.control.x-s.x,a.control.z-s.z)>45)continue;
     const q=a.control,here=terrainSurface(this.terrain,q.lat,q.lon);
     if(!here.water)this.drawSoftContact(vp,q.x-this.cx,q.z-this.cz,.72,opacity/(1+Math.max(0,q.jumpY||0)*3));
     if(++count>=(detail===1?2:6))break;
    }}
   }
  this.drawMarineSurface(vp,light,s,dt,climate,detail,buggyPose);
  if(s.travelMode==="swim"&&this.marine?.entrySeconds>0){
   const p=1-this.marine.entrySeconds/this.marine.entryDuration,spread=.55+2.1*p;
   const size=[spread,0,0,0,0,1,0,0,0,0,spread,0,0,0,0,1];
   const ripple=multiply4(translate(s.x-this.cx,waterY+.07,s.z-this.cz),size);
   this.drawMesh(this.selectionRing,multiply4(vp,ripple),light,1,.94,[.60,.91,1]);
  }
  if(!high)this.drawSeabed(vp,light,s,buggyPose?.inWater);
  if(!mr&&!underwater&&!room&&!cabinActive)this.aerial.draw(this,vp,light);
  for(const mesh of this.meadow)this.drawInstancedMesh(mesh,vp,light,1,.72);
   for(const mesh of this.trees)this.drawInstancedMesh(mesh,vp,light,1,.58);
   this.drawFallingTrees(vp,light,dt);
   for(const mesh of this.settlement)this.drawMesh(mesh,vp,light,1,.64);
   for(const mesh of this.settlementDecor)this.drawMesh(mesh,vp,light,1,.72);
   if(!high)this.drawHarbor(vp,light,s,radius);
   const starship=this.surfaceStarship;
   if(this.onlineUniverse)this.drawUniverse(vp,{lat:s.origin.lat,lon:s.origin.lon,body:this.planet.id,radius:this.planet.radiusM,cx:this.cx,cz:this.cz,x:s.x-this.cx,y:camera.eye[1],z:s.z-this.cz});
   if(landing){
     const {gx,gz,height,descent,matrix}=landing;
     if(["landing","recall"].includes(starship.flight)){
      // A glowing elliptical pad marks where the engines are lowering the ship.
      const ring=multiply4(translate(gx,height+.07,gz),
       multiply4(rotateY(starship.yaw||0),scale3(6.4,1,11.0)));
      this.drawMesh(this.selectionRing,multiply4(vp,ring),light,1,.95,[.52,.96,1]);
      // Three exhaust rings move with the hull; they shrink as the ship touches down.
      if(descent>.3)for(const ex of [-2.15,0,2.15]){
       const jet=multiply4(translate(gx+Math.cos(starship.yaw||0)*ex,
        height+descent*.50, gz-Math.sin(starship.yaw||0)*ex+12),
        scale3(.45,1,.45));
       this.drawMesh(this.selectionRing,multiply4(vp,jet),light,1,.98,[.35,.85,1]);
      }
     }
     this.drawMesh(landing.mesh,multiply4(vp,matrix),light,1,.88);
     const deckVP=multiply4(vp,matrix);
    if(starship.flight==="parked")this.drawInspectors(deckVP,starship,dt);
    const liveCombat=this.parkedShipCombatShip===starship?this.parkedShipCombat:null;
    const deckOps=liveCombat?.deckOps||starship.shipSystems?.deckOps;
    for(const mount of liveCombat?.turrets||this.shipVoyage?.turrets||this.defaultGroundTurrets){const t=deckOps?.turrets?.[mount.id],visual=liveCombat?.deckOps?.turrets?.[mount.id];this.drawShipTurret(deckVP,{...mount,...(t?{yaw:t.yaw,pitch:t.pitch}:{}),enabled:mount.enabled&&deckOps?.modules?.[mount.id]?.installed!==false,flash:visual?.flash||0,recoil:visual?.recoil||0,shotAt:visual?.shotAt},light);}
    this.drawShipTurret(deckVP,CIWS_MOUNT,light);
    this.drawDeckFlights(deckVP,liveCombat,"ground");this.drawImpactScars(deckVP,starship);
    this.drawRoofBarrier(deckVP,starship.shipSystems?.deckOps,true);
    this.drawRoofSensors(deckVP,starship.shipSystems?.deckOps,true,performance.now()/1000);
    this.drawShipWindowCrew(vp,matrix,light,dt);
   }
   const railStation=this.railway?.station(this.settlementId);
   if(railStation){
    // The rails extend beyond the platform along the actual local ground.
    if(this.stationTrackId!==this.settlementId){
     this.stationTrackMesh?.destroy();this.stationFenceMesh?.destroy();
     const sleepers=[];
     for(let i=0;i<=110;i++){
      const z=railStation.site.z-380+i*7.0,x=railStation.site.x;
      const point=geoOffset(s.origin.lat,s.origin.lon,x,z,this.planet.radiusM);
      const y=Math.max(0,terrainSurface(this.terrain,point.lat,point.lon).elevationM);
      sleepers.push({x,z,y});
     }
     const track=trackGeometry(sleepers);
     const fence=trackFenceGeometry(sleepers,{gateZ:railStation.site.z,crossings:[railStation.crossing.z]});
     this.stationTrackMesh=track.indices.length?new Mesh(gl,track):null;
     this.stationFenceMesh=fence.indices.length?new Mesh(gl,fence):null;
     this.stationTrackId=this.settlementId;
    }
    if(this.stationTrackMesh)this.drawMesh(this.stationTrackMesh,
     multiply4(vp,translate(-this.cx,0,-this.cz)),light,1,.82);
    if(this.stationFenceMesh)this.drawMesh(this.stationFenceMesh,
     multiply4(vp,translate(-this.cx,0,-this.cz)),light,1,.84);
    if(railStation.crossing){
     const crossingGeo=geoOffset(s.origin.lat,s.origin.lon,railStation.crossing.x,railStation.crossing.z,this.planet.radiusM);
     const crossingY=Math.max(0,terrainSurface(this.terrain,crossingGeo.lat,crossingGeo.lon).elevationM)+.04;
     const crossingModel=multiply4(translate(railStation.crossing.x-this.cx,crossingY,
      railStation.crossing.z-this.cz),rotateY(railStation.crossing.yaw||0));
     this.drawMesh(this.railCrossingMesh,multiply4(vp,crossingModel),light,1,.91);
    }
    const x=railStation.site.x-this.cx,z=railStation.site.z-this.cz;
    const y=patchSceneryHeight(this.groundPatchData,x,z);
    const stationModel=multiply4(translate(x,y,z),rotateY(railStation.site.yaw||0));
    this.drawMesh(this.railwayStationMesh,multiply4(vp,stationModel),light,1,.72);
    const locations=this.railwayLocations||[];
    this.trainClock+=Math.max(0,Math.min(dt,.1));
    for(const state of this.railway.live(this.planet.timeDays)){
     const pose=railwayJourneyPose(this.terrain,locations,state,this.planet.timeDays);
     if(!pose)continue;
     const place=geoLocal(s.origin.lat,s.origin.lon,pose.lat,pose.lon,this.planet.radiusM);
     // Keep the consist alive beyond the fog edge so it enters/leaves through
     // atmospheric haze instead of popping at the streamed-tile boundary.
     if(Math.hypot(place.eastM-s.x,place.northM-s.z)>radius*1.35)continue;
     this.drawRailwayVehicle(vp,light,place.eastM-this.cx,pose.elevationM,
      place.northM-this.cz,pose.yaw,pose);
    }
   }
   if(this.settlementId!=="pioneer"&&this.settlementId!=="wilderness"){
    const range=cameraMode==="tactical"?120:42;
    for(const site of this.townSites){
     if(Math.hypot(site.x-s.x,site.z-s.z)>range)continue;
     const spot=projectScreen(vp,[site.localX,site.elevationM+2.4,site.localZ]);
     if(spot?.onScreen)this.screenTownBuildings.push({...spot,x:site.x,z:site.z,
       source:"village",id:site.id});
    }
   }
   // Residents stroll gently along lanes; movement is local and deterministic.
   for(const mesh of this.residentMeshes){
    for(let i=0;i<mesh.residents.length;i++){
     const resident=mesh.residents[i],a=this.marineClock*.55+i*1.4+resident.clothing;
     const dx=Math.sin(a)*.65,dz=Math.cos(a)*.55,k=i*6;
     mesh.dynamicTransforms[k]=resident.localX+dx;
     mesh.dynamicTransforms[k+1]=resident.elevationM+Math.max(0,Math.sin(a*4))*.035;
     mesh.dynamicTransforms[k+2]=resident.localZ+dz;
     mesh.dynamicTransforms[k+3]=1;
     mesh.dynamicTransforms[k+4]=Math.cos(a+Math.PI*.5);
     mesh.dynamicTransforms[k+5]=Math.sin(a+Math.PI*.5);
    }
    mesh.updateTransforms(mesh.dynamicTransforms);
    this.drawInstancedMesh(mesh,vp,light,1,.72);
    for(const person of mesh.residents){
     if(Math.hypot(person.x-s.x,person.z-s.z)>25)continue;
     const p=projectScreen(vp,[person.localX,person.elevationM+2.0,person.localZ]);
     if(p?.onScreen)this.screenTownResidents.push({...p,id:person.id,
      source:"resident",x:person.x,z:person.z});
    }
   }
   const guard=this.railwaySecurity?.guard;
   if(guard&&guard.stationId===this.settlementId){
    const gx=guard.x-this.cx,gz=guard.z-this.cz;
    if(Math.abs(gx)<radius*1.1&&Math.abs(gz)<radius*1.1){
     const gy=patchSceneryHeight(this.groundPatchData,gx,gz);
     const yaw=Math.atan2(s.x-guard.x,s.z-guard.z);
     this.drawMesh(this.railGuardMesh,multiply4(vp,multiply4(translate(gx,gy,gz),rotateY(yaw))),
      light,1,.90);
    }
   }
   this.drawPlacedStructures(vp,light,s,radius);
   this.drawOwnerWorld(vp,light,s,radius);
   this.drawCompanyGround(vp,light,s,radius);
  // Resource hit-testing is local to the camera, not all 16k wood/stone nodes.
  this.screenResources=[];
  const farPick=cameraMode==="tactical"&&camera.heightM>70;
  const pickRadius=farPick?Math.min(480,camera.heightM*2.4):140;
  const thinning=farPick?Math.max(1,Math.floor(this.resourceNodes.length/1400)):1;
  for(let i=0;i<this.resourceNodes.length;i++){
   if(i%thinning!==0)continue;
   const node=this.resourceNodes[i],dx=node.x-s.x,dz=node.z-s.z;
   if(dx*dx+dz*dz>pickRadius*pickRadius)continue;
   const screen=projectScreen(vp,[node.x-this.cx,node.elevationM+(plantSpec(node.type)?Math.max(.3,Math.min(2.6,plantSpec(node.type).height*node.scale*(node.growth||1)*.43)):node.kind==="wood"?2.0:.85),node.z-this.cz]);
   if(screen?.onScreen)this.screenResources.push({...node,...screen});
   if(this.screenResources.length>=1800)break;
  }
  if(this.selectedResource){
   const node=this.resourceNodes?.find(n=>n.id===this.selectedResource.id);
   if(node)this.drawMesh(this.selectionRing,
    multiply4(vp,translate(node.x-this.cx,node.elevationM+.06,node.z-this.cz)),light,1,.95,[.45,1,.55]);
  }
  if(this.mapFocus&&Number.isFinite(this.mapFocus.x)&&Number.isFinite(this.mapFocus.z)){
   const focus=this.mapFocus,x=focus.x-this.cx,z=focus.z-this.cz;
   if(Math.abs(x)<=radius&&Math.abs(z)<=radius){
    const geo=geoOffset(s.origin.lat,s.origin.lon,focus.x,focus.z,this.planet.radiusM);
    const ground=terrainSurface(this.terrain,geo.lat,geo.lon);
    this.drawMesh(this.selectionRing,
     multiply4(vp,translate(x,ground.water||ground.river?.1:ground.elevationM+.07,z)),light,1,.97,[.28,.98,1]);
   }
  }
  this.drawBuildings(vp,light,s,radius,dt);
  this.drawAgriculture(vp,light,s,radius);
  if(heightM<1800){
   this.drawFauna(vp,light,s,radius);
   this.drawMarineWildlife(vp,light,s,radius);
  }
  this.drawShipCabin(vp,light,s,waterY);
  this.drawShipboardObjects(vp,light,s,waterY);
  this.drawFishingActivity(vp,light,s,waterY);
  this.drawFrontier(vp,light,s,radius);
  if(groundVehicles.length){const buggy=this.hangarBuggy?.();if(buggy)this.drawBuggyParts(vp,groundVehicles,buggy);}
  if(buggyDriver&&buggyDriver.kind!=="mech")this.drawBuggyDriver(vp,buggyDriver,light,dt,this.cx,this.cz);
  const miner=this.crewMining?.();
  if(miner?.enabled&&miner.pose&&Math.hypot(miner.pose.x-s.x,miner.pose.z-s.z)<radius){
   this.drawMiningCrewDriver(vp,miner.pose,light,dt,this.cx,this.cz,miner.phase);
  }
  if(this.conquestPoint){
   const mark=this.conquestPoint,offset=geoLocal(s.origin.lat,s.origin.lon,mark.lat,mark.lon,this.planet.radiusM);
   if(Math.hypot(offset.eastM-s.x,offset.northM-s.z)<radius){
    const x=offset.eastM-this.cx,z=offset.northM-this.cz,y=Math.max(0,terrainSurface(this.terrain,mark.lat,mark.lon).elevationM);
    const tint=mark.hostile?[1,.2,.12]:[.20,1,.62],base=translate(x,y+.06,z);
    this.drawMesh(this.selectionRing,multiply4(vp,multiply4(base,scale3(mark.radius/1.4,1,mark.radius/1.4))),light,1,.92,tint);
    // A vertical beacon identifies the exact center even across uneven terrain.
    if(this.ownerPrimitiveMeshes?.cube){
     this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(vp,multiply4(translate(x,y+5,z),scale3(.25,10,.25))),light,1,.9,tint);
     this.drawMesh(this.ownerPrimitiveMeshes.cube,multiply4(vp,multiply4(translate(x+1.3,y+9.2,z),scale3(2.8,1.5,.16))),light,1,.9,tint);
    }
   }
  }
  this.drawTestEnemies(vp,light,s,radius);
  this.drawSurfaceSecurity(vp,{state:s});
  this.drawLawGuards(vp,light,s,radius);
  this.drawPhysicalArrows(vp,light);
  this.drawLifestyle(vp,light,s,radius);
  // The grounded avatar remains at real scale even when the observer ascends.
  const capture=this.captureFX?capturePose(this.captureFX.elapsed):null;
  const y0=feet+(capture ? .08 : (s.jumpY||0)+(this.fauna?.mount?1.15:0));
  const upright=translate(px,y0,pz);
  // Face-local tipping motion from feet to ground.
  const face=viewS.yaw||0;
  const transform=capture?multiply4(upright,multiply4(rotateY(face),
   multiply4(rotX(capture.angle),rotateY(-face)))):upright;
  const lifeAction=this.sceneLife?.activity;
  const baseMotion=marinePose?
   {action:marinePose.action,progress:0}:
   this.marine?.fishing?.casting?
   {action:"fish",progress:(this.marine.fishing.castMotion<1?this.marine.fishing.castMotion:
    1+this.marine.fishing.reelTurns*2*Math.PI)}:
   lifeAction&&lifeAction!=="idle"?
   {action:lifeAction,progress:0}:this.sceneActions?.getAnimation()||{action:"idle",progress:0};
  const hitActive=(this.playerHitSeconds||0)>0;
  const hitMotion=!marinePose&&hitActive&&!["sword","spear","greatsword","axe","mine","bow","guard"].includes(baseMotion.action);
  const activeDaily=this.avatarDailyMotion;
  const playerMotion=capture?{action:"idle",progress:0}:hitMotion?
   {action:"hit",progress:Math.max(0,Math.min(1,1-(this.playerHitSeconds||0)/.48))}:
   activeDaily?.action&&!marinePose&&!this.marine?.fishing?.casting&&!this.sceneActions?.active?
   activeDaily:baseMotion;
  this.drawGuests(vp,light,dt,!this.onlineUniverse&&(drivingBuggy||pilotEntry||s.travelMode!=="walk"||this.fauna?.mount)?null:{
   zone:"ground:"+this.planet.id+(this.onlineUniverse?"":":"+this.planet.seed),x:s.lat,z:s.lon,y:y0,yaw:viewS.yaw||0,
   motion:["mine","wave","run"].includes(playerMotion.action)?playerMotion.action:viewS.moving?"walk":"idle"
  },t=>{
   const p=geoLocal(s.origin.lat,s.origin.lon,t.x,t.z,this.planet.radiusM);
   return Math.hypot(p.eastM-s.x,p.northM-s.z)<180?
    {x:p.eastM-this.cx,y:t.y,z:p.northM-this.cz}:null;
  });
  const playerTint=hitActive?[1,.56,.56]:[1,1,1];
  // In standing VR, the avatar's head would overlap the real user's eyes.
  if(pilotEntry)this.drawMechPilot(pilotEntry,vp,dt,!!s.suitOn);
  else if(!aiming&&!drivingBuggy&&(this.xrView?.mode!=="vr"||this.xrView.showAvatar)&&
    !this.drawGroundAvatarV10(vp,transform,viewS,light,dt,playerMotion)&&
    !this.drawFrontierAvatar(this.glbFor.player,vp,transform,viewS,light,dt,playerMotion,'player'))
   this.drawArticulated(vp,transform,viewS,light,dt,this.animator,this.expression,playerMotion,playerTint,"player");
  if(aiming&&!capture){const yaw=camYaw;this.drawSecurityGear(vp,multiply4(translate(camera.eye[0]+Math.sin(yaw)*.51,camera.eye[1]-1.52,camera.eye[2]+Math.cos(yaw)*.51),rotateY(yaw)),{id:"player"},light);}
  else if(!pilotEntry&&!drivingBuggy&&!capture&&(this.xrView?.mode!=="vr"||this.xrView.showAvatar))this.drawSecurityGear(vp,multiply4(transform,rotateY(viewS.yaw||0)),{id:"player"},light);
  // A temporary visual pickup prop follows the demonstrated hand/lifting pose.
  // It is never added to inventory until a real resource interaction succeeds.
  if(["pickup","lift"].includes(playerMotion.action)&&!capture&&this.avatarActionProp){
   const t=Math.max(0,Math.min(1,playerMotion.progress||0));
   const two=playerMotion.action==="lift",left=playerMotion.hand==="left";
   const x=two?0:left?-.48:.48;
   const y=two?(t<.48?.17:.17+Math.min(1,(t-.48)/.43)*.86):
    t<.50?.16:.16+Math.min(1,(t-.50)/.47)*.78;
   const local=multiply4(rotateY(viewS.yaw||0),translate(x,y,two?.52:.40));
   this.drawMesh(this.avatarActionProp,multiply4(vp,multiply4(transform,local)),light,.97,.86);
  }
  if(capture?.stars){
   for(const star of captureStars(this.captureFX.elapsed,{yaw:face})){
    const model=multiply4(translate(px+star.x,feet+star.y,pz+star.z),
     multiply4(rotateY(face),scale3(star.scale,star.scale,star.scale)));
    this.drawMesh(this.custodyStarMesh,multiply4(vp,model),light,1,.96);
   }
  }
  const gearModel=this.divingEquipmentModels[this.marine?.diveGear];
  if(gearModel&&s.travelMode!=="boat"){
   const gearTransform=multiply4(transform,multiply4(rotateY(viewS.yaw||0),rotX(marinePose?.pitch||0)));
   this.drawMesh(gearModel,multiply4(vp,gearTransform),light,1,.84);
  }
  // Each companion has a separate controller and animator. Screen-space
  // projections are used for tap selection in the overhead RTS view.
  const actors=heightM>=1800&&!mr?[]:this.squad?.agents||[];
  this.screenActors=[];
  for(const agent of actors){
   if(agent.id==="scout"&&buggyDriver?.twoSeats)continue;
   if(this.monitorStory?.version===2&&this.monitorStory.stage!=="done"&&agent.id!=="player"&&agent.id!=="scout")continue;
   const base=agent.control,crewPose=onboard?shipboard.member(agent.id):null;
   if(onboard&&agent.id!=="player"&&(!crewPose||crewPose.zone!==person.zone))continue;
   const world=crewPose?shipLocalToWorld(s.x,s.z,s.yaw,crewPose.x,crewPose.z):null;
   const unit=crewPose?{...base,x:world.x,z:world.z,yaw:s.yaw+crewPose.yaw,
    moving:crewPose.moving,totalDistanceM:shipboard.elapsed*1.2,movementSpeed:()=>1.15}:base;
   const x=unit.x-this.cx,z=unit.z-this.cz;
   const elevation=crewPose?waterY+(crewPose.zone==="cabin"?.46:1.65):
    Math.max(0,patchContactHeight(this.groundPatchData,x,z,terrainSurface(this.terrain,unit.lat,unit.lon).elevationM))+.025;
   if(Math.abs(x)>radius||Math.abs(z)>radius)continue;
   const projected=projectScreen(vp,[x,elevation+(unit.jumpY||0)+1.6,z]);
   if(projected?.onScreen){
    this.screenActors.push({...projected,id:agent.id,name:agent.name});
    if(crewPose&&agent.id!=="player")
     this.screenShipCrew.push({...projected,id:agent.id,name:agent.name,type:"crew"});
   }
   if(this.squad.selected.has(agent.id))
    this.drawMesh(this.selectionRing,multiply4(vp,translate(x,elevation+(unit.jumpY||0),z)),light,1,.85);
   if(agent.id==="player")continue;
   if(!this.npcAnimators.has(agent.id))
    this.npcAnimators.set(agent.id,{animator:new SmoothAnimator(),expression:new ExpressionController()});
   const ctx=this.npcAnimators.get(agent.id);
   const model=multiply4(translate(x,elevation+(unit.jumpY||0),z),rotZ((agent.mechStagger??0)*Math.sin((agent.mechStagger??0)*19)*.22));
   const motion=crewPose?{action:crewPose.task==="rest"?"sit":"idle",progress:0}:
    this.squad.getMotion(agent);
   const monitorGuide=agent.id==="scout"&&this.monitorStory?.version===2&&this.monitorStory.stage!=="done";
    const crewModel=monitorGuide||agent.id==="scout"?"navigator":agent.id==="artisan"?"engineer":agent.id==="crew-companion"?"companion":/^crew-security(?:-[234])?$/.test(agent.id)?agent.id.slice(5):null;
   if(crewModel){
    const posed=multiply4(model,rotateY(unit.yaw||0)),attack=motion.action==="sword";
    const opts=attack?{motion:"crew_sword",gesture:{motion:"crew_sword",time:motion.progress},time:motion.progress}:{motion:unit.moving?"walk":motion.action||"idle",moving:unit.moving,time:motion.progress};
    const eyeContact=!attack&&!["mine","axe","sword","bow","sleep"].includes(motion.action)?{affinity:crewEyeAffinity(this.shipVoyage?.interior?.social?.status(crewModel)),busy:!!unit.moving||motion.action!=="idle"}:null;
    const asset=this.drawAvatarV10(monitorGuide?"monitor-ground-guide":crewModel,vp,posed,light,dt,monitorGuide?{fitOverride:this.avatarV10.navigator,motion:unit.moving?"walk":"idle",moving:!!unit.moving,lookAt:guideGaze(unit,s,unit.yaw||0),eyeContact}:{...opts,eyeContact});
    if(asset){
     if(attack&&asset!==true){
      const before=this.handEquipment[crewModel];this.handEquipment[crewModel]={right:"sword"};
      this.drawSkinnedHandEquipment(asset,crewModel,vp,posed,light,motion);
      if(before)this.handEquipment[crewModel]=before;else delete this.handEquipment[crewModel];
     }
     continue;
    }
    // Never mix the old skin into a V10 actor while its asset streams in.
    continue;
   }
   const highDetail=actors.length<=16||actors.indexOf(agent)<10||
    (this.squad.selected.size<=6&&this.squad.selected.has(agent.id));
   if(!highDetail||!this.drawFrontierAvatar(this.glbFor[agent.id],vp,model,unit,light,dt,motion,agent.id))
    this.drawArticulated(vp,model,unit,light,dt,ctx.animator,ctx.expression,
     motion,agent.id==="scout"?[.65,.86,1]:[1,.78,.65],agent.id);
  }
  if((this.xrView?.mode==="mr-rts"||this.xrView?.rtsTabletop)){
   // Readable 3-5 cm selection rings even at 1:700 tabletop scale.
   const bigRing=[12,0,0,0,0,1,0,0,0,0,12,0,0,0,0,1];
   const candidates=[{id:"player",control:s},...(this.squad?.agents||[]).filter(a=>a.id!=="player")];
   for(const a of candidates){
    const u=a.control||a;
    const here=geoOffset(s.origin.lat,s.origin.lon,u.x,u.z,this.planet.radiusM);
    const y=Math.max(0,terrainSurface(this.terrain,here.lat,here.lon).elevationM);
    this.drawMesh(this.selectionRing,multiply4(vp,multiply4(
     translate(u.x-this.cx,y+.15,u.z-this.cz),bigRing)),light,1,.98,
     this.squad?.selected.has(a.id)?[1,.86,.3]:[.3,.87,1]);
   }
  }
  if((this.xrView?.mode==="mr-rts"||this.xrView?.rtsTabletop)&&this.xrView.cursor){
   const p=this.xrView.cursor;
   const loc=geoOffset(s.origin.lat,s.origin.lon,p.x,p.z,this.planet.radiusM);
   const y=Math.max(0,terrainSurface(this.terrain,loc.lat,loc.lon).elevationM);
   const cursorScale=[17,0,0,0,0,1,0,0,0,0,17,0,0,0,0,1];
   this.drawMesh(this.selectionRing,multiply4(vp,multiply4(
    translate(p.x-this.cx,y+.22,p.z-this.cz),cursorScale)),
    light,1,.99,[1,.58,.18]);
  }
  this.drawDesignGhost(vp,light,s,radius);
  if(camera.marker&&!this.xrView){
   const screen=projectScreen(vp,camera.actorPos);
   this.actorMarker=screen?{...screen,altitudeM:camera.heightM,label:"アバターの位置"}:null;
  }
  // Wind-driven sky volumes, behind intervening mountain peaks.
  if(!mr&&!underwater)this.renderWeatherClouds(vp,light,bank);
  const count=particleCount(climate,heightM,detail);
  if(count&&!this.xrView&&!underwater&&!room&&!cabinActive&&!this.sceneLife?.insideTentId&&!pilotEntry&&!(drivingBuggy&&!buggyDriver)){
   this.precipitationClock+=Math.max(0,Math.min(.1,dt));
   const wind=cloudWind(climate,focusGeo.lat,this.planet.timeDays);
   this.precipitation?.draw(this.program,vp,camera.eye,this.cx,this.cz,wind,this.precipitationClock,sunlight,climate,count);
  }
  gl.uniform4f?.(this.uSceneTint,1,1,1,0);
  return "ground";
 }
 destroy(){
   for(const tag of this.universeTags?.values()??[])tag.remove();
   for(const mesh of this.fleetMechs?.values()??[])mesh.destroy();
   for(const layer of this.shipFlightClouds)layer.mesh.destroy();this.shipFlightClouds=[];
   for(const cache of [this.stationGreenery,this.habitatGreenery])if(cache)for(const meshes of cache.values())for(const m of meshes)m.destroy();
   for(const ring of this.habitatRingMeshes)for(const sec of ring.greenery||[])for(const m of [...sec.far,...(sec.near||[])])m.destroy();
   for(const m of [this.bridgeSurround,this.freighterMesh,this.shipCrewWindow,this.shipCrewWindowFrame,this.personalCabinMesh,this.interiorRamp?.mesh,this.exteriorRamp?.mesh,this.shipNearTerrainPatch,this.globe,this.globeIslands,this.cloud,this.orbitDetail,this.patch,this.ownerRoadMesh,this.distantLandscape,this.lakeWater,this.riverWater,this.oceanWave,this.groundClouds,...this.trees,...this.meadow,...this.settlement,...this.settlementDecor,...this.residentMeshes,...this.townRoomMeshes.values(),...this.trainRoomMeshes.values(),this.townIndoorAvatarMesh,this.railwayStationMesh,this.railwayConcourseMesh,this.railwayJailMesh,this.custodyFacilityMesh,this.custodyRailMesh,this.custodyDoorMesh,this.harborMesh,this.passengerSteamerMesh,this.ferryCabinMesh,this.railGuardMesh,...Object.values(this.lawPostMeshes),...Object.values(this.lawGuardMeshes).flatMap(x=>[...x.calm,...x.fighting]),this.railwayTrainMesh,this.railWheelSpokes,this.railConnectingRod,this.railSmokePuff,this.stationTrackMesh,this.stationFenceMesh,this.railJourneyPatch,this.railJourneyHorizon,this.railJourneyTrack,this.trainWindowPatch,this.trainWindowHorizon,this.trainPersonMesh,...this.railJourneyTrees,...this.railJourneyGrass,this.selectionRing,this.vrBodySegment,this.vrTabletMesh,this.custodyStarMesh,this.practiceTargetMesh,...this.rigParts.map(x=>x.mesh),...Object.values(this.tools),this.typedArrows.iron,this.typedArrows.fire,...this.bowStrings,...Object.values(this.enemyMeshes),...Object.values(this.animatedEnemies).flatMap(parts=>Object.values(parts)),this.enemyHealthTrack,this.enemyHealthFill,...Object.values(this.buildingMeshes),...Object.values(this.ownerPrimitiveMeshes),...Object.values(this.buggyFastenerMeshes??{}),...Object.values(this.placedMeshes),...Object.values(this.roomMeshes),...Object.values(this.lifeMeshes),...Object.values(this.campMeshes),...Object.values(this.dishMeshes),...Object.values(this.fwResourceMeshes),...Object.values(this.animalMeshes),...Object.values(this.boatMeshes),...this.sailingShipMeshes,this.fishMesh,this.shipCabinShell,this.shipDoorMesh,...this.surfaceShipMeshes,this.carrierMesh,...this.stationMeshes.values(),...this.stationExteriorMeshes.values(),this.stationCityMesh,this.habitatCityMesh,...this.habitatTerraceMeshes,...this.habitatRingMeshes.flatMap(r=>[r.shell,...r.streets,...r.blocks]),...this.habitatPolarMeshes,this.habitatTramMesh,this.habitatEVMesh,this.habitatBridgeMesh,this.habitatShaftMesh,this.stationSpokesMesh,this.habitatLandscapeMesh,this.habitatWaterMesh,this.habitatWaterCageMesh,...this.habitatInnerGuides,this.habitatFishMesh,this.yardMesh,this.yardCraneMesh,this.yardShipMesh,...this.largeInteriorMeshes,this.carrierOfficerMesh,this.carrierGateMesh,this.carrierReadout?.mesh,...(this.roofShieldMeshes??[]),this.shipGearUpMesh,this.shipRadarGrid,this.shipRadarReadout,...this.shipUnifiedMeshes,this.shipPlanetSphere,...Object.values(this.shipTurretMeshes).flatMap(parts=>Object.values(parts)),this.shipStars,this.shipTerrainPatch,this.fishingRod,this.fishingFloat,this.seabedMesh,this.deepFishMesh,...Object.values(this.divingEquipmentModels),...Object.values(this.underseaModels),...this.horseTackMeshes.values(),...this.animalGrazeMeshes.values(),...this.farmMeshes.values(),...Object.values(this.glbMeshes).flat()])m?.destroy();
    for(const mesh of this.designGhostMeshes?.values()||[])mesh?.destroy();this.designGhostMeshes?.clear();
    for(const entry of this.ownerCadMeshes.values())entry.mesh?.destroy();this.ownerCadMeshes.clear();
    for(const mesh of this.benchCadMeshes?.values()||[])mesh?.destroy();this.benchCadMeshes?.clear();
    for(const asset of Object.values(this.animatedGlb))asset?.destroy();
   this.watchCase?.destroy();
   for(const mesh of this.vrWatchLabelMeshes?.values()||[])mesh.destroy();
   this.vrWatchLabelMeshes?.clear();
   this.henshinMeshes?.destroy();
   this.avatarV10Assets.destroy();
   for(const mesh of this.shipCrewFallbacks.values())mesh.destroy();
   this.shipCrewTalkMarker?.destroy();
   for(const fall of this.fallingTrees.values())fall.mesh.destroy();this.fallingTrees.clear();
   this.aerial.clear();this.water?.destroy();this.precipitation?.destroy();this.planetDetail?.destroy();this.orbitSky?.destroy();this.flybyDebris?.destroy();this.sunAtlas?.release();this.softShadowMesh?.destroy();if(this.skyProgram)this.gl.deleteProgram(this.skyProgram);
   this.gl.deleteProgram(this.program);
 }
}


