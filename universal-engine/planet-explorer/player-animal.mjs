// Stable IDs travel in the existing model field on both internet and LAN.
export const animals=[
 ["animal:bear","こぐま"],["animal:hare","うさぎ"],["animal:cat","そらねこ"],
 ["animal:pup","いぬ"],["animal:lilac","すみれぐま"],["animal:ginger","ちゃねこ"]
];
export const animalStyle=model=>animals.findIndex(([id])=>id===model);
export function playerLook(renderer){
 const animal=renderer.playerAnimal;
 if(animalStyle(animal)>=0)return {model:animal,outfit:"crew"};
 const {model,outfit}=renderer.avatarV10.player;
 return {model,outfit:outfit||"work"};
}

export function installPlayerAnimals(getRenderer,getHuman){
 const style=document.getElementById("avatar-style");
 const group=document.createElement("optgroup");
 group.label="どうぶつ";
 for(const [id,label] of animals)group.append(new Option(label,id));
 style.append(group);
 const panel=document.getElementById("player-animals");
 const grid=document.getElementById("animal-options");
 const triggers=document.querySelectorAll("[data-player-animal]");
 const key="ue.player.animal.v1";
 let selected="";
 try{selected=localStorage.getItem(key)||"";}catch{}
 const sync=()=>{
  const index=animalStyle(selected);
  if(index<0)selected="";
  const renderer=getRenderer();
  if(renderer)renderer.playerAnimal=selected;
  style.value=selected||getHuman();
  for(const button of grid.children)button.setAttribute("aria-pressed",String(button.dataset.model===selected));
  for(const trigger of triggers){
   if(trigger.id==="solo-animals")continue;
   trigger.textContent="自分の姿："+(animals[index]?.[1]||"人間");
  }
 };
 const select=id=>{
  selected=animalStyle(id)<0?"":id;
  try{localStorage.setItem(key,selected);}catch{}
  sync();
 };
 for(const [index,[id,name]] of [...animals,["","人間に戻す"]].entries()){
  const button=document.createElement("button");
  button.type="button";button.dataset.model=id;
  if(id){
   const portrait=document.createElement("span");
   portrait.style.backgroundPosition=(index*20)+"% center";
   button.append(portrait);
  }
  button.append(name);
  button.onclick=()=>{
   select(id);
   panel.close();
  };
  grid.append(button);
 }
 sync();
 for(const trigger of triggers)trigger.addEventListener("click",()=>{
  panel.showModal();
  grid.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
 });
 for(const event of ["keydown","keyup"])panel.addEventListener(event,e=>e.stopPropagation());
 return {select,sync};
}
