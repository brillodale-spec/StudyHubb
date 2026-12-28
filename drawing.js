// History is scoped to one artist's stroke array. A clear is a single reversible edit.
const drawingHistories=new WeakMap();
function attachDrawing(canvas,lines,paint,rpc){
 const clear=canvas.closest('#app').querySelector('button[onclick*="ClearCanvas"]');
 if(!clear)return;
 let state=drawingHistories.get(lines);
 if(!state){
  state={undo:lines.map(()=>1),redo:[],queue:Promise.resolve()};
  drawingHistories.set(lines,state);
 }
 const make=(label,fn)=>{
  const button=document.createElement('button');
  button.className='secondary';button.textContent=label;button.onclick=fn;
  clear.before(button);return button;
 };
 const undo=make('↶ Undo',()=>{
  const count=state.undo.pop();
  if(count<0){lines.push(...state.cleared.pop());state.redo.push(count)}
  else if(count)state.redo.push(lines.splice(-count));
  changed();
 });
 const redo=make('↷ Redo',()=>{
  const strokes=state.redo.pop();
  if(typeof strokes==="number"){state.cleared.push(lines.splice(0));state.undo.push(strokes)}else if(strokes){lines.push(...strokes);state.undo.push(strokes.length)}
  changed();
 });
 clear.onclick=()=>{
  if(!lines.length)return;
  state.undo.push(-lines.length);
  state.cleared??=[];
  state.cleared.push(lines.splice(0));
  state.redo=[];changed();
 };
 function update(){
  undo.disabled=!state.undo.length;redo.disabled=!state.redo.length;clear.disabled=!lines.length;
 }
 function changed(){
  paint();update();
  if(!rpc)return;
  const snapshot=structuredClone(lines);
  const room=canvas.id==='shPartyCanvas'?shPrivateRoomId:shArcadeRoomCode;
  state.queue=state.queue.then(()=>{
   if(room===(canvas.id==='shPartyCanvas'?shPrivateRoomId:shArcadeRoomCode))
    return rpc({type:'draw_save_strokes',strokes:snapshot});
  }).catch(()=>hubNotify('Drawing sync failed. Check your connection.'));
 }
 const down=canvas.onpointerdown,finish=canvas.onpointerup;
 let pointer=null;
 canvas.onpointerdown=e=>{
  if(pointer!==null)return;
  pointer=e.pointerId;down(e);state.redo=[];
  undo.disabled=redo.disabled=clear.disabled=true;
 };
 const move=canvas.onpointermove;
 canvas.onpointermove=e=>{if(pointer===e.pointerId)move(e)};
 canvas.onpointerup=canvas.onpointercancel=e=>{
  if(pointer!==e.pointerId)return;
  pointer=null;finish(e);state.undo.push(1);changed();
 };
 update();
}

