// Ski games share a preference on the same host. Keep physical pad remaps intact.
const skiProfile=(()=>{
 const key='snowworld.ski.torsten.1',toggle=document.getElementById('torsten');
 const labels=Array.from(document.querySelectorAll('[data-torsten]'),el=>[el,el.textContent]);
 function refresh(){
  for(const [el,normal] of labels)el.textContent=toggle.checked?el.dataset.torsten:normal;
 }
 function restore(){
  try{toggle.checked=localStorage.getItem(key)==='on'}catch{}
  refresh();
 }
 toggle.addEventListener('change',()=>{
  try{localStorage.setItem(key,toggle.checked?'on':'off')}catch{}
  refresh();
 });
 restore();
 return {
  get classic(){return toggle.checked},
  get sharp(){return toggle.checked?0:2},
  get jump(){return toggle.checked?4:0},
  get stop(){return toggle.checked?2:4}
 };
})();
