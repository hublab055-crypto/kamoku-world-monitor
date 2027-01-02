import test from "node:test";
import assert from "node:assert/strict";
import {setOnlineInvite} from "../multiplayer.mjs";

test("room QR preserves the fragment, clears on exit and keeps link on encoder failure",t=>{
 const nodes={"crew-link":{},"crew-invite":{},"crew-qr-error":{},"crew-qr":{
  replaceChildren(){this.value=null;},removeAttribute(name){delete this[name];}
 }};
 globalThis.document={getElementById:id=>nodes[id]};
 globalThis.window={QRCode:class{
  static CorrectLevel={M:0};
  constructor(root,{text}){root.title=root.value=text;}
 }};
 t.after(()=>{delete globalThis.document;delete globalThis.window;});
 const url="https://example.org/?v=crew6#party="+"a".repeat(32)+"."+"b".repeat(32);
 setOnlineInvite(url);
 assert.equal(nodes["crew-qr"].value,url);
 assert.equal(nodes["crew-qr"].title,undefined);
 assert.equal(nodes["crew-invite"].hidden,false);
 setOnlineInvite("");
 assert.equal(nodes["crew-qr"].value,null);
 assert.equal(nodes["crew-link"].value,"");
 assert.equal(nodes["crew-invite"].hidden,true);
 delete window.QRCode;
 setOnlineInvite(url);
 assert.equal(nodes["crew-link"].value,url);
 assert.equal(nodes["crew-qr-error"].hidden,false);
});
