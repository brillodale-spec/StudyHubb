// Keep the existing drawing, selection and image operations in the same document.
function organizeEditor(){
 const panel=document.getElementById('notesEditorPanel');
 const get=selector=>panel.querySelector(selector);
 const header=get('.note-editor-top'),file=get('.note-top-actions'),format=get('#noteFormatToolbar');
 const image=document.createElement('div');
 image.className='note-toolbar';
 const paper=get('#notePaperToolbar'),draw=get('#noteDrawingToolbar'),meta=get('#noteMetaFields');
 const tabs=document.createElement('div');
 tabs.className='editor-tabs';
 header.after(tabs,image,file);
 header.append(get('#noteSaveStatus'));
 get('#notePaperToggle').remove();get('#noteHandToggle').remove();
 for(const el of [...format.children]){
  if(/image/i.test(el.getAttribute('onclick')||'')){
   el.textContent=el.textContent.replace(/^[^A-Za-z]+/,'');
   image.append(el);
  }
 }
 const names=['Save','New note','Full screen','Exit full screen','Export','Backup','Delete note'];
 [...file.querySelectorAll('button')].forEach((btn,i)=>{btn.textContent=names[i]});
 file.lastElementChild.onclick=()=>{
  const remove=()=>{
   const items=notesCache.filter(n=>n.id!==activeNoteId);
   if(!hubStore('studyHubNotes',items))return;
   clearTimeout(noteHistoryTimer);delete get('#noteContent').dataset.dirty;
   notesCache=items;activeNoteId=null;hubGo('notes');
  };
  if(document.fullscreenElement)document.exitFullscreen();
  ask('Delete note?','This will remove the note and its handwriting from this device.','Delete',remove);
 };
 get('#noteAllToolsToggle').remove();
 get('#noteFolder').setAttribute('aria-label','Folder');
 get('#noteTags').setAttribute('aria-label','Tags');
 get('#noteContent').setAttribute('aria-label','Note content');
 const modes=[['Write',[format]],['Draw',[draw]],['Images',[image]],['Paper',[paper]],['More',[file,meta,get('.note-toolbar-size')]]];
 function select(name){
  const active=tabs.dataset.active===name?'':name;
  tabs.dataset.active=active;
  modes.forEach(([key,groups],i)=>{
   tabs.children[i].setAttribute('aria-pressed',String(active===key));
   groups.forEach(group=>{group.classList.toggle('editor-tools',active===key);group.classList.toggle('editor-hidden',active!==key)});
  });
  if(noteDrawing!==(active==='Draw'))toggleNoteDraw();
 }
 for(const [name] of modes){
  const btn=document.createElement('button');btn.textContent=name;
  btn.onpointerdown=e=>{e.preventDefault();noteRememberSelection()};
  btn.onclick=()=>select(name);tabs.append(btn);
 }
 select('Write');
}
function localProfile(){
 const rows=hubRead('studyhub_solo_match_history_v1',[]);
 const games={quiz:'Quiz',cw:'Connecting Words',wl:'Word Ladder',ttt:'Tic-Tac-Toe',minus1:'Minus One',simon:'Simon Says',pant:'P.A.N.T.',draw_guess:'Draw and Guess',code_breaker:'Code Breaker'};
 return heading('My profile',link('settings',icon('settings')+'Settings','btn'))+`<section class="panel">
 <div class="identity profile-id">${avatar()}<div><h2>${esc(profile.username)}</h2><p>Level ${getLevel()} · ${getRank().name} · ${profile.xp} XP</p></div></div>
 <div class="actions">${action('customize',icon('pencil',16)+'Edit profile') }${link('progress','Achievements '+icon('arrow-right',16))}</div>
 <hr><div class="row setting"><div><h3>Local workspace</h3><p>Sign in to play online and get a public player ID.</p></div>${link('login','Sign in','btn primary')}</div></section>
 <div class="row subhead"><h2>Recent solo activity</h2>${link('games','Game Center '+icon('arrow-right',16))}</div>
 <div class="panel list">${rows.slice(0,20).map(r=>`<div class="row setting"><strong>${esc(games[r.game]||r.game)}</strong><span>${esc(r.score??'')} · ${displayDate(r.playedAt)}</span></div>`).join('')||emptyState('gamepad-2','Finish a quiz or a solo game to see it here.')}</div>`;
}
handlers.customize=()=>modal('Edit profile',`<label>Display name<input name="username" required autofocus maxlength="24" value="${esc(profile.username)}"></label>
<label>Profile picture<input type="file" accept="image/*" name="picture"></label>${profile.avatar?'<label class="inline"><input type="checkbox" name="remove">Use the default avatar</label>':''}${submit('Save profile')}`,'customize');
forms.customize=async({username,picture,remove})=>{
 if(!username.trim())return invalid('Enter a display name.');
 const next={...profile,username:username.trim()};
 if(remove)next.avatar='';
 else if(picture.size){
  if(picture.size>5000000||!picture.type.startsWith('image/'))return invalid('Choose an image smaller than 5 MB.');
  try{
   const img=await createImageBitmap(picture),canvas=document.createElement('canvas');
   canvas.height=canvas.width=220;
   const edge=Math.min(img.width,img.height);
   canvas.getContext('2d').drawImage(img,(img.width-edge)/2,(img.height-edge)/2,edge,edge,0,0,220,220);
   next.avatar=canvas.toDataURL('image/jpeg',.82);img.close();
  }catch{return invalid('Could not open that image.')}
 }
 if(!hubStore('studyHubProfile',next))return invalid('Free up browser storage before saving.');
 profile=next;renderHub();hubNotify('Profile saved');
};

