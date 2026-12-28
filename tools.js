// Timer deadlines are stored as timestamps so inactive tabs don't lose seconds.
let focus=hubRead('studyHub_timer_v2',{minutes:25,remaining:1500,ends:0});
const secondsLeft=()=>focus.ends?Math.max(0,Math.ceil((focus.ends-Date.now())/1000)):focus.remaining;
const timeLeft=()=>[Math.floor(secondsLeft()/60),secondsLeft()%60].map(v=>String(v).padStart(2,'0')).join(':');
const saveTimer=()=>hubStore('studyHub_timer_v2',focus);
function timerCard(){
 return `<section class="widget timer-box">
 <div class="row"><h2>${icon('timer',20)} Focus timer</h2>${ib('timerOptions','settings-2','Timer settings')}</div>
 <div class="time">${art(6,72)}<strong id="time">${timeLeft()}</strong></div>
 <div class="actions">${action('toggleTimer','Start','btn primary','id="toggleTimer"')}${ib('resetTimer','rotate-ccw','Reset timer','reset')}</div></section>`;
}
function updateTimer(){
 if(focus.ends&&secondsLeft()===0){
  focus.ends=0;focus.remaining=focus.minutes*60;
  saveTimer();recordStudy('minutes',focus.minutes);completeIntro('focus');
  hubNotify('Focus session complete! Take a break.');topBar();
 }
 const mini=ui('.mini-timer');
 if(!mini)return;
 mini.hidden=!focus.ends&&focus.remaining===focus.minutes*60;
 ui('#mini-time').textContent=timeLeft();
 if(ui('#time')){
  ui('#time').textContent=timeLeft();
  const label=focus.ends?'Pause':focus.remaining<focus.minutes*60?'Resume':'Start';
  if(ui('#toggleTimer').dataset.label!==label){
   ui('#toggleTimer').dataset.label=label;
   ui('#toggleTimer').innerHTML=icon(focus.ends?'pause':'play',16)+label;
  }
 }
 if(ui('#timer-preview'))ui('#timer-preview').textContent=timeLeft();
}
function resetTimer(){focus.ends=0;focus.remaining=focus.minutes*60;saveTimer();updateTimer()}
function toggleTimer(){
 if(focus.ends){focus.remaining=secondsLeft()||focus.minutes*60;focus.ends=0}
 else focus.ends=Date.now()+focus.remaining*1000;
 saveTimer();updateTimer();closeModal();
}
function timerOptions(){
 modal('Focus timer',`<div class="identity">${art(6,64)}<h1 id="timer-preview">${timeLeft()}</h1>${action('toggleTimer',focus.ends?'Pause':focus.remaining===focus.minutes*60?'Start':'Resume')}${ib('resetTimer','rotate-ccw','Reset timer')}</div>
 <label>Session length in minutes<input name="minutes" required type="number" min="1" max="120" value="${focus.minutes}"></label><p>Changing the length resets the current session.</p>${submit('Set duration')}`,'timer');
}
forms.timer=data=>{focus.minutes=Number(data.minutes);resetTimer();closeModal()};
Object.assign(handlers,{resetTimer:()=>{resetTimer();closeModal()},toggleTimer,timerOptions});

