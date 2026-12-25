// Local orbital port. Coordinates and flight control use the same encounter
// metres as the existing carrier, but the station is a separate contact.
export const STATION_ID="orbital-station";
export const STATION_NAME="軌道ステーション ASTRA-01";
export const STATION_OCCUPIED=Object.freeze(["D-02","D-05"]);
export const STATION_CONTACT=Object.freeze({id:STATION_ID,name:STATION_NAME,type:"station",faction:"friendly",bearing:42,pitch:9,distance:1900,phase:0,hull:"station",occupiedBerths:STATION_OCCUPIED});
export const isDockPort=id=>id==="fleet-carrier"||id===STATION_ID;
export const dockPortId=d=>d?.portId===STATION_ID?STATION_ID:"fleet-carrier";
export const dockPortName=id=>id===STATION_ID?STATION_NAME:"連邦空母";
