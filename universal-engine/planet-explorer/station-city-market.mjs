import {restorePlayerCompanies,applyPlayerCompanyAction,advancePlayerCompanies} from "./player-enterprises.mjs?v=20261229-player-company";
import {restoreEnterpriseEconomy,advanceEnterpriseEconomy,recordEnterpriseSale,INVESTOR_ID,investorDialogue} from "./station-enterprises.mjs?v=20261229-enterprise";
import {CITY_NPCS,CITY_TOPICS,cityReply} from "./station-city.mjs?v=20261229-enterprise";
export const CITY_GOODS=Object.freeze({
 water:{name:"飲料水",shop:"market",price:35,stock:50,consumable:true},
 fruit:{name:"水耕栽培フルーツ",shop:"market",price:85,stock:30,consumable:true},
 meal:{name:"宇宙食セット",shop:"market",price:160,stock:40,consumable:true},
 coffee:{name:"コーヒー",shop:"cafe",price:70,stock:50,consumable:true},
 sandwich:{name:"サンドイッチ",shop:"cafe",price:130,stock:30,consumable:true},
 tea:{name:"ハーブティー",shop:"cafe",price:60,stock:50,consumable:true},
 notebook:{name:"航海ノート",shop:"book",price:120,stock:24},
 book:{name:"軌道都市の歴史",shop:"book",price:260,stock:18},
 souvenir:{name:"ASTRA-01 記念模型",shop:"book",price:480,stock:12},
 bread:{name:"焼きたてパン",shop:"bakery",price:95,stock:40,consumable:true},
 croissant:{name:"クロワッサン",shop:"bakery",price:140,stock:30,consumable:true},
 planter:{name:"小型水耕栽培ポット",shop:"garden-shop",price:1800,stock:12},
 seeds:{name:"野菜の種セット",shop:"garden-shop",price:200,stock:30},
 circuit:{name:"交換用電子基板",shop:"electronics",price:4800,stock:16},
 sensor:{name:"汎用センサーモジュール",shop:"electronics",price:3500,stock:18},
 stew:{name:"宇宙野菜シチュー",shop:"diner",price:320,stock:36,consumable:true},
 dinner:{name:"セレス定食",shop:"diner",price:550,stock:30,consumable:true}
});
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
export function restoreCityMarket(raw){
 const city={stock:{},owned:{},social:{},enterprise:restoreEnterpriseEconomy(raw?.enterprise),playerCompanies:restorePlayerCompanies(raw?.playerCompanies)};
 for(const [id,v] of Object.entries(CITY_GOODS)){
  city.stock[id]=integer(raw?.stock?.[id],0,10000)?raw.stock[id]:v.stock;
  city.owned[id]=integer(raw?.owned?.[id],0,10000)?raw.owned[id]:0;
 }
 for(const n of CITY_NPCS){const count=raw?.social?.[n.id];if(integer(count,0,10000)&&count)city.social[n.id]=count;}
 return city;
}
const no=message=>({ok:false,message});
export function stationCityAction(market,action,args={},persist=()=>{}){
 if(!market)return no("ウォレットに接続できません");
 const previous=market.stationCity,balance=market.balance,next=restoreCityMarket(previous);
 let price=0,message="";
 try{
  if(action==="enterprise-period"){
   if(!advanceEnterpriseEconomy(next.enterprise,next.stock,CITY_GOODS))throw Error("経済周期の上限");
   advancePlayerCompanies(next.playerCompanies,next.enterprise,market,next.enterprise.period);
   message="企業決算・経営判断を更新しました";
  }else if(typeof action==="string"&&action.startsWith("player-company-")){
   message=applyPlayerCompanyAction(next.playerCompanies,next.enterprise,market,action,args);
  }else if(action==="chat"){
   if(!CITY_NPCS.some(n=>n.id===args.npc)||!(Object.hasOwn(CITY_TOPICS,args.topic)||(args.npc===INVESTOR_ID&&["investment","management"].includes(args.topic))))throw Error("会話相手・話題を確認してください");
   const count=next.social[args.npc]||0,reply=(args.npc===INVESTOR_ID?investorDialogue(next.enterprise,args.topic):null)||cityReply(args.npc,args.topic,count);
   next.social[args.npc]=Math.min(10000,count+1);message=reply;
   if(args.npc===INVESTOR_ID&&args.topic==="investment"){
    const yours=next.playerCompanies.companies.filter(c=>c.investorShares>0);
    if(yours.length)message+=" あなたの会社にも"+yours.length+"社出資しています。長期の成長を一緒に考えましょう。";
   }
  }else{
   const id=args.id;if(!Object.hasOwn(CITY_GOODS,id))throw Error("商品を選択してください");
   const good=CITY_GOODS[id],qty=args.quantity??1;if(!integer(qty,1,20))throw Error("数量を確認してください");
   if(action==="buy"){
    if(args.shop!==good.shop)throw Error("取扱店舗が異なります");
    price=good.price*qty;if(!integer(balance,0,1000000000)||balance<price)throw Error("UC残高不足");
    if(next.stock[id]<qty||next.owned[id]+qty>10000)throw Error("店頭在庫または所持上限を確認してください");
    if(!recordEnterpriseSale(next.enterprise,good.shop,price))throw Error("企業台帳の取引上限");
    next.stock[id]-=qty;next.owned[id]+=qty;market.balance-=price;
    message=good.name+" × "+qty+" 購入（"+price+" UC）";
   }else if(action==="consume"){
    if(!good.consumable||next.owned[id]<qty)throw Error("使用できる所持品がありません");
    next.owned[id]-=qty;message=good.name+"を"+(id==="water"||id==="coffee"||id==="tea"?"飲みました":"食べました");
   }else throw Error("取引方式不正");
  }
  market.stationCity=next;persist();return {ok:true,changed:true,message,price};
 }catch(e){market.stationCity=previous;market.balance=balance;return no(e.message);}
}
