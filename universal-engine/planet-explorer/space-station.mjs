// One canonical orbital hub in the shared encounter frame. ASTRA-02/03 are retired.
export const STATION_ID="orbital-station";
export const STATION_NAME="軌道ステーション ASTRA-01";
export const STATION_OCCUPIED=Object.freeze(["D-02","D-05"]);
const station=(id,name,shape,bearing,pitch,distance,occupiedBerths)=>Object.freeze({
 id,name,shape,type:"station",faction:"friendly",bearing,pitch,distance,phase:0,hull:"station",occupiedBerths:Object.freeze(occupiedBerths)
});
export const STATION_CONTACT=station(STATION_ID,STATION_NAME+"（球形）","sphere",42,9,24000,STATION_OCCUPIED);
export const STATION_CONTACTS=Object.freeze([STATION_CONTACT]);
export const canonicalStationId=id=>["orbital-station-pyramid","orbital-station-polyhedron"].includes(id)?STATION_ID:id;
export const stationById=id=>STATION_CONTACTS.find(s=>s.id===id);
export const isStationPort=id=>!!stationById(id);
export const stationHasShipyard=id=>id===STATION_ID;
export const isDockPort=id=>id==="fleet-carrier"||isStationPort(id);
export const dockPortId=d=>isStationPort(canonicalStationId(d?.portId))?STATION_ID:"fleet-carrier";
export const dockPortName=id=>stationById(id)?.name||"連邦空母";
export const stationOccupied=id=>stationById(id)?.occupiedBerths||[];