let taskFilter='all',editingTask;
const priorityRank={High:0,Normal:1,Low:2};
function introTasks(){
 // Only offer a starter plan on a new device. Never write examples over an existing list.
 if(localStorage.getItem(STUDYHUB_TASKS_KEY)!==null)return;
 const rows=[['quiz','Take a quick quiz'],['note','Create a study note'],['focus','Complete a focus session']];
 hubStore(STUDYHUB_TASKS_KEY,rows.map(([id,title])=>({id,title,date:dayKey(),priority:'Normal',done:false,created:Date.now(),starter:true})));
}
function completeIntro(id){
 const rows=getPlannerTasks(),t=rows.find(row=>row.starter&&row.id===id&&!row.done);
 if(t){t.done=true;hubStore(STUDYHUB_TASKS_KEY,rows);if(page==='planner'||page==='home')refreshTasks()}
}
function taskRows(home=false){
 let rows=getPlannerTasks().map((t,i)=>({...t,i}));
 if(home)rows=rows.filter(t=>t.date===dayKey()||(!t.done&&t.date&&t.date<dayKey()));
 else if(taskFilter==='today')rows=rows.filter(t=>t.date===dayKey());
 else if(taskFilter!=='all')rows=rows.filter(t=>t.done===(taskFilter==='done'));
 rows.sort((a,b)=>Number(a.done)-Number(b.done)||(a.date||'9999').localeCompare(b.date||'9999')||priorityRank[a.priority]-priorityRank[b.priority]);
 if(!rows.length)return emptyState('calendar-check',home?'You’re all caught up.':'No tasks here yet.',action('task','Add a task','text-link'));
 return (home?rows.slice(0,4):rows).map(t=>{
  const overdue=!t.done&&t.date&&t.date<dayKey();
  const label=overdue?'Overdue':t.date===dayKey()?'Today':t.date?displayDate(t.date+'T12:00:00'):'No date';
  return `<div class="task ${t.done?'checked':''}">
  <label><input data-task="${t.i}" type="checkbox" ${t.done?'checked':''} aria-label="Mark ${esc(t.title)} complete"><span>${icon('check',14)}</span></label>
  ${action('task:'+t.i,esc(t.title),'task-title')}
  ${!home||overdue?`<small class="${overdue?'red':''}">${label}</small>`:''}
  ${!home?`<small class="priority ${t.priority==='High'?'red':''}">${esc(t.priority||'Normal')}</small>${ib('deleteTask:'+t.i,'trash-2','Delete task')}`:t.starter&&!t.done?ib(({quiz:'quick',focus:'timerOptions',note:'createNote'})[t.id],'chevron-right','Start '+t.title):''}</div>`;
 }).join('');
}
function planPreview(){
 return `<section class="widget plan"><div class="row"><h2>${icon('calendar-check',19)} Today’s plan</h2>${ib('task','plus','Add task')}</div>
 <div class="task-list">${taskRows(true)}</div>${link('planner','Open planner '+icon('arrow-right',15))}</section>`;
}
function planner(){
 return heading('Study planner',action('task',icon('plus')+'Add task','btn primary'))+
 `<div class="tabs">${[['all','All tasks'],['today','Today'],['pending','Pending'],['done','Completed']].map(([id,title])=>action('filter:'+id,title,taskFilter===id?'selected':'')).join('')}</div>
 <div class="panel list task-list">${taskRows()}</div>`;
}
function refreshTasks(){
 if(page==='planner')ui('#page').innerHTML=planner();
 if(page==='home')ui('.plan').outerHTML=planPreview();
 topBar();
}
function task(i){
 editingTask=i;
 const t=getPlannerTasks()[i];
 modal(t?'Edit task':'Add task',`<label>Task<input name="title" maxlength="100" placeholder="What do you want to do?" autofocus required value="${esc(t?.title||'')}"></label>
 <div class="pair"><label>Due date<input type="date" name="date" value="${esc(t?.date??dayKey())}"></label>
 <label>Priority<select name="priority">${['Normal','High','Low'].map(p=>`<option ${p===t?.priority?'selected':''}>${p}</option>`).join('')}</select></label></div>
 <div class="actions end">${t?ib('deleteTask:'+i,'trash-2','Delete task'):''}${submit(t?'Save changes':'Add task')}</div>`,'task');
}
forms.task=data=>{
 if(!data.title.trim())return invalid('Enter a task title.');
 const rows=getPlannerTasks(),i=editingTask??rows.length;
 const old=rows[i]||{id:'task_'+Date.now(),created:Date.now(),done:false};
 rows[i]={...old,...data,title:data.title.trim(),starter:!!old.starter&&data.title===old.title};
 if(hubStore(STUDYHUB_TASKS_KEY,rows)){closeModal();refreshTasks();hubNotify(editingTask===undefined?'Task added':'Task saved')}
};
Object.assign(handlers,{task,filter:f=>{taskFilter=f;refreshTasks()},deleteTask:i=>ask('Delete task?','This removes the task from your planner.','Delete',()=>{
 const rows=getPlannerTasks();rows.splice(i,1);hubStore(STUDYHUB_TASKS_KEY,rows);refreshTasks();
})});

