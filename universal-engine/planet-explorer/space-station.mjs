// Independent orbital ports in the common encounter frame. Existing saves keep ASTRA-01's id.
export const STATION_ID="orbital-station";
export const STATION_NAME="軌道ステーション ASTRA-01";
export const STATION_OCCUPIED=Object.freeze(["D-02","D-05"]);
const station=(id,name,shape,bearing,pitch,distance,occupiedBerths)=>Object.freeze({
 id,name,shape,type:"station",faction:"friendly",bearing,pitch,distance,phase:0,hull:"station",occupiedBerths:Object.freeze(occupiedBerths)
});
export const STATION_CONTACT=station(STATION_ID,STATION_NAME+"（球形）","sphere",42,9,1900,STATION_OCCUPIED);
export const STATION_CONTACTS=Object.freeze([
 STATION_CONTACT,
 station("orbital-station-pyramid","軌道ステーション ASTRA-02（三角錐）","pyramid",-104,16,2900,["D-01","D-04"]),
 station("orbital-station-polyhedron","軌道ステーション ASTRA-03（多面体）","polyhedron",116,-12,3200,["D-03","D-06"])
]);
export const stationById=id=>STATION_CONTACTS.find(s=>s.id===id);
export const isStationPort=id=>!!stationById(id);
export const stationHasShipyard=id=>id===STATION_ID;
export const isDockPort=id=>id==="fleet-carrier"||isStationPort(id);
export const dockPortId=d=>isStationPort(d?.portId)?d.portId:"fleet-carrier";
export const dockPortName=id=>stationById(id)?.name||"連邦空母";
export const stationOccupied=id=>stationById(id)?.occupiedBerths||[];
