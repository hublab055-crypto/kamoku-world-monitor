import {trackPerson,wouldLoop,nearbyOre} from "./field-orders.mjs";
import {descentOpacity} from "./aerial-scene.mjs";
import {refreshSurvey,skyName} from "./surface-survey.mjs?v=wilds1";
import {habitatAt} from "./surface-ecology.mjs";
import {deckFlight,recoverFlight,securitySeal} from "./landing-m01.mjs?v=manta1";
import {clearSegment,pivot,riser} from "./hull-clearance.mjs";
import {finishPass,repairSeconds,finishSteps,repairPose} from "./generator-core.mjs";
import {MACHINES as coreStations} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {buildEmergencyClearance,applyEmergencyClearance} from "./emergency-clearance.mjs?v=continuous-fall-2";
import {recordSkid,inspectionStep} from "./landing-inspection.mjs?v=manta1";
import {flightNoise,glideStep,glideLine,advanceOpening,aperture,blackout,dialogue,newOpening,openingSystems,orders,orderWindow,placeBedside} from "./monitor-opening.mjs?v=nav5";
import {scheduledStarwayContacts} from "./starway-traffic.mjs?v=20261231-orbital-nav";
import {facilityDistance,facilitySiteClear,groundFacilities} from "./starway-facility-scene.mjs?v=20261231-physical";
import {industryActive} from "./starway-industries.mjs?v=20261231-physical";
import {AdaptiveAudio,assessThreat} from "./adaptive-audio.mjs?v=m01-fall3";
import {SpaceEffects,defaultSpaceMode,vesselThrust} from "./space-effects.mjs?v=20261231-lucas";
import {installStarwayUI} from "./starway-ui.mjs?v=20261231-orbital-nav";
import {COMPANY_TICK_SECONDS,starwayOrbitalContacts} from "./starway-company.mjs?v=20261231-orbital-nav";
import {ENTERPRISE_PERIOD_SECONDS} from "./station-enterprises.mjs?v=20261231-starway-business";
import {shieldHit} from "./mech-shield.mjs?v=ops1";
import {launchIncomingMechMissile,stepMechDefense} from "./mech-defense.mjs?v=m02-2";
import {mechLockedContact,mechSalvoTargets,mechRadarTargets} from "./mech-mission.mjs?v=m02-1-ops1";
import {collectMechGroundContacts,mechConquestRetain,MECH_ENGAGEMENT_HEIGHT} from "./mech-ground-combat.mjs?v=20261228-mech-combat-fix";
import {launchMechShot,advanceMechShots} from "./mech-projectiles.mjs?v=m01-water7";
import {CABIN_OUTFITS,CABIN_GEAR,applyCabinLife} from "./ship-cabin-life.mjs?v=orbit367";
import {frameLabel} from "./m02.mjs?v=m02-1-ops1";
import {mechTarget,mechCanUse} from "./crew-mech.mjs?v=mech-shield1-ops1";
import {dockPortId,dockPortName} from "./space-station.mjs?v=20261231-orbital-nav";
import {installOfficerCommandDialog,canOpenOfficerCommand,assignOfficerCompanion,officerCargoGateAvailable} from "./officer-command-ui.mjs?v=20261224-officer-rts";
import {segmentContact} from "./deck-targeting.mjs?v=20261224-deck-sight";
import {flightPoint,groundFlightEnd} from "./turret-flight.mjs?v=manta1";
import {playerPortableZone,playerPortableTargets} from "./player-portable.mjs?v=20261231-personal-combat";
import {portableViewContact} from "./portable-view-aim.mjs?v=20261226-aim";
import {installPlayerPortableUI} from "./player-portable-ui.mjs?v=20261231-personal-combat";
import {pickArmoryDisplay} from "./armory-display.mjs?v=20261225-rack-select";
import {PORTABLE_GEAR,encounterAltitude,SecurityArmory} from "./surface-security.mjs?v=20261231-personal-combat";
import {appearanceLabel} from "./gear-appearance.mjs?v=20261231-personal-combat";
import {SECURITY_IDS,securityMount} from "./ship-security.mjs?v=20261231-deck-training";
import {CrewSortie} from "./crew-sortie.mjs?v=20270101-bridge-five";
import {collides,workshopObstacles,vehicleVisual} from "./vehicle-fleet.mjs?v=mech-shield1-ops1";
import {PLANTS,plantSpec,planetHasFlora} from "./plant-catalog.mjs?v=ecology1";
import {planWorldScenery} from "./world-scenery.mjs?v=ecology1";
import {shipStatusText} from "./ship-first-officer.mjs?v=20270101-departure-rescue";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {ExcavationLedger,excavationCounts,reachableNode,cargoMass} from "./excavator-work.mjs";
import {installDeckOperationsUI} from "./ship-deck-operations-ui.mjs?v=20261231-m01-utility";
import {INNER_HATCH_Z,stationNear,roofAirlockNear} from "./ship-deck-operations.mjs?v=20261231-m01-utility";
import {CrewMining,advanceGroundCrew,crewGroundFireReady,atDutyStation} from "./crew-duty.mjs?v=20270101-bridge-five";
import {stepSurfaceDrive as crewSurfaceStep,shipFrame as crewShipFrame,surfaceHullBlocked as crewHullBlocked,surfaceHeight as crewSurfaceHeight,surfacePoseSnapshot as crewSurfaceSnapshot} from "./buggy-surface-drive.mjs?v=20270101-bridge-five";
import {SpaceCombat} from "./space-combat.mjs?v=manta1";
import {aimTurret} from "./ship-turrets.mjs?v=20270101-bridge-five";
import {CAPTURE_RADIUS,TAX_RADIUS} from "./conquest-system.mjs?v=20261228-mech-flight";
import {installConquestUI} from "./conquest-ui.mjs?v=20261219-conquest";
import {CarrierGuild} from "./carrier-guild.mjs?v=20261228-mech-flight";
import {enterCarrierDeck,leaveCarrierDeck,portNearby,issueVisitPass,officerFor,walkCarrier} from "./carrier-port.mjs?v=20261231-orbital-nav";
import {installCarrierPortUI} from "./carrier-port-ui.mjs?v=20261231-orbital-nav";
import {pedestrianRampEntry,pedestrianRampExit,walkingShipYaw} from "./pedestrian-ship-ramp.mjs?v=20270101-bridge-five";
import {blockedByStoneWall} from "./construction-system.mjs";
import {surfaceHeight} from "./buggy-surface-drive.mjs?v=20270101-bridge-five";
import {shipGroundHeight,rampEndHeight} from "./ship-ramp-ground.mjs?v=20270101-bridge-five";
import {SHIP_NOSE,SHIP_STERN,EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {footprint as vehicleFootprint,driverSteeringInput} from "./buggy-drive.mjs?v=20270101-bridge-five";
import {installHangarBuggy,HangarBuggy} from "./hangar-buggy.mjs?v=m02-2-flight11-mech-shield1-cosmos13-ops1";
import {ShipSocialVoice} from "./ship-social-voice.mjs?v=viseme5";
import {HenshinRuntime} from "./henshin-runtime.mjs?v=20261121-native";
import {HenshinAudio} from "./henshin-audio.mjs?v=20261121-native";
import {installHenshinUI} from "./henshin-ui.mjs?v=20261121-native";
import {AVATAR_V10_STORAGE,normalizeAvatarRoster} from "./avatar-v10.mjs?v=trio23-rin24-rin41c-points3";
import {AVATAR_GESTURES,CREW_ACTS,actingSpec} from "./avatar-acting.mjs?v=portrait20";
import {AVATAR_DAILY_ACTIONS} from "./avatar-daily-actions.mjs?v=20261118-extended-motion";
import {installAvatarV10Editor} from "./avatar-v10-ui.mjs?v=m02-2-rin41c-points3";
import {shipEncounterPosition,shipContactDistance,shipContactPosition,shipPointToEncounter} from "./space-combat.mjs?v=manta1";
import {installShipPilotPanel} from "./ship-pilot-panel.mjs?v=20270101-bridge-five";
import {installMobileStarshipHUD} from "./mobile-starship-hud.mjs?v=20261219-carrier-port";
import {installMobilePlayUI} from "./mobile-play-ui.mjs?v=m01-shot4";
import {Multiverse} from "../core.mjs";
import {Planet} from "../planet/planet-core.mjs";
import {SolarSystem,BODIES,STAR_SYSTEMS,systemIdFor,bodyById,createCelestialPlanet,applyCelestialClimate} from "./solar-system.mjs?v=ecology1";
import {adjustDryWorld} from "./solar-terrain.mjs?v=1";
import {freshCelestialSave,carryCelestialInventory} from "./solar-transition.mjs?v=20261128-cad-carry";
import {installSolarSystemUI} from "./solar-system-ui.mjs?v=20261231-physical";
import {ShipJourney} from "./ship-journey.mjs?v=acting19";
import {SHIP_CREW,SHIP_STATIONS,PILOT_ACCESS_Z} from "./ship-interior.mjs?v=acting19";
import {SurfaceStarship} from "./surface-starship.mjs?v=20270101-bridge-five";
import {findStarshipPad,evaluateStarshipPad} from "./surface-starship-landing.mjs?v=20261222-walk-clearance";
import {prepareShipArrivalTerrain} from "./ship-arrival-terrain.mjs?v=approach2";
import {installSurfaceStarshipUI} from "./surface-starship-ui.mjs?v=20261116-crew-recall-v1";
import {installShipInteractionUI} from "./ship-interaction-ui.mjs?v=cabinStudio1";
import {installSpaceFlightUI} from "./space-flight-ui.mjs?v=mobile8";
import {installSpaceCombatUI} from "./space-combat-ui.mjs?v=20270101-bridge-five";
import {xrRayPointDistance,exteriorHatchWorldPoint} from "./ship-control-hit.mjs?v=20270101-bridge-five";
import {installCelestialSkyViewport} from "./celestial-sky-viewport.mjs?v=20261112-warp";
import {Terrain} from "../planet/terrain-engine.mjs?v=ecology1";
import {Weather} from "../planet/weather-engine.mjs?v=ecology1";
import {ExplorerController} from "./controller.mjs?v=ecology1";
import {findLand,terrainSurface,geoLocal} from "./geo.mjs?v=ecology1";
import {ExplorerRenderer} from "./render.mjs?v=m02-2-animals9-rin41c-points3-flight11-mech-shield1-fleet12-cosmos13-ops1";
import {bearingTo,cabinPath} from "./monitor-tutorial.mjs?v=20261230-guide";
import {guideNear,stepCabinGuide,guideArrow} from "./monitor-guide.mjs?v=20261231-polish";
import {RESCUE_STAGES,COMMS,RESCUE_WAVES,prepareRescueWave,waveTargets,rescueState,advanceRescueWave,recordRetreat,acceptStarway,RESCUE_M01,isRescueM01} from "./monitor-episode.mjs?v=20270101-departure-rescue";
import {beginSpokeLift,spokeLiftPose,finishSpokeLift} from "./station-spokes.mjs";
import {STORY_SMELTER,incidentReport,inspectionGoal,boardingGoal,STORY_STAGES,STORY_ORE_ID,STORY_ORE_COUNT,STORY_BAR_ID,STORY_PORT,STORY_COMPANY,monitorPortRoute,newStory,isStoryStage,storyAdvance,countOre,loadStoryOre,timedStage,prepareStoryTurning,storyTurningStep} from "./monitor-story.mjs?v=core18";
import {requestCarrierDocking} from "./carrier-docking.mjs?v=20261231-orbital-nav";
import {deckTransition} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {newCustodyCell,walkCustodyCell} from "./custody-cell.mjs?v=0.9w-lockup-walk";
import {newCustodyFacility,walkCustodyFacility,advanceCustodyFacility,custodyFacilitySnapshot,custodyFacilityInteract} from "./custody-facility.mjs?v=0.9z-atrium-building";
import {newCustodyBarClimb,grabCustodyBar,releaseCustodyBar,releaseAllCustodyBars,pullCustodyBars,settleCustodyBarClimb,custodyClimbHeld,braceCustodyFoot,beginCustodyLedgeMantle,stepOffCustodyLedge,BAR_FLOOR_Y} from "./custody-bar-climb.mjs?v=0.9zb-foothold-mantle";
import {Actions} from "./actions.mjs?v=0.8e-saw";
import {gatherTool} from "./mech-gather.mjs";
import {ResourceHarvest} from "./resource-harvest.mjs?v=ecology1";
import {MINING_REACH_M,miningDistance,selectMiningTarget,miningYaw} from "./surface-mining.mjs?v=20261220";
import {ConstructionSystem,FACILITIES} from "./construction-system.mjs?v=0.8h-church";
import {ConstructionPlacement} from "./construction-ui.mjs";
import {Earthworks} from "./earthworks.mjs";
import {OwnerWorld} from "./owner-world.mjs?v=20261126-design";
import {TerritoryEconomy} from "./territory-economy.mjs?v=0.9o-public-bonds";
import {FactionStrategy} from "./faction-strategy.mjs?v=0.9g-strategy";
import {installStrategyUI} from "./faction-strategy-ui.mjs?v=0.9g-strategy";
import {installTerritoryUI} from "./territory-ui.mjs?v=0.9o-public-bonds";
import {installOwnerEditor} from "./owner-editor-ui.mjs?v=0.9c-asset-v2";
import {installShipModelingBench} from "./ship-modeling-bench-ui.mjs?v=20270101-bridge-five";
import {installDesignStudio} from "./design-studio-ui.mjs?v=20261127-carry";
import {installAssetStudio} from "./asset-studio-ui.mjs?v=0.9c-asset-v2";
import {BattleTest} from "./battle-test.mjs?v=20261228-mech-aerospace";
import {installWorldFeedbackUI} from "./world-feedback-ui.mjs?v=0.9g-guards";
import {joystickMovement,portJoystickMovement} from "./stick-input.mjs?v=20261227-city-expansion";
import {screenStickFacing,screenHeadingForStick,keepStickCameraHeading} from "./screen-stick-motion.mjs?v=0.9ba";
import {HutAccess,HUT} from "./buildings.mjs";
import {BOOK_MAP,BookCollection,pagesForBook} from "./books.mjs";
import {Lifestyle} from "./lifestyle.mjs?v=0.8e-chest-mass";
import {advanceVitals,eatVitals,healVitals,restVitals,normalizeVitals} from "./character-vitals.mjs?v=0.8h-satiety-rest-r2";
import {installLifestyleUI} from "./lifestyle-ui.mjs";
import {createAppearance,restoreAppearance,withOutfit,withAppearanceSlot,OUTFITS} from "./wardrobe.mjs";
import {ExpressionController,EXPRESSIONS} from "./expression.mjs";
import {CameraController,CAMERA_MODES} from "./camera-controller.mjs";
import {SquadEngine,RULE_METRICS,RULE_OPERATORS,RULE_ACTIONS} from "./squad.mjs?v=continuous-fall-2";
import {installGroupUI} from "./groups-ui.mjs";
import {installFrontierInteractions} from "./frontier-interaction-ui.mjs?v=20261220-surface-mining";
import {bindViewportGestures} from "./viewport-gestures.mjs?v=0.8j-map-gesture-r2";
import {installMapDirectoryUI} from "./map-directory-ui.mjs?v=field-orders1";
import {settlementDestinations,destinationById,DESTINATIONS} from "./settlements.mjs?v=ecology1";
import {installSettlementTravelUI} from "./settlement-travel-ui.mjs?v=0.8r-towns";
import {installOrbitalCitiesUI} from "./orbital-cities-ui.mjs?v=0.8u-city-globe";
import {TOWN_WARES,TownLife} from "./town-life.mjs?v=20261219-conquest";
import {installTownInteractionUI} from "./town-interaction-ui.mjs?v=20261219-conquest";
import {absoluteMinutes,RailwaySystem,stationById,nextDepartures,formatClock} from "./railway.mjs?v=0.8z-crossing";
import {railwayJourneyPose,railwayNetworkDistanceKm} from "./railway-world.mjs?v=0.8x-rail-safety";
import {installRailwayUI} from "./railway-ui.mjs?v=0.8y-station";
import {RailwaySecurity,RAIL_BAIL_FINE,railwaySafeExit} from "./railway-security.mjs?v=0.9g-rail-law";
import {chooseSettlementSpawn} from "./settlement-spawn.mjs?v=0.8z-safe-spawn";
import {gameDaysForRealSeconds,normalizeTimeScale,DEFAULT_TIME_SCALE} from "./game-time.mjs?v=0.8x-real-time";
import {descentVisuals,ORBIT_GROUND_CUTOFF_M} from "./descent-visuals.mjs";
import {ArrowProjectiles,ARROW_RECOVERY_SECONDS} from "./arrow-projectiles.mjs?v=0.8k-arrow-ttl";
import {chooseWorkPoint} from "./terrain-collision.mjs";
import {FaunaWorld} from "./fauna.mjs?v=ecology1";
import {installFaunaUI} from "./fauna-ui.mjs?v=ecology1";
import {AgricultureWorld} from "./agriculture.mjs?v=0.8g-farming";
import {installAgricultureUI} from "./agriculture-ui.mjs?v=0.8g-panel";
import {MarineWorld,BOATS,resolveLanding} from "./marine.mjs?v=20261122-wristwatch";
import {SWIM_STYLES,DIVE_GEAR,SEA_SITE_TYPES,oceanFloorDepth,waterSurfaceHeight} from "./ocean-exploration.mjs?v=m01-water7";
import {shipLocalToWorld,shipWorldToLocal,SHIP_HELM} from "./shipboard.mjs?v=0.8n-crew-walking";
import {FISH_CATALOG} from "./ship-life.mjs?v=0.8p-cast-reel";
import {mapToWorld,routePreview} from "./map-navigation.mjs?v=0.8q-map-goal";
import {installRouteMapUI} from "./map-route-ui.mjs?v=0.8q-chart";
import {writeSlot,readSlot,eraseSlot,slotIndex} from "./save-slots.mjs?v=0.8y-slots";
import {createPortableSave,parsePortableSave,MAX_PORTABLE_SAVE_BYTES,VR_WEARABLE_SAVE_KEY} from "./portable-save.mjs?v=0.9u";
import {VoyageLog,seaDistance} from "./circumnavigation.mjs";
import {createScenario,INTRO_QUESTS} from "./scenario-engine.mjs?v=1";
import {FamilyLife} from "./family-life.mjs?v=20261117-oasis-mod-bridge";
import {installFamilyLifeUI} from "./family-life-ui.mjs?v=20261231-polish";
import {PassengerFerry,ferryLocation,ferryDepartures,ferryDockArrival} from "./passenger-ferry.mjs?v=0.8y-ferry";
import {WHARVES} from "./harbor-geometry.mjs?v=0.8y-harbor";
import {LawSystem,GUARD_POSTS} from "./law-system.mjs?v=0.9l-release-wanted";
import {installLawUI} from "./law-ui.mjs?v=0.9h-dialogue";
import {installXRUI} from "./xr-ui.mjs?v=20270101-eye-contact";
import {applyShipVRWalk} from "./ship-vr-walk.mjs?v=20270101-bridge-five";
import {FW_WEIGHTS} from "./frontier-bridge.mjs";
import {vrLoadSpeedFactor,vrCanCarry} from "./xr-backpack.mjs?v=0.9t-bag";
import {installMediaUI} from "./media-ui.mjs?v=20270101-bridge-five";
import {installWorldTablet} from "./world-tablet.mjs?v=20261119-wall-player";
import {WristWatchTime} from "./wrist-watch-time.mjs?v=orbit367";
import {installWristWatchUI} from "./wrist-watch-ui.mjs?v=orbitHD";
import {sweptWeaponContacts,contactDamage} from "./melee-contact.mjs?v=0.9e-guard";

const $=id=>document.getElementById(id);
const SAVE_KEY="universal-engine:explorer:v0.7i";
const monitorEdition=Boolean(window.ueMonitor?.active&&window.ueMonitor?.ready);
let monitorLesson=null,monitorRuntime=null;
const monitorInitialSave=monitorEdition&&new URLSearchParams(location.search).get("start")!=="new"
 ? window.ueMonitor.readSave(localStorage):null;
const FOG_MODE_KEY="universal-engine:explorer:fog:v1";
const PRE_FRONTIER_SAVE_KEY="universal-engine:explorer:v0.7g";
const V07D_SAVE_KEY="universal-engine:explorer:v0.7d";
const LIFE_JOURNAL_KEY="universal-engine:explorer:life:v1";
const WORLD_JOURNAL_KEY="universal-engine:explorer:earthworks:v0.8a";
const STRUCTURES_JOURNAL_KEY="universal-engine:explorer:construction:v0.8e";
const OWNER_JOURNAL_KEY="universal-engine:explorer:owner:v0.8w";
const FAUNA_JOURNAL_KEY="universal-engine:explorer:fauna:v0.8f";
const FARM_JOURNAL_KEY="universal-engine:explorer:agriculture:v0.8g";
const MARINE_JOURNAL_KEY="universal-engine:explorer:marine:v0.8g";
const FERRY_JOURNAL_KEY="universal-engine:explorer:ferry:v0.8y";
const TOWN_JOURNAL_KEY="universal-engine:explorer:town:v0.8s";
const RAILWAY_JOURNAL_KEY="universal-engine:explorer:railway:v0.8t";
const RAILWAY_SECURITY_JOURNAL_KEY="universal-engine:explorer:railway-security:v0.8x";
const CUSTODY_FACILITY_JOURNAL_KEY="universal-engine:explorer:custody-facility:v1";
const LAW_JOURNAL_KEY="universal-engine:explorer:law:v0.9d";
const TERRITORY_JOURNAL_KEY="universal-engine:explorer:territory:v0.9f";
const FACTION_JOURNAL_KEY="universal-engine:explorer:factions:v0.9g";
const TIME_SCALE_KEY="universal-engine:explorer:time-scale:v0.8x";
const V07C_SAVE_KEY="universal-engine:explorer:v0.7c";
const V07B_SAVE_KEY="universal-engine:explorer:v0.7b";
const PREVIOUS_SAVE_KEY="universal-engine:explorer:v0.7a";
const LEGACY_SAVE_KEY="universal-engine:explorer:v1";
let planet,terrain,weather,controller,renderer,universe,simWorld,actions,squad,access,battle,projectiles,harvest,earthworks,constructions;
let mobileUI=null,pilotPanel=null,mobileStarshipHUD=null;
const crewMining=new CrewMining(),crewSortie=new CrewSortie();let sortieNodes=null,sortiePreferred=null;let groundCrewFollow=false,crewPanel=null,playerPortableUI=null;
let excavation=new ExcavationLedger(),excavationApplied={};
let carrierGuild=new CarrierGuild(),carrierPortUI=null,starwayUI=null,conquestUI=null,conquestDirty=false,lastConquestSave=0,lastYardRetry=0;
let deckOperationsUI=null,parkedCombat=null,parkedCombatShip=null;
let solarSystem=null,solarUI=null,voyage=null,voyageUI=null,celestialSky=null,surfaceShip=null,surfaceShipUI=null,shipInteractionUI=null,shipArrivalPreview=null,shipCombatUI=null;
let xrUI=null,mediaUI=null,footVoyage=null,wristTime=null,wristUI=null,crewVoice=null;
const henshinAudio=new HenshinAudio({notify:message=>log(message)});
const henshin=new HenshinRuntime({notify:message=>log(message),onAction:event=>{
 henshinAudio.play(henshin.project,event.action);
 if(typeof CustomEvent!=="undefined")window.dispatchEvent(new CustomEvent("henshin:action",{detail:event}));
}});
let henshinUI=null;
let pocketCrew=true;
try{pocketCrew=localStorage.getItem("ue.crew.style")!=="detail";}catch{}
function warmCrew(){
 renderer.pocketCrew=pocketCrew;
 for(const [id,fit] of Object.entries(avatarV10)){
  if(id==="player"||!pocketCrew)renderer.avatarV10Assets.prefetch(fit.model);
 }
}
let avatarV10=normalizeAvatarRoster(),avatarEditor=null,crewTestState=null;
const avatarDailyState={action:null,elapsed:0,hand:"right"};
function loadAvatarV10(){
 try{return JSON.parse(localStorage.getItem(AVATAR_V10_STORAGE)||"null");}
 catch(_){return null;}
}
function applyAvatarV10(next){
 avatarV10=normalizeAvatarRoster(next);
 if(renderer){
  renderer.avatarV10=avatarV10;
  warmCrew();
 }
}
function crewAvatarReady({id}){
 if(renderer?.pocketCrew&&!xrUI?.active&&SHIP_CREW.some(member=>member.id===id))return true;
 // A static fallback cannot play the greeting. Wait for a rig before starting its clock.
 const model=avatarV10[id]?.model;
 return Boolean(model&&renderer?.avatarV10Assets.get(model));
}
function saveAvatarV10(next){
 try{localStorage.setItem(AVATAR_V10_STORAGE,JSON.stringify(next));return true;}
 catch(_){return false;}
}
let hangarBuggy=null;
let ownerWorld=null,ownerUI=null,assetStudio=null,designStudio=null,shipModeling=null,ferry=null;
let constructionUI=null,fauna=null,faunaUI=null,farm=null,farmUI=null,mapDirectoryUI=null,routeMapUI=null,settlementTravelUI=null,railwayUI=null,settlementLocations=null,activeSettlementId="pioneer",vitalsSaveElapsed=0,marine=null,railway=null,railwaySecurity=null;
let books=new BookCollection(),activeBookId=null,life=new Lifestyle(),lifeUI=null;
let townLife=new TownLife(),townUI=null,law=new LawSystem(),lawUI=null;
let lastGuardStrike=null;
let custodyFacility=null;
let custodyClimb=newCustodyBarClimb();
let custodyConversation=false;
let territoryEconomy=null,territoryUI=null,factionStrategy=null,factionUI=null;
function loadTerritoryJournal(){
 try{return JSON.parse(localStorage.getItem(TERRITORY_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function saveTerritoryJournal(){
 try{if(territoryEconomy)localStorage.setItem(TERRITORY_JOURNAL_KEY,JSON.stringify(territoryEconomy.snapshot()));}
 catch(_){log("領地台帳の自動保存に失敗しました");}
}
function loadFactionJournal(){
 try{return JSON.parse(localStorage.getItem(FACTION_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function saveFactionJournal(){
 try{if(factionStrategy)localStorage.setItem(FACTION_JOURNAL_KEY,JSON.stringify(factionStrategy.snapshot()));}
 catch(_){log("国家外交・軍事データを保存できませんでした");}
}
function saveLawJournal(){try{localStorage.setItem(LAW_JOURNAL_KEY,JSON.stringify(law.snapshot()));}catch(_){log("治安・継承データを保存できませんでした");}lawUI?.refresh();}
function loadLawJournal(){try{return JSON.parse(localStorage.getItem(LAW_JOURNAL_KEY)||"null");}catch(_){return null;}}
function saveRailwayJournal(){
 try{if(railway)localStorage.setItem(RAILWAY_JOURNAL_KEY,JSON.stringify(railway.snapshot()));}
 catch(_){log("鉄道の乗車記録を保存できませんでした");}
}
function loadRailwayJournal(){
 try{return JSON.parse(localStorage.getItem(RAILWAY_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function saveCustodyFacilityJournal(){try{if(custodyFacility)localStorage.setItem(CUSTODY_FACILITY_JOURNAL_KEY,JSON.stringify(custodyFacilitySnapshot(custodyFacility)));}catch(_){}}
function loadCustodyFacilityJournal(){try{return JSON.parse(localStorage.getItem(CUSTODY_FACILITY_JOURNAL_KEY)||"null");}catch(_){return null;}}
function saveRailwaySecurityJournal(){
 try{if(railwaySecurity)localStorage.setItem(RAILWAY_SECURITY_JOURNAL_KEY,JSON.stringify(railwaySecurity.snapshot()));}
 catch(_){log("鉄道保安の記録を保存できませんでした");}
}
function loadRailwaySecurityJournal(){
 try{return JSON.parse(localStorage.getItem(RAILWAY_SECURITY_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function saveTownJournal(){
 try{localStorage.setItem(TOWN_JOURNAL_KEY,JSON.stringify(townLife.snapshot()));}
 catch(_){log("街の記録の保存に失敗しました");}
}
function loadTownJournal(){
 try{return JSON.parse(localStorage.getItem(TOWN_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function saveMarineJournal(){
 try{if(marine)localStorage.setItem(MARINE_JOURNAL_KEY,JSON.stringify(marine.snapshot()));}
 catch(_){log("船の保存に失敗しました");}
}
function saveFerryJournal(){
 try{if(ferry)localStorage.setItem(FERRY_JOURNAL_KEY,JSON.stringify(ferry.snapshot()));}
 catch(_){log("旅客船の運航記録を保存できませんでした");}
}
function loadFerryJournal(){
 try{return JSON.parse(localStorage.getItem(FERRY_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function loadMarineJournal(){
 try{return JSON.parse(localStorage.getItem(MARINE_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function loadLifeJournal(){
 try{return JSON.parse(localStorage.getItem(LIFE_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function writeLifeJournal(){localStorage.setItem(LIFE_JOURNAL_KEY,JSON.stringify({life:life.snapshot(),resources:actions.resources,vitals:squad?.frontier?.people||null,playerHp:battle?.playerHp??100,excavationApplied}));}
function saveLifeJournal(){
 try{writeLifeJournal();}
 catch(_){log("生活データの自動保存に失敗しました。");}
}
const BOOK_JOURNAL_KEY="universal-engine:explorer:reading:v1";
function loadBookJournal(){
 try{return JSON.parse(localStorage.getItem(BOOK_JOURNAL_KEY)||"null");}
 catch(_){return null;}
}
function saveBookJournal(){
 try{localStorage.setItem(BOOK_JOURNAL_KEY,JSON.stringify(books.snapshot()));}
 catch(_){log("しおりの自動保存ができません。ゲーム全体の保存をお試しください。");}
}
function loadWorldJournal(){
 try{return JSON.parse(localStorage.getItem(WORLD_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function writeWorldJournal(){localStorage.setItem(WORLD_JOURNAL_KEY,JSON.stringify({resources:harvest.snapshot(),earthworks:earthworks.snapshot(),excavation:excavation.snapshot()}));}
function saveWorldJournal(){
 try{writeWorldJournal();}
 catch(_){log("環境の自動保存ができません。ゲームの保存をお試しください。");}
}
function saveOwnerJournal(){
 try{if(ownerWorld)localStorage.setItem(OWNER_JOURNAL_KEY,JSON.stringify(ownerWorld.snapshot()));}
 catch(_){log("オーナー編集の自動保存に失敗しました");}
}
function loadOwnerJournal(){try{return JSON.parse(localStorage.getItem(OWNER_JOURNAL_KEY)||"null");}catch(_){return null;}}
function emitHarvestEffect(node,result,agent=null){
 if(result.stage==="felled")renderer?.beginTreeFall(node);
 const isRock=node.kind==="stone";
 worldUI?.float({kind:result.stage==="collected"?"gain":"damage",
  text:result.stage==="collected"?(isRock?"🪨":"🪵")+" +"+Object.values(result.drops||{}).reduce((a,b)=>a+b,0):
   result.stage==="felled"?"🌲 倒木":result.stage==="broken"?"💥 砕石":(isRock?"⛏️ −1":"🪓 −1"),
  actorId:agent?.id||"player",duration:1.1});
 const host=document.getElementById("harvest-fx-layer");
 const screen=renderer?.screenResources?.find(n=>n.id===node.id);
 if(!host||!screen?.onScreen)return;
 for(let i=0;i<7;i++){
  const el=document.createElement("span");el.className="harvest-spark"+(isRock?" rock":" wood");
  el.style.left=(screen.u*100)+"%";el.style.top=(screen.v*100)+"%";
  el.style.setProperty("--dx",((i%4-1.5)*15)+"px");
  el.style.setProperty("--dy",(-18-Math.floor(i/4)*22)+"px");
  host.append(el);setTimeout(()=>el.remove(),700);
 }
}
// All tax and capture locations are resolved from the planet's real coordinates.
function conquestPoints(body=solarSystem?.currentId,at=controller){
 if(!body||!terrain||!at||!planet)return [];
 return (settlementLocations||=settlementDestinations(terrain)).map(p=>({...p,
  owner:carrierGuild.conquest.owner(body,p.id),distance:seaDistance({lat:at.lat,lon:at.lon},p,planet.radiusM)})).sort((a,b)=>a.distance-b.distance);
}
function conquestRegion(at=controller){
 if(!planet||!at||!(Number.isFinite(at.lat)&&Number.isFinite(at.lon)))return null;
 const p=conquestPoints(solarSystem.currentId,at)[0];return p?.distance<=TAX_RADIUS?p:null;
}
function conquestGround(){return Boolean(!voyage?.active&&controller?.nearGround&&controller.travelMode==="walk"&&!law?.custody&&!law?.pendingDeath&&!law?.gameOver&&!railwaySecurity?.jailed&&!railway?.boarded&&!ferry?.boarded&&!marine?.boarded&&!townLife?.inside);}
function conquestContext(){
 const aboard=voyage?.active&&voyage.isGrounded?.()&&!voyage.isCarrierDocked?.()&&surfaceShip?.present(solarSystem.currentId);
 const mech=activeMechPose(),mechGround=!!mech&&mech.lift<=MECH_ENGAGEMENT_HEIGHT&&!voyage?.active&&!law?.custody&&!law?.pendingDeath&&!law?.gameOver;
 const ground=conquestGround()||!!aboard||mechGround,points=ground?conquestPoints(solarSystem.currentId,aboard?surfaceShip:controller):[];
 return {ground,body:solarSystem?.currentId,points,nearest:points[0]};
}
function taxMiningDrops(result,node,actor="player"){
 if(!result?.ok||node?.kind!=="stone"||!result.drops)return result;
 const at=controller.locationAt(node.x,node.z),p=conquestRegion(at);if(!p)return result;
 const taxed=carrierGuild.conquest.taxMining(solarSystem.currentId,p.id,result.drops,actor);
 conquestDirty=true;
 if(Object.keys(taxed.duty).length)log("⚑ 採掘税："+Object.entries(taxed.duty).map(([k,v])=>(resourceNames[k]||k)+" "+v).join(" / "));
 return {...result,drops:taxed.net};
}
function quoteConquestTrade(gross,unit){
 if(!controller||!planet)return null;
 // An on-planet parked ship is part of the surrounding tax jurisdiction.
 let at=controller;
 if(voyage?.active){if(!voyage.isGrounded()||!surfaceShip?.present(solarSystem.currentId))return null;at=surfaceShip;}
 else if(!controller.nearGround||marine?.boarded||railway?.boarded||ferry?.boarded)return null;
 const point=conquestRegion(at);return point?carrierGuild.conquest.quote(solarSystem.currentId,point.id,"trade",gross,unit,"player"):null;
}
function commitConquestTrade(q){if(q){carrierGuild.conquest.commit(q);conquestDirty=true;}}
function conquestPayroll(){
 if(!planet||!shipModeling?.buggyLedger)return;
 const paid=carrierGuild.payroll(planet.timeDays,(key,through,rate)=>shipModeling.buggyLedger.payroll(key,through,rate));
 if(paid){log("⚑ 勢力給与 +"+paid.toLocaleString()+" UC");conquestDirty=true;}
 const day=Math.floor(planet.timeDays);
 if(day!==conquestPayroll.lastDay||conquestPayroll.lastGuild!==carrierGuild){
  conquestPayroll.lastDay=day;conquestPayroll.lastGuild=carrierGuild;
  for(const b of BODIES.filter(b=>b.landable))carrierGuild.conquest.advanceNPC(b.id,DESTINATIONS.map(d=>d.id),planet.timeDays);
  conquestDirty=true;
 }
 if(conquestDirty&&performance.now()-lastConquestSave>5000){lastConquestSave=performance.now();const r=saveCelestialVoyage();if(r.ok)conquestDirty=false;}
}
function conquestShipCombat(){
 if(voyage?.active)return shipCombatUI?.getCombat(voyage);
 if(!surfaceShip?.present(solarSystem.currentId))return null;
 if(parkedCombatShip!==surfaceShip||!parkedCombat){parkedCombatShip=surfaceShip;parkedCombat=new SpaceCombat(surfaceShip.shipSystems);}
 if(renderer){renderer.parkedShipCombat=parkedCombat;renderer.parkedShipCombatShip=surfaceShip;}
 return parkedCombat;
}
function encounterCandidates(){
 if(!surfaceShip?.present(solarSystem.currentId)||crewTestState)return [];
 return surfaceShip.surfaceEncounter.living.map(u=>({id:u.id,name:u.faction==="unknown"?"未識別勢力":u.name,faction:u.faction,hp:u.hp,relative:[u.x,encounterAltitude(u.kind),u.z]}));
}
function conquestShipTargets(){
 if(!surfaceShip?.present(solarSystem.currentId))return [];
 const patrol=surfaceShip.surfaceEncounter.living.filter(u=>u.faction==="hostile").map(u=>{
  const h=shipGroundHeight(terrain,surfaceShip,u.x,u.z);
  const collision={mech:[1.45,2.45,1.3],infantry:[.45,.93,.45],light:[1.25,1.1,1.85],armor:[1.7,1.2,2.55],drone:[.68,.35,.65],aircraft:[1.65,.50,1.5],ship:[2.75,.75,2.55]}[u.kind]||[.8,1,.8];
  const flying=encounterAltitude(u.kind)>0;
  return {id:u.id,patrol:u,hp:u.hp,faction:u.faction,radii:collision,local:[u.x,(Number.isFinite(h)?h+2:0)+encounterAltitude(u.kind)+(flying?0:collision[1]),u.z]};
 });
 const a=carrierGuild.conquest.active;
 if(!a||a.body!==solarSystem.currentId)return patrol;
 const point=conquestPoints(a.body,surfaceShip).find(p=>p.id===a.site);
 if(!point||point.distance>CAPTURE_RADIUS)return patrol;
 const ship=surfaceShip.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM);if(!ship)return patrol;
 return [...battle.enemies.filter(e=>e.hp>0&&e.conquestAssault===a.id&&a.units.some(u=>u.id===e.conquestUnit&&u.hp>0)).map(e=>{
  const pos=shipWorldToLocal(ship.x,ship.z,surfaceShip.yaw,e.x,e.z);
  let h=null;try{h=shipGroundHeight(terrain,surfaceShip,pos.x,pos.z);}catch(_){/* Terrain tiles can be temporarily unavailable. */}
  return {id:e.id,enemy:e,hp:e.hp,local:[pos.x,(Number.isFinite(h)?h+2:0)+(e.type==="mech"?2.7:1.4),pos.z]};
 }),...patrol];
}
function groundRadarCandidates(){
 if(!surfaceShip?.present(solarSystem.currentId)||!battle)return [];
 const ship=surfaceShip.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM);if(!ship)return encounterCandidates();
 return [...battle.enemies.filter(e=>e.hp>0&&(e.conquestAssault||e.type==="bandit"||["unknown","hostile","friendly","neutral"].includes(e.faction))).map(e=>{
  const p=shipWorldToLocal(ship.x,ship.z,surfaceShip.yaw,e.x,e.z);
  return {id:e.id,name:e.conquestAssault?e.name:e.faction&&e.faction!=="unknown"?e.name:"未識別勢力",faction:e.conquestAssault?"hostile":e.faction||"unknown",hp:e.hp,relative:[p.x,0,p.z]};
 }),...encounterCandidates()];
}
// Player interactions use current game state, not stale DOM or radar data.
function portablePlayerZone(){
 const v=voyage;
 const blocked=!!(crewTestState||v?.carrierDocking?.visitor||law?.custody||law?.pendingDeath||law?.gameOver||railwaySecurity?.jailed||battle?.playerHp<=0||v?.interior?.greetings?.pair||v?.interior?.greetings?.formal);
 return playerPortableZone({interior:v?.interior,shipActive:!!v?.active,grounded:!!(v?.isGrounded?.()&&!v.carrierDocking&&surfaceShip?.present(solarSystem?.currentId)),guest:!!v?.carrierDocking?.visitor,blocked,
  groundAllowed:!!(conquestGround()&&!access?.inside&&!fauna?.mount&&!hangarBuggy?.surfaceDriving&&!(controller?.jumpY>.01))});
}
function portablePlayerState(){
 const armory=surfaceShip?.securityArmory,zone=portablePlayerZone(),v=voyage;
 const canAct=zone==="combat"&&!xrUI?.active&&(wristTime?.worldDelta(1)??1)>0&&(v?.active||running)&&!(v?.active&&shipCombatUI?.getCombat(v)?.player.hp<=0);
 let targets=[];
 if(zone==="combat"&&(armory?.player.ready||armory?.left.ready)){
  const candidates=[];
  let position;
  if(v?.active){
   position=v.interior;
   for(const t of conquestShipTargets())candidates.push({...t,id:t.patrol?"patrol:"+t.id:"conquest:"+t.id,name:t.patrol?.name||t.enemy?.name,kind:t.patrol?.kind||"infantry",faction:"hostile",x:t.local[0],z:t.local[2]});
  }else{
   position=controller;
   const site=surfaceShip?.present(solarSystem?.currentId)?surfaceShip:null;
   const offset=site?.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM);
   if(offset)for(const u of site.surfaceEncounter.living){
    const p=shipLocalToWorld(offset.x,offset.z,site.yaw||0,u.x,u.z);
    candidates.push({id:"patrol:"+u.id,patrol:u,name:u.name,hp:u.hp,kind:u.kind,faction:u.faction,x:p.x,z:p.z});
   }
   const a=carrierGuild.conquest.active;
   if(a?.body===solarSystem.currentId)for(const e of battle.enemies){
    if(e.hp>0&&e.conquestAssault===a.id&&a.units.some(u=>u.id===e.conquestUnit&&u.hp>0))candidates.push({id:"conquest:"+e.id,enemy:e,name:e.name,hp:e.hp,kind:"infantry",faction:"hostile",x:e.x,z:e.z});
   }
  }
  const right=playerPortableTargets(candidates,position,armory.player.equipped),left=playerPortableTargets(candidates,position,armory.left.equipped);
  if(v?.active){for(const t of right)if(armory.player.equipped==='blade')t.compatible=false;for(const t of left)if(armory.left.equipped==='blade')t.compatible=false;}
  targets=[...new Map([...right,...left].map(t=>[String(t.id),t])).values()].map(t=>({...t,rightCompatible:!!right.find(r=>r.id===t.id&&r.compatible),leftCompatible:!!left.find(r=>r.id===t.id&&r.compatible),compatible:!!right.find(r=>r.id===t.id&&r.compatible)||!!left.find(r=>r.id===t.id&&r.compatible)}));
 }
 const viewTargetId=zone==="combat"&&(armory?.player.ready||armory?.left.ready)&&renderer?.playerPortableAimActive?portableViewContact(renderer.playerPortableScreenContacts,targets,renderer.canvas.clientWidth,renderer.canvas.clientHeight):null;
 return {zone,canAct:Boolean(canAct),player:armory?.player,left:armory?.left,shield:armory?.shield,incoming:targets.some(t=>t.patrol?.shield&&t.patrol.attackClock<=.65&&t.distance<=18),stock:armory?.stock,members:armory?.members,appearances:armory?.appearances,targets,viewTargetId};
}
function playerPortableChange(action,key){
 const armory=surfaceShip?.securityArmory;if(!armory)return {ok:false,message:"武器庫を確認してください"};
 const state=portablePlayerState(),atRack=state.zone==="rack"&&!xrUI?.active,combat=state.canAct;
 let result;
 switch(action){
  case "equip":result=armory.playerEquip(key.gear??key,{atRack,side:key.side});break;
  case "customize":result=armory.customize(key.owner,key.gear,key.style,{atRack});break;
  case "return":result=armory.playerReturn({atRack,side:key});break;
  case "recover":if(atRack){armory.shield.recover();result={ok:true,message:"シールドと戦闘状態を回復しました"};}break;
  case "guard":armory.shield.setGuard(!!key&&combat&&!armory.shield.down&&[armory.player,armory.left].some(p=>p.ready&&p.equipped==="blade"));return;
  case "ready":{
   const ok=armory.playerReady(!!key,{combat});
   if(ok&&renderer){renderer.playerPortableAimActive=!!key;renderer.playerPortablePitch=0;renderer.playerPortableScreenContacts=[];}
   return ok;
  }
  case "reload":result=armory.playerReload({combat,side:key});break;
  case "fire":{
   const id=key?.mode==="view"?state.viewTargetId:key?.id;
   const side=key?.side??"right",target=state.targets.find(t=>String(t.id)===id&&(side==="left"?t.leftCompatible:t.rightCompatible));
   result=id?armory.playerFire(target,{combat,side,damage:shipDefenseShot}):armory.playerFireEmpty({combat,side});break;
  }
 }
 if(result?.ok){
  conquestDirty=true;
  if(action==="fire"&&armory.player.equipped){
   const c=voyage?.interior?.personalCabin||surfaceShip.personalCabin;
   const wear=applyCabinLife(c.life,"wear",armory.player.equipped);
   if(wear.ok){const next={...c,life:wear.life};surfaceShip.personalCabin=next;if(voyage?.interior)voyage.interior.personalCabin=next;}
  }
 }
 return result;
}
// Practice uses the landed ship's existing fictional encounter and armory.
function enemyWaveState(){
 if(monitorEdition&&monitorLesson&&monitorLesson.stage!=="done")return {encounter:null,canStart:false,canStop:false,conflict:false};
 const v=voyage,site=surfaceShip?.present(solarSystem?.currentId)?surfaceShip:null;
 const frame=site&&controller?crewShipFrame(controller,site):null,p=activeMechPose();
 const nearby=!!site&&!crewTestState&&!v?.carrierDocking&&(v?.active?v.isGrounded?.():(conquestGround()||p&&p.lift<=MECH_ENGAGEMENT_HEIGHT)&&!access?.inside&&!fauna?.mount&&(!hangarBuggy?.surfaceDriving||!!p)&&!!frame&&Math.hypot(controller.x-frame.x,controller.z-frame.z)<650);
 const encounter=nearby?site.surfaceEncounter:null,conflict=!!carrierGuild.conquest.active;
 return {encounter,canStart:!!encounter&&!conflict&&!encounter.waveRunning&&!encounter.living.length,canStop:!!encounter?.waveRunning,conflict};
}
function advanceSurfaceSecurity(v,combat,dt){
 if(monitorEdition&&monitorLesson&&monitorLesson.stage!=="done")return;
 if(crewTestState||!surfaceShip?.present(solarSystem.currentId)||v?.carrierDocking||!(dt>0))return;
 const encounter=surfaceShip.surfaceEncounter,armory=surfaceShip.securityArmory;
 const p=activeMechPose(),frame=p&&crewShipFrame(controller,surfaceShip),target=p&&frame?{...shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z),lift:p.lift??0,hp:p.hull??200}:null;
 const personalZone=portablePlayerZone(),personalPose=personalZone==="combat"&&!p&&!armory.shield.down?(v?.active?v.interior:(()=>{const f=crewShipFrame(controller,surfaceShip);return f?shipWorldToLocal(f.x,f.z,f.yaw,controller.x,controller.z):null;})()):null;
 const event=encounter.advance(dt,{personalTarget:personalPose,onPersonalAttack:u=>{
  const response=armory.shield.hit(12,{energy:true,canGuard:[armory.player,armory.left].some(h=>h.ready&&h.equipped==="blade")});
  if(response==="reflect"){encounter.damage(u,12);log("エネルギー弾を反射");}
  else if(response==="block")log("エネルギー剣で防御");
  else if(response==="down"){armory.playerReady(false);log("戦闘不能：武器庫で回復してください");}
  conquestDirty=true;
 },mechTarget:target,onMechAttack:u=>{if(!p||!frame)return;const q=shipLocalToWorld(frame.x,frame.z,frame.yaw,u.x,u.z),h=shipGroundHeight(terrain,surfaceShip,u.x,u.z),pad=surfaceShip.padElevationM??terrainSurface(terrain,surfaceShip.lat,surfaceShip.lon).elevationM;mechEnemyAttack(p,u,[q.x,(Number.isFinite(h)?h:-2)+pad+5.7,q.z],6);},autoAllowed:!!v?.active,passable:(x,z,u)=>encounterAltitude(u.kind)>0||Number.isFinite(shipGroundHeight(terrain,surfaceShip,x,z))});
 if(event)log(event.message);
 if(event||encounter.waveRunning||encounter.living.length||!encounter.started&&encounter.auto&&v?.active)conquestDirty=true;
 if(!v?.active||!v.isGrounded())return;
 const security=v.interior.security,alert=!!combat?.groundRadar.active||encounter.waveRunning;
 const wanted=security.mode==="deploy"||security.mode==="auto"&&alert;
 const crew=v.interior.crew.filter(m=>SECURITY_IDS.includes(m.id));
 for(const m of crew){
  const home=SHIP_CREW.find(h=>h.id===m.id),nearHome=m.deck==="upper"&&!m.moving&&Math.hypot(m.x-home.x,m.z-home.z)<.55;
  if(nearHome&&!m.following&&!m.returning&&!m.securityManaged){
   if(wanted&&armory.portable){if(armory.checkout(m.id))conquestDirty=true;}
   else if(armory.putBack(m.id))conquestDirty=true;
  }
 }
 const occupied=security.occupied(v,combat?.turrets||[]);
 const contacts=new Set(combat?.groundRadar.contacts.filter(c=>c.faction==="hostile").map(c=>c.id)||[]);
 const targets=encounter.living.filter(u=>contacts.has(u.id));
 // In-game conquest enemies share the same damage and contribution ledger.
 const conquest=conquestShipTargets().filter(t=>t.enemy).map(t=>({...t,kind:"infantry",faction:"hostile"}));
 armory.advance(dt,crew.map(m=>({id:m.id,ready:occupied.has(securityMount(m.id)),onAction:target=>{const p=target.local||[target.x,0,target.z];m.yaw=Math.atan2(p[0]-m.x,p[2]-m.z);m.securityStatus=PORTABLE_GEAR[armory.members[m.id].equipped].name+" 使用中";}})),[...targets,...conquest],{enabled:wanted&&v.powerOn&&combat?.player.hp>0,damage:(target,effect)=>{
  const ok=target.enemy?shipDefenseShot(target,effect):encounter.damage(target,effect);if(ok)conquestDirty=true;return ok;
 }});
}
// Brief local game-warning tone. Browsers may require an initial user gesture.
let shipAlarmAudio=null;
const updateFlightNoise=flightNoise();
const adaptiveAudio=new AdaptiveAudio({defaultMode:defaultSpaceMode(monitorEdition)});
const spaceEffects=new SpaceEffects();
adaptiveAudio.installControls();
let audioThreat=0,audioThreatTimer=0,lastAdaptiveAlarm=-Infinity;
function updateAdaptiveMusic(dt,active){
 const v=voyage,c=v?.active?renderer?.shipCombat:parkedCombat;
 const enabled=active&&!crewTestState&&!law?.custody&&!law?.pendingDeath&&!law?.gameOver&&battle?.playerHp>0;
 audioThreatTimer-=dt;
 if(!enabled){audioThreat=0;audioThreatTimer=0;}
 else if(audioThreatTimer<=0){
  audioThreatTimer=.2;
  const space=!!(v?.active&&!v.inWarp&&!v.carrierDocking&&!v.isGrounded?.()&&["origin-orbit","parking-orbit","launch","cruise","approach","flyby","orbit"].includes(v.status)&&!c?.playerSurrendered&&(c?.elapsed??0)>=(c?.ceasefireUntil??0));
  const ground=!v?.active||v.isGrounded?.();
  const pose=ground?(activeMechPose()||controller):null;
  const nearby=pose?(battle?.enemies||[]).filter(e=>e.hp>0&&!e.surrendered&&!["friendly","neutral","unknown"].includes(e.faction)&&Math.hypot(e.x-pose.x,e.z-pose.z)<45):[];
  const district=!v?.active&&activeSettlementId?law?.district(activeSettlementId):null;
  const guards=district?.engaged&&district?.hostile?district.deployed.filter(g=>g.hp>0&&Math.hypot(g.x-controller.x,g.z-controller.z)<35):[];
  const radar=ground&&v?.active?(c?.groundRadar?.contacts||[]).filter(e=>e.hp>0&&e.faction==="hostile"):[];
  const encounter=ground?enemyWaveState().encounter:null;
  const enemies=space?(c?.combatTargets||[]).filter(e=>shipContactDistance(e,v)<650||c.locked.includes(e.id)):[];
  const shots=space&&Boolean(c?.projectiles?.some(p=>p.seconds>0&&(p.enemy||enemies.some(e=>e.id===p.id))))||nearby.some(e=>["attack","hit"].includes(e.anim));
  const previous=audioThreat;
  audioThreat=assessThreat({groundEnemies:nearby,guards,radar,wave:!!encounter?.waveRunning,spaceEnemies:enemies,shots,damaged:!!(space&&c?.player?.shieldFlash>0)});
  if(v?.active&&previous<.45&&audioThreat>=.55&&shipAlarmAudio?.currentTime-lastAdaptiveAlarm>12)playShipAlarm();
 }
 const quietIntro=monitorEdition&&["opening","reentry","crash"].includes(monitorLesson?.stage);
 adaptiveAudio.tick(dt,{threat:quietIntro?0:audioThreat,speaking:!!crewVoice?.activeSpeaker,active:enabled&&!quietIntro});
 const shipActive=!!v?.active,deck=v?.interior?.deck,grounded=!shipActive||v.isGrounded?.();
 const onboard=shipActive&&!v.carrierDocking?.visitor&&!v.interior?.mechEVA&&!["roof","roof-ramp","ramp","outside"].includes(deck)&&!(v.inChamber?.()&&v.airlock?.pressure<.05)&&!(v.roofChamber?.()&&v.roofAirlock?.pressure<.05);
 const body=bodyById((shipActive&&v.flightBodyId)||solarSystem?.currentId);
 const basePressure=Number.isFinite(body?.pressure)?body.pressure:0;
 let pressure=grounded?basePressure:0;
 if(shipActive&&["atmosphere","vtol","touchdown"].includes(v.status))pressure=basePressure*Math.exp(-Math.max(0,v.airAltitude||0)/7000);
 if(shipActive&&v.status==="ascent")pressure=basePressure*Math.max(0,1-(v.stageProgress||0));
 if(shipActive&&v.status==="entry")pressure=basePressure*Math.max(0,v.stageProgress||0);
 let distance=0;
 if(!shipActive&&controller&&surfaceShip?.present(solarSystem?.currentId)){const pos=surfaceShip.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM);distance=pos?Math.hypot(pos.x-controller.x,pos.z-controller.z):Infinity;}
 const shots=(c?.takeSoundEvents?.()||[]).map(s=>({...s,distance:s.own?distance:s.distance}));
 const descent=monitorEdition&&monitorLesson?.opening&&["opening","reentry"].includes(monitorLesson.stage);
 updateFlightNoise(shipAlarmAudio,descent&&enabled&&!document.hidden?v:null,adaptiveAudio.effectsVolume*(crewVoice?.activeSpeaker ? .55:1));
 spaceEffects.tick({mode:adaptiveAudio.spaceMode,volume:adaptiveAudio.effectsVolume,pressure,onboard,own:true,distance,thrust:vesselThrust(v),shots,active:enabled&&!document.hidden});
}
function prepareShipAlarmAudio(){
 try{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
  shipAlarmAudio??=new Audio();if(shipAlarmAudio.state==="suspended")shipAlarmAudio.resume().catch(()=>{});adaptiveAudio.prepare(shipAlarmAudio);void spaceEffects.unlock(shipAlarmAudio);
 }catch(_){/* Visual warning remains available. */}
}
document.addEventListener("pointerdown",prepareShipAlarmAudio,{passive:true});
document.addEventListener("keydown",prepareShipAlarmAudio,{passive:true});
function playShipAlarm(){
 const ctx=shipAlarmAudio;if(ctx?.state!=="running")return;
 try{const start=ctx.currentTime;lastAdaptiveAlarm=start;adaptiveAudio.duck(1.3);
  if(adaptiveAudio.alarmVolume<=0)return;
  for(let k=0;k<3;k++){const osc=ctx.createOscillator(),g=ctx.createGain(),t=start+.28*k;osc.type="triangle";osc.frequency.value=k===1?580:720;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(Math.max(.001,.09*adaptiveAudio.alarmVolume),t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.20);osc.connect(g);g.connect(ctx.destination);osc.start(t);osc.stop(t+.22);}
 }catch(_){/* Voice and visual warning remain available. */}
}
function advanceShipGroundRadar(v,combat,dt){
 const found=combat.advanceGroundRadar(dt,v,!crewTestState&&v.isGrounded?.()?groundRadarCandidates():[]);
 if(found.length){const message=combat.groundRadar.alert+"。保安班、警戒配置。";log(message);playShipAlarm();crewVoice?.sayReport(v.interior,"navigator",message);}
}
function shipDefenseShot(target,damage){
 if(target?.patrol){const ok=surfaceShip?.surfaceEncounter.damage(target.patrol,damage);if(ok)conquestDirty=true;return !!ok;}
 const a=carrierGuild.conquest.active;if(!a||!target?.enemy||target.enemy.conquestAssault!==a.id)return false;
 battle.damage(target.enemy,damage);carrierGuild.conquest.updateUnit(target.enemy.conquestUnit,target.enemy.hp,carrierGuild.data.membership);
 conquestDirty=true;return true;
}
function deckGroundSite(v=voyage){
 if(crewTestState)return null;
 if(surfaceShip?.present(solarSystem?.currentId))return surfaceShip;
 const site=v?.landingSite||v?.launchSite;
 return site&&Number.isFinite(site.lat)&&Number.isFinite(site.lon)&&(!site.bodyId||site.bodyId===solarSystem?.currentId)?site:null;
}
function deckGroundHeight(site){
 return (x,z)=>{if(!site||!terrain)return 0;const h=shipGroundHeight(terrain,site,x,z);return Number.isFinite(h)?h+2:null;};
}
function launchGroundDeckShot(combat,mount,manual=false,chosen=null,damage=25){
 return combat.launchGroundShot(mount,{contacts:conquestShipTargets(),height:deckGroundHeight(deckGroundSite()),chosen,manual,damage});
}
function advanceGroundDeckShots(combat,dt,allowDamage=true){
 if(!combat)return;
 const flights=combat.turretFlights,height=deckGroundHeight(deckGroundSite()),previous=new Set(flights.impacts.map(e=>e.id));
 const candidates=()=>allowDamage?conquestShipTargets():[];
 flights.advance("ground",dt,shot=>{
  const target=candidates().find(t=>t.id===shot.targetId);return target?shipDefenseShot(target,shot.damage):false;
 },shot=>{
  if(shot.weapon!=="missile"||!shot.guided||!shot.targetId)return;
  const target=candidates().find(t=>t.id===shot.targetId);
  if(!target){shot.guided=false;return;}
  // Continue from the current visual position, not the old launch point.
  const from=flightPoint(shot);if(!clearSegment(from,target.local)){shot.guided=false;shot.targetId=null;return;}shot.origin=from;shot.duration=Math.max(.001,shot.remaining);shot.end=[...target.local];shot.ground=false;
 },(shot,a,b)=>{
  const contact=segmentContact(a,b,candidates()),land=groundFlightEnd(a,b,height);
  if(land.ground&&(!contact||Math.hypot(...land.end.map((n,k)=>n-a[k]))<=Math.hypot(...contact.point.map((n,k)=>n-a[k]))))return {point:land.end,ground:true};
  return contact?{point:contact.point,targetId:contact.target.id}:null;
 });
 if(allowDamage&&surfaceShip?.present(solarSystem.currentId))for(const e of flights.impacts){
  if(previous.has(e.id)||e.kind!=="ground")continue;
  surfaceShip.addImpactScar(e.position,e.weapon);conquestDirty=true;
 }
}
function landedDefense(dt,combat){
 const detected=new Set(combat?.groundRadar.contacts.filter(c=>c.faction==="hostile").map(c=>c.id)||[]);
 const targets=conquestShipTargets().filter(t=>t.enemy||detected.has(t.id)),ops=combat?.deckOps;
 if(!ops||!targets.length||combat.player.hp<=0||(voyage?.active&&!voyage.powerOn))return;
 // A staffed fire-control order requires the officer to actually reach the
 // console. With crew control disabled the previous automatic defense remains.
 const staffed=voyage?.active&&voyage.interior?.duties?.fire;
 if(combat.lockSensorsReady(voyage)&&(!staffed||crewGroundFireReady(voyage))){
  const assigned=voyage?.active?voyage.interior.security.occupied(voyage,combat.turrets):null;
  if(assigned&&surfaceShip.securityArmory.portable)for(const id of SECURITY_IDS)if(surfaceShip.securityArmory.members[id].ammo>0)assigned.delete(securityMount(id));
  const aimGround=(m,p,dt)=>{
   m.lower=null;
   aimTurret(m,[p[0],p[1]-.63-riser(m),p[2]],dt);
   if(m.aligned&&(!clearSegment(pivot(m),p)||!combat.groundShotSpec(m,{chosen:{local:p}})))m.aligned=false;
  };
  const guns=voyage?.active&&voyage.interior.security.mode==="recall"?[]:ops.autoMachineGunShots(combat.turrets,targets,aimGround,assigned);
  for(const shot of [ops.autoShot(combat.turrets,targets,aimGround),...guns]){
   if(shot)launchGroundDeckShot(combat,shot.mount,false,shot.target,shot.damage);
  }
 }
 if(ops.attackCooldown<=0&&(targets.some(t=>t.enemy&&!(t.enemy.mechStagger>0))||targets.some(t=>!(t.patrol?.mechStagger>0)&&!(t.enemy?.mechStagger>0)&&Math.hypot(t.local[0],t.local[2])<40))){ops.attackCooldown=3;combat.applyDamage(combat.player,6,"player");conquestDirty=true;}
 if(voyage){voyage.shipSystems=combat.systemSnapshot();}
 surfaceShip.shipSystems=combat.systemSnapshot();
}
function manualDeckFire(id){
 const v=voyage,c=shipCombatUI?.getCombat(v);
 if(!v?.active||!c)return {ok:false,message:"宇宙船の状態を確認してください"};
 // Manual deck firing is independent of capture-point and surface-save state.
 // A practice scene or a ship without a valid surface record can still shoot.
 const ground=v.isGrounded(),realGround=ground&&!crewTestState&&Boolean(surfaceShip?.present(solarSystem?.currentId));
 const options=ground?{contacts:realGround?conquestShipTargets():[],height:deckGroundHeight(deckGroundSite(v))}:{};
 const result=c.manualDeckShot(id,v,options);
 if(result.ok){renderer.shipCombat=c;v.shipSystems=c.systemSnapshot();if(realGround)surfaceShip.shipSystems=v.shipSystems;}
 return result;
}
function officerContext(v=voyage){
 const body=v?.active&&["orbit","entry","atmosphere","vtol","touchdown","landed"].includes(v.status)?v.flightBodyId:solarSystem?.currentId;
 return {body,bodyName:bodyById(body)?.name,destinationName:v?.destinationId?bodyById(v.destinationId)?.name:null,
  day:planet.timeDays,faction:carrierGuild.current,membership:carrierGuild.data.membership,assault:carrierGuild.conquest.active,
  changed:()=>{conquestDirty=true;},announce:text=>{
   log("副官："+text);
   if(v?.active)crewVoice?.sayReport(v.interior,"navigator",text);
  }};
}
function conquestDefense(delta,worldActive,dt=0,mechanismDt=dt){
 const ctx=conquestContext(),member=carrierGuild.data.membership,c=carrierGuild.conquest;
 // Keep the current assault during short airborne manoeuvres; capture time still requires proximity.
 const active=c.active,mech=activeMechPose(),activePoint=active?.body===ctx.body?ctx.points.find(q=>q.id===active.site):null;
 const retained=mechConquestRetain(mech,activePoint?.distance,active)&&battle?.playerHp>0;
 const p=retained?activePoint:ctx.nearest;
 const eligible=ctx.ground&&Math.hypot(p?.distance??Infinity,mech?.lift??0)<=CAPTURE_RADIUS&&battle?.playerHp>0;
 // The current wave is stored in the campaign, so reload/clear cannot count as a kill.
 if(active){
  for(const e of battle.enemies.filter(e=>e.conquestAssault===active.id)){
   const previous=active.units.find(u=>u.id===e.conquestUnit)?.hp;if(previous!==e.hp)conquestDirty=true;
   c.updateUnit(e.conquestUnit,e.hp,member);
  }
 }
 const oldHeld=active?.held;const event=worldActive||!(eligible||retained)?c.advance({body:ctx.body,site:p?.id,member,eligible:eligible||retained,delta:eligible?delta:0,day:planet.timeDays}):null;
 if(c.active&&c.active.held!==oldHeld)conquestDirty=true;
 if(event){log("⚑ "+event.message);conquestDirty=true;carrierGuild.firstOfficer.queueConquest(event,c.active||active,officerContext());}
 const a=c.active;
 battle.enemies=battle.enemies.filter(e=>!e.conquestAssault||e.conquestAssault===a?.id&&a.units.some(u=>u.id===e.conquestUnit));
 if(a&&worldActive){
  for(const unit of a.units.filter(u=>u.hp>0)){
   if(battle.enemies.some(e=>e.conquestUnit===unit.id&&e.hp>0))continue;
   const aboard=voyage?.active&&voyage.isGrounded?.();
   const ship=surfaceShip?.present(ctx.body)?surfaceShip.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM):null;
   const result=battle.spawn(aboard&&ship?{...controller,x:ship.x+24,z:ship.z+12,altitudeM:2.5,jumpY:0}:mech?{...controller,altitudeM:2.5,jumpY:0}:controller,unit.kind==="mech"?"mech":"bandit",{allowLarge:true});if(!result.ok)continue;
   const enemy=result.enemy;enemy.conquestAssault=a.id;enemy.conquestUnit=unit.id;enemy.hp=unit.hp;enemy.maxHp=unit.maxHp;
   enemy.name=(c.faction(a.defender)?.name||"旧勢力")+(unit.kind==="mech"?" 大型ロボ":" 奪還兵");
  }
 }
 if(!voyage?.active&&(a||parkedCombat||surfaceShip?.shipSystems?.deckOps)){
  const combat=conquestShipCombat();if(combat){combat.deckOps.tick(worldActive?dt:0,mechanismDt);if(surfaceShip)surfaceShip.shipSystems=combat.systemSnapshot();}
 }
 if(surfaceShip?.present(solarSystem.currentId)&&(!voyage?.active||voyage.isGrounded?.())&&(voyage?.active||parkedCombat||a||surfaceShip?.shipSystems?.deckOps)){
  const combat=conquestShipCombat();if(!voyage?.active)advanceGroundDeckShots(combat,mechanismDt);
  if(worldActive&&(a||voyage?.active&&surfaceShip.surfaceEncounter.living.length)&&ctx.ground)landedDefense(dt,combat);
 }
 renderer.conquestPoint=ctx.ground&&p?.distance<750?{...p,radius:CAPTURE_RADIUS,hostile:!!member&&p.owner!==member.id,active:!!a}:null;
 if(event?.kind==="captured"){renderer.conquestPoint={...renderer.conquestPoint,hostile:false,active:false};const r=saveCelestialVoyage();if(r.ok)conquestDirty=false;}
 conquestUI?.update();
}
function updateHarvestWorld(result,node,who="開拓者"){
 if(!result?.ok){log(result?.message||"資源を利用できません");return;}
 if(monitorEdition&&monitorLesson?.stage==="collect"&&node.id.startsWith(STORY_ORE_ID)&&result.stage==="collected"){
  if(countOre(monitorLesson,node.id))result={...result,drops:{meteorite:1},message:"隕鉄を採取しました（"+monitorLesson.ore+"/"+STORY_ORE_COUNT+"）"};else result={...result,drops:{}};
 }else result=taxMiningDrops(result,node);
 for(const [kind,amount] of Object.entries(result.drops||{})){
  actions.resources[kind]=(actions.resources[kind]||0)+amount;
 }
 renderer.patchKey=null;renderer.selectedResource=node.kind==="stone"&&result.stage!=="collected"?node:null;
 emitHarvestEffect(node,result,squad?.get("player"));
 log(who+"："+result.message);saveWorldJournal();saveLifeJournal();
 if(monitorEdition&&monitorLesson?.stage==="collect"&&node.id.startsWith(STORY_ORE_ID)&&result.stage==="collected")saveCelestialVoyage();
}
// All ground mining entry points share the persistent world resource path.
function surfaceMiningAllowed(control=controller){
 return conquestGround()&&control?.nearGround&&control.travelMode==="walk"&&
  !(control.jumpY>.01)&&!access?.inside&&!fauna?.mount&&
  !hangarBuggy?.surfaceDriving&&!(railway?.concourse===activeSettlementId&&!railway?.platform);
}
function startSurfaceMining(actor=squad?.get("player"),hand="right",target=null){
 const control=actor?.control;
 function reject(message){log(message);return {ok:false,message};}
 if(!control||!surfaceMiningAllowed(control))return reject("惑星の地上に立ち、乗り物や建物から出て採掘してください。");
 const nodes=renderer.resourceNodes||[];
 const node=target?nodes.find(n=>n.id===target.id&&n.kind==="stone"):selectMiningTarget(nodes,control,renderer.selectedResource?.id);
 if(!node||!harvest.visual(node)||miningDistance(control,node)>MINING_REACH_M)
  return reject("岩・鉄鉱床の近く（"+MINING_REACH_M+"m以内）へ移動するか、岩をタップしてください。");
 const isPlayer=actor.id==="player";
 if((isPlayer&&actions.active)||(!isPlayer&&actor.task?.kind?.startsWith("equipped_")))
  return {ok:false,message:"採掘動作中です"};
 if(isPlayer){
  if(!actions.start("mine",control,(lat,lon)=>terrainSurface(terrain,lat,lon)))return reject(actions.message);
  actions.active.resourceNode=node;actions.active.hand=hand==="left"?"left":"right";
  life.activity="idle";life.activityFurnitureId=null;
  const p=squad.frontier.person("player");p.stamina=clamp(p.stamina-4,0,100);
 }else{
  if(!squad.performEquippedAction(actor.id,"mine",hand))return reject("採掘を開始できません。");
  actor.task.resourceNode=node;
 }
 control.clearMoveTarget();control.turn(miningYaw(control,node));
 renderer.actionHand[actor.id]=hand==="left"?"left":"right";
 renderer.selectedResource=node;log(actor.name+"：⛏️ "+node.name+"を採掘");updateHUD();
 return {ok:true};
}
function nearbyWorldResource(kind,who=controller){
 const type=kind==="mine"?"stone":"wood";
 return (renderer?.resourceNodes||[]).filter(n=>n.kind===type&&Math.hypot(n.x-who.x,n.z-who.z)<5.2)
  .sort((a,b)=>Math.hypot(a.x-who.x,a.z-who.z)-Math.hypot(b.x-who.x,b.z-who.z))[0]||null;
}
function doEarthwork(mode,site){
 const center=site||controller.locationAt(controller.x+Math.sin(controller.yaw)*3,
  controller.z+Math.cos(controller.yaw)*3);
 const base=terrain.sample(center.lat,center.lon);
 if(base.water||base.river){log("水面・河床はこの掘削モードでは編集できません");return;}
 if(mode==="fill"&&(actions.resources.soil||0)<1){log("盛り土には土×1が必要です");return;}
 const r=earthworks.change(center.lat,center.lon,mode,14);
 if(!r.ok){log(r.message);return;}
 for(const [name,n] of Object.entries(r.material))actions.resources[name]=Math.max(0,(actions.resources[name]||0)+n);
 renderer.patchKey=null;log(r.message);saveWorldJournal();saveLifeJournal();updateHUD();
}
let rtsMode=false,rtsPreviousCamera="follow",rtsMulti=false,rallyPicking=false,syncMode=false,autoActorId="player";
let controlMode="stick",stick={x:0,y:0},stickPointer=null,stickHeadingYaw=null;
let running=true,lastTime=0,frameTime=0,frameCount=0,displayMode="",lastHud=0,voyageSaveElapsed=0;
let avatarStyle="pioneer",appearance=createAppearance(),lastExpressionPreset="neutral";
let frontierUI=null,worldUI=null,groupUI=null;
const lastNpcStatus=new Map();
const resourceNames={wood:"🪵 木材",stone:"🪨 石材",meteorite:"☄️ 隕鉄",fiber:"🌿 繊維",clay:"🧱 粘土",metal:"⚙️ 金属",ironOre:"⛏️ 鉄鉱石",plank:"🪚 板材",soil:"🟫 土",wheat:"🌾 小麦",straw:"🟡 麦わら",carrot:"🥕 ニンジン",apple:"🍎 リンゴ",fish:"🐟 魚",ancientCoins:"🪙 古代金貨",dragonRelic:"🐉 竜人文明遺物"};
resourceNames.appleSeed="🌱 リンゴの種";
resourceNames.wildMushroom="🍄 野生キノコ";
for(const [id,spec] of Object.entries(PLANTS)){
 if(spec.fruit&&!spec.crop){
  resourceNames["fruit:"+id]="🍏 "+spec.name+"の果実";
  resourceNames["seed:"+id]="🌱 "+spec.name+"の種";
 }
}

const keys=new Set(),touches=new Set();
const tracking=new Map();
const manualHarvest=new Map(),pendingArrowPickup=new Map();
let viewportGestures=null,orbitSelection=null,pendingWaterEntry=null,orbitalCitiesUI=null;
let cachedResourceArray=null;const resourceByOrigin=new Map();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function log(msg){
 worldUI?.append(msg);
 const li=document.createElement("li");li.textContent=msg;
 $("log").prepend(li);while($("log").children.length>8)$("log").lastElementChild.remove();
}
function saveFaunaJournal(){
 try{if(fauna)localStorage.setItem(FAUNA_JOURNAL_KEY,JSON.stringify(fauna.snapshot()));}catch(_){}
}
function loadFarmJournal(){
 try{return JSON.parse(localStorage.getItem(FARM_JOURNAL_KEY)||"null");}catch(_){return null;}
}
function saveFarmJournal(){
 try{if(farm)localStorage.setItem(FARM_JOURNAL_KEY,JSON.stringify(farm.snapshot()));}catch(_){}
}
function faunaGroundPassable(fx,fz,tx,tz){
 if(!controller)return false;
 const sample=(x,z)=>{const p=controller.locationAt(x,z);return terrainSurface(terrain,p.lat,p.lon);};
 const before=sample(fx,fz),after=sample(tx,tz),step=Math.hypot(tx-fx,tz-fz);
 return !after.water&&!after.river&&!after.lake&&after.elevationM<2800&&
  Math.abs(after.elevationM-before.elevationM)<=Math.max(.12,step*.74)&&!blockedByStoneWall({x:fx,z:fz},{x:tx,z:tz},constructions?.structures??[],.25);
}
/** Allow patrols over small mesh steps while still rejecting steep terrain and water. */
function guardGroundPassable(fx,fz,tx,tz){
 if(!controller)return false;
 const here=controller.locationAt(fx,fz),there=controller.locationAt(tx,tz);
 const before=terrainSurface(terrain,here.lat,here.lon),after=terrainSurface(terrain,there.lat,there.lon);
 const step=Math.hypot(tx-fx,tz-fz);
 return !after.water&&!after.river&&after.elevationM<2800&&
  Math.abs(after.elevationM-before.elevationM)<=Math.max(.5,step*1.8);
}
let scenario=null,familyLife=null,familyLifeUI=null,lastFamilyUIEpoch=-1;
function init(saved=null){
 if(monitorEdition)monitorLesson=saved?.v0_monitor?.version===2&&isStoryStage(saved.v0_monitor.stage)?saved.v0_monitor:null;
 monitorRuntime?.reset();
 crewMining.stop();crewSortie.reset();sortieNodes=null;sortiePreferred=null;groundCrewFollow=false;
 hangarBuggy?.parkSurface?.();
 designStudio?.cancel();
 try{
  crewVoice?.stop();
  avatarV10=normalizeAvatarRoster(saved?.avatarV10?.roster??loadAvatarV10());
  // A freshly loaded game must not inherit the previous session's paused state.
  if(wristTime){wristTime.speed=1;wristTime.clearHistory();}
  running=true;
  custodyConversation=false;custodyFacility=null;
  tracking.clear();manualHarvest.clear();pendingArrowPickup.clear();resourceByOrigin.clear();cachedResourceArray=null;lastGuardStrike=null;viewportGestures?.cancel();
  orbitSelection=null;
  orbitalCitiesUI?.reset();
  $("orbit-landing-preview").hidden=true;
  $("orbit-pick-marker").hidden=true;
  if(renderer){renderer.destroy();renderer=null;}
  shipArrivalPreview=null;crewTestState=null;
  worldUI?.clear();lastNpcStatus.clear();$("world-hit-flash").style.opacity="0";
  solarSystem=SolarSystem.fromSnapshot(saved?.v0_aa?.solarSystem);
  carrierGuild=new CarrierGuild(saved?.v0_carrierGuild);conquestDirty=false;lastConquestSave=performance.now();
  voyage=ShipJourney.fromSnapshot(saved?.v0_aa?.voyage);
  if(saved?.planet&&!saved?.v0_aa)solarSystem.sync(saved.planet.timeDays);
  planet=saved?Planet.fromSnapshot(saved.planet):createCelestialPlanet("terra",.24);
  if(saved?.v0_aa)planet.timeDays=solarSystem.days;
  terrain=new Terrain(planet);adjustDryWorld(terrain,solarSystem.currentId);
  weather=applyCelestialClimate(new Weather(planet),solarSystem.currentId);
  const heading=document.querySelector(".view-header h2")?.firstChild;
  if(heading?.nodeType===Node.TEXT_NODE)heading.textContent=planet.name+" ";
   // This seed-specific starter valley remains at a fixed planet coordinate
   // even when the player later lands on another continent.
   terrain.landscapeAnchor=findLand(terrain);
   const restoredWorld=saved?.v0_8a||(saved?null:loadWorldJournal());
   let constructionSnapshot=saved?.v0_8e?.construction||null;
   if(!constructionSnapshot&&!saved)try{constructionSnapshot=JSON.parse(localStorage.getItem(STRUCTURES_JOURNAL_KEY)||"null");}catch(_){}
   constructions=new ConstructionSystem(constructionSnapshot);
   earthworks=new Earthworks(restoredWorld?.earthworks||null);
   terrain.earthworks=earthworks;
   ownerWorld=new OwnerWorld(saved?.v0_8w?.owner||(!saved?loadOwnerJournal():null));
   terrain.ownerWorld=ownerWorld;
   ownerUI?.reset();
   harvest=new ResourceHarvest(restoredWorld?.resources||null);
   excavation=new ExcavationLedger(saved?.v0_excavation?.ledger||restoredWorld?.excavation);
  controller=saved?ExplorerController.fromSnapshot(terrain,saved.explorer):new ExplorerController(terrain);
  surfaceShip=SurfaceStarship.fromSnapshot(saved?.v0_aa?.ship);
  restoreMechs(hangarBuggy?.model?.fleet,saved?.v0_aa?.mechs);
  if(voyage?.interior?.personalCabin){
   if(saved?.v0_aa?.voyage?.interior?.personalCabin)surfaceShip.personalCabin=voyage.interior.personalCabin;
   else voyage.interior.personalCabin=surfaceShip.personalCabin;
  }
  if(!surfaceShip.bodyId&&!voyage&&surfaceShip.flight!=="airborne"){
   const pad=findStarshipPad(terrain,{lat:controller.lat,lon:controller.lon})||
    findStarshipPad(terrain,terrain.landscapeAnchor);
   if(pad)surfaceShip.landedOn(solarSystem.currentId,pad.lat,pad.lon,pad.yaw,pad.padElevationM);
  }
  footVoyage=new VoyageLog(saved?.v0_9u?.footVoyage||null,{lat:controller.lat,lon:controller.lon});
  scenario=createScenario(saved?.v0_9v?.scenario||null);
  if(!saved?.v0_9v?.scenario)for(const quest of INTRO_QUESTS)scenario.addQuest(quest);
  familyLife=new FamilyLife(saved?.v0_family?.life||null,{day:planet.timeDays});
  familyLife.advanceTo(planet.timeDays);lastFamilyUIEpoch=-1;
  familyLifeUI?.refresh();
  townLife=new TownLife(saved?.v0_8s||(!saved?loadTownJournal():null));
  townLife.taxQuote=gross=>quoteConquestTrade(gross,"coin");townLife.taxCommit=commitConquestTrade;
   law=new LawSystem(saved?.v0_9d||(!saved?loadLawJournal():null));
  railway=new RailwaySystem(saved?.v0_8t||(!saved?loadRailwayJournal():null));
  railwaySecurity=new RailwaySecurity(saved?.v0_8x?.security||(!saved?loadRailwaySecurityJournal():null));
  // The simulation world is created below; do not access its clock yet.
  if(law?.custody||railwaySecurity?.jailed)running=false;
  townUI?.close(true);lawUI?.close();$("town-interior-exit").hidden=true;
   activeSettlementId=saved?.v0_8r?.destinationId||"pioneer";
   if(!destinationById(activeSettlementId)&&activeSettlementId!=="wilderness")activeSettlementId="pioneer";
   if(monitorEdition&&monitorLesson?.stage!=="done")activeSettlementId="wilderness";
    territoryEconomy=new TerritoryEconomy(saved?.v0_9f?.territory||(!saved?loadTerritoryJournal():null),planet.timeDays);
    territoryEconomy.syncOwnerBuildings(ownerWorld);
    territoryUI?.close();
    factionStrategy=new FactionStrategy(territoryEconomy,
     saved?.v0_9g?.factions||(!saved?loadFactionJournal():null),planet.timeDays);
    factionUI?.close();
   settlementLocations=null;
  ferry=new PassengerFerry(saved?.v0_8y?.ferry||(!saved?loadFerryJournal():null));
  marine=new MarineWorld(saved?.v0_8g?.marine||(!saved?loadMarineJournal():null));
  marine.update(0,controller,terrain);
  controller.boatSpeed=marine.sailingSpeed();
  let faunaJournal=null;
  if(!saved)try{faunaJournal=JSON.parse(localStorage.getItem(FAUNA_JOURNAL_KEY)||"null");}catch(_){}
  fauna=new FaunaWorld(saved?.v0_8f?.fauna||faunaJournal);
  // Fix old save slots that still have a mounted avatar inside detention.
  if((law?.custody||railwaySecurity?.jailed)&&fauna.mount){
   fauna.impoundMount(controller);saveFaunaJournal();
  }
  if(!law?.custody&&!railwaySecurity?.jailed&&fauna.custodyMountId){
   fauna.releaseCustodyMount(controller,(x,z)=>faunaGroundPassable(controller.x,controller.z,x,z));
   saveFaunaJournal();
  }
  farm=new AgricultureWorld(saved?.v0_8g?.farm||(saved?null:loadFarmJournal()));
  controller.mountRiding=Boolean(fauna.mount);controller.walkSpeed=fauna.speed();
  if(law?.custody||railwaySecurity?.jailed){controller.jumpY=0;controller.jumpV=0;}
  actions=saved?.actions?Actions.fromSnapshot(saved.actions):new Actions();
   actions.worldHarvestEnabled=true;
  battle=new BattleTest();
   const savedHp=saved?.v0_8h?.playerHp;
   if(Number.isFinite(savedHp))battle.playerHp=clamp(savedHp,0,100);
   projectiles=new ArrowProjectiles(saved?.v0_7t?.projectiles||null);
   syncMode=Boolean(saved?.v0_7t?.syncMode);
   access=new HutAccess(actions,{insideId:saved?.v0_7e?.insideId??null});
   books=new BookCollection(saved?.v0_7f||loadBookJournal());
   const journal=!saved?loadLifeJournal():null;
   excavationApplied=excavationCounts(saved?.v0_excavation?.applied||journal?.excavationApplied);
   life=new Lifestyle(saved?.v0_7g||journal?.life||null);
  if(marine.cabinId){
   life.activity=({bed:"sleep",chair:"sit",table:"eat",bookshelf:"read",kitchen:"cook"})[marine.cabinActivity]||"idle";
  }
   if(journal?.resources&&!saved){
    for(const k of Object.keys(resourceNames))
     if(Number.isSafeInteger(journal.resources[k])&&journal.resources[k]>=0)actions.resources[k]=journal.resources[k];
   }
   for(const hut of actions.structures.filter(h=>h.progress>=1))life.ensureHut(hut);
   activeBookId=null;
   $("book-overlay").hidden=true;
   $("life-overlay").hidden=true;
  universe=saved?Multiverse.fromSnapshot(saved.universe):new Multiverse();
  simWorld=universe.getWorld("terra-nova")||universe.createWorld({
   id:"terra-nova",name:"Terra Nova",clock:{tickSeconds:.05,maxTicksPerAdvance:10}
  });
  let storedTimeScale=null;
  try{storedTimeScale=localStorage.getItem(TIME_SCALE_KEY);}catch(_){}
  const timeScale=normalizeTimeScale(saved?.v0_8x?.timeScale??storedTimeScale??DEFAULT_TIME_SCALE);
  $("days-per-second").value=String(timeScale);
  simWorld.addSystem("solar-time",(_world,dt)=>
   planet.advance(gameDaysForRealSeconds(dt,$("days-per-second").value)));
  simWorld.clock.paused=!running;
  renderer=new ExplorerRenderer($("world"),planet,terrain);
  renderer.henshin=henshin;
  renderer.surfaceStarship=surfaceShip;
  renderer.shipVoyage=voyage;
  renderer.avatarV10=avatarV10;
  warmCrew();
  custodyClimb=newCustodyBarClimb();
  // Resume inside a locked cell if an older save was made during detention.
  if(law?.custody||railwaySecurity?.jailed){
   custodyFacility=newCustodyFacility(saved?.v0_9z?.custodyFacility||(!saved?loadCustodyFacilityJournal():null));
   renderer.custodyFacility=custodyFacility;
   renderer.custodyCell=custodyFacility.player;
   renderer.custodyKind=law?.custody?"law":"railway";
   controller.altitudeM=2.5;controller.targetAltitude(2.5);
   controller.clearMoveTarget();
  }
  try{renderer.setFogMode(localStorage.getItem(FOG_MODE_KEY)||"auto");}
  catch(_){renderer.setFogMode("auto");}
  $("fog-mode").value=renderer.fogMode;
   renderer.settlementId=activeSettlementId;
   renderer.townInterior=null;
   renderer.ferry=ferry;
   renderer.railway=railway;
   renderer.railwaySecurity=railwaySecurity;
    renderer.railwayLocations=settlementLocations||=settlementDestinations(terrain);
    renderer.railwayRouteKm=railwayNetworkDistanceKm(terrain,renderer.railwayLocations);
   renderer.trainInterior=railway.boarded?railway.status(planet.timeDays):null;
   renderer.resourceHarvest=harvest;renderer.sceneWeather=weather;renderer.fauna=fauna;renderer.farm=farm;renderer.marine=marine;
   renderer.constructionSystem=constructions;
   renderer.ownerWorld=ownerWorld;
   renderer.designPreview=()=>designStudio?.preview;
   renderer.shipModeling=()=>shipModeling?.model;
   renderer.hangarBuggy=()=>crewTestState?.visitor?universeCrew.model:hangarBuggy?.model;
    renderer.hangarBuggyControl=()=>hangarBuggy;
   renderer.shipModelingControl=()=>shipModeling;
   if(constructionUI)constructionUI.system=constructions;
  avatarStyle=["pioneer","scout","artisan"].includes(saved?.avatarStyle)?saved.avatarStyle:avatarStyle;
  appearance=saved?.v0_7b?.appearance?restoreAppearance(saved.v0_7b.appearance,avatarStyle):
    createAppearance(avatarStyle,avatarStyle);
  renderer.setAppearance(appearance);
  renderer.expression=saved?.v0_7b?.expression?
    ExpressionController.fromSnapshot(saved.v0_7b.expression):new ExpressionController();
  syncCustomizationControls();
  renderer.sceneActions=actions;renderer.sceneLife=life;renderer.battle=battle;
   renderer.arrowWorld=projectiles;
   renderer.interiorBuildingId=access.insideId;
  squad=new SquadEngine(terrain,controller,actions,saved?.v0_7d?.squad||null);
  squad.onEquippedImpact=(agent,task)=>{
    if(task.kind==="equipped_bow"){launchArrow(agent,task);return;}
     if(task.resourceNode){
      const kind=task.kind==="equipped_mine"?"mine":"axe";
      const node=kind==="mine"&&(!surfaceMiningAllowed(agent.control)||miningDistance(agent.control,task.resourceNode)>MINING_REACH_M)?null:harvest.visual(task.resourceNode);
      let result=node?harvest.hit(node,kind):{ok:false,message:"採集済み"};
      if(result.ok){
       result=taxMiningDrops(result,task.resourceNode,agent.id);
       for(const [k,n] of Object.entries(result.drops||{})){
        const bag=squad.frontier.person(agent.id).inventory;
        bag[k]=(bag[k]||0)+n;
       }
       emitHarvestEffect(task.resourceNode,result,agent);renderer.patchKey=null;saveWorldJournal();
      }
      if(result.stage==="collected"||!result.ok)finishResource(agent.id,task.resourceNode,result.ok);
      return;
     }
    const weapon=task.kind.slice("equipped_".length);
    const hits=battle?.hitWeapon(agent.control,weapon,task.style||task.variant)||[];
    for(const hit of hits){
     log("🎯 "+agent.name+"： "+hit.message);
     worldUI?.float({kind:hit.guarded?"guard":"damage",
      text:(hit.guarded?"🛡️ −":"−")+hit.damage+(hit.defeated?" ✦":""),enemyId:hit.id,duration:1.4});
    }
   };
  // The two existing companions board alongside the player on a sea-ship start.
  if(marine.boarded?.kind==="sailing_ship"){
   marine.shipboard.init(marine.boardedId,squad.agents.slice(1).map(a=>a.id));
   if(marine.cabinId&&marine.shipboard.player.zone!=="cabin"){
    // v0.8m saved only "inside cabin", without a vessel-relative position.
    marine.shipboard.player.zone="cabin";marine.shipboard.player.x=0;marine.shipboard.player.z=1.65;
   }
   if(!marine.shipboard.member(marine.shipboard.helmId))marine.shipboard.assignHelm("scout");
  }
  renderer.squad=squad;renderer.crewMining=()=>crewMining;renderer.crewSortie=()=>{
   if(!crewSortie.active)return null;
   const fleet=hangarBuggy?.model?.fleet,item=fleet?.get(crewSortie.itemId);
   if(item?.hangarPose)return {...item.hangarPose,time:crewSortie.clock};
   if(!item?.surfacePose)return null;
   const ctx=buggySurfaceContext(),frame=ctx?.site&&crewShipFrame(controller,ctx.site),p=fleet.surfacePosition(item,ctx);
   if(!frame||!p)return null;
   const local=shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z),y=shipGroundHeight(terrain,ctx.site,local.x,local.z);
   if(!Number.isFinite(y))return null;
   const pose={...p,...local,y,yaw:p.yaw+frame.yaw,time:crewSortie.clock};
   return {...pose,parts:vehicleVisual(item,pose)};
  };
  renderer.law=law;
  squad.attachLifestyle(life);renderer.sceneFrontier=squad.frontier;
   for(const actor of squad.agents){
    const p=squad.frontier.person(actor.id),stored=!saved?journal?.vitals?.[actor.id]:null;
    if(stored)Object.assign(p,normalizeVitals(stored));
    else if(saved?.v0_7d?.squad?.frontier?.people?.[actor.id]?.hunger===undefined)
     p.hunger=100-life.stats.hunger;
   }
   if(!saved&&Number.isFinite(journal?.playerHp))battle.playerHp=clamp(journal.playerHp,0,100);
   vitalsSaveElapsed=0;
   // Keep pre-existing book/kitchen/table/sleep actions in sync with the
   // new inverted satiety system. No lifestyle item is consumed twice.
   for(const method of ["use","useItem","useCamp"]){
    const original=life[method].bind(life);
    life[method]=(...args)=>{
     const beforeHunger=life.stats.hunger,beforeStamina=life.stats.stamina;
     const result=original(...args);
     if(result?.ok){
      const p=squad.frontier.person("player");
      p.hunger=clamp(p.hunger+(beforeHunger-life.stats.hunger),0,100);
      p.stamina=clamp(p.stamina+(life.stats.stamina-beforeStamina),0,100);
      if(life.activity==="sleep")p.mental=clamp(p.mental+12,0,100);
      saveLifeJournal();
     }
     return result;
    };
   }
   squad.frontier.attachWorld({
    list:(origin,radius)=>{
     const nodes=renderer.resourceNodes||[];
     if(cachedResourceArray!==nodes){resourceByOrigin.clear();cachedResourceArray=nodes;}
     const key=origin.x.toFixed(2)+":"+origin.z.toFixed(2)+":"+radius;
     if(resourceByOrigin.has(key))return resourceByOrigin.get(key);
     const radiusSquared=radius*radius;
     const found=nodes.filter(n=>(n.x-origin.x)**2+(n.z-origin.z)**2<=radiusSquared);
     if(resourceByOrigin.size>120)resourceByOrigin.clear();
     resourceByOrigin.set(key,found);return found;
    },
    hit:(node,kind,agent)=>{
     const current=harvest.visual(node);
     if(!current)return {ok:false,message:"採集済みです"};
     let result=harvest.hit(current,kind);
     if(result.ok){result=taxMiningDrops(result,node,agent?.id||"npc");renderer.patchKey=null;saveWorldJournal();}
     return result;
    },
    effect:(node,result,agent)=>{
     if(!result?.ok)return;
     emitHarvestEffect(node,result,agent);
     log(agent.name+"："+result.message);
    },
    storageChanged:()=>{saveLifeJournal();renderAutoEditor();}
   });
  if(squad.activeGroup())syncMode=squad.activeGroup().sync;
  groupUI?.reset();
  frontierUI?.restore(saved?.v0_7i||null);
  void frontierUI?.loadModels(renderer);
  renderer.cameraController=saved?.v0_7c?.camera?
    CameraController.fromSnapshot(saved.v0_7c.camera):new CameraController();
  if(!saved)renderer.cameraController.setMode("follow",controller,
    terrainSurface(terrain,controller.lat,controller.lon).elevationM);
  syncCameraControls();
  rtsMode=false;rtsMulti=false;rallyPicking=false;
  autoActorId=squad.selectedAgents()[0]?.id||"player";
  if(!lawUI)lawUI=installLawUI({
    get:()=>({law,settlementId:activeSettlementId,squad,playerPosition:{x:controller.x,z:controller.z},payFine:amount=>{
      if(townLife.coins<amount)return false;townLife.coins-=amount;saveTownJournal();return true;
    },serveTime:days=>{planet.advance(days);saveLawJournal();updateHUD();}
    }),notify:log,onChange:()=>{saveLawJournal();updateHUD();},
    onDetain:()=>{beginCustody("law");saveLawJournal();},
    onRelease:()=>finishCustody(),
    onSuccession:heirId=>completeSuccession(heirId),
    onFight:()=>startGuardCombat(),
    onWarningCompliance:(id,kind)=>handleGuardWarningCompliance(id,kind)
   });
   lawUI.refresh();
   if(!territoryUI)territoryUI=installTerritoryUI({
    get:()=>({economy:territoryEconomy,ownerWorld,controller,planet,activeSettlementId,wallet:townLife}),
    save:()=>{saveTerritoryJournal();saveTownJournal();townUI?.refresh();factionUI?.refresh();},
    notify:log
   });
   if(!factionUI)factionUI=installStrategyUI({
    get:()=>({strategy:factionStrategy,economy:territoryEconomy,planet}),
    save:()=>{saveFactionJournal();saveTerritoryJournal();territoryUI?.refresh();},
    notify:log
   });
   if(!faunaUI)faunaUI=installFaunaUI({
   state:()=>({fauna,controller,actions}),log,save:saveFaunaJournal,
   refreshHud:updateHUD,passable:faunaGroundPassable,onResourcesChange:saveLifeJournal
  });
  if(!farmUI)farmUI=installAgricultureUI({
   get:()=>({farm,controller,planet,harvest,actions}),notify:log,
   onChange:()=>{saveFarmJournal();saveWorldJournal();saveLifeJournal();updateHUD();},
   canPlant:(x,z)=>faunaGroundPassable(controller.x,controller.z,x,z),
   cutLog:lengthM=>{
    if(fauna?.mount)return {ok:false,message:"製材するには馬から降りてください"};
    const node=(renderer?.resourceNodes||[]).filter(n=>n.state==="fallen"&&
     Math.hypot(n.x-controller.x,n.z-controller.z)<5.2)
     .sort((a,b)=>Math.hypot(a.x-controller.x,a.z-controller.z)-
      Math.hypot(b.x-controller.x,b.z-controller.z))[0];
    if(!node)return {ok:false,message:"5.2m以内の倒木を探してください。まず斧で木を倒します"};
    if(!actions.start("saw",controller,(lat,lon)=>terrainSurface(terrain,lat,lon)))
     return {ok:false,message:actions.message};
    actions.active.resourceNode=node;actions.active.cutLengthM=lengthM;
    return {ok:true,message:"🪚 "+lengthM+"mの切断作業を開始しました"};
   }
  });
  const pendingExcavation=excavation.claim(actions.resources,excavationApplied,writeLifeJournal);if(!pendingExcavation.ok)log(pendingExcavation.message);
  faunaUI.refresh();farmUI.refresh();
  syncSquadUi();
  keys.clear();touches.clear();stick={x:0,y:0};
  $("fatal").hidden=true;$("world").hidden=false;
  $("landing").textContent=controller.origin.lat.toFixed(3)+"°, "+controller.origin.lon.toFixed(3)+"°";
  if(saved?.v0_9n?.media&&mediaUI)mediaUI.loadSnapshot(saved.v0_9n.media);
  updateCustodyFacilityPanel();
  if(voyage?.active){running=false;simWorld.clock.paused=true;}
  voyageUI?.render();shipInteractionUI?.update(true);surfaceShipUI?.update(true);solarUI?.refresh();
  log(saved?"探索状態と人物設定を読み込みました。":"v0.7c：カメラ6モードを設定から選べます。v0.7b・v0.7a・v0.6へ戻れます。");
 }catch(e){$("fatal").hidden=false;$("fatal").textContent="3D初期化エラー: "+e.message;log(e.message);running=false;}
}
function updateHarborUI(){
 const panel=$("harbor-panel");if(!panel||!ferry||!planet||!controller)return;
 const inPort=activeSettlementId==="port",terminal=$("harbor-terminal").value,
  pose=ferryLocation(planet.timeDays),next=ferryDepartures(terminal,planet.timeDays,1)[0],
  aboard=Boolean(ferry.boarded);
 const clock=m=>String(Math.floor((m%1440+1440)%1440/60)).padStart(2,"0")+":"+
  String(Math.floor((m%60+60)%60)).padStart(2,"0");
 $("harbor-schedule").textContent=!inPort?"この街には旅客船ターミナルがありません":
  "🚢 "+(pose.mode==="stopped"?(WHARVES.find(w=>w.id===pose.dockId)?.name||"港")+"に停泊中":
  "湾内を航海中 "+Math.round(pose.progress*100)+"%")+" ／ 次便 "+clock(next.departureMinute)+
  " 発（あと"+Math.ceil(Math.max(0,next.countdownMinutes))+"分）";
 $("harbor-status").textContent=aboard?
  "🚢 客船で航海中。行先："+WHARVES.find(w=>w.id===ferry.boarded.destinationId)?.name+
  "。船内を歩けます。停泊したら下船してください。":
  !inPort?"港町「セレノート」に向かってください":
  ferry.checkedIn?"🎫 改札通過済み。客船の到着を待って乗船してください":
  ferry.ticket?"🎫 乗船券があります。桟橋の改札を通ってください":
  ferry.terminalId?"🧑‍✈️ 乗船窓口で切符を購入してください":"⚓ 桟橋を選び、乗船窓口に入ってください";
 for(const id of ["harbor-approach","harbor-office","harbor-buy","harbor-gate","harbor-wait"])
  $(id).disabled=!inPort||aboard||controller.altitudeM>12;
 $("harbor-buy").disabled||=ferry.terminalId!==terminal;
 $("harbor-gate").disabled||=!ferry.ticket||ferry.terminalId!==terminal;
 $("harbor-wait").disabled||=!ferry.checkedIn;
 $("harbor-board").disabled=!inPort||aboard||!ferry.checkedIn||
  pose.mode!=="stopped"||pose.dockId!==terminal;
 $("harbor-alight").disabled=!aboard||pose.mode!=="stopped"||pose.dockId!==ferry.boarded.destinationId;
 $("harbor-talk").disabled=!aboard;
}
function harborAction(fn){
 const result=fn();log(result?.message||"港で操作できませんでした");
 if(result?.ok){saveFerryJournal();updateHUD();}
 return result;
}
function walkToHarborWharf(id){
 if(activeSettlementId!=="port"||ferry.boarded||railway.boarded||marine.boarded||
  railwaySecurity?.wanted||railwaySecurity?.jailed)
  return {ok:false,message:"港町の地上で、乗り物を降りてから桟橋へ向かってください"};
 const wharf=WHARVES.find(w=>w.id===id);if(!wharf)return {ok:false,message:"桟橋を選択してください"};
 controller.x=wharf.x;controller.z=130;
 const geo=controller.locationAt(controller.x,controller.z);
 controller.lat=geo.lat;controller.lon=geo.lon;controller.travelMode="walk";
 controller.altitudeM=2.5;controller.targetAltitude(2.5);controller.clearMoveTarget();
 squad.repositionAfterLanding();renderer.patchKey=null;
 return {ok:true,message:"⚓ "+wharf.name+"の旅客ターミナル入口に到着しました"};
}
function inputVector(portLocal=false){
 const on=k=>keys.has(k)||touches.has(k);
 const axes=controlMode==="stick"?(portLocal?portJoystickMovement(stick):joystickMovement(stick)):{forward:0,strafe:0};
 return {forward:(on("w")||on("arrowup")?1:0)-(on("s")||on("arrowdown")?1:0)+axes.forward,
  strafe:(on("d")?1:0)-(on("a")?1:0)+axes.strafe,
  turn:(on("e")||on("right")?1:0)-(on("q")||on("left")?1:0)};
}
const dailySpec=key=>actingSpec(key)??AVATAR_DAILY_ACTIONS[key];
function avatarDailyAvailable(){
 return Boolean(renderer&&controller?.nearGround&&!hangarBuggy?.surfaceDriving&&!voyage?.active&&!xrUI?.active&&
  !law?.custody&&!railwaySecurity?.jailed&&!law?.pendingDeath&&!law?.gameOver);
}
/** The menu previews a pose. Real harvesting, inventory and nursing remain
 * authority of the existing interaction/life systems, never of animation.
 */
function activateAvatarDaily(raw){
 if(!avatarDailyAvailable()){log("地上で、VR・宇宙船・勾留モードを終了してから動作を選んでください");return false;}
 const action=raw==="pickupLeft"?"pickup":raw;
 if(action!=="idle"&&!actingSpec(action)&&!Object.hasOwn(AVATAR_DAILY_ACTIONS,action))return false;
 const loops=["run","crouch","sleep","holdBaby","stretch","kneel","pelvicTilt","supportedSquat","laborBreathing","sideRest","rockBaby"];
 avatarDailyState.action=action==="idle"||loops.includes(action)&&avatarDailyState.action===action?
  null:action;
 avatarDailyState.hand=raw==="pickupLeft"?"left":"right";
 avatarDailyState.elapsed=0;
 const desc=avatarDailyState.action?dailySpec(avatarDailyState.action).label:"通常姿勢";
 const status=document.getElementById("avatar-daily-status");
 if(status)status.textContent=desc+"：モーション試験（採集・食事の資源処理、乳児の育成処理は従来のゲームシステムで管理）";
 document.querySelectorAll("[data-avatar-daily]").forEach(btn=>
  btn.setAttribute("aria-pressed",String(btn.dataset.avatarDaily===raw&&avatarDailyState.action!==null)));
 log("🧍 "+desc);
 return true;
}
function updateAvatarDaily(dt){
 if(!renderer)return;
 if(!avatarDailyAvailable()){
  renderer.avatarDailyMotion=null;
  return;
 }
 const action=avatarDailyState.action;
 if(action){
  avatarDailyState.elapsed+=running?dt:0;
  const seconds=dailySpec(action)?.seconds||0;
  if(seconds>0&&avatarDailyState.elapsed>=seconds){
   // Repeated posture rehearsals should continue until explicitly cancelled.
   if(["stretch","kneel","pelvicTilt","supportedSquat","laborBreathing","sideRest","rockBaby"].includes(action))
    avatarDailyState.elapsed%=seconds;
   else{
    avatarDailyState.action=null;
    document.querySelectorAll("[data-avatar-daily]").forEach(btn=>btn.setAttribute("aria-pressed","false"));
   }
  }
 }
 const active=avatarDailyState.action;
 const shiftRun=keys.has("shift")&&active!=="crouch";
 const animation=active==="run"||shiftRun?"run":active;
 renderer.avatarDailyMotion=animation?{
  action:animation,
  elapsed:avatarDailyState.elapsed,
  progress:Math.min(1,avatarDailyState.elapsed/(dailySpec(animation)?.seconds||1)),
  hand:avatarDailyState.hand
 }:null;
}
let enterpriseTime=0,starwayTime=0;
import {frameGate,displayModes} from "./mobile-play.mjs?v=8";
const allowFrame=frameGate();
const modeNames=Object.keys(displayModes);
let displayPreset=navigator.maxTouchPoints>0||matchMedia("(pointer: coarse)").matches?"balanced":"full";
try{
 const saved=localStorage.getItem("ue.display.preset");
 if(modeNames.includes(saved))displayPreset=saved;
}catch{}
function crewStyleLabel(){
 $("crew-style").textContent=pocketCrew?"クルー：どうぶつ":"クルー：高精細";
}
crewStyleLabel();
$("crew-style").onclick=()=>{
 pocketCrew=!pocketCrew;
 try{localStorage.setItem("ue.crew.style",pocketCrew?"pocket":"detail");}catch{}
 if(renderer)warmCrew();
 crewStyleLabel();
};
function powerLabel(){
 $("viewport-power").textContent="描画："+displayModes[displayPreset].label;
}
powerLabel();
$("viewport-power").onclick=()=>{
 displayPreset=modeNames[(modeNames.indexOf(displayPreset)+1)%modeNames.length];
 try{localStorage.setItem("ue.display.preset",displayPreset);}catch{}
 powerLabel();
};
function doFrame(t,source="window",xrFrameInput=null){
 let xrMoveResult=null;
 // XR frames are the simulation clock while immersive VR is active.
 // Window RAF may be suspended in Quest Browser, or run concurrently.
 if(source==="window"&&xrUI?.mode==="vr"){
  requestAnimationFrame(doFrame);
  return;
 }
 if(source==="window"&&!xrUI?.active){
  const mode=displayModes[displayPreset];
  if(document.hidden||!allowFrame(t,mode.fps)){requestAnimationFrame(doFrame);return;}
  if(renderer)renderer.displayRatio=mode.ratio;
 }
 const dt=lastTime?clamp((t-lastTime)/1000,0,.08):0;lastTime=t;
 if(source==="window"&&drawSector(dt)){requestAnimationFrame(doFrame);return;}
 const shipWorldDt=document.getElementById("cabin-studio")?.open?0:(wristTime?.worldDelta(dt)??dt);
 const worldDt=running?shipWorldDt:0;
 const worldActive=worldDt>0;
 updateAdaptiveMusic(dt,worldActive||!!(voyage?.active&&shipWorldDt>0));
 monitorRuntime?.tick(dt);
 // Single simulation clock (window or XR), including while the player is away
 // from the orbital city. Never simulate offline or in crew-test previews.
 const economyDt=voyage?.active?shipWorldDt:worldDt;
 if(!crewTestState&&Number.isFinite(economyDt)&&economyDt>0&&shipModeling?.buggyLedger){
  const ledger=shipModeling.buggyLedger,contract=carrierGuild?.data?.starwayContract;
  if(contract?.active){
   starwayTime+=Math.min(economyDt,1);
   if(starwayTime>=COMPANY_TICK_SECONDS){
    starwayTime-=COMPANY_TICK_SECONDS;
    if(!ledger.market.stationCity?.starway){
     // Migrate contracts signed in the previous version. Existing completed
     // generic guild deliveries remain claimable; only the old placeholder is removed.
     const legacy=Object.values(carrierGuild.data.missions).find(m=>m.client==="starway");
     const r=ledger.stationCity("starway-sign",{name:contract.company,body:contract.body||legacy?.body||solarSystem.currentId});
     if(r?.ok){for(const [id,m] of Object.entries(carrierGuild.data.missions))if(m.client==="starway"&&!m.done)delete carrierGuild.data.missions[id];saveCelestialVoyage();log(r.message);}
    }else if((ledger.market.stationCity.starway.fleet.some(f=>f.phase!=="idle"||f.auto)||industryActive(ledger.market.stationCity.starway))){
     const r=ledger.stationCity("starway-tick",{seconds:COMPANY_TICK_SECONDS});if(!r?.ok&&r?.message)log("運輸部門："+r.message);
    }
   }
  }
  enterpriseTime+=Math.min(economyDt,1);
  if(enterpriseTime>=ENTERPRISE_PERIOD_SECONDS){
   enterpriseTime-=ENTERPRISE_PERIOD_SECONDS;
   const result=shipModeling.buggyLedger.stationCity("enterprise-period");
   if(result&&!result.ok)log(result.message);
  }
 }
 if(renderer){renderer.companyIndustries=shipModeling?.buggyLedger?.market?.stationCity?.starway?.industries;renderer.companyBody=solarSystem?.currentId;}
 starwayUI?.update();
 if(renderer&&worldActive)renderer.mechanismElapsed=(renderer.mechanismElapsed||0)+dt;
 wristUI?.refresh();
 if(renderer)renderer.watchRuntime=wristTime;
 if(wristTime)wristTime.equipped=(voyage?.active?voyage.interior?.personalCabin:surfaceShip?.personalCabin)?.life?.gadgets?.watch?.equipped!==false;
 if(familyLife&&planet&&planet.timeDays>familyLife.day){
  const events=familyLife.advanceTo(planet.timeDays);
  for(const item of events)if(item?.message)log("👪 "+item.message);
 }
 if(familyLife&&Math.floor(familyLife.day)!==lastFamilyUIEpoch){
  lastFamilyUIEpoch=Math.floor(familyLife.day);familyLifeUI?.refresh();
 }
 crewPanel?.validateOfficer();
 mobileUI?.update(dt);
 mobileStarshipHUD?.update();
  const socialButton=document.getElementById("ship-crew-social-open");
  if(socialButton){socialButton.style.display=voyage?.active&&!voyage.seated&&!voyage.carrierDocking?.visitor?"block":"none";if(!voyage?.active||voyage.carrierDocking?.visitor)document.getElementById("ship-crew-social").style.display="none";}
 if(voyage?.isCarrierDocked?.())voyage.interior.rampEndY=-2;
 if(voyage?.interior&&voyage.isGrounded?.())voyage.interior.rampEndY=rampEndHeight((x,z)=>shipGroundHeight(terrain,surfaceShip,x,z));
 if(!crewTestState?.visitor){shipModeling?.update();hangarBuggy?.update(dt);sharedCrew.frame(dt);deckOperationsUI?.update();}
 pilotPanel?.update(Boolean(voyage?.seated&&!xrUI?.active));
 updateAvatarDaily(dt);
 const portableZone=portablePlayerZone();
 surfaceShip?.securityArmory?.playerTick(voyage?.active?shipWorldDt:worldDt,{combat:portableZone==="combat"});
 if(renderer)renderer.playerPortableAimActive=portableZone==="combat"&&!!(surfaceShip?.securityArmory?.player.ready||surfaceShip?.securityArmory?.left.ready)&&!xrUI?.active;
 playerPortableUI?.update();
 if(!voyage?.active)crewVoice?.observe(null);
 if(voyage?.active){
  if(!conquestContext().ground&&carrierGuild.conquest.active){
   const old=carrierGuild.conquest.active;
   if(carrierGuild.conquest.cancel()){const message="攻略圏を離れたため滞在記録をリセットしました";conquestDirty=true;log("⚑ "+message);carrierGuild.firstOfficer.queueConquest({kind:"abandoned",message},old,officerContext());}
  }
  conquestUI?.update();conquestPayroll();
  renderer.shipVoyage=voyage;
  const yardLedger=shipModeling?.buggyLedger,job=yardLedger?.market?.shipyard?.job;
  if(job&&Date.now()>=job.end&&Date.now()>=lastYardRetry){lastYardRetry=Date.now()+5000;const result=yardLedger.shipyard("tick");if(result.message)log(result.message);}
  renderer.shipyardState=yardLedger?.market?.shipyard;
  parkedCombat=null;parkedCombatShip=null;renderer.parkedShipCombat=null;renderer.parkedShipCombatShip=null;
  renderer.shipCombat=shipCombatUI?.getCombat(voyage)||null;
  if(carrierGuild?.data?.pirateNotice?.hostile&&renderer.shipCombat&&!voyage.monitorIntro&&!renderer.shipCombat.monitorRescue){for(const t of renderer.shipCombat.targets)if(t.id==="pirate-beta")t.name="☠️ 私掠船・ID追跡中";}
  if(surfaceShip&&!crewTestState){surfaceShip.shipSystems=renderer.shipCombat?.systemSnapshot()||voyage.shipSystems;surfaceShip.fuel=voyage.fuel;}
  renderer.surfaceStarship=surfaceShip;
  renderer.shipGroundState=controller;
  const combat=renderer.shipCombat;
  if(voyage.isGrounded?.()&&combat)advanceGroundDeckShots(combat,dt,!crewTestState&&Boolean(surfaceShip?.present(solarSystem.currentId)));
  if(combat){
   advanceShipGroundRadar(voyage,combat,dt);
   const body=voyage.status==="origin-orbit"?voyage.originId:voyage.flightBodyId;
   const localOrbit=["origin-orbit","orbit"].includes(voyage.status);
   combat.nonHostiles=combat.nonHostiles.filter(c=>!c.id.startsWith("starway-liner-")&&!c.id.startsWith("starway-fleet-")&&!c.id.startsWith("starway-solar-")&&!c.id.startsWith("starway-pirate-wing-"));
   if(localOrbit&&!crewTestState&&!voyage.monitorIntro){
    combat.anchorEncounter(voyage);
    combat.nonHostiles.push(...scheduledStarwayContacts(body,combat.encounterOrigin||[0,0,0],voyage.launchDay*86400+voyage.elapsedSeconds,voyage.launchDay));
   }
   if(localOrbit&&!crewTestState&&!voyage.monitorIntro&&carrierGuild.data.starwayContract?.active){
    if(!voyage.carrierDocking)combat.anchorEncounter(voyage);
    const station=combat.nonHostiles.find(c=>c.id==="orbital-station");
    if(station){
     combat.nonHostiles.push(...starwayOrbitalContacts(yardLedger?.market?.stationCity?.starway,body,station.position,planet.timeDays));
     const f=yardLedger?.market?.stationCity?.starway?.industries?.facilities.find(f=>f.id===starwayInspection&&f.type==="solar"&&f.site===systemIdFor(body));
     if(f&&!voyage.carrierDocking)combat.nonHostiles.push({id:"starway-solar-"+f.id,name:"発電所・整備接近 "+f.au+" AU",type:"ship",hull:"solar-facility",faction:"friendly",monitorFixed:true,position:station.position.map((n,k)=>n+[400,90,480][k]),hp:100,maxHp:100,shield:100,velocity:[0,0,0]});
    }
   }
   // A selected moving freight contact uses its current route pose, not its
   // stale coordinates at the time of the HUD tap.
   if(voyage.navigationTarget?.id?.startsWith("starway-")){
    const tracked=combat.nonHostiles.find(c=>c.id===voyage.navigationTarget.id);
    if(tracked)voyage.navigationTarget.position=[...tracked.position];
    else if(localOrbit){voyage.navigationTarget=null;voyage.autopilot=false;voyage.throttle=0;}
   }
   const raid=yardLedger?.market?.stationCity?.starway?.industries?.raidMission;
   const activeRaid=localOrbit&&!crewTestState&&!voyage.monitorIntro&&!voyage.carrierDocking&&raid?.phase==="active"&&body===raid.body;
   const raidId=activeRaid?"starway-raid-"+raid.id:null;
   combat.targets=combat.targets.filter(t=>!t.id.startsWith("starway-raid-")||t.id===raidId);
   if(activeRaid){
    const origin=shipEncounterPosition(voyage);
    let target=combat.targets.find(t=>t.id===raidId);
    if(!target){target={id:raidId,name:"連邦無人貨物保安艇",hull:"cargo",faction:"hostile",hp:100,maxHp:100,shield:100,maxShield:100,shieldFlash:0,flareAmmo:0,ciwsAmmo:0,defenseReady:0,bearing:0,pitch:0,phase:0,distance:450,position:origin.map((v,k)=>v+[45,15,450][k]),velocity:[0,0,0]};combat.targets.push(target);}
    if(raid.wing){
     const wing={id:"starway-pirate-wing-"+raid.id,name:raid.assist?"海賊随伴艇・援護中":"海賊随伴艇・待機",type:"ship",hull:"fighter",faction:"friendly",monitorFixed:true,position:origin.map((n,k)=>n+[-65,15,30][k]),hp:100,maxHp:100,shield:100,velocity:[0,0,0]};
     combat.nonHostiles.push(wing);
     // The escort fires only in range, under orders, and ceases before destruction.
     if(raid.assist&&!target.surrendered&&target.hp>45&&shipContactDistance(target,voyage)<650&&combat.elapsed>=(combat.starwayWingNext||0)){
      combat.starwayWingNext=combat.elapsed+3;combat.applyDamage(target,10,target.id);
     }
    }
   }
   combat.onDefeat=(target,id)=>{
    if(activeRaid&&id===raidId){const r=yardLedger.stationCity("starway-industry-raid-failed",{raidId:raid.id,orbitBody:body,destroyed:true});if(r?.message)log(r.message);}
    else carrierGuild.defeat(body,id);conquestDirty=true;
   };
   combat.onEscortTick=(step,ship,contacts)=>{if(localOrbit)carrierGuild.escortTick(body,step,ship,contacts);};
  }
  if(voyage.carrierDocking?.visitor){
   voyageUI?.render(0);shipInteractionUI?.update();shipCombatUI?.update(0,{vr:source==="xr"});
   $("action-pad").hidden=true;
   const traveledM=carrierPortUI?.update(dt,source==="xr"?xrFrameInput||{}:inputVector(true),source==="xr")||0;
   $("stick-area").hidden=source==="xr"||controlMode!=="stick"||!carrierPortUI?.walking()||!!voyage.carrierDocking.visitor.monitorRide;
   if(source==="window"){renderer.frame(controller,dt);requestAnimationFrame(doFrame);}
   return {traveledM,altitudeM:1.62,blocked:false,indoor:true,onShip:true};
  }
  carrierPortUI?.update(0);
  // Apply ship-local Quest walking in the ordinary voyage AND crew-test scene.
  // The caller also receives the actual displacement for XR diagnostics.
  const shipMove=source==="xr"?applyShipVRWalk(voyage,dt,xrFrameInput):null;
  if(crewTestState){
   if(!crewTestState.visitor&&!sharedCrew.flying&&!sharedCrew.guest)voyage.tickAirlock?.(dt);
   voyageUI?.render(dt);
   if(!crewTestState.visitor&&!sharedCrew.guest&&!$("avatar-v10-dialog").open)voyage.interior.greetings.advance(voyage.interior,shipWorldDt,crewAvatarReady,{status:voyage.status,autopilot:voyage.autopilot,voyage:sharedCrew.flying?voyage:undefined});
   crewVoice?.observe(voyage.interior);
   // XR owns its own stereo draw frame. Never start extra window RAF loops.
   if(source==="window"){renderer.frame(controller,dt);shipCombatUI?.update(0,{vr:false,mechanismDt:dt});requestAnimationFrame(doFrame);}
   return shipMove||{traveledM:0,altitudeM:1.62,blocked:false,indoor:true,onShip:true};
  }
  if(!$("avatar-v10-dialog").open)voyage.interior?.greetings.advance(voyage.interior,shipWorldDt,crewAvatarReady,{status:voyage.status,autopilot:voyage.autopilot,voyage,combat,conquest:!!carrierGuild.conquest.active||!!combat?.groundRadar.active||!!enemyWaveState().encounter?.waveRunning,notify:log,firstOfficer:carrierGuild.firstOfficer,officerContext:officerContext()});
  if(voyage.isGrounded?.()&&!crewTestState){
   advanceSurfaceSecurity(voyage,combat,shipWorldDt);
   voyage.interior.security.advance(shipWorldDt,voyage,combat,SHIP_CREW,{alert:!!combat?.groundRadar.active||!!enemyWaveState().encounter?.waveRunning||!!carrierGuild.conquest.active,
    training:(!monitorEdition||!monitorLesson||monitorLesson.stage==="done")&&!!voyage.powerOn&&!voyage.autopilot});
   if(surfaceShip?.securityArmory.portable)for(const m of voyage.interior.crew){const g=surfaceShip.securityArmory.members[m.id];if(g?.flash>0)m.securityStatus=PORTABLE_GEAR[g.equipped].name+" 使用中";}
   advanceCrewSortie(shipWorldDt);
  }
  crewPanel?.update();
  crewVoice?.observe(voyage.interior);
  // Only the ship clock runs during transit. Ground AI, law, tides and
  // terrain streaming remain at their saved planet until actual landing.
  if(source==="window"||source==="xr"){
   if(voyage?.kind==="surface-to-surface"&&["entry","atmosphere","vtol","touchdown"].includes(voyage.status)&&
      (!shipArrivalPreview||shipArrivalPreview.bodyId!==voyage.flightBodyId||!voyage.landingSite)){
    try{prepareShipArrival();}
    catch(error){
     voyage.status="orbit";voyage.stageProgress=0;
     log("着陸地点の再取得に失敗："+error.message+"。周回軌道に戻しました。");
    }
   }
   if(voyage.navigationTarget&&voyage.navigationTarget.id!=="planet"){
    const contact=renderer.shipCombat?.allContacts.find(t=>t.id===voyage.navigationTarget.id);
    if(contact)voyage.navigationTarget.position=[...contact.position];
    else{voyage.navigationTarget=null;voyage.setAutopilot(false);log("航行目標を喪失したため自動操縦を停止しました");}
   }
   const previousOffset=voyage.planetOffset;
   const wasWarping=voyage.inWarp;
   if(voyage.interior?.mechEVA){voyage.setAutopilot(false);voyage.throttle=0;voyage.volThrottle=0;}
   const powerFailedBefore=voyage.powerPlant?.failed,powerAvailableBefore=voyage.powerPlant?.available;
   renderer.wingInput=voyageUI?.translationInput()||{};
   const before=voyage.status,dockBefore=voyage.carrierDocking?.stage,portBefore=dockPortId(voyage.carrierDocking),wasDepartureReady=voyage.departureReady,advanced=voyage.tick(shipWorldDt,{...renderer.wingInput,airlockDt:dt});
   if(!wasDepartureReady&&voyage.departureReady)officerContext(voyage).announce("船橋・機関室・加工整備班・保安班、全員着席。発進準備完了、艦長の離陸指示をお待ちします。");
   if(voyage.monitorBelly&&shipArrivalPreview)
    applyEmergencyClearance(voyage,monitorLesson,shipArrivalPreview.terrain,shipArrivalPreview.site,shipArrivalPreview.emergencyClearance);
   if(!powerFailedBefore&&voyage.powerPlant?.failed)log("⚠ 機関士：発電機が過負荷で停止！ 予備電力60秒。推進・火器の負荷を下げてください。");
   if(powerAvailableBefore&&voyage.powerPlant?.available===false)log("⚠ 機関士：予備電力が切れました。修理まで推進とエネルギー兵装を停止します。");
   if(voyage.canOpenHatch?.()&&!voyage.isCarrierDocked?.()&&surfaceShip?.present(solarSystem.currentId)&&surfaceShip.hatchOpen!==voyage.hatchOpen){surfaceShip.hatchOpen=voyage.hatchOpen;renderer.patchKey=null;}
   if(dockBefore!==voyage.carrierDocking?.stage){
    const stage=voyage.carrierDocking?.stage;
    if(stage)log(dockPortName(dockPortId(voyage.carrierDocking))+" 管制："+voyage.phase);
    else if(dockBefore==="depart-exit")log(dockPortName(portBefore)+" 管制：出港完了。手動航行へ復帰しました");
   }
   if(!dockBefore&&!voyage.carrierDocking&&previousOffset&&!wasWarping&&!["entry","atmosphere","vtol","touchdown","landed"].includes(before))voyage.capturePlanetApproach(previousOffset);
   if(!dockBefore&&voyage?.kind==="surface-to-surface"&&voyage.canDirectEntry){
    const entry=finishCelestialVoyage();if(entry?.message)log(entry.message);
   }
   if(voyage?.status==="atmosphere"&&!voyage.monitorBelly&&shipArrivalPreview&&voyage.landingSite){
    const base=voyage.landingSite,r=shipArrivalPreview.terrain.planet.radiusM;
    const point={lat:base.lat+voyage.airNorth/r*180/Math.PI,
     lon:base.lon+voyage.airEast/(r*Math.max(.05,Math.cos(base.lat*Math.PI/180)))*180/Math.PI};
    const ground=terrainSurface(shipArrivalPreview.terrain,point.lat,point.lon);
    const floor=ground.elevationM-base.padElevationM+2;
    const descending=Math.sin(voyage.pitchDeg*Math.PI/180)*voyage.airSpeed+voyage.airVerticalVelocity<0||voyage.fuel===0;
    if(voyage.airAltitude<=Math.max(2.1,floor)){
     voyage.airAltitude=Math.max(2,floor);
     if(descending){
      const landing=finishCelestialVoyage();
      if(!landing.ok){voyage.airAltitude+=20;if(landing.message)log(landing.message);}
     }
    }
   }
   if(advanced.days>0){planet.advance(advanced.days);solarSystem.sync(planet.timeDays);conquestPayroll();}
   if(voyage?.kind==="surface-to-surface"&&before!=="landed"&&voyage.status==="landed"){
    const r=completeShipLanding();
    if(r?.message)log(r.message);
   }
   if(voyage?.isGrounded?.()&&!voyage.isCarrierDocked?.()&&conquestContext().ground){
    const advance=gameDaysForRealSeconds(shipWorldDt,$("days-per-second").value);
    const eligible=carrierGuild.data.membership&&conquestContext().nearest?.distance<=CAPTURE_RADIUS;
    if(eligible){planet.advance(advance);solarSystem.sync(planet.timeDays);}
    conquestDefense(eligible?advance:0,shipWorldDt>0,shipWorldDt,dt);
   }
   if(source==="window"){
    renderer.frame(controller,dt);
    voyageUI?.render(dt);shipInteractionUI?.update();
    shipCombatUI?.update(shipWorldDt,{vr:false,mechanismDt:dt});
   }
   if((voyage?.isCarrierDocked?.()||voyage?.kind==="surface-to-surface")&&voyage.canDisembark()&&!voyage.interior.buggyMounted&&voyage.interior.z>EXIT_RAMP.end-.08){
    const leave=shipEgress();if(leave?.message)log(leave.message);
    if(source==="window")requestAnimationFrame(doFrame);
    return {forward:0,strafe:0,turn:0,traveledM:0,altitudeM:2.5,blocked:false};
   }
   $("mode").textContent="🚀 惑星間航行・"+voyage.phase;
   if(source==="window")requestAnimationFrame(doFrame);
  }
  return shipMove||{forward:0,strafe:0,turn:0,traveledM:0,altitudeM:1.62,
   blocked:false,indoor:true,onShip:true};
 }
 carrierPortUI?.update(0);
 if(controller&&renderer){
  const onTrain=Boolean(railway?.boarded),onFerry=Boolean(ferry?.boarded),
   inConcourse=Boolean(railway?.concourse===activeSettlementId&&!railway?.platform&&!onTrain);
  const vrRestraintReason=law?.custody?"衛兵による勾留（治安・手配で保釈／服役）":
   railwaySecurity?.jailed?"駅留置所で勾留（罰金／服役）":
   law?.pendingDeath?"後継者の選択待ち":law?.gameOver?"ゲームオーバー":null;
  const detained=Boolean(vrRestraintReason);
  // In custody the avatar can walk inside the locked room, but may not
  // move its planetary coordinates or perform world actions.
  const jailStunned=Boolean((law?.custody||railwaySecurity?.jailed)&&renderer.custodyCell&&
   renderer.captureFX&&renderer.captureFX.elapsed<renderer.captureFX.duration);
  const jailCellActive=Boolean((law?.custody||railwaySecurity?.jailed)&&renderer.custodyCell&&!jailStunned);
  const acceptsWorldInput=(!detained||jailCellActive)&&$("asset-studio").hidden&&!designStudio?.active&&$("book-overlay").hidden&&$("life-overlay").hidden&&$("town-interaction-panel").hidden&&$("railway-panel").hidden&&$("harbor-panel").hidden;
  const buggyDriving=!!hangarBuggy?.surfaceDriving;
  const input=acceptsWorldInput&&!buggyDriving?inputVector():{forward:0,strafe:0,turn:0};
  // One load-based movement speed for VR stick, desktop and walk-to.
  if(squad?.frontier){
   const stance=avatarDailyAvailable()?avatarDailyState.action:null;
   const speedFactor=stance==="crouch"?.45:stance==="run"||keys.has("shift")?1.65:1;
   controller.walkSpeed=5*vrLoadSpeedFactor(squad.frontier.loadKg("player"))*speedFactor;
  }
  // Never request Quest input from window RAF: deliver it directly with the
  // immersive XR animation frame, so there is no stale-polling race.
  const xrAxes=buggyDriving?null:source==="xr"?xrFrameInput:xrUI?.inputVector?.();
  if(xrAxes&&(!detained||jailCellActive)){
   // The Quest stick owns VR movement; never mix desktop camera/touch axes.
   input.forward=xrAxes.forward;
   input.strafe=xrAxes.strafe;
   input.turn=xrAxes.turn;
  }
  if(onTrain&&!jailCellActive)railway.walk(dt,input);
  if(onFerry&&!jailCellActive)ferry.walk(dt,input);
  if(inConcourse&&!jailCellActive)railway.walkConcourse(dt,input);
  if(townLife.inside&&!jailCellActive)townLife.walk(dt,input);
  // Only the physical on-screen stick is screen-relative. Preserve VR axes,
  // keyboard walking, vehicle steering and scripted/automatic destinations.
  if(!buggyDriving&&source!=="xr"&&acceptsWorldInput&&stickPointer!==null&&controlMode==="stick"&&
     !detained&&!onTrain&&!onFerry&&!inConcourse&&!townLife.inside&&
     !marine?.boarded&&!marine?.cabinId&&!fauna?.mount&&
     controller.altitudeM<=12.01&&renderer.cameraController.mode!=="free"){
   const facing=screenStickFacing(stick,controller.yaw,
     stickHeadingYaw??screenHeadingForStick(renderer.cameraController,controller.yaw),dt);
   if(facing.active){
    const raw=joystickMovement(stick);
    input.forward+=facing.forward-raw.forward;
    input.strafe+=facing.strafe-raw.strafe;
    controller.turn(facing.turn);
    if(monitorEdition)renderer.cameraController.config.yawOffset=0;else keepStickCameraHeading(renderer.cameraController,facing.turn);
   }
  }
  const ship=marine?.boarded;
  const onShip=!detained&&ship?.kind==="sailing_ship"&&marine.shipboard.shipId===marine.boardedId;
  if(onShip){
   for(const message of marine.shipboard.advance(dt,
    renderer.cameraController.mode==="free"?{forward:0,strafe:0,turn:0}:input,{worldDt}))log(message);
   if(marine.shipboard.player.moving&&life.activity!=="idle"){
    life.activity="idle";life.activityFurnitureId=null;marine.cabinActivity="idle";
   }
  }
  const helming=onShip&&marine.shipboard.canHelm();
  // When walking on deck, input belongs to the pedestrian, not the hull.
  // With an NPC at the wheel, the ship follows its cruise/course instructions.
  const travelInput=detained||onTrain||onFerry||inConcourse?{forward:0,strafe:0,turn:0}:onShip?{
    forward:running&&helming&&ship.cruise&&!ship.anchor?1:helming&&marine.shipboard.helmId==="player"?input.forward:0,
    strafe:0,
    turn:helming&&marine.shipboard.helmId==="player"?input.turn:0
   }:marine?.cabinId?
    {forward:running&&ship?.cruise&&!ship.anchor?1:0,strafe:0,turn:0}:
    running&&ship?.kind==="sailing_ship"&&ship.cruise&&!ship.anchor&&
     ship.sailTrim>0&&Math.abs(input.forward)<.1?{...input,forward:1}:input;
   const previous={x:controller.x,z:controller.z,lat:controller.lat,lon:controller.lon};
  const manualLead=buggyDriving||!detained&&!onTrain&&!onFerry&&!inConcourse&&!townLife.inside&&!marine?.shipboard?.active&&!marine?.cabinId&&(Math.abs(input.forward)+Math.abs(input.strafe)+Math.abs(input.turn)>.1);
   if(manualLead){
    cancelHarvestOrder("player");
    if(actions.active?.kind==="mine"){actions.active=null;actions.message="採掘を中断しました";}
   }
  const priorResources={...actions.resources};
   const hpBefore=new Map(squad.agents.map(a=>[a.id,a.id==="player"?battle.playerHp:a.hp]));
  marine?.update(0,controller,terrain);
  controller.boatSpeed=marine?.sailingSpeed()??4.2;
  controller.mountRiding=Boolean(fauna?.mount)&&controller.travelMode==="walk";controller.walkSpeed=fauna?.speed()??5;
  for(const agent of squad?.agents||[])agent.control.placedWalls=constructions.structures;
  // Crew use the local vessel walk map, never inland auto-harvest while afloat.
  if(!onShip&&!onTrain&&!onFerry&&!inConcourse&&!detained){
   if(worldActive&&conquestGround())advanceGroundCrew(squad,battle,{enabled:groundCrewFollow,conquest:!!carrierGuild.conquest.active});
   squad?.advance(worldDt,{manualLead,eligible:a=>!monitorEdition||!monitorLesson||monitorLesson.stage==="done"||a.id==="player"||a.id==="scout"});
  }
  if(worldActive&&conquestGround())advanceCrewMining(worldDt);
  crewPanel?.update();
  if(worldActive){
   for(const a of squad?.agents||[]){
    if(a.id==="player")continue;
    const prior=lastNpcStatus.get(a.id),now=a.status||"";
    if(now!==prior){
     const found=now.match(/(木材|石材)\s*\+(\d+)/);
     if(found)worldUI?.float({kind:"gain",actorId:a.id,
      text:"+"+found[2]+" "+(found[1]==="木材"?"🪵 木材":"🪨 石材")});
     lastNpcStatus.set(a.id,now);
    }
   }
  }
  frontierUI?.updateCamera();
  // VR locomotion moves the avatar even when desktop free-camera is selected.
  if(buggyDriving){controller.clearMoveTarget();}
  else if(jailCellActive){
   // Detention pauses the planet, not the cell. Do not update planet position.
   if(custodyFacility){
    const events=advanceCustodyFacility(custodyFacility,dt);
    for(const event of events){
     log("🛡️ 看守「"+event.message+"」");
     if(xrUI?.mode==="vr")vrCustodySay(event.message);
    }
    // During climbing, freeze horizontal walking; after release descend by gravity.
    if(custodyFacility.door>.88&&custodyClimbHeld(custodyClimb))
     releaseAllCustodyBars(custodyClimb);
    // Ledge only accepts stepping back into the cell, never through bars.
    stepOffCustodyLedge(custodyClimb,custodyFacility.player,input);
    const falling=settleCustodyBarClimb(custodyClimb,custodyFacility.player,dt);
    if(custodyClimbHeld(custodyClimb)||custodyClimb.active){
     custodyFacility.player.yaw+=clamp(input.turn,-1,1)*1.7*dt;
     custodyFacility.player.moving=falling>.00001;
     custodyFacility.player.movedM=falling;
     custodyFacility.player.blocked=false;
     renderer.custodyCell=custodyFacility.player;
    }else renderer.custodyCell=walkCustodyFacility(custodyFacility,input,dt);
    renderer.custodyFacility=custodyFacility;
    if(custodyFacility.elapsedSinceSave>=8||events.length){
     custodyFacility.elapsedSinceSave=0;saveCustodyFacilityJournal();updateCustodyFacilityPanel();
    }
   }else renderer.custodyCell=walkCustodyCell(renderer.custodyCell,input,dt);
   controller.update(dt,{forward:0,strafe:0,turn:0});
  }else if(renderer.cameraController.mode==="free"&&!renderer.playerPortableAimActive&&xrUI?.mode!=="vr"){
   renderer.cameraController.pan(dt,marine?.cabinId||townLife.inside||inConcourse||onFerry?0:input.forward,marine?.cabinId||townLife.inside||inConcourse||onFerry?0:input.strafe);
   controller.update(dt,onShip?{...travelInput,turn:0}:{
    forward:running&&ship?.cruise&&!ship.anchor?1:0,strafe:0,turn:0
   });
  }else controller.update(dt,townLife.inside||onTrain||onFerry||inConcourse?{forward:0,strafe:0,turn:0}:travelInput);
  // Lower a spacecraft onto the ground while the player descends with it.
  if(["landing","recall"].includes(surfaceShip?.flight)&&controller.altitudeM<=300){
   if(surfaceShip.tick(worldDt)){
    renderer.patchKey=null;
    log("🛬 副官が宇宙船を着陸させました。船尾に回るとハッチを開けられます。");
    surfaceShipUI?.update(true);
   }
  }
  // Fuselage collision while walking on a planetary surface. Hatch remains
  // accessible at the rear, just outside the impassable pressure hull.
  if(!buggyDriving&&surfaceShip?.present(planet.id)&&controller.altitudeM<=12.01&&
     !onShip&&!onTrain&&!onFerry&&!inConcourse&&!townLife.inside&&!detained){
   const position=crewShipFrame(controller,surfaceShip);
   if(position){
    const dx=controller.x-position.x,dz=controller.z-position.z,angle=surfaceShip.yaw||0;
    const lx=dx*Math.cos(angle)-dz*Math.sin(angle),lz=dx*Math.sin(angle)+dz*Math.cos(angle);
    const entry=controller.nearGround&&controller.travelMode==="walk"&&!fauna?.mount&&!marine?.cabinId&&controller.moving&&renderer.cameraController.mode!=="free"?
     pedestrianRampEntry(previous,controller,{x:position.x,z:position.z,yaw:angle},surfaceShip.hatchOpen):null;
    if(entry){const boarded=boardSurfaceStarship(entry);if(boarded.ok){log(boarded.message);if(source==="window")requestAnimationFrame(doFrame);return {forward:0,strafe:0,turn:0,traveledM:0,altitudeM:1.62,blocked:false,indoor:true,onShip:true};}}
    if(Math.abs(lx)<SHIP_HALF_WIDTH+.1&&lz> -13.3&&lz<SHIP_STERN){
     controller.x=previous.x;controller.z=previous.z;
     controller.lat=previous.lat;controller.lon=previous.lon;
     controller.moving=false;controller.blocked=true;controller.clearMoveTarget();
    }
   }
  }
  if(worldActive&&!buggyDriving&&!jailCellActive&&controller.altitudeM<=12&&controller.travelMode==="walk"&&!onTrain&&!onFerry&&!inConcourse&&!onShip&&!townLife.inside){
   carrierGuild.land(solarSystem.currentId);carrierGuild.survey(solarSystem.currentId,Math.hypot(controller.x-previous.x,controller.z-previous.z));
  }
  if(!buggyDriving&&!jailCellActive&&controller.moving&&controller.altitudeM<=12&&controller.travelMode==="walk"&&
      !onTrain&&!onFerry&&!inConcourse&&!onShip&&!marine?.cabinId&&!townLife.inside){
   if(footVoyage?.advance(controller.lat,controller.lon,terrain.planet.radiusM))
    log("🌍 徒歩で惑星を一周しました！ 周回記録をセーブできます");
  }
  if(source==="xr")xrMoveResult={
   forward:input.forward,strafe:input.strafe,turn:input.turn,
   traveledM:jailCellActive?renderer.custodyCell.movedM:Math.hypot(controller.x-previous.x,controller.z-previous.z),
   altitudeM:controller.altitudeM,blocked:jailCellActive?renderer.custodyCell.blocked:Boolean(controller.blocked),
   detained,jailWalkable:jailCellActive,jailStunned,
   barClimbing:Boolean(jailCellActive&&(custodyClimbHeld(custodyClimb)||custodyClimb.mantle)),
   barFootBraced:Boolean(jailCellActive&&custodyClimb.footBraced),
   barOnLedge:Boolean(jailCellActive&&custodyClimb.onLedge),
   barHeightM:jailCellActive?Math.max(0,(renderer.custodyCell?.y??BAR_FLOOR_Y)-BAR_FLOOR_Y):0,
   restraintReason:vrRestraintReason,indoor:Boolean(townLife.inside||onTrain||onFerry||inConcourse||marine?.cabinId),
   onShip:Boolean(onShip),rts:Boolean(rtsMode)
  };
  for(const event of railwaySecurity?.advance(worldDt,{
   stationId:activeSettlementId,x:controller.x,z:controller.z,
   stamina:squad.frontier.person("player").stamina,
   eligible:activeSettlementId!=="wilderness"&&controller.altitudeM<=12&&!onTrain&&!onFerry&&!inConcourse&&!detained&&!townLife.inside&&!marine?.cabinId&&
    !marine?.boarded&&controller.travelMode==="walk"
  })||[])handleRailwaySecurityEvent(event);
  renderer.railwaySecurity=railwaySecurity;
  if(worldActive&&law&&activeSettlementId!=="wilderness"&&!law.custody&&!law.pendingDeath&&!law.gameOver){
    const vitals=squad.frontier.person("player");
    const events=law.advance(worldDt,{day:planet.timeDays,settlementId:activeSettlementId,
      x:controller.x,z:controller.z,stamina:vitals.stamina,hp:battle.playerHp,
      playerEligible:railwaySecurity?.state==="clear",
      armedWeapons:frontierUI?.armedWeapons("player")||[],
      restrictedZone:Boolean(GUARD_POSTS[activeSettlementId]&&
       Math.hypot(controller.x-GUARD_POSTS[activeSettlementId].x,
                  controller.z-GUARD_POSTS[activeSettlementId].z)<5),
      hostiles:battle.enemies,passable:guardGroundPassable,
      eligible:controller.altitudeM<=12&&!townLife.inside&&!railway?.boarded&&!ferry?.boarded&&!marine?.boarded});
    for(const event of events){
      if(event.type==="guardAttack"){
       const enemy=battle.enemies.find(e=>e.id===event.targetId&&e.hp>0);
       if(enemy){const hit=battle.damage(enemy,event.damage);
        log(event.message+"：-"+hit.damage+" HP"+(hit.defeated?"（撃破）":""));
        worldUI?.float({kind:"damage",text:"−"+hit.damage,enemyId:enemy.id});}
       continue;
      }
      if(event.message)log(event.message);
      if(event.type==="guardHit"){
        vitals.stamina=Math.max(0,vitals.stamina-event.staminaDamage);
        battle.playerHp=Math.max(0,battle.playerHp-event.hpDamage);
        worldUI?.float({kind:"hurt",text:"−"+event.staminaDamage+" ⚡ / −"+event.hpDamage+" HP",actorId:"player"});
        if(vitals.stamina<=0&&battle.playerHp>0){const arrest=law.detain(activeSettlementId);if(arrest)events.push(arrest);}
      }
      if(event.type==="detained"){
        beginCustody("law");
        lawUI?.closeEncounter();
      }
      if(event.speech&&event.speakerId)worldUI?.speak(event.speakerId,event.speech,5.5);
      if(event.type==="challenge"||event.type==="territoryWarning")lawUI?.openEncounter(event);
      if(event.type==="complied")lawUI?.closeEncounter();
      if(["challenge","territoryWarning","complied","detained"].includes(event.type))
       lawUI?.refresh();
    }
    if(events.length)saveLawJournal();
  }
  marine?.update(worldDt,controller,terrain);
  if(onShip){
   // Keep the squad's world-space controls co-located with moving ship for RTS,
   // interaction radius and inherited outfit/character identity.
   for(const a of squad.agents.slice(1)){
    const onboard=marine.shipboard.member(a.id);
    if(!onboard)continue;
    const place=shipLocalToWorld(controller.x,controller.z,controller.yaw,onboard.x,onboard.z);
    a.control.x=place.x;a.control.z=place.z;
    const geo=controller.locationAt(place.x,place.z);
    a.control.lat=geo.lat;a.control.lon=geo.lon;
    a.control.yaw=controller.yaw+onboard.yaw;
    a.control.moveTarget=null;a.control.travelMode="boat";
   }
  }
  if(worldActive){
   const fishingEvent=marine?.tickFishing(worldDt,planet.seed);
   if(fishingEvent)log(fishingEvent.message);
   if(marine?.justCompletedLap){
    log("🌐 惑星一周達成！ 出発地点の海域に戻りました（"+marine.voyage.laps+"周）");
    worldUI?.float({kind:"gain",text:"🌐 世界一周！",actorId:"player",duration:4});
    saveMarineJournal();
   }
   if(marine?.boarded?.kind==="sailing_ship"){
    voyageSaveElapsed+=worldDt;
    if(voyageSaveElapsed>10){voyageSaveElapsed=0;saveMarineJournal();}
   }
  }
  if(worldActive){
   const vehicle=hangarBuggy?.surfaceDriving?hangarBuggy.surfaceRenderPose():null;
   fauna?.advance(worldDt,controller,faunaGroundPassable,vehicle&&!(vehicle.lift>2)?vehicle:null,{planet,terrain,weather});
   processTracking(worldDt);processHarvestOrders();processArrowPickups();
  }
  const transition=access.guard(previous,controller);
   if(transition==="enter")log("🏠 ドアを通って小屋に入りました。");
   if(transition==="exit")log("🌿 ドアから小屋の外に出ました。");
   if(life.guardCamp(controller)==="exit")log("⛺ テントの外に出ました。");
   if(access.pendingDoorId&&!access.inside&&controller.nearGround){
    const b=access.find(access.pendingDoorId);
    if(!b)access.pendingDoorId=null;
    else if(Math.hypot(controller.x-b.x,controller.z-b.z-HUT.halfDepth-.13)<=HUT.reach){
     access.pendingDoorId=null;if(!b.doorOpen)log(access.toggle(b,controller).message);
    }else if(!controller.moveTarget)access.pendingDoorId=null;
   }
   renderer.interiorBuildingId=access.insideId;
   frontierUI?.updateTarget();
   const attackInProgress=actions.active;
   const completed=actions.advance(dt);
   if(worldActive&&attackInProgress?.kind==="bow"&&!attackInProgress.arrowReleased&&
     attackInProgress.time/attackInProgress.duration>=.81){
    attackInProgress.arrowReleased=true;
    launchArrow(squad.get("player"),attackInProgress);
   }
   if(worldActive&&battle){
    battle.advance(worldDt,controller,attackInProgress,squad,{
      guardTargets:law.guardTargets(activeSettlementId),
      onMechHit:(amount,e)=>{const p=activeMechPose();if(!p)return null;const limit=e.type==="mech"?22:3;if(Math.hypot(p.x-e.x,p.z-e.z,p.lift??0)>limit)return {miss:true};return e.type==="mech"?mechEnemyAttack(p,e,[e.x,(surfaceHeight(controller,e.x,e.z)??0)+3.5,e.z],amount):damageActiveMech(amount,p,[e.x,p.y+2.7,e.z]);},
      onGuardHit:(id,damage)=>{
       const hit=law.damageGuard(activeSettlementId,id,damage,{source:"enemy"});
       if(hit.ok)saveLawJournal();
       return hit;
      }
     });
    battle.advanceAllies(worldDt,squad,{launchArrow:(soldier,target)=>{
     if(!frontierUI?.hasTacticalArrow(soldier.id))return false;
     const shot=launchArrow(soldier,{targetId:target.id});
     if(shot)frontierUI.consumeTacticalArrow(soldier.id);
     return Boolean(shot);
    }});
    for(const hit of attackInProgress?.kind==="bow"?[]:battle.resolveAttack(attackInProgress,controller)){
     log("🎯 "+hit.message);
     worldUI?.float({kind:hit.guarded?"guard":"damage",
      text:(hit.guarded?"🛡️ −":"−")+hit.damage+(hit.defeated?" ✦":""),enemyId:hit.id,duration:1.4});
    }
    // Resolve guard damage at the actual impact frame, not every redraw.
    if(attackInProgress&&["sword","axe","spear","greatsword"].includes(attackInProgress.kind)
      &&attackInProgress.time/attackInProgress.duration>=.62&&lastGuardStrike!==attackInProgress){
      lastGuardStrike=attackInProgress;
      const kind=attackInProgress.kind,variant=attackInProgress.variant||"overhead";
      const guards=law.guardTargets(activeSettlementId);
      let targets=[];
      if(kind==="spear"||kind==="greatsword"){
       targets=sweptWeaponContacts(controller,guards,kind,variant==="combo"?"overhead":variant)
         .map(c=>c.target);
      }else{
       const range=kind==="axe"?2.7:2.6,arc=variant==="sweep"?1.65:1.05;
       targets=guards.filter(g=>{
        const dx=g.x-controller.x,dz=g.z-controller.z;
        const bearing=Math.atan2(dx,dz)-controller.yaw;
        return Math.hypot(dx,dz)<range+g.radius&&
         Math.abs(Math.atan2(Math.sin(bearing),Math.cos(bearing)))<arc;
       });
      }
      for(const guard of targets.slice(0,3)){
       const damage=kind==="spear"||kind==="greatsword"?
         contactDamage(kind,variant==="combo"?"overhead":variant):kind==="axe"?22:18;
       const result=law.damageGuard(activeSettlementId,guard.id,damage,
        {attackerX:controller.x,attackerZ:controller.z});
       if(result.ok){log("⚔️ "+result.message);
        worldUI?.float({kind:"damage",text:"−"+damage,enemyId:guard.id});
        saveLawJournal();}
      }
      // The railway officer has a real collider and HP, just like town guards.
      const officer=railwaySecurity?.wanted?railwaySecurity.guard:null;
      if(officer){
       const dx=officer.x-controller.x,dz=officer.z-controller.z;
       const distance=Math.hypot(dx,dz),bearing=Math.atan2(dx,dz)-controller.yaw;
       const style=variant==="combo"?"overhead":variant;
       const weaponHit=["spear","greatsword"].includes(kind)?
        sweptWeaponContacts(controller,[{id:"rail-officer",x:officer.x,z:officer.z,
         radius:.56,hp:officer.hp}],kind,style).length>0:
        distance<(kind==="axe"?3.25:3.15)&&
         Math.abs(Math.atan2(Math.sin(bearing),Math.cos(bearing)))<(style==="sweep"?1.65:1.05);
       if(weaponHit){
        const damage=["spear","greatsword"].includes(kind)?contactDamage(kind,style):kind==="axe"?22:18;
        const hit=damageRailwayGuard(damage,{attackerX:controller.x,attackerZ:controller.z});
        if(hit?.ok)log("⚔️ "+hit.message);
       }
      }
    }
    for(const attack of battle.consumeEnemyHits().slice(0,5)){
     log("🛡️ "+attack.message);
     worldUI?.float({kind:"hurt",text:"−"+attack.damage+" HP",
      ...(attack.guardId?{enemyId:attack.guardId}:{actorId:attack.actorId||"player"}),duration:1.45});
     if(!attack.guardId&&(!attack.actorId||attack.actorId==="player"))renderer.playerHitSeconds=.48;
    }
    for(const event of battle.consumeTacticalEvents().slice(0,6)){
     worldUI?.float({kind:event.kind==="heal"?"heal":"damage",
      text:(event.kind==="heal"?"+":"−")+event.amount,
      actorId:event.actorId,enemyId:event.enemyId,duration:1.1});
    }
    // Hit-flash visual timer is updated outside the running-only branch.
   }
   if(worldActive&&projectiles){
    const events=projectiles.advance(worldDt,{
     groundHeight:terrainAt,
     trees:renderer.resourceNodes||[],
     buildings:actions.structures,
     enemies:[...battle.enemies,...law.guardTargets(activeSettlementId),
       ...(railwaySecurity?.wanted&&railwaySecurity.guard?[{
        ...railwaySecurity.guard,id:"railway-security:"+activeSettlementId,type:"railsecurity",
        radius:.56,height:2.1}]:[])],
     onEnemyHit:(enemy,damage)=>{
       if(enemy.type==="railsecurity")return damageRailwayGuard(damage);
       if(enemy.type!=="lawguard")return battle.damage(enemy,damage);
       const result=law.damageGuard(activeSettlementId,enemy.id,damage);
       if(result.ok)saveLawJournal();
       return result;
      }
    });
    for(const event of events){
     if(event.hit){
      log("🎯 "+event.hit.message);
      worldUI?.float({kind:event.hit.guarded?"guard":"damage",
       text:"−"+event.hit.damage+(event.hit.defeated?" ✦":""),enemyId:event.hit.id,duration:1.4});
     }else if(event.surface==="target")log("🎯 的に矢が命中しました。タップして回収できます。");
    }
   }
   if(worldActive){
    for(const [kind,label] of Object.entries(resourceNames)){
     const delta=(actions.resources[kind]||0)-(priorResources[kind]||0);
     if(delta>0)worldUI?.float({kind:"gain",text:"+"+delta+" "+label,actorId:"player",duration:1.6});
    }
   }
   for(const hut of actions.structures.filter(h=>h.progress>=1))life.ensureHut(hut);
   life.advance(dt,onTrain?false:onShip?marine.shipboard.player.moving:controller.moving);
   if(worldActive){
    for(const actor of squad.agents){
     const p=squad.frontier.person(actor.id),actualHp=actor.id==="player"?battle.playerHp:actor.hp;
     const damage=Math.max(0,(hpBefore.get(actor.id)??actualHp)-actualHp);
     const outcome=advanceVitals(p,dt,{hp:actualHp,maxHp:actor.id==="player"?100:actor.maxHp,
      moving:Boolean(onShip?(marine.shipboard.member(actor.id)?.moving||false):actor.control.moving),
       working:Boolean(!onShip&&(actor.task||actor.id==="player"&&actions.active)),
      resting:actor.task?.kind==="rest_home",damage,externalStamina:true});
     if(actor.id==="player")battle.playerHp=outcome.hp;
     else actor.hp=outcome.hp;
    }
    if(battle.playerHp<=0&&!law.pendingDeath&&!law.gameOver){
      const heirs=law.die({cause:"戦闘による死亡"});
      running=false;simWorld.clock.paused=true;saveLawJournal();lawUI?.refresh();
      document.getElementById("law-panel").hidden=false;
      log(heirs.length?"🪦 主人公死亡。治安・手配パネルから継承者を選択してください。":"🪦 継承者がいません。ゲームオーバーです。");
    }
    vitalsSaveElapsed+=worldDt;
    if(vitalsSaveElapsed>=10){vitalsSaveElapsed=0;saveLifeJournal();saveLawJournal();}
   }
   // Lifestyle uses an inverse hunger gauge: 100 means very hungry.
   life.stats.hunger=100-squad.frontier.person("player").hunger;
   life.stats.stamina=squad.frontier.person("player").stamina;
   renderer.sceneLife=life;
  if(completed){
    if(completed==="axe"||completed==="mine"||completed==="saw"){
     if(attackInProgress?.resourceNode){
      const target=attackInProgress.resourceNode;
      const inReach=completed!=="mine"||(surfaceMiningAllowed()&&miningDistance(controller,target)<=MINING_REACH_M&&
       renderer.resourceNodes.some(n=>n.id===target.id));
      const node=inReach?harvest.visual(target):null;
      const result=node?(completed==="saw"?harvest.cutLog(node,attackInProgress.cutLengthM||1):harvest.hit(node,completed)):{ok:false,message:"採集済み"};
      if(result.ok){updateHarvestWorld(result,attackInProgress.resourceNode);if(completed==="mine")carrierGuild.mine(solarSystem.currentId,Object.values(result.drops||{}).reduce((a,b)=>a+b,0));}
      if(!result.ok||result.stage==="collected"){finishResource("player",target,result.ok);if(!result.ok)log(inReach?result.message:"採掘の範囲から外れました。");}
     }
     else log("採集対象がありません。木や石をタップするか、近づいて道具を使用してください。");
    }else if(completed==="dig"||completed==="fill")doEarthwork(completed,attackInProgress?.earthwork);
    else log(actions.message);
    saveLifeJournal();
   }
  const ferryTimeBefore=planet.timeDays*1440;
  if(worldActive)universe.advance(worldDt);
  if(worldActive&&enemyWaveState().encounter)advanceSurfaceSecurity(null,null,worldDt);
  conquestDefense(worldActive?Math.max(0,planet.timeDays-ferryTimeBefore/1440):0,worldActive,worldDt,dt);conquestPayroll();
  if(onFerry&&worldActive){
   const target=ferry.boarded.destinationId,offset=target==="central"?0:60;
   const nextArrival=offset+120*Math.ceil((ferryTimeBefore+.001-offset)/120);
   if(ferryTimeBefore<nextArrival&&planet.timeDays*1440>=nextArrival){
    planet.timeDays=(nextArrival+.12)/1440;
    running=false;simWorld.clock.paused=true;saveFerryJournal();
    log("⚓ 客船が"+(WHARVES.find(w=>w.id===target)?.name||"目的地")+
     "に入港しました。時間を停止しました。乗船パネルから下船できます。");
   }
  }
  for(const event of railway?.advance(planet.timeDays)||[]){
   if(event.type==="arrival")handleRailwayArrival(event);
  }
  renderer.trainInterior=railway?.boarded?railway.status(planet.timeDays):null;
  renderer.railJourney=railway?.boarded?{
   pose:railwayJourneyPose(terrain,
    settlementLocations||=settlementDestinations(terrain),renderer.trainInterior,planet.timeDays),
   locations:settlementLocations
  }:null;
  try{
   // The hit overlay fades even when imprisonment pauses game simulation.
   if(renderer.playerHitSeconds>0)
    renderer.playerHitSeconds=Math.max(0,renderer.playerHitSeconds-dt);
   // While the headset owns the WebGL framebuffer, its XR animation callback
   // renders both eyes. The existing RAF still runs simulation and HUD logic.
   const captureWasPlaying=Boolean(renderer?.captureFX&&
    renderer.captureFX.elapsed<renderer.captureFX.duration);
   const next=xrUI?.active?displayMode:renderer.frame(controller,dt);
   if(captureWasPlaying&&renderer.captureFX.elapsed>=renderer.captureFX.duration){
    if(law?.custody)lawUI?.open();
    if(railwaySecurity?.jailed)updateRailwaySecurityHUD();
   }
   orbitalCitiesUI?.setActive(next==="orbit"&&!activeMechPose());
   if(next==="orbit"&&!activeMechPose())orbitalCitiesUI?.frame(renderer.orbitCityMarkers(orbitalCitiesUI.destinations));
   updateActorMarker(renderer.actorMarker);
   updateOrbitLandingMarker(activeMechPose()?null:renderer.screenLanding);
   updateDescentOverlay(controller.altitudeM);
   updateRtsMarkers(renderer.screenActors);
   worldUI?.frame(dt); // Fade damage and speech while jailed/paused.
   $("world-hit-flash").style.opacity=String(Math.min(.85,Math.max(0,(renderer.playerHitSeconds||0)/.48))*.83);
   if(next!==displayMode){
    displayMode=next;
    $("mode").textContent=next==="orbit"?"宇宙・惑星モード":next==="train-interior"?"列車内モード":
     next==="train-exterior"?"列車追従モード":next==="railway-concourse"?"駅構内・切符売場":
      next==="ferry-interior"?"客船・船内モード":next==="railway-jail"?"駅留置所":
      next==="guard-cell"?"衛兵の牢屋":"地表メッシュモード";
    if(next==="ground")log("地表詳細メッシュへ移行。同じ緯度・経度を使用しています。");
   }
  }catch(e){
   running=false;simWorld.clock.pause();
   $("fatal").hidden=false;$("fatal").textContent="描画エラー: "+e.message;
  }
  frameTime+=dt;frameCount++;
  if(t-lastHud>240){
   updateHUD();
   const fps=frameTime?Math.round(frameCount/frameTime):0;
   renderer.reportFPS(fps,frameTime);
   $("fps").textContent=fps+" fps";
   $("fog-detail").textContent=(renderer.fogMode==="off"?"フォグなし":({auto:"自動",light:"軽量",realistic:"リアル"}[renderer.fogMode]||""))+
     " / "+["高精細","中精細","軽量"][renderer.adaptiveTerrainLOD.level]+
     (renderer.fogMode==="off"?"":" / 視程 約"+Math.round((renderer.lastFog?.endM||0)/100)/10+"km");
   frameTime=0;frameCount=0;lastHud=t;
  }
 }
 wristTime?.afterWorldFrame(worldDt);
 if(source==="window")requestAnimationFrame(doFrame);
 return xrMoveResult;
}
function refreshShipCrewChoices(){
 const board=marine?.shipboard;
 if(!board?.active||!squad)return;
 const members=[{id:"player",name:squad.get("player")?.name||"自分"},
  ...board.crew.filter(c=>squad.get(c.id)).map(c=>({id:c.id,name:squad.get(c.id).name}))];
 const key=members.map(c=>c.id+":"+c.name).join("|");
 for(const id of ["marine-helm-member","marine-talk-member"]){
  const field=$(id);
  if(field.dataset.roster!==key){
   const old=field.value;
   field.replaceChildren(...members.filter(c=>id!=="marine-talk-member"||c.id!=="player")
    .map(c=>{const option=document.createElement("option");option.value=c.id;
     option.textContent=(c.id==="player"?"🧍 ":"👥 ")+c.name;return option;}));
   field.dataset.roster=key;
   if([...field.options].some(o=>o.value===old))field.value=old;
   else field.value=id==="marine-helm-member"?board.helmId:members[1]?.id||"";
  }
 }
}
function updateHUD(){
  if(!voyage?.active)shipCombatUI?.update(0,{vr:false});
  if(solarSystem&&planet)solarSystem.sync(planet.timeDays);
  solarUI?.update();
  celestialSky?.update();surfaceShipUI?.update();
  if(territoryEconomy&&ownerWorld){
   const changed=territoryEconomy.syncOwnerBuildings(ownerWorld);
   const months=territoryEconomy.collectUntil(planet?.timeDays);
   const strategyMonths=factionStrategy?.advanceUntil(planet?.timeDays)||0;
   const bondEvents=territoryEconomy.bonds.settle(planet?.timeDays,townLife);
   if(changed||months||strategyMonths||bondEvents){
    saveTerritoryJournal();if(strategyMonths)saveFactionJournal();
    if(bondEvents){saveTownJournal();townUI?.refresh();}
    territoryUI?.refresh();factionUI?.refresh();
   }
  }
  lawUI?.refresh();
 const g=terrainSurface(terrain,controller.lat,controller.lon);
 const climate=weather.sample(controller.lat,controller.lon,g.elevationM);
 const air=bodyById(planet.id)?.pressure??1;
 $("habitat").textContent=habitatAt(g,planet.id,planet.seed).name;
 $("local-sky").textContent=skyName(climate,air);
 const survey=$("surface-survey");
 if(survey.open)refreshSurvey(survey,{planet,site:g,weather,climate,controller,renderer,fauna,air});
 const isSurface=controller.altitudeM<=12;
  const agent=rtsMode?squad.selectedAgents()?.[0]||squad.get("player"):squad.get("player");
  const person=squad.frontier.person(agent.id);
  const hp=agent.id==="player"?(battle?.playerHp??agent.hp):(agent.hp??100);
  const maxHp=agent.id==="player"?100:(agent.maxHp||100);
  const hpPct=Math.max(0,Math.min(100,Math.round(hp/maxHp*100)));
  const stamina=Math.round(person.stamina||0),mental=Math.round(person.mental??100),hunger=Math.round(person.hunger??78);
  for(const [id,value] of [["avatar-hp",hpPct],["avatar-stamina",stamina],["avatar-mental",mental],["avatar-hunger",hunger]]){
   $(id).value=value;$(id+"-label").textContent=value+"%";
  }
  $("avatar-load").textContent=(squad.frontier.loadKg(agent.id)+(agent.id==="player"?(ownerWorld?.cadCarryUsage().kg||0):0)).toFixed(1)+"kg";
  $("design-inventory-list").hidden=agent.id!=="player";designStudio?.refreshInventory();
   $("vitals-potion").textContent="🧪 薬 ×"+(person.healingPotions??2);
  const backpack=Object.entries(person.inventory||{}).filter(([,n])=>n>0)
   .map(([k,n])=>(resourceNames[k]||k)+" ×"+n);
  if(agent.id==="player"&&marine?.ownedGear?.includes("scuba"))
   backpack.push("🤿 アクアラング ×1"+(marine.diveGear==="scuba"?"（装備中）":"（手持ち）"));
  $("avatar-inventory").textContent=backpack.length?backpack.join(" / "):"リュックは空です（共有資材は下の資材欄）";
 $("coords").textContent=controller.lat.toFixed(5)+"°, "+controller.lon.toFixed(5)+"°";
 const footStatus=$("foot-journey-status");
 if(footStatus&&footVoyage){
  const p=footVoyage.progress(terrain.planet.radiusM);
  const destinations=settlementLocations||[];
  const nearest=destinations.map(place=>({...place,distanceM:seaDistance(
   {lat:controller.lat,lon:controller.lon},place,terrain.planet.radiusM)}))
    .filter(place=>place.distanceM>300).sort((a,b)=>a.distanceM-b.distanceM)[0];
  footStatus.textContent="🚶 徒歩累計 "+(p.distanceM/1000).toFixed(2)+"km / 惑星周回 "+p.laps+"周"+
   (nearest?" / 次の街 "+nearest.name+"まで球面距離 "+(nearest.distanceM/1000).toFixed(1)+"km":"");
 }
 $("height").textContent=Math.round(controller.altitudeM).toLocaleString("ja-JP")+" m";
 $("ground-height").textContent=Math.round(g.elevationM).toLocaleString("ja-JP")+" m";
 $("biome").textContent=({ocean:"海",river:"川",island:"🏝️ 島",forest:"森林",mountain:"山",
    "mountain-range":"山脈",hills:"丘陵",highland:"高地",plain:"平野",plains:"平野",
    grassland:"草原",valley:"谷",canyon:"渓谷",coast:"海岸",tundra:"ツンドラ",lake:"湖",lakeshore:"湖岸",barren:"岩原"}[g.landform||g.category]||g.landform||g.category);
 $("temp").textContent=climate.temperatureC.toFixed(1)+" °C";
 const sunLevel=planet.illumination(controller.lat,controller.lon);
 $("sunlight").textContent=Math.round(sunLevel*100)+"%";
 $("world").dataset.sky=sunLevel<.08?"night":sunLevel<.35?"dusk":"day";
 $("day").textContent=planet.timeDays.toFixed(2)+" 日";
 $("walked").textContent=controller.totalDistanceM.toFixed(1)+" m";
 $("jump-state").textContent=controller.jumpY>.01?"空中 "+controller.jumpY.toFixed(2)+" m":"接地";
 $("action-state").textContent=access.inside?"🏠 屋内（小屋 #"+access.inside.id+"）":actions.message;
 $("battle-status").textContent="味方 "+(squad?.agents?.filter(a=>a.hp>0).length||0)+"/"+(squad?.agents?.length||0)+"人 / 敵 "+(battle?.count()||0)+"体 / 操作者HP "+(battle?.playerHp??100);
  syncDoorUi();
 $("customization-status").textContent=
   (OUTFITS.find(x=>x.id===appearance.presetId)?.name||appearance.presetId)+"・"+
   (EXPRESSIONS.find(x=>x[0]===renderer.expression.preset)?.[1]||renderer.expression.preset);
 $("materials").textContent="木 "+actions.resources.wood+" / 石 "+actions.resources.stone+
   " / 繊維 "+actions.resources.fiber+" / 粘土 "+actions.resources.clay+" / 金属 "+actions.resources.metal+" / 土 "+(actions.resources.soil||0)+
   " / 🪙古代金貨 "+(actions.resources.ancientCoins||0)+" / 🐉遺物 "+(actions.resources.dragonRelic||0);
  lifeUI?.updateStats();
 $("building-count").textContent=String(actions.structures.filter(b=>b.progress>=1).length);
 if(faunaUI&&!$("fauna-panel").hidden)faunaUI.refresh();
 if(farmUI&&!$("farm-panel").hidden)farmUI.refresh();
 $("control-state").textContent=renderer.cameraController.mode==="free"?"自由カメラ移動":
   controlMode==="stick"?"スティック移動":"ダブルタップ移動"+(controller.moveTarget?"（移動中）":"");
 $("camera-status").textContent=CAMERA_MODES.find(x=>x[0]===renderer.cameraController.mode)?.[1]||"従来";
 $("camera-mode").value=renderer.cameraController.mode;
 $("mode-stick").setAttribute("aria-pressed",String(controlMode==="stick"));
 $("mode-tap").setAttribute("aria-pressed",String(controlMode==="tap"));
 $("viewport-controls").textContent=controlMode==="stick"?"● スティック":"◎ ダブルタップ";
 $("viewport-controls").setAttribute("aria-label","移動方法の切替。現在："+(controlMode==="stick"?"スティック":"タップ"));
 $("stick-area").hidden=rtsMode||controlMode!=="stick"||!isSurface;
 $("action-pad").hidden=rtsMode||!isSurface;
  if(rtsMode||!isSurface)setToolMenu(false);
 if(!$("map-directory-panel").hidden)showOrders();
 $("rts-controls").hidden=!rtsMode||!isSurface;
 groupUI?.refresh();
 const selectedGroups=squad.selectedGroups();
 $("rts-summary").textContent=selectedGroups.length?
  "👥 "+selectedGroups.map(g=>g.name).join("・")+" / "+squad.selected.size+"人":
  "選択: "+squad.selectedAgents().map(a=>a.name).join("・");
 $("viewport-rts").setAttribute("aria-pressed",String(rtsMode));
 frontierUI?.quick();
 $("viewport-rts").textContent=rtsMode?"⚓ RTS終了":"⚓ RTS視点";
 $("rts-multi").setAttribute("aria-pressed",String(rtsMulti));
  $("rts-sync").setAttribute("aria-pressed",String(syncMode));
  $("rts-sync").textContent=syncMode?"🔗 シンクロON":"🔗 シンクロOFF";
 $("rts-rally").setAttribute("aria-pressed",String(rallyPicking));
 $("rts-rally").textContent=rallyPicking?"地面をタップ":"集合地点";
 $("walk-status").textContent=controller.blocked?"通行不可：海岸・急斜面など":isSurface?({
  boat:"🛶 航海中",swim:"🏊 水泳中",dive:"🤿 潜水中"
 }[controller.travelMode]|| (g.elevationM>2800?"高山：徒歩移動不可":"歩行可能")):"降下中／宇宙視点";
 if(marine){
  $("marine-status").textContent=({walk:"🏝️ 陸上",swim:"🏊 水泳",dive:"🤿 潜水 "+marine.depthM.toFixed(1)+"m",
    boat:"🛶 "+(BOATS[marine.boarded?.kind]?.name||"航海中")})[controller.travelMode]||
   "🌊 海洋";
  $("marine-oxygen").max=marine.gear.air;
  $("marine-oxygen").value=marine.oxygen;
  $("marine-oxygen-label").textContent=Math.round(marine.oxygen)+"/"+marine.gear.air;
  if(document.activeElement!==$("marine-swim-style"))$("marine-swim-style").value=marine.swimStyle;
  if(document.activeElement!==$("marine-gear-equip"))$("marine-gear-equip").value=marine.diveGear;
  $("marine-depth-status").textContent="水深 "+marine.depthM.toFixed(1)+"m / 目標 "+
   marine.targetDepthM.toFixed(1)+"m / 海底 "+marine._floorDepth?.toFixed(1)+"m / 装備限界 "+
   marine.gear.maxDepth+"m"+(marine.seabedWalking?" / 海底作業中":"");
  $("marine-gear-inventory").textContent="所有装備："+marine.ownedGear.map(k=>DIVE_GEAR[k].name).join("・");
  $("marine-descend").disabled=!isSurface||!marine.diving;
  $("marine-ascend").disabled=!isSurface||!marine.diving;
  $("marine-scan").disabled=!isSurface||!marine.diving;
  $("marine-salvage").disabled=!isSurface||!marine.diving;
  if(!$("marine-panel").hidden){
   const near=marine.sitesNear(controller,terrain,180)[0];
   $("marine-discovery-status").textContent=near?
    SEA_SITE_TYPES[near.kind].symbol+" "+near.name+" / 距離 "+
    near.distanceM.toFixed(0)+"m / 水深 "+near.depthM.toFixed(0)+"m"+
    (marine.salvagedSites.has(near.id)?"（回収済み）":""):
    "近くの海底遺跡・沈没船を捜索できます";
  }
  const wetHud=isSurface&&["swim","dive"].includes(controller.travelMode);
  $("marine-swim-hud").hidden=!wetHud;
  $("marine-swim-hud-status").textContent=controller.travelMode==="dive"?
   "🤿 "+marine.depthM.toFixed(1)+"m / O₂ "+Math.round(marine.oxygen):
   "🌊 水面 / O₂ "+Math.round(marine.oxygen);
  $("marine-hud-dive").disabled=!wetHud||marine.diving;
  $("marine-hud-down").disabled=!wetHud||!marine.diving;
  $("marine-hud-up").disabled=!wetHud||!marine.diving;
  $("marine-hud-surface").disabled=!wetHud||!marine.diving;
  $("marine-dive").disabled=!isSurface||controller.travelMode==="boat"||controller.travelMode==="walk";
  $("marine-dive").textContent=marine.diving?"↑ 水面へ浮上":"↓ 潜る";
  $("marine-board").disabled=!isSurface||Boolean(marine.boarded);
  $("marine-leave").disabled=!isSurface||!marine.boarded;
  $("marine-craft").disabled=!isSurface;
  const helm=marine.boarded,ship=helm?.kind==="sailing_ship";
  $("marine-sail-controls").hidden=!ship;
  if(ship){
   const degrees=Math.round((((helm.yaw||0)*180/Math.PI)%360+360)%360);
   const sail=Math.round(helm.sailTrim*100);
   const speed=marine.sailingSpeed(helm);
   $("marine-sail-value").textContent=sail+"%";
   if(document.activeElement!==$("marine-sail-trim"))$("marine-sail-trim").value=String(sail);
   $("marine-helm-status").textContent="方位 "+degrees+"° ／ 帆 "+sail+"% ／ "+(controller.moving?speed.toFixed(1):"0.0")+
    " m/s ／ "+(helm.anchor?"投錨中":helm.cruise?"巡航中":"手動操船");
   $("marine-cruise").textContent=helm.cruise?"■ 巡航停止":"▶ 巡航開始";
   $("marine-anchor").textContent=helm.anchor?"⚓ 揚錨する":"⚓ 投錨する";
   $("marine-cruise").setAttribute("aria-pressed",String(helm.cruise));
   $("marine-anchor").setAttribute("aria-pressed",String(helm.anchor));
  }
  const board=marine.shipboard;
  $("marine-crew-controls").hidden=!ship;
  if(ship){
   refreshShipCrewChoices();
   const pilot=squad.get(board.helmId)?.name||"不在";
   const p=board.player,zone=p.zone==="cabin"?"🛏️ 船室":"⛵ 甲板";
   $("marine-shipboard-status").textContent=zone+" ／ 操舵 "+pilot+
    " ／ 仲間 "+board.crew.length+"人 ／ 船内位置 X"+p.x.toFixed(1)+
    " Z"+p.z.toFixed(1)+" ／ "+(p.moving?"歩行中":"停止中");
   $("marine-ship-door").textContent=board.doorOpen?"🚪 扉を閉める":"🚪 扉を開く";
   $("marine-ship-passage").textContent=p.zone==="cabin"?"🚶 甲板へ出る":"🚶 船室へ入る";
   $("marine-helm-assign").disabled=false;
   $("marine-helm-walk").disabled=board.helmId==="player"||p.zone==="cabin";
  }
  const cabin=Boolean(marine.cabinId&&ship);
  $("marine-cabin-controls").hidden=!ship;
  $("marine-cabin-furniture").hidden=!cabin;
  $("marine-cabin-toggle").textContent=cabin?"🚪 船室から甲板へ出る":"🚪 船室に入る";
  $("marine-cabin-status").textContent=cabin?
   "🚢 船室内・"+(marine.cabinActivity==="idle"?"生活設備が使えます":marine.cabinActivity+"を使用"):
   "⛵ 甲板上。航海中にも入室できます";
  $("marine-voyage-controls").hidden=!ship;
  if(ship){
   const p=marine.voyage.progress(terrain.planet.radiusM);
   $("marine-voyage-status").textContent="航行 "+
    (p.distanceM/1000).toFixed(1)+"km ／ 経度方向の進捗 "+p.percent.toFixed(1)+
    "% ／ 一周達成 "+p.laps+"回 ／ "+controller.lat.toFixed(3)+"°, "+controller.lon.toFixed(3)+"°";
   $("marine-voyage-progress").value=p.percent;
  }
  const fishing=marine.fishing;
  $("fishing-reel-hud").hidden=!fishing.casting||!isSurface;
  $("fishing-hud-state").textContent=fishing.hook?"🐟 ヒット！":
   fishing.casting?"🎣 "+Math.round(100*fishing.approach)+"% 接近":"🎣 仕掛け待機";
  $("fishing-hud-line").textContent="糸 "+(fishing.lineOutM||0).toFixed(1)+"m";
  $("fishing-mini-reel").setAttribute("aria-valuenow",String(fishing.casting?Math.round(100*(1-
   fishing.lineOutM/(3+fishing.power*26))):0));
  $("marine-fish-cast").disabled=!isSurface||cabin||fishing.casting||controller.travelMode==="swim"||controller.travelMode==="dive";
  $("marine-fish-reel").disabled=!isSurface||cabin||!fishing.casting;
  $("marine-fish-stop").disabled=!fishing.casting;
  const total=3+(fishing.power||.65)*26;
  const progress=fishing.casting?Math.round(100*(1-(fishing.lineOutM||0)/total)):0;
  $("marine-fish-line-progress").value=Math.max(0,Math.min(100,progress));
  $("marine-reel-dial").setAttribute("aria-valuenow",String(Math.max(0,Math.min(100,progress))));
  $("marine-reel-dial").setAttribute("aria-valuetext",fishing.casting?
    "残り "+fishing.lineOutM.toFixed(1)+"メートル":"仕掛けを投げる前");
  $("marine-fish-phase").textContent=fishing.hook?"🐟 ヒット！":
   fishing.casting?fishing.castMotion<1?"🎣 キャスト中":
    "🐟 魚が近づく "+Math.round(100*fishing.approach)+"%":"投げる準備";
  $("marine-fish-distance").textContent="糸："+(fishing.lineOutM||0).toFixed(1)+"m";
  if(document.activeElement!==$("marine-fish-power"))$("marine-fish-power-label").textContent=
   $("marine-fish-power").value+"%";
  $("marine-fishing-status").textContent=fishing.hook?
   "🐟 ヒット！ダイヤルを時計回りに回して巻き取る（残り"+Math.ceil(fishing.hookLeft)+"秒）":
   fishing.casting?"🎣 魚が近寄る… 約"+Math.ceil(Math.max(0,fishing.nextBite-fishing.elapsed))+"秒":
    "釣果 "+fishing.caught+"匹／魚の所持数 "+(actions.resources.fish||0)+
    "匹。直近の釣果："+(FISH_CATALOG[fishing.lastCatch]?.name||"なし")+". 甲板・浜辺で釣れます";
 }
 $("play").textContent=running?"⏸ 時間を停止":"▶ 時間を再生";
 $("ground-button").disabled=isSurface&&controller.targetAltitudeM<=12;
 $("walk-note").textContent=renderer.custodyCell?
  "🔒 勾留中：スティック/WASDで牢内を歩けます。壁・鉄格子・施錠中の出入口からは出られません。釈放には治安・手配または駅留置所の操作が必要です。":
  renderer.cameraController.mode==="free"?
  "自由視点：スティック/WASDでカメラ移動。画面ドラッグで視線を回転。人物の位置は変わりません。":
  !isSurface?(controller.altitudeM>23000?
   "宇宙視点：「🏙️ 都市・村を選ぶ」で街へ降下。何もない場所もタップして自由降下でき、ダブルタップなら直接降下。海・船も選択可。":
   "地表へ降下中です。歩行操作は到着後に有効になります。"):
  rtsMode?"RTS：人物・敵・資源は1回タップ、地面はダブルタップで移動指示。2本指で拡大縮小。":
   controlMode==="tap"?"地面をダブルタップで移動。1本指ドラッグで視点回転、2本指で拡大縮小。":
  "スティック/WASDで移動。地面をダブルタップで目的地設定、2本指ピンチで拡大縮小。";
 railwayUI?.refresh();
 updateHarborUI();
 updateRailwaySecurityHUD();
}
function setAltitude(m){
 if(railway?.boarded||ferry?.boarded){log("🚂🚢 乗り物を降りてから高度を変更してください。");return;}
 if(railwaySecurity?.jailed||railwaySecurity?.wanted){log("🚨 鉄道保安の追跡・勾留中は高度を変更できません。");return;}
 controller.targetAltitude(m);
 log(m<=12?"着陸地点へ降下します。":"高度 "+Math.round(m).toLocaleString("ja-JP")+"m を目標にします。");
}
$("ground-button").addEventListener("click",()=>{
 if(orbitSelection)confirmOrbitLanding();
 else setAltitude(2.5);
});
$("orbit-button").addEventListener("click",()=>{
 clearOrbitSelection();setAltitude(15000000);
});
$("orbit-landing-confirm").addEventListener("click",confirmOrbitLanding);
$("orbit-landing-clear").addEventListener("click",clearOrbitSelection);
$("zoom-in").addEventListener("click",()=>{if(law?.custody||railwaySecurity?.jailed)return;controller.zoom(.35);});
$("zoom-out").addEventListener("click",()=>{if(law?.custody||railwaySecurity?.jailed)return;controller.zoom(2.8);});
$("days-per-second").addEventListener("change",()=>{
 const scale=normalizeTimeScale($("days-per-second").value);
 $("days-per-second").value=String(scale);
 try{localStorage.setItem(TIME_SCALE_KEY,String(scale));}catch(_){}
 log(scale===1?"⏱️ 実時間：現実1秒＝ゲーム1秒":
  scale<1?"⏱️ スロー再生 ×"+scale:"⏩ 早回し ×"+scale);
 updateHUD();
});
$("next-day").addEventListener("click",()=>{
 if(railway?.boarded){log("🚂 乗車中は次駅への到着を待ってください。");return;}
 planet.advance(1);log("惑星時間を1日進めました。");updateHUD();
});
$("next-season").addEventListener("click",()=>{
 if(railway?.boarded){log("🚂 乗車中は次駅への到着を待ってください。");return;}
 planet.advance(90);log("惑星時間を90日進めました。");updateHUD();
});
$("play").addEventListener("click",()=>{
 if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver){log("勾留中・継承待ち・ゲームオーバー中は再生できません");return;}
 running=!running;simWorld.clock.paused=!running;updateHUD();
});
function damageRailwayGuard(damage,options={}){
 const result=railwaySecurity?.damageGuard(damage,options);
 if(!result?.ok)return result||{ok:false,message:"保安員はいません"};
 law.reportCrime(activeSettlementId,"attackGuard",{reporter:"railway-guard"});
 if(result.defeated)law.reportCrime(activeSettlementId,"killGuard",{reporter:"railway-guard"});
 saveLawJournal();saveRailwaySecurityJournal();
 return result;
}
function handleGuardWarningCompliance(id,kind){
 const checked=law.respondWarning(id,"comply");
 if(!checked.ok)return checked;
 if(kind==="weapon"){
  const outcome=frontierUI?.stowWeapons("player")||{ok:false,message:"装備画面がまだ利用できません"};
  if(outcome.ok)saveLifeJournal();
  return outcome;
 }
 if(kind==="restricted"){
  const post=GUARD_POSTS[id];
  if(!post)return {ok:false,message:"警備区画が見つかりません"};
  const dx=controller.x-post.x,dz=controller.z-post.z,dist=Math.hypot(dx,dz)||1;
  const target={x:post.x+dx/dist*11,z:post.z+dz/dist*11};
  if(!controller.setMoveTarget(target.x,target.z))
   return {ok:false,message:"退出先へ歩けません。手動で警備区画から出てください"};
  return {ok:true,message:"🚶 警備区画の外へ向かいます"};
 }
 return {ok:false,message:"指示に対応できません"};
}
function startGuardCombat(){
 if(law?.custody||law?.pendingDeath||law?.gameOver)return {ok:false,message:"現在は戦闘できません"};
 const district=law.district(activeSettlementId);
 const guard=district?.deployed.find(g=>Math.hypot(g.x-controller.x,g.z-controller.z)<3.6);
 if(!guard)return {ok:false,message:"武器で攻撃するには衛兵に接近してください"};
 controller.yaw=Math.atan2(guard.x-controller.x,guard.z-controller.z);
 const wanted=law.level(activeSettlementId);
 if(wanted>0){const result=law.respond(activeSettlementId,"refuse");if(result?.ok)saveLawJournal();}
 const started=actions.start("sword",controller,(lat,lon)=>terrainSurface(terrain,lat,lon),
   frontierUI?.attackVariantFor("player","sword")||"overhead");
 if(started){
  const p=squad.frontier.person("player");p.stamina=clamp(p.stamina-3,0,100);
  return {ok:true,message:"⚔️ 剣で戦闘開始。攻撃の命中時に衛兵のHPが減少します"};
 }
 return {ok:false,message:actions.message};
}
function completeSuccession(id){
 const candidate=squad?.get(id);
 if(!candidate||candidate.hp<=0)return {ok:false,message:"その人物は生存していません"};
 const result=law.succeed(id);
 if(!result.ok)return result;
 const player=squad.get("player"),vitals=squad.frontier.person("player"),heirVitals=squad.frontier.person(id);
 Object.assign(vitals,normalizeVitals(heirVitals));
 battle.playerHp=Math.max(1,Math.min(100,candidate.hp));player.name=result.person.name;
 controller.x=candidate.control.x;controller.z=candidate.control.z;
 const loc=controller.locationAt(controller.x,controller.z);controller.lat=loc.lat;controller.lon=loc.lon;
 candidate.hp=0;
 squad.repositionAfterLanding();running=true;simWorld.clock.paused=false;
 saveLawJournal();saveLifeJournal();updateHUD();return result;
}
function captureGame(){
 try{hangarBuggy?.saveSurface?.();}catch(error){log("車両位置の保存に失敗："+error.message);}
  const state={format:"ue/explorer-demo",version:1,v0_excavation:{ledger:excavation.snapshot(),applied:{...excavationApplied}},v0_carrierGuild:carrierGuild.snapshot(),
   avatarV10:{schemaVersion:1,roster:avatarV10},
   planet:planet.snapshot(),explorer:controller.snapshot(),universe:universe.snapshot(),actions:actions.snapshot(),avatarStyle,
   v0_7b:{schemaVersion:1,appearance:{...appearance},expression:renderer.expression.snapshot()},
   v0_7c:{schemaVersion:1,camera:renderer.cameraController.snapshot()},
   v0_7d:{schemaVersion:1,squad:squad.snapshot()},v0_7e:access.snapshot(),
    v0_7f:books.snapshot(),v0_7g:life.snapshot(),v0_7i:frontierUI?.snapshot(),
    v0_7t:{schemaVersion:1,syncMode,projectiles:projectiles.snapshot()},
     v0_8a:{schemaVersion:1,resources:harvest.snapshot(),earthworks:earthworks.snapshot()},
      v0_8e:{schemaVersion:1,construction:constructions.snapshot()},
       v0_8f:{schemaVersion:1,fauna:fauna.snapshot()},
       v0_8g:{schemaVersion:1,farm:farm.snapshot(),marine:marine.snapshot()},
        v0_8h:{schemaVersion:1,playerHp:battle.playerHp},
         v0_8r:{schemaVersion:1,destinationId:activeSettlementId},v0_8s:townLife.snapshot(),v0_8t:railway.snapshot(),
         v0_8x:{schemaVersion:1,timeScale:normalizeTimeScale($("days-per-second").value),security:railwaySecurity.snapshot()},
         v0_8w:{schemaVersion:1,owner:ownerWorld.snapshot()},
          v0_9f:{schemaVersion:1,territory:territoryEconomy.snapshot()},
           v0_9g:{schemaVersion:1,factions:factionStrategy.snapshot()},
    v0_9n:{schemaVersion:1,media:mediaUI?.library.snapshot()??null},
    v0_9u:{schemaVersion:1,footVoyage:footVoyage?.snapshot()??null},
    v0_9v:{schemaVersion:1,scenario:scenario?.snapshot()??null},
    v0_family:{schemaVersion:1,life:familyLife?.snapshot()??null},
    v0_9z:{schemaVersion:1,custodyFacility:custodyFacility?custodyFacilitySnapshot(custodyFacility):null},
   v0_8y:{schemaVersion:1,ferry:ferry.snapshot()},v0_9d:law.snapshot()};
  if(monitorEdition&&monitorLesson)state.v0_monitor=JSON.parse(JSON.stringify(monitorLesson));
  if(solarSystem){
   solarSystem.sync(planet.timeDays);
   solarSystem.store(solarSystem.currentId,state);
   const savedVoyage=crewTestState?crewTestState.voyage:voyage;
   state.v0_aa={schemaVersion:1,solarSystem:solarSystem.snapshot(),mechs:savedMechs(hangarBuggy?.model?.fleet),voyage:savedVoyage?.active?savedVoyage.snapshot():null,ship:surfaceShip?.snapshot()||null};
  }
  return state;
}
function landStarshipNearPlayer({automatic=false}={}){
 if(!surfaceShip||!controller||!terrain)return {ok:false,message:"宇宙船と地表を読み込めません"};
 if(voyage?.active||xrUI?.active)return {ok:false,message:"船内やVR/MRでの着陸指示には未対応です"};
 if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver)
  return {ok:false,message:"拘束中は着陸指示を出せません"};
 if(surfaceShip.bodyId&&surfaceShip.bodyId!==solarSystem.currentId)
  return {ok:false,message:"宇宙船は別の惑星にあります。惑星間航行で回収してください"};
 if(["landing","recall"].includes(surfaceShip.flight))return {ok:false,message:"副官が宇宙船を操縦して接近中です"};
 const pad=findStarshipPad(terrain,{lat:controller.lat,lon:controller.lon},{yaw:0,distanceM:30});
 if(!pad)return {ok:false,message:"近くに平坦な着陸地点がありません。開けた平原へ移動して再試行してください"};
 if(automatic&&surfaceShip.present(solarSystem.currentId)){
  const pos=surfaceShip.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM);
  if(pos?.distanceM<45)return {ok:true,message:"宇宙船はすでに近くに着陸しています"};
 }
 if(!surfaceShip.beginRecall(solarSystem.currentId,pad,{pilotId:"navigator",radiusM:planet.radiusM}))
  return {ok:false,message:"副官が接近航行を開始できませんでした"};
 renderer.surfaceStarship=surfaceShip;
 renderer.patchKey=null;surfaceShipUI?.update(true);
 return {ok:true,message:"📻 副官に遠隔操縦を指示しました。宇宙船が離陸し、約"+Math.round(pad.distanceM)+"m先の安全な場所へ接近・減速・着陸します。"};
}
function currentShipHatch(){
 if(!surfaceShip?.present(solarSystem.currentId)||controller.altitudeM>12.1)return null;
 return surfaceShip.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM);
}
function toggleSurfaceShipHatch(){
 const permitted=canDepartCelestial({boarding:true});if(!permitted.ok)return permitted;
 const hatch=currentShipHatch();
 if(!hatch||hatch.distanceM>5.5)return {ok:false,message:"宇宙船後部のハッチに近づいてください"};
 surfaceShip.hatchOpen=!surfaceShip.hatchOpen;
 renderer.patchKey=null;
 surfaceShipUI?.update(true);
 return {ok:true,message:surfaceShip.hatchOpen?"🚪 宇宙船のハッチを開け、ランプを展開しました":"🔒 宇宙船のハッチを閉じました"};
}
function vrExteriorHatchTrigger({matrix,stage}={}){
 if(voyage?.active||!surfaceShip?.present(solarSystem?.currentId)||surfaceShip.flight==="landing")return false;
 const hatch=currentShipHatch();
 if(!hatch||hatch.distanceM>5.5)return false;
 const height=Number.isFinite(surfaceShip.padElevationM)?surfaceShip.padElevationM:
  Math.max(0,terrainSurface(terrain,surfaceShip.lat,surfaceShip.lon).elevationM);
 const point=exteriorHatchWorldPoint(hatch.x,hatch.z,surfaceShip.yaw||0,
  height,renderer?.cx||0,renderer?.cz||0);
 if(!point||!xrRayPointDistance(matrix,stage,point,{radius:.45,maxDistance:2.8}))return false;
 const result=toggleSurfaceShipHatch();
 if(result?.message)log(result.message);
 return true;
}
function vrSurfaceShipAction(){
 if(voyage?.kind==="surface-to-surface"){
  if(voyage.seated){
   const result=shipStand();
   if(result.message)log(result.message);
   shipInteractionUI?.update(true);
   return {handled:result.ok,message:result.message};
  }
  const result=voyage.isNearSeat()?shipSit():
   voyage.isGrounded()&&voyage.isNearHatch()?shipToggleHatch():null;
  if(!result)return {handled:false};
  if(result.message)log(result.message);
  return {handled:true,message:result.message};
 }
 if(voyage?.active)return {handled:false};
 const hatch=currentShipHatch();
 if(!hatch||hatch.distanceM>5.5||surfaceShip.flight==="landing")return {handled:false};
 const result=surfaceShip.hatchOpen?boardSurfaceStarship():toggleSurfaceShipHatch();
 if(result?.message)log(result.message);
 return {handled:true,message:result.message};
}
function boardSurfaceStarship(walkEntry=null){
 crewMining.stop();
 if(voyage?.active)return {ok:false,message:"すでに宇宙船に乗っています"};
 const permitted=canDepartCelestial({boarding:true});if(!permitted.ok)return permitted;
 const hatch=currentShipHatch();
 if(!hatch||(!walkEntry&&hatch.distanceM>4.5))return {ok:false,message:"宇宙船の船尾まで歩いてください"};
 if(!surfaceShip.hatchOpen)return {ok:false,message:"ハッチを開けてください"};
 try{
  const state=captureGame();solarSystem.store(solarSystem.currentId,state);
  const local=walkEntry??shipWorldToLocal(hatch.x,hatch.z,surfaceShip.yaw,controller.x,controller.z);
  voyage=new ShipJourney({originId:solarSystem.currentId,shipSystems:surfaceShip.shipSystems,fuel:surfaceShip.fuel,
   launchDay:planet.timeDays,launchSite:surfaceShip.snapshot(),hatchOpen:true,status:"docked",
   interior:{schemaVersion:1,personalCabin:surfaceShip.personalCabin,deck:"lower",x:Math.max(-EXIT_RAMP.halfWidth+.27,Math.min(EXIT_RAMP.halfWidth-.27,local.x)),
    z:Math.max(EXIT_RAMP.start+.10,Math.min(EXIT_RAMP.end-.10,local.z)),yaw:walkingShipYaw(controller.yaw,surfaceShip.yaw||0),mode:"interior"}});
  squad?.recallShipGroundCrew?.();groundCrewFollow=false;
  running=false;simWorld.clock.paused=true;lastTime=0;
  warmCrew();
  solarUI?.close();surfaceShipUI?.hide();voyageUI?.show();shipInteractionUI?.update(true);
  return {ok:true,message:"🚶 ランプを渡って宇宙船へ入りました。船尾のハッチを閉め、前方の操縦席へ向かってください"};
 }catch(error){voyage=null;return {ok:false,message:"乗船に失敗："+error.message};}
}
function shipAirlock(action){
 if(action!=="unlock"&&hangarBuggy?.model?.fleet?.npcId)return {ok:false,message:"採掘クルーが二重ロックを使用中です"};
 if(!voyage?.airlock)return {ok:false,message:"減圧室がありません"};
 const i=voyage.interior,vehicle=hangarBuggy?.model?.drive??hangarBuggy?.model?.fleet?.drive;
 const points=vehicle?vehicleFootprint(vehicle):[];
 const occupied=Math.abs(i.z-INNER_HATCH_Z)<.55||points.length&&Math.min(...points.map(p=>p[1]))<INNER_HATCH_Z+.25&&Math.max(...points.map(p=>p[1]))>INNER_HATCH_Z-.25;
 return voyage.airlockAction(action,{occupied:!!occupied});
}
function shipToggleHatch(consoleControl=false){
 if(hangarBuggy?.model?.fleet?.npcId)return {ok:false,message:"採掘クルーが外ハッチを使用中です"};
 if(voyage?.kind!=="surface-to-surface")return {ok:false,message:"船内にいません"};
 const vehicle=hangarBuggy?.model?.drive??hangarBuggy?.model?.fleet?.drive;
 if(voyage.hatchOpen&&vehicle&&vehicleFootprint(vehicle).some(([,z])=>z>SHIP_STERN-.25))return {ok:false,message:"車両がハッチ・ランプ上にいるため閉じられません"};
 // Legacy one-button controls at carousel and driver station operate the nearest safe gate.
 if(!voyage.hatchOpen&&voyage.airlock?.inner&&voyage.interior.z<INNER_HATCH_Z+.5)return shipAirlock("inner");
 const result=voyage.toggleHatch({consoleControl:consoleControl===true});
 if(result.ok&&!voyage.isCarrierDocked?.()&&surfaceShip?.present(solarSystem.currentId)){
  surfaceShip.hatchOpen=voyage.hatchOpen;renderer.patchKey=null;
 }
 return result;
}
function shipCockpitHatch(){
 if(hangarBuggy?.model?.fleet?.npcId)return {ok:false,message:"採掘クルーがハッチを使用中です"};
 if(voyage?.kind!=="surface-to-surface")return {ok:false,message:"宇宙船の操縦席にいません"};
 const result=voyage.toggleCockpitHatch();
 if(result.ok&&!voyage.isCarrierDocked?.()&&surfaceShip?.present(solarSystem.currentId)){
  surfaceShip.hatchOpen=voyage.hatchOpen;renderer.patchKey=null;
 }
 shipInteractionUI?.update(true);
 return result;
}
function shipSit(){return voyage?.kind==="surface-to-surface"?voyage.sit():{ok:false,message:"3D船内で操作してください"};}
function shipStand(){if(monitorLesson?.stage==="opening")return {ok:false,message:"スイングバイに備えてください"};return voyage?.kind==="surface-to-surface"?voyage.stand():{ok:false,message:"3D船内で操作してください"};}
function shipRoutes(){
 if(voyage?.kind!=="surface-to-surface")return [];
 return BODIES.filter(body=>body.landable&&body.id!==voyage.originId)
  .map(body=>{const plan=solarSystem.travelPlan(body.id);
   return plan.ok?{id:body.id,name:body.name,flightDays:plan.flightDays}:null;
  }).filter(Boolean);
}
function setShipDestination(id,options){
 if(voyage?.kind!=="surface-to-surface")return {ok:false,message:"宇宙船に乗ってください"};
 const origin=voyage.canPreselectNavigation?voyage.flightBodyId:options?.fromStar&&voyage.warpArrived?voyage.destinationId:voyage.originId;
 const plan=solarSystem.travelPlan(id,origin);if(!plan.ok)return plan;
 return voyage.chooseDestination(id,plan.flightDays,options);
}
function startShipTransfer(){return voyage?.kind==="surface-to-surface"?
 voyage.startTransfer():{ok:false,message:"軌道上で航路を設定してください"};}
function shipEgress(){
 if(voyage?.interior?.security?.outside(voyage.interior)||voyage?.interior?.security?.activeId){voyage.interior.security.request("recall");return {ok:false,message:"保安班を艦内へ戻しています。帰艦してから下船してください"};}
 if(hangarBuggy?.model?.fleet?.npcId)return {ok:false,message:"採掘任務の帰庫完了、または一時停止から手動回収を選んでください"};
 if(voyage?.isCarrierDocked?.()){if(!voyage.canDisembark())return {ok:false,message:"立ち上がり、船尾のハッチを開けランプへ進んでください"};const r=enterCarrierDeck(voyage,EXIT_RAMP.end);if(r.ok){voyageUI?.close();shipInteractionUI?.update(true);shipModeling?.close();saveCelestialVoyage();}return r;}
 if(voyage?.interior?.buggyMounted)return {ok:false,message:"車両を格納・降車してから下船してください"};
 if(crewTestState||voyage?.kind!=="surface-to-surface"||!voyage.canDisembark())
  return {ok:false,message:"地表に着陸し、立ち上がってハッチを開け、船尾へ近づいてください"};
 if(!surfaceShip?.present(solarSystem.currentId))return {ok:false,message:"地表の着陸地点が未確定です"};
 try{
  const cabinX=voyage.interior.x;
  if(voyage.interior.z<EXIT_RAMP.end-.10)return {ok:false,message:"スロープを歩いて最後まで降りてください"};
  if(!Number.isFinite(shipGroundHeight(terrain,surfaceShip,cabinX,EXIT_RAMP.end+.15)))return {ok:false,message:"ランプ先の地面が安全ではありません"};
  controller.setLanding(surfaceShip.lat,surfaceShip.lon);
  updateLandingJurisdiction(surfaceShip);
  const ground=pedestrianRampExit({x:0,z:0,yaw:surfaceShip.yaw||0},{x:cabinX},voyage.interior.yaw);
  controller.x=ground.x;controller.z=ground.z;
  controller.yaw=ground.yaw;
  const geo=controller.locationAt(controller.x,controller.z);
  controller.lat=geo.lat;controller.lon=geo.lon;
  controller.altitudeM=2.5;controller.targetAltitude(2.5);
  squad.repositionAfterLanding();
  if(voyage.interior.crew.some(c=>c.id==="companion"&&c.following)||carrierGuild.conquest.active||groundCrewFollow){
   groundCrewFollow=squad.ensureShipGroundCrew().ok;
  }
  for(const id of SECURITY_IDS)surfaceShip.securityArmory.putBack(id);
  carrierGuild.land(solarSystem.currentId);
  const live=shipCombatUI?.getCombat(voyage);
  surfaceShip.shipSystems=live?.systemSnapshot()||voyage.shipSystems;
  if(live){parkedCombat=live;parkedCombatShip=surfaceShip;renderer.parkedShipCombat=live;renderer.parkedShipCombatShip=surfaceShip;}
  renderer.patchKey=null;lastTime=0;
  voyage=null;renderer.shipVoyage=null;running=true;simWorld.clock.paused=false;
  voyageUI?.close();surfaceShipUI?.update(true);updateHUD();
  return {ok:true,message:"🌍 ランプから地表へ降り立ちました。宇宙船はハッチを開いたまま着陸地点に残ります"};
 }catch(error){return {ok:false,message:"下船エラー："+error.message};}
}
function updateLandingJurisdiction(site){
 const district=(settlementLocations||=settlementDestinations(terrain)).find(d=>d.id===activeSettlementId);
 const delta=district&&geoLocal(district.lat,district.lon,site.lat,site.lon,planet.radiusM);
 if((monitorEdition&&monitorLesson?.stage!=="done")||!delta||Math.hypot(delta.eastM,delta.northM)>250){
  activeSettlementId="wilderness";renderer.settlementId=activeSettlementId;
  lawUI?.closeEncounter();
 }
}
function completeShipLanding(){
 if(voyage?.kind!=="surface-to-surface"||voyage.status!=="landed")
  return {ok:false,message:"着陸条件が成立していません"};
 if(voyage.flightBodyId===solarSystem.currentId){
  const site=voyage.landingSite;
  if(!site)return {ok:false,message:"着陸地点を確認できません"};
  surfaceShip.landedOn(site.bodyId,site.lat,site.lon,site.yaw,site.padElevationM);
  updateLandingJurisdiction(site);
  surfaceShip.hatchOpen=false;renderer.surfaceStarship=surfaceShip;
  return {ok:true,message:"🛬 着陸しました。操縦席から立ち、ハッチを開けて下船できます"};
 }
 return travelToCelestial(voyage.destinationId,0,true);
}
function canDepartCelestial({boarding=false}={}){
 if(hangarBuggy?.surfaceDriving)return {ok:false,message:"先に車両から降車してください"};
 if(xrUI?.active&&!(boarding&&xrUI.mode==="vr"))return {ok:false,message:"VR/MRを終了してから航行してください"};
 if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver)
  return {ok:false,message:"拘束・継承処理中は他天体に移動できません"};
 if(railway?.boarded||ferry?.boarded||marine?.boarded||townLife?.inside)
  return {ok:false,message:"乗り物や建物から出て宇宙船に搭乗してください"};
 if(railwaySecurity?.wanted)return {ok:false,message:"鉄道保安に追跡されている間は離陸できません"};
 return {ok:true};
}
function startCelestialVoyage(id){
 if(controller?.altitudeM<=12.1)
  return {ok:false,message:"地表からは宇宙船後部のハッチを開けて乗船し、軌道上で目的惑星を選択してください"};
 if(voyage?.active)return {ok:false,message:"すでに惑星間航行中です"};
 const valid=canDepartCelestial();if(!valid.ok)return valid;
 const plan=solarSystem.travelPlan(id);if(!plan.ok)return plan;
 try{
  const origin=captureGame();
  solarSystem.store(solarSystem.currentId,origin);
  voyage=new ShipJourney({originId:solarSystem.currentId,destinationId:id,
   status:"origin-orbit",seated:true,flightDays:plan.flightDays,launchDay:planet.timeDays,
   interior:{schemaVersion:1,personalCabin:surfaceShip?.personalCabin}});
  running=false;simWorld.clock.paused=true;
  solarUI?.close();voyageUI?.show();
  return {ok:true,message:"🛰️ "+bodyById(id).name+"へ出発準備。操縦席の「惑星間航行開始」を押してください"};
 }catch(error){voyage=null;return {ok:false,message:"航行準備エラー："+error.message};}
}
function launchCelestialVoyage(){
 if(monitorEdition&&monitorLesson?.version===2&&!monitorLesson.generatorReady&&monitorLesson.stage!=="done")return {ok:false,message:"機関士とエネルギージェネレータを修理してください。"};
 const v=voyage;
 if(hangarBuggy?.model?.fleet?.npcId){
  crewSortie?.recall();
  if(v?.departurePending)return {ok:false,message:"採掘クルーの帰庫完了を待ってください"};
 }
 const result=v?.launch()||{ok:false,message:"宇宙船がありません"};
 if(result.started||result.ok)carrierGuild.firstOfficer.launchNotice(v,shipCombatUI?.getCombat(v),officerContext(v),result);
 if(result.ok&&voyage?.kind==="surface-to-surface"){
  surfaceShip?.takeOff();
  voyageUI?.render();shipInteractionUI?.update(true);
 }
 return result;
}
function cancelCelestialVoyage(){
 if(!voyage?.canCancelDeparture)return {ok:false,message:"航行開始後は出発を取り消せません"};
 voyage=null;renderer.shipVoyage=null;running=true;simWorld.clock.paused=false;
 voyageUI?.close();updateHUD();
 return {ok:true,message:"発進を取り消しました"};
}
function saveCelestialVoyage(){
 try{const data=captureGame();localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  return {ok:true,message:"💾 惑星間航行の位置・燃料・目的地・各天体の開拓記録を保存しました"};}
 catch(error){return {ok:false,message:"航行セーブエラー："+error.message};}
}
function prepareShipArrival(){
 if(voyage?.kind!=="surface-to-surface"||!voyage.flightBodyId)
  throw Error("飛行中の惑星を確認できません");
 const preview=prepareShipArrivalTerrain({
  destinationId:voyage.flightBodyId,
  visitedSave:solarSystem.load(voyage.flightBodyId),
  days:solarSystem.days,preferredSite:voyage.landingSite||voyage.launchSite
 });
 const nearby=universeCrew.destination(preview.terrain,evaluateStarshipPad);
 if(nearby)preview.site=nearby;
 if(!voyage.setLandingSite(preview.site))throw Error("着陸地点を航行記録に設定できません");
 shipArrivalPreview=preview;
 if(monitorEdition&&monitorLesson?.opening)preview.emergencyClearance=buildEmergencyClearance(preview.terrain,preview.site);
 if(renderer)renderer.shipArrivalPreview=preview;
 return preview;
}
function finishCelestialVoyage(){
 if(monitorLesson?.stage==="opening")return {ok:false,message:"スイングバイ準備中"};
 if(voyage?.kind==="surface-to-surface"){
  if(voyage.status==="atmosphere"){
   if(voyage.gearMode==="up")return voyage.beginVTOL();
   try{
    const base=voyage.landingSite,r=shipArrivalPreview.terrain.planet.radiusM;
    const lat=base.lat+voyage.airNorth/r*180/Math.PI;
    const lon=base.lon+voyage.airEast/(r*Math.max(.05,Math.cos(base.lat*Math.PI/180)))*180/Math.PI;
    const pad=evaluateStarshipPad(shipArrivalPreview.terrain,lat,lon,voyage.attitudeYawDeg*Math.PI/180);
    if(!pad?.safe)return {ok:false,message:"着陸地点が水面または急斜面です。平坦な陸地へ移動してください"};
    voyage.airAltitude=Math.max(0,voyage.airAltitude+base.padElevationM-pad.padElevationM);
    voyage.setLandingSite({...pad,bodyId:voyage.flightBodyId});
    shipArrivalPreview.site=voyage.landingSite;voyage.airEast=0;voyage.airNorth=0;
    return voyage.beginVTOL();
   }catch(error){return {ok:false,message:"着陸地点の確認に失敗："+error.message};}
  }
  if(!voyage.readyToLand)return voyage.enterAtmosphere();
  try{
   const preview=prepareShipArrival();
   const result=voyage.enterAtmosphere();
   if(!result.ok){shipArrivalPreview=null;renderer.shipArrivalPreview=null;return result;}
   return {...result,message:result.message+"。着陸予定地 "+
    preview.site.lat.toFixed(3)+"° / "+preview.site.lon.toFixed(3)+"°。窓から地形を確認できます。"};
  }catch(e){return {ok:false,message:"安全な着陸地点を確保できません："+e.message};}
 }
 if(!voyage?.readyToLand)return {ok:false,message:"周回軌道に到達し進路を整えてから着陸してください"};
 const id=voyage.destinationId;
 return travelToCelestial(id,0);
}
function travelToCelestial(id,flightDays,stayAboard=false){
 if(hangarBuggy?.surfaceDriving)return {ok:false,message:"先に車両から降車してください"};
 if(xrUI?.active&&!(stayAboard&&xrUI.mode==="vr"))return {ok:false,message:"VR/MRを終了してから航行してください"};
 if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver)
  return {ok:false,message:"拘束・継承処理中は他天体に移動できません"};
 if(railway?.boarded||ferry?.boarded||marine?.boarded||townLife?.inside)
  return {ok:false,message:"乗り物や建物から出て宇宙船に搭乗してください"};
 const plan=solarSystem.travelPlan(id);
 if(!plan.ok)return plan;
 const current=captureGame();
 try{
  const previouslyVisited=solarSystem.load(id);
  const next=previouslyVisited||freshCelestialSave(current,id,solarSystem.days);
  carryCelestialInventory(next,current);
  next.v0_excavation=current.v0_excavation;
  next.v0_carrierGuild=current.v0_carrierGuild;
  next.avatarV10=current.avatarV10;
  if(!next.v0_8s&&current.v0_8s)
   next.v0_8s={...new TownLife().snapshot(),coins:current.v0_8s.coins};
  solarSystem.arrive(id,flightDays);
  next.planet.timeDays=solarSystem.days;
  next.v0_aa={schemaVersion:1,solarSystem:solarSystem.snapshot(),mechs:current.v0_aa?.mechs,
   voyage:stayAboard?voyage?.snapshot():null,ship:surfaceShip?.snapshot()||null};
  running=false;init(next);
  if(!$("fatal").hidden)throw Error($("fatal").textContent);
  if(!previouslyVisited){
   controller.setLanding(terrain.landscapeAnchor.lat,terrain.landscapeAnchor.lon);
   controller.altitudeM=stayAboard?2.5:Math.min(1600000,Math.max(80000,planet.radiusM*.22));
   squad.repositionAfterLanding();renderer.patchKey=null;
  }
  controller.targetAltitude(2.5);
  if(stayAboard){
   // Use exactly the same safe footprint seen through the cockpit.
   const planned=voyage?.kind==="surface-to-surface"&&voyage.landingSite?.bodyId===id?
    voyage.landingSite:null;
   const scanned=planned?evaluateStarshipPad(terrain,planned.lat,planned.lon,planned.yaw):null;
   const pad=scanned?.safe?scanned:
    findStarshipPad(terrain,{lat:controller.lat,lon:controller.lon})||
    findStarshipPad(terrain,terrain.landscapeAnchor);
   if(!pad)throw Error("目的惑星に安全な宇宙船着陸地点を確保できません");
   controller.setLanding(pad.lat,pad.lon);
   controller.altitudeM=2.5;controller.targetAltitude(2.5);
   squad.repositionAfterLanding();renderer.patchKey=null;
   surfaceShip.landedOn(id,pad.lat,pad.lon,pad.yaw,pad.padElevationM);
   surfaceShip.hatchOpen=false;
   renderer.surfaceStarship=surfaceShip;
   if(voyage?.kind==="surface-to-surface")voyage.setLandingSite({...pad,bodyId:id});
   running=false;simWorld.clock.paused=true;
   voyageUI?.show();shipInteractionUI?.update(true);
  }
  if(!previouslyVisited)carrierGuild.discover(id,planet.timeDays);
  lastTime=0;solarUI?.refresh();updateHUD();
  return {ok:true,message:stayAboard?
   "🛬 "+bodyById(id).name+"へ着陸しました。操縦席から立ち、船尾のハッチを開いて下船してください":
   "🚀 "+bodyById(id).name+"に到着。指定地点への降下を開始しました。天体別の開拓記録は保持されます。"};
 }catch(error){
  running=false;init(current);
  if(stayAboard&&voyage?.kind==="surface-to-surface"){
   voyage.status="orbit";voyage.stageProgress=0;
   voyageUI?.show();shipInteractionUI?.update(true);
  }
  updateHUD();
  return {ok:false,message:"航行エラー："+error.message+"（出発地点に復帰）"};
 }
}
function mineAsteroids(){
 if(xrUI?.active)return {ok:false,message:"VR/MRを終了して探査機を操作してください"};
 if(controller.altitudeM<=ORBIT_GROUND_CUTOFF_M)
  return {ok:false,message:"探査機は宇宙視点から操作してください"};
 if(law?.custody||railwaySecurity?.jailed)
  return {ok:false,message:"勾留中は採掘できません"};
 const result=solarSystem.mineBelt();
 actions.resources.ironOre=(actions.resources.ironOre||0)+result.iron;
 actions.resources.stone=(actions.resources.stone||0)+result.stone;
 actions.resources.metal=(actions.resources.metal||0)+result.rare;
 planet.advance(result.days);solarSystem.sync(planet.timeDays);
 updateHUD();
 return {ok:true,message:"☄️ 小惑星帯から鉄鉱石+"+result.iron+"、石材+"+
  result.stone+"、希少金属+"+result.rare+"回収（探査機・試験版）"};
}
$("save").addEventListener("click",()=>{
 try{
  const data=captureGame();
  localStorage.setItem(SAVE_KEY,JSON.stringify(data));saveTownJournal();saveRailwayJournal();saveRailwaySecurityJournal();saveOwnerJournal();saveTerritoryJournal();saveFactionJournal();
   saveFaunaJournal();saveFarmJournal();saveMarineJournal();saveFerryJournal();saveLawJournal();
  log("v0.8x：切符・鉄道保安・時間倍率を含めて保存しました。旧保存キーは保持しています。");
 }catch(e){log("保存に失敗: "+e.message);}
});
/** Save slots are independent from the historical quick save. */
function renderSaveSlots(){
 const host=$("save-slot-list");if(!host)return;
 host.replaceChildren();
 for(const {id,slot,error} of slotIndex(localStorage)){
  const row=document.createElement("div");row.className="save-slot-row";
  const input=document.createElement("input");input.type="text";input.maxLength=40;
  input.setAttribute("aria-label","スロット"+id+"の名前");input.value=slot?.name||"冒険 "+id;
  const description=document.createElement("small");
  description.textContent=error?"⚠️ "+error:slot?
   new Date(slot.updatedAt).toLocaleString("ja-JP")+" ／ "+slot.settlementId:"空きスロット";
  const save=document.createElement("button");save.type="button";save.textContent="💾 保存";
  save.addEventListener("click",()=>{
   if(slot&&!window.confirm("スロット"+id+"を上書きしますか？"))return;
   try{writeSlot(localStorage,id,captureGame(),input.value);log("💾 スロット"+id+"に保存しました");renderSaveSlots();}
   catch(e){log("スロット保存失敗: "+e.message);}
  });
  const load=document.createElement("button");load.type="button";load.textContent="📂 読込";load.disabled=!slot;
  load.addEventListener("click",()=>{
   if(!window.confirm("スロット"+id+"を読み込むと、現在の未保存の進行状況は失われます。続けますか？"))return;
   try{const selected=readSlot(localStorage,id);
    if(!selected)throw Error("スロットが空です");
    running=false;init(selected.game);updateHUD();log("📂 スロット"+id+"を読み込みました");
   }catch(e){log("スロット読込失敗: "+e.message);}
  });
  const remove=document.createElement("button");remove.type="button";remove.textContent="削除";remove.disabled=!slot;
  remove.addEventListener("click",()=>{
   if(!window.confirm("スロット"+id+"を削除しますか？"))return;
   try{eraseSlot(localStorage,id);renderSaveSlots();log("スロット"+id+"を削除しました");}
   catch(e){log("削除失敗: "+e.message);}
  });
  row.append(document.createTextNode("No."+id+" "),input,description,save,load,remove);
  host.append(row);
 }
}
/** Explicit offline transfer. Nothing is uploaded or synced automatically. */
$("portable-save-export")?.addEventListener("click",()=>{
 try{
  const wearables=xrUI?.exportWearables?.()??JSON.parse(localStorage.getItem(VR_WEARABLE_SAVE_KEY)||"null");
  const json=createPortableSave(captureGame(),{wearables});
  const blob=new Blob([json],{type:"application/json"}),url=URL.createObjectURL(blob);
  const link=document.createElement("a");link.href=url;
  link.download="universal-engine-save-"+new Date().toISOString().slice(0,10)+".json";
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  log("💾 端末間引継ぎ用JSONを保存しました。ほかの端末で「セーブファイル読込」を選択してください");
 }catch(error){log("端末間セーブの書出失敗: "+error.message);}
});
$("portable-save-import")?.addEventListener("change",async event=>{
 const input=event.currentTarget,file=input.files?.[0];input.value="";
 if(!file)return;
 try{
  if(xrUI?.active)throw Error("VR/MRを終了してから読み込んでください");
  if(file.size>MAX_PORTABLE_SAVE_BYTES)throw Error("ファイルが16MBを超えています");
  const transfer=parsePortableSave(await file.text());
  if(!window.confirm("現在の未保存データとクイックセーブを置き換えて、この冒険を引き継ぎますか？ 旧スロットはそのままです。"))return;
  running=false;init(transfer.game);
  localStorage.setItem(SAVE_KEY,JSON.stringify(transfer.game));
  if(transfer.wearables){
   if(xrUI?.restoreWearables)xrUI.restoreWearables(transfer.wearables);
   else localStorage.setItem(VR_WEARABLE_SAVE_KEY,JSON.stringify(transfer.wearables));
  }
  updateHUD();renderSaveSlots();
  log("📱 セーブファイルを取り込みました。位置・装備・世界の状態を確認してください");
 }catch(error){log("端末間セーブの読込失敗: "+error.message);}
});
$("save-slots-refresh").addEventListener("click",renderSaveSlots);
renderSaveSlots();

$("restore").addEventListener("click",()=>{
 try{
  const data=JSON.parse(localStorage.getItem(SAVE_KEY)||localStorage.getItem(PRE_FRONTIER_SAVE_KEY)||"null");
  if(data?.format!=="ue/explorer-demo"||data.version!==1)throw Error("対応する保存データがありません。");
  running=false;init(data);updateHUD();
 }catch(e){log("復元失敗: "+e.message);}
});
$("import-v07d-save").addEventListener("click",()=>{
  try{
   const data=JSON.parse(localStorage.getItem(V07D_SAVE_KEY)||"null");
   if(data?.format!=="ue/explorer-demo"||data.version!==1)throw Error("旧v0.7dセーブがありません。");
   running=false;init(data);updateHUD();
   log("v0.7dセーブを取り込みました。元の保存データは変更していません。");
  }catch(e){log("v0.7d読込失敗: "+e.message);}
 });
 $("import-v07c-save").addEventListener("click",()=>{
 try{
  const data=JSON.parse(localStorage.getItem(V07C_SAVE_KEY)||"null");
  if(data?.format!=="ue/explorer-demo"||data.version!==1)throw Error("旧v0.7cデータがありません。");
  running=false;init(data);updateHUD();
  log("v0.7c保存を読み込みました（旧保存は書き換えません）。");
 }catch(e){log("v0.7c読込失敗: "+e.message);}
});
$("import-v06-save").addEventListener("click",()=>{
 try{
  const old=localStorage.getItem(LEGACY_SAVE_KEY);
  if(!old)throw Error("v0.6の保存データが見つかりません。");
  const data=JSON.parse(old);
  if(data?.format!=="ue/explorer-demo"||data.version!==1)throw Error("非対応のv0.6セーブです。");
  running=false;init(data);updateHUD();
  log("v0.6のセーブを読み込みました（読み取りのみ）。v0.7c保存で新版に記録できます。");
 }catch(e){log("旧セーブの読み込み失敗: "+e.message)}
});
$("import-v07b-save").addEventListener("click",()=>{
 try{
  const old=localStorage.getItem(V07B_SAVE_KEY);
  if(!old)throw Error("v0.7bの保存データがありません。");
  const data=JSON.parse(old);
  if(data?.format!=="ue/explorer-demo"||data.version!==1)throw Error("非対応のセーブデータです。");
  running=false;init(data);updateHUD();
  log("v0.7bの衣装・表情・進行状況を読み込みました。旧セーブは変更していません。");
 }catch(e){log("v0.7b読込失敗: "+e.message)}
});
$("import-v07a-save").addEventListener("click",()=>{
 try{
  const old=localStorage.getItem(PREVIOUS_SAVE_KEY);
  if(!old)throw Error("v0.7aの保存データが見つかりません。");
  const data=JSON.parse(old);
  if(data?.format!=="ue/explorer-demo"||data.version!==1)throw Error("非対応のv0.7aセーブです。");
  running=false;init(data);updateHUD();
  log("v0.7aの進行データを読み取り専用で取り込みました。旧版セーブは変更していません。");
 }catch(e){log("v0.7aの読み込み失敗: "+e.message)}
});
$("reset").addEventListener("click",()=>{
  try{localStorage.removeItem(LIFE_JOURNAL_KEY);localStorage.removeItem(WORLD_JOURNAL_KEY);localStorage.removeItem(STRUCTURES_JOURNAL_KEY);localStorage.removeItem(FAUNA_JOURNAL_KEY);localStorage.removeItem(TOWN_JOURNAL_KEY);localStorage.removeItem(RAILWAY_JOURNAL_KEY);localStorage.removeItem(LAW_JOURNAL_KEY);localStorage.removeItem(TERRITORY_JOURNAL_KEY);localStorage.removeItem(FACTION_JOURNAL_KEY);}catch(_){}
  running=true;init();updateHUD();
 });
window.addEventListener("keydown",e=>{
 if(crewPanel?.officerOpen||e.target?.closest?.("input,select,textarea,[contenteditable=true]"))return;
 const k=e.key.toLowerCase();
 if(k==="shift"){keys.add("shift");return;}
 if(k==="c"&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
  if(avatarDailyAvailable()){e.preventDefault();activateAvatarDaily("crouch");}
  return;
 }
 if(["w","a","s","d","q","e","arrowup","arrowdown","arrowleft","arrowright","+","-"].includes(k)){
  if(e.target===document.body)e.preventDefault();
  if(k==="arrowleft")keys.add("q");
  else if(k==="arrowright")keys.add("e");
  else keys.add(k);
 }
 if(k==="f"){
  e.preventDefault();
  if(voyage?.active){
   if(voyage.carrierDocking?.visitor){mobileAction(()=>carrierPortUI?.interactNearby());return;}
   const result=voyage.seated?shipStand():voyage.isNearSeat()?shipSit():null;
   if(result?.message)log(result.message);
   else log("操縦席の近くでFキーを押すと着席できます");
   shipInteractionUI?.update(true);
  }else interactDoor();
  return;
 }
  if(k==="+"||k==="=")zoomScene(.65);
 if(k==="-")zoomScene(1.55);
});
window.addEventListener("keyup",e=>{
 const k=e.key.toLowerCase();keys.delete(k);
 if(k==="arrowleft")keys.delete("q");
 if(k==="arrowright")keys.delete("e");
});
document.addEventListener("visibilitychange",()=>{if(document.hidden){keys.clear();touches.clear();lastTime=0;}});
for(const button of document.querySelectorAll("[data-move]")){
 const key=button.dataset.move;
 const down=e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);touches.add(key);};
 const up=e=>{e.preventDefault();touches.delete(key);};
 button.addEventListener("pointerdown",down);
 for(const action of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(action,up);
}
/* Shared canvas gestures for TPV and RTS. */
function terrainAt(x,z){
 const place=controller.locationAt(x,z);
 return Math.max(0,terrainSurface(terrain,place.lat,place.lon).elevationM);
}
function launchArrow(agent,plan={}){
 if(!agent||!projectiles)return null;
 const enemy=battle?.enemies.find(e=>e.id===plan.targetId&&e.hp>0);
 const point=plan.targetPoint|| (enemy?{x:enemy.x,y:terrainAt(enemy.x,enemy.z)+(enemy.height||1.8)*.65,z:enemy.z}:null);
 const shot=projectiles.launch({shooterId:agent.id,actor:agent.control,
  groundY:terrainAt(agent.control.x,agent.control.z)+(agent.id==="player"&&fauna?.mount?1.15:0),target:point,mode:plan.trajectory||"auto",
  arrowType:plan.arrowType||"wood"});
 if(!shot)log("矢を発射できませんでした（画面内の矢が多すぎます）。");
 return shot;
}
function orderArrowPickup(arrow){
 const who=rtsMode?squad.selectedAgents()[0]:squad.get("player");
 if(!who)return;
 const distance=Math.hypot(who.control.x-arrow.x,who.control.z-arrow.z);
 if(distance>3.0){
  if(!squad.orderMove([who.id],arrow.x,arrow.z)){log("矢の位置まで移動できません。");return;}
  pendingArrowPickup.set(who.id,arrow.id);
  log("➶ "+who.name+"が矢の回収地点に向かいます（残り約"+Math.ceil(arrow.recoverLeft??ARROW_RECOVERY_SECONDS)+"秒）。");
 }else collectArrow(who,arrow.id);
}
function collectArrow(who,id){
 if(!projectiles.embedded.some(a=>a.id===id))return;
 const embedded=projectiles.embedded.find(a=>a.id===id);
 const result=frontierUI?.addRecoveredArrow(who.id,embedded?.arrowType||"wood");
 if(!result?.ok){log("矢筒が満杯で回収できません。");return;}
 projectiles.recover(id);pendingArrowPickup.delete(who.id);
 log("➶ "+who.name+"が"+({wood:"木の矢",iron:"鉄の矢",fire:"火矢"}[embedded?.arrowType]||"矢")+"を1本回収しました。");
}
function processArrowPickups(){
 for(const [id,arrowId] of [...pendingArrowPickup]){
  const who=squad?.get(id),arrow=projectiles?.embedded.find(a=>a.id===arrowId);
  if(!who||!arrow){pendingArrowPickup.delete(id);if(who)log("➶ 回収予定の矢は回収済み、または期限切れで消えました。");continue;}
  if(Math.hypot(who.control.x-arrow.x,who.control.z-arrow.z)<=3){
   who.control.clearMoveTarget();collectArrow(who,arrowId);
  }else if(!who.control.moveTarget)pendingArrowPickup.delete(id);
 }
}
function fieldActors(){
 return rtsMode?squad.selectedAgents():[squad.get("player")];
}
function showOrders(){
 $("field-summary").textContent=fieldActors().map(a=>{
  const t=tracking.get(a.id),h=manualHarvest.get(a.id);
  const state=t?(t.follow?"追従":"合流")+" → "+(squad.get(t.target)?.name||"—"):
   h?.center?"連続採掘":h?.kind==="stone"?"単発採掘":h?"採集":"待機";
  return a.name+"・"+state;
 }).join(" / ")||"人物を選択してください";
}
function orderPerson(target,follow){
 const leader=squad.get(target);
 if(!leader||leader.hp<=0||!leader.control.nearGround||!surfaceMiningAllowed())
  return {ok:false,message:"双方が地上にいるときに指示してください"};
 let count=0;
 for(const a of fieldActors()){
  if(a.hp<=0||!a.control.nearGround||wouldLoop(tracking,a.id,target))continue;
  cancelHarvestOrder(a.id);
  squad.frontier.cancel(a);
  a.control.clearMoveTarget();
  a.manualHarvest=true;
  tracking.set(a.id,{target,follow});
  count++;
 }
 return {ok:count>0,message:count?count+"人が"+leader.name+(follow?"に追従します":"に向かいます"):
  "自分自身や、互いに追いかける相手は指定できません"};
}
function processTracking(dt){
 for(const [id,order] of tracking){
  const a=squad.get(id);
  if(!a||a.hp<=0||!surfaceMiningAllowed(a.control)){cancelHarvestOrder(id);continue;}
  const state=trackPerson(order,a,squad.get(order.target),dt,(x,z)=>{
   const p=a.control.locationAt(x,z),g=terrainSurface(terrain,p.lat,p.lon);
   return !g.water&&!g.river&&g.elevationM<2800;
  });
  if(state==="waiting"||state==="moving")continue;
  cancelHarvestOrder(id);
  log(a.name+(state==="arrived"?"：合流しました":"：相手を見失ったか、進路が塞がれています"));
 }
}
function finishResource(id,node,success){
 const order=manualHarvest.get(id);
 if(order?.id!==node.id)return;
 const a=squad.get(id);
 // The squad still needs its equipped task until the impact callback returns.
 cancelHarvestOrder(id,true);
 if(!success||!order.center||!a||!surfaceMiningAllowed(a.control))return;
 const candidates=nearbyOre(renderer.resourceNodes,order.center,a.control,n=>
  n.id!==node.id&&harvest.visual(n)&&![...manualHarvest.values()].some(h=>h.id===n.id));
 for(const next of candidates){
  if(commandResourceTap(next,order.center,[a]))return;
 }
 log(a.name+"：周囲の採掘を終了しました");
}
function cancelHarvestOrder(id,finishing=false){
 const a=squad?.get(id);
 if(a&&(tracking.has(id)||manualHarvest.has(id))){
  a.control.clearMoveTarget();
  if(!finishing&&a.task?.resourceNode&&a.task.resourceNode.id===manualHarvest.get(id)?.id)a.task=null;
  if(id==="player"&&actions.active?.resourceNode&&actions.active.resourceNode.id===manualHarvest.get(id)?.id)actions.active=null;
 }
 tracking.delete(id);
 if(a)a.manualHarvest=false;
 manualHarvest.delete(id);
}
function commandResourceTap(resource,area=false,workers=null){
 if(!controller.nearGround||!resource)return false;
 // A guided mission tap selects/mines the ore, it never moves the captain.
 if(monitorEdition&&monitorLesson?.stage==="collect"&&resource.id?.startsWith(STORY_ORE_ID)&&!rtsMode){renderer.selectedResource=resource;if(miningDistance(controller,resource)>MINING_REACH_M){log("副官：スティックで隕鉄まで近づいてください。");return false;}return !!startSurfaceMining(squad.get("player"),"right",resource).ok;}
 if(resource.kind==="stone"&&!surfaceMiningAllowed()){log("惑星の地上で採掘してください。");return false;}
 const selected=workers??fieldActors();
 const center=area===true?{id:resource.id,x:resource.x,z:resource.z}:area;
 let count=0;
 for(const agent of selected){
  if(!agent||agent.hp<=0||!agent.control.nearGround)continue;
  const control=agent.control;
  const canStand=(x,z)=>{const p=control.locationAt(x,z),g=terrainSurface(terrain,p.lat,p.lon);
   return !g.water&&!g.river&&g.elevationM<2800;};
  const work=chooseWorkPoint(control,resource,canStand,{reach:2.6});
  if(!work){log(agent.name+"：斜面が急で資源へ接近できません");continue;}
  const range=Math.hypot(control.x-resource.x,control.z-resource.z);
  if(range>2.6&&!control.setMoveTarget(work.x,work.z)){log("資源まで移動できません");continue;}
  cancelHarvestOrder(agent.id);
  squad.frontier?.cancel(agent);
  if(range<=2.6)control.clearMoveTarget();
  else if(!control.moveTarget)control.setMoveTarget(work.x,work.z);
  manualHarvest.set(agent.id,{center,id:resource.id,kind:resource.kind,x:resource.x,z:resource.z,work,fruit:agent.id==="player"&&!rtsMode&&Boolean(plantSpec(resource.type)?.fruit)});
  agent.manualHarvest=true;agent.cooldown=0;count++;
 }
 if(count){renderer.selectedResource=resource;
  log("🧺 "+resource.name+"へ移動し、"+(resource.kind==="stone"?"つるはしで採掘":!rtsMode&&plantSpec(resource.type)?.fruit?"果実を採取":"斧で伐採")+"："+count+"人");}
 return count>0;
}
function processHarvestOrders(){
 for(const [id,order] of [...manualHarvest]){
  const agent=squad?.get(id);if(!agent||agent.hp<=0||!agent.control.nearGround||(order.kind==="stone"&&!surfaceMiningAllowed(agent.control))){cancelHarvestOrder(id);continue;}
  const node=renderer.resourceNodes.find(n=>n.id===order.id);
  const current=node?harvest.visual(node):null;
  if(!current){finishResource(id,order,!harvest.visual(order));continue;}
  const ctl=agent.control,dist=Math.hypot(ctl.x-node.x,ctl.z-node.z);
  if(dist>2.6){
   if(ctl.blocked){cancelHarvestOrder(id);log(agent.name+"：急斜面・地形障害のため採集地点へ進めません");continue;}
   if(!ctl.moveTarget){
    const destination=order.work;
    if(!destination||!ctl.setMoveTarget(destination.x,destination.z)){
     cancelHarvestOrder(id);log(agent.name+"：斜面のため到達できません");continue;
    }
   }
   continue;
  }
  ctl.clearMoveTarget();
  if(order.fruit){
   if(!surfaceMiningAllowed(ctl)||actions.active){if(!surfaceMiningAllowed(ctl))cancelHarvestOrder(id);continue;}
   const result=harvest.pickFruit(node,planet.timeDays);
   if(result.ok){
    for(const [key,n] of Object.entries(result.drops)){
     if(key==="appleSeed"){farm.seeds.apple+=n;saveFarmJournal();}
     else actions.resources[key]=(actions.resources[key]||0)+n;
    }
    renderer.patchKey=null;renderer.selectedResource=null;
    saveWorldJournal();saveLifeJournal();updateHUD();
   }
   log(result.message);cancelHarvestOrder(id);continue;
  }
  const kind=node.kind==="stone"?"mine":"axe";
  if(kind==="mine"){
   if(id==="player"?actions.active:agent.task||agent.cooldown>0)continue;
   if(!startSurfaceMining(agent,"right",node).ok)cancelHarvestOrder(id);
   continue;
  }
  if(id==="player"){
   if(actions.active)continue;
   if(!actions.start(kind,controller,(lat,lon)=>terrainSurface(terrain,lat,lon)))continue;
   actions.active.resourceNode=node;
  }else{
   if(agent.task||agent.cooldown>0)continue;
   if(!squad.performEquippedAction(id,kind))continue;
   agent.task.resourceNode=node; // hit only when axe/pick motion reaches impact
  }
  log(agent.name+"："+(kind==="mine"?"⛏️ 採掘":"🪓 伐採")+"を実行");
 }
}
function screenActorAt(x,y){
 const r=$("world").getBoundingClientRect();
 if(!r.width||!r.height)return false;
 const u=(x-r.left)/r.width,v=(y-r.top)/r.height;
 return (renderer.screenActors||[]).some(p=>p.onScreen&&
  Math.hypot((p.u-u)*r.width,(p.v-v)*r.height)<42);
}
/** A pending selection is a UI preview, not an actor teleport or saved state. */
function clearOrbitSelection(){
 orbitSelection=null;
 if(renderer)renderer.selectedLanding=null;
 orbitalCitiesUI?.clearChoice();
 $("orbit-landing-preview").hidden=true;
 $("orbit-pick-marker").hidden=true;
 $("landing-water-mode").closest("label").hidden=false;
 $("orbit-landing-confirm").textContent="↓ この地点へ降下";
}
function updateDescentOverlay(altitudeM){
 const state=descentVisuals(altitudeM);
 // The cockpit and chase view have their own entry effects.
 const mech=!!activeMechPose();
 const layer=$("descent-atmosphere");
 const cover=altitudeM>100&&altitudeM<250000?weather.sample(controller.lat,controller.lon).cloudCover:0;
 const a=descentOpacity(state,cover,bodyById(planet.id)?.pressure??1,mech,voyage?.active,renderer.fogMode);
 layer.style.setProperty("--descent-fog",a.fog.toFixed(3));
 layer.style.setProperty("--descent-clouds",a.clouds.toFixed(3));
 layer.style.setProperty("--descent-air",a.atmosphere.toFixed(3));
 layer.style.setProperty("--descent-glow",a.glow.toFixed(3));
 const stage=$("descent-phase");
 if(stage.textContent!==state.stage)stage.textContent=state.stage;
}
function updateOrbitLandingMarker(info){
 const marker=$("orbit-pick-marker");
 if(!orbitSelection||!info?.onScreen||controller?.altitudeM<=ORBIT_GROUND_CUTOFF_M){
  marker.hidden=true;return;
 }
 marker.hidden=false;
 marker.style.left=(info.u*100).toFixed(3)+"%";
 marker.style.top=(info.v*100).toFixed(3)+"%";
}
function updateOrbitSelection(){
 if(!orbitSelection)return;
 if(orbitSelection.cityId){
  const chosen=destinationById(orbitSelection.cityId),site=orbitSelection.site;
  renderer.selectedLanding={lat:site.lat,lon:site.lon};
  $("orbit-landing-coords").textContent=chosen.icon+" "+chosen.name;
  $("orbit-landing-terrain").textContent="🏘️ "+chosen.region+"へ降下 / 座標 "+
   site.lat.toFixed(3)+"°, "+site.lon.toFixed(3)+"°";
  $("landing-water-mode").closest("label").hidden=true;
  $("orbit-landing-confirm").disabled=false;
  $("orbit-landing-confirm").textContent="↓ この都市へ降下";
  $("orbit-landing-preview").hidden=false;
  return;
 }
 $("landing-water-mode").closest("label").hidden=false;
 $("orbit-landing-confirm").textContent="↓ この地点へ降下";
 const mode=$("landing-water-mode").value;
 const site=resolveLanding(terrain,orbitSelection.pickedLat,orbitSelection.pickedLon,mode);
 orbitSelection.site=site.ok?site:null;
 renderer.selectedLanding=site.ok?{lat:site.lat,lon:site.lon}:
  {lat:orbitSelection.pickedLat,lon:orbitSelection.pickedLon};
 const coords=(v,pos,neg)=>Math.abs(v).toFixed(3)+"°"+(v>=0?pos:neg);
 const lat=site.ok?site.lat:orbitSelection.pickedLat,lon=site.ok?site.lon:orbitSelection.pickedLon;
 $("orbit-landing-coords").textContent="📍 "+coords(lat,"N","S")+" / "+coords(lon,"E","W");
 const sample=site.ok?terrainSurface(terrain,lat,lon):null;
 $("orbit-landing-terrain").textContent=!site.ok?site.message:
  (site.mode==="sea-ship"?"⛵ 中型帆船の甲板から開始":
  site.mode==="sea"?"🌊 海上・泳いで開始":"🏝️ 陸上・標高"+Math.round(sample.elevationM)+"m")+
  (site.movedM?" ／ 安全な陸地へ"+Math.round(site.movedM/1000)+"km補正":"");
 $("orbit-landing-confirm").disabled=!site.ok;
 $("orbit-landing-preview").hidden=false;
}
function selectOrbitLanding(x,y){
 const geo=renderer?.pickOrbit(x,y);
 if(!geo)return false;
 // Ordinary land/sea/ship descent stays unchanged even after a city preview.
 orbitalCitiesUI?.clearChoice();
 orbitSelection={pickedLat:geo.lat,pickedLon:geo.lon,site:null};
 updateOrbitSelection();updateHUD();return true;
}
function selectOrbitCity(place){
 if(!controller||controller.altitudeM<=ORBIT_GROUND_CUTOFF_M)
  return {ok:false,message:"宇宙から惑星を表示して都市を選んでください"};
 const selected=(settlementLocations||=settlementDestinations(terrain)).find(d=>d.id===place?.id);
 if(!selected)return {ok:false,message:"都市の座標がありません"};
 const sample=terrainSurface(terrain,selected.lat,selected.lon);
 if(sample.water||sample.river||sample.elevationM>=2800)
  return {ok:false,message:"都市の安全な着陸地が見つかりません"};
 orbitSelection={cityId:selected.id,pickedLat:selected.lat,pickedLon:selected.lon,
  site:{ok:true,lat:selected.lat,lon:selected.lon,mode:"land"}};
 renderer.setOrbitLandingFocus(selected.lat,selected.lon);
 updateOrbitSelection();updateHUD();
 return {ok:true};
}
$("landing-water-mode").addEventListener("change",updateOrbitSelection);
function confirmOrbitLanding(){
 if(law?.custody||railwaySecurity?.jailed){log("🔒 勾留中は牢屋から別地点へ移動できません。釈放が必要です。");return false;}
 if(!orbitSelection?.site)return false;
 if(railway?.boarded){log("🚂 列車を降りてから別の地点へ降下してください。");return false;}
 if(railwaySecurity?.wanted||railwaySecurity?.jailed){log("🚨 鉄道保安の追跡・勾留中は別地点へ移動できません。");return false;}
 if(orbitSelection.cityId){
  const result=visitSettlement(destinationById(orbitSelection.cityId),{fromOrbit:true});
  if(result.ok)clearOrbitSelection();
  log(result.message);
  return Boolean(result.ok);
 }
 try{
  const site=orbitSelection.site;
  // Validate capacity before changing the player's current landing location.
  if(site.mode==="sea-ship"&&marine.boats.length>=64&&
   !marine.nearby({origin:{lat:site.lat,lon:site.lon},x:0,z:0,terrain},14)
     .some(b=>b.kind==="sailing_ship"))
   throw Error("船の上限64隻です。別の船を利用してください");
  marine.boardedId=null;marine.cabinId=null;marine.cabinActivity="idle";marine.diving=false;marine.depthM=0;marine.oxygen=100;
  controller.setLanding(site.lat,site.lon,{allowWater:site.mode==="sea"||site.mode==="sea-ship"});
   activeSettlementId="wilderness";renderer.settlementId=activeSettlementId;
  if(site.mode==="sea-ship"){
   const started=marine.spawnLandingShip(controller,terrain);
   if(!started.ok)throw Error(started.message);
  }
  marine.update(0,controller,terrain);
  if(site.mode==="land"){
   const result=landStarshipNearPlayer({automatic:true});
   if(!result.ok)log(result.message);
  }
  access.insideId=null;access.pendingDoorId=null;
  townLife.leave();renderer.townInterior=null;townUI?.close(true);$("town-interior-exit").hidden=true;
  squad?.repositionAfterLanding();
  if(marine.boarded?.kind==="sailing_ship")marine.shipboard.init(marine.boardedId,squad.agents.slice(1).map(a=>a.id));
  controller.targetAltitude(2.5);
  renderer.patchKey=null;renderer.setOrbitLandingFocus(site.lat,site.lon);renderer.interiorBuildingId=null;
  renderer.cameraController.resetFreeAnchor(controller,
   terrainSurface(terrain,site.lat,site.lon).elevationM);
  $("landing").textContent=controller.lat.toFixed(3)+"°, "+controller.lon.toFixed(3)+"°";
  clearOrbitSelection();updateHUD();saveMarineJournal();
  log(site.mode==="sea-ship"?"⛵ 中型帆船の甲板に到着しました。操船パネルで舵・帆・巡航・投錨を操作できます。":
   site.mode==="sea"?"🌊 海上降下：水面に出ました。泳ぐ・潜る・船で航海できます。":
    "🏝️ 陸上への降下を開始します"+(site.movedM?"（海を避け、近隣の陸地へ移動）":""));
  return true;
 }catch(e){log("地点降下エラー: "+e.message);return false;}
}
/** Planetary travel to named settlements. The local waypoint map is unaffected. */
function visitSettlement(place,{byRail=false,fromOrbit=false}={}){
 if(law?.custody||railwaySecurity?.jailed)return {ok:false,message:"勾留中は都市へ移動できません。釈放が必要です"};
 if(!place||!destinationById(place.id))return {ok:false,message:"未登録の行き先です"};
 if(railway?.boarded&&!byRail)return {ok:false,message:"列車を降りてから別の街へ移動してください"};
 if((railwaySecurity?.wanted||railwaySecurity?.jailed)&&!byRail)
  return {ok:false,message:"鉄道保安の追跡・勾留中は別の街へ移動できません"};
 try{
  const actual=(settlementLocations||=settlementDestinations(terrain)).find(d=>d.id===place.id);
  if(!actual)return {ok:false,message:"行き先が見つかりません"};
  const ground=terrainSurface(terrain,actual.lat,actual.lon);
  if(ground.water||ground.river||ground.elevationM>=2800)
   return {ok:false,message:"安全な着陸地がありません"};
  marine.boardedId=null;marine.cabinId=null;marine.cabinActivity="idle";
  marine.diving=false;marine.depthM=0;marine.targetDepthM=4;marine.oxygen=100;
  marine.fishing?.stop();
  const orbitalDescent=Boolean(fromOrbit&&controller.altitudeM>ORBIT_GROUND_CUTOFF_M);
  controller.setLanding(actual.lat,actual.lon);
  const spawn=chooseSettlementSpawn(terrain,controller.origin,actual.id);
  if(spawn){controller.x=spawn.x;controller.z=spawn.z;controller.lat=spawn.lat;controller.lon=spawn.lon;controller.yaw=spawn.yaw;}
  if(!orbitalDescent)controller.altitudeM=2.5;
  controller.targetAltitude(2.5);
  access.insideId=null;access.pendingDoorId=null;
  townLife.leave();renderer.townInterior=null;townUI?.close(true);$("town-interior-exit").hidden=true;
  squad?.repositionAfterLanding();
  marine.update(0,controller,terrain);
  activeSettlementId=actual.id;renderer.settlementId=actual.id;
  renderer.patchKey=null;renderer.interiorBuildingId=null;renderer.mapFocus=null;
  if(orbitalDescent)renderer.setOrbitLandingFocus(actual.lat,actual.lon);
  renderer.cameraController.resetFreeAnchor(controller,spawn?.elevationM??ground.elevationM);
  $("landing").textContent=controller.lat.toFixed(3)+"°, "+controller.lon.toFixed(3)+"°";
  routeMapUI?.close();mapDirectoryUI?.close();farmUI?.close();faunaUI?.close();
  $("marine-panel").hidden=true;
  if(orbitalDescent){
   const landing=landStarshipNearPlayer({automatic:true});
   if(!landing.ok)log(landing.message);
  }
  saveMarineJournal();updateHUD();
  return {ok:true,message:orbitalDescent?"🌌 宇宙から"+actual.name+"への連続降下を開始しました。地表までズームします。":
   "🏘️ "+actual.name+"に到着。住居や市場を探索できます。"};
 }catch(error){return {ok:false,message:"来訪できませんでした: "+error.message};}
}
function placeAtRailwayPlatform(stationId){
 const station=stationById(stationId);if(!station)return false;
 controller.x=station.site.x+5.8;controller.z=station.site.z;controller.yaw=-Math.PI*.5;
 const geo=controller.locationAt(controller.x,controller.z);
 controller.lat=geo.lat;controller.lon=geo.lon;controller.travelMode="walk";
 controller.altitudeM=2.5;controller.targetAltitude(2.5);controller.clearMoveTarget();
 squad?.repositionAfterLanding();renderer.patchKey=null;renderer.mapFocus=null;
 renderer.cameraController.resetFreeAnchor(controller,
  terrainSurface(terrain,controller.lat,controller.lon).elevationM);
 return true;
}
function enterRailwayStation(){
 const station=stationById(activeSettlementId);
 if(!station)return {ok:false,message:"現在の街に駅がありません"};
 if(railway?.boarded||marine?.boarded||railwaySecurity?.wanted||railwaySecurity?.jailed)
  return {ok:false,message:"乗り物に乗っている時や保安員の追跡中は入場できません"};
 if(controller.altitudeM>12)return {ok:false,message:"地表に降下してください"};
 if(Math.hypot(controller.x-station.site.x,controller.z-station.site.z)>40)
  return {ok:false,message:"駅舎の入口（40m以内）まで歩いてください"};
 const result=railway.enterConcourse(station.id);
 if(result.ok){controller.clearMoveTarget();controller.x=station.site.x+9;controller.z=station.site.z-7;
  const geo=controller.locationAt(controller.x,controller.z);controller.lat=geo.lat;controller.lon=geo.lon;
  renderer.patchKey=null;saveRailwayJournal();updateHUD();}
 return result;
}
function exitRailwayStation(){
 const result=railway.leaveConcourse();if(result.ok){saveRailwayJournal();updateHUD();}
 return result;
}
function skipRailwayArrival(departure){
 const station=stationById(activeSettlementId),now=absoluteMinutes(planet.timeDays);
 if(!station||!railway.platform||railway.platform.stationId!==station.id||
  railway.platform.serviceId!==departure?.serviceId)
  return {ok:false,message:"改札を通った後、ホームで駅員に話してください"};
 if(railway?.boarded)return {ok:false,message:"すでに列車に乗っています"};
 const next=nextDepartures(station.id,planet.timeDays,12).find(item=>item.serviceId===departure.serviceId);
 if(!next)return {ok:false,message:"選んだ列車の時刻を確認できません"};
 const target=Math.max(now,next.arrivalMinute+.2);
 if(target>now){planet.timeDays=target/1440;running=false;simWorld.clock.paused=true;}
 updateHUD();saveRailwayJournal();
 return {ok:true,message:"🧑‍✈️ 駅員「"+next.serviceName+"は"+formatClock(next.arrivalMinute)+"到着です。時間を進めました。」"};
}
function waitForRailwayDeparture(departure){
 const station=stationById(activeSettlementId),now=absoluteMinutes(planet.timeDays);
 if(!station||departure?.stationId!==station.id)return {ok:false,message:"この街には選択した列車の駅がありません"};
 if(railway?.boarded)return {ok:false,message:"すでに列車内です"};
 if(railwaySecurity?.wanted||railwaySecurity?.jailed)return {ok:false,message:"鉄道保安の追跡・勾留中は改札を通れません"};
 if(controller.altitudeM>12)return {ok:false,message:"地表へ降下してから駅へ向かってください"};
 if(marine?.boarded)return {ok:false,message:"船を降りてから駅へ向かってください"};
 if(fauna?.mount)return {ok:false,message:"馬から降りてから駅へ向かってください"};
 if(access.insideId||townLife.inside||marine?.cabinId)return {ok:false,message:"建物・船室の外へ出てから駅へ向かってください"};
 const gate=railway.enterPlatform(station.id,departure.serviceId,departure.departureMinute);
 if(!gate.ok)return gate;
 placeAtRailwayPlatform(station.id);
 renderer.trainInterior=null;updateHUD();
 saveRailwayJournal();
 return {ok:true,message:gate.message+" ホームで列車を待てます。駅員に話すと到着まで時間を進めることもできます。"};
}
function buyRailwayTicket(departure,destinationId){
 const station=stationById(activeSettlementId);
 if(!station||departure?.stationId!==station.id)return {ok:false,message:"この駅では購入できない切符です"};
 if(railwaySecurity?.jailed)return {ok:false,message:"勾留中は切符を購入できません"};
 const result=railway.buyTicket(station.id,destinationId,departure.serviceId,planet.timeDays);
 if(result.ok)saveRailwayJournal();
 return result;
}
function boardRailwayTrain(serviceId,carriage){
 const station=stationById(activeSettlementId);
 if(!station)return {ok:false,message:"この街には環状線の駅がありません"};
 if(railwaySecurity?.wanted||railwaySecurity?.jailed)return {ok:false,message:"鉄道保安の追跡・勾留中は乗車できません"};
 if(Math.hypot(controller.x-station.site.x,controller.z-station.site.z)>24)
  return {ok:false,message:"先に時刻表の「駅で待つ」でホームへ向かってください"};
 const result=railway.board(station.id,planet.timeDays,carriage,serviceId);
 if(!result.ok)return result;
 controller.clearMoveTarget();townUI?.close(true);settlementTravelUI?.close();
 renderer.townInterior=null;renderer.trainInterior=railway.status(planet.timeDays);
 $("town-interior-exit").hidden=true;
 running=true;simWorld.clock.paused=false;saveRailwayJournal();updateHUD();
 return {...result,message:"🚂 "+result.message+"。発車後、次駅到着時に自動停止します。"};
}
function alightRailwayTrain(){
 const result=railway.alight(planet.timeDays);if(!result.ok)return result;
 activeSettlementId=result.stationId;renderer.settlementId=result.stationId;
 renderer.trainInterior=null;placeAtRailwayPlatform(result.stationId);
 saveRailwayJournal();updateHUD();
 return {...result,message:"🚉 "+result.message+"。ホームに降りました。"};
}
function changeRailwayCarriage(carriage){
 const result=railway.changeCarriage(carriage,planet.timeDays);
 if(result.ok){renderer.trainInterior=railway.status(planet.timeDays);saveRailwayJournal();updateHUD();}
 return result;
}
function handleRailwayArrival(event){
 if(!railway?.boarded)return;
 // Snap to the first crossed arrival and pause, even at ultra-fast planet time.
 planet.timeDays=(event.minute+.25)/1440;running=false;simWorld.clock.paused=true;
 const result=visitSettlement(destinationById(event.stationId),{byRail:true});
 if(!result.ok){log("🚂 到着処理エラー: "+result.message);return;}
 placeAtRailwayPlatform(event.stationId);
 renderer.trainInterior=railway.status(planet.timeDays);saveRailwayJournal();
 log("🚉 "+event.station.name+"に到着。時間を停止しました。降車するか、再生して次駅へ進めます。");
 updateHUD();
}
function handleRailwaySecurityEvent(event){
 if(event.type==="pursuit"){
  const crime=law.reportCrime(event.stationId,"trespass",{witnessed:true,reporter:"railway-security"});
  if(crime.ok)saveLawJournal();
 }
 if(event.type==="securityHit"){
  const vitals=squad.frontier.person("player");
  vitals.stamina=Math.max(0,vitals.stamina-(event.staminaDamage||0));
  battle.playerHp=Math.max(0,battle.playerHp-(event.hpDamage||0));
  renderer.playerHitSeconds=.48;
  worldUI?.float({kind:"hurt",text:"−"+event.staminaDamage+" ⚡ / −"+event.hpDamage+" HP",
   actorId:"player",duration:1.2});
 }
 if(event.message)log(event.message);
 if(event.speech&&event.speakerId)worldUI?.speak(event.speakerId,event.speech,5.5);
 if(event.type==="jailed"){
  beginCustody("railway");
  actions.cancel?.();townLife.leave();renderer.townInterior=null;
  townUI?.close(true);railwayUI?.close();mapDirectoryUI?.close();routeMapUI?.close();
  $("town-interior-exit").hidden=true;
  running=false;simWorld.clock.paused=true;
 }
 saveRailwaySecurityJournal();updateRailwaySecurityHUD();
}
function updateRailwaySecurityHUD(){
 const hud=$("railway-security-hud");if(!hud||!railwaySecurity)return;
 const state=railwaySecurity.state,jailed=state==="jailed",chased=state==="wanted"||state==="challenged";
 if(state==="clear"||(jailed&&renderer?.captureFX?.kind==="railway"&&
  renderer.captureFX.elapsed<renderer.captureFX.duration)){
  hud.hidden=true;return;
 }
 hud.hidden=false;
 for(const [id,show] of [
  ["railway-bail",jailed],["railway-serve",jailed],
  ["railway-comply",state==="warned"],
  ["railway-surrender",chased],["railway-flee",chased&&!railwaySecurity.fleeing],
  ["railway-resist",chased&&!railwaySecurity.resisting]
 ])$(id).hidden=!show;
 const title=$("railway-security-title"),detail=$("railway-security-detail");
 if(jailed){
  const fine=railwaySecurity.jailed?.fine??RAIL_BAIL_FINE;
  title.textContent="🔒 駅留置所";
  detail.textContent="線路侵入の勾留。罰金または服役による釈放が可能です。所持金："+railway.fundsLabel;
  $("railway-bail").textContent="罰金 "+fine+"G を支払う";
 }else if(state==="challenged"){
  title.textContent="🛡️ 保安員からの投降要求";
  detail.textContent="あなたには逮捕状がでている。武器をしまい投降しなさい。選択するまで自動拘束されません。";
 }else if(chased){
  title.textContent="🚨 鉄道保安が追跡中";
  detail.textContent=railwaySecurity.resisting?
   "保安員が制圧を試みています。スタミナとHPが減ります。剣などで反撃も可能です。":
   railwaySecurity.fleeing?
   "逃走中です。距離を取れば追跡は中断します。":
   "警告を無視したため追跡中。接近されると投降要求が始まります。";
 }else{
  title.textContent="⚠️ 鉄道保安の警告 "+railwaySecurity.warningCount+"/3";
  detail.textContent="柵内は危険です。警告に従って線路の外へ戻れます。踏切の横断は合法です。";
 }
}
/** Both legal systems use one transition for the player and their mount. */
function beginCustody(kind="law"){
 custodyConversation=false;
 custodyClimb=newCustodyBarClimb();
 if(renderer?.captureFX?.kind===kind)return;
 // Capture FX plays outdoors, then both law and railway transfer to a cell.
 custodyFacility=newCustodyFacility();
 if(renderer){renderer.custodyFacility=custodyFacility;
   renderer.custodyCell=custodyFacility.player;renderer.custodyKind=kind;}
 saveCustodyFacilityJournal();updateCustodyFacilityPanel();
 // Damage numbers from prior combat must not remain over the arrest cutscene.
 worldUI?.clear();
 if(renderer)renderer.playerHitSeconds=0;
 if(fauna?.mount){
  const parked=fauna.impoundMount(controller);
  if(parked.ok)log(parked.message);
 }
 controller.mountRiding=false;controller.walkSpeed=5;
 controller.jumpY=0;controller.jumpV=0;controller.clearMoveTarget();
 if(controller.travelMode==="walk"){
  controller.altitudeM=2.5;controller.targetAltitude(2.5);
 }
 renderer?.beginCapture(kind);
 running=false;simWorld.clock.paused=true;
 saveFaunaJournal();saveLifeJournal();
}
/** Release must follow teleporting the avatar to the gate, not precede it. */
function finishCustody(){
 custodyConversation=false;
 custodyClimb=newCustodyBarClimb();
 renderer?.clearCapture();worldUI?.clear();
 if(renderer){renderer.custodyCell=null;renderer.custodyKind=null;renderer.custodyFacility=null;}
 custodyFacility=null;try{localStorage.removeItem(CUSTODY_FACILITY_JOURNAL_KEY);}catch(_){}
 updateCustodyFacilityPanel();
 if(renderer)renderer.playerHitSeconds=0;
 controller.mountRiding=false;controller.walkSpeed=5;
 controller.jumpY=0;controller.jumpV=0;controller.travelMode="walk";
 controller.altitudeM=2.5;controller.targetAltitude(2.5);
 controller.clearMoveTarget();
 if(fauna?.custodyMountId){
  const returned=fauna.releaseCustodyMount(controller,
   (x,z)=>faunaGroundPassable(controller.x,controller.z,x,z));
  if(returned.ok)log(returned.message);
  else log("🐎 "+returned.message+"。馬は預けた場所に残っています。");
 }
 // Resume the world after paying bail or serving time so the guards patrol again.
 if(!law?.custody&&!railwaySecurity?.jailed&&!law?.pendingDeath&&!law?.gameOver){
  running=true;
  if(simWorld?.clock)simWorld.clock.paused=false;
 }
 saveFaunaJournal();saveLifeJournal();saveLawJournal();saveRailwaySecurityJournal();
 updateHUD();
}
function releaseRailwayCustody(result){
 if(!result.ok){log("釈放できませんでした: "+result.message);return;}
 if(result.settleReport){law.settleRailTrespass(result.stationId);saveLawJournal();}
 if(result.days)planet.advance(result.days);
 const station=stationById(result.stationId);
 if(station){
  activeSettlementId=station.id;renderer.settlementId=station.id;
  controller.x=station.site.x+14;controller.z=station.site.z-7;controller.yaw=-Math.PI*.5;
  const geo=controller.locationAt(controller.x,controller.z);
  controller.lat=geo.lat;controller.lon=geo.lon;
  controller.clearMoveTarget();renderer.patchKey=null;renderer.mapFocus=null;
  squad?.repositionAfterLanding();
 }
 finishCustody();
 saveRailwayJournal();saveRailwaySecurityJournal();log("🔓 "+result.message);updateHUD();
}
function payRailwayBail(){
 const result=railwaySecurity.payFine(amount=>railway.charge(amount));
 releaseRailwayCustody(result);
}
function serveRailwaySentence(){
 releaseRailwayCustody(railwaySecurity.serveSentence());
}
/** VR inmates speak to the visible guard and use the existing legal release paths.
 * Quest trigger/X: talk, right A: bail, right B: serve.
 */
let custodyFacilityPanel=null;
function updateCustodyFacilityPanel(){
 if(!custodyFacilityPanel){
  const panel=document.createElement("section");
  panel.id="custody-facility-panel";panel.hidden=true;
  panel.setAttribute("aria-label","拘置所生活");
  panel.style.cssText="position:fixed;bottom:66px;left:8px;z-index:60;max-width:270px;padding:9px;border:1px solid #83959e;border-radius:8px;background:#152a37e8;color:white;font-size:12px";
  panel.innerHTML='<strong>🔒 拘置所の日課</strong><div data-role="custody-status" style="margin:5px 0"></div><div style="display:flex;gap:3px;flex-wrap:wrap"><button data-action="status">状況</button><button data-action="eat">🍞 食事</button><button data-action="rest">🛏️ 休む</button><button data-action="talk">🛡️ 看守</button></div>';
  for(const b of panel.querySelectorAll("button")){
   b.type="button";b.style.cssText="padding:5px;border:1px solid #869fb0;border-radius:5px;background:#2c4351;color:white;font-size:12px";
   b.addEventListener("click",()=>b.dataset.action==="talk"?vrCustodyInteraction("talk"):performCustodyFacilityAction(b.dataset.action));
  }
  document.body.append(panel);custodyFacilityPanel=panel;
 }
 custodyFacilityPanel.hidden=!custodyFacility;
 if(!custodyFacility)return;
 const labels={wake:"起床",breakfast:"朝食",work:"作業",dinner:"夕食",return:"帰房",sleep:"就寝"};
 custodyFacilityPanel.querySelector('[data-role="custody-status"]').textContent=
  (Math.floor(custodyFacility.elapsed/300)+1)+"日目・"+labels[custodyFacility.phase]+
  "／"+(custodyFacility.door>.88?"開扉中":"施錠中")+"。東側階段から1階へ。";
}
function performCustodyFacilityAction(action){
 if(!custodyFacility)return {ok:false,message:"勾留中ではありません"};
 const result=custodyFacilityInteract(custodyFacility,action);
 if(result.ok&&squad?.frontier){
  const vitals=squad.frontier.person("player");
  if(action==="eat")eatVitals(vitals,{quality:"meal"});
  if(action==="rest")restVitals(vitals,{sleep:true});
  if(action==="eat"||action==="rest")saveLifeJournal();
 }
 if(result.message)log(result.message);
 saveCustodyFacilityJournal();updateCustodyFacilityPanel();updateHUD();
 return result;
}
function vrCustodySay(message){
 log("🛡️ 看守「"+message+"」");
 // Standard HTML overlays are invisible in immersive VR; voice is best effort.
 try{
  if(typeof speechSynthesis!=="undefined"&&typeof SpeechSynthesisUtterance!=="undefined"){
   speechSynthesis.cancel();const voice=new SpeechSynthesisUtterance(message);
   voice.lang="ja-JP";voice.rate=.92;speechSynthesis.speak(voice);
  }
 }catch(_){/* Text remains in the non-VR log. */}
 return {handled:true,ok:true,message};
}
function vrCustodyInteraction(action,detail=null){
 if(action==="climb-reset"){
  releaseAllCustodyBars(custodyClimb);
  return {handled:true,ok:true};
 }
 const jailed=Boolean(railwaySecurity?.jailed),lawHeld=Boolean(law?.custody);
 if(!jailed&&!lawHeld)return {handled:false};
 if(action==="state")return {handled:true};
 if(["climb-grab","climb-pull","climb-release","climb-foot","climb-mantle"].includes(action)){
  const blocked=Boolean(!custodyFacility||!renderer?.custodyCell||
   renderer.captureFX&&renderer.captureFX.elapsed<renderer.captureFX.duration);
  if(blocked)return {handled:true,ok:false};
  const player=custodyFacility.player;
  if(action==="climb-grab"){
   const result=grabCustodyBar(custodyClimb,player,detail?.hand,detail?.pose,
    detail?.stage,custodyFacility.door);
   return {handled:true,...result,message:result.ok?
    "鉄格子を握りました。グリップを押したまま手を下へ引くと登れます。":null};
  }
  if(action==="climb-release"){
   const ok=releaseCustodyBar(custodyClimb,detail?.hand);
   return {handled:true,ok};
  }
  if(action==="climb-pull"){
   const amount=pullCustodyBars(custodyClimb,player,detail?.poses,detail?.stage,detail?.dt);
   renderer.custodyCell=player;
   return {handled:true,ok:custodyClimbHeld(custodyClimb),amount,
    heightM:Math.max(0,player.y-BAR_FLOOR_Y)};
  }
  if(action==="climb-foot"){
   const result=braceCustodyFoot(custodyClimb,player,custodyFacility.door);
   return {handled:true,...result,message:result.ok?
    result.braced?"鉄格子の横桟に足を掛けました。グリップを握ったまま手を下へ引いて登れます。":"足掛けを外しました。":
    "鉄格子の近くで片手以上をグリップしてから左トリガーを押してください。"};
  }
  if(action==="climb-mantle"){
   const result=beginCustodyLedgeMantle(custodyClimb,player,custodyFacility.door,
    detail?.pose,detail?.stage);
   return {handled:true,...result,message:result.ok?
    result.descending?"足場から室内の床へ降ります。":"縁をつかみ、独房内側の足場へ体を引き上げます。":
    "両手のいずれかで鉄格子を握り、左トリガーで足を掛け、十分登ってから右トリガーを押してください。"};
  }
 }
 const cell=renderer?.custodyCell;
 const guard=custodyFacility?.guard||{x:-1.1,z:6.0,y:0};
 if(custodyFacility&&action==="talk"&&cell){
  if(cell.y<1.2&&Math.hypot(cell.x-1,cell.z-1.7)<5.4)
   return vrCustodySay(performCustodyFacilityAction("eat").message);
  if(cell.y>2.5&&cell.z<-6.3&&Math.hypot(cell.x+.8,cell.z+8.25)<1.85)
   return vrCustodySay(performCustodyFacilityAction("rest").message);
 }
 if(!cell||Math.hypot(cell.x-guard.x,cell.z-guard.z)>3.1||
    Math.abs((cell.y||0)-(guard.y||0))>2.3)
  return vrCustodySay("看守に近づいてくれ。食堂では食事、ベッドでは休息できる。");
 if(action==="talk"){
  custodyConversation=true;
  return vrCustodySay(jailed?
   "目が覚めたか。お前は線路に侵入した罪で拘束されている。罰金を払うなら右手のA、服役するなら右手のBだ。":
   "目が覚めたか。ここは拘置所だ。罰金を払うなら右手のA、服役するなら右手のBだ。");
 }
 if(!custodyConversation)
  return vrCustodySay("まず話しかけてくれ。右トリガー、または左のXボタンだ。");
 let result;
 if(jailed){
  if(action==="bail")result=railwaySecurity.payFine(amount=>railway.charge(amount));
  else if(action==="serve")result=railwaySecurity.serveSentence();
  else return {handled:true};
  if(result.ok)releaseRailwayCustody(result);
 }else if(lawHeld){
  if(action==="bail"){
   result=law.payFine(law.custody.faction,amount=>{
    if(townLife.coins<amount)return false;
    townLife.coins-=amount;saveTownJournal();return true;
   });
  }else if(action==="serve"){
   result=law.serveSentence(law.custody.faction);
   if(result.ok)planet.advance(result.days);
  }else return {handled:true};
  if(result.ok){finishCustody();saveLawJournal();}
 }
 return vrCustodySay(result?.message||"手続きに失敗した。");
}
function respondRailwaySecurity(choice){
 const result=railwaySecurity.respond(choice);
 if(!result.ok){log(result.message);return;}
 if(result.action==="exit"){
  const position=railwaySafeExit(activeSettlementId,controller.x,controller.z);
  if(!position||!controller.setMoveTarget(position.x,position.z))
   log("柵外への移動ができません。操作して線路から離れてください。");
  else log("🚶 柵の外へ移動します。");
 }else if(result.type==="jailed")handleRailwaySecurityEvent(result);
 else{
  if(result.action==="flee"||result.action==="resist"){
   law.reportCrime(activeSettlementId,"escape",{reporter:"railway-security"});saveLawJournal();
  }
  log(result.message);
 }
 saveRailwaySecurityJournal();updateRailwaySecurityHUD();
}
$("railway-bail").addEventListener("click",payRailwayBail);
$("railway-serve").addEventListener("click",serveRailwaySentence);
for(const [button,choice] of [
 ["railway-comply","comply"],["railway-surrender","surrender"],
 ["railway-flee","flee"],["railway-resist","resist"]
 ])$(button).addEventListener("click",()=>respondRailwaySecurity(choice));
/** Read-only directory browsing until the player explicitly selects an action. */
function openMapEntry(entry,area=false){
 if(entry.source==="animal"){
  const animal=fauna?.get(entry.id);
  if(!animal)return {ok:false,message:"動物が移動したか見つかりません。リストを更新してください"};
  mapDirectoryUI?.close();farmUI?.close();faunaUI?.open(animal.id);
  renderer.mapFocus={x:animal.x,z:animal.z};
  return {ok:true};
 }
 if(entry.source==="resident"){
  renderer.mapFocus={x:entry.x,z:entry.z};
  mapDirectoryUI?.close();townUI?.open(entry);
  return {ok:true,message:"🧑 街の住民に話しかける準備ができました"};
 }
 if(entry.source==="person"){
  const agent=squad?.get(entry.id);
  if(!agent)return {ok:false,message:"人物が見つかりません。リストを更新してください"};
  squad.choose(agent.id,{add:false});
  autoActorId=agent.id;renderAutoEditor();updateHUD();
  renderer.mapFocus={x:agent.control.x,z:agent.control.z};
  mapDirectoryUI?.close();
  return {ok:true,message:"🧍 "+agent.name+"を選択しました"};
 }
 if(entry.source==="resource"){
  const resource=(renderer?.resourceNodes||[]).find(node=>node.id===entry.id);
  if(!resource)return {ok:false,message:"資源が回収済み、または描画範囲外です。リストを更新してください"};
  if(!controller?.nearGround)return {ok:false,message:"地表へ降りてから資源を選択してください"};
  const ordered=commandResourceTap(resource,area);
  if(ordered){renderer.mapFocus={x:resource.x,z:resource.z};mapDirectoryUI?.close();}
  return {ok:ordered,message:ordered?"":"この資源には近づけません"};
 }
 if(entry.category==="buildings"){
  renderer.mapFocus={x:entry.x,z:entry.z};
  if(entry.source==="village"&&activeSettlementId!=="pioneer"&&activeSettlementId!=="wilderness"){
   mapDirectoryUI?.close();townUI?.open(entry);
   return {ok:true,message:"🏠 "+entry.title+"：近くで入室・買い物できます"};
  }
  if(entry.source==="hut"&&Math.hypot(entry.x-controller.x,entry.z-controller.z)<7){
   mapDirectoryUI?.close();tapDoor(entry.entityId);return {ok:true};
  }
  return {ok:true,message:entry.icon+" "+entry.title+"をマップ上で強調しました。"+
    " 「向かう」から近くへ移動できます（約"+Math.round(entry.distanceM)+"m）"};
 }
 return {ok:false,message:"この対象には操作がありません"};
}
function moveToMapEntry(entry,follow=false){
 if(entry.source==="person")return orderPerson(entry.id,follow);
 if(townLife.inside)return {ok:false,message:"建物の中です。まず外へ出てください"};
 if(!controller?.nearGround)return {ok:false,message:"地表へ降りてから移動を指示してください"};
 const canStand=(x,z)=>{const geo=controller.locationAt(x,z),g=terrainSurface(terrain,geo.lat,geo.lon);
  return !g.water&&!g.river&&g.elevationM<2800;};
 const reach=entry.category==="buildings"?5:entry.category==="resources"?2.6:0;
 const destination=reach?chooseWorkPoint(controller,entry,canStand,{reach}):{x:entry.x,z:entry.z};
 if(!destination)return {ok:false,message:"目標付近に立てる安全な場所がありません"};
 renderer.mapFocus={x:entry.x,z:entry.z};
 if(rtsMode){
  for(const id of squad.selected)cancelHarvestOrder(id);
  const groups=squad.selectedGroups();
  const n=groups.length>1?squad.orderGroups(groups.map(g=>g.id),"move",destination):
   groups.length===1?squad.orderGroupMove(groups[0].id,destination.x,destination.z):
   squad.orderMove([...squad.selected],destination.x,destination.z);
  updateHUD();
  return {ok:Boolean(n),message:n?"📍 "+entry.title+"へ"+n+"人を移動させます":
   "移動できません（水域・急斜面・距離などを確認してください）"};
 }
 cancelHarvestOrder("player");
 const ok=controller.setMoveTarget(destination.x,destination.z);
 updateHUD();
 return {ok,message:ok?"📍 "+entry.title+"の近くへ移動します":
  "移動できません（水域・急斜面・距離などを確認してください）"};
}
/** Ship cabin commands work while under sail and use existing vitals/items. */
function useShipFurniture(kind){
 if(!marine?.cabinId){log("船室に入ってから家具を使ってください");return;}
 const p=squad.frontier.person("player"),meal=life.inventory.meal||0;
 if(kind==="table"&&!meal){log("🍽️ 料理がありません。まず船室の調理台で魚料理を作ってください");return;}
 if(kind==="kitchen"&&((actions.resources.fish||0)<1||(actions.resources.wood||0)<1)){
  log("🍳 魚を調理するには釣った魚×1と薪（木材）×1が必要です");return;
 }
 const result=marine.cabinUse(kind);
 if(!result.ok){log(result.message);return;}
 let effect=result;
 if(kind==="bed"){
  effect=restVitals(p,{sleep:true});
  if(effect.ok){life.activity="sleep";life.activityFurnitureId=null;}
 }else if(kind==="chair"){
  effect=restVitals(p);
  if(effect.ok){life.activity="sit";life.activityFurnitureId=null;}
 }else if(kind==="table"){
  effect=eatVitals(p,{quality:"meal"});
  if(effect.ok){
   life.inventory.meal--;
   life.inventory.dirtyPlate=(life.inventory.dirtyPlate||0)+1;
   life.activity="eat";life.activityFurnitureId=null;
  }
 }else if(kind==="kitchen"){
  actions.resources.fish--;actions.resources.wood--;life.inventory.meal++;
  life.activity="cook";life.activityFurnitureId=null;
  effect={ok:true,message:"🍳 魚×1と薪×1で魚料理を作りました。食卓で食べられます"};
 }else if(kind==="bookshelf"){
  const progress=marine.voyage.progress(terrain.planet.radiusM),page=Math.floor(progress.distanceM/5000);
  const newPage=life.readPage("航海日誌",page);
  if(newPage)p.mental=clamp((p.mental||0)+1.5,0,100);
  life.activity="read";life.activityFurnitureId=null;
  effect={ok:true,message:"📚 航海日誌：出航後 "+
   (progress.distanceM/1000).toFixed(1)+"kmを航行。現在 "+
   controller.lat.toFixed(3)+"°, "+controller.lon.toFixed(3)+"°。"+
   (newPage?" 新しい航路を記録しました。":" この海域の記録を読み返しました。")};
  if(books.carried?.length>0)openBookLibrary();
 }
 if(!effect.ok)marine.cabinActivity="idle";
 else{
  if(kind==="bed")life.stats.stamina=p.stamina;
  if(kind==="bed"||kind==="chair")life.stats.hunger=100-p.hunger;
  saveLifeJournal();saveMarineJournal();
 }
 log(effect.message);updateHUD();
}
/** Ship actions are resolved in vessel coordinates, independent of global terrain. */
function interactOnShip(hit){
 const board=marine?.shipboard;
 if(!board?.active||!marine.boarded)return false;
 let result=null;
 if(hit.type==="crew"){
  const name=squad.get(hit.id)?.name||hit.name||"仲間";
  result=board.talk(hit.id,name);
  if(!result.ok){
   const crew=board.member(hit.id);
   if(crew?.zone===board.player.zone){
    const distance=Math.hypot(crew.x-board.player.x,crew.z-board.player.z);
    if(distance>3.5){
     const target={x:crew.x+Math.sin(crew.yaw||0)*1.8,z:crew.z+Math.cos(crew.yaw||0)*1.8};
     result=board.setDestination(target.x,target.z);
     if(result.ok)result.message="🚶 "+name+"に近づきます。近くで再びタップすると会話できます";
    }
   }
  }
  if(result?.ok&&result.speech)worldUI?.speak(hit.id,result.speech);
 }else if(hit.type==="door"){
  // First tap opens the visible door; next tap walks through the opening.
  if(!board.doorOpen)result=board.toggleDoor();
  else{
   result=board.player.zone==="cabin"?marine.exitCabin():marine.enterCabin();
   if(result.ok){
    life.activity="idle";life.activityFurnitureId=null;
    renderer.cameraController.smoothEye=null;renderer.cameraController.smoothTarget=null;
   }
  }
 }else if(hit.type==="helm"){
  result=board.assignHelm("player");
 }else return false;
 log(result.message);
 if(result.ok)saveMarineJournal();
 updateHUD();return true;
}
function handleSceneTap({x,y,shiftKey=false}){
 if(voyage?.carrierDocking?.visitor){carrierPortUI?.tap(x,y);return;}
 if(hangarBuggy?.surfaceDriving)return;
 if(!renderer)return;
 if(townLife.inside){townUI?.open();return;}
 if(controller?.altitudeM>ORBIT_GROUND_CUTOFF_M){
  selectOrbitLanding(x,y);return;
 }
 if(!controller?.nearGround)return;
 if(marine?.boarded?.kind==="sailing_ship"&&marine.shipboard.shipId===marine.boardedId){
  const target=renderer.pickShipboard(x,y);
  if(target&&interactOnShip(target))return;
  if(marine.shipboard.player.zone==="cabin"){
   const furniture=renderer.pickMarineFurniture(x,y);
   if(furniture)useShipFurniture(furniture.kind);
  }
  return; // Ocean terrain under the hull is not a harvest/movement target.
 }
 if(marine?.cabinId){
  const furniture=renderer.pickMarineFurniture(x,y);
  if(furniture)useShipFurniture(furniture.kind);
  return;
 }
 if(designStudio?.tap(x,y))return;
 if(ownerUI?.tap(x,y))return;
 if(constructionUI?.tap(x,y))return;
 const arrow=renderer.pickArrow(x,y);
 if(arrow){orderArrowPickup(arrow);return;}
 const tappedGuard=renderer.pickGuard(x,y);
 if(tappedGuard){
  const current=law.level(activeSettlementId);
  log(current?"🛡️ "+tappedGuard.name+"があなたを警戒しています。":"🛡️ "+tappedGuard.name+"「街の安全を守っています」");
  lawUI?.open();return;
 }
 if(frontierUI?.selectTargetAt(x,y)){renderer.selectedResource=null;return;}
 if(rtsMode&&screenActorAt(x,y)){commandRtsTap(x,y,shiftKey);return;}
 const animal=renderer.pickAnimal(x,y);
 if(animal){mapDirectoryUI?.close();farmUI?.close();faunaUI?.open(animal.id);return;}
 const pickedFarm=renderer.pickFarm(x,y);
 if(pickedFarm){mapDirectoryUI?.close();faunaUI?.close();farmUI?.open(pickedFarm.id);return;}
 if(!rtsMode){
  const townHit=renderer.pickTownTarget(x,y);
  if(townHit){mapDirectoryUI?.close();townUI?.open(townHit);return;}
 }
 if(!rtsMode){
  const hit=renderer.pickLife(x,y);
  if(hit){
   if(hit.type==="furniture"&&hit.kind==="bookshelf")openBookLibrary();
   else lifeUI.open(hit.type==="camp"?"camp":"home",hit.id);
   return;
  }
  if(access.inside&&renderer.pickBookshelf(x,y)){openBookLibrary();return;}
  const door=renderer.pickDoor(x,y);
  if(door){tapDoor(door.id);return;}
 }
 const resource=renderer.pickResource(x,y);
 if(resource){commandResourceTap(resource);return;}
 if(rtsMode&&rallyPicking)commandRtsTap(x,y,shiftKey);
}
function offerSeaEntry(hit){
 if(!hit)return false;
 const at=controller.locationAt(hit.x,hit.z);
 const water=terrainSurface(terrain,at.lat,at.lon);
 if(!water.water&&!water.river)return false;
 const max=marine.boarded?32:14;
 const distance=Math.hypot(hit.x-controller.x,hit.z-controller.z);
 if(distance>max){log("🌊 水面へ飛び込むには"+max+"m以内の水面を指定してください");return true;}
 if(controller.travelMode==="dive"){log("🤿 潜水中です。浮上ボタンで水面へ戻れます");return true;}
 const alreadySwimming=controller.travelMode==="swim";
 pendingWaterEntry=alreadySwimming?{kind:"dive"}:{kind:"jump",x:hit.x,z:hit.z};
 $("water-entry-title").textContent=alreadySwimming?"🤿 潜水しますか？":"🌊 飛び込みますか？";
 $("water-entry-description").textContent=alreadySwimming?
  "酸素を確認して水中へ潜ります。":"飛び込むと、跳躍モーションの後に水面で泳ぎ始めます。";
 $("water-entry-accept").textContent=alreadySwimming?"🤿 潜水する":"🏊 飛び込む";
 $("water-entry-confirm").hidden=false;
 return true;
}
function dismissSeaEntry(){pendingWaterEntry=null;$("water-entry-confirm").hidden=true;}
$("water-entry-cancel").addEventListener("click",dismissSeaEntry);
$("water-entry-accept").addEventListener("click",()=>{
 const request=pendingWaterEntry;dismissSeaEntry();
 if(!request)return;
 const result=request.kind==="dive"?marine.dive(controller,terrain):
  marine.jumpIntoWater(controller,terrain,request);
 log(result.message);
 if(result.ok){renderer.patchKey=null;saveMarineJournal();updateHUD();}
});
function handleSceneDoubleTap({x,y,shiftKey=false}){
 if(voyage?.carrierDocking?.visitor){carrierPortUI?.tap(x,y,true);return;}
 if(hangarBuggy?.surfaceDriving)return;
 if(!renderer)return;
 if(townLife.inside){townUI?.open();return;}
 if(marine?.boarded?.kind==="sailing_ship"&&marine.shipboard.shipId===marine.boardedId){
  const floor=renderer.pickShipboardFloor(x,y);
  if(floor){
   const result=marine.shipboard.setDestination(floor.x,floor.z);
   log(result.message);if(result.ok)saveMarineJournal();updateHUD();return;
  }
  if(marine.cabinId)return;
  if(offerSeaEntry(renderer.pickGround(x,y)))return;
  log("甲板・船室の歩ける床、または海面をダブルタップしてください");return;
 }
 if(marine?.cabinId)return;
 if(controller?.altitudeM>ORBIT_GROUND_CUTOFF_M){
  if(selectOrbitLanding(x,y))confirmOrbitLanding();
  return;
 }
 if(!controller?.nearGround)return;
 if(designStudio?.tap(x,y))return;
 if(ownerUI?.active){ownerUI.tap(x,y);return;}
 if(constructionUI?.kind)return;
 // A double tap orders ground movement even when an animal or building overlaps.
 const ground=renderer.pickGround(x,y);
 if(!ground){log("地面を指定できません。");return;}
 if(offerSeaEntry(ground))return;
 renderer.selectedResource=null;
 faunaUI?.close();farmUI?.close();mapDirectoryUI?.close();
 if(rtsMode){
  for(const id of squad.selected)cancelHarvestOrder(id);
  commandRtsTap(x,y,shiftKey,true);
 }else{
  cancelHarvestOrder("player");
  if(controller.setMoveTarget(ground.x,ground.z))log("📍 目的地を設定しました。移動を開始します。");
  else log("移動できない地点です（水域・急斜面・距離を確認してください）。");
 }
}
constructionUI=new ConstructionPlacement({
 canvas:$("world"),system:constructions,kindSelect:$("construction-kind"),
 toggle:$("construction-mode"),cancel:$("construction-cancel"),status:$("construction-status"),
 rts:()=>rtsMode,pick:(x,y)=>renderer.pickGround(x,y),
 surface:(x,z)=>{const p=controller.locationAt(x,z);return {...terrainSurface(terrain,p.lat,p.lon),lat:p.lat,lon:p.lon};},
 resources:()=>actions.resources,existing:()=>actions.structures.filter(a=>a.progress>=1),
 commit:()=>{
  try{localStorage.setItem(STRUCTURES_JOURNAL_KEY,JSON.stringify(constructions.snapshot()));}
  catch(_){log("建築物の自動保存に失敗しました");}
  updateHUD();saveLifeJournal();
 },log
});
ownerUI=installOwnerEditor({
 getWorld:()=>ownerWorld,getTerrain:()=>terrain,getController:()=>controller,getRenderer:()=>renderer,
 onEnter:()=>constructionUI?.setKind(null),
 onCommit:()=>{if(renderer)renderer.patchKey=null;saveOwnerJournal();},log
});
assetStudio=installAssetStudio({getWorld:()=>ownerWorld,
 onCommit:()=>{ownerUI?.reset();if(renderer)renderer.patchKey=null;saveOwnerJournal();},log});
const designCanPlace=()=>Boolean(controller?.nearGround&&ownerWorld&&renderer&&!townLife?.inside&&!law?.custody&&!marine?.cabinId&&!marine?.boarded&&!ferry?.boarded&&!railway?.boarded&&!railwaySecurity?.jailed);
designStudio=installDesignStudio({getWorld:()=>ownerWorld,canPlace:designCanPlace,
 getSurface:(lat,lon)=>terrainSurface(terrain,lat,lon),
 getGround:(x,y)=>{const p=renderer?.pickGround(x,y);if(!p)return null;const g=controller.locationAt(p.x,p.z);return {...g,surface:terrainSurface(terrain,g.lat,g.lon)};},
 getDefaultGround:parts=>{if(!designCanPlace())return null;const d=Math.max(5,...parts.map(p=>Math.hypot(p.x,p.z)+Math.max(p.width,p.depth)/2+3));const g=controller.locationAt(controller.x+Math.sin(controller.yaw)*d,controller.z+Math.cos(controller.yaw)*d);return {...g,surface:terrainSurface(terrain,g.lat,g.lon)};},
 onCommit:()=>{ownerUI?.reset();if(renderer)renderer.patchKey=null;saveOwnerJournal();},log});
shipModeling=installShipModelingBench({getVoyage:()=>voyage,getWorld:()=>ownerWorld,onCommit:saveOwnerJournal,log,taxQuote:gross=>quoteConquestTrade(gross,"UC"),taxCommit:commitConquestTrade});
let starwayInspection=null;
const starwayContext=job=>{
 const d=voyage?.carrierDocking,p=d?.visitor;
 const sourceBody=shipModeling?.buggyLedger?.market?.stationCity?.starway?.signedBody;
 const loadAtPort=!!(p&&(!sourceBody||voyage.flightBodyId===sourceBody)&&dockPortId(d)==="orbital-station"&&!p.largeShipBoarded&&portNearby(d,EXIT_RAMP.end).some(n=>n.id==="guild"&&n.available));
 const nearNpc=p&&!p.largeShipBoarded?portNearby(d,EXIT_RAMP.end).find(n=>n.available&&n.npc)?.npc:null;
 const guildAtPort=!!(p&&!p.largeShipBoarded&&portNearby(d,EXIT_RAMP.end).some(n=>n.available&&n.id==="guild"));
 const site=solarSystem?.currentId,ground=conquestGround()&&designCanPlace(),radius=planet?.radiusM;
 const industries=shipModeling?.buggyLedger?.market?.stationCity?.starway?.industries;
 const distances={};let anchor=null;
 if(ground){
  const here={lat:controller.lat,lon:controller.lon,yaw:controller.yaw};
  for(const f of groundFacilities(industries,site))distances[f.id]=facilityDistance(here,f.anchor,radius);
  const x=controller.x+Math.sin(controller.yaw)*38,z=controller.z+Math.cos(controller.yaw)*38;
  const g=controller.locationAt(x,z),surfaces=[[0,0],[-14,-12],[14,-12],[-14,12],[14,12]].map(([dx,dz])=>{const q=controller.locationAt(x+dx,z+dz);return terrainSurface(terrain,q.lat,q.lon);});
  const candidate={lat:g.lat,lon:g.lon,yaw:controller.yaw};
  const existing=[...(ownerWorld?.buildings||[]),...(ownerWorld?.primitives||[])].some(b=>facilityDistance(candidate,{lat:b.lat,lon:b.lon,yaw:0},radius)<22);
  const ship=surfaceShip?.present(site)?surfaceShip:null;
  const nearShip=ship&&facilityDistance(candidate,{lat:ship.lat,lon:ship.lon,yaw:0},radius)<45;
  if(!existing&&!nearShip&&surfaces.every(v=>!v.water&&!v.river&&Number.isFinite(v.elevationM))&&Math.max(...surfaces.map(v=>v.elevationM))-Math.min(...surfaces.map(v=>v.elevationM))<=3&&facilitySiteClear(industries?.facilities||[],site,candidate,radius))anchor=candidate;
 }
 const orbital=!!voyage?.active&&!voyage.carrierDocking&&!voyage.monitorIntro&&["origin-orbit","orbit"].includes(voyage.status);
 const orbitBody=orbital?(voyage.status==="origin-orbit"?voyage.originId:voyage.flightBodyId):null;
 const raid=industries?.raidMission,raidTarget=raid&&renderer?.shipCombat?.targets.find(t=>t.id==="starway-raid-"+raid.id);
 const raidDistance=orbital&&raidTarget?shipContactDistance(raidTarget,voyage):null;
 const industryContext={loadAtPort,guildAtPort,nearNpc,site,ground,anchor,radius,distances,orbital,orbitBody,raidId:raid?.id,raidDistance,surrendered:!!raidTarget?.surrendered&&raidTarget.hp>0,destroyed:raidTarget?.hp<=0,orbitStar:orbitBody?systemIdFor(orbitBody):null,inspection:starwayInspection,faction:carrierGuild.current?.name||null};
 if(!job||voyage||!controller?.nearGround||solarSystem?.currentId!==job.body||townLife?.inside)return industryContext;
 const place=(settlementLocations||=settlementDestinations(terrain)).find(d=>d.id===job.destination);
 return place?{...industryContext,body:job.body,destination:job.destination,distance:seaDistance({lat:controller.lat,lon:controller.lon},place,planet.radiusM)}:industryContext;
};
starwayUI=installStarwayUI({getLedger:()=>shipModeling?.buggyLedger,getContext:starwayContext,inspectFacility:id=>{
 const ctx=starwayContext();const f=shipModeling?.buggyLedger?.market?.stationCity?.starway?.industries?.facilities.find(f=>f.id===id&&f.type==="solar");
 if(id===starwayInspection){starwayInspection=null;return {ok:true,message:"発電所の整備接近表示を解除しました。"};}
 if(!f||ctx.orbitStar!==f.site)return {ok:false,message:"発電所と同じ恒星系の惑星周回軌道に進んでください。"};
 starwayInspection=id;return {ok:true,message:"整備接近表示：発電所を局所航行シーンに表示しました（軌道距離は恒星系マップ参照）。"};
 },foundFaction:(name,mark)=>{
 if(!starwayContext().guildAtPort)return {ok:false,message:"任務受付へ移動してください"};
 if(shipModeling?.buggyLedger?.market?.stationCity?.starway?.industries?.career!=="rebel")return {ok:false,message:"独立勢力ルートを選択してください"};
 const r=carrierGuild.found(name,mark,planet.timeDays);if(r.ok){conquestDirty=true;saveCelestialVoyage();}return r;
 },bodyName:id=>BODIES.find(b=>b.id===id)?.name||id,destinationName:id=>destinationById(id)?.name||id,
 available:()=>!!carrierGuild?.data?.starwayContract?.active&&(!monitorEdition||monitorLesson?.stage==="done")&&!xrUI?.active,notify:log});
carrierPortUI=installCarrierPortUI({openStarway:()=>starwayUI?.open(),signStarway:name=>{
 // In the free-play edition players may sign directly with Beckett. The
 // monitor edition must first finish its rescue story.
 if(monitorEdition&&monitorLesson?.stage!=="done")return {ok:false,message:"導入任務を完了してください"};
 const ledger=shipModeling.buggyLedger,r=ledger.stationCity("starway-sign",{name,body:solarSystem.currentId});
 if(r.ok){carrierGuild.data.starwayContract={company:ledger.market.stationCity.starway.name,active:true,signedDay:planet.timeDays,body:solarSystem.currentId};saveCelestialVoyage();}
 return r;
 },getRenderer:()=>renderer,getVoyage:()=>voyage,getCombat:()=>shipCombatUI?.getCombat(voyage),getGuild:()=>carrierGuild,getLedger:()=>shipModeling.buggyLedger,
 getDay:()=>planet.timeDays,getBody:()=>voyage?.status==="origin-orbit"?voyage.originId:voyage?.flightBodyId||solarSystem.currentId,
 getBodies:()=>BODIES.filter(b=>b.landable),getDestinations:()=>DESTINATIONS,getName:()=>squad?.get("player")?.name||"自分",
 deliveryContext:()=>{const m=carrierGuild.activeDelivery;if(!m||voyage||!controller?.nearGround||solarSystem?.currentId!==m.body||townLife?.inside)return null;const place=(settlementLocations||=settlementDestinations(terrain)).find(d=>d.id===m.destination);return place?{body:m.body,destination:m.destination,distance:seaDistance({lat:controller.lat,lon:controller.lon},place,planet.radiusM)}:null;},
 save:saveCelestialVoyage,notify:log,rampEnd:EXIT_RAMP.end});
conquestUI=installConquestUI({getGuild:()=>carrierGuild,getContext:conquestContext,getLedger:()=>shipModeling.buggyLedger,visit:place=>visitSettlement(place),notify:log});
function placeBuggyPlayer(point,pose,look=0){
 const previousX=controller.x,previousZ=controller.z;
 const geo=controller.locationAt(point.x,point.z);
 controller.x=point.x;controller.z=point.z;controller.lat=geo.lat;controller.lon=geo.lon;
 controller.yaw=Math.atan2(Math.sin(Math.PI-pose.yaw+look),Math.cos(Math.PI-pose.yaw+look));
 const altitude=pose.spec?.mech?Math.max(2.5,(pose.lift??0)+2.5):2.5;
 controller.altitudeM=altitude;if(pose.spec?.mech)controller.targetAltitudeM=altitude;else controller.targetAltitude(altitude);controller.travelMode="walk";
 controller.jumpY=0;controller.jumpV=0;controller.clearMoveTarget();
 controller.moving=Math.abs(pose.speed??0)>.05;controller.blocked=false;
 controller.totalDistanceM+=Math.hypot(point.x-previousX,point.z-previousZ);
}
function sortieResourceNodes(frame){
 const cx=frame.x,cz=frame.z,owner=renderer.ownerWorld;
 const location=(x,z)=>controller.locationAt(x,z);
 const biomeAt=(x,z)=>{const at=location(x,z);return terrainSurface(terrain,at.lat,at.lon);};
 const plan=planWorldScenery({seed:planet.seed,cx,cz,radius:145,barren:!planetHasFlora(planet.id),planetId:planet.id,day:planet.timeDays,settlementId:renderer.settlementId,
  groundAt:(x,z)=>biomeAt(cx+x,cz+z).elevationM,biomeAt});
 const local=pos=>{const p=geoLocal(controller.origin.lat,controller.origin.lon,pos.lat,pos.lon,planet.radiusM);return {x:p.eastM,z:p.northM};};
 const plots=(owner?.buildings||[]).map(local),lanes=(owner?.roads||[]).flatMap(r=>r.points.slice(1).map((b,i)=>({a:local(r.points[i]),b:local(b),radius:r.width/2+2})));
 const free=n=>!plots.some(p=>Math.hypot(n.x-p.x,n.z-p.z)<11)&&!lanes.some(({a,b,radius})=>{
  const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((n.x-a.x)*dx+(n.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(n.x-a.x-t*dx,n.z-a.z-t*dz)<radius;
 });
 return plan.trees.filter(n=>n.kind==="stone"&&free(n)&&!crewHullBlocked({x:n.x,z:n.z,yaw:0,spec:{halfWidth:.8,halfLength:1}},frame));
}
function advanceCrewMining(dt,{sortie=false,nodes=null,returnRequested=false}={}){
 const model=hangarBuggy?.model,ctx=buggySurfaceContext();if(!model||!ctx||!crewMining.enabled)return;
 const frame=ctx.site?crewShipFrame(controller,ctx.site):null,source=nodes||renderer.resourceNodes;
 let done=false;
 crewMining.tick(dt,{fleet:model.fleet,ctx,nodes:source,visual:n=>harvest.visual(n),
  stepDrive:crewSurfaceStep,snapshot:crewSurfaceSnapshot,ground:(x,z)=>crewSurfaceHeight(controller,x,z),
  blocked:(a,b)=>crewHullBlocked(b,frame)||ctx.blocked(a,b)||!sortie&&Math.hypot(b.x-controller.x,b.z-controller.z)<3,
  work:{cargo:id=>excavation.cargo(id),perform:(action,item,p)=>performExcavation(action,item.id,item,p,true,"crew-miner",source),
   ...(sortie?{center:frame,preferredTarget:sortiePreferred,returnRequested,onSearch:()=>{done=true;},onUnload:()=>{
    const cargo=excavation.cargo(crewMining.id);
    if(!cargoMass(cargo.bucket)&&!cargoMass(cargo.bed))done=true;
   }}:{}),
   haulTarget:(pose,miner)=>{
    if(!frame)return null;
    const local=shipWorldToLocal(frame.x,frame.z,frame.yaw,pose.x,pose.z);
    const side=miner.haulSide??=local.x<0?-1:1;
    const z=EXIT_RAMP.end+8,x=side*(SHIP_HALF_WIDTH+5);
    const intermediate=Math.abs(local.x)<SHIP_HALF_WIDTH+3&&local.z<EXIT_RAMP.end+3;
    return {...shipLocalToWorld(frame.x,frame.z,frame.yaw,x,intermediate?local.z:z),final:!intermediate};
   }},
  persist:()=>{try{shipModeling.buggyLedger.save(model.snapshot());}catch{crewMining.stop();log("採掘クルー：車両保存失敗のため停止");}}
 });
 return {done,blocked:!crewMining.enabled,message:crewMining.status};
}
function advanceCrewSortie(dt){
 if(!crewSortie.active||!(dt>0))return;
 const model=hangarBuggy?.model,ctx=buggySurfaceContext(),v=voyage,frame=ctx?.site&&crewShipFrame(controller,ctx.site);
 if(!model||!ctx?.canDrive||!v||!frame){crewSortie.pause("着陸地点を確認してください");return;}
 const fleet=model.fleet,item=fleet.get(crewSortie.itemId),i=v.interior,expectedStage=item?.crewStage;
 const ground=(x,z)=>crewSurfaceHeight(controller,x,z),shipGround=(x,z)=>shipGroundHeight(terrain,ctx.site,x,z);
 const persist=stage=>{shipModeling.buggyLedger.save(model.snapshot());conquestDirty=true;if(stage){const r=saveCelestialVoyage();if(!r.ok)throw Error(r.message);}};
 const occupiedOuter=()=>[...fleet.vehicles.filter(q=>q.hangarPose).map(q=>({...q.hangarPose,spec:q.spec})),...(model.drive&&!model.surfaceActive?[model.drive]:[]),...(fleet.drive&&!fleet.surfaceActive?[fleet.drive]:[])].some(p=>vehicleFootprint(p).some(([x,z])=>z>SHIP_STERN-.25&&Math.abs(x)<EXIT_RAMP.halfWidth+.25));
 try{
  crewSortie.tick(dt,{fleet,ship:v,frame,ground,shipGround,persist,
   manualBusy:()=>!!(model.drive||fleet.drive||model.turntableMotion||model.removalMotion||model.handling?.transit),
   canIndex:()=>model.canIndex(i.deck==="lower"?i:null,true),
   deckBlocked:p=>collides(p,[...fleet.obstacles(item.id),...workshopObstacles(model),...(i.deck==="lower"||i.deck==="ramp"?[{x:i.x,z:i.z,yaw:0,spec:{halfWidth:.45,halfLength:.45}}]:[])]),
   surfaceBlocked:(a,b)=>crewHullBlocked(b,frame)||ctx.blocked(a,b)||fleet.vehicles.some(o=>o!==item&&o.surfacePose&&(()=>{const q=fleet.surfacePosition(o,ctx);return q&&collides(b,[q]);})()),
   surfacePosition:q=>fleet.surfacePosition(q,ctx),snapshotSurface:p=>crewSurfaceSnapshot(p,controller,ctx.bodyId),stepDrive:crewSurfaceStep,
   gate:(which,open,complete)=>v.interior.duties.requestAirlock((which==="outer"?"外":"内")+"ハッチ"+(open?"開放":"閉鎖"),()=>{
    const result=!crewSortie.active||voyage!==v||item?.crewStage!==expectedStage?{ok:false,message:"採掘任務は停止中です"}:which==="outer"&&!open&&occupiedOuter()?{ok:false,message:"車両がランプ上にあります"}:v.crewCargoGate(which,open);
    if(result.ok&&surfaceShip?.present(solarSystem.currentId)){surfaceShip.hatchOpen=v.hatchOpen;renderer.patchKey=null;}
    complete(result);return result;
   }),
   mine:recall=>{
    if(!item?.surfacePose||!fleet.surfacePosition(item,ctx))return {blocked:true,message:"採掘車の地表位置を確認してください"};
    if(!crewMining.enabled){crewMining.clear();crewMining.enabled=true;}
    sortieNodes??=sortieResourceNodes(frame);
    const r=advanceCrewMining(dt,{sortie:true,nodes:sortieNodes,returnRequested:recall});
    if(r?.done||r?.blocked){crewMining.stop();}
    return r;
   },
   complete:()=>{crewMining.stop();sortieNodes=null;sortiePreferred=null;log("採掘班：自動帰庫完了。車両を駐機しました");saveCelestialVoyage();}
  });
 }catch(error){crewMining.stop();crewSortie.pause("採掘任務停止："+error.message);log(crewSortie.status);}
}
function excavatorAction(action,id){
 const fleet=hangarBuggy?.model?.fleet,item=fleet?.get(id),p=fleet?.drive;
 const fail=message=>({ok:false,message});
 if(!item||item.kind!=="excavator"||item.service?.removed||fleet.activeId!==id||!p?.engine||Math.abs(p.speed)>.05)return fail("シャベルカーに乗車し、停車・エンジンONで操作してください");
 const onSurface=fleet.surfaceActive&&item.surfacePose?.bodyId===solarSystem.currentId&&conquestGround();
 if(!onSurface&&!(voyage?.active&&voyage.isGrounded?.()&&!fleet.surfaceActive))return fail("地上か着陸した船内で作業してください");
 return performExcavation(action,id,item,p,onSurface,"player");
}
function performExcavation(action,id,item,p,onSurface,actor,nodes=renderer.resourceNodes){
 const fail=message=>({ok:false,message});
 if(!p?.engine||Math.abs(p.speed)>.05)return fail("停車・機関ONで操作してください");
 const pending=excavation.claim(actions.resources,excavationApplied,writeLifeJournal);
 if(!pending.ok)return pending;
 if(action==="scoop"){
  if(!onSurface)return fail("採掘は惑星上で行ってください");
  const quotes=[];
  const r=excavation.scoop({id,pose:p,arm:item.arm,nodes,harvest,ground:(x,z)=>surfaceHeight(controller,x,z),persist:writeWorldJournal,
   adjustDrops:(drops,node)=>{
    const point=conquestRegion(controller.locationAt(node.x,node.z));if(!point)return drops;
    const net={...drops};for(const [unit,gross] of Object.entries(drops)){const q=carrierGuild.conquest.quote(solarSystem.currentId,point.id,"mining",gross,unit,actor);if(q){quotes.push(q);net[unit]=Math.max(0,gross-q.tax);}}
    return net;
   }});
  if(r.ok){
   for(const q of quotes)carrierGuild.conquest.commit(q);
   if(quotes.length){conquestDirty=true;const tax=quotes.filter(q=>q.tax).map(q=>(resourceNames[q.unit]||q.unit)+" "+q.tax).join(" / ");if(tax)log("⚑ 採掘税："+tax);}
   if(r.result.stage==="collected")carrierGuild.mine(solarSystem.currentId,Object.values(r.result.drops).reduce((a,b)=>a+b,0));
   renderer.patchKey=null;emitHarvestEffect(r.node,r.result,squad?.get?.("player"));updateHUD();
  }return r;
 }
 if(action==="load")return excavation.load(id,p,item.arm,writeWorldJournal);
 if(action==="unload"){
  const r=excavation.unload(id,item.arm,writeWorldJournal);if(!r.ok)return r;
  const claimed=excavation.claim(actions.resources,excavationApplied,writeLifeJournal);
  if(!claimed.ok)return claimed;
  updateHUD();return {...r,message:r.message+"・インベントリへ収納"};
 }
 return fail("操作を選択してください");
}
// Contacts are shared between lock acquisition and firing; no fabricated targets.
function mechContacts(p,gear){
 const site=surfaceShip?.present(solarSystem?.currentId)?surfaceShip:null;
 if(p.space){
  if(!voyage?.orbitalAirlockAllowed?.()||!voyage.interior.mechEVA)return [];
  const c=shipCombatUI?.getCombat(voyage);if(!c||c.playerSurrendered)return [];
  c.anchorEncounter(voyage);
  return c.allContacts.filter(t=>gear.tool?t.faction==="resource":t.faction==="hostile"&&!t.surrendered&&t.hp>0).map(t=>{const [x,y,z]=shipContactPosition(t,voyage);return {id:"space:"+t.id,x,y,z,faction:t.faction,hp:t.hp,maxHp:t.maxHp,contact:t,name:t.name};});
 }
 if(!activeMechPose()||!running)return [];
 if(gear.tool)return (renderer.resourceNodes||[]).filter(n=>n.kind==="stone"&&harvest.visual(n)).map(n=>({...n,y:(surfaceHeight(controller,n.x,n.z)??0)+.7,faction:"resource",node:n}));
 const frame=site?crewShipFrame(controller,site):null,a=carrierGuild.conquest.active;
 const pad=site?(site.padElevationM??terrainSurface(terrain,site.lat,site.lon).elevationM):0;
 return collectMechGroundContacts({frame,patrols:site?.surfaceEncounter.living??[],
  patrolGround:u=>{const h=shipGroundHeight(terrain,site,u.x,u.z);return (Number.isFinite(h)?h:-2)+pad+2;},
  ground:(x,z)=>{const h=surfaceHeight(controller,x,z);return Number.isFinite(h)?Math.max(0,h):null;},
  enemies:battle?.enemies??[],assault:a?.body===solarSystem.currentId?a:null});
}
function playMechBoom(strength=1){
 const ac=shipAlarmAudio;if(ac?.state!=="running")return;
 try{const t=ac.currentTime,seconds=.48,buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*seconds),ac.sampleRate),samples=buf.getChannelData(0);
  let last=0;for(let i=0;i<samples.length;i++){last=.86*last+.14*(Math.random()*2-1);samples[i]=last*Math.exp(-8*i/samples.length);}
  const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();source.buffer=buf;filter.type="lowpass";filter.frequency.value=145;gain.gain.value=Math.min(.50,.28*strength);source.connect(filter);filter.connect(gain);gain.connect(ac.destination);source.start(t);}
 catch(_){/* Sound is optional; the visual effect remains. */}
}
function mechSonic(p){log(frameLabel(p)+"：音速突破 M"+(p.mach??1).toFixed(2));playMechBoom(1);}
function mechLanding(p){
 if(!activeMechPose()||!running)return;
 if(p.impactSpeed>0)log(frameLabel(p)+" 着地 "+p.impactSpeed.toFixed(1)+" m/s"+(p.landingStrength>0?"・衝撃波":""));
 if(!p.landingStrength)return;
 playMechBoom(.5+p.landingStrength*.5);
 const radius=p.impactRadius||0,duration=.45+p.landingStrength*.85;
 const near=(x,z)=>Math.hypot(x-p.x,z-p.z)<=radius;
 for(const e of battle?.enemies??[])if(e.hp>0&&near(e.x,e.z))e.mechStagger=Math.max(e.mechStagger??0,duration);
 for(const a of squad?.agents??[])if(a.id!=="player"&&a.hp>0&&near(a.control.x,a.control.z))a.mechStagger=Math.max(a.mechStagger??0,duration);
 const site=surfaceShip?.present(solarSystem.currentId)?surfaceShip:null;
 const frame=site?crewShipFrame(controller,site):null;
 if(frame)for(const u of site.surfaceEncounter.living){const q=shipLocalToWorld(frame.x,frame.z,frame.yaw,u.x,u.z);if(encounterAltitude(u.kind)===0&&near(q.x,q.z))u.mechStagger=Math.max(u.mechStagger??0,duration);}
}
function gatherResource(node,tool){
 const p=activeMechPose(),current=node&&harvest.visual(node,planet.timeDays);
 if(!running||!p||p.space||p.flightEngaged||!current||gatherTool(current)!==tool||Math.hypot(node.x-p.x,node.z-p.z)>3)return null;
 const result=tool==="fruit"?harvest.pickFruit(current,planet.timeDays):harvest.hit(current,tool);
 if(result.ok){
  if(result.drops?.appleSeed){
   farm.seeds.apple+=result.drops.appleSeed;delete result.drops.appleSeed;saveFarmJournal();
  }
  updateHarvestWorld(result,current,"M-01 自動採取");
  if(tool==="mine"&&result.stage==="collected")carrierGuild.mine(solarSystem.currentId,Object.values(result.drops||{}).reduce((a,b)=>a+b,0));
 }
 return result;
}
function mechSurfaceAction(gear,p,heading,pitch=0,lockId=null){
 const fleet=hangarBuggy?.model?.fleet;
 if(fleet?.get(fleet.activeId)?.kind!=="mech"||fleet.drive!==p||!mechCanUse(p,fleet.surfaceActive)||(wristTime?.worldDelta(1)??1)<=0)return {ok:false,message:"起動して船外に出てください"};
 if(!p.space&&(!fleet.surfaceActive||!running))return {ok:false,message:"惑星上で時間を再開してください"};
 const contacts=mechContacts(p,gear);
 const origin=gear.range<=5?{...p,spec:{...p.spec,eyeHeight:Math.min(p.spec.eyeHeight,2.2)}}:p;
 const options={faction:gear.tool?"resource":"hostile",cone:gear.tool?.65:p.sight&&gear.range>5?.085:.48};
 const t=(lockId&&!gear.tool?mechLockedContact(origin,contacts,gear.range,lockId):null)??mechTarget(origin,contacts,gear.range,heading,pitch,options);
 if(gear.id==="missile"){
  const targets=mechSalvoTargets(p,contacts,gear.range,gear.count??1,t?.id);
  if(!targets.length)return {ok:false,message:"誘導ミサイル：射程内の敵をロックしてください"};
  targets.forEach((target,i)=>launchMechShot(p,gear,heading,pitch,target,i,targets.length));
  return {ok:true,message:"誘導ミサイル "+targets.length+"発 / "+new Set(targets.map(t=>t.id)).size+"目標"};
 }
 if(!gear.tool&&gear.range>5){
  // Only an explicit lock may pull a hand shot away from the reticle.
  const lock=lockId&&t?.id===lockId?t:null;
  launchMechShot(p,gear,heading,pitch,lock);
  return {ok:true,message:gear.name+"：発射"+(lock?" / "+lock.name:"")};
 }
 if(!t)return {ok:!gear.tool,message:gear.name+"：照準範囲に対象なし"};
 if(p.space){
  const c=shipCombatUI?.getCombat(voyage);if(!c)return {ok:false,message:"現在は装備使用不可"};
  let result;if(gear.tool){result=c.industry.mine(t.contact.id,{weapon:"rapid",distance:Math.hypot(t.x-p.x,t.y-p.y-origin.spec.eyeHeight,t.z-p.z)});if(result.ok)c.flashes.push({id:t.contact.id,seconds:.45,shield:false});}
  else{c.applyDamage(t.contact,gear.damage,t.contact.id);c.flashes.push({id:t.contact.id,seconds:.3,shield:false});result={ok:true,message:gear.name+" 命中："+t.name};}
  voyage.shipSystems=c.systemSnapshot();saveCelestialVoyage();return result;
 }
 if(!fleet.surfaceActive||!running)return {ok:false,message:"惑星上で使用してください"};
 if(gear.tool){
  const node=t.node;if(!node||!harvest.visual(node))return {ok:false,message:"採掘対象なし"};
  const result=harvest.hit(harvest.visual(node),gear.tool);
  if(result.ok){updateHarvestWorld(result,node,frameLabel(p));if(result.stage==="collected")carrierGuild.mine(solarSystem.currentId,Object.values(result.drops||{}).reduce((a,b)=>a+b,0));}
  return {ok:result.ok,message:result.message};
 }
 const ok=mechGroundHit(p,t,gear.damage);return {ok,message:gear.name+(ok?" 命中："+t.name:" 使用不可")};
}
function mechHitFeedback(p,target,hp){
 p.lastMechHit={message:(hp<=0?"撃破 ":"命中 ")+target.name+" HP "+Math.max(0,Math.ceil(hp))+"/"+(target.maxHp??"?"),seconds:2};
 if(hp<=0)log(frameLabel(p)+"："+target.name+" 撃破");
}
function mechGroundHit(p,target,damage){
 const e=target.enemy;
 if(!target.patrol&&!e?.conquestAssault){
  if(!e||!battle.enemies.includes(e)||e.hp<=0||e.surrendered||["friendly","neutral","unknown"].includes(e.faction))return false;
  battle.damage(e,damage);
 }else if(!shipDefenseShot(target,damage))return false;
 mechHitFeedback(p,target,target.patrol?.hp??e.hp);return true;
}
function mechEnemyAttack(p,enemy,origin,damage){
 enemy.mechAttackSerial=(enemy.mechAttackSerial??0)+1;
 if(enemy.mechAttackSerial%3===1&&launchIncomingMechMissile(p,origin,damage+3))return {incoming:true};
 return damageActiveMech(damage,p,origin);
}
function mechCombatStep(p,dt){
 const f=hangarBuggy?.model?.fleet,s=f?.get(f.activeId)?.mechSystems,contacts=mechContacts(p,{});
 if(p.space){
  p.evaThreatTimer=Math.max(0,(p.evaThreatTimer??0)-dt);
  const enemy=mechRadarTargets(p,contacts,110)[0];
  if(enemy&&p.evaThreatTimer===0){if(launchIncomingMechMissile(p,[enemy.x,enemy.y,enemy.z],10))p.evaThreatTimer=6;}
 }
 stepMechDefense(p,s,dt,(damage,source)=>damageActiveMech(damage,p,source),p.space?undefined:(x,z)=>surfaceHeight(controller,x,z));
 if(p.lastMechHit)p.lastMechHit.seconds=Math.max(0,p.lastMechHit.seconds-dt);
 advanceMechShots(p,dt,contacts,(target,damage)=>{
  if(p.space){const c=shipCombatUI?.getCombat(voyage);if(!c||!target.contact||target.contact.hp<=0)return false;c.applyDamage(target.contact,damage,target.contact.id);c.flashes.push({id:target.contact.id,seconds:.3,shield:false});voyage.shipSystems=c.systemSnapshot();saveCelestialVoyage();mechHitFeedback(p,target,target.contact.hp);return true;}
  return mechGroundHit(p,target,damage);
 },p.space?undefined:(x,z)=>surfaceHeight(controller,x,z));
}
function activeMechPose(){const f=hangarBuggy?.model?.fleet;return f?.get(f.activeId)?.kind==="mech"&&f.surfaceActive?f.drive:null;}
function damageActiveMech(amount,pose=null,source=null){const f=hangarBuggy?.model?.fleet,p=pose??activeMechPose();if(!p||f?.drive!==p||f.get(f.activeId)?.kind!=="mech")return null;amount=shieldHit(p,amount,source);const hull=Math.max(0,(p.hull??200)-amount);if(hull===0){p.flightEngaged=false;p.boostMode=false;}p.hull=hull;f.get(f.activeId).mechSystems.hull=hull;return {hp:hull,damage:amount};}
function mechWaveStart(){
 const w=enemyWaveState();if((wristTime?.worldDelta(1)??1)<=0)return {ok:false,message:"時間停止を解除してください"};
 if(!activeMechPose()||!w.canStart||!w.encounter.startWaves("mech"))return {ok:false,message:"開始不可：既存の接触・WAVEを確認"};
 running=true;simWorld.clock.paused=false;conquestDirty=true;return {ok:true,message:"大型ロボ WAVE 1/3 開始"};
}
// Navigation contacts are real encounter positions or loaded terrain resources,
// not weapon locks. Mark the safe approach point separately from the visible object.
function mechNavigationContacts(p){
 if(p.space){
  const out=[{id:"nav:home",name:"母艦・船尾",home:true,x:0,y:2,z:EXIT_RAMP.end,approach:{x:0,y:0,z:EXIT_RAMP.end+1.5},radius:.45}];
  const c=voyage?.interior?.mechEVA&&shipCombatUI?.getCombat(voyage);
  if(c){c.anchorEncounter(voyage);for(const t of c.nonHostiles){
   const [x,y,z]=shipContactPosition(t,voyage);
   const resource=t.faction==="resource",radius=resource?4.2:t.type==="station"?100:t.hull==="carrier"?42:t.hull==="cargo"?22:12;
   out.push({id:"nav:space:"+t.id,name:t.name,faction:t.faction,x,y,z,approach:{x,y:y-(resource?2.2:0),z},radius});
  }}
  return [...universeCrew.mechTargets(p),...out];
 }
 if(!activeMechPose())return [];
 const site=surfaceShip?.present(solarSystem.currentId)?surfaceShip:null,frame=site&&crewShipFrame(controller,site),out=[];
 if(frame){const q=shipLocalToWorld(frame.x,frame.z,frame.yaw,0,EXIT_RAMP.end+5),y=surfaceHeight(controller,q.x,q.z);
  if(Number.isFinite(y))out.push({id:"nav:home",name:"母艦・船尾",home:true,...q,y,radius:1.2});}
 const nearby=(renderer?.resourceNodes??[]).filter(n=>n.kind==="stone")
  .map(n=>({n,d:Math.hypot(n.x-p.x,n.z-p.z)})).filter(t=>t.d<=300)
  .sort((a,b)=>a.d-b.d);
 for(const {n} of nearby){
  const node=harvest.visual(n);if(!node)continue;const y=surfaceHeight(controller,n.x,n.z);if(!Number.isFinite(y))continue;
  out.push({id:"nav:resource:"+n.id,name:node.name||"鉱床",faction:"resource",x:n.x,y:y+.7,z:n.z,approach:{x:n.x,y,z:n.z},radius:2.8});
  if(out.length>=16)break;
 }
 return [...universeCrew.mechTargets(p),...out];
}
function buggySurfaceContext(){
 if(!controller||!terrain||!solarSystem)return null;
 const site=surfaceShip?.present(solarSystem.currentId)?surfaceShip:null;
 const canDrive=!law?.custody&&!railwaySecurity?.jailed&&!law?.pendingDeath&&!law?.gameOver&&
  !railway?.boarded&&!ferry?.boarded&&!marine?.boarded&&!townLife?.inside&&!fauna?.mount;
 const pressed=k=>keys.has(k)||touches.has(k);
 const steer=driverSteeringInput(controlMode==="stick"?stick.x:0,pressed("d")||pressed("arrowright"),pressed("a")||pressed("arrowleft"));
 const wave=activeMechPose()?enemyWaveState():null,body=bodyById(solarSystem.currentId),flightEnvironment={gravity:body?.gravity??planet.gravity,radiusM:planet.radiusM,pressure:body?.pressure??1,temperatureC:body?.temperatureC??16};
 // Sample once per physics position for terrain, waterline and bottom.
 let lastX,lastZ,cell;
 const mechSurface=(x,z)=>{
  if(x===lastX&&z===lastZ)return cell;
  const geo=controller.locationAt(x,z),g=terrainSurface(terrain,geo.lat,geo.lon);
  const depth=oceanFloorDepth(terrain,geo.lat,geo.lon,g);
  lastX=x;lastZ=z;
  return cell={depth,level:depth?waterSurfaceHeight(g):Number.isFinite(g.elevationM)?g.elevationM:null};
 };
 const flightGround=(x,z)=>mechSurface(x,z).level;
 return {controller,site,bodyId:solarSystem.currentId,canDrive,steer,surfaceHatch:(p,open)=>{const frame=site&&crewShipFrame(controller,site);if(!canDrive||!frame||voyage?.active||site.flight==="landing"||Math.hypot(p.x-frame.x,p.z-frame.z)>180||p.lift>.05)return {ok:false,message:"着陸中の母艦から180m以内で操作してください"};const local=shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z);if(!open&&Math.abs(local.x)<EXIT_RAMP.halfWidth+2&&local.z>SHIP_STERN-2&&local.z<EXIT_RAMP.end+2)return {ok:false,message:"ランプから離れてください"};site.hatchOpen=!!open;renderer.patchKey=null;surfaceShipUI?.update(true);return {ok:true,message:open?"外ハッチ開放・ランプ展開":"外ハッチ閉鎖"};},mechHome:p=>{if(p.space)return {x:0,y:0,z:EXIT_RAMP.end};const f=site&&crewShipFrame(controller,site);return f?{...shipLocalToWorld(f.x,f.z,f.yaw,0,EXIT_RAMP.end),y:site.padElevationM??0}:null;},flightEnvironment,flightGround,mechSurface,mechSonic,mechCombatStep,mechWaveStart,mechWaveAvailable:!!wave?.canStart,mechWaveLabel:wave?.encounter?.waveRunning?wave.encounter.status:"大型ロボ WAVE",mechMove:running?{forward:inputVector().forward,side:steer,turn:inputVector().turn}:{},mechAction:mechSurfaceAction,gatherWorld:()=>({nodes:renderer.resourceNodes||[],harvest,day:planet.timeDays,ground:(x,z)=>surfaceHeight(controller,x,z)}),gatherResource,mechContacts,mechDestinations:mechNavigationContacts,mechLanding,mechSpaceBlocked:(a,b)=>{
   if(!voyage?.interior?.mechEVA)return false;const combat=shipCombatUI?.getCombat(voyage);if(!combat)return false;
   combat.anchorEncounter(voyage);return combat.nonHostiles.some(t=>{if(t.faction!=="resource")return false;const [x,y,z]=shipContactPosition(t,voyage);return Math.hypot(b.x-x,b.y+2.7-y,b.z-z)<3.2&&Math.hypot(a.x-x,a.y+2.7-y,a.z-z)>=Math.hypot(b.x-x,b.y+2.7-y,b.z-z);});
  },mechPaused:(wristTime?.worldDelta(1)??1)<=0||!!activeMechPose()&&!running,placePlayer:placeBuggyPlayer,
  excavation:{cargo:id=>excavation.cargo(id),perform:excavatorAction,target:(pose,arm)=>reachableNode(pose,arm,renderer?.resourceNodes,harvest,(x,z)=>surfaceHeight(controller,x,z))},
  blocked:(a,b)=>blockedByStoneWall(a,b,constructions?.structures??[],b.spec?.halfWidth??.85)};
}
function buggyExitToPlanet(p,look){
 if(!voyage?.active||!voyage.isGrounded()||!surfaceShip?.present(solarSystem.currentId))return false;
 if(voyage.interior.security.outside(voyage.interior)||voyage.interior.security.activeId){voyage.interior.security.request("recall");return false;}
 for(const id of SECURITY_IDS)surfaceShip.securityArmory.putBack(id);
 surfaceShip.fuel=voyage.fuel;surfaceShip.shipSystems=voyage.shipSystems;surfaceShip.hatchOpen=true;
 placeBuggyPlayer(p,p,look);squad.repositionAfterLanding();updateLandingJurisdiction(surfaceShip);
 voyage=null;renderer.shipVoyage=null;renderer.patchKey=null;
 running=true;simWorld.clock.paused=false;voyageUI?.close();surfaceShipUI?.update(true);
 log("🌍 車両で地表へ。陸地をそのまま探索できます");return true;
}
function buggyReturnToHangar(p,look,pitch){
 crewMining.stop();
 if(voyage?.active||!surfaceShip?.present(solarSystem.currentId)||!surfaceShip.hatchOpen)return false;
 voyage=new ShipJourney({originId:solarSystem.currentId,shipSystems:surfaceShip.shipSystems,fuel:surfaceShip.fuel,
  launchDay:planet.timeDays,launchSite:surfaceShip.snapshot(),hatchOpen:true,status:"docked",
  interior:{schemaVersion:1,personalCabin:surfaceShip.personalCabin,deck:"lower",x:p.x,z:EXIT_RAMP.end-.1,yaw:p.yaw,mode:"interior"}});
 const i=voyage.interior;i.x=p.x;i.z=p.z;i.buggyMounted=true;i.buggyQuickDrive=true;i.buggyHeading=p.yaw;i.buggyLookYaw=-look;i.buggyEyeY=p.y+(p.spec?.eyeHeight??1.35);i.pitch=pitch;
 running=false;simWorld.clock.paused=true;renderer.shipVoyage=voyage;surfaceShipUI?.hide();voyageUI?.show();shipInteractionUI?.update(true);
 log("格納庫へ戻りました。中央に進むと自動入庫します");return true;
}
hangarBuggy=installHangarBuggy({getSurfaceContext:buggySurfaceContext,onSurfaceExit:buggyExitToPlanet,onSurfaceReturn:buggyReturnToHangar,onHatch:shipToggleHatch,getSteer:()=>voyageUI?.buggySteering?.()??0,getMechMove:()=>voyageUI?.mechMove?.()??{},resetSteer:()=>voyageUI?.resetBuggySteering?.(),ledger:shipModeling.buggyLedger,getVoyage:()=>voyage,container:document.querySelector(".canvas-wrap"),log,getGround:(x,z)=>{
 if(!terrain||!surfaceShip?.present(solarSystem?.currentId))return null;
 return shipGroundHeight(terrain,surfaceShip,x,z);
}});hangarBuggy.update();
crewPanel=installCrewDutyPanel();
playerPortableUI=installPlayerPortableUI({host:document.querySelector(".canvas-wrap"),getState:portablePlayerState,notify:log,
 onEquip:(gear,side)=>playerPortableChange("equip",{gear,side}),onReturn:side=>playerPortableChange("return",side),onGuard:value=>playerPortableChange("guard",value),onRecover:()=>playerPortableChange("recover"),onReady:ready=>playerPortableChange("ready",ready),
 onCustomize:(owner,gear,style)=>playerPortableChange("customize",{owner,gear,style}),onReload:side=>playerPortableChange("reload",side),onFire:id=>playerPortableChange("fire",id),onTarget:id=>{if(renderer)renderer.playerPortableTargetId=id;}});
function installCrewDutyPanel(){
 const host=document.querySelector(".canvas-wrap"),root=document.createElement("details");
 root.id="crew-duty-panel";
 root.style.cssText="position:absolute;right:8px;bottom:88px;z-index:3590;width:min(245px,70vw);max-height:46vh;overflow:auto;background:#102635ed;color:#e8f7ff;border:1px solid #568798;border-radius:9px;padding:7px;font:12px/1.4 system-ui";
 root.innerHTML=`<summary data-title style="cursor:pointer;padding:6px">クルー指揮</summary>
 <div data-wave hidden><output data-wave-status aria-live="polite"></output><button data-wave-start>仮WAVE開始</button><button data-personal-wave>個人戦演習</button><button data-wave-stop hidden>中止</button><small>弾薬・艦の損傷は通常通り。報酬なし。</small></div>
 <div data-ship><output data-status></output><div data-role-grid>
 <fieldset><legend>同行者・火器管制</legend><output data-companion-status></output>
 <label><input type="checkbox" data-fire> 火器管制</label>
 <div data-companion-orders hidden><button type="button" data-companion-follow>艦内追従</button><button type="button" data-companion-standby>持ち場待機</button></div></fieldset>
 <fieldset><legend>機関士・リアクター</legend><label><input type="checkbox" data-engine> 自動補給・整備</label><output data-engine-status></output>
 <div data-reactor><button data-engine-order="power">主電源</button><button data-engine-order="engine">機関起動／停止</button></div></fieldset>
 <fieldset><legend>採掘班・資源回収</legend><div data-sortie><output data-sortie-status></output><button data-sortie-start>採掘車 自動出庫・帰庫</button><button data-sortie-recall>帰庫指示</button><button data-sortie-pause>一時停止</button><button data-sortie-release>手動回収へ切替</button></div><output data-sortie-unavailable hidden>着陸した自艦で指示できます。</output></fieldset>
 <fieldset><legend>保安班・警戒防衛</legend><div data-security><output data-sec-status></output><button data-sec-deploy>警戒配置</button><button data-sec-recall>帰艦</button><button data-sec-auto>自動警戒</button>
 <details data-armory><summary>武器庫・接近警戒</summary><label><input type="checkbox" data-patrol-auto> 自動接近イベント</label><button data-patrol-start>接近イベント開始</button><output data-patrol-status></output><label><input type="checkbox" data-portable> 携行装備を使用</label><div data-gear></div><output data-stock style="white-space:pre-line"></output></details></div><output data-security-unavailable hidden>地上警戒は着陸中に指示できます。</output>
 <div data-remote-lock hidden><output data-remote-state></output><button type="button" data-cargo-gate="inner">船尾・内ハッチ</button><button type="button" data-cargo-gate="outer">船尾・外ハッチ</button></div>
 <div data-lock><button data-order="inner">内ハッチ</button><button data-order="depress">減圧</button><button data-order="press">再与圧</button><button data-order="outer">外ハッチ</button></div></fieldset>
 <fieldset data-officer-role><legend>副官・航行記録と報告</legend><label><input type="checkbox" data-navigator> 航法・通信</label><output data-navigator-status></output>
 <details data-officer><summary>業務報告・点検</summary><output data-inspection style="white-space:pre-line"></output><button data-report>所属勢力へ業務報告</button><details><summary>航行・業務日誌</summary><output data-journal style="white-space:pre-line"></output></details><details><summary>勢力宛て報告履歴</summary><output data-reports style="white-space:pre-line"></output></details></details></fieldset>
 </div></div><div data-ground><label><input type="checkbox" data-follow> 地上班・追従戦闘</label><label><input type="checkbox" data-mining> 採掘車 自律採掘・運搬</label><output data-mining-status></output></div>`;
 for(const el of root.querySelectorAll("fieldset")){el.style.padding="5px";el.style.margin="4px 0";el.style.minWidth="0";el.style.border="1px solid #456575";el.style.borderRadius="6px";}
 for(const el of root.querySelectorAll("label,output"))el.style.display="block";
 for(const el of root.querySelectorAll("button"))el.style.cssText="min-height:36px;margin:2px";
 host?.append(root);
 root.addEventListener("pointerdown",e=>e.stopPropagation());
 root.addEventListener("keydown",e=>e.stopPropagation());
 const q=s=>root.querySelector("[data-"+s+"]");
 const command=installOfficerCommandDialog({host,controls:root,getVoyage:()=>voyage,
  getState:officerState,runOrder:rtsOrder,
  onConversation:(question,answer)=>{const o=carrierGuild.firstOfficer;o.append("conversation","艦長："+question+"／副官："+answer,officerContext(voyage));},
  onOpen:()=>{keys.clear();touches.clear();releaseStick();voyageUI?.resetBuggySteering?.();q("officer").open=true;officerRefresh=0;update();},
  onClose:()=>{q("companion-orders").hidden=true;q("remote-lock").hidden=true;}});
 const notice=message=>{log(message);command.feedback(message);};
 const dirty=()=>{conquestDirty=true;};
 const orderNotice=message=>{if(command.isOpen&&voyage?.active)carrierGuild.firstOfficer.append("order",message,officerContext(voyage));notice(message);};
 // Read the same live actors, fleet, sensors and campaign as the world renderer.
 function officerState(v,mode){
  if(v!==voyage||!canOpenOfficerCommand(v))return null;
  const i=v.interior,d=i.duties,o=carrierGuild.firstOfficer,c=renderer.shipCombat,a=carrierGuild.conquest.active;
  const landed=!!(v.isGrounded()&&!v.isCarrierDocked?.()&&surfaceShip?.present(solarSystem.currentId));
  const faction=carrierGuild.current,ctx=officerContext(v),status=m=>m.securityStatus||(m.following?"追従中":m.returning?"持ち場へ移動":d.status[m.id]||(m.moving?"移動中":m.seated?"着席":"待機"));
  const state={landed,spaceAvailable:!!c&&!v.carrierDocking&&!v.inWarp&&!["docked","landed","preflight","touchdown","atmosphere","vtol","entry","ascent"].includes(v.status),
   hull:{halfWidth:SHIP_HALF_WIDTH,front:SHIP_NOSE,rear:SHIP_STERN},entities:[],
   duties:[...i.crew.map(m=>({name:m.name,status:status(m)})),{name:"採掘班",status:crewSortie.status}],
   navigation:(v.phase||v.status)+"｜"+(ctx.bodyName||"現在地未確認")+(ctx.destinationName?" → "+ctx.destinationName:""),
   inspection:(!v.powerOn||!d.navigator?"最終点検記録（更新停止）\n":"")+shipStatusText(o.status),
   warnings:o.status?.warnings||[],lastLog:o.data.logs.filter(r=>r.kind==="navigation").at(-1)?.text,
   alert:!!c?.groundRadar?.active,activeConquest:!!a,miningActive:crewSortie.active,
   conquestText:(faction?"所属："+faction.name:"無所属")+"\n"+(a?"攻略地点 "+a.site+"｜滞在 "+a.held.toFixed(2)+" / 10 SOL｜第"+(a.wave+1)+"波｜残存敵 "+a.units.filter(u=>u.hp>0).length:"攻略任務なし。所属勢力で敵対拠点の攻略圏に入ると開始します。")};
  if(mode==="brief")return state;
  const add=(p,map,meta)=>{if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z))state.entities.push({x:p.x,z:p.z,map,...meta});};
  const deck=m=>m.deck==="roof-ramp"?"roof":m.deck==="ramp"?"lower":m.deck;
  if(["upper","lower","roof"].includes(mode)){
   add(i,deck(i),{id:"captain",name:"艦長",kind:"captain",status:"現在位置"});
   for(const m of i.crew)add(m,deck(m),{id:m.id,name:m.name,kind:"crew",role:SECURITY_IDS.includes(m.id)?"security":m.id,status:status(m)});
   for(const p of SHIP_STATIONS)add(p,p.id==="hatch"?"lower":"upper",{id:"station:"+p.id,name:p.name,kind:"station",role:p.id==="engine"?"engineer":p.id==="hatch"?"security":p.id==="navigation"?"navigator":null});
   if(mode==="roof")for(const m of c?.turrets||[])add(m,"roof",{id:"turret:"+m.id,name:m.name||m.id,kind:"station",role:"security",status:"甲板兵装"});
  }
  const fleet=hangarBuggy?.model?.fleet;
  const vehicleMeta=item=>({id:"vehicle:"+item.id,name:item.spec?.name||item.kind||"車両",kind:"vehicle",role:item.kind==="excavator"?"miner":null,status:item.kind==="excavator"?crewSortie.status:item.surfacePose?"地表":"駐機"});
  if(mode==="lower"&&fleet)for(const item of fleet.vehicles.filter(q=>!q.surfacePose))add(item.id===fleet.activeId&&fleet.drive?fleet.drive:item.hangarPose||fleet.bayPose(item.bay),"lower",vehicleMeta(item));
  if((mode==="ground"||mode==="conquest")&&landed){
   const sc=buggySurfaceContext(),frame=sc?.site&&crewShipFrame(controller,sc.site);
   if(frame){
    const local=p=>shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z);
    add({x:0,z:0},"ground",{id:"ship",name:"自艦",kind:"ship"});
    for(const item of fleet?.vehicles||[]){const p=fleet.surfacePosition(item,sc);if(p)add(local(item.id===crewMining.id&&crewMining.pose?crewMining.pose:p),"ground",vehicleMeta(item));}
    for(const m of i.crew.filter(m=>m.deck==="roof"))add(m,"ground",{id:m.id,name:m.name,kind:"crew",role:SECURITY_IDS.includes(m.id)?"security":m.id,status:status(m)});
    if(mode==="ground"){
     const seen=(sortieNodes||renderer.resourceNodes||[]).filter(n=>n.kind==="stone"&&Math.hypot(n.x-frame.x,n.z-frame.z)<=110).map(n=>harvest.visual(n)).filter(Boolean).sort((x,y)=>Math.hypot(x.x-frame.x,x.z-frame.z)-Math.hypot(y.x-frame.x,y.z-frame.z)).slice(0,24);
     for(const n of seen)add(local(n),"ground",{id:"resource:"+n.id,nodeId:n.id,name:n.name||"鉱床",kind:"resource",role:crewSortie.active&&sortieNodes?.some(q=>q.id===n.id)?"resource":null,status:sortiePreferred===n.id?"優先指定中":crewMining.target===n.id?"採掘対象":Math.round(Math.hypot(n.x-frame.x,n.z-frame.z))+" m"});
    }
    if(mode==="conquest"){
     const point=conquestContext().points.find(p=>p.id===a?.site)||conquestContext().nearest;
     if(point&&point.distance<=750){
      const p=geoLocal(controller.origin.lat,controller.origin.lon,point.lat,point.lon,planet.radiusM);
      add(local({x:p.eastM,z:p.northM}),"conquest",{id:"point:"+point.id,name:point.name||point.id,kind:"conquest",role:"conquest",status:(a?.site===point.id?a.held.toFixed(2)+" / 10 SOL":"攻略圏まで "+Math.round(point.distance)+" m")});
      state.conquestRange=point.distance+50;
     }
    }
   }
  }
  // Do not reveal undetected enemies. Contacts are the actual powered sensor feed.
  if(mode==="space"&&state.spaceAvailable)add({x:0,z:0},"space",{id:"ship",name:"自艦",kind:"ship"});
  if(c?.sensorReady("radar",v)&&((landed&&["ground","conquest"].includes(mode))||state.spaceAvailable&&mode==="space")){
   const map=landed?"ground":"space";
   for(const t of c.localSensorContacts(v)){
    if(!Array.isArray(t.relative))continue;
    const enemy=t.faction==="hostile"&&!t.surrendered;
    add({x:t.relative[0],z:t.relative[2]},map,{id:"contact:"+t.id,name:t.name||"レーダー接触",kind:enemy?"hostile":"contact",role:enemy?(landed?"hostile":"space-hostile"):null,status:(c.locked.includes(t.id)?"ロック中｜":"")+Math.round(Math.hypot(...t.relative))+" m"});
   }
  }
  return state;
 }
 function rtsOrder(id,p){
  if(!command.isOpen||!canOpenOfficerCommand(voyage))return;
  if(id==="mine-target"){
   const ctx=buggySurfaceContext(),frame=ctx?.site&&crewShipFrame(controller,ctx.site),n=sortieNodes?.find(n=>n.id===p.nodeId);
   if(!crewSortie.active||crewSortie.returnRequested||!frame||!n||!harvest.visual(n)||Math.hypot(n.x-frame.x,n.z-frame.z)>110){notice("副官：採掘中の鉱床を確認してください");return;}
   sortiePreferred=n.id;orderNotice("副官：指定鉱床を優先するよう採掘班に指示しました");return;
  }
  const toggle={"fire":["fire",true],"engine-on":["engine",true],"engine-off":["engine",false],"nav-on":["navigator",true],"nav-off":["navigator",false]}[id];
  const buttons={follow:"companion-follow",standby:"companion-standby",deploy:"sec-deploy",auto:"sec-auto",recall:"sec-recall",report:"report","mine-start":"sortie-start","mine-recall":"sortie-recall","mine-pause":"sortie-pause"};
  let el=toggle?q(toggle[0]):buttons[id]?q(buttons[id]):["power","engine"].includes(id)?root.querySelector('[data-engine-order="'+id+'"]'):["inner","outer"].includes(id)?root.querySelector('[data-cargo-gate="'+id+'"]'):null;
  // Hidden by tab is fine; an unavailable duty section is not. Never bypass
  // a disabled button or a game's own door, drive, membership or station check.
  for(let parent=el;parent&&parent!==root;parent=parent.parentElement)if(parent.hidden){notice("副官：現在はその任務を指示できません");return;}
  if(!el||el.disabled){notice("副官：現在はその任務を指示できません");return;}
  if(toggle){el.checked=toggle[1];el.dispatchEvent(new Event("change",{bubbles:true}));}else el.click();
  update();
 }
 const companionOrder=task=>{const r=assignOfficerCompanion(voyage,task);if(r.ok){dirty();orderNotice(r.message);}else notice(r.message);update();};
 const gearRows=SECURITY_IDS.map((id,i)=>{
  const label=document.createElement("label");label.textContent="保安員"+(i+1)+" ";const select=document.createElement("select");
  for(const [key,g] of Object.entries(PORTABLE_GEAR)){const option=document.createElement("option");option.value=key;option.textContent=appearanceLabel(key)+" / "+g.name;select.append(option);}
  const out=document.createElement("span");label.append(select,out);q("gear").append(label);
  select.onchange=()=>{if(surfaceShip?.securityArmory.select(id,select.value))conquestDirty=true;};return {id,select,out};
 });
 q("portable").onchange=()=>{if(surfaceShip){surfaceShip.securityArmory.portable=q("portable").checked;if(voyage?.interior.security.outside(voyage.interior)||voyage?.interior.security.activeId){voyage.interior.security.request("recall");notice("装備を変更しました。帰艦後に再警戒してください");}conquestDirty=true;}};
 q("patrol-auto").onchange=()=>{if(surfaceShip){surfaceShip.surfaceEncounter.auto=q("patrol-auto").checked;conquestDirty=true;}};
 q("patrol-start").onclick=()=>{if(voyage?.isGrounded()&&surfaceShip?.present(solarSystem.currentId)&&surfaceShip.surfaceEncounter.start()){conquestDirty=true;notice("対地警戒イベント開始：未識別接触が接近中");}};
 q("wave-start").onclick=()=>{const w=enemyWaveState();if(w.canStart&&w.encounter.startWaves()){conquestDirty=true;notice("仮WAVE 1/3 開始");}};
 q("personal-wave").onclick=()=>{const w=enemyWaveState();if(w.canStart&&w.encounter.startWaves("personal")){conquestDirty=true;notice("個人戦演習開始");}};
 q("wave-stop").onclick=()=>{const w=enemyWaveState();if(w.canStop&&w.encounter.stopWaves()){conquestDirty=true;notice("仮WAVE 中止");}};
 for(const [key,mode,label] of [["sec-deploy","deploy","警戒配置"],["sec-recall","recall","帰艦"],["sec-auto","auto","自動警戒"]]){
  q(key).onclick=()=>{if(!voyage?.isGrounded?.()||voyage.carrierDocking)return;voyage.interior.security.request(mode);dirty();orderNotice("副官：保安班に"+label+"を指示しました");update();};
 }
 q("fire").onchange=()=>{if(!voyage?.interior?.duties)return;
  if(command.isOpen&&q("fire").checked){companionOrder("fire");return;}
  voyage.interior.duties.fire=q("fire").checked;dirty();orderNotice(q("fire").checked?"副官：火器管制を指示しました":"副官：火器管制を停止しました");};
 q("companion-follow").onclick=()=>companionOrder("follow");
 q("companion-standby").onclick=()=>companionOrder("standby");
 q("engine").onchange=()=>{if(voyage?.interior?.duties){voyage.interior.duties.engineer=q("engine").checked;dirty();orderNotice(q("engine").checked?"副官：機関・補給整備を指示しました":"副官：自動補給整備を停止しました");}};
 q("navigator").onchange=()=>{if(voyage?.interior?.duties){voyage.interior.duties.navigator=q("navigator").checked;dirty();orderNotice(q("navigator").checked?"副官：航法・通信を再開します":"副官：航法・通信を待機します");}};
 q("report").onclick=()=>{if(!carrierGuild.current){notice("副官：無所属のため勢力宛て報告はありません");return;}if(!voyage?.powerOn||!voyage.interior.duties.navigator){notice("副官：主電源と航法・通信の稼働を確認してください");return;}carrierGuild.firstOfficer.request();notice("副官：業務報告を指示しました");};
 let officerRefresh=0;
 q("follow").onchange=()=>{
  if(!q("follow").checked){
   groundCrewFollow=false;
   for(const id of ["crew-companion",...SECURITY_IDS.map(id=>"crew-"+id)]){const a=squad?.get(id);if(a){a.control.clearMoveTarget();if(a.task?.kind==="equipped_sword")a.task=null;a.status="待機";}}
   return;
  }
  if(!squad?.get("crew-companion")||SECURITY_IDS.some(id=>!squad?.get("crew-"+id))){
   const at=currentShipHatch();if(!at||at.distanceM>40){q("follow").checked=false;notice("宇宙船の近くで地上班に出動を指示してください");return;}
  }
  const r=squad.ensureShipGroundCrew();groundCrewFollow=r.ok;notice(r.message);
 };
 q("sortie-start").onclick=()=>{
  const model=hangarBuggy?.model,fleet=model?.fleet,v=voyage,item=fleet?.vehicles.find(c=>c.kind==="excavator");
  if(!v?.active||!v.isGrounded?.()||v.carrierDocking||!v.powerOn||v.hatchLocked||!surfaceShip?.present(solarSystem.currentId)||model?.drive||!item||item.surfacePose&&item.surfacePose.bodyId!==solarSystem.currentId){notice("採掘班：着陸、電源、ハッチロック、採掘車の位置を確認してください");return;}
  if(!crewSortie.begin(item,fleet)){notice("採掘車の状態を確認してください");return;}
  crewMining.stop();sortieNodes=null;sortiePreferred=null;
  try{shipModeling.buggyLedger.save(model.snapshot());conquestDirty=true;orderNotice("副官：採掘班に自律作業を指示しました");}catch{crewSortie.pause("任務の保存に失敗しました");notice(crewSortie.status);}
 };
 q("sortie-recall").onclick=()=>{crewSortie.recall();const model=hangarBuggy.model,item=model.fleet.get(crewSortie.itemId);if(item){item.crewRecall=true;try{shipModeling.buggyLedger.save(model.snapshot());}catch{notice("帰庫指示の保存に失敗しました");}}notice("採掘班：荷下ろし後の帰庫を指示しました");};
 q("sortie-pause").onclick=()=>{crewMining.stop();crewSortie.pause();try{shipModeling.buggyLedger.save(hangarBuggy.model.snapshot());}catch{notice("車両台帳の保存に失敗");}};
 q("sortie-release").onclick=()=>{
  const fleet=hangarBuggy?.model?.fleet,item=fleet?.get(fleet.npcId);
  if(crewSortie.active||!item||item.hangarPose||fleet.carousel.moving||voyage?.interior?.duties.airlock){notice("車両が通路上、または扉操作中です。再開して安全な場所へ移動してください");return;}
  item.crewStage=null;item.crewRecall=false;fleet.npcId=null;crewSortie.reset();crewMining.stop();sortieNodes=null;sortiePreferred=null;
  try{shipModeling.buggyLedger.save(hangarBuggy.model.snapshot());conquestDirty=true;notice("採掘車の予約を解除しました");}catch{notice("保存できませんでした");}
 };
 q("mining").onchange=()=>{if(hangarBuggy?.model?.fleet?.npcId){q("mining").checked=false;notice("船内クルー指揮から任務を再開してください");return;}if(q("mining").checked){crewMining.clear();crewMining.enabled=true;}else{crewMining.stop();try{shipModeling.buggyLedger.save(hangarBuggy.model.snapshot());}catch{notice("採掘車の保存失敗");}}};
 q("reactor").onclick=e=>{
  const order=e.target.dataset.engineOrder,v=voyage;if(!order||!v?.interior?.duties)return;
  const power=order==="power",on=power?!v.powerOn:!v.engineRunning;
  const r=v.interior.duties.requestEngine((power?"主電源":"機関")+(on?"起動":"停止"),()=>voyage===v?(power?v.setPower(on):v.setEngineRunning(on)):{ok:false,message:"船内状態が変わりました"});
  notice(r.message);
 };
 q("lock").onclick=e=>{
  const action=e.target.dataset.order,v=voyage;if(!action||!v?.interior?.duties)return;
  const roof=roofAirlockNear(v.interior),label={inner:"内ハッチ操作",depress:"減圧",press:"再与圧",outer:"外ハッチ操作"}[action];
  const r=v.interior.duties.requestAirlock(label,()=>voyage!==v?{ok:false,message:"船内状態が変わりました"}:roof?v.roofAirlockAction(action):action==="outer"?(v.airlock.inner&&!v.hatchOpen?{ok:false,message:"先に内ハッチを閉じてください"}:shipToggleHatch()):shipAirlock(action));
  notice(r.message);
 };
 // The officer can delegate guarded cargo doors from the bridge on land;
 // opening is never simulated and the same crew-order/vehicle checks apply.
 const cargoContext=()=>{const model=hangarBuggy?.model;return {reserved:!!model?.fleet?.npcId,manual:!!(model?.drive||model?.fleet?.drive)};};
 q("remote-lock").onclick=e=>{
  const which=e.target.dataset.cargoGate,v=voyage;
  if(!command.isOpen||!canOpenOfficerCommand(v)||!["inner","outer"].includes(which)||!officerCargoGateAvailable(v,cargoContext()))return;
  const d=v.interior.duties,open=!(which==="inner"?v.airlock.inner:v.hatchOpen);
  const r=d.requestAirlock((which==="inner"?"船尾内ハッチ":"船尾外ハッチ")+(open?"開放":"閉鎖"),()=>{
   if(voyage!==v||!officerCargoGateAvailable(v,cargoContext()))return {ok:false,message:"艦内状態または車両の安全を確認してください"};
   const result=v.crewCargoGate(which,open);
   if(result.ok){if(surfaceShip?.present(solarSystem.currentId)){surfaceShip.hatchOpen=v.hatchOpen;renderer.patchKey=null;}dirty();}
   command.feedback("保安員："+result.message);return result;
  });
  if(r.ok)orderNotice(r.message);else notice(r.message);update();
 };
 function update(){
  command.update();
  const v=voyage,ship=Boolean(v?.active&&!v.carrierDocking?.visitor&&!crewTestState),ground=!voyage?.active&&conquestGround();
  root.hidden=!ship&&!ground;q("ship").hidden=!ship;q("ground").hidden=!ground;
  const w=enemyWaveState(),enc=w.encounter;
  q("wave").hidden=!enc;
  const summary="クルー指揮"+(enc?.wave?"｜"+enc.status:"");
  if(q("title").textContent!==summary)q("title").textContent=summary;
  if(enc){
   q("personal-wave").hidden=w.canStop;q("personal-wave").disabled=!w.canStart;q("wave-start").hidden=w.canStop;q("wave-start").disabled=!w.canStart;
   q("wave-start").textContent=enc.wave?"再演習":"仮WAVE開始";q("wave-stop").hidden=!w.canStop;
   const status=enc.wave?enc.status:w.conflict?"コンクエスト中は演習不可":enc.living.length?"接近イベント終了後に開始":"仮WAVE：全3段階";
   if(q("wave-status").textContent!==status)q("wave-status").textContent=status;
  }
  if(ship){
   const security=v.interior.security;q("security").hidden=!v.isGrounded()||!!v.carrierDocking;q("security-unavailable").hidden=!q("security").hidden;q("sec-status").textContent="指示："+({auto:"自動警戒",deploy:"警戒配置",recall:"帰艦"}[security.mode]||"待機")+"｜"+security.status+"｜"+v.interior.crew.filter(m=>SECURITY_IDS.includes(m.id)).map(m=>m.name+" "+(m.securityStatus||"待機")).join("／");
   const armory=surfaceShip?.securityArmory,encounter=surfaceShip?.surfaceEncounter;
   q("armory").hidden=!surfaceShip?.present(solarSystem.currentId);
   if(armory&&encounter&&root.open&&q("armory").open){
    q("portable").checked=armory.portable;q("patrol-auto").checked=encounter.auto;q("patrol-start").disabled=!!encounter.living.length||encounter.waveRunning;
    q("patrol-status").textContent=encounter.status;
    for(const {id,select,out} of gearRows){const m=armory.members[id];select.value=m.preferred;select.disabled=!!m.equipped;out.textContent=" "+appearanceLabel(m.equipped||m.preferred,armory.appearance(id,m.equipped||m.preferred))+(m.equipped?" 装備中・残 "+m.ammo:" 保管中");}
    q("stock").textContent=Object.entries(PORTABLE_GEAR).map(([k,g])=>g.name+"：予備 "+armory.stock[k]).join("\n");
   }
   const d=v.interior.duties,companion=v.interior.crew.find(c=>c.id==="companion");
   q("companion-orders").hidden=!command.isOpen;
   q("companion-status").textContent=companion?.following?"艦内追従中":companion?.returning?"持ち場へ移動":d.status.companion;
   q("companion-follow").disabled=!!companion?.following;
   q("companion-standby").disabled=!companion?.following&&!d.fire;
   q("engine-status").textContent=d.status.engineer+"｜燃料 "+Math.round(v.fuel)+"%｜主電源 "+(v.powerOn?"ON":"OFF")+"／機関 "+(v.engineRunning?"ON":"OFF");
   q("navigator-status").textContent=d.status.navigator;
   q("remote-lock").hidden=!command.isOpen||!v.isGrounded()||!!v.carrierDocking;
   const gateAvailable=officerCargoGateAvailable(v,cargoContext())&&!d.airlock;
   q("remote-state").textContent="船尾二重ロック：内 "+(v.airlock?.inner?"開":"閉")+"｜外 "+(v.hatchOpen?"開":"閉")+"｜"+(gateAvailable?"操作可能":d.airlock?"操作中":"保安員・車両・電源状態を確認");
   for(const el of q("remote-lock").querySelectorAll("button")){el.disabled=!gateAvailable;const inner=el.dataset.cargoGate==="inner";el.textContent=(inner?"内ハッチ":"外ハッチ")+((inner?v.airlock?.inner:v.hatchOpen)?"閉鎖":"開放");}
   q("fire").checked=d.fire;q("engine").checked=d.engineer;q("navigator").checked=d.navigator;
   q("status").hidden=command.isOpen;q("status").textContent="機関士："+d.status.engineer+"（燃料 "+Math.round(v.fuel)+"%）｜火器："+d.status.companion+"｜保安："+d.status.security+"｜副官："+d.status.navigator;
   if(root.open&&q("officer").open&&performance.now()>officerRefresh){
    officerRefresh=performance.now()+500;
    const o=carrierGuild.firstOfficer;
    q("inspection").textContent=(d.navigator&&v.powerOn?"":"最終点検記録（更新停止）\n")+shipStatusText(o.status)+(o.status?.warnings.length?"\n警報："+o.status.warnings.join("／"):"");
    q("report").disabled=!carrierGuild.current||!d.navigator||!v.powerOn;
    const rows=a=>a.slice(-15).reverse().map(r=>"SOL "+r.day.toFixed(2)+"："+r.text).join("\n")||"記録なし";
    q("journal").textContent=rows(o.data.logs);q("reports").textContent=rows(o.data.reports);
   }
   const fleet=hangarBuggy?.model?.fleet,item=fleet?.vehicles.find(c=>c.kind==="excavator");
   q("sortie").hidden=!v.isGrounded()||v.isCarrierDocked?.();q("sortie-unavailable").hidden=!q("sortie").hidden;
   q("sortie-start").disabled=crewSortie.active||!item||!v.powerOn||!!fleet?.drive||v.hatchLocked;
   q("sortie-start").textContent=fleet?.npcId?"自動任務を再開":"採掘車 自動出庫・帰庫";
   q("sortie-recall").disabled=!crewSortie.active;q("sortie-pause").disabled=!crewSortie.active;
   q("sortie-release").disabled=crewSortie.active||!fleet?.npcId||!!item?.hangarPose||!!fleet?.carousel.moving||!!d.airlock;
   q("sortie-status").textContent=(fleet?.npcId&&!crewSortie.active&&crewSortie.status==="待機"?"保存済み任務・再開待ち":crewSortie.status)+(item?"｜荷台 "+cargoMass(excavation.cargo(item.id).bed)+"kg":"");
   q("reactor").hidden=!v.isGrounded();
   for(const el of q("reactor").querySelectorAll("button")){el.disabled=!!d.engineOrder;el.textContent=el.dataset.engineOrder==="power"?"主電源 "+(v.powerOn?"停止":"起動"):"機関 "+(v.engineRunning?"停止":"起動");}
   q("lock").hidden=command.isOpen||v.seated||!(roofAirlockNear(v.interior)||v.interior.deck==="lower"&&Math.abs(v.interior.z-INNER_HATCH_Z)<5.4);
   for(const el of q("lock").querySelectorAll("button"))el.disabled=!!d.airlock||!!fleet?.npcId;
  }else if(ground){q("follow").checked=groundCrewFollow;q("mining").checked=crewMining.enabled;q("mining-status").textContent=crewMining.status+(crewMining.id?"｜バケット "+cargoMass(excavation.cargo(crewMining.id).bucket)+"kg／荷台 "+cargoMass(excavation.cargo(crewMining.id).bed)+"kg":"");}
 }
 return {update,validateOfficer:()=>command.update(),openOfficer:v=>command.open(v),get officerOpen(){return command.isOpen;}};
}
function vitalsActor(){
 return rtsMode?(squad.selectedAgents()?.[0]||squad.get("player")):squad.get("player");
}
function applyVitalsHeal(kind){
 const actor=vitalsActor(),p=squad.frontier.person(actor.id);
 const current=actor.id==="player"?battle.playerHp:actor.hp;
 const atChurch=constructions.structures.some(site=>site.kind==="church"&&
  Math.hypot(site.x-actor.control.x,site.z-actor.control.z)<=8);
 const effect=healVitals(p,current,actor.id==="player"?100:actor.maxHp,kind,{atChurch});
 if(effect.ok){
  if(actor.id==="player")battle.playerHp=effect.hp;else actor.hp=effect.hp;
  worldUI?.float({kind:"heal",text:"+"+Math.round(effect.healed)+" HP",actorId:actor.id,duration:1.4});
  saveLifeJournal();
 }
 $("vitals-action-status").textContent=effect.message;log(actor.name+"："+effect.message);updateHUD();
}
function applyVitalsMeal(){
 const actor=vitalsActor(),p=squad.frontier.person(actor.id);
 const old=p.hunger;
 if(old>=99.99){log("満腹です");return;}
 let food=null,location=null;
 if((p.inventory.food||0)>0){food="food";location=p.inventory;}
 else if((life.inventory.meal||0)>0){food="meal";location=life.inventory;}
 else for(const kind of ["apple","carrot"]){
  if((actions.resources[kind]||0)>0){food=kind;location=actions.resources;break;}
 }
 if(!food&&(life.inventory.rawFood||0)>0){food="rawFood";location=life.inventory;}
 if(!food){log("食料がありません。料理、リンゴ、ニンジン、採集食材を用意してください");return;}
 const result=eatVitals(p,{quality:food});
 if(result.ok){location[food]--;life.stats.hunger=100-p.hunger;saveLifeJournal();}
 $("vitals-action-status").textContent=result.message;log(result.message);updateHUD();
}
$("vitals-brew").addEventListener("click",()=>{
 const actor=vitalsActor(),p=squad.frontier.person(actor.id);
 const nearby=constructions.structures.some(site=>site.kind==="apothecary"&&
  Math.hypot(site.x-actor.control.x,site.z-actor.control.z)<=8);
 if(!nearby){log("回復薬の調合には薬屋の8m以内へ移動してください");return;}
 if((life.inventory.water||0)<1||(actions.resources.fiber||0)<3){
  log("回復薬の調合には水1・繊維3が必要です");return;
 }
 if(p.healingPotions>=999){log("回復薬をこれ以上持てません");return;}
 life.inventory.water--;actions.resources.fiber-=3;p.healingPotions++;
 log("🌿 薬屋で回復薬を1個調合しました");saveLifeJournal();updateHUD();
});
$("vitals-eat").addEventListener("click",applyVitalsMeal);
for(const type of ["potion","magic","church"])
 $("vitals-"+type).addEventListener("click",()=>applyVitalsHeal(type));
$("vitals-rest").addEventListener("click",()=>{
 const p=squad.frontier.person(vitalsActor().id),effect=restVitals(p);
 $("vitals-action-status").textContent=effect.message;log(effect.message);saveLifeJournal();updateHUD();
});
$("vitals-sleep").addEventListener("click",()=>{
 const actor=vitalsActor(),control=actor.control;
 const inHut=actions.structures.some(h=>h.kind==="hut"&&h.progress>=1&&Math.hypot(h.x-control.x,h.z-control.z)<=7);
 const camp=life.deployments.some(c=>["bedroll","tent"].includes(c.kind)&&
  Math.hypot(c.x-control.x,c.z-control.z)<=5);
 if(!inHut&&!camp){log("睡眠には小屋・テント・ベッドロールの近くへ移動してください");return;}
 const p=squad.frontier.person(actor.id),effect=restVitals(p,{sleep:true});
 $("vitals-action-status").textContent=effect.message;log(effect.message);saveLifeJournal();updateHUD();
});
$("warehouse-deposit").addEventListener("click",()=>{
 if(!controller?.nearGround){log("倉庫に近づいてから収納してください");return;}
 const site=constructions.nearestWarehouse(controller.x,controller.z,8);
 if(!site){$("warehouse-status").textContent="8m以内に共同倉庫がありません";return;}
 const person=squad.frontier.person("player"),kg=squad.frontier.loadKg("player");
 const result=constructions.depositWarehouse(site.id,person.inventory,kg);
 if(result.ok){
  person.massAdjustmentKg=0;
  try{localStorage.setItem(STRUCTURES_JOURNAL_KEY,JSON.stringify(constructions.snapshot()));}catch(_){}
  updateHUD();
 }
 $("warehouse-status").textContent=result.message;log(result.message);
});
viewportGestures=bindViewportGestures($("world"),{
 deferTap:true,onTap:handleSceneTap,onDoubleTap:handleSceneDoubleTap,
 onDrag:(dx,dy)=>{
  if(voyage?.carrierDocking?.visitor){carrierPortUI?.look(dx,dy);return;}
  if(!renderer||!controller||voyage?.active)return;
  if(renderer.playerPortableAimActive){controller.turn(dx*.006);renderer.playerPortablePitch=Math.max(-1.2,Math.min(1.2,(renderer.playerPortablePitch||0)-dy*.004));return;}
  if(hangarBuggy?.turnSurface(dx,dy))return;
  if(constructionUI?.dragging())return;
  if(controller.altitudeM>ORBIT_GROUND_CUTOFF_M)renderer.panOrbit(dx,dy);
  else if(renderer.cameraController.mode==="legacy")controller.turn(dx*.006);
  else renderer.cameraController.rotate(dx,dy);
 },
 onPinch:factor=>{if(renderer&&controller&&!voyage?.active&&!hangarBuggy?.surfaceDriving){zoomScene(factor);syncCameraControls();}}
});
$("world").addEventListener("wheel",e=>{
 if(voyage?.active||hangarBuggy?.surfaceDriving)return;
 e.preventDefault();zoomScene(e.deltaY>0?1.3:.77);syncCameraControls();
},{passive:false});
$("landing-select").addEventListener("change",()=>{
 if(hangarBuggy?.surfaceDriving){log("降車してから着陸地点を変更してください");return;}
 clearOrbitSelection();
 const p=$("landing-select").value.split(",").map(Number);
 try{
  const site=findLand(terrain,p[0],p[1]);
  const safe=resolveLanding(terrain,site.lat,site.lon,"land");
  if(!safe.ok)throw new Error(safe.message);
  marine.boardedId=null;marine.diving=false;
  controller.setLanding(safe.lat,safe.lon);
  marine.update(0,controller,terrain);
  squad?.repositionAfterLanding();
  controller.targetAltitude(15000000);controller.altitudeM=15000000;
  renderer.patchKey=null;renderer.orbitPan=null;renderer.orbitFocus=null;renderer.lastOrbitCenter=null;
  renderer.cameraController.resetFreeAnchor(controller,
    Math.max(0,terrainSurface(terrain,controller.lat,controller.lon).elevationM));
  $("landing").textContent=controller.lat.toFixed(3)+"°, "+controller.lon.toFixed(3)+"°";
  log("架空惑星の新しい着陸候補へ移動しました。");
 }catch(e){log("着陸地変更不可: "+e.message);}
});
$("landing-select").addEventListener("focus",()=>{keys.clear();touches.clear();});

function syncCustomizationControls(){
 // Initial startup, loading a slot and changing planets all replace the renderer.
 playerAnimals.sync();
 $("outfit-select").value=appearance.presetId;
 for(const slot of ["hairStyle","headwear","cape","bag"]){
  const id=slot==="hairStyle"?"hair-style":slot;
  $(id).value=appearance[slot];
 }
 for(const [slot,id] of [["outer","outer-color"],["legs","legs-color"],["feet","feet-color"],["hairColor","hair-color"]])
  $(id).value=appearance[slot];
 $("expression-preset").value=renderer.expression.preset;
 $("gaze-x").value=String(renderer.expression.gazeX);
 $("auto-blink").checked=renderer.expression.autoBlink;
}
function applyAppearance(next,label){
 try{
  const restored=restoreAppearance(next);
  renderer.setAppearance(restored);
  appearance=restored;
  avatarStyle=restored.baseModelId;
  syncCustomizationControls();updateHUD();
  if(label)log(label);
 }catch(e){log("外見変更に失敗: "+e.message)}
}
$("avatar-style").addEventListener("change",()=>{
 const base=$("avatar-style").value;
 if(animalStyle(base)>=0){playerAnimals.select(base);return;}
 playerAnimals.select("");
 applyAppearance({...appearance,baseModelId:base},"人物の素体を変更しました。");
});
$("outfit-select").addEventListener("change",()=>{
 try{applyAppearance(withOutfit(appearance,$("outfit-select").value),"衣装を変更しました。");}
 catch(e){log(e.message)}
});
for(const [id,slot] of [["hair-style","hairStyle"],["headwear","headwear"],["cape","cape"],["bag","bag"],
 ["outer-color","outer"],["legs-color","legs"],["feet-color","feet"],["hair-color","hairColor"]]){
 $(id).addEventListener("change",()=>{
  try{applyAppearance(withAppearanceSlot(appearance,slot,$(id).value),"部位別の衣装・色を変更しました。");}
  catch(e){log(e.message)}
 });
}
$("expression-preset").addEventListener("change",()=>{
 try{renderer.expression.setPreset($("expression-preset").value);updateHUD();}
 catch(e){log("表情の変更失敗: "+e.message)}
});
$("gaze-x").addEventListener("input",()=>{
 renderer.expression.setGaze(Number($("gaze-x").value));
});
$("auto-blink").addEventListener("change",()=>renderer.expression.setAutoBlink($("auto-blink").checked));
$("reset-appearance").addEventListener("click",()=>{
 renderer.expression=new ExpressionController();
 applyAppearance(createAppearance("pioneer","pioneer"),"人物の外見と表情を初期化しました。");
});

function zoomScene(factor){
 if(renderer.cameraController.mode==="legacy")controller.zoom(factor);
 else if(controller.altitudeM>ORBIT_GROUND_CUTOFF_M)controller.zoom(factor);
 else renderer.cameraController.zoom(factor);
}
function updateActorMarker(info){
 const marker=$("actor-marker");
 if(!info||!info.onScreen){
  if(!info){marker.hidden=true;return;}
  marker.hidden=false;
  marker.style.left=(Math.max(.04,Math.min(.96,info.u))*100)+"%";
  marker.style.top=(Math.max(.08,Math.min(.92,info.v))*100)+"%";
  marker.textContent="↗ アバター";
  return;
 }
 marker.hidden=false;
 marker.style.left=(info.u*100)+"%";
 marker.style.top=(info.v*100)+"%";
 marker.textContent=carrierGuild.displayName(squad?.get("player")?.name||"アバター");
}
function syncCameraControls(){
 const camera=renderer.cameraController.config;
 $("camera-mode").value=camera.mode;
 $("camera-distance").value=String(camera.distanceM);
 $("camera-fov").value=String(camera.fieldOfViewDeg);
 $("camera-height").value=String(camera.tacticalHeightM);
 $("camera-follow-strength").value=String(camera.followStrength);
 $("camera-indicator").checked=camera.indicator;
 $("camera-distance-label").textContent=camera.distanceM.toFixed(1)+"m";
 $("camera-fov-label").textContent=camera.fieldOfViewDeg+"°";
 $("camera-height-label").textContent=Math.round(camera.tacticalHeightM)+"m";
 $("camera-mode-label").textContent=CAMERA_MODES.find(x=>x[0]===camera.mode)?.[1]||camera.mode;
 const quickLabels={legacy:"従来",follow:"追従",shoulder:"肩越し",free:"自由",orbitTarget:"人物注視",tactical:"俯瞰"};
 $("viewport-camera").textContent="◉ "+(quickLabels[camera.mode]||"カメラ");
 $("viewport-camera").setAttribute("aria-label","カメラ切替。現在："+$("camera-mode-label").textContent);
}
function setCameraMode(mode){
 try{
  const ground=Math.max(0,terrainSurface(terrain,controller.lat,controller.lon).elevationM);
  renderer.cameraController.setMode(mode,controller,ground);
  syncCameraControls();updateHUD();
  log("カメラを「"+$("camera-mode-label").textContent+"」へ切り替えました。");
 }catch(e){log("カメラ設定失敗: "+e.message)}
}
$("camera-mode").addEventListener("change",()=>setCameraMode($("camera-mode").value));
$("fog-mode").addEventListener("change",()=>{
 const mode=renderer.setFogMode($("fog-mode").value);
 try{localStorage.setItem(FOG_MODE_KEY,mode);}catch(_){}
 log("遠景フォグ："+({off:"OFF",light:"軽量",realistic:"リアル",auto:"自動"}[mode]||mode));
});
$("camera-distance").addEventListener("input",()=>{
 renderer.cameraController.setValue("distanceM",Number($("camera-distance").value));
 syncCameraControls();
});
$("camera-fov").addEventListener("input",()=>{
 renderer.cameraController.setValue("fieldOfViewDeg",Number($("camera-fov").value));
 syncCameraControls();
});
$("camera-height").addEventListener("input",()=>{
 renderer.cameraController.setValue("tacticalHeightM",Number($("camera-height").value));
 syncCameraControls();
});
$("camera-follow-strength").addEventListener("input",()=>{
 renderer.cameraController.setValue("followStrength",Number($("camera-follow-strength").value));
 syncCameraControls();
});
$("camera-indicator").addEventListener("change",()=>{
 renderer.cameraController.setValue("indicator",$("camera-indicator").checked);
});
$("camera-face").addEventListener("click",()=>{
 setCameraMode("orbitTarget");
 renderer.cameraController.config.yawOffset=Math.PI;
 renderer.cameraController.setValue("distanceM",4);
 renderer.cameraController.config.pitchRad=.1;
 syncCameraControls();
 log("正面から表情を確認するカメラに切り替えました。");
});
$("camera-home").addEventListener("click",()=>{
 renderer.cameraController.resetFreeAnchor(controller,Math.max(0,
  terrainSurface(terrain,controller.lat,controller.lon).elevationM));
 if(renderer.cameraController.mode!=="free")setCameraMode("follow");
 syncCameraControls();
});
function setControlMode(mode){
 controlMode=mode;
 carrierPortUI?.cancelMove();
 controller?.clearMoveTarget();
 stick={x:0,y:0};stickPointer=null;stickHeadingYaw=null;
 $("stick-nub").style.transform="translate(0px,0px)";
 updateHUD();
}
$("mode-stick").addEventListener("click",()=>setControlMode("stick"));
$("mode-tap").addEventListener("click",()=>setControlMode("tap"));
$("jump").addEventListener("click",()=>{
 if(fauna?.mount){log("騎乗中はジャンプできません。降馬してから操作してください。");return;}
 if(!controller.jump())log("ジャンプは地上でのみ可能です。");
});
for(const [button,kind] of [["action-sword","sword"],["action-axe","axe"],["action-saw","saw"],["action-mine","mine"],["action-build","build"],["action-dig","dig"],["action-fill","fill"]]){
  $(button).addEventListener("click",()=>{
    if(kind==="mine"){startSurfaceMining();return;}
    const node=kind==="saw"?(renderer?.resourceNodes||[]).find(n=>n.state==="fallen"&&Math.hypot(n.x-controller.x,n.z-controller.z)<5.2):["axe","mine"].includes(kind)?nearbyWorldResource(kind):null;
    if(["axe","mine","saw"].includes(kind)&&!node){
     log(kind==="saw"?"ノコギリ：近くの倒木を選択してください":kind==="axe"?"斧：近くの木か低木を選択してください":"つるはし：近くの岩を選択してください");
     return;
    }
    const started=actions.start(kind,controller,(lat,lon)=>terrainSurface(terrain,lat,lon),
     frontierUI?.attackVariantFor("player",kind)||"overhead");
    if(started){
      const p=squad.frontier.person("player"),cost={
       sword:3,axe:2,saw:2,mine:4,dig:5,fill:5,build:6
      }[kind]||1;
      p.stamina=clamp(p.stamina-cost,0,100);
     }
     if(started&&node)actions.active.resourceNode=node;
    if(started&&["dig","fill"].includes(kind))actions.active.earthwork=
      controller.locationAt(controller.x+Math.sin(controller.yaw)*3,controller.z+Math.cos(controller.yaw)*3);
    log(actions.message);
    updateHUD();
  });
}
$("spawn-enemy").addEventListener("click",()=>{
 const result=battle.spawn(controller,$("enemy-type").value);
 log(result.message);updateHUD();
});
$("spawn-enemy-unit").addEventListener("click",()=>{
 const result=battle.spawnUnit(controller,$("enemy-unit-type").value);
 log(result.message);updateHUD();
});
$("clear-test-enemies").addEventListener("click",()=>{
 battle.clear();log("👾 テスト敵を消しました。");updateHUD();
});
/* Cabin interaction: tapping the door approaches/opens it; buttons handle entry/exit. */
 function performDoor(result){log(result.message);updateHUD();}
 function tapDoor(id){
  const hut=access.find(id);if(!hut)return;
  if(access.inside){
   if(access.inside.id===hut.id)performDoor(access.toggle(hut,controller));
   return;
  }
  if(access.nearby(controller)?.id===hut.id){performDoor(access.toggle(hut,controller));return;}
  if(controller.setMoveTarget(hut.x,hut.z+HUT.halfDepth+1.08)){
   access.pendingDoorId=hut.id;log("🚶 ドアに向かいます。近づいたら開きます。");
  }else log("ドアまで移動できませんでした。");
 }
 function interactDoor(){
  const hut=access.inside||access.nearby(controller);
  if(!hut){log("🚪 完成した小屋の入口へ近づいてください。");return;}
  performDoor(access.toggle(hut,controller));
 }
 function syncDoorUi(){
  const inside=access.inside,near=inside||access.nearby(controller);
  const node=$("door-controls");if(!node)return;
  const active=controller.nearGround&&!rtsMode&&Boolean(near);
  node.hidden=!active;
  if(!active){setDoorMenu(false);return;}
  $("door-toggle").textContent=near.doorOpen?"🚪 閉める":"🚪 開ける";
  $("door-enter").hidden=!!inside||!near.doorOpen;
  $("door-exit").hidden=!inside;
  $("door-shelf").hidden=!inside;
 }
 $("door-toggle").addEventListener("click",interactDoor);
 $("door-enter").addEventListener("click",()=>{
  const hut=access.nearby(controller);if(hut)performDoor(access.enter(hut,controller));
 });
 $("door-exit").addEventListener("click",()=>performDoor(access.exit(controller)));
 
/* v0.7f - reader is inside the game, not an external web page. */
let bookDialogReturnFocus=null;
function closeBookDialog(){
 $("book-overlay").hidden=true;
 activeBookId=null;
 bookDialogReturnFocus?.focus?.();
}
function openBookLibrary(){
 bookDialogReturnFocus=document.activeElement;
 controller.clearMoveTarget();
 keys.clear();touches.clear();stick={x:0,y:0};
 $("stick-nub").style.transform="translate(0px,0px)";
 $("book-overlay").hidden=false;
 activeBookId=null;
 renderBookLibrary();
 $("book-close").focus();
}
function renderBookLibrary(){
 $("book-reading").hidden=true;$("book-library").hidden=false;
 const hut=access.inside,library=books.available(hut),list=$("book-library-list");
 list.replaceChildren();
 $("book-heading").textContent=hut?"📚 小屋の本棚と持ち物":"📖 持ち歩いている本";
 $("book-library-status").textContent=hut?
  "表紙を選ぶと本を開けます。持ち出すと、野外でも「📖 読書」から開けます。":
  "持ち歩いている本はどこでも読めます。小屋の本棚で本を手に取ってください。";
 if(!library.length){
  const empty=document.createElement("p");empty.className="book-library-status";
  empty.textContent="まだ本がありません。小屋の中に入って、本棚を開きましょう。";
  list.append(empty);return;
 }
 for(const book of library){
  const card=document.createElement("article");card.className="book-volume";
  const title=document.createElement("h3");title.textContent="📕 "+book.title;
  const author=document.createElement("small");author.textContent=book.author+" ／ "+book.genre;
  const summary=document.createElement("p");summary.textContent=book.summary;
  const total=pagesForBook(book).length,page=books.page(book.id)+1;
  const progress=document.createElement("small");
  progress.textContent="しおり "+page+" / "+total+" ページ"+(books.carried.includes(book.id)?"　🎒 所持中":"　📚 本棚");
  const buttons=document.createElement("div");buttons.className="book-buttons";
  const open=document.createElement("button");open.type="button";open.dataset.bookOpen=book.id;
  open.textContent=page>1?"📖 続きから読む":"📖 読み始める";
  buttons.append(open);
  if(hut){
   const carry=document.createElement("button");carry.type="button";
   if(books.carried.includes(book.id)){
    carry.dataset.bookReturn=book.id;carry.textContent="📚 本棚に戻す";
   }else{
    carry.dataset.bookTake=book.id;carry.textContent="🎒 持ち出す";
   }
   buttons.append(carry);
  }
  card.append(title,author,summary,progress,buttons);list.append(card);
 }
}
function openBook(bookId){
 const book=BOOK_MAP.get(bookId);if(!book||!books.has(bookId,access.inside))return;
 activeBookId=bookId;
 if(life.readPage(bookId,books.page(bookId)))saveLifeJournal();
 $("book-library").hidden=true;$("book-reading").hidden=false;
 $("book-heading").textContent="📖 読書中";
 $("book-title").textContent=book.title;
 $("book-author").textContent=book.author;
 renderBookPage();
 $("book-paper").focus();
}
function renderBookPage(){
 const book=BOOK_MAP.get(activeBookId);if(!book)return;
 const pages=pagesForBook(book),index=Math.min(books.page(book.id),pages.length-1);
 const current=pages[index],root=$("book-text");
 $("book-chapter").textContent=current.chapter;
 root.replaceChildren();
 for(const text of current.text.split(/\n\n/)){
  const p=document.createElement("p");p.textContent=text;root.append(p);
 }
 root.style.setProperty("--book-font-size",books.fontSize+"px");
 $("book-page-no").textContent=(index+1)+" / "+pages.length;
 $("book-prev").disabled=index===0;
 $("book-next").disabled=index===pages.length-1;
 $("book-paper").scrollTop=0;
}
function moveBookPage(delta){
 const book=BOOK_MAP.get(activeBookId);if(!book)return;
 const target=Math.max(0,Math.min(pagesForBook(book).length-1,books.page(book.id)+delta));
 if(books.bookmark(book.id,target)){
   if(life.readPage(book.id,target))saveLifeJournal();
   saveBookJournal();renderBookPage();
  }
}
$("viewport-books").addEventListener("click",openBookLibrary);
$("toolbar-books").addEventListener("click",openBookLibrary);
$("door-shelf").addEventListener("click",openBookLibrary);
$("book-close").addEventListener("click",closeBookDialog);
$("book-back").addEventListener("click",()=>{
 activeBookId=null;renderBookLibrary();$("book-close").focus();
});
$("book-prev").addEventListener("click",()=>moveBookPage(-1));
$("book-next").addEventListener("click",()=>moveBookPage(1));
$("book-font-down").addEventListener("click",()=>{
 books.fontSize=Math.max(15,books.fontSize-2);saveBookJournal();renderBookPage();
});
$("book-font-up").addEventListener("click",()=>{
 books.fontSize=Math.min(26,books.fontSize+2);saveBookJournal();renderBookPage();
});
$("book-library-list").addEventListener("click",event=>{
 const button=event.target.closest("button");if(!button)return;
 const id=button.dataset.bookOpen||button.dataset.bookTake||button.dataset.bookReturn;
 if(!id||!BOOK_MAP.has(id))return;
 if(button.dataset.bookOpen){openBook(id);return;}
 const hut=access.inside;
 if(!hut)return;
 if(button.dataset.bookTake){
  if(books.take(id,hut)){saveBookJournal();log("📚 「"+BOOK_MAP.get(id).title+"」を持ち物に入れました。");}
 }else if(button.dataset.bookReturn){
  if(books.putBack(id,hut)){saveBookJournal();log("📚 「"+BOOK_MAP.get(id).title+"」を本棚に戻しました。");}
 }
 renderBookLibrary();
});
window.addEventListener("keydown",event=>{
 if($("book-overlay").hidden)return;
 if(event.key==="Escape"){event.preventDefault();closeBookDialog();}
 else if(activeBookId&&event.key==="ArrowRight"){event.preventDefault();moveBookPage(1);}
 else if(activeBookId&&event.key==="ArrowLeft"){event.preventDefault();moveBookPage(-1);}
 else if(["w","a","s","d","q","e","f","ArrowUp","ArrowDown"].includes(event.key))event.preventDefault();
 event.stopImmediatePropagation();
},true);

 const stickArea=$("stick-area"),nub=$("stick-nub");
function updateStick(e){
 const r=stickArea.getBoundingClientRect();
 const cx=r.left+r.width/2,cy=r.top+r.height/2;
 const radius=Math.max(1,Math.min(r.width,r.height)*.32);
 const dx=e.clientX-cx,dy=e.clientY-cy,mag=Math.hypot(dx,dy);
 const scale=mag>radius?radius/mag:1;
 const px=dx*scale,py=dy*scale;
 stick={x:px/radius,y:py/radius};
 nub.style.transform="translate("+px.toFixed(1)+"px,"+py.toFixed(1)+"px)";
}
function releaseStick(){stickPointer=null;stickHeadingYaw=null;stick={x:0,y:0};nub.style.transform="translate(0px,0px)";}
stickArea.addEventListener("pointerdown",e=>{
 if(controlMode!=="stick"||stickPointer!==null)return;
 e.preventDefault();stickPointer=e.pointerId;
 if(!voyage?.carrierDocking?.visitor){
  if(monitorEdition&&monitorLesson?.stage!=="done"&&!hangarBuggy?.surfaceDriving){const cam=renderer?.cameraController;if(cam){if(cam.mode!=="follow")setCameraMode("follow");cam.config.yawOffset=0;cam.config.distanceM=5.5;cam.config.pitchRad=.22;}}
   else if(renderer?.cameraController?.mode==="legacy")setCameraMode("follow");
  stickHeadingYaw=screenHeadingForStick(renderer.cameraController,controller.yaw);
 }else carrierPortUI?.cancelMove();
 stickArea.setPointerCapture?.(e.pointerId);controller.clearMoveTarget();updateStick(e);
});
stickArea.addEventListener("pointermove",e=>{if(e.pointerId===stickPointer)updateStick(e);});
for(const t of ["pointerup","pointercancel","lostpointercapture"]){
 stickArea.addEventListener(t,e=>{if(stickPointer===e.pointerId)releaseStick();});
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseStick();});
window.addEventListener("blur",releaseStick);

/* ⚓ Tactical RTS controls and eight-slot IF -> THEN automation editor. */
const RTS_METRICS={always:"常に (1)",hunger:"🍽️満腹%",mental:"🧠メンタル%",wood:"木材",stone:"石材",houses:"完成小屋",idle:"待機 0/1",distance:"隊長との距離(m)",walked:"累計歩行(m)",stamina:"⚡スタミナ%",load_kg:"🎒重量kg",resource_nearby:"🌿半径内の資源数"};
const RTS_ACTIONS={gather_wood:"木材を採集",gather_stone:"石材を採集",build:"小屋を建築",
 move_rally:"集合地点へ移動",follow:"隊長を追従",patrol:"集合地点付近を巡回",wait:"待機",rest_home:"💤家で100%まで休息",store_chest:"📦チェストに全収納",gather_nearby:"🧺範囲内の資源を全回収"};

function renderFrontierEditor(actor){
 let panel=document.getElementById("fw-life-gambit");
 if(!panel){
  panel=document.createElement("div");panel.id="fw-life-gambit";panel.className="fw-life-gambit";
  panel.style.cssText="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:8px 0;padding:8px;background:#15394a;border:1px solid #6ca5ad;border-radius:9px;font-size:11px";
  panel.innerHTML='<strong style="width:100%">🌿 Frontier World 生活AI</strong>'+
    '<span data-fw="stats" style="flex:1 1 100%"></span>'+
    '<button type="button" data-fw="preset">💤休息→📦収納→🧺全回収</button>'+
    '<label>半径 <output data-fw="radiusText"></output> <input type="range" data-fw="radius" min="5" max="100" style="width:95px;accent-color:#8fe5c3"></label>'+
    '<button type="button" data-fw="origin">📍現在地を中心に</button>';
  document.getElementById("auto-rule-list").before(panel);
  panel.addEventListener("click",event=>{
   const button=event.target.closest("button[data-fw]");if(!button)return;
   const id=autoActorId;
   if(button.dataset.fw==="preset"){
    squad.frontier.applyPreset(id);$("auto-status").textContent="優先1：30%以下→100%まで休息 / 2：18kg以上→指定チェストに全収納 / 3：「常に」範囲内全回収（4〜8は維持）";
   }
   if(button.dataset.fw==="origin")squad.frontier.setOrigin(id);
   renderAutoEditor();
  });
  panel.querySelector('[data-fw="radius"]').addEventListener("change",event=>{
   squad.frontier.setRadius(autoActorId,event.target.value);renderAutoEditor();
  });
 }
 const fw=squad.frontier.person(actor.id),home=squad.frontier.home(actor);
  const chestSelect=$("auto-chest-target"),chests=squad.frontier.chests(actor,$("auto-chest-sort").value);
  chestSelect.replaceChildren();
  const fallback=document.createElement("option");fallback.value="";fallback.textContent="現在地に近いチェストを自動選択";
  chestSelect.append(fallback);
  for(const chest of chests){
   const option=document.createElement("option");option.value=String(chest.id);
   option.textContent=chest.name+" / 約"+Math.round(chest.distance)+"m / 小屋 #"+chest.buildingId;
   chestSelect.append(option);
  }
  chestSelect.value=fw.chestId&&chests.some(c=>c.id===fw.chestId)?String(fw.chestId):"";
  const selected=chests.find(c=>c.id===Number(chestSelect.value));
  $("auto-chest-name").value=selected?.name||"";
  $("auto-chest-contents").textContent=selected?"収納数 "+Object.values(life.chestInventory(selected.id)).reduce((a,b)=>a+b,0)+"個":(chests.length?"収納先：自動":"※まず小屋とチェストを設置してください");
 const stored=squad.frontier.stored();
 panel.querySelector('[data-fw="stats"]').textContent="⚡ "+fw.stamina.toFixed(1)+"% / 🎒 "+squad.frontier.loadKg(actor.id)+"kg / 🌲 資源"+squad.frontier.metrics(actor).resource_nearby+" / "+(home.kind==="hut"?"🏠家":"⛺仮拠点")+" / 収納:木"+stored.wood+" 石"+stored.stone+" 食材"+stored.food;
 panel.querySelector('[data-fw="radius"]').value=fw.radius;
 panel.querySelector('[data-fw="radiusText"]').textContent=fw.radius+"m";
}

function renderAutoEditor(){
 if(!squad)return;
 const actor=squad.get(autoActorId)||squad.get("player");
 const actorSelect=$("auto-actor");
 if(actorSelect.options.length!==squad.agents.length){
  actorSelect.replaceChildren();
  for(const a of squad.agents){
   const option=document.createElement("option");option.value=a.id;
   option.textContent=a.name+" ("+a.role+")";actorSelect.append(option);
  }
 }
 actorSelect.value=actor.id;
 $("auto-enabled").checked=actor.auto;
 renderFrontierEditor(actor);
 $("auto-actor-list").replaceChildren();
 const quickActors=squad.agents.length>14?
  [...squad.agents.slice(0,8),...squad.agents.filter(a=>a.id===actor.id&&!squad.agents.slice(0,8).includes(a))]:
  squad.agents;
 for(const a of quickActors){
  const btn=document.createElement("button");btn.type="button";
  btn.textContent=a.name+" "+(a.auto?"● 自動":"○ 手動")+" / "+a.status;
  btn.className=a.id===actor.id?"current":"";
  btn.addEventListener("click",()=>{
   autoActorId=a.id;squad.choose(a.id);renderAutoEditor();updateHUD();
  });
  $("auto-actor-list").append(btn);
 }
 const options=(items,selected,labeler)=>items.map(v=>
  '<option value="'+v+'"'+(v===selected?' selected':'')+'>'+labeler(v)+'</option>').join("");
 $("auto-rule-list").innerHTML=actor.rules.map((rule,index)=>
  '<div class="auto-rule" data-slot="'+index+'">'+
  '<label class="rule-enable"><input type="checkbox" data-field="enabled"'+(rule.enabled?' checked':'')+'> '+(index+1)+'</label>'+
  '<label>IF <select data-field="metric">'+options(RULE_METRICS,rule.metric,v=>RTS_METRICS[v])+'</select></label>'+
  '<label>比較 <select data-field="op">'+options(RULE_OPERATORS,rule.op,v=>v)+'</select></label>'+
  '<label>値 <input type="number" data-field="value" step="any" min="-1000000" max="1000000" value="'+rule.value+'"></label>'+
  '<label>THEN <select data-field="action">'+options(RULE_ACTIONS,rule.action,v=>RTS_ACTIONS[v])+'</select></label>'+
  '</div>').join("");

 $("auto-rule-list").querySelectorAll(".auto-rule").forEach((row,i)=>{
  const wrap=document.createElement("div");wrap.style.cssText="display:flex;grid-column:1/-1;justify-content:flex-end;gap:5px";
  for(const delta of [-1,1]){
   const b=document.createElement("button");b.type="button";b.textContent=delta<0?"↑ 優先":"↓ 優先";
   b.dataset.order=String(delta);b.disabled=(i===0&&delta<0)||(i===actor.rules.length-1&&delta>0);
   b.style.cssText="padding:3px 9px;min-height:27px";wrap.append(b);
  }
  row.append(wrap);
 });
}
function syncSquadUi(){renderAutoEditor();updateHUD();}
function openAutoEditor(open){
 $("auto-panel").hidden=!open;
 $("viewport-auto").setAttribute("aria-expanded",String(open));
 if(open){renderAutoEditor();$("auto-status").textContent="選択中の人物の条件を編集できます。";}
}
$("viewport-auto").addEventListener("click",()=>{railwayUI?.close();openAutoEditor($("auto-panel").hidden);});
$("toolbar-auto").addEventListener("click",()=>openAutoEditor(true));
$("auto-close").addEventListener("click",()=>openAutoEditor(false));
$("auto-actor").addEventListener("change",()=>{
 autoActorId=$("auto-actor").value;squad.choose(autoActorId);renderAutoEditor();updateHUD();
});
$("auto-chest-target").addEventListener("change",()=>{
  const id=$("auto-chest-target").value;
  squad.frontier.setChest(autoActorId,id?Number(id):null);
  const chosen=squad.frontier.chests(squad.get(autoActorId)).find(c=>c.id===Number(id));
  $("auto-chest-name").value=chosen?.name||"";
  $("auto-chest-contents").textContent=chosen?"収納済み "+JSON.stringify(life.chestInventory(chosen.id)):"";
});
$("auto-chest-sort").addEventListener("change",renderAutoEditor);
$("auto-chest-rename").addEventListener("click",()=>{
  const id=$("auto-chest-target").value,oldName=$("auto-chest-name").value;
  const chest=id&&squad.frontier.chests(squad.get(autoActorId)).find(c=>c.id===Number(id));
  if(!chest){$("auto-status").textContent="名前変更するチェストを選択してください";return;}
  const result=life.renameChest(chest.id,oldName);
  $("auto-status").textContent=result.message;
  if(result.ok){saveLifeJournal();renderAutoEditor();}
});
$("auto-enabled").addEventListener("change",()=>{
 squad.setAuto([autoActorId],$("auto-enabled").checked);
 renderAutoEditor();updateHUD();
});
$("auto-rule-list").addEventListener("click",e=>{
 const button=e.target.closest("button[data-order]");if(!button)return;
 const row=button.closest("[data-slot]"),i=Number(row.dataset.slot),j=i+Number(button.dataset.order),actor=squad.get(autoActorId);
 if(j<0||j>=actor.rules.length)return;
 [actor.rules[i],actor.rules[j]]=[actor.rules[j],actor.rules[i]];
 squad.frontier.cancel(actor);renderAutoEditor();
});
$("auto-rule-list").addEventListener("change",e=>{
 const row=e.target.closest("[data-slot]");if(!row)return;
 const index=Number(row.dataset.slot);
 try{
  const rule={
   enabled:row.querySelector('[data-field="enabled"]').checked,
   metric:row.querySelector('[data-field="metric"]').value,
   op:row.querySelector('[data-field="op"]').value,
   value:Number(row.querySelector('[data-field="value"]').value),
   action:row.querySelector('[data-field="action"]').value
  };
  squad.setRule(autoActorId,index,rule);
  $("auto-status").textContent=(index+1)+"番の条件を更新しました。保存ボタンで記録できます。";
 }catch(err){$("auto-status").textContent="設定エラー: "+err.message;renderAutoEditor();}
});
$("auto-all-on").addEventListener("click",()=>{
 squad.setAuto(squad.agents.map(a=>a.id),true);renderAutoEditor();updateHUD();
});
$("auto-all-off").addEventListener("click",()=>{
 squad.setAuto(squad.agents.map(a=>a.id),false);renderAutoEditor();updateHUD();
});
$("auto-rally").addEventListener("click",()=>{
 squad.setRally(squad.selected.size?[...squad.selected]:[autoActorId],controller.x,controller.z);
 $("auto-status").textContent="隊長の現在地点を集合位置に設定しました。";
});
function toggleRts(){
 if(!rtsMode){
  if(!controller.nearGround){log("RTS操作は地表へ降下してから使えます。");setAltitude(2.5);return;}
  rtsPreviousCamera=renderer.cameraController.mode;
  rtsMode=true;
  setCameraMode("tactical");
  renderer.cameraController.setValue("tacticalHeightM",45);
  setControlMode("tap");
  log("⚓ RTS：人物・敵・資源はタップ、地面はダブルタップで移動。ピンチで拡大縮小。");
 }else{
  rtsMode=false;rtsMulti=false;rallyPicking=false;groupUI?.close();groupUI?.closeMulti();
  setCameraMode(rtsPreviousCamera==="tactical"?"follow":rtsPreviousCamera);
  setControlMode("stick");
 }
 updateHUD();
}
$("viewport-rts").addEventListener("click",toggleRts);
$("toolbar-rts").addEventListener("click",toggleRts);
$("rts-all").addEventListener("click",()=>{squad.selectAll();autoActorId="player";renderAutoEditor();updateHUD();});
$("rts-multi").addEventListener("click",()=>{rtsMulti=!rtsMulti;updateHUD();});
$("rts-sync").addEventListener("click",()=>{syncMode=!syncMode;updateHUD();
 for(const g of squad.selectedGroups())squad.updateGroup(g.id,{sync:syncMode});
 log(syncMode?"🔗 シンクロモード：対応装備のアバターが同じ行動を行います。":"🔗 個別操作に戻しました。");});
$("rts-rally").addEventListener("click",()=>{
 rallyPicking=!rallyPicking;updateHUD();
});
$("rts-orders").addEventListener("click",()=>{mapDirectoryUI.open("resources");showOrders();});
$("field-stop").addEventListener("click",()=>{
 for(const a of fieldActors())cancelHarvestOrder(a.id);
 showOrders();log("採集・追従・合流の指示を停止しました。");
});
$("rts-stop").addEventListener("click",()=>{
 for(const id of squad.selected)cancelHarvestOrder(id);
 squad.halt([...squad.selected]);renderAutoEditor();updateHUD();log("選択した人物の移動と自動行動を停止しました。");
});
function commandRtsTap(clientX,clientY,shift=false,groundOnly=false){
 const rect=$("world").getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const u=(clientX-rect.left)/rect.width,v=(clientY-rect.top)/rect.height;
 const nearest=(renderer.screenActors||[])
  .filter(p=>p.onScreen&&Math.hypot((p.u-u)*rect.width,(p.v-v)*rect.height)<42)
  .sort((a,b)=>Math.hypot((a.u-u)*rect.width,(a.v-v)*rect.height)-
   Math.hypot((b.u-u)*rect.width,(b.v-v)*rect.height))[0];
 if(nearest&&!rallyPicking&&!groundOnly){
  squad.choose(nearest.id,{add:rtsMulti||shift});
  autoActorId=nearest.id;renderAutoEditor();
  if(!$("group-panel").hidden)groupUI?.loadDraft(null);
  log(nearest.name+" を選択しました。");updateHUD();
  return;
 }
 const hit=renderer.pickGround(clientX,clientY);
 if(!hit){log("地面をタップして指示してください。");return;}
 if(rallyPicking){
  const groups=squad.selectedGroups();
  if(groups.length)for(const g of groups)squad.setGroupRally(g.id,hit.x,hit.z);
  else squad.setRally([...squad.selected],hit.x,hit.z);
  rallyPicking=false;
  log(groups.length?"👥 "+groups.length+"部隊の集合地点を保存しました。":"選択した人物の集合地点を設定しました。");
 }else{
  const groups=squad.selectedGroups();
  const moved=groups.length>1?squad.orderGroups(groups.map(g=>g.id),"move",{x:hit.x,z:hit.z}):
   groups.length===1?squad.orderGroupMove(groups[0].id,hit.x,hit.z):
   squad.orderMove([...squad.selected],hit.x,hit.z);
  log(moved?moved+"人に"+(groups.length?"隊形つきの":"")+"移動を指示しました。":"移動不可：水域・急斜面・遠すぎる地点です。");
 }
 updateHUD();
}
const rtsNodes=new Map();
function updateRtsMarkers(projected){
 const root=$("rts-markers");
 if(!rtsMode||!controller.nearGround){root.hidden=true;return;}
 root.hidden=false;
 for(const agent of squad.agents){
  let node=rtsNodes.get(agent.id);
  if(!node){
   node=document.createElement("span");node.className="rts-label";
   root.append(node);rtsNodes.set(agent.id,node);
  }
  const point=projected?.find(p=>p.id===agent.id&&p.onScreen);
  const index=squad.agents.indexOf(agent);
  node.hidden=!point||(agent.id.startsWith("troop-")&&index%5!==0&&
   (squad.selected.size>15||!squad.selected.has(agent.id)));
  if(!point||node.hidden)continue;
  node.style.left=(point.u*100)+"%";node.style.top=(point.v*100)+"%";
  node.classList.toggle("selected",squad.selected.has(agent.id));
  node.textContent=(agent.id==="player"?carrierGuild.displayName(agent.name):agent.name)+(Number.isFinite(agent.hp)?" ♡"+Math.ceil(agent.hp):"")+(agent.auto?" ⚙":"");
 }
}


/* v0.7h Compact HUD: collapse large toolbars, retaining all existing actions. */
import {setupCrew,meetingSpot,drawSector} from "./multiplayer.mjs?v=13-ops1";
import {installPlayerAnimals,animalStyle} from "./player-animal.mjs?v=solo10";
const playerAnimals=installPlayerAnimals(()=>renderer,()=>appearance.baseModelId);
import {sharedFlight} from "./shared-flight.mjs?v=13";
const sharedCrew=sharedFlight(()=>({v:voyage,b:hangarBuggy?.model,planet,exit:exitCrewTest}),$("crew-travel"),$("crew-phase"),()=>$("crew-dialog").close(),log);
import {universeRoom} from "./universe-room.mjs?v=13-ops1";
import {ramp as visitorRamp,savedMechs,restoreMechs} from "./universe-net.mjs?v=13-ops1";
function crewQuickSave(){
 try{
  const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||localStorage.getItem(PRE_FRONTIER_SAVE_KEY)||"null");
  return saved?.format==="ue/explorer-demo"&&saved.version===1?saved:null;
 }catch{return null;}
}
function universeContext(){
 return {v:voyage,b:hangarBuggy?.model,controls:hangarBuggy,driving:hangarBuggy?.surfaceDriving,
  planet,sys:solarSystem,ctl:controller,ship:surfaceShip,renderer};
}
const universeCrew=universeRoom(universeContext,{
 ready(){
  if(monitorEdition||!renderer||xrUI?.active)return false;
  if(crewTestState)exitCrewTest();
  return true;
 },
 allowed:()=>canDepartCelestial().ok&&!fauna?.mount&&!access?.inside,
 slots(node,clear){
  node.replaceChildren();
  const add=(name,read)=>{
   const btn=document.createElement("button");btn.type="button";btn.textContent=name;
   btn.onclick=()=>{
    if(crewTestState||!confirm("未保存の進行を破棄して「"+name+"」を読み込みますか？"))return;
    try{
     const data=read();if(!data)throw Error("セーブがありません");
     clear();running=false;init(data);updateHUD();$("u-note").textContent=name+" で参加";
    }catch(e){$("u-note").textContent=e.message;}
   };
   node.append(btn);
  };
  try{
   if(crewQuickSave())add("クイックセーブ",crewQuickSave);
   for(const {id,slot} of slotIndex(localStorage))if(slot)add(id+" "+slot.name,()=>readSlot(localStorage,id)?.game);
  }catch{}
  if(!node.childElementCount)node.textContent="現在の冒険で参加中";
 },
 board(host){
  if(crewTestState)return null;
  startCrewTest();
  if(!crewTestState)return null;
  voyage.sharedReplica=true;voyage.originId=host.body;voyage.hatchOpen=host.open;
  Object.assign(voyage.interior,{deck:"lower",x:0,z:8.5,yaw:Math.PI});
  crewTestState.visitor=true;
  return {v:voyage,model:new HangarBuggy()};
 },
 preview(v,n){
  if(n.body===planet.id||!n.pad||renderer.shipArrivalPreview?.bodyId===n.body)return;
  try{
   renderer.shipArrivalPreview=prepareShipArrivalTerrain({destinationId:n.body,visitedSave:solarSystem.load(n.body),
    days:solarSystem.days,preferredSite:{...n.pad,bodyId:n.body}});
  }catch{renderer.shipArrivalPreview=null;}
 },
 exit:exitCrewTest,
 height:(x,z)=>surfaceHeight(controller,x,z),
 mapTarget(n){
  if(!canDepartCelestial().ok)return "現在は合流できません";
  if(n.body!==solarSystem.currentId){
   const r=startCelestialVoyage(n.body);return r.message;
  }
  const pad=universeCrew.destination(terrain,evaluateStarshipPad);
  if(!pad)return "相手の着陸後、安全な平地で合流してください";
  orbitSelection={pickedLat:pad.lat,pickedLon:pad.lon,site:null};
  renderer.setOrbitLandingFocus(pad.lat,pad.lon);
  updateOrbitSelection();updateHUD();
  $("crew-dialog").close();
  return "合流地点を選択しました。降下ボタンで着陸してください";
 },
 ashore(body,pad){
  try{
   const previous=captureGame();
   if(body!==solarSystem.currentId){
    const result=travelToCelestial(body,0,false);
    if(!result.ok)return result;
   }
   try{
    const p=visitorRamp(pad,planet.radiusM);
    controller.setLanding(p.lat,p.lon);
    controller.altitudeM=2.5;controller.targetAltitude(2.5);
    squad.repositionAfterLanding();renderer.patchKey=null;running=true;simWorld.clock.paused=false;
    lastTime=0;updateHUD();
    return {ok:true,message:"下船しました"};
   }catch(error){init(previous);throw error;}
  }catch(e){return {ok:false,message:"安全に下船できません。"+e.message};}
 }
});
setupCrew((host,slot,list)=>{
 if(monitorEdition)return;
 startCrewTest();
 if(!crewTestState||!voyage?.isCrewTest)return;
 const spot=meetingSpot(voyage.interior,host,slot,list);
 if(spot)Object.assign(voyage.interior,spot);
 $("world").scrollIntoView({block:"center"});
},()=>renderer?.crewNetworkPose(),sharedCrew,()=>renderer,universeCrew);
const quickToggle=$("viewport-quick-toggle"),quickPanel=$("viewport-quick-panel");
const toolToggle=$("action-tools-toggle"),toolPanel=$("action-tool-list");
const doorToggle=$("door-actions-toggle"),doorPanel=$("door-options");
function setQuickMenu(open){
 quickPanel.hidden=!open;quickToggle.setAttribute("aria-expanded",String(open));
 quickToggle.setAttribute("aria-label",open?"操作メニューを閉じる":"操作メニューを開く");
 quickToggle.textContent=open?"× 閉じる":"☰ 操作";
 if(open){setToolMenu(false);setDoorMenu(false);}
}
function setToolMenu(open){
 toolPanel.hidden=!open;toolToggle.setAttribute("aria-expanded",String(open));
 toolToggle.setAttribute("aria-label",open?"道具メニューを閉じる":"道具メニューを開く");
 if(open){setQuickMenu(false);setDoorMenu(false);}
}
function setDoorMenu(open){
 doorPanel.hidden=!open;doorToggle.setAttribute("aria-expanded",String(open));
 doorToggle.setAttribute("aria-label",open?"ドア操作を閉じる":"ドア操作を開く");
 if(open){setQuickMenu(false);setToolMenu(false);}
}
function closeCompactMenus(){setQuickMenu(false);setToolMenu(false);setDoorMenu(false);}
$("survey-toggle").addEventListener("click",()=>{
 closeCompactMenus();
 $("surface-survey").showModal();
 updateHUD();
});
$("survey-close").addEventListener("click",()=>$("surface-survey").close());
quickToggle.addEventListener("click",()=>setQuickMenu(quickPanel.hidden));
toolToggle.addEventListener("click",()=>setToolMenu(toolPanel.hidden));
doorToggle.addEventListener("click",()=>setDoorMenu(doorPanel.hidden));
quickPanel.addEventListener("click",e=>{
 if(e.target.closest("#viewport-rts,#viewport-auto,#viewport-books,#viewport-life,#viewport-menu,#viewport-directory,#viewport-town,#viewport-settlements,#viewport-railway"))setQuickMenu(false);
});
toolPanel.addEventListener("click",e=>{if(e.target.closest("button"))setToolMenu(false);});
doorPanel.addEventListener("click",e=>{if(e.target.closest("button"))setDoorMenu(false);});
$("viewport-expand").addEventListener("click",closeCompactMenus);
document.addEventListener("pointerdown",e=>{
 if(!e.target.closest(".viewport-actions"))setQuickMenu(false);
 if(!e.target.closest(".action-pad"))setToolMenu(false);
 if(!e.target.closest(".door-controls"))setDoorMenu(false);
});

lifeUI=installLifestyleUI({
  getContext:()=>({
   life,actions,access,controller,
   sample:(lat,lon)=>terrainSurface(terrain,lat,lon)
  }),
  onChange:()=>{saveLifeJournal();updateHUD();},
  onBook:openBookLibrary,
  onSleep:()=>{planet.advance(.25);updateHUD();},
  notify:log,
  getEquipmentInventory:()=>frontierUI?.equipmentInventory()||[],
  onEquipHand:(kind,hand)=>frontierUI?.equipHandFromInventory(kind,hand)||{ok:false,message:"まだ装備できません。"}
 });
function castFromEquippedRod(power=Number($("marine-fish-power").value)/100){
 const hands=renderer?.handEquipment?.player||{};
 if(!Object.values(hands).includes("fishingRod"))
  return {ok:false,message:"🎣 釣竿を持ち物画面から右手・左手に装備して「使う」を押してください"};
 if(marine.fishing.casting){
  $("fishing-reel-hud").hidden=false;
  return {ok:true,message:"🎣 巻き取りダイヤルを表示しました"};
 }
 const r=marine.castLine(controller,terrain,power);
 if(r.ok){saveMarineJournal();$("fishing-reel-hud").hidden=false;}
 return r;
}
frontierUI=installFrontierInteractions({
 get:()=>({controller,renderer,squad,actions,life,lifeUI,terrain,battle,projectiles,rtsMode,syncMode,
  manualInputActive:(xrUI?.active&&xrUI.mode==="vr")||Math.abs(stick.x)+Math.abs(stick.y)>.16||["w","a","s","d","ArrowUp","ArrowDown"].some(k=>keys.has(k)||touches.has(k)),
  sample:(lat,lon)=>terrainSurface(terrain,lat,lon)}),
 log,updateHUD,openBookLibrary,saveLifeJournal,
 showSpeech:(id,text)=>worldUI?.speak(id,text),
 showEffect:effect=>worldUI?.float(effect),
 onFish:()=>castFromEquippedRod(),onMine:(actor,hand)=>startSurfaceMining(actor,hand)
});
worldUI=installWorldFeedbackUI({
 getRenderer:()=>renderer,getController:()=>controller,
 onCommand:(name,arg)=>{
  if(name==="status")return "HP "+(battle?.playerHp??100)+"/100 / 敵 "+(battle?.count()||0)+
   "体 / 木材 "+(actions?.resources?.wood??0)+" / 石材 "+(actions?.resources?.stone??0);
  if(name==="spawn"){
   const result=battle?.spawn(controller,arg);
   if(result?.ok){log(result.message);updateHUD();}
   return result?.message||"戦闘テストが初期化されていません。";
  }
  return "不明なコマンドです。";
 }
});
for(const [id,preset] of [["deploy-party","party"],["deploy-company","company"]]){
 $(id).addEventListener("click",()=>{
  try{
   const deployed=squad.deployPreset(preset);
   frontierUI?.syncRoster();
   autoActorId=deployed.ids[0];
   syncSquadUi();groupUI?.loadDraft(deployed.group);
   log("👥 "+deployed.group.name+"："+deployed.ids.length+"人を配置しました。");
  }catch(error){log("部隊編成に失敗："+error.message);}
 });
}
groupUI=installGroupUI({
 get:()=>({squad,controller}),notify:log,update:updateHUD,
 onSelect:id=>{autoActorId=id;renderAutoEditor();},
 onSync:enabled=>{syncMode=enabled;},
 onPickRally:()=>{rallyPicking=true;updateHUD();},
 onAutoEditor:()=>openAutoEditor(false)
});
function syncTownState(){
 const room=townLife.inside;
 const building=room?townLife.find(room.townId,room.buildingId,"village"):null;
 renderer.townInterior=building?{type:building.type,title:building.title,pose:room.pose}:null;
 $("town-interior-exit").hidden=!building;
 if(room){controller.clearMoveTarget();renderer.mapFocus=null;}
 saveTownJournal();saveLifeJournal();updateHUD();
}
townUI=installTownInteractionUI({
 get:()=>({town:townLife,townId:activeSettlementId,controller,actions,life,day:planet.timeDays}),
 onChange:syncTownState,onNotice:log
});
$("town-interior-exit").addEventListener("click",()=>{
 const result=townLife.leave();
 if(result.ok){syncTownState();log(result.message);townUI?.refresh();}
});
$("viewport-town").addEventListener("click",()=>{
 settlementTravelUI?.close();railwayUI?.close();mapDirectoryUI?.close();routeMapUI?.close();
 faunaUI?.close();farmUI?.close();$("marine-panel").hidden=true;
});
mapDirectoryUI=installMapDirectoryUI({
 get:()=>({controller,fauna,squad,renderer,constructions,actions}),
 onOpen:openMapEntry,onMove:moveToMapEntry,notify:log
});
settlementTravelUI=installSettlementTravelUI({
 getDestinations:()=>settlementLocations||=settlementDestinations(terrain),
 onTravel:visitSettlement,notify:log
});
orbitalCitiesUI=installOrbitalCitiesUI({
 getDestinations:()=>settlementLocations||=settlementDestinations(terrain),
 onSelect:selectOrbitCity,onFree:clearOrbitSelection,notify:log
});
$("viewport-settlements").addEventListener("click",()=>{
 railwayUI?.close();mapDirectoryUI?.close();routeMapUI?.close();faunaUI?.close();farmUI?.close();
 $("marine-panel").hidden=true;
});
railwayUI=installRailwayUI({
 get:()=>({railway,timeDays:planet.timeDays,stationId:activeSettlementId,controller,
  routeKm:renderer?.railwayRouteKm,companions:squad?.agents?.slice(1).map(a=>a.name)||[]}),
 onWait:waitForRailwayDeparture,onEnterStation:enterRailwayStation,
 onExitStation:exitRailwayStation,onSkipArrival:skipRailwayArrival,onBuyTicket:buyRailwayTicket,
 onBoard:boardRailwayTrain,onAlight:alightRailwayTrain,
 onChangeCarriage:changeRailwayCarriage,
 onCamera:mode=>{
  const result=railway.setCamera(mode);
  if(result.ok){renderer.railCameraFixed=null;saveRailwayJournal();updateHUD();}
  return result;
 },
 onWalls:()=>{
  const result=railway.toggleWalls();
  if(result.ok){saveRailwayJournal();updateHUD();}
  return result;
 },
 onTalk:id=>{
  const result=railway.talk(id,squad?.agents?.slice(1).map(a=>a.name)||[]);
  if(result.ok)worldUI?.speak(id,result.message);
  return result;
 },notify:log,
 onOpen:()=>{
  settlementTravelUI?.close();mapDirectoryUI?.close();routeMapUI?.close();
  townUI?.close(true);faunaUI?.close();farmUI?.close();$("marine-panel").hidden=true;
 }
});
routeMapUI=installRouteMapUI({
 getController:()=>controller,getTerrain:()=>terrain,
 onOpen:()=>{
  settlementTravelUI?.close();railwayUI?.close();mapDirectoryUI?.close();faunaUI?.close();farmUI?.close();
  $("marine-panel").hidden=true;
 },
 onGo:(goal,preview)=>{
  if(controller.altitudeM>12)return {ok:false,message:"地表へ降下してから移動を指示してください"};
  if(marine.cabinId)return {ok:false,message:"🚪 船室から甲板へ出て航路を指定してください"};
  const valid=routePreview(controller,terrain,goal.x,goal.z);
  if(!valid.ok)return valid;
  cancelHarvestOrder("player");
  const ok=controller.setMoveTarget(goal.x,goal.z);
  if(ok)renderer.mapFocus={x:goal.x,z:goal.z};
  updateHUD();
  return {ok,message:ok?"📍 マップの目的地まで移動を開始します（直線移動・障害物では停止）":
   "移動できません。距離、船の航行可能海域、陸地を確認してください"};
 },
 notify:log
});
$("viewport-directory").addEventListener("click",()=>{
 showOrders();
 settlementTravelUI?.close();railwayUI?.close();routeMapUI?.close();
 faunaUI?.close();farmUI?.close();
 $("marine-panel").hidden=true;$("marine-toggle").setAttribute("aria-expanded","false");
});
$("farm-toggle").addEventListener("click",()=>{railwayUI?.close();mapDirectoryUI?.close();faunaUI?.close();$("marine-panel").hidden=true;});
$("fauna-toggle").addEventListener("click",()=>{railwayUI?.close();mapDirectoryUI?.close();farmUI?.close();$("marine-panel").hidden=true;});
window.addEventListener("pagehide",saveFaunaJournal);
window.addEventListener("pagehide",saveFarmJournal);
for(const [id,fn] of [
 ["marine-hud-dive",()=>marine.dive(controller,terrain)],
 ["marine-hud-down",()=>marine.adjustDepth(5,controller,terrain)],
 ["marine-hud-up",()=>marine.adjustDepth(-5,controller,terrain)],
 ["marine-hud-surface",()=>marine.dive(controller,terrain)]
])$(id).addEventListener("click",()=>{
 const r=fn();log(r.message);
 if(r.ok){saveMarineJournal();updateHUD();}
});
$("marine-swim-style").addEventListener("change",()=>{
 const r=marine.setSwimStyle($("marine-swim-style").value);
 log(r.message);if(r.ok)saveMarineJournal();updateHUD();
});
function operateDive(fn){
 const r=fn();log(r.message);
 if(r.ok){saveMarineJournal();saveLifeJournal();updateHUD();}
 return r;
}
$("marine-equip").addEventListener("click",()=>operateDive(()=>
 marine.equipGear($("marine-gear-equip").value,controller)));
$("marine-gear-craft").addEventListener("click",()=>operateDive(()=>
 marine.craftGear($("marine-gear-equip").value,actions.resources)));
$("marine-descend").addEventListener("click",()=>operateDive(()=>
 marine.adjustDepth(5,controller,terrain)));
$("marine-ascend").addEventListener("click",()=>operateDive(()=>
 marine.adjustDepth(-5,controller,terrain)));
$("marine-scan").addEventListener("click",()=>operateDive(()=>
 marine.scan(controller,terrain)));
$("marine-salvage").addEventListener("click",()=>{
 const result=operateDive(()=>marine.salvage(controller,terrain,actions.resources));
 if(result.ok)worldUI?.float({kind:"gain",text:"🏛️ 発見物を回収！",actorId:"player",duration:2});
});
$("marine-toggle").addEventListener("click",()=>{
 railwayUI?.close();
 const panel=$("marine-panel");panel.hidden=!panel.hidden;
 $("marine-toggle").setAttribute("aria-expanded",String(!panel.hidden));
 if(!panel.hidden){mapDirectoryUI?.close();faunaUI?.close();farmUI?.close();}updateHUD();
});
$("marine-close").addEventListener("click",()=>{
 $("marine-panel").hidden=true;$("marine-toggle").setAttribute("aria-expanded","false");
});
for(const [id,act] of [
 ["marine-craft",()=>marine.craft($("marine-boat-kind").value,controller,terrain,actions.resources)],
 ["marine-board",()=>marine.board(controller,terrain)],
 ["marine-leave",()=>marine.leave(controller,terrain)],
 ["marine-dive",()=>marine.dive(controller,terrain)]
]){
 $(id).addEventListener("click",()=>{
  const result=act();log(result.message);
  if(result.ok){
   if(marine.boarded?.kind==="sailing_ship")
    marine.shipboard.init(marine.boardedId,squad.agents.slice(1).map(a=>a.id));
   renderer.patchKey=null;saveMarineJournal();saveLifeJournal();
  }
  updateHUD();
 });
}
// Ship helm is always enabled on deck, including while the vessel is moving.
const shipAction=fn=>{
 const result=fn();
 log(result.message);
 if(result.ok){controller.boatSpeed=marine.sailingSpeed();saveMarineJournal();}
 updateHUD();
};
$("marine-sail-trim").addEventListener("input",()=>{
 $("marine-sail-value").textContent=$("marine-sail-trim").value+"%";
});
$("marine-sail-trim").addEventListener("change",()=>{
 shipAction(()=>marine.setSails(Number($("marine-sail-trim").value)/100));
});
$("marine-cruise").addEventListener("click",()=>shipAction(()=>
 marine.boarded?.kind==="sailing_ship"&&!marine.shipboard.canHelm()?
 {ok:false,message:"操舵担当がまだ舵輪にいません"}:
 marine.setCruise(!marine.boarded?.cruise)));
$("marine-anchor").addEventListener("click",()=>shipAction(()=>marine.setAnchor(!marine.boarded?.anchor)));
for(const [id,angle] of [["marine-steer-left",-Math.PI/15],["marine-steer-right",Math.PI/15]]){
 $(id).addEventListener("click",()=>shipAction(()=>
  marine.boarded?.kind==="sailing_ship"&&!marine.shipboard.canHelm()?
   {ok:false,message:"操舵担当が舵輪にいません。乗組員を割り当ててください"}:
   marine.steer(angle,controller)));
}
// Helm and shipboard actions are local to the moving vessel.
const onboardAction=fn=>{
 const result=fn();log(result.message);
 if(result.ok)saveMarineJournal();
 updateHUD();return result;
};
$("marine-helm-assign").addEventListener("click",()=>{
 onboardAction(()=>marine.shipboard.assignHelm($("marine-helm-member").value));
});
$("marine-helm-walk").addEventListener("click",()=>{
 onboardAction(()=>marine.shipboard.assignHelm("player"));
});
$("marine-ship-door").addEventListener("click",()=>{
 onboardAction(()=>marine.shipboard.toggleDoor());
});
$("marine-ship-passage").addEventListener("click",()=>{
 const board=marine.shipboard;
 if(!board.doorOpen){log("🚪 まず船室の扉を開いてください");return;}
 const result=onboardAction(()=>board.player.zone==="cabin"?marine.exitCabin():marine.enterCabin());
 if(result.ok){
  life.activity="idle";life.activityFurnitureId=null;
  renderer.cameraController.smoothEye=null;renderer.cameraController.smoothTarget=null;
 }
});
$("marine-talk").addEventListener("click",()=>{
 const id=$("marine-talk-member").value,name=squad.get(id)?.name||"仲間";
 const result=onboardAction(()=>marine.shipboard.talk(id,name));
 if(result.ok&&result.speech)worldUI?.speak(id,result.speech);
});
// Living quarters are attached to the moving ship; entering never stops cruise.
$("marine-cabin-toggle").addEventListener("click",()=>{
 const wasInside=Boolean(marine.cabinId);
 const result=wasInside?marine.exitCabin():marine.enterCabin();
 if(result.ok){life.activity="idle";life.activityFurnitureId=null;}
 log(result.message);
 if(result.ok){
  renderer.cameraController.smoothEye=null;
  renderer.cameraController.smoothTarget=null;
  saveMarineJournal();
 }
 updateHUD();
});
$("marine-cabin-furniture").addEventListener("click",event=>{
 const button=event.target.closest("button[data-cabin-action]");
 if(button)useShipFurniture(button.dataset.cabinAction);
});
$("marine-fish-power").addEventListener("input",()=>{
 $("marine-fish-power-label").textContent=$("marine-fish-power").value+"%";
});
$("marine-find-island").addEventListener("click",()=>{
 const r=marine.findNearestIsland(controller,terrain,180000);
 log(r.message);$("marine-island-status").textContent=r.message;
});
$("marine-fish-cast").addEventListener("click",()=>shipAction(()=>castFromEquippedRod()));
$("marine-fish-stop").addEventListener("click",()=>shipAction(()=>marine.stopFishing()));
function dialReelTurn(angle){
 const result=marine.turnFishingDial(Math.max(0,Math.min(angle,Math.PI*5)),actions.resources);
 if(!result.ok||result.kind!=="reeling"&&result.kind!=="hold")log(result.message);
 if(result.ok&&result.kind!=="reeling"&&result.kind!=="hold"){saveLifeJournal();saveMarineJournal();}
 if(result.ok&&FISH_CATALOG[result.kind])
  worldUI?.float({kind:"gain",text:"🐟 魚 +1",actorId:"player",duration:1.6});
 if(result.ok&&result.kind==="reeling"){
  const fishing=marine.fishing;
  $("marine-fish-distance").textContent="糸："+fishing.lineOutM.toFixed(1)+"m";
  $("marine-fish-line-progress").value=Math.max(0,Math.round(100*
   (1-fishing.lineOutM/(3+fishing.power*26))));
 }else updateHUD();
 return result;
}
const reelDials=[$("marine-reel-dial"),$("fishing-mini-reel")];
let dialAngle=0;
for(const dial of reelDials){
 let active=false,last=null;
 const pointerAngle=e=>{
  const r=dial.getBoundingClientRect();
  return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2));
 };
 const rotate=delta=>{
  dialAngle+=delta*180/Math.PI;
  for(const target of reelDials)target.style.setProperty("--dial-angle",dialAngle.toFixed(1)+"deg");
  if(delta>.005)dialReelTurn(delta);
 };
 dial.addEventListener("pointerdown",e=>{
  if(!marine?.fishing?.casting)return;
  active=true;last=pointerAngle(e);
  try{dial.setPointerCapture(e.pointerId);}catch(_){}
  e.preventDefault();
 });
 dial.addEventListener("pointermove",e=>{
  if(!active)return;
  const next=pointerAngle(e),delta=Math.atan2(Math.sin(next-last),Math.cos(next-last));
  last=next;rotate(delta);e.preventDefault();
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"])
  dial.addEventListener(type,()=>{if(active)saveMarineJournal();active=false;last=null;});
 dial.addEventListener("keydown",e=>{
  if(!["ArrowRight","ArrowDown","ArrowUp","Enter"," "].includes(e.key))return;
  e.preventDefault();rotate(Math.PI/4);
 });
}
$("marine-fish-reel").addEventListener("click",()=>dialReelTurn(Math.PI*2));
$("fishing-hud-reel").addEventListener("click",()=>dialReelTurn(Math.PI*2));
$("fishing-hud-stop").addEventListener("click",()=>{
 const result=marine.stopFishing();log(result.message);
 if(result.ok)saveMarineJournal();updateHUD();
});
// Ferry route ticket, quay turnstile, boarding, walking, and passenger dialogue.
$("viewport-harbor").addEventListener("click",()=>{
 const panel=$("harbor-panel");panel.hidden=!panel.hidden;
 $("viewport-harbor").setAttribute("aria-expanded",String(!panel.hidden));
 if(!panel.hidden){railwayUI?.close();settlementTravelUI?.close();updateHUD();}
});
$("harbor-close").addEventListener("click",()=>{
 $("harbor-panel").hidden=true;$("viewport-harbor").setAttribute("aria-expanded","false");
});
$("harbor-terminal").addEventListener("change",updateHUD);
$("harbor-approach").addEventListener("click",()=>harborAction(()=>
 walkToHarborWharf($("harbor-terminal").value)));
$("harbor-office").addEventListener("click",()=>harborAction(()=>{
 const id=$("harbor-terminal").value,w=WHARVES.find(x=>x.id===id);
 if(!w||activeSettlementId!=="port"||Math.hypot(controller.x-w.x,controller.z-130)>35)
  return {ok:false,message:"選択した桟橋の入口まで移動してください"};
 return ferry.enterTerminal(id);
}));
$("harbor-buy").addEventListener("click",()=>harborAction(()=>
 ferry.purchase(planet.timeDays,amount=>railway.charge(amount))));
$("harbor-gate").addEventListener("click",()=>harborAction(()=>ferry.passGate()));
$("harbor-wait").addEventListener("click",()=>harborAction(()=>{
 const terminal=$("harbor-terminal").value,location=ferryLocation(planet.timeDays);
 if(!ferry.checkedIn||ferry.terminalId!==terminal)
  return {ok:false,message:"乗船券を購入して改札を通ってから港員に話してください"};
 if(location.mode==="stopped"&&location.dockId===terminal)
  return {ok:true,message:"🧑‍✈️ 港員「客船はすでに停泊しています。乗船できます。」"};
 const arrival=ferryDockArrival(terminal,planet.timeDays);
 if(arrival===null)return {ok:false,message:"時刻表を確認できません"};
 planet.timeDays=(arrival+.2)/1440;running=false;simWorld.clock.paused=true;
 return {ok:true,message:"🧑‍✈️ 港員「客船が入港しました。停泊中は時間を停止します。」"};
}));
$("harbor-board").addEventListener("click",()=>harborAction(()=>{
 if(activeSettlementId!=="port")return {ok:false,message:"港町で乗船してください"};
 if($("harbor-terminal").value!==ferry.terminalId)return {ok:false,message:"窓口と乗り場が異なります"};
 const result=ferry.board(planet.timeDays);
 if(result.ok){controller.clearMoveTarget();townUI?.close(true);running=true;simWorld.clock.paused=false;}
 return result;
}));
$("harbor-alight").addEventListener("click",()=>harborAction(()=>{
 const result=ferry.alight(planet.timeDays);
 if(!result.ok)return result;
 const wharf=WHARVES.find(w=>w.id===result.terminalId);
 controller.x=wharf.x;controller.z=130;controller.travelMode="walk";
 const geo=controller.locationAt(controller.x,controller.z);controller.lat=geo.lat;controller.lon=geo.lon;
 controller.altitudeM=2.5;controller.targetAltitude(2.5);controller.clearMoveTarget();
 squad.repositionAfterLanding();renderer.patchKey=null;
 $("harbor-terminal").value=result.terminalId;
 return result;
}));
let ferryDialogue=0;
$("harbor-talk").addEventListener("click",()=>harborAction(()=>
 ferry.talk(["steward","passenger","captain"][ferryDialogue++%3])));
window.addEventListener("pagehide",()=>{saveMarineJournal();saveRailwayJournal();saveFerryJournal();saveLawJournal();saveCustodyFacilityJournal();});
const invitedUniverse=new URLSearchParams(location.search).get("universe")==="1"&&/^#party=[a-f0-9]{32}\.[a-f0-9]{32}$/.test(location.hash);
init(monitorInitialSave??(invitedUniverse&&!monitorEdition?crewQuickSave():null));
crewVoice=new ShipSocialVoice({getRenderer:()=>renderer,getAvatarModel:id=>avatarV10?.[id]?.model,onError:error=>console.warn("[CrewVoice]",error)});
wristTime=new WristWatchTime({
 getTimeDays:()=>planet?.timeDays??0,getLongitude:()=>controller?.lon??0,
 captureWorld:()=>({
  timeDays:planet?.timeDays??0,
  actors:(squad?.agents||[]).filter(a=>a.id!=="player").map(a=>({
   id:a.id,x:a.control?.x,z:a.control?.z,yaw:a.control?.yaw,
   hp:a.hp,status:a.status
  })),
  enemies:(battle?.enemies||[]).map(e=>({id:e.id,x:e.x,z:e.z,yaw:e.y,hp:e.hp}))
 }),
 restoreWorld:state=>{
  if(!planet||!state)return;
  planet.timeDays=state.timeDays;
  for(const actor of state.actors||[]){
   const target=squad?.agents?.find(a=>a.id===actor.id);
   if(!target?.control)continue;
   for(const key of ["x","z","yaw"])if(Number.isFinite(actor[key]))target.control[key]=actor[key];
   if(Number.isFinite(actor.hp))target.hp=actor.hp;
   target.status=actor.status;
  }
  for(const enemy of state.enemies||[]){
   const target=battle?.enemies?.find(e=>e.id===enemy.id);
   if(!target)continue;
   for(const key of ["x","z","yaw","hp"])if(Number.isFinite(enemy[key]))target[key]=enemy[key];
  }
  solarSystem?.sync(planet.timeDays);
  if(renderer)renderer.patchKey=null;
  updateHUD();
 }
});
wristUI=installWristWatchUI({runtime:wristTime,notify:log,onAction:action=>{
 if(action==="main-menu")$("viewport-quick-toggle")?.click();
 if(action==="settings")$("viewport-settings-toggle")?.click();
 if(action==="camera"){
  const modes=[...$("camera-mode").options].map(o=>o.value);
  const i=modes.indexOf(renderer?.cameraController?.mode);
  if(modes.length)setCameraMode(modes[(i+1)%modes.length]);
 }
 if(action==="xr-mode")showXRSettings();
 if(action==="tablet")$("viewport-tablet")?.click();
}});
mediaUI=installMediaUI({getController:()=>controller,getRenderer:()=>renderer,
 getTerrain:()=>terrain,getGameDays:()=>planet?.timeDays??0,notify:log});
const worldTablet=installWorldTablet({setCameraMode,getCameraMode:()=>renderer?.cameraController?.mode,
 getRenderer:()=>renderer,getController:()=>controller,getXRActive:()=>Boolean(xrUI?.active),notify:log});
henshinUI=installHenshinUI({runtime:henshin,audio:henshinAudio,getXR:()=>xrUI,notify:log});
solarUI=installSolarSystemUI({get:()=>({solarSystem,planet,controller,industries:shipModeling?.buggyLedger?.market?.stationCity?.starway?.industries}),
 onTravel:startCelestialVoyage,onMine:mineAsteroids,notify:log});
voyageUI=installSpaceFlightUI({get:()=>voyage,
 onLaunch:launchCelestialVoyage,onTransfer:startShipTransfer,onLand:finishCelestialVoyage,
 onCancel:cancelCelestialVoyage,onSave:saveCelestialVoyage,
 getCargo:()=>actions?.resources||{},
 getCompanions:()=>squad?.agents?.slice(1).map(a=>a.name)||[],
 getWorldCanvas:()=>$("world"),getWorldRenderer:()=>renderer,notify:log,crewRestrictedUnlocked:()=>!!familyLife?.privateUnlocked,
 getCombat:()=>shipCombatUI?.getCombat(),switchWeapon:id=>shipCombatUI?.switchWeapon(id),onHatch:shipCockpitHatch,
 onEditAvatar:id=>avatarEditor?.open(id),onExitCrewTest:exitCrewTest,crewAvatarReady,
 onCrewSpeech:(id,text,interior)=>crewVoice?.sayReport(interior,id,text),
 onOfficerCommand:v=>crewPanel?.openOfficer(v),
 onArmoryTap:(x,y)=>{
  if(portablePlayerZone()!=="rack"||xrUI?.active||!renderer?.canvas)return false;
  const key=pickArmoryDisplay(renderer.shipArmoryHitPoints,renderer.canvas.getBoundingClientRect(),x,y);
  return key?!!playerPortableUI?.equipDisplayed(key):false;
 }});
shipCombatUI=installSpaceCombatUI({getVoyage:()=>voyage,getRenderer:()=>renderer,
 isVR:()=>xrUI?.mode==="vr",notify:log,onHatch:shipCockpitHatch,
 onLaunch:launchCelestialVoyage,onTransfer:startShipTransfer,onLand:finishCelestialVoyage,
 onCamera:()=>voyageUI?.toggleCamera(),onWide:()=>voyageUI?.toggleWide(),
 onBody:id=>{const result=setShipDestination(id);log(result.message);},
 onStar:id=>{
  const star=STAR_SYSTEMS.find(system=>system.id===id);
  if(!star)return;
  const result=setShipDestination(star.bodyId,{fromStar:true});
  log(result.ok&&!voyage.canPreselectNavigation?star.name+"恒星系を設定しました。レバーをワープへ入れてください":result.message);
 },
 tradeWares:TOWN_WARES.workshop,onTrade:shipRadioTrade,
 getViewSettings:()=>voyageUI?.getViewSettings?.()||{},
 setViewSettings:values=>voyageUI?.setViewSettings?.(values)});
// Captain's crew interaction panel; shares the live ship roster and persisted affinity.
 const crewSocialPanel=document.createElement("section");
 crewSocialPanel.id="ship-crew-social";crewSocialPanel.style.cssText="position:fixed;right:12px;bottom:85px;z-index:120;background:#102b3aee;color:#effaff;border:1px solid #79b2bf;border-radius:10px;padding:10px;max-width:min(360px,94vw);max-height:calc(100dvh - 115px);overflow:auto;font:13px system-ui;display:none";
 crewSocialPanel.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px"><strong>💬 クルー交流</strong><button type="button" data-crew-close>×</button></div><label>乗員 <select data-crew-person></select></label><p data-crew-status></p><div data-crew-actions style="display:flex;flex-wrap:wrap;gap:5px"></div>';
 document.body.append(crewSocialPanel);
 const crewPerson=crewSocialPanel.querySelector("[data-crew-person]");
 for(const member of SHIP_CREW)crewPerson.add(new Option(member.name,member.id));
 const crewActions=crewSocialPanel.querySelector("[data-crew-actions]");
 function refreshCrewSocial(){
  const interior=voyage?.interior,member=interior?.crew?.find(c=>c.id===crewPerson.value);
  const relation=interior?.social?.status(crewPerson.value);
  crewSocialPanel.querySelector("[data-crew-status]").textContent=relation?
   relation.label+" / 親密度 "+relation.points+" / "+(member?.following?"追従中":member?.seated?"着席中":"待機中"):"乗船中に利用できます";
 }
 crewPerson.addEventListener("change",refreshCrewSocial);
 crewSocialPanel.querySelector("[data-crew-close]").addEventListener("click",()=>{crewSocialPanel.style.display="none";});
 const crewAction=(label,run)=>{
  const button=document.createElement("button");button.type="button";button.textContent=label;
  button.style.cssText="padding:6px;border-radius:5px;background:#27546b;color:white;border:1px solid #81b5c2";
  button.addEventListener("click",()=>{const result=run(crewPerson.value);if(result?.message)log(result.message);
   if(result?.ok&&["会話","雑談","プレゼント"].includes(label))crewVoice?.sayInteraction(voyage?.interior,crewPerson.value,label==="プレゼント"?"gift":"talk");
   if(result?.ok&&label==="会話"&&crewPerson.value==="navigator")crewPanel?.openOfficer(voyage);
   refreshCrewSocial();});
  crewActions.append(button);
 };
 crewAction("会話",id=>voyage?.interior?.socialAction(id,"talk"));
 crewAction("雑談",id=>voyage?.interior?.socialAction(id,"chat"));
 crewAction("プレゼント",id=>{
  const goods=actions?.resources||{};
  const kind=Object.keys(goods).find(k=>Number.isFinite(goods[k])&&goods[k]>0&&!["ancientCoins","dragonRelic"].includes(k));
  if(!kind)return {ok:false,message:"贈れる資材がありません"};
  const result=voyage?.interior?.socialAction(id,"gift",{hasGift:true});
  if(result?.spentGift)goods[kind]--;
  return result;
 });
 const actMenu=document.createElement("select");
 actMenu.setAttribute("aria-label","乗員の表情と仕草");
 for(const [key,spec] of Object.entries(CREW_ACTS))actMenu.add(new Option(spec.label,key));
 actMenu.value="grin";
 actMenu.style.minHeight="40px";
 crewActions.append(actMenu);
 crewAction("仕草を再生",id=>{
  const interior=voyage?.interior;
  if(!voyage?.active||!interior||voyage.carrierDocking?.visitor)return {ok:false,message:"船内で乗員に近づいてください"};
  if(voyage.departurePending||renderer?.shipCombat?.visible?.size)return {ok:false,message:"出発準備や戦闘の終了を待ってください"};
  const result=interior.greetings.start(interior,id,actMenu.value);
  if(result.ok)crewSocialPanel.style.display="none";
  return result;
 });
 crewAction("ついてきて / 待機",id=>voyage?.interior?.setFollowing(id));
 crewAction("自室へ招待",id=>voyage?.interior?.cabinCrewOrder(id,"invite"));
 crewAction("本人の個室へ",id=>voyage?.interior?.cabinCrewOrder(id,"room"));
 crewAction("持ち場に戻る",id=>voyage?.interior?.cabinCrewOrder(id,"return"));
 crewAction("🪑 席に座る / 立つ",id=>{
  const member=voyage?.interior?.crew?.find(c=>c.id===id);
  return voyage?.interior?.setCrewSeated(id,!member?.seated);
 });
 crewAction("恋人になる",id=>voyage?.interior?.deepenRelationship(id,"romance"));
 crewAction("家族になる",id=>voyage?.interior?.deepenRelationship(id,"family"));
 // Family progress is a separate save-backed model. The adult relationship
 // buttons reuse the existing crew social proximity/affinity checks.
 familyLifeUI?.destroy();
 familyLifeUI=installFamilyLifeUI({
  world:()=>familyLife,crew:()=>voyage?.interior||null,notify:message=>log("👪 "+message),
  inherit:id=>scenario?.inherit(id),
  onCarePose:kind=>{
   if(kind==="hold"&&avatarDailyAvailable())activateAvatarDaily("holdBaby");
  },
  onAdultPose:(kind,id)=>{
    if(!familyLife?.privateUnlocked)return {ok:false,message:"成人向け交流はロックされています"};
   const interior=voyage?.interior;
   if(!interior)return {ok:false,message:"船内で相手に近づくとペアモーションを再生できます"};
   return interior.greetings?.start(interior,id,kind)||
    {ok:false,message:"ペアモーションを利用できません"};
  }
 });
 const crewSocialOpen=document.createElement("button");crewSocialOpen.type="button";
 crewSocialOpen.id="ship-crew-social-open";crewSocialOpen.textContent="💬 乗員交流";
 crewSocialOpen.style.cssText="position:fixed;right:12px;bottom:42px;z-index:119;padding:8px;background:#205069;color:#fff;border:1px solid #81b5c2;border-radius:7px;display:none";
 document.body.append(crewSocialOpen);
 crewSocialOpen.addEventListener("click",()=>{crewSocialPanel.style.display=crewSocialPanel.style.display==="none"?"block":"none";refreshCrewSocial();});
 crewVoice?.installControls({panel:crewSocialPanel,flightHeader:document.querySelector("#space-flight .flight-head")});

 deckOperationsUI=installDeckOperationsUI({getVoyage:()=>voyage,getCombat:v=>shipCombatUI?.getCombat(v),notify:log,onAirlock:shipAirlock,onRoofAirlock:action=>voyage?.roofAirlockAction(action),onOuter:()=>{if(voyage?.canOpenHatch()&&voyage.hatchOpen)return shipToggleHatch();const r=voyage?.toggleHatch();if(r?.ok&&voyage?.canOpenHatch()&&!voyage.isCarrierDocked?.()&&surfaceShip?.present(solarSystem.currentId)){surfaceShip.hatchOpen=voyage.hatchOpen;renderer.patchKey=null;}return r;},onFire:manualDeckFire,getTargets:()=>conquestShipTargets()});
 shipInteractionUI=installShipInteractionUI({get:()=>voyage,getWatchHand:()=>wristTime?.hand,
 getRoutes:shipRoutes,onSit:shipSit,onStand:shipStand,onHatch:shipToggleHatch,
 onExit:shipEgress,onTransfer:startShipTransfer,onChooseRoute:setShipDestination,notify:log,
 getCabinGear:()=>surfaceShip?.securityArmory,
 onCabinLife:(id,action,key)=>{
  const i=voyage?.interior,ship=surfaceShip;
  if(!i||!voyage.active||!ship||crewTestState||voyage.carrierDocking?.visitor)return {ok:false,message:"通常の自艦で操作してください"};
  if(action==="guest-invite"||action==="guest-return")return i.cabinCrewOrder(id,action==="guest-invite"?"invite":"return");
  if(action==="guest-chat"){const r=i.socialAction(id,"chat");if(r.ok){crewVoice?.sayInteraction(i,id,"talk");saveCelestialVoyage();}return r;}
  const guest=action==="eat-together"?i.crew.find(c=>c.id===key&&c.cabinOrder?.kind==="invite"&&!c.cabinOrder.route.length&&i.distance(c)<2.6&&i.canReachCrew(c)):null;
  if(action==="eat-together"&&(!guest||i.personalCabin.life.food<2))return {ok:false,message:"友人の近くで、2食分の備蓄を用意してください"};
  if(guest)action="eat";
  if(action==="stand")return i.cabinAction(id,action);
  const old=i.personalCabin,oldShip=ship.personalCabin,oldFit=avatarV10,oldArmory=ship.securityArmory.snapshot();
  if(action==="outfit"&&avatarV10.player.model==="classic")return {ok:false,message:"V10アバターに切り替えると衣装を変更できます"};
  if(action==="outfit"&&!Object.hasOwn(CABIN_OUTFITS,key))return {ok:false,message:"衣装を選択してください"};
  if(action==="service"&&Object.hasOwn(CABIN_GEAR,key)&&ship.securityArmory.player.equipped!==key)return {ok:false,message:"整備する装備を携行してください"};
  let result=i.cabinAction(id,action,key);if(!result.ok)return result;
  if(guest){i.personalCabin.life.food--;i.cabinActivity.guestId=guest.id;result.message=guest.name+"と食事をしました";}
  if(action==="outfit"){
   if(i.suitOn)return {ok:false,message:"与圧服を解除してから着替えてください"};
   applyAvatarV10({...avatarV10,player:{...avatarV10.player,outfit:key,appearance:{...avatarV10.player.appearance,outfit:key}}});
   result={ok:true,message:CABIN_OUTFITS[key]+"に着替えました"};
  }
  if(action==="weapon"){
   result=key==="return"?ship.securityArmory.playerReturn({atRack:true}):ship.securityArmory.playerEquip(key,{atRack:true});
   if(!result.ok)return result;
  }
  ship.personalCabin=i.personalCabin;
  const saved=saveCelestialVoyage();
  if(!saved.ok){i.personalCabin=old;i.cabinActivity=null;ship.personalCabin=oldShip;ship.securityArmory=new SecurityArmory(oldArmory);applyAvatarV10(oldFit);return saved;}
  if(action==="outfit")saveAvatarV10(avatarV10);
  return result;
 },
 onCabinSave:cabin=>{
  if(!surfaceShip||crewTestState)return {ok:false,message:"通常の自艦で編集してください"};
  const old=surfaceShip.personalCabin;surfaceShip.personalCabin=cabin;
  const result=saveCelestialVoyage();if(!result.ok)surfaceShip.personalCabin=old;return result;
 }});
surfaceShipUI=installSurfaceStarshipUI({get:()=>({
 ship:surfaceShip,planet,controller,voyage,xrActive:Boolean(xrUI?.active),
 inside:Boolean(hangarBuggy?.surfaceDriving||townLife?.inside||marine?.boarded||ferry?.boarded||railway?.boarded||law?.custody||railwaySecurity?.jailed)
}),onHatch:toggleSurfaceShipHatch,onBoard:boardSurfaceStarship,
 onLand:()=>landStarshipNearPlayer(),notify:log});
celestialSky=installCelestialSkyViewport({get:()=>({
 solarSystem,planet,controller,xrActive:Boolean(xrUI?.active),
 inside:Boolean(townLife?.inside||marine?.cabinId||ferry?.boarded||railway?.boarded||law?.custody||railwaySecurity?.jailed)
})});
solarUI.refresh();voyageUI.render();shipInteractionUI.update(true);surfaceShipUI.update(true);celestialSky.update(true);
xrUI=installXRUI({
 getRenderer:()=>renderer,getController:()=>controller,notify:log,
 getMRWorldMode:()=>wristTime?.mode||"universe",
 getMRAffinity:id=>{
  const points=voyage?.interior?.social?.status?.(id)?.points;
  return Number.isFinite(points)?Math.min(100,points/3):null;
 },
 onMRDialogue:(source,text,event)=>{
  if(!crewVoice?.enabled||!["navigator","engineer","companion"].includes(source))return;
  // Reuse the installed natural Japanese voice director; do not start a second speech system.
  try{void crewVoice.voice?.say?.(source,text,{
   interrupt:event?.type==="warning",voiceStyle:crewVoice.voiceStyle(source),
   rate:1,pitch:1,emotion:event?.type==="dialogue"?"acknowledge":"report"
  });}catch(error){console.warn("[MR Living Voice]",error);}
 },
 onMRDefense:event=>{
  if(wristTime?.mode==="creative"||wristTime?.mode==="multiverse"||law?.gameOver)return;
  // World-specific nonlethal incapacitation: end this single-player run.
  battle.playerHp=0;running=false;simWorld.clock.paused=true;
  law.pendingDeath=false;law.gameOver=true;law.activePersonId=null;
  saveLawJournal();saveLifeJournal();lawUI?.refresh();updateHUD();
  log("🛡️ "+(event?.text||"繰り返しの接触違反により行動不能となりました")+" シングルプレイのゲームオーバー");
 },
 getWristWatch:()=>({hand:wristTime?.hand||"left",
  display:wristTime?.display(),mode:wristTime?.mode||"universe"}),
 onWristWatchAction:action=>wristUI?.invoke(action),
 onVRGroundStart:()=>{
  // VR cabin starts at the current crew-test or starship position. Never
  // teleport the ground controller to a settlement while a ship is active.
  if(voyage?.carrierDocking?.visitor?.largeShipBoarded)return {ok:false,message:"大型艦は現在PC・スマートフォンで操作してください"};
  if(voyage?.active)return {ok:true,message:voyage.seated?"🥽 船内VR：Xで操縦席から立ち上がれます":"🥽 船内VR：スティックで歩行、Xで着席できます"};
  if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver)
   return {ok:false,message:"現在は勾留・継承中です。釈放や継承を完了してから屋外へ出てください"};
  if(controller.altitudeM>12){
   const result=visitSettlement(destinationById(activeSettlementId)||destinationById("pioneer"));
   if(!result.ok)return result;
  }
  running=true;simWorld.clock.paused=false;updateHUD();
  return {ok:true,message:"🥽 地表の現在地点からVR冒険を始めます"};
 },
 getVRAppearance:()=>appearance,
 getVRArrowCount:()=>frontierUI?.vrArrowCount("player")||0,
 onVRFrame:(t,input)=>doFrame(t,"xr",input),
  onVRShipCombatActive:()=>Boolean(shipCombatUI?.active()),
  onVRShipTrigger:()=>Boolean(shipCombatUI?.fire()),
  onVRShipWeapon:()=>shipCombatUI?.switchWeapon(),
  onVRShipButton:ray=>{if(voyage?.carrierDocking?.visitor?.largeShipBoarded)return true;if(voyage?.carrierDocking?.visitor){const d=voyage.carrierDocking,near=portNearby(d,EXIT_RAMP.end).find(n=>n.available&&(n.id==="ship"||n.id==="officer"));if(near){const r=near.id==="ship"?leaveCarrierDeck(voyage,EXIT_RAMP.end):issueVisitPass(d);log(r.message);if(r.ok)saveCelestialVoyage();return true;}carrierPortUI?.interactNearby();return true;}return Boolean(shipCombatUI?.pressVRButton(ray));},
  onVRShipLaunch:()=>launchCelestialVoyage(),
  onVRShipFrame:dt=>shipCombatUI?.update(dt,{vr:true}),
  onVRSurfaceHatch:vrExteriorHatchTrigger,
  onVRSurfaceShipAction:vrSurfaceShipAction,
  onVRShipStand:()=>{
   const result=shipStand();
   if(result.message)log(result.message);
   return result;
  },
  onVRShipCrewGesture:(id,gesture)=>{
   if(!voyage?.active||voyage.seated||voyage.carrierDocking?.visitor)return {ok:false};
   const result=voyage.interior.greetings.start(voyage.interior,id,gesture);
   if(result.message)log("🥽 "+result.message);
   return result;
  },
  onVRCustody:vrCustodyInteraction,
 getVRCustodyPose:()=>custodyFacility?{
  footBraced:custodyClimb.footBraced,onLedge:custodyClimb.onLedge,
  mantling:Boolean(custodyClimb.mantle)
 }:null,
 onPlanetPick:(lat,lon)=>{
  if(!terrain||!renderer||!Number.isFinite(lat)||!Number.isFinite(lon))return false;
  orbitalCitiesUI?.clearChoice();
  orbitSelection={pickedLat:lat,pickedLon:lon,site:null};
  updateOrbitSelection();updateHUD();
  return Boolean(orbitSelection.site);
 },
 onPlanetLand:()=>confirmOrbitLanding(),
 onRTSAll:()=>{squad?.selectAll();updateHUD();},
 onRTSSelect:(x,z,scale=.0014)=>{
  if(!squad)return false;
  const distance=a=>Math.hypot(a.control.x-x,a.control.z-z);
  const nearest=squad.agents.reduce((best,a)=>distance(a)<(best?distance(best):Infinity)?a:best,null);
  // Physical ~35 mm tap target improves miniature selection across headsets.
  const radius=Math.max(6,.035/Math.max(.00001,scale));
  if(!nearest||distance(nearest)>radius)return false;
  squad.choose(nearest.id);updateHUD();
  log("🥽 MR卓上RTS："+nearest.name+"を選択しました");
  return true;
 },
 onRTSMove:(x,z)=>{
  if(!squad?.selected.size||!Number.isFinite(x)||!Number.isFinite(z))return false;
  const moved=squad.orderMove([...squad.selected],x,z);
  if(moved){log("🥽 XR RTS："+moved+"人へ移動指示");updateHUD();}
  return moved>0;
 },
 // Use the shared inventory, stamina, ammunition and combat commands.
 onVRHand:hand=>{
  if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver)
   return {ok:false,message:"拘束・継承中は武器を使えません"};
  return frontierUI?.useHand(hand)||{ok:false};
 },
 onVRCommand:command=>{
  if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver)return {ok:false};
  const result=frontierUI?.runCommand(command)||{ok:false};
  // Hand-tracked draw and sword swing have already happened in real time.
  // Use the SAME game projectile/hit path but start its impact phase on the
  // next simulation tick rather than replaying 1.6 s of automatic bow pull.
  if(result.ok&&actions.active){
   if(command==="shoot"&&actions.active.kind==="bow")
    actions.active.time=Math.max(actions.active.time,actions.active.duration*.81);
   if(command==="sweep"&&["sword","axe","spear","greatsword"].includes(actions.active.kind))
    actions.active.time=Math.max(actions.active.time,actions.active.duration*.63);
  }
  return result;
 },
 onVRToggleRTS:nextMode=>{
  if(rtsMode!==nextMode)toggleRts();
  return rtsMode===nextMode;
 },
 onVRJump:()=>{
  if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver)return false;
  if(fauna?.mount){log("🥽 騎乗中はジャンプできません");return false;}
  const ok=Boolean(controller?.jump());
  if(!ok)log("🥽 ジャンプは地上でのみ使用可能です");
  return ok;
 },
 onVRDeck:(()=>{
  let selected=0;
  return ()=>{
   selected=(selected+1)%5;
   frontierUI?.selectDeck(selected);
   log("🥽 行動スロット "+(selected+1));
  };
 })(),
 onVRSync:()=>{
  if(!rtsMode)return;
  syncMode=!syncMode;
  for(const g of squad.selectedGroups())squad.updateGroup(g.id,{sync:syncMode});
  updateHUD();log("🥽 シンクロ"+(syncMode?"ON：一斉行動に対応":"OFF"));
 },
 onVRAim:(yaw,hand)=>{
  if(rtsMode||!controller?.nearGround||!Number.isFinite(yaw))return;
  if(hand==="right"||frontierUI?.activeHand(hand)==="bow")controller.yaw=yaw;
 },
 onVRGrab:(item,hand)=>{
  if(law?.custody||railwaySecurity?.jailed||law?.pendingDeath||law?.gameOver||!frontierUI)return false;
  if(item==="arrow")
   return frontierUI.activeHand("left")==="bow"&&frontierUI.hasVRArrow("player");
  if(item==="sheathe"||item==="none")
   return Boolean(frontierUI.equipHandFromInventory("none",hand)?.ok);
  if(item==="bow"&&hand!=="left"||item==="sword"&&hand!=="right")return false;
  if(frontierUI.activeHand(hand)===item)return true;
  const result=frontierUI.equipHandFromInventory(item,hand);
  if(!result?.ok)log("🥽 装備できません: "+(result?.message||item));
  return Boolean(result?.ok);
 },
 onVRHasBag:()=>appearance?.bag!=="none",
 getVRPickups:()=>{
  if(!controller?.nearGround||!squad?.frontier)return [];
  const items=(squad.frontier.nodes||[]).filter(n=>n.quantity>0)
   .map(n=>({id:n.id,source:"frontier",kind:n.kind,label:resourceNames[n.kind]||n.kind,
    x:n.x,z:n.z,quantity:n.quantity,pickupHeightM:.43}));
  for(const a of projectiles?.embedded||[]){
   if(a.recoverLeft<=0)continue;
   items.push({id:a.id,source:"arrow",kind:"arrow",label:"回収できる矢",
    x:a.x,z:a.z,quantity:1,pickupHeightM:.38});
  }
  return items;
 },
 onVRStow:item=>{
  if(appearance?.bag==="none")return {ok:false,message:"服装から鞄を装備してください"};
  if(!controller?.nearGround||!squad?.frontier||!item)return {ok:false,message:"地表で拾ってください"};
  if(Math.hypot(item.x-controller.x,item.z-controller.z)>3)
   return {ok:false,message:"拾った場所から遠すぎます"};
  if(item.source==="arrow"){
   const arrow=projectiles?.embedded.find(a=>a.id===item.id);
   if(!arrow)return {ok:false,message:"この矢は回収できなくなりました"};
   const result=frontierUI?.addRecoveredArrow("player",arrow.arrowType||"wood");
   if(!result?.ok)return {ok:false,message:"矢筒が満杯です"};
   projectiles.recover(arrow.id);saveLifeJournal();updateHUD();
   return {ok:true,message:"矢を矢筒に回収しました"};
  }
  if(item.source!=="frontier")return {ok:false,message:"未対応のアイテムです"};
  const node=squad.frontier.nodes.find(n=>n.id===item.id&&n.kind===item.kind&&n.quantity>0);
  if(!node)return {ok:false,message:"アイテムは既に拾われました"};
  const massKg=FW_WEIGHTS[node.kind];
  if(!Number.isFinite(massKg))return {ok:false,message:"この資源は収納できません"};
  if(!vrCanCarry(squad.frontier.loadKg("player"),massKg))
   return {ok:false,message:"荷重上限55kgです。倉庫に預けてください"};
  node.quantity--;
  const player=squad.frontier.person("player");
  player.inventory[node.kind]=(player.inventory[node.kind]||0)+1;
  player.gathered=(player.gathered||0)+1;
  saveLifeJournal();updateHUD();
  return {ok:true,message:(resourceNames[node.kind]||node.kind)+" ×1を収納（"+
   squad.frontier.loadKg("player").toFixed(1)+"kg）"};
 }
});
requestAnimationFrame(doFrame);

/* v0.7c mobile patch: game-first viewport and explicit exit on iPhone Safari. */
const stage=document.querySelector(".view-panel");
const fullBtn=$("fullscreen-toggle");
const mobileViewportPref="universal-engine:mobile-expanded:v1";
let cssImmersive=false;
function enlarged(){return cssImmersive||document.fullscreenElement===stage;}
function setCssImmersive(on){
 cssImmersive=Boolean(on);
 stage.classList.toggle("immersive",cssImmersive);
 document.body.classList.toggle("immersive",cssImmersive);
}
function rememberViewport(on){
 try{sessionStorage.setItem(mobileViewportPref,on?"1":"0");}catch(e){/* Storage unavailable. */}
}
function syncFullscreenButton(){
 const on=enlarged();
 fullBtn.textContent=on?"⤡ 元の画面へ戻す":"⛶ 画面を広げる";
 fullBtn.setAttribute("aria-pressed",String(on));
 fullBtn.setAttribute("aria-label",on?"通常表示に戻す":"画面を最大化");
 $("viewport-expand").textContent=on?"⤡ 戻る":"⛶ 全画面";
 $("viewport-expand").setAttribute("aria-pressed",String(on));
 $("viewport-expand").setAttribute("aria-label",on?"通常表示に戻す":"画面を最大化");
 if(!on)stage.classList.remove("hud-tools-open");
 $("viewport-menu").setAttribute("aria-expanded",String(stage.classList.contains("hud-tools-open")));
}
async function switchFullscreen(){
 if(enlarged()){
  setCssImmersive(false);stage.classList.remove("hud-tools-open");
  if(document.fullscreenElement===stage&&document.exitFullscreen){
   try{await document.exitFullscreen();}catch(e){log("全画面の解除に失敗しました: "+e.message);}
  }
 }else{
  let nativeOpened=false;
  if(typeof stage.requestFullscreen==="function"){
   try{
    await stage.requestFullscreen({navigationUI:"hide"});
    nativeOpened=document.fullscreenElement===stage;
   }catch(e){/* iPhone Safari normally denies element fullscreen. */}
  }
  if(!nativeOpened)setCssImmersive(true);
 }
 rememberViewport(enlarged());syncFullscreenButton();lastTime=0;
}
fullBtn.addEventListener("click",()=>{void switchFullscreen();});
$("viewport-expand").addEventListener("click",()=>{void switchFullscreen();});
$("viewport-camera").addEventListener("click",()=>{
 const sequence=["follow","shoulder","orbitTarget","tactical","free","legacy"];
 const current=renderer.cameraController.mode;
 setCameraMode(sequence[(sequence.indexOf(current)+1)%sequence.length]);
});
$("viewport-controls").addEventListener("click",()=>setControlMode(controlMode==="stick"?"tap":"stick"));
$("viewport-menu").addEventListener("click",()=>{
 if(enlarged()){stage.classList.toggle("hud-tools-open");syncFullscreenButton();}
 else{
  $("viewport-toolbar").setAttribute("data-ui-open","true");
  $("viewport-menu").setAttribute("aria-expanded","true");
  $("viewport-toolbar").scrollIntoView({behavior:"smooth",block:"nearest"});
 }
});
document.addEventListener("fullscreenchange",()=>{
 if(document.fullscreenElement!==stage&&!cssImmersive){
  stage.classList.remove("immersive");document.body.classList.remove("immersive");
 }
 syncFullscreenButton();lastTime=0;
});
window.addEventListener("keydown",e=>{
 if(e.key!=="Escape")return;
 if(!quickPanel.hidden||!toolPanel.hidden||!doorPanel.hidden){
  closeCompactMenus();e.preventDefault();return;
 }
 if(cssImmersive){
  setCssImmersive(false);stage.classList.remove("hud-tools-open");
  rememberViewport(false);syncFullscreenButton();
 }
});
/* Mobile opens directly into the 3D play view once per tab, unless the player
   manually exited. This preference is separate from versioned game saves. */
if(typeof window.matchMedia==="function"&&window.matchMedia("(max-width:760px) and (pointer:coarse)").matches){
 let pref=null;
 try{pref=sessionStorage.getItem(mobileViewportPref);}catch(e){/* no storage */}
 if(pref!=="0")setCssImmersive(true);
}
syncFullscreenButton();

// Scenario journal is embedded in the existing save slots and portable JSON.
const scenarioPanel=document.getElementById("scenario-panel");
function renderScenarioPanel(){
 if(!scenarioPanel||!scenario)return;
 const state=scenario.snapshot();
 scenarioPanel.replaceChildren();
 const heading=document.createElement("p");heading.textContent="第 "+state.generation+" 世代・"+state.chapter+" ／ "+(state.mode==="story"?"シナリオ":"自由冒険");scenarioPanel.append(heading);
 const mode=document.createElement("button");mode.type="button";mode.textContent=state.mode==="story"?"自由冒険に切替":"シナリオを開始";mode.addEventListener("click",()=>{scenario.start(state.mode==="story"?"sandbox":"story");renderScenarioPanel();});scenarioPanel.append(mode);
 for(const q of Object.values(state.quests)){
  const item=document.createElement("div");item.style.cssText="border-top:1px solid #688;padding:7px 0";
  const label=document.createElement("strong");label.textContent=q.title+"（"+(q.status==="resolved"?"完了":"進行可能")+"）";item.append(label);
  if(q.status==="available")for(const choice of q.choices){const b=document.createElement("button");b.type="button";b.textContent=choice.label;b.style.margin="3px";b.addEventListener("click",()=>{if(!confirm("「"+choice.label+"」を記録しますか？ ※NPCとの実際の行動判定は未接続です"))return;scenario.resolve(q.id,choice.id);log("📖 "+q.title+"："+choice.label);renderScenarioPanel();});item.append(b);}
  scenarioPanel.append(item);
 }
 const note=document.createElement("small");note.textContent="試験版：選択と履歴の保存のみ。NPC・戦闘・法廷の実処理にはまだ連動しません。保存ボタンかセーブスロットで保存してください。";scenarioPanel.append(note);
}
document.getElementById("scenario-panel-wrapper")?.addEventListener("toggle",event=>{if(event.currentTarget.open)renderScenarioPanel();});

// New adventure is deliberately separate from a lawful release from custody.
// Before resetting any local journals, preserve the entire current adventure in a free slot.
document.getElementById("new-adventure-start")?.addEventListener("click",()=>{
 const free=slotIndex(localStorage).find(entry=>!entry.slot&&!entry.error);
 if(!free){log("新規冒険には空きセーブスロットが必要です。空きを作ってください。");return;}
 const mode=document.getElementById("new-adventure-mode")?.value||"story";
 const start=document.getElementById("new-adventure-location")?.value||"pioneer";
 if(!window.confirm("現在の冒険をスロット"+free.id+"に退避して、新しい冒険を始めますか？\n既存の監獄生活は退避スロットから再開できます。"))return;
 try{
  writeSlot(localStorage,free.id,captureGame(),"以前の冒険（自動退避）");
  const keys=[LIFE_JOURNAL_KEY,WORLD_JOURNAL_KEY,STRUCTURES_JOURNAL_KEY,FAUNA_JOURNAL_KEY,TOWN_JOURNAL_KEY,RAILWAY_JOURNAL_KEY,LAW_JOURNAL_KEY,TERRITORY_JOURNAL_KEY,FACTION_JOURNAL_KEY,RAILWAY_SECURITY_JOURNAL_KEY,CUSTODY_FACILITY_JOURNAL_KEY,OWNER_JOURNAL_KEY,FARM_JOURNAL_KEY,MARINE_JOURNAL_KEY,FERRY_JOURNAL_KEY];
  for(const key of keys)localStorage.removeItem(key);
  running=false;init();
  scenario.start(mode);
  const target=destinationById(start)||destinationById("pioneer");
  if(target){const result=visitSettlement(target);if(!result.ok)log("開始地点: "+result.message);}
  updateHUD();renderSaveSlots();renderScenarioPanel();
  log("🌱 新規冒険を開始しました。旧冒険はスロット"+free.id+"に退避済みです。");
 }catch(error){log("新規冒険の開始に失敗: "+error.message);}
});

function mobileInteract(){
 if(voyage){
  if(voyage.carrierDocking?.visitor)return carrierPortUI?.interactNearby()||{ok:false,message:"自艦ランプ・施設・住民へ近づいてください"};
  if(voyage.seated){
   if(["docked","landed"].includes(voyage.status))return launchCelestialVoyage();
   if(voyage.status==="origin-orbit")return startShipTransfer();
   return finishCelestialVoyage();
  }
  if(voyage.isNearSeat())return shipSit();
  if(voyage.canDisembark())return shipEgress();
  return shipToggleHatch();
 }
 if(controller.altitudeM>12.1){$("ground-button").click();return;}
 const hatch=currentShipHatch();
 if(hatch?.distanceM<=4.5)return surfaceShip.hatchOpen?boardSurfaceStarship():toggleSurfaceShipHatch();
 if(access.inside||access.nearby(controller)){interactDoor();return;}
 return landStarshipNearPlayer();
}
function mobileInteractLabel(){
 if(!voyage&&controller.altitudeM>12.1)return "↓ 地表へ降下";
 if(!voyage)return currentShipHatch()?.distanceM<=4.5?"🚀 乗船 / ハッチ":access.inside||access.nearby(controller)?"🚪 扉":"🚀 船を呼ぶ";
 if(voyage.carrierDocking?.visitor)return "💬 近くの施設・住民";
 if(!voyage.seated&&voyage.interior.nearCrew().length)return "💬 乗員";
 if(!voyage.seated)return voyage.isNearSeat()?"🪑 着席":voyage.canDisembark()?"🚶 下船":"🚪 ハッチ";
 if(["docked","landed"].includes(voyage.status))return voyage.hatchOpen?"🚪 ハッチを閉める":"🚀 離陸";
 if(voyage.status==="origin-orbit")return voyage.destinationId?"🛰️ 航行開始":"🧭 航路";
 return voyage.status==="atmosphere"?"🛬 着陸":voyage.readyToLand?"🔥 大気圏突入":"🚶 立つ";
}
function mobilePrimary(){
 if(voyage?.carrierDocking?.visitor)return carrierPortUI?.interactNearby();
 if(voyage?.active&&!voyage.seated){
  if(voyage.isNearSeat())return shipSit();
  const near=voyage.interior.nearCrew()[0];
  if(near){voyageUI?.showCrew(near.id);return;}
  if(crewTestState)return;
 }
 if(voyage?.seated&&["docked","landed"].includes(voyage.status)&&voyage.hatchOpen)return shipCockpitHatch();
 if(voyage?.status==="origin-orbit"&&!voyage.destinationId){shipInteractionUI?.open?.();return;}
 if(voyage?.seated&&!["docked","landed","origin-orbit","atmosphere"].includes(voyage.status)&&!voyage.readyToLand)return voyage.stand();
 return mobileInteract();
}
function mobileAction(run){
 const result=run();
 if(result?.message)log(result.message);
 shipInteractionUI?.update(true);
}
function shipRadioTrade(item,direction){
 const target=shipCombatUI?.getCombat()?.allContacts.find(contact=>contact.id===voyage?.navigationTarget?.id);
 if(!shipCombatUI?.active()||!target||!["friendly","neutral"].includes(target.faction)||shipContactDistance(target,voyage)>500)
  return {ok:false,message:"味方艦か中立艦を選び、500m以内で交信してください"};
 const result=townLife.exchange(TOWN_WARES.workshop,item,direction,actions,life);
 if(result.ok){saveTownJournal();saveLifeJournal();}
 return result;
}
const pilotCommands={
 radio:()=>shipCombatUI?.toggleRadio(),
 scan:()=>shipCombatUI?.scan(),
 horizon:()=>{if(voyage?.seated&&voyage.status==="atmosphere")voyage.horizon=!voyage.horizon;},
 gear:()=>voyage?.cycleGear()
};
const pilotActionOptions=[
 {id:"primary",label:"航行・着陸など現在の操作"},
 {id:"auto",label:"自動航行"}, {id:"camera",label:"船内・船外視点"},
 {id:"fire",label:"発射"}, {id:"flare",label:"フレア"},
 {id:"stand",label:"操縦席から立つ"}, {id:"weapon",label:"兵装切替"},
 {id:"hatch",label:"ハッチ"}, {id:"translate",label:"操舵・平行移動"},
 {id:"radio",label:"通信"}, {id:"scan",label:"スキャン"},
 {id:"horizon",label:"ホライゾン"}, {id:"gear",label:"着陸脚"},
 {id:"none",label:"非表示"}
];
pilotPanel=installShipPilotPanel({
 getVoyage:()=>voyage,getCombat:()=>shipCombatUI?.getCombat(),
 switchWeapon:type=>shipCombatUI?.switchWeapon(type),
 getCargo:()=>Object.entries(actions?.resources||{}).filter(([,count])=>count>0)
  .map(([id,count])=>[resourceNames[id]||id,count]),
 commands:pilotCommands,actionOptions:pilotActionOptions,defaults:["primary","auto","camera","fire","flare","stand"]
});
function pilotActionCatalog(){
 return {
  primary:{label:mobileInteractLabel(),run:()=>mobileAction(mobilePrimary)},
  radio:{label:"📻 通信",run:pilotCommands.radio},
  scan:{label:"📡 スキャン",disabled:!shipCombatUI?.active(),run:pilotCommands.scan},
  horizon:{label:voyage.horizon?"水平 ON":"水平 OFF",disabled:voyage.status!=="atmosphere",run:pilotCommands.horizon},
  gear:{label:"着陸脚",run:pilotCommands.gear},
  auto:{label:"🧭 自動 "+(voyage.autopilot?"ON":"OFF"),disabled:!voyage.canTranslate,
   run:()=>voyage.setAutopilot(!voyage.autopilot)},
  camera:{label:"👁 視点",run:()=>mobileAction(()=>voyageUI.toggleCamera())},
  fire:{label:"🔴 発射",disabled:!shipCombatUI?.active(),run:()=>shipCombatUI?.fire()},
  flare:{label:"✨ フレア",disabled:!shipCombatUI?.active(),
   run:()=>mobileAction(()=>shipCombatUI?.getCombat()?.deployFlares(voyage))},
  stand:{label:"🚶 立つ",run:()=>mobileAction(shipStand)},
  weapon:{label:"兵装切替",run:()=>shipCombatUI?.switchWeapon()},
  hatch:{label:"🚪 ハッチ",disabled:!voyage.isGrounded(),run:()=>mobileAction(shipCockpitHatch)},
  translate:{label:"平行移動切替",disabled:!voyage.canTranslate,run:()=>$("flight-translate").click()}
 };
}
mobileUI=installMobilePlayUI({
 onLook:(x,y)=>{
  if(voyage?.carrierDocking?.visitor){carrierPortUI?.look(x,y);return;}
  if(controller.altitudeM>ORBIT_GROUND_CUTOFF_M){renderer.panOrbit(x,y);return;}
  if(renderer.cameraController.mode==="legacy")setCameraMode("follow");
  renderer.cameraController.rotate(x,y);
 },
 getState:()=>{
  if(voyage?.carrierDocking?.visitor&&!voyage.carrierDocking.visitor.largeShipBoarded)return {ship:false,vr:Boolean(xrUI?.active),actions:carrierPortUI?.walking()?[{label:"💬 話す／操作",run:()=>mobileAction(mobilePrimary)}]:[]};
  if(hangarBuggy?.activeMech||hangarBuggy?.mechAccess)return {ship:!!voyage?.active,mech:true,actions:[]};
  const groundActions=[
   {label:"🫱 右手",run:()=>frontierUI?.useHand("right")},
   {label:"🫲 左手",run:()=>frontierUI?.useHand("left")},
   {label:"↑ ジャンプ",run:()=>$("jump").click()},
   {label:mobileInteractLabel(),run:()=>mobileAction(mobilePrimary)},
   ...(surfaceMiningAllowed()?[{label:"⛏️ 採掘",disabled:actions.active?.kind==="mine",run:()=>startSurfaceMining()}]:[])
  ];
  if(!voyage?.active)return {ship:false,vr:Boolean(xrUI?.active),actions:groundActions};
  const nearbyCrew=()=>voyage.interior.nearCrew()[0];
  const crewAction={label:"💬 話す",run:()=>mobileAction(()=>{const near=nearbyCrew();if(near)voyageUI?.showCrew(near.id);})};
  const walkActions=[
   ...(voyage.isNearSeat()?[{label:"🪑 着席",run:()=>mobileAction(shipSit)}]:[]),
   ...(nearbyCrew()?[crewAction]:[]),
   ...(!crewTestState&&voyage.isNearHatch()&&voyage.canOpenHatch()?[{label:"🚪 ハッチ",run:()=>mobileAction(shipToggleHatch)}]:[]),
   ...(!crewTestState&&voyage.canDisembark()?[{label:"🚶 下船",run:()=>mobileAction(shipEgress)}]:[])
  ];
  const shipActions=voyage.seated?(crewTestState?[{label:"🚶 起立",run:()=>mobileAction(shipStand)}]:pilotPanel.actions(pilotActionCatalog())):walkActions;
  return {ship:true,vr:Boolean(xrUI?.active),actions:shipActions};
 }
});
mobileStarshipHUD=installMobileStarshipHUD({
 getVoyage:()=>voyage,getCombat:()=>shipCombatUI?.getCombat(),
 isVR:()=>Boolean(xrUI?.active),onHatch:shipCockpitHatch,onLaunch:launchCelestialVoyage,
 openRadio:()=>shipCombatUI?.toggleRadio(),notify:log
});
$("viewport-settings-toggle").addEventListener("click",()=>{
 const toolbar=$("viewport-toolbar");
 toolbar.setAttribute("data-ui-open","true");
 document.querySelector(".view-panel").classList.toggle("hud-tools-open");
 if(!document.querySelector(".view-panel").classList.contains("hud-tools-open"))toolbar.removeAttribute("data-ui-open");
 $("viewport-settings-toggle").setAttribute("aria-expanded",String(document.querySelector(".view-panel").classList.contains("hud-tools-open")));
 toolbar.scrollIntoView({block:"nearest"});
});
$("viewport-vr-toggle").addEventListener("click",()=>{
 if(xrUI?.active){$("xr-exit").click();return;}
 if(!$("xr-vr").disabled){$("xr-vr").click();return;}
 showXRSettings();
});
function showXRSettings(){
 const panel=$("xr-controls");
 panel.setAttribute("data-ui-open","true");
 if($("xr-settings-body").hidden)$("xr-settings-toggle").click();
 panel.scrollIntoView({block:"nearest"});
}
async function openMREncounter(){
 closeCompactMenus();
 if(enlarged())await switchFullscreen();
 showXRSettings();
 const encounter=$("xr-social");
 encounter.open=true;
 encounter.querySelector("summary").focus();
 encounter.scrollIntoView({block:"nearest"});
}
for(const id of ["viewport-mr-social","toolbar-mr-social"]){
 $(id).addEventListener("click",openMREncounter);
}

avatarEditor=installAvatarV10Editor({getRoster:()=>avatarV10,apply:applyAvatarV10,save:saveAvatarV10});
const dailyMenu=document.getElementById("avatar-daily-extended");
for(const [key,spec] of Object.entries(AVATAR_GESTURES)){
 if(!["wave","handshake","eat"].includes(key))dailyMenu?.add(new Option(spec.label,key));
}
dailyMenu?.addEventListener("change",event=>{
 const action=event.target.value;event.target.value="";
 if(action&&activateAvatarDaily(action))closeCompactMenus();
});
document.getElementById("viewport-avatar-actions")?.addEventListener("click",event=>{
 const button=event.target.closest?.("[data-avatar-daily]");
 if(!button)return;
 event.preventDefault();event.stopPropagation();
 if(activateAvatarDaily(button.dataset.avatarDaily))closeCompactMenus();
});

function startCrewTest(){
 if(crewTestState)return;
 if(!renderer){
  const reason=$("fatal").textContent;
  if(reason)log(reason);
  return;
 }
 if(xrUI?.active){log("VR/MRを終了してから船内クルーテストを始めてください");return;}
 closeCompactMenus();
 crewTestState={voyage,running,paused:simWorld.clock.paused};
 voyage=new ShipJourney({originId:solarSystem.currentId,status:"docked",hatchOpen:false,
  launchSite:surfaceShip?.present(solarSystem.currentId)?surfaceShip.snapshot():{bodyId:solarSystem.currentId,lat:controller.lat,lon:controller.lon,yaw:0},
  interior:{x:-1.32,z:-9.85,yaw:-Math.PI/4}});
 voyage.isCrewTest=true;
 running=false;simWorld.clock.paused=true;lastTime=0;
 renderer.shipVoyage=voyage;renderer.shipCombat=null;
 renderer.shipGroundState=controller;
 keys.clear();touches.clear();
 warmCrew();
 document.querySelector(".view-panel").scrollIntoView({block:"start"});
 surfaceShipUI?.hide();solarUI?.close();shipInteractionUI?.update(true);
 voyageUI?.show();
}
function exitCrewTest(){
 if(!crewTestState)return;
 sharedCrew.reset();
 const previous=crewTestState;crewTestState=null;
 if(previous.visitor)renderer.shipArrivalPreview=shipArrivalPreview;
 voyage=previous.voyage;running=previous.running;simWorld.clock.paused=previous.paused;
 renderer.shipVoyage=voyage;renderer.shipCrewView=false;renderer.shipCrewHitPoints=[];renderer.shipCrewCamera=null;
 lastTime=0;
 if(voyage?.active)voyageUI?.show();
 else voyageUI?.close();
 shipInteractionUI?.update(true);surfaceShipUI?.update(true);updateHUD();
}

for(const id of ["viewport-avatar-v10","toolbar-avatar-v10"]){
 $(id).addEventListener("click",()=>{closeCompactMenus();avatarEditor.open();});
}
for(const id of ["viewport-crew-test","toolbar-crew-test"]){
 $(id).addEventListener("click",startCrewTest);
}
if(!invitedUniverse&&new URLSearchParams(location.search).get("crew-test")==="1")startCrewTest();



// Guided first play: the lesson tracks real resources, boarding and ship controls.
function installMonitorLesson(notify,save){
 const root=document.createElement("section");root.id="monitor-lesson";root.hidden=true;
 root.innerHTML='<div data-progress></div><div data-speaker hidden></div><div data-text role="status"></div><div data-battle hidden></div><input data-company maxlength="64" placeholder="会社名" hidden><button data-secondary type="button" hidden></button><div data-guide hidden><span data-guide-arrow aria-hidden="true">↑</span><span data-guide-distance></span></div><div data-bearing><span data-arrow aria-hidden="true">↑</span><span data-direction></span><span data-coords></span></div><button type="button" data-action></button>';
 document.querySelector(".canvas-wrap")?.append(root);
 const q=s=>root.querySelector(s),message=q("[data-text]"),bearing=q("[data-bearing]"),arrow=q("[data-arrow]"),direction=q("[data-direction]"),coords=q("[data-coords]"),button=q("[data-action]");
 let bound=null,path=null,key="",retry=0,feedback="",elapsed=0,initialCut=false,hiddenDone=false,combatHidden=new Map(),portWaypoint=0,guideStuck=0,guideWaiting=false;
 const L=()=>monitorLesson,v=()=>voyage,w=()=>shipModeling?.monitorWorkshop;
 const say=t=>{feedback=t||"";if(t)notify(t);};
 const next=stage=>{storyAdvance(L(),stage);path=null;key="";retry=0;feedback="";guideStuck=0;guideWaiting=false;portWaypoint=0;const n=v()?.interior?.crew.find(c=>c.id==="navigator");if(n?.monitorGuide)n.moving=false;save();};
 const frame=()=>surfaceShip?.present(solarSystem.currentId)?surfaceShip.offsetFromCoords(controller.origin,controller.x,controller.z,planet.radiusM):null;
 const point=(x,z)=>{const f=frame();return f&&shipLocalToWorld(f.x,f.z,surfaceShip.yaw,x,z);};
 const localGeo=p=>geoLocal(controller.origin.lat,controller.origin.lon,p.lat,p.lon,planet.radiusM);
 const worldGeo=p=>{const g=localGeo(p);return {x:g.eastM,z:g.northM};};
 const height=p=>{const geo=controller.locationAt(p.x,p.z);return terrainSurface(terrain,geo.lat,geo.lon);};
 const dry=p=>{const h=p&&height(p);return h&&!h.water&&!h.river&&h.elevationM<2800;};
 const combat=()=>shipCombatUI?.getCombat(v());
 const setGenerator=ready=>{
  if(!surfaceShip)return;
  if(!v()?.active){if(surfaceShip.shipSystems?.parts?.engine!==(ready?100:0)||!ready&&surfaceShip.shipSystems?.powerPlant?.reason!=="tutorial")surfaceShip.shipSystems={...surfaceShip.shipSystems,parts:{...surfaceShip.shipSystems?.parts,engine:ready?100:0},powerPlant:{failed:!ready,reason:ready?"":"tutorial",reserveSeconds:ready?60:0}};}
  else {const plant=v().powerPlant;if(ready){if(plant.failed)plant.completeRepair();}else {plant.trip("tutorial",0);plant.reserveSeconds=0;}
   const c=combat();if(c&&c.parts.engine!==(ready?100:0)){c.parts.engine=ready?100:0;v().shipSystems=c.systemSnapshot();surfaceShip.shipSystems=v().shipSystems;}
   v().interior.duties.engineer=ready;
  }
 };
 function setup(){
  bound=renderer;initialCut=false;hiddenDone=false;path=null;key="";portWaypoint=0;
  if(!L()){
   monitorLesson=newStory(solarSystem.currentId);
   if(v()?.active){monitorLesson.stage="done";monitorLesson.generatorReady=true;return;}
   const pad=findStarshipPad(terrain,{lat:controller.lat,lon:controller.lon},{yaw:0,distanceM:43});
   if(pad)surfaceShip.landedOn(solarSystem.currentId,pad.lat,pad.lon,pad.yaw,pad.padElevationM);
   const start=point(0,EXIT_RAMP.end+9);
   if(!dry(start)){say("安全な地表を確認できません。NEWから再開してください。");return;}
   const candidate=[43,32,24,17].map(d=>({d,p:point(0,EXIT_RAMP.end+d)})).find(({d,p})=>{
    if(!dry(p))return false;
    for(let z=EXIT_RAMP.end+9;z<EXIT_RAMP.end+d;z+=1.5){const q=point(0,z);if(!dry(q)||Math.abs(height(q).elevationM-height(start).elevationM)>5)return false;}
    return true;
   });
   const mine=candidate?.p??point(0,EXIT_RAMP.end+17);
   monitorLesson.start=controller.locationAt(start.x,start.z);monitorLesson.mine=controller.locationAt(mine.x,mine.z);
   for(const [dx,dz] of [[4,2],[-4,2],[3,-3],[-3,-3],[5,0],[-5,0],[2,4],[-2,4]]){
    const p={x:mine.x+dx,z:mine.z+dz};
    if(!dry(p)||Math.abs(height(p).elevationM-height(mine).elevationM)>2.5)continue;
    const g=controller.locationAt(p.x,p.z);monitorLesson.stones.push({id:STORY_ORE_ID+(monitorLesson.stones.length+1),lat:g.lat,lon:g.lon});
    if(monitorLesson.stones.length===STORY_ORE_COUNT)break;
   }
   if(monitorLesson.stones.length<STORY_ORE_COUNT){say("安全な隕鉄採掘地点が見つかりません。NEWから再開してください。");return;}
   const geo=controller.locationAt(start.x,start.z);Object.assign(controller,{x:start.x,z:start.z,lat:geo.lat,lon:geo.lon,travelMode:"walk",altitudeM:2.5});
   controller.targetAltitude(2.5);controller.clearMoveTarget();
   squad.repositionAfterLanding();renderer.cameraController.resetFreeAnchor(controller,height(start).elevationM);
   if(planet.illumination(controller.lat,controller.lon)<.3){
    for(let k=0;k<24&&planet.illumination(controller.lat,controller.lon)<.45;k++)planet.timeDays+=1/24;
    solarSystem.sync(planet.timeDays);
   }
   if(!pad){say("緊急着陸地点を確保できません。NEWから再開してください。");return;}
   voyage=new ShipJourney({originId:solarSystem.currentId,status:"orbit",seated:false,throttle:0,hatchOpen:false,stageProgress:0,landingSite:{...pad,bodyId:solarSystem.currentId},fuel:100});
   voyage.monitorIntro=true;L().opening=newOpening();placeBedside(voyage.interior);
   running=false;simWorld.clock.paused=true;renderer.shipVoyage=voyage;voyageUI?.show();
   try{prepareShipArrival();}catch(e){say("緊急着陸準備："+e.message);}
  }
  const ally=squad?.get("scout");if(ally){ally.name="副官";ally.auto=false;ally.formationOverride=true;}
  if(L().stage!=="done"){hangarBuggy.model.enableMonitorTwoSeats();const player=squad?.get("player");if(player){player.auto=false;player.formationOverride=true;}
   if(["collect","return"].includes(L().stage)&&!hangarBuggy.surfaceDriving)controller.clearMoveTarget();
   if(L().stage==="return"&&!L().returning)L().returnRequested=false;
   if(controlMode!=="stick")setControlMode("stick");
  }
  if(L().stage!=="done"){activeSettlementId="wilderness";renderer.settlementId=activeSettlementId;lawUI?.closeEncounter();}
  renderer.monitorStory=L();renderer.monitorResources=L().stage==="collect"?L().stones:[];
  renderer.patchKey=null;
 }
 function moveGround(ctl,x,z){if(Math.hypot(ctl.x-x,ctl.z-z)<.65){ctl.clearMoveTarget();return true;}if(!ctl.moveTarget||Math.hypot(ctl.moveTarget.x-x,ctl.moveTarget.z-z)>.65)ctl.setMoveTarget(x,z);return false;}
 function oreNodes(){return (renderer.resourceNodes||[]).filter(n=>n.id.startsWith(STORY_ORE_ID)&&harvest.visual(n)&&!L().oreIds?.includes(n.id)).sort((a,b)=>miningDistance(controller,a)-miningDistance(controller,b));}
 function guideGround(target){
  const a=squad?.get("scout");if(!a||!target)return;
  a.auto=false;a.formationOverride=true;
  const c=a.control;c.travelMode="walk";c.jumpY=0;c.jumpV=0;c.targetAltitude(2.5);
   if(!guideNear(c,controller,4.8)){c.clearMoveTarget();guideWaiting=true;return;}
  guideWaiting=false;moveGround(c,target.x,target.z);
 }
 function oreGuideTarget(){
  const ore=L().stones.find(n=>!L().oreIds?.includes(n.id));if(!ore)return null;
  const p=worldGeo(ore);
  return [{x:p.x+1.4,z:p.z},{x:p.x-1.4,z:p.z},{x:p.x,z:p.z+1.4},{x:p.x,z:p.z-1.4},p].find(dry)||p;
 }
 function buggyGuideTarget(){
  const p=hangarBuggy.surfaceRenderPose()||worldGeo(L().mine);if(!p)return null;
  return [{x:p.x+1.8,z:p.z},{x:p.x-1.8,z:p.z},{x:p.x,z:p.z+1.8},{x:p.x,z:p.z-1.8}].find(dry)||p;
 }
 function nearBuggy(){const l=L(),p=hangarBuggy.surfaceRenderPose()||(l.mine&&worldGeo(l.mine));return !!p&&Math.hypot(controller.x-p.x,controller.z-p.z)<=2.8;}
 function guideCrew(i,goal){
  const n=i.crew.find(c=>c.id==="navigator");if(!n)return null;
  if(!n.monitorGuide){
   // The same officer steps out of the buggy beside the captain (also on a loaded save).
   // Pick a valid nearby spot rather than teleporting ahead on every frame.
   const initial=cabinPath(i,goal,deckTransition),p=initial?.[Math.min(2,initial.length-1)]||[{x:i.x+.68,z:i.z,deck:i.deck},{x:i.x-.68,z:i.z,deck:i.deck},{x:i.x,z:i.z+.68,deck:i.deck}].find(p=>i.canOccupy(p.x,p.z,{deck:p.deck,ignoreCrew:true}))||i;
   Object.assign(n,{x:p.x,z:p.z,deck:p.deck,yaw:Math.PI-i.yaw,name:"副官",monitorGuide:true,seated:false,returning:false,following:false,moving:false,duty:null});
   n.cabinOrder=null;n.routineTarget=null;
  }
  n.name="副官";n.seated=false;i.duties.navigator=false;return n;
 }
 function restoreGuide(i){const n=i.crew.find(c=>c.id==="navigator"),s=SHIP_CREW.find(c=>c.id==="navigator");if(n&&s){Object.assign(n,{...s,name:"副官",deck:"upper",monitorGuide:false,moving:false});i.duties.navigator=true;}}
 function leadingCabin(goalKey,goal,dt){
  const i=v()?.interior;if(!i||i.buggyMounted)return false;
  const n=guideCrew(i,goal);if(!n)return false;
  if(goal(i)){n.moving=false;guideWaiting=false;return true;}
  if(key!==goalKey){key=goalKey;path=null;retry=0;}
  if(goal(n)){n.moving=false;guideWaiting=true;return false;}
  if(!path?.length){
   if((retry-=dt)>0){n.moving=false;return false;}
   path=cabinPath({x:n.x,z:n.z,deck:n.deck,canOccupy:(x,z,{deck})=>i.canOccupy(x,z,{deck})},goal,deckTransition);retry=.65;
   if(!path?.length){n.moving=false;guideWaiting=true;return false;}
  }
  const state=stepCabinGuide(n,path,i,dt,deckTransition,(x,z,deck)=>i.canOccupy(x,z,{deck}));
  guideWaiting=state==="waiting"||state==="arrived";
  if(state==="blocked"){path=null;retry=.4;}
  return false;
 }
 const smelterGoal=p=>p.deck==="lower"&&Math.hypot(p.x-(STORY_SMELTER.x-1),p.z-STORY_SMELTER.z)<.72;
 const latheGoal=p=>p.deck==="lower"&&Math.hypot(p.x-1.6,p.z+2.95)<.7;
 
 const helmGoal=p=>p.deck==="upper"&&Math.hypot(p.x,p.z-PILOT_ACCESS_Z)<1.55;
 function enterRide(returning=false){
  const l=L();if(!l.mine||!l.start)return false;
  if(hangarBuggy.monitorRide)return true;
  const p=returning?(hangarBuggy.surfaceRenderPose()||worldGeo(l.mine)):(hangarBuggy.model.surfacePose&&hangarBuggy.surfaceRenderPose()||worldGeo(l.start));
  const target=returning?point(0,EXIT_RAMP.end-3):worldGeo(l.mine);
  if(!p||!target)return false;
  if(returning)surfaceShip.hatchOpen=true;
  if(!hangarBuggy.monitorStartRide(p,target,{returning})){say("副官：バギーの準備ができていません。");return false;}
  return true;
 }
 function closeAndEnter(dt){
  const vv=v(),i=vv?.interior;if(!i||i.buggyMounted)return false;
  if(vv.hatchOpen||!vv.airlock.inner&&i.deck==="lower"&&i.z>INNER_HATCH_Z+.3){
   if(!leadingCabin("chamber",p=>p.deck==="lower"&&Math.hypot(p.x,p.z-21.65)<.55,dt))return false;
   if(vv.hatchLocked)vv.setHatchLocked(false);
   if(vv.hatchOpen){const r=shipToggleHatch();if(!r.ok)say(r.message);return false;}
   if(!vv.airlock.inner){const r=shipAirlock("inner");if(!r.ok)say(r.message);return false;}
  }
  return true;
 }
 function flightStep(dt){const vv=v();if(!vv)return;
  // The main voyage clock advances the guided ascent exactly once per frame.
  if(vv.status==="atmosphere"&&!vv.departedSurface){vv.horizon=false;vv.pitchDeg=70;vv.throttle=1;vv.volThrottle=.8;}
  if(L().stage==="flight"&&vv.status==="origin-orbit"){
   vv.throttle=0;vv.volThrottle=0;vv.radioEnabled=true;
   // Bleed the departure velocity smoothly before holding for distress traffic.
   const brake=Math.exp(-dt*2.2);
   vv.routeVelocity.along*=brake;vv.routeVelocity.cross*=brake;vv.verticalVelocity*=brake;
   if(Math.hypot(vv.routeVelocity.along,vv.routeVelocity.cross,vv.verticalVelocity)>.00035)return;
   vv.routeVelocity={along:0,cross:0};vv.verticalVelocity=0;
   const c=combat();c?.anchorEncounter(vv);
   if(c){next("distress");}
  }
 }
 function rescueContacts(c,vv){
  const r=prepareRescueWave(rescueState(L())),origin=shipEncounterPosition(vv);
  r.encounterFrame??={routeAlong:vv.routeAlong,crossTrack:vv.crossTrack,routeVertical:vv.routeVertical,attitudeYawDeg:vv.attitudeYawDeg,pitchDeg:vv.pitchDeg};
  const pointAt=p=>shipPointToEncounter(p,r.encounterFrame);
  if(!combatHidden.has(c))combatHidden.set(c,c.targets);
  const originals=combatHidden.get(c);
  if(!c.monitorRescue){
   c.anchorEncounter(vv);c.monitorRescue=true;
   const civilian=c.nonHostiles.find(t=>t.id==="trade-caravan");
   if(civilian){civilian.name="スターウェイ社・民間船";civilian.monitorFixed=true;civilian.position=pointAt([0,2,-420]);civilian.hp=r.civilianHull;civilian.maxHp=100;civilian.shield=0;}
   const federation=c.nonHostiles.find(t=>t.id==="fleet-carrier");
   if(federation)federation.position=origin.map((n,i)=>n+[0,400,6500][i]);
   c.rescueTemplates=originals.map(t=>({...t,position:[...t.position]}));
  }
  if(c.rescueWave!==r.wave){
   c.rescueWave=r.wave;c.rescueTargets=waveTargets(c.rescueTemplates,r,pointAt);
   c.locked=[];c.projectiles=[];c.explosions=[];c.visible.clear();c.enemyCooldown=7;
  }
  return c.rescueTargets;
 }
 function battleStart(){
  const vv=v(),c=combat();if(!vv||!c)return;
  const targets=rescueContacts(c,vv);c.targets=targets;c.monitorPreview=false;c.ceasefireUntil=0;c.enemyCooldown=8;
  c.applyDamage(c.player,12,"player");c.fireControl=true;vv.autoLockOn=true;vv.autoFire=false;
  vv.interior.duties.fire=true;
  for(const member of vv.interior.crew){member.suitOn=true;member.following=false;if(!member.fixedDuty&&!member.seated)member.returning=true;}
  vv.interior.suitOn=true;
  playShipAlarm();notify(COMMS.battle[1]);crewVoice?.sayReport(vv.interior,"navigator",COMMS.battle[1]);
 }
 function battleStep(dt){
  const vv=v(),c=combat();if(!c)return;
  const originals=rescueContacts(c,vv),prior=rescueState(L()).waveCleared;
  const r=advanceRescueWave(L(),dt,originals);
  c.targets=r.wavePause>0?[]:rescueContacts(c,vv);
  if(r.waveCleared!==prior&&r.wavePause>0){c.locked=[];c.projectiles=[];notify("WAVE "+r.waveCleared+" 撃退。次の増援に備えてください。");save();}
  const origin=shipEncounterPosition(vv);
  c.nonHostiles=c.nonHostiles.filter(t=>t.id!=="story-m01");
  if(r.federalArrived){
   r.recovery=Math.min(7.5,(r.recovery||0)+Math.min(dt,.12));
   c.autoFire=false;c.locked=[];c.targets=[];
  }
  if(r.recovery>=6)c.nonHostiles=c.nonHostiles.filter(t=>!isRescueM01(t.id));
  c.deckOps.storyM01Deployed=0;
  c.deckOps.padSeals=RESCUE_M01.map(m=>securitySeal(m.readyAt,r.elapsed,r.recovery));
  r.mechCooldowns??={};
  for(const [index,unit] of RESCUE_M01.entries()){
   if(r.elapsed<unit.readyAt||vv.roofProtection?.travel>0||r.recovery>=6)continue;
   c.deckOps.storyM01Deployed++;
   const side=index===0?-1:1;
   let mech=c.nonHostiles.find(t=>t.id===unit.id);
   if(!mech){mech={id:unit.id,name:unit.name+"・防衛仕様",pilot:unit.pilot,type:"ship",hull:"mech",faction:"friendly",monitorFixed:true,position:shipPointToEncounter(deckFlight(index,0),vv),hp:100,maxHp:100,shield:0,distance:20};c.nonHostiles.push(mech);notify(unit.name+"：防衛ユニット換装完了、発進しました。");}
   if(r.federalArrived){
    mech.returnFrom??=shipContactPosition(mech,vv);
    mech.position=shipPointToEncounter(recoverFlight(index,mech.returnFrom,r.recovery),vv);
    continue;
   }
   const age=r.elapsed-unit.readyAt;
   if(age<3.5){mech.position=shipPointToEncounter(deckFlight(index,age),vv);continue;}
   const enemy=c.targets.filter(t=>t.hp>0&&!t.surrendered).sort((a,b)=>a.hp-b.hp)[0];
   const goal=enemy?enemy.position.map((n,i)=>n+[side*30,10,-65][i]):origin.map((n,i)=>n+[side*35,0,-35][i]);
   const delta=goal.map((n,i)=>n-mech.position[i]),distance=Math.hypot(...delta);const nextPos=mech.position.map((n,i)=>n+delta[i]*Math.min(1,dt*35/(distance||1)));
   if(clearSegment(shipContactPosition(mech,vv),shipContactPosition({position:nextPos},vv)))mech.position=nextPos;
   r.mechCooldowns[unit.id]=Math.max(0,(r.mechCooldowns[unit.id]??index*3)-dt);
   if(enemy&&distance<250&&clearSegment(shipContactPosition(mech,vv),shipContactPosition(enemy,vv))&&r.mechCooldowns[unit.id]===0){r.mechCooldowns[unit.id]=15;c.projectiles.push({id:enemy.id,weapon:"pulse",damage:6,origin:[...mech.position],impact:[...enemy.position],seconds:.25,total:.25});}
  }
  const civilian=c.nonHostiles.find(t=>t.id==="trade-caravan");if(civilian)civilian.hp=r.civilianHull;
  if(!r.federalArrived||r.recovery<7.5)return;
  const ship=[vv.crossTrack,vv.routeVertical,vv.routeAlong].map(n=>n*12000);
  const fed=c.nonHostiles.find(t=>t.id==="fleet-carrier");
  if(fed){fed.name="連邦軍・救援艦隊";fed.position=ship.map((n,i)=>n+[-260,80,780][i]);}
  c.locked=[];c.projectiles=c.projectiles.filter(p=>!p.enemy);c.autoFire=false;c.ceasefireUntil=c.elapsed+60;
  recordRetreat(L(),surfaceShip?.id||("UE-"+(squad?.get("player")?.name||"CAPTAIN")),r.survivingPirates||originals.some(t=>t.hp>0&&!t.surrendered));
  carrierGuild.data.pirateNotice={shipId:r.wantedShipId||null,hostile:r.threat,casualties:r.casualties.length};
  c.nonHostiles=c.nonHostiles.filter(t=>!isRescueM01(t.id));c.deckOps.storyM01Deployed=0;delete c.deckOps.padSeals;
  next(r.casualties.length?"pirateRescue":"relief");
 }
 function exitShip(dt,ground=false){
  const vv=v(),i=vv?.interior;if(!i)return;
  if(vv.carrierDocking?.visitor){restoreGuide(i);next("officer");return;}
  if(vv.seated)return; // The captain chooses when to stand.
  if(vv.hatchLocked)vv.setHatchLocked(false);
  const chamber=p=>p.deck==="lower"&&p.z>INNER_HATCH_Z+.65&&p.z<SHIP_STERN-1&&Math.abs(p.x)<.65;
  if(i.deck!=="lower"||i.z<INNER_HATCH_Z+.55){
   if(!vv.airlock.inner){
    const beforeGate=p=>p.deck==="lower"&&p.z>INNER_HATCH_Z-2&&p.z<INNER_HATCH_Z-.65&&Math.abs(p.x)<.65;
    if(leadingCabin("exit-gate",beforeGate,dt)){const r=shipAirlock("inner");if(!r.ok)say(r.message);}
    return;
   }
   leadingCabin("exit-chamber",chamber,dt);return;
  }
  if(!vv.hatchOpen){
   if(!chamber(i)){leadingCabin("exit-chamber",chamber,dt);return;}
   if(vv.airlock.inner){const r=shipAirlock("inner");if(!r.ok)say(r.message);return;}
   const r=shipToggleHatch();if(!r.ok)say(r.message);return;
  }
  if(i.z>=EXIT_RAMP.end-.15){const r=shipEgress();if(r.ok){restoreGuide(i);next(ground?"scan":"officer");}else say(r.message);return;}
  leadingCabin("station-ramp",p=>p.deck==="lower"&&p.z>EXIT_RAMP.end-.6&&Math.abs(p.x)<.65,dt);
 }
 function officer(dt){
  const d=v()?.carrierDocking,p=d?.visitor;if(!p)return;
  d.monitorOfficer??={...officerFor(d),berthId:d.berthId};
  const n=d.monitorOfficer,dx=p.x-n.x,dz=p.z-n.z,dist=Math.hypot(dx,dz);
  if(dist>2.1){const step=Math.min(dist-2,dt*1.8);n.x+=dx/dist*step;n.z+=dz/dist*step;n.moving=true;n.yaw=Math.atan2(dx,-dz);}
  else n.moving=false;
 }
 function portGuideWalk(dt,target,reach=.65){
  const d=v()?.carrierDocking,p=d?.visitor;if(!p)return false;
  if(!p.monitorGuide){p.monitorGuide={id:"navigator",name:"副官",x:p.x,z:p.z,yaw:p.yaw,pitch:0,elapsed:p.elapsed,pass:p.pass,moving:false};}
  const n=p.monitorGuide;n.pass=p.pass;n.moving=false;n.habitatRing=p.habitatRing;
  if(Math.hypot(p.x-target.x,p.z-target.z)<=reach){guideWaiting=false;return true;}
  if(!guideNear(n,p,4.2)){guideWaiting=true;return false;}
  const dx=target.x-n.x,dz=target.z-n.z,dist=Math.hypot(dx,dz);
  if(dist<.55){guideWaiting=true;return false;}
  n.yaw=Math.atan2(dx,-dz);
  const step=Math.min(dt*.33,dist/6),traveled=walkCarrier({...d,visitor:n},step,{forward:1});
  n.moving=traveled>.001;guideWaiting=!n.moving;
  return false;
 }
 function portBuggyReady(){
  const p=v()?.carrierDocking?.visitor,b=L().portBuggy;
  return !!p&&!!b&&Math.hypot(p.x-b.x,p.z-b.z)<=2.8;
 }
 function portMove(dt,ride){
  const d=v()?.carrierDocking,p=d?.visitor;if(!p)return;
  const l=L();p.monitorOwen=true;
  if(ride&&!l.portRideStarted){
   // The parked vehicle is visible at the clear end of the berth lane.
   l.portBuggy??={x:0,z:p.z,yaw:0};
   p.monitorParkedBuggy=l.portBuggy;p.monitorRide=false;
   const target={x:l.portBuggy.x+(p.x>=0?1.7:-1.7),z:l.portBuggy.z};
   portGuideWalk(dt,target,1);return;
  }
  if(!ride){
   p.monitorRide=false;p.monitorParkedBuggy=l.companyBuggy||{x:0,z:STORY_COMPANY.z,yaw:0};
   if(portGuideWalk(dt,{x:STORY_COMPANY.x-2.2,z:STORY_COMPANY.z})){p.monitorGuide=null;
    if(!l.hqVisit){l.hqVisit=true;beginSpokeLift(p,"hq");save();}
    else if(!p.spokeLift)next("delivery");
   }
   return;
  }
  p.monitorRide=true;p.monitorGuide=null;p.monitorParkedBuggy=null;
  if(p.monitorStartZ==null)p.monitorStartZ=p.z;
  const points=monitorPortRoute(p.monitorStartZ,d.portId);
  while(portWaypoint<points.length&&Math.hypot(points[portWaypoint].x-p.x,points[portWaypoint].z-p.z)<.6)portWaypoint++;
  if(portWaypoint>=points.length){
   l.companyBuggy={x:p.x,z:p.z,yaw:p.yaw};p.monitorParkedBuggy=l.companyBuggy;p.monitorRide=false;p.monitorStartZ=null;p.monitorGuide=null;
   // Dismount beside the wide vehicle; normal MOVE input controls the rest of the walk.
   p.x+=1.70;next("owen");return;
  }
  const target=points[portWaypoint],dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz);
  p.yaw=Math.atan2(dx,-dz);p.pitch=0;
  const before={x:p.x,z:p.z};let t=Math.min(dt*1.4,dist/6);
  while(t>0){const s=Math.min(.12,t);walkCarrier(d,s,{forward:1});t-=s;}
  if(Math.hypot(p.x-before.x,p.z-before.z)<.001&&dt>0){guideStuck+=dt;if(guideStuck>1.3)say("副官：バギーの進路を確認中です。");}else guideStuck=0;
 }
 const shade=document.createElement("div");
 shade.style.cssText="position:absolute;inset:0;z-index:3999;background:black;touch-action:none";
 shade.hidden=true;root.before(shade);
 const style=document.createElement("style");
 style.textContent=`
 html[data-opening] #monitor-lesson{z-index:4001!important}
 html[data-opening]:not([data-opening="walk"]) #space-flight{visibility:hidden!important;pointer-events:none!important}
 html[data-opening]:not([data-opening="walk"]) #space-flight *{visibility:hidden!important;pointer-events:none!important}
 html[data-opening="approach"] #space-flight .ship-crew-chat-bubble:not([hidden]),html[data-opening="approach"] #space-flight .ship-crew-chat-bubble:not([hidden]) *,html[data-opening="recovery"] #space-flight .ship-crew-chat-bubble:not([hidden]),html[data-opening="recovery"] #space-flight .ship-crew-chat-bubble:not([hidden]) *{visibility:visible!important}
 html[data-opening]:not([data-opening="walk"]) #monitor-lesson{top:auto!important;bottom:12%;font-size:16px!important}
 `;
 root.before(style);
 let spoken="";
 // The physics frame delta is capped. Use elapsed seconds for the order window.
 const deadlines=new WeakMap();
 function remainingOrder(o){
  if(!deadlines.has(o))deadlines.set(o,performance.now()+1000*(orderWindow-o.time));
  return Math.max(0,(deadlines.get(o)-performance.now())/1000);
 }
 function openingStep(vv,o,dt){
  const i=vv.interior,prior=o.phase;
  if(["wake","stand","rise"].includes(prior))placeBedside(i);
  if(prior==="walk"){
   if(vv.seated){restoreGuide(i);advanceOpening(o,0,"approach");}
   else leadingCabin("opening-helm",helmGoal,dt);
  }
  if(prior==="decision")dt=Math.max(0,orderWindow-remainingOrder(o)-o.time);
  advanceOpening(o,dt);
  if(o.phase==="decision"&&prior!=="decision")remainingOrder(o);
  openingSystems(vv,o);
  if(o.phase==="complete"){
   if(vv.status==="orbit")return;
   shade.hidden=true;delete document.documentElement.dataset.opening;
   next("reentry");draw();return;
  }
  if(document.documentElement.dataset.opening!==o.phase)document.documentElement.dataset.opening=o.phase;
  const a=aperture(o);
  shade.hidden=a>=1;
  if(!shade.hidden)shade.style.clipPath=a===0?"none":"polygon(0 0,100% 0,100% "+(50-50*a)+"%,0 "+(50-50*a)+"%,0 "+(50+50*a)+"%,100% "+(50+50*a)+"%,100% 100%,0 100%)";
  const [,who,line]=dialogue(o);
  if(spoken!==line){
   spoken=line;
   if(line==="なんだ！？")playShipAlarm();
   if(who!=="船長")crewVoice?.sayReport(i,who==="機関員"?"engineer":"navigator",line);
   draw();
  }
  if(prior!==o.phase){draw();save();}
 }
 function giveOrder(index){
  const o=L().opening;
  if(o.phase!=="decision"||remainingOrder(o)<=0)return;
  o.order=index;
  if(index===1)v().setEngineRunning(true); // Main generator is offline. Automatic fallback follows.
  advanceOpening(o,0,"recovery");draw();save();
 }
 function positionEngineer(i,inRoom){
  const tech=i.crew.find(c=>c.id==="engineer");
  if(!tech)return;
  Object.assign(tech,inRoom?{x:-1.85,z:-10.35,deck:"lower",yaw:1.2,moving:false,monitorGuide:true}:
   {...SHIP_CREW.find(c=>c.id==="engineer"),monitorGuide:false});
 }
 function act(){
  const l=L(),s=l.stage;feedback="";
  if(s==="opening"){
   const o=l.opening;
   if(o.phase==="stand")advanceOpening(o,0,"rise");
   else if(o.phase==="walk"&&v().isNearSeat())shipSit();
   else if(o.phase==="decision")giveOrder(0);
   draw();return;
  }
  if(s==="crash"&&l.workElapsed>=11){
   if(v()?.seated){const r=shipStand();if(!r.ok){say(r.message);return;}}
   next("inspect");
  }else if(s==="inspect"&&l.partShown&&l.workElapsed>=11){
   positionEngineer(v().interior,false);next("board");
  }else if(s==="board"&&boardingGoal(v().interior,hangarBuggy.model.parkedLocation)){
   if(hangarBuggy.monitorDepart(worldGeo(l.start))){restoreGuide(v().interior);next("outbound");}
   else say("バギーを発進できません。車両の状態を確認してください。");
  }
  else if(s==="help"){next("warning");}
  else if(s==="pirateRescue"){const r=rescueState(l);r.decision="rescue";r.casualties.forEach(x=>{x.needsRescue=false;x.rescued=true;});carrierGuild.data.pirateNotice.rescued=r.casualties.length;next("relief");}
  else if(s==="invitation"){
   const vv=v(),c=combat(),target=c?.nonHostiles.find(t=>t.id===STORY_PORT);if(!vv||!target)return;
   vv.throttle=0;vv.volThrottle=0;vv.radioEnabled=true;
   if(shipContactDistance(target,vv)>3000){
    vv.selectNavigationTarget(target);vv.setAutopilot(true);l.stationApproach=true;save();
    say("副官：ASTRA-01への接近航路を設定しました。");
   }else{const r=requestCarrierDocking(vv,target);if(r.ok){l.stationApproach=false;next("dock");notify(r.message);}else say(r.message);}
  }else if(s==="collect"){
   if(actions.active)return;
   const node=oreNodes().find(n=>miningDistance(controller,n)<=MINING_REACH_M);
   if(!node){say("副官の近くまでスティックで歩き、隕鉄に近づいてください。");return;}
   if(rtsMode)squad.choose("player");
   if(!startSurfaceMining(squad.get("player"),"right",node).ok)say("副官：隕鉄の採掘を確認してください。");
  }else if(s==="return"){
   if(l.inspection&&!l.inspection.done){
    surfaceShip.hatchOpen=true;say("整備班が帰艦中です。ランプが空くまでお待ちください。");return;
   }
   if(hangarBuggy.monitorRide?.manual){if(!hangarBuggy.monitorAutoReturn())say("副官：船尾ランプの正面まで運転してください。");return;}
   if(!nearBuggy()){say("副官：バギーの近くまでスティックで歩いてください。");return;}
   controller.clearMoveTarget();l.returnRequested=true;enterRide(true);
  }else if(s==="smelt"){
   if(!loadStoryOre(l,actions.resources)){say("隕鉄が1個必要です。");return;}
   next("smelting");
  }else if(s==="bar"){
   const r=w()?.makeBar(STORY_BAR_ID);if(r?.ok)next("machine");else say(r?.message||"鉄丸棒を用意できません。");
  }else if(s==="machine"&&v()?.interior&&latheGoal(v().interior)){
   const r=w()?.mount(STORY_BAR_ID);if(r?.ok){l.barHanded=true;next("cut");}else say(r?.message||"加工機にセットできません。");
  }else if(s==="cut"){
   const m=w()?.machine;if(!m||!prepareStoryTurning(m)){say("丸棒をチャックに取り付けてください。");return;}l.cutStep=0;initialCut=true;next("cutting");
  }else if(s==="part"){
   const shop=w();if(shop?.machine?.individualId===STORY_BAR_ID)renderer.coreShape=shop.machine.previewPart().cadMesh;const r=shop?.take(STORY_BAR_ID);if(r?.ok)next("engineer");else say(r?.message||"加工品を取り出せません。");
  }else if(s==="repair"){
   if(!w()?.consume(STORY_BAR_ID)){say("修理用加工品を機関士に渡してください。");return;}next("repairing");
  }else if(s==="helm"){
   const vv=v();if(!vv?.isNearSeat())return;const r=shipSit();if(r.ok){restoreGuide(vv.interior);next("launch");}else say(r.message);
  }else if(s==="disembark"&&v()?.seated){const r=shipStand();if(!r.ok)say(r.message);
  }else if(s==="launch"){
   const vv=v();if(!vv?.seated)return;vv.setPower(true);const eng=vv.setEngineRunning(true);if(!eng.ok){say(eng.message);return;}
   const r=launchCelestialVoyage();if(r.ok)next("flight");else say(r.message);
  }else if(s==="officer"){
   const r=issueVisitPass(v()?.carrierDocking);if(r.ok){next("cityRide");notify(r.message);}else say(r.message);
  }else if(s==="cityRide"&&!l.portRideStarted){
   if(!portBuggyReady()){say("副官の近くのバギーまで歩いてください。");return;}
   const p=v().carrierDocking.visitor,b=l.portBuggy;carrierPortUI?.close();carrierPortUI?.cancelMove();Object.assign(p,{x:b.x,z:b.z,yaw:b.yaw,pitch:0,monitorRide:true,monitorGuide:null});l.portRideStarted=true;portWaypoint=0;save();
  }else if(s==="delivery"){
   if(!company.value.trim()){say("会社名を入力してください。");return;}
   const r=shipModeling.buggyLedger.stationCity("starway-sign",{name:company.value,body:solarSystem.currentId});
   if(r.ok&&acceptStarway(l,company.value)){carrierGuild.data.starwayContract={company:rescueState(l).company,active:true,signedDay:planet.timeDays,body:solarSystem.currentId};l.deliveryAccepted=true;next("done");notify("スターウェイ社の輸送委託先に採用されました。会社メニューから最初の輸送依頼を確認してください。");}else say(r.message);
  }else if(s==="done"){hiddenDone=true;}
 }
 button.onclick=act;
 q("[data-secondary]").onclick=()=>{if(L().stage==="opening")return giveOrder(1);if(L().stage==="pirateRescue"){rescueState(L()).decision="federal";next("relief");}};
 const company=q("[data-company]");company.addEventListener("input",()=>{draw();});
 const word={reentry:COMMS.reentry[1],crash:COMMS.crash[1],scan:COMMS.scan[1],travel:"副官：採掘地点に向かっています。",collect:"副官：隕鉄を1個集めましょう。私についてきてください。",return:"副官：集まりましたね。バギーまで歩いて戻りましょう。",workshop:"副官：工作スペースへ案内します。私についてきてください。",smelt:"副官：精錬機に隕鉄を1個投入してください。",smelting:"精錬機：隕鉄を溶解・成形中",bar:"副官：鉄の丸棒ができました。",machine:"副官：加工担当のエンジニアに丸棒を渡しましょう。",cut:"加工担当：丸棒を受け取りました。加工します。",cutting:"加工機：エネルギージェネレータの交換コアを切削中",part:"副官：加工品を取り出してください。",engineer:"副官：機関士のところへ行きましょう。",repair:"機関士：その交換コアがあれば発電機を直せます。",repairing:"機関士：部品を交換して、発電機を起動します。",helm:"副官：修理完了。操縦席へ案内します。",launch:"副官：離陸前に全員の準備・着席を確認しましょう。",flight:"副官：大気圏を離脱し、宇宙ステーションへ航行します。",dock:"港湾管制：入港許可。自動誘導中です。",disembark:"副官：入港しました。船を降りましょう。",officer:"管理官：オーウェン氏が会いたいといっています。",cityRide:"副官：港の二人乗りバギーまでついてきてください。",owen:"副官：オーウェン氏の会社まで歩きましょう。",delivery:"オーウェン氏：ようこそ。開拓地への配送任務をお願いできますか。",done:"輸送委託契約締結！ 会社メニューから最初の依頼を確認してください。"};
 function draw(){
  const l=L(),s=l.stage,active=s!=="done",vv=v(),f=!vv?.active&&frame(),d=vv?.carrierDocking,p=d?.visitor;
  root.hidden=Boolean(xrUI?.active)||(!active&&hiddenDone);
  // Leave the story buttons, crew speech and windscreen instruments usable.
  const cinematic=s==="reentry"||s==="crash"||s==="opening"&&["approach","decision","recovery"].includes(l.opening?.phase);
  document.documentElement.toggleAttribute("data-monitor-flight",cinematic&&!xrUI?.active);
  document.documentElement.dataset.monitorTutorial=active?"active":"done";
  const manualDrive=!!hangarBuggy?.monitorRide?.manual&&!vv?.active;
  const driving=p?!!p.monitorRide:!!hangarBuggy?.monitorRide||!!vv?.interior?.buggyMounted;
  document.documentElement.dataset.monitorManualDrive=String(manualDrive);
  document.documentElement.dataset.monitorDriving=String(driving&&!manualDrive);
  document.documentElement.dataset.monitorOnFoot=!driving?(p?"port":vv?.active&&!vv.seated?"ship":!vv?.active?"ground":""):"";
  root.dataset.complete=String(!active);root.dataset.aboard=String(!!vv?.active);
  bearing.hidden=!f;
  if(f){const b=bearingTo(controller.x,controller.z,f.hatchX,f.hatchZ,controller.yaw||0);arrow.style.transform="rotate("+b.relative+"deg)";direction.textContent="船尾 "+b.cardinal+" "+b.degrees+"° · "+Math.round(b.distance)+"m";coords.textContent=surfaceShip.lat.toFixed(5)+"°, "+surfaceShip.lon.toFixed(5)+"°";}
  const guide=p?.monitorGuide??(vv?.active?vv.interior.crew.find(c=>c.id==="navigator"&&c.monitorGuide):squad.get("scout")?.control);
  const walkingStage=s==="opening"?l.opening.phase==="walk":["inspect","board","collect","return","workshop","machine","engineer","helm","disembark","cityRide","owen"].includes(s)&&!driving&&(!vv?.seated||p);
  const g=walkingStage?guideArrow(p??(vv?.active?vv.interior:controller),guide,!!(p||vv?.active)):null;
  q("[data-guide]").hidden=!g;
  if(g){q("[data-guide-arrow]").style.transform="rotate("+g.relative+"deg)";q("[data-guide-distance]").textContent="副官 "+g.distance.toFixed(1)+"m"+(guideWaiting?"・待機中":"")+"　MOVEで追従";}
  q("[data-progress]").textContent=active?"導入任務 "+(STORY_STAGES.indexOf(s)+1)+"/"+(STORY_STAGES.length-1):"導入任務 完了";
  const ready=s==="machine"&&vv?.interior&&latheGoal(vv.interior),oreReady=s==="collect"&&oreNodes().some(n=>miningDistance(controller,n)<=MINING_REACH_M),buggyReady=s==="return"&&!vv?.active&&!driving&&nearBuggy(),helmReady=s==="helm"&&vv?.isNearSeat(),portReady=s==="cityRide"&&!l.portRideStarted&&portBuggyReady();
  const officerReady=p&&d.monitorOfficer&&Math.hypot(p.x-d.monitorOfficer.x,p.z-d.monitorOfficer.z)<2.2;
  const action={crash:l.workElapsed>=11?"機関室へ向かう":null,inspect:l.partShown&&l.workElapsed>=11?"副官と格納庫へ":null,board:vv?.interior&&boardingGoal(vv.interior,hangarBuggy.model.parkedLocation)?"バギーの助手席に乗る":null,help:"助ける",pirateRescue:"負傷者を救助する",invitation:l.stationApproach?"ASTRA-01へ航行中…":"宇宙ステーションへ",collect:actions.active?"採掘中…":oreReady?"隕鉄を採掘":"隕鉄へ歩いて近づく",return:manualDrive?(hangarBuggy.monitorReturnReady()?"自動入庫":"船尾ランプへ運転"):(driving||vv?.active?"帰艦・自動入庫中…":buggyReady?"バギーに乗って運転":"バギーまで歩いてください"),smelt:"隕鉄を1個投入",bar:"鉄の丸棒を入手",machine:ready?"丸棒を加工担当に渡す":"副官について歩いてください",part:"加工品を受け取る",repair:"加工物を機関士に渡す",helm:helmReady?"操縦席に座る":"副官について操縦席へ歩く",launch:vv?.departurePending?(vv.departureReady?"🚀 離陸許可":"点呼・着席 "+vv.departureCount+"/"+vv.interior.crew.length):"📢 出発準備",disembark:vv?.seated?"席を立つ":null,officer:officerReady?"入港証を受け取る":"管理官が近づいています…",cityRide:l.portRideStarted?null:portReady?"二人乗りバギーに同乗":"副官についてバギーまで歩く",delivery:"輸送委託契約を締結する",done:"探索を続ける"}[s];
  const wording=manualDrive?"副官：船の前まで運転してください。MOVEでステアリング、アクセル・ブレーキで走行します。":s==="cityRide"&&l.portRideStarted?"副官：会社まで運転します。":s==="disembark"&&!vv?.seated?"副官：先導します。ハッチまでスティックで歩いてください。":word[s];
  const gliding=s==="reentry"&&l.opening&&vv?.status==="atmosphere";
  const comm=incidentReport(l)??(gliding&&l.skidTime==null?glideLine(l.glideTime||0).slice(1,3):s==="reentry"&&l.opening?["副官",l.skidTime!=null?"船底が接地！ 完全停止まで動かないでください！":vv?.status==="entry"?"降下角が深くなっています。急減速に備えて！":"接地に備えてください！"]:COMMS[s]),speaker=q("[data-speaker]"),battle=q("[data-battle]"),secondary=q("[data-secondary]");
  speaker.hidden=!comm;speaker.textContent=comm?.[0]||"";root.dataset.communication=String(!!comm);
  root.dataset.emergency=String(s==="battle"||s==="reentry");
  company.hidden=s!=="delivery";secondary.hidden=s!=="pirateRescue";secondary.textContent="連邦軍に救助を委ねる";
  battle.hidden=s!=="battle";
  if(s==="opening"){
   const o=l.opening,[,who,line]=dialogue(o);
   root.dataset.emergency=String(blackout(o)||o.phase==="recovery");
   root.dataset.communication="true";speaker.hidden=false;speaker.textContent=who;message.textContent=line;
   secondary.hidden=o.phase!=="decision";secondary.textContent=orders[1];
   button.textContent=o.phase==="stand"?"立ち上がる":o.phase==="walk"&&vv?.isNearSeat()?"操縦席に座る":o.phase==="decision"?orders[0]:"";
   button.hidden=!button.textContent;button.disabled=false;return;
  }
  if(s==="battle"){const r=prepareRescueWave(rescueState(l)),n=Math.max(0,Math.ceil(RESCUE_WAVES[r.wave-1]-r.waveElapsed));battle.textContent=(r.wavePause>0?"WAVE "+r.waveCleared+" 撃退・増援まで "+Math.ceil(r.wavePause)+"秒":"WAVE "+r.wave+"/"+RESCUE_WAVES.length+"　防衛 "+n+"秒")+"　民間船 船体 "+Math.round(r.civilianHull)+"%";}
  const lift=p&&spokeLiftPose(p);const line=s==="dock"&&vv?.carrierDocking?vv.phase:lift?"スターウェイ本社・高速展望エレベーター　"+Math.round(lift.progress*100)+"%":s==="retreat"&&!rescueState(l).threat?"連邦軍：救援に到着しました。敵艦の生存者を捜索します。":comm?.[1]||wording;
  message.textContent=feedback||line+(s==="scan"&&l.workElapsed<10?"　"+Math.floor(l.workElapsed*10)+"%":s==="collect"?" （"+Math.min(l.ore,STORY_ORE_COUNT)+"/"+STORY_ORE_COUNT+"）":s==="smelting"?" "+Math.round(l.workElapsed/6*100)+"%":s==="cutting"?" "+Math.round(l.cutStep/(10+finishSteps)*100)+"%":s==="repairing"?" "+repairPose(l.workElapsed).bolts.filter(b=>b.depth===1).length+"/8 本　"+Math.round(l.workElapsed/repairSeconds*100)+"%":"");
  button.hidden=!action;button.textContent=action||"";
  button.disabled=s==="invitation"&&!!l.stationApproach||s==="delivery"&&!company.value.trim()||s==="collect"&&(!oreReady||!!actions.active)||s==="machine"&&!ready||s==="officer"&&!officerReady||s==="return"&&!(buggyReady||manualDrive&&hangarBuggy.monitorReturnReady())||s==="helm"&&!helmReady||s==="launch"&&vv?.departurePending&&!vv.departureReady||s==="cityRide"&&!portReady;
 }
 return {reset(){document.documentElement.removeAttribute("data-monitor-flight");shade.hidden=true;spoken="";delete document.documentElement.dataset.opening;bound=null;path=null;key="";initialCut=false;combatHidden.clear();},tick(dt){
  if(!renderer||!controller||!planet||!actions||!squad||!hangarBuggy||xrUI?.active)return;
  if(bound!==renderer)setup();if(!L())return;
  const l=L(),vv=v(),s=l.stage;
  if(vv){
   vv.monitorIntro=s!=="done";
   vv.monitorRescuePreview=["distress","federal","civilian","help","warning"].includes(s);
   vv.monitorBelly=!!l.opening&&["opening","reentry"].includes(s);
  }
  renderer.monitorStory=l;
  if(l.skidTime!=null&&!l.scar&&["reentry","crash","inspect","board","outbound","scan","travel","collect","return","workshop"].includes(s))recordSkid(l,vv?.landingSite||surfaceShip);
  inspectionStep(l,vv,surfaceShip,dt);
  if(l.inspection?.done&&feedback.startsWith("整備班が帰艦中"))feedback="";
  if(!vv?.active&&!hangarBuggy.surfaceDriving&&controller.travelMode==="walk"&&controller.altitudeM<=12.01&&controller.moving){const cam=renderer.cameraController;if(cam.mode!=="follow")cam.setMode("follow",controller);cam.config.yawOffset=0;cam.config.distanceM=5.5;cam.config.pitchRad=.22;}
  if(s!=="done"&&vv?.active){const c=combat();if(c){
   if(!combatHidden.has(c))combatHidden.set(c,c.targets);
   if(RESCUE_STAGES.includes(s))rescueContacts(c,vv);
   if(s==="battle"){c.monitorPreview=false;c.targets=rescueState(l).wavePause>0?[]:c.rescueTargets;}
   else if(["distress","federal","civilian","help","warning"].includes(s)){c.targets=c.rescueTargets;c.monitorPreview=true;c.ceasefireUntil=c.elapsed+2;}
   else if(s==="retreat"&&rescueState(l).threat){
    c.targets=(c.rescueTargets||[]).filter(t=>t.hp>0&&!t.surrendered);c.ceasefireUntil=c.elapsed+2;
    for(const t of c.targets){t.position=t.position.map((n,i)=>n+(i===2?dt*1350:0));}
   }else if(c.targets.length)c.targets=[];
  }}
  if(s==="done"){for(const [c,targets] of combatHidden){if(!c.monitorRescue){if(c.encounterOrigin&&targets.length)for(const t of targets)t.position=t.position.map((n,i)=>n+c.encounterOrigin[i]);c.targets=targets;}else c.targets=[];}combatHidden.clear();if(vv?.carrierDocking?.visitor){vv.carrierDocking.visitor.monitorRide=false;vv.carrierDocking.visitor.monitorGuide=null;vv.carrierDocking.visitor.monitorParkedBuggy=l.companyBuggy||null;}}
  else if(s==="opening"&&vv?.active){openingStep(vv,l.opening??=newOpening(),dt);}
  else if(!l.generatorReady&&!["opening","reentry"].includes(s)){setGenerator(false);}
  if(s==="reentry"&&vv?.active){
   if(vv.status==="entry"){vv.throttle=0;vv.gearMode="up";}
   if(vv.monitorBelly&&shipArrivalPreview){
    shipArrivalPreview.emergencyClearance??=buildEmergencyClearance(shipArrivalPreview.terrain,shipArrivalPreview.site);
    applyEmergencyClearance(vv,l,shipArrivalPreview.terrain,shipArrivalPreview.site,shipArrivalPreview.emergencyClearance);
   }
   if(vv.status==="atmosphere"&&l.opening){
    glideStep(vv,l,dt);
    if(shipArrivalPreview)applyEmergencyClearance(vv,l,shipArrivalPreview.terrain,shipArrivalPreview.site,shipArrivalPreview.emergencyClearance);
    recordSkid(l,vv.landingSite);
    const [,,line,id]=glideLine(l.glideTime);
    if(l.skidTime==null&&spoken!==line){
     spoken=line;draw();
     crewVoice?.speak(id,line,{interior:vv.interior,viaRadio:true,interrupt:true});
    }
   }else if(vv.status==="atmosphere"){
    vv.gearMode="down";vv.pitchDeg=0;vv.airSpeed=0;vv.airEast=0;vv.airNorth=0;
    vv.beginVTOL();
   }
   if(vv.status==="vtol"){vv.airAltitude=Math.max(0,vv.airAltitude-dt*Math.min(70,vv.airAltitude*.5)); }
   if(vv.status==="landed"){vv.gearMode="auto";l.generatorReady=false;setGenerator(false);next("crash");}
  }else if(s==="crash"){
   if(!vv?.active){l.stage="scan";l.workElapsed=0;save();}
   else timedStage(l,dt,11);
  }else if(s==="inspect"&&vv?.active){
   const i=vv.interior;i.engineRoomDoorOpen=true;positionEngineer(i,true);
   if(l.partShown)timedStage(l,dt,11);
   else if(leadingCabin("inspect",inspectionGoal,dt)){l.partShown=true;l.workElapsed=0;save();}
  }else if(s==="board"&&vv?.active){
   const i=vv.interior;i.engineRoomDoorOpen=true;
   if(i.buggyMounted&&hangarBuggy.model.drive&&hangarBuggy.monitorDepart(worldGeo(l.start))){restoreGuide(i);next("outbound");}
   else leadingCabin("board",p=>boardingGoal(p,hangarBuggy.model.parkedLocation),dt);
  }else if(s==="outbound"){
   if(vv?.active){
    if(!hangarBuggy.monitorRide)hangarBuggy.monitorDepart(worldGeo(l.start));
   }else next("scan");
  }else if(s==="scan"&&!vv?.active){
   if(!hangarBuggy.monitorRide){
    const p=hangarBuggy.surfaceRenderPose()||worldGeo(l.start);
    hangarBuggy.monitorStartRide(p,worldGeo(l.start));
   }
   const ride=hangarBuggy.monitorRide;
   if(ride&&timedStage(l,dt,13)){
    ride.target=worldGeo(l.mine);ride.arrived=false;ride.outbound=false;next("travel");
   }
  }
  else if(s==="distress"||s==="federal"||s==="civilian"||s==="warning"||s==="owenRadio"){
   if(timedStage(l,dt,s==="warning"?4:7)){
    if(s==="warning"){battleStart();next("battle");}
    else next({distress:"federal",federal:"civilian",civilian:"help",owenRadio:"invitation"}[s]);
   }
  }else if(s==="battle"){battleStep(dt);}
  else if(s==="relief"&&timedStage(l,dt,4)){next("retreat");}
  else if(s==="retreat"&&timedStage(l,dt,5)){
   const c=combat();if(c){c.targets=[];c.locked=[];c.projectiles=[];}next("owenRadio");
  }else if(s==="invitation"&&l.stationApproach&&vv?.seated){
   const target=combat()?.nonHostiles.find(t=>t.id===STORY_PORT);
   if(target){
    const distance=shipContactDistance(target,vv);
    const speed=Math.hypot(vv.routeVelocity.along,vv.routeVelocity.cross,vv.verticalVelocity)*12000;
    if(distance<=3000&&speed<=150){
     const result=requestCarrierDocking(vv,target);
     if(result.ok){l.stationApproach=false;next("dock");notify(result.message);}
    }else if(!vv.autopilot&&distance>3000){vv.selectNavigationTarget(target);vv.setAutopilot(true);}
    if(l.stationApproach)feedback="副官：ASTRA-01へ航行中。残り "+(distance/1000).toFixed(1)+" km";
   }
  }else if(s==="travel"&&!vv?.active){
   if(enterRide()&&hangarBuggy.monitorRide?.arrived&&hangarBuggy.monitorEndRide()){
    renderer.monitorResources=l.stones;renderer.patchKey=null;const a=squad.get("scout");if(a){const c=a.control;c.x=controller.x-1.8;c.z=controller.z+1.8;c.travelMode="walk";c.jumpY=0;c.jumpV=0;c.clearMoveTarget();c.altitudeM=2.5;c.targetAltitude(2.5);const g=c.locationAt(c.x,c.z);c.lat=g.lat;c.lon=g.lon;}next("collect");
   }
  }else if(s==="collect"){
   if(l.ore>=STORY_ORE_COUNT){cancelHarvestOrder("player");controller.clearMoveTarget();renderer.monitorResources=[];renderer.patchKey=null;next("return");}
   else guideGround(oreGuideTarget());
  }else if(s==="return"){
   if(vv?.active&&!vv.interior.buggyMounted&&!hangarBuggy.model.drive){hangarBuggy.monitorCancelRide();next("workshop");}
   else if(!vv?.active&&!hangarBuggy.monitorRide&&l.returning)enterRide(true);
   else if(!vv?.active&&!hangarBuggy.monitorRide)guideGround(buggyGuideTarget());
   if(hangarBuggy.monitorRide)l.returning=true;
  }else if(s==="workshop"){
   if(closeAndEnter(dt)&&leadingCabin("smelter",smelterGoal,dt))next("smelt");
  }else if(s==="smelting"&&timedStage(l,dt,6))next("bar");
  else if(s==="machine")leadingCabin("lathe",latheGoal,dt);
  else if(s==="cut"&&timedStage(l,dt,2)){act();}
  else if(s==="cutting"){
   const m=w()?.machine;
   if(l.cutStep<10){
    if(!initialCut&&m&&prepareStoryTurning(m)){initialCut=true;l.cutStep=0;}
    if(initialCut&&timedStage(l,dt,.65)){
     if(storyTurningStep(m,l.cutStep)){l.cutStep++;l.workElapsed=0;}
     else {initialCut=false;say("工具位置を再確認しています。");}
    }
   }else if(m?.individualId===STORY_BAR_ID&&timedStage(l,dt,.45)){
    if(!m.clamped&&!m.clampStock()){say("加工物の固定を確認してください。");return;}
    if(!finishPass(m,l.cutStep-10)){say("加工機を停止して素材を確認してください。");return;}
    l.cutStep++;l.workElapsed=0;
    if(l.cutStep===10+finishSteps){
     m.clampStock();m.workpieceName="発生器交換コア";w().save();initialCut=false;next("part");
    }
   }
  }else if(s==="engineer"&&vv?.active){
   vv.interior.engineRoomDoorOpen=true;positionEngineer(vv.interior,true);
   if(leadingCabin("engineer",inspectionGoal,dt))next("repair");
  }
  else if(s==="repairing"){
   vv.interior.engineRoomDoorOpen=true;positionEngineer(vv.interior,true);
   const t=l.workElapsed,pose=repairPose(t),h=hangarBuggy?.model?.handling;
   const tech=vv.interior.crew.find(c=>c.id==="engineer");
   if(tech)Object.assign(tech,{x:-1.85-1.62*pose.seat,z:-10.35+1.33*pose.seat,moving:t>3&&t<5,yaw:1.2});
   renderer.coreLift=false;
   if(t<3&&h&&!h.cargo&&!h.hook&&!h.transit&&!h.stopped&&!h.cargoError){
    const u=pose.travel,station=coreStations.lathe;
    renderer.coreLift=h.moveHead(station.x*(1-u),station.z+(-8.15-station.z)*u);
   }
   if(timedStage(l,dt,repairSeconds)){positionEngineer(vv.interior,false);l.generatorReady=true;setGenerator(true);vv.setPower(true);vv.setEngineRunning(true);next("helm");}
  }
  else if(s==="helm"){
   if(vv?.seated){restoreGuide(vv.interior);next("launch");}
   else leadingCabin("helm",helmGoal,dt);
  }else if(s==="launch"&&["ascent","origin-orbit"].includes(vv?.status)){next("flight");}
  else if(s==="flight"||s==="dock"){if(vv?.isCarrierDocked()&&s==="dock")next("disembark");else flightStep(dt);}
  else if(s==="disembark")exitShip(dt);
  else if(s==="officer")officer(dt);
  else if(s==="cityRide"||s==="owen"){
   const visitor=vv?.carrierDocking?.visitor;
   if(visitor?.spokeLift){if(finishSpokeLift(visitor)){save();next("delivery");}}
   else portMove(dt,s==="cityRide");
  }
  if(vv?.carrierDocking?.visitor&&["cityRide","owen","delivery","done"].includes(l.stage))vv.carrierDocking.visitor.monitorOwen=true;
  const report=incidentReport(l);
  if(report&&spoken!==report[1]){
   spoken=report[1];draw();
   const speaker={"副官":"navigator","操縦士":"helmsman","操舵士":"helmsman","通信士":"communications","火器管制官":"companion","整備班":"companion"}[report[0]]||"engineer";
   if(vv?.interior){vv.interior.bridge?.report(speaker,spoken,6);crewVoice?.speak(speaker,spoken,{interior:vv.interior,viaRadio:true,interrupt:true});}
  }
  elapsed+=dt;if(elapsed>=.15){elapsed=0;draw();}
 }};
}
/* Monitor-only title/quick-save controls. The rest of the game uses the same engine. */
if(monitorEdition){
 document.title="UE | Monitor";
 const back=document.querySelector(".site-header .back");
 if(back){back.href="../monitor/";back.textContent="← TITLE";back.classList.add("monitor-title-back");}
 const compact=document.querySelector(".viewport-compact-bar");
 const status=document.createElement("div");status.id="monitor-status";status.setAttribute("role","status");
 document.querySelector(".canvas-wrap")?.append(status);
 let statusTimer=0;
 function monitorMessage(message){
  status.textContent=message;clearTimeout(statusTimer);
  statusTimer=setTimeout(()=>{status.textContent="";},3000);
 }
 function monitorSave(show=false){
  if(!renderer||!planet||!simWorld||!voyageUI)return false;
  const result=saveCelestialVoyage();
  if(show||!result.ok)monitorMessage(result.ok?"保存しました":result.message);
  return result.ok;
 }
 function monitorReturn(event){
  event?.preventDefault();
  if(!monitorSave(false)&&!confirm("保存できませんでした。保存せずタイトルに戻りますか？"))return;
  location.assign("../monitor/");
 }
 const saveButton=document.createElement("button");saveButton.type="button";saveButton.textContent="💾 保存";
 const titleButton=document.createElement("button");titleButton.type="button";titleButton.textContent="TITLE";
 saveButton.addEventListener("click",()=>monitorSave(true));
 titleButton.addEventListener("click",monitorReturn);
 back?.addEventListener("click",monitorReturn);
 compact?.append(saveButton,titleButton);
 if(!monitorInitialSave&&renderer){
  const result=visitSettlement(destinationById("pioneer"));
  if(!result.ok)log(result.message);
 }
 monitorRuntime=installMonitorLesson(monitorMessage,()=>monitorSave());
 monitorRuntime.tick(.21);
 setCssImmersive(true);syncFullscreenButton();
 if(monitorSave()){
  const url=new URL(location.href);url.searchParams.set("start","load");
  history.replaceState(history.state,"",url);
 }
 setInterval(()=>{if(!document.hidden)monitorSave();},30000);
 window.addEventListener("pagehide",()=>monitorSave());
}
