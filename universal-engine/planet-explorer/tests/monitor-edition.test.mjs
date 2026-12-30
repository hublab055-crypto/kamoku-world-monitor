import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const code=readFileSync(new URL("../../monitor/storage.js",import.meta.url),"utf8");
function nativeStorage(initial={}){
 const data=new Map(Object.entries(initial));
 return {get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(String(k))??null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear()};
}
function setup(search=""){
 const localStorage=nativeStorage({"universal-engine:explorer:v0.7i":"FULL","other":"leave"});
 const sessionStorage=nativeStorage({mode:"full"});
 const window={localStorage,sessionStorage,location:{search,replace(){throw Error("unexpected redirect")}},document:{documentElement:{dataset:{}}}};
 vm.runInNewContext(code,{window,URLSearchParams,console});
 return {window,localStorage,sessionStorage,api:window.ueMonitor};
}
test("full edition retains original Storage objects and values",()=>{
 const {window,localStorage,sessionStorage,api}=setup();
 assert.equal(window.localStorage,localStorage);assert.equal(window.sessionStorage,sessionStorage);
 assert.equal(api.active,false);assert.equal(window.localStorage.getItem(api.SAVE_KEY),"FULL");
});
test("monitor isolates all key access, enumeration and clear",()=>{
 const {window,localStorage,sessionStorage,api}=setup("?edition=monitor&start=new");
 assert.equal(api.ready,true);assert.equal(window.localStorage.getItem(api.SAVE_KEY),null);
 window.localStorage.setItem(api.SAVE_KEY,"MONITOR");window.localStorage.foo="value";
 window.sessionStorage.mode="lite";
 assert.equal(localStorage.getItem(api.SAVE_KEY),"FULL");
 assert.equal(sessionStorage.getItem("mode"),"full");
 assert.equal(window.localStorage.length,2);assert.equal(window.localStorage.foo,"value");
 assert.deepEqual(Object.keys(window.localStorage).sort(),[api.SAVE_KEY,"foo"].sort());
 window.localStorage.clear();window.sessionStorage.clear();
 assert.equal(localStorage.getItem(api.SAVE_KEY),"FULL");assert.equal(localStorage.getItem("other"),"leave");
 assert.equal(sessionStorage.getItem("mode"),"full");assert.equal(window.localStorage.length,0);
});
test("launcher can read only valid monitor saves",()=>{
 const {api,localStorage}=setup();
 const store=api.scope(localStorage);
 assert.equal(api.readSave(store),null);
 const save={format:"ue/explorer-demo",version:1,planet:{},explorer:{},universe:{}};
 store.setItem(api.SAVE_KEY,JSON.stringify(save));
 assert.equal(api.readSave(store).format,save.format);
 store.setItem(api.SAVE_KEY,"{broken");assert.equal(api.readSave(store),null);
});
