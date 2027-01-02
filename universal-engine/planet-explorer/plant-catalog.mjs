/** Original procedural flora. Dimensions are metres at mature scale. No external assets. */
import {bodyById,STAR_SYSTEMS} from "./solar-system.mjs";
const p=(name,form,height,width,leaf,bark=[.35,.22,.13],extra={})=>Object.freeze({name,form,height,width,leaf,bark,...extra});
export const PLANTS=Object.freeze({
 pine:p("マツ","conifer",6.5,1.5,[.15,.36,.22]),
 broadleaf:p("常緑広葉樹","round",6,1.9,[.25,.54,.22]),
 flowering:p("桃花樹","round",5.4,1.8,[.74,.36,.51]),
 "maple-red":p("赤葉カエデ","round",5.7,1.9,[.80,.19,.13]),
 "maple-orange":p("橙葉カエデ","round",5.7,1.9,[.88,.44,.13]),
 "oak-yellow":p("黄葉ナラ","round",6.1,1.95,[.76,.65,.19]),
 birch:p("シラカバ","round",6.0,1.55,[.40,.63,.29],[.82,.82,.72]),
 shrub:p("低木","shrub",1.5,1.0,[.27,.56,.23]),
 "large-oak":p("大樹","round",9.2,2.9,[.24,.49,.19]),
 apple:p("リンゴの木","round",5.7,2,[.24,.56,.22],undefined,{fruit:[.91,.16,.12],crop:"apple",regrow:12}),
 pear:p("月梨の木","round",6.4,1.65,[.39,.65,.29],undefined,{fruit:[.86,.79,.23],regrow:9}),
 amberfruit:p("琥珀果樹","round",7.0,2.1,[.19,.55,.49],undefined,{fruit:[1,.57,.12],regrow:10}),
 violetwood:p("紫冠樹","round",7.3,2.4,[.51,.24,.69],[.28,.18,.31]),
 moonwillow:p("月光ヤナギ","willow",8.5,2.5,[.44,.72,.61]),
 cloudcedar:p("雲冠杉","conifer",9.0,1.9,[.30,.62,.57]),
 bluefan:p("藍扇樹","fan",6.4,2.3,[.14,.52,.85],[.26,.30,.36],{fruit:[1,.77,.22],regrow:8}),
 "spiral-palm":p("螺旋ヤシ","fan",8.5,2.6,[.22,.61,.31]),
 "giant-fern":p("巨大シダ","fern",2.5,1.7,[.24,.64,.28],undefined,{soft:true}),
 reed:p("水辺のアシ","reed",1.8,.55,[.43,.59,.25],undefined,{soft:true}),
 cactus:p("星形サボテン","cactus",3.8,.85,[.28,.60,.40],undefined,{soft:true}),
 agave:p("リュウゼツラン","fern",1.0,1.15,[.29,.59,.52],undefined,{soft:true}),
 moss:p("星苔","shrub",.45,.58,[.37,.70,.31],undefined,{soft:true}),
 bluebell:p("青鈴草","flower",.85,.5,[.24,.43,.88],undefined,{soft:true}),
 sunbloom:p("陽光花","flower",1.25,.6,[1,.69,.13],undefined,{soft:true}),
 crystalflower:p("結晶花","flower",1.45,.62,[.55,.78,.94],undefined,{soft:true}),
 "lantern-tree":p("灯籠樹","willow",7.4,2.3,[.19,.52,.68],[.22,.24,.32],{fruit:[.84,.95,.36],regrow:11}),
 "giant-mushroom":p("傘茸","fungus",3.2,1.5,[.67,.27,.49],[.65,.50,.39],{soft:true}),
 "shelf-fungus":p("段茸","fungus",1.1,.75,[.83,.48,.23],[.61,.42,.27],{soft:true}),
 icepine:p("氷葉杉","conifer",5.9,1.35,[.41,.70,.75]),
 mangrove:p("潮根樹","willow",5.2,1.7,[.29,.57,.34])
});
export const PLANT_IDS=Object.freeze(Object.keys(PLANTS));
export const plantSpec=type=>Object.hasOwn(PLANTS,type)?PLANTS[type]:null;
// Custom Planet instances default to Earth-like conditions. Catalog bodies
// require a temperate landable surface with appreciable atmospheric pressure.
export function planetHasFlora(id){
 if(!id||STAR_SYSTEMS.some(star=>star.id===id))return false;
 const body=bodyById(id);
 return !body||Boolean(body.landable&&body.pressure>=.3&&body.temperatureC>=-15&&body.temperatureC<=50);
}
const ground={
 forest:["apple","pear","moonwillow","giant-fern","giant-mushroom","shelf-fungus","cloudcedar","moss","bluebell"],
 plains:["sunbloom","bluebell","apple","agave","pear","shrub"],
 coast:["mangrove","reed","spiral-palm","agave","sunbloom"],
 mountain:["icepine","cloudcedar","moss","crystalflower","agave"],
 highland:["icepine","cloudcedar","moss","giant-fern","crystalflower"],
 valley:["moonwillow","reed","giant-fern","pear"],
 wetland:["reed","moonwillow","reed","giant-fern","moss","bluebell","shrub"],
 steppe:["agave","sunbloom","shrub","agave","bluebell","pine","shrub","apple","oak-yellow","large-oak"],
 tundra:["moss","crystalflower","moss","shrub"],
 alpine:["icepine","cloudcedar","moss","crystalflower","icepine"],
 meadow:["sunbloom","bluebell","apple","pear","shrub","flowering"],
 desert:["cactus","agave","sunbloom"]
};
const alien=["amberfruit","violetwood","bluefan","lantern-tree","crystalflower","giant-mushroom","cloudcedar"];
/** An unspecified habitat keeps the catalog usable for editors and gardens.
 * Extreme climates must never inherit the generic deciduous fallback. */
export function choosePlant(biome,planetId,roll,variant,habitat){
 const id=habitat?.id||biome.category;
 const list=planetId==="aster-vale"||planetId==="lyra-haven"?alien:(ground[id]||ground.forest);
 if(roll>=.58&&(!habitat||id==="forest"))return null;
 return list[Math.min(list.length-1,Math.floor(Math.max(0,variant)*list.length))];
}
export function growthScale(day,phase){
 const age=Math.max(0,Number(day)||0)+Math.max(0,Math.min(1,phase||0))*20;
 return .55+.45*Math.min(1,age/20);
}
export function fruitStage(type,day,pickedAt){
 const spec=plantSpec(type);
 if(!spec?.fruit)return "none";
 if(!Number.isFinite(pickedAt))return "ripe";
 const age=Math.max(0,(Number(day)||0)-pickedAt);
 return age>=spec.regrow?"ripe":age>=spec.regrow*.5?"growing":age>=spec.regrow*.25?"flower":"rest";
}
export const plantLod=(distance,quality=0)=>distance<(quality===2?28:60)?"near":distance<(quality===2?75:135)?"mid":"far";