function noteCards(max=Infinity,q=''){
 const notes=notesLoad().map((note,i)=>({...note,i})).sort((a,b)=>b.updated-a.updated);
 return notes.filter(n=>[n.title,n.folder,n.tags,n.content?.replace(/<[^>]+>/g,' ')].join(' ').toLowerCase().includes(q.trim().toLowerCase())).slice(0,max).map(n=>
 link('note/'+n.i,`<span class="note-icon">${icon('file-text',21)}</span><span><strong>${esc(n.title||'Untitled')}</strong><small>${esc(n.folder||'General')} · ${displayDate(n.updated||Date.now())}</small></span>${icon('chevron-right',16)}`,'note-card')).join('');
}
function notesPreview(){
 const cards=noteCards(4);
 return cards?`<div class="note-list">${cards}</div>`:action('createNote',icon('file-plus-2',22)+'Create your first note','new-note');
}
function notesView(){
 return heading('Notes',action('createNote',icon('plus')+'New note','btn primary'))+
 `<input class="filter" type="search" id="note-filter" placeholder="Search notes, folders and tags" aria-label="Search notes">
 <div class="note-list" id="note-list">${noteCards()||emptyState('notebook-pen','Add a note to start your notebook.')}</div>`;
}
function editNote(){
 notesLoad();const n=notesCache[Number(param)];
 if(!n)return hubGo('notes');
 activeNoteId=n.id;
 noteDrawing=false;noteEraser=false;noteMarker=false;
 hubScript('cropper.min.js').catch(e=>hubNotify(e.message));
 renderNotesStudio();
 organizeEditor();
}
handlers.createNote=()=>{
 const rows=notesLoad();
 const n={id:'n'+Date.now(),title:'Untitled note',folder:'General',tags:'',updated:Date.now(),content:''};
 rows.push(n);
 if(!hubStore('studyHubNotes',rows))return;
 hubGo('note/'+(rows.length-1));
 setTimeout(()=>document.getElementById('noteTitle')?.select(),100);
};
function fileStudio(){
 return heading('File studio')+`<section class="panel reading"><form data-form="file" class="stack">
 <label class="drop">${icon('cloud-upload',40)}<h2>Choose files or drop them here</h2><p>PDF, DOCX or TXT · Up to 15 MB each</p>
 <input name="studyFiles" type="file" accept=".txt,.pdf,.docx" multiple aria-label="Choose files"><strong id="filename"></strong></label>
 <label>Or paste study material<textarea name="material" rows="5" placeholder="Use at least three complete sentences."></textarea></label>
 <div class="pair"><label>Quiz format<select name="type"><option value="multiple">Multiple choice</option><option value="truefalse">True or false</option><option value="identification">Identification</option></select></label>
 <label>Questions<input type="number" name="count" min="1" max="100" required value="10"></label></div>
 <label id="difficulty">Difficulty<select name="difficulty"><option value="easy">Easy</option><option value="medium" selected>Medium</option><option value="hard">Hard</option></select></label>
 <p class="error" hidden role="alert"></p>${submit(icon('wand-sparkles')+'Generate quiz')}<p>Study material is processed in your browser. Check the source sentences during answer review.</p>
 </form></section>`;
}
forms.file=async(data,form)=>{
 const files=[...form.elements.studyFiles.files],button=form.querySelector('[type=submit]'),label=button.innerHTML;
 button.disabled=true;button.textContent='Reading material…';form.querySelector('.error').hidden=true;
 try{
  const parts=[data.material.trim()];
  for(const file of files){
   if(file.size>15*1024*1024)throw Error('Each file must be 15 MB or smaller.');
   if(/\.pdf$/i.test(file.name))await hubScript('pdf.min.js');
   if(/\.docx$/i.test(file.name))await hubScript('mammoth.browser.min.js');
   parts.push(await extractStudyFile(file));
  }
  if(!form.isConnected)return;
  const text=parts.join('\n'),sentences=studySentences(text),count=Number(data.count);
  if(sentences.length<3)throw Error('Add at least three complete, readable sentences.');
  const questions=data.type==='multiple'?makeStudyMCQ(sentences,text,count,data.difficulty):data.type==='identification'?makeIdentification(sentences,count):makeTrueFalse(sentences,count,text);
  if(!questions.length)throw Error('No suitable questions found. Try another format or add more definitions.');
  if(data.type==='truefalse')questions.forEach(q=>{q.options=['True','False'];q.answer=q.answer?0:1});
  if(questions.length<count)hubNotify('Found '+countLabel(questions.length)+' in this material.');
  practice=newSession(files.map(f=>f.name).join(', ')||'Pasted material',questions,'file');
  hubGo('test');
 }catch(e){if(form.isConnected)invalid(e.message)}
 finally{button.disabled=false;button.innerHTML=label}
};

function progressView(){
 const {quizzes,correct,wrong,xp}=profile,done=getPlannerTasks().filter(t=>t.done).length;
 const accuracy=correct+wrong?Math.round(100*correct/(correct+wrong)):0;
 const badges=[['First steps','Finish your first quiz',quizzes>=1],['Getting started','Complete 5 quizzes',quizzes>=5],['Quiz regular','Complete 20 quizzes',quizzes>=20],['Perfect focus','Give 100 correct answers',correct>=100],['Accuracy builder','Reach 80% accuracy with 20+ answers',accuracy>=80&&correct+wrong>=20],['Task finisher','Complete 5 tasks',done>=5],['XP collector','Earn 500 XP',xp>=500],['XP master','Earn 2,000 XP',xp>=2000]];
 return heading('Achievements',link('profile','View profile '+icon('arrow-right',16)))+
 `<div class="panel"><div class="identity">${art(8,78)}<div><h2>Level ${getLevel()} · ${getRank().name}</h2><p>${xp} XP · ${profile.rp} rank points</p></div></div><hr><div class="metrics">
 ${[[streak(),'Day streak'],[quizzes,'Quizzes'],[accuracy+'%','Accuracy'],[done,'Tasks done'],[dayLog[dayKey()]?.minutes||0,'Focus minutes today']].map(([v,l])=>`<div><strong>${v}</strong><small>${l}</small></div>`).join('')}</div>
 <p class="hint">Complete a quiz, write a note, finish a task or complete a focus session each day to keep your streak.</p></div>
 <h2 class="subhead">Milestones</h2><div class="note-list">${badges.map(([name,desc,earned])=>`<div class="note-card ${earned?'earned':''}">${icon(earned?'medal':'lock-keyhole',22)}<span><strong>${name}</strong><small>${desc}</small></span>${earned?icon('check'):''}</div>`).join('')}</div>`;
}

