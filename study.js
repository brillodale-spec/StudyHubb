const colors=['170,137,255','95,181,255','98,214,154','242,132,200','255,184,80','255,125,129'];
const subjectTheme=s=>Math.max(0,DEFAULT_NAMES.indexOf(s.name.toLowerCase()));
const subjectArt=(s,size)=>s.custom?`<span class="custom-icon" style="font-size:${size*.64}px">${esc(s.icon)}</span>`:art(subjectTheme(s),size);
const levelOf=s=>Number(profile.subjectLevels[s.name])||1;
const countLabel=n=>n+' question'+(n===1?'':'s');
function subjectCard(s,i){
 const tone=colors[subjectTheme(s)];
 return link('subject/'+i,`<span class="card-graphic">${subjectArt(s,73)}</span>${icon('arrow-up-right',18)}
 <strong>${esc(s.name)}</strong><span class="row"><span>${countLabel(s.questions.length)}</span><small>Lv. ${levelOf(s)}</small></span>`,'subject-card').replace('type="button"',`style="--tone:${tone}" type="button"`);
}
function subjectList(){
 return heading('My subjects',action('subjectForm',icon('plus')+'New subject','btn primary'))+`<div class="subjects full">${subjects.map(subjectCard).join('')}</div>`;
}
function subjectDetails(){
 const i=Number(param),s=subjects[i];if(!s)return subjectList();
 const draft=readDraft(i);
 return `${back('subjects','My subjects')}
 <section class="panel lesson" style="--tone:${colors[subjectTheme(s)]}">
 <div class="identity">${subjectArt(s,90)}<div><small>Level ${levelOf(s)} · ${countLabel(s.questions.length)}</small><h1>${esc(s.name)}</h1><p>${esc(s.description)}</p></div></div>
 <hr><h2>Lesson</h2><p class="prose">${esc(s.lesson)}</p>
 <div class="actions">${s.questions.length?link('quiz/'+i,icon('zap')+(draft?'Resume quiz':'Start quiz'),'btn primary'):''}
 ${action('question:'+i,icon('plus')+'Add question')}
 ${s.custom?action('subjectForm:'+i,icon('pencil',16)+'Edit subject')+ib('deleteSubject:'+i,'trash-2','Delete subject'):''}</div></section>
 <div class="row subhead"><h2>Question bank</h2>${s.questions.length?action('bank:'+i,'Practice bank '+icon('arrow-right',16),'text-link'):''}</div>
 <div class="panel list">${s.questions.map((q,j)=>`<details><summary>${j+1}. ${esc(q.q)}</summary><div class="review">${q.options.map((o,k)=>`<p class="${k===q.answer?'correct':''}">${k===q.answer?'✓ ':''}${esc(o)}</p>`).join('')}
 <div class="actions">${action('question:'+i+':'+j,'Edit question','text-link')}${action('deleteQ:'+i+':'+j,'Remove','text-link red')}</div></div></details>`).join('')||emptyState('book-open','Add your first question to practice this subject.')}</div>`;
}
function changeLibrary(next){
 const original=subjects;
 subjects=next;
 if(!saveData()){subjects=original;invalid('Could not save. Check available browser storage.');return false}
 closeModal();return true;
}
let subjectEditing,questionEditing;
function subjectForm(i){
 subjectEditing=i;const s=subjects[i];
 modal(s?'Edit subject':'New subject',`<div class="pair wide"><label>Name<input required autofocus name="name" maxlength="52" value="${esc(s?.name||'')}"></label><label>Icon<input name="icon" maxlength="6" placeholder="📘" value="${esc(s?.icon||'')}"></label></div>
 <label>Short description<input required name="description" maxlength="160" value="${esc(s?.description||'')}"></label>
 <label>Lesson<textarea name="lesson" required rows="6" placeholder="Add your study material here">${esc(s?.lesson||'')}</textarea></label>${submit(s?'Save changes':'Add subject')}`,'subject');
}
forms.subject=data=>{
 const i=subjectEditing,s=subjects[i],name=data.name.trim();
 if(!name||!data.description.trim()||!data.lesson.trim())return invalid('Enter a name, description and lesson.');
 if(subjects.some((o,j)=>o.name.toLowerCase()===name.toLowerCase()&&j!==Number(i))||Object.hasOwn(Object.prototype,name))return invalid('Please choose a different subject name.');
 const next=subjects.slice(),index=s?Number(i):next.length;
 next[index]={...s,name,lesson:data.lesson.trim(),description:data.description.trim(),icon:data.icon.trim()||'📘',questions:s?.questions||[],custom:true};
 if(!changeLibrary(next))return;
 if(s&&name!==s.name){
  for(const map of [profile.subjectLevels,profile.history])if(Object.hasOwn(map,s.name)){map[name]=map[s.name];delete map[s.name]}
  saveProfile();
 }
 hubGo('subject/'+index);
};
function questionForm(i,j){
 questionEditing=[i,j];const q=subjects[i].questions[j];
 modal(q?'Edit question':'Add question',`<label>Question<textarea autofocus name="q" rows="2" required>${esc(q?.q||'')}</textarea></label>
 <div class="pair">${['A','B','C','D'].map((v,k)=>`<label>Option ${v}<input required name="a${k}" value="${esc(q?.options[k]||'')}"></label>`).join('')}</div>
 <label>Correct answer<select name="answer">${['A','B','C','D'].map((v,k)=>`<option value="${k}" ${k===q?.answer?'selected':''}>Option ${v}</option>`).join('')}</select></label>
 ${submit('Save question')}`,'question');
}
forms.question=data=>{
 const [i,j]=questionEditing,s=subjects[i],options=[0,1,2,3].map(n=>data['a'+n].trim()),q=data.q.trim();
 if(!q||options.some(o=>!o)||new Set(options.map(o=>o.toLowerCase())).size!==4)return invalid('Enter a question with four different answers.');
 const next=subjects.slice(),questions=s.questions.slice();
 questions[j??questions.length]={q,options,answer:Number(data.answer),userAdded:true};next[i]={...s,questions};
 if(changeLibrary(next)){renderHub();hubNotify('Question saved')}
};
function quick(){
 modal('Quick quiz',`<p>Choose a subject to start or resume a quiz.</p><div class="menu-list">${subjects.map((s,i)=>link((s.questions.length?'quiz/':'subject/')+i,subjectArt(s,42)+`<span>${esc(s.name)}</span><small>${readDraft(i)?'Resume':s.questions.length?countLabel(Math.min(10,s.questions.length)):'Add questions'}</small>`+icon('chevron-right',16),'menu-item')).join('')}</div>`);
}
function quizSet(s){
 const history=new Set(profile.history[s.name]||[]);
 const bank=shuffle(s.questions).sort((a,b)=>Number(history.has(questionKey(a)))-Number(history.has(questionKey(b))));
 if(s.custom)return bank.slice(0,10);
 const set=bank.slice(0,5);
 for(let n=0;n<90&&set.length<10;n++){
  const q=generateLevelQuestion(s,levelOf(s));
  if(!q)break;
  q.q=q.q.replace(/^Level \d+: /,'');
  if(!history.has(questionKey(q))&&!set.some(old=>old.q===q.q))set.push(q);
 }
 return [...set,...bank.slice(5)].slice(0,10);
}
let session=null,practice=null;
const draftKey=s=>'studyHub_quiz_'+s.name;
function readDraft(i){
 const s=subjects[i],v=hubRead(draftKey(s),null);
 return v?.name===s.name&&v.level===levelOf(s)&&v.questions?.length&&!v.complete?v:null;
}
function newSession(name,questions,mode,level=0){
 return {name,questions,mode,level,pos:0,answers:[],complete:false};
}
function saveDraft(){
 if(session.mode==='subject'&&!session.complete)hubStore(draftKey(session),session);
}
function quizView(){
 if(page==='quiz'){
  const s=subjects[Number(param)];
  if(!s||!s.questions.length)return subjectDetails();
  session=readDraft(param)||newSession(s.name,quizSet(s),'subject',levelOf(s));
  saveDraft();
 }else{
  if(!practice)return emptyState('book-open','This practice session has ended.',link('subjects','See subjects'));
  session=practice;
 }
 return quizMarkup();
}
const answerText=(q,v)=>q.options?q.options[v]:v;
const correctAnswer=(q,v)=>q.options?q.answer===v:String(q.answer).trim().toLowerCase()===String(v).trim().toLowerCase();
function quizMarkup(){
 const {name,questions:qs,pos,answers,level,complete,mode}=session,total=qs.length,q=qs[pos];
 const title=mode==='file'?'File quiz':mode==='subject'?'Level '+level:'Practice';
 const exit=mode==='file'?'files':page==='quiz'?'subject/'+param:'subjects';
 const exitName=complete?'Done':mode==='subject'?'Save & exit':'Exit practice';
 const score=qs.filter((item,i)=>correctAnswer(item,answers[i])).length;
 const top=`<div class="row quiz-bar">${back(exit,exitName)}<span>${title}</span></div>`;
 if(complete){
  const result=session.result;
  return `<div class="reading">${top}<section class="panel centered">${art(8,88)}<h1>${score} / ${total} correct</h1>
  <p>${esc(name)} · ${Math.round(100*score/total)}% accuracy</p>
  ${result?`<h3 class="points">+${result.earnedXP} XP &nbsp; ${result.actualRP>=0?'+':''}${result.actualRP} RP</h3>`:'<p>Practice complete</p>'}
  <div class="actions">${score<total?action('retry','Retry missed questions','btn primary'):''}${mode==='subject'?action('nextQuiz','Next level '+icon('arrow-right')):link(exit,'Finish','btn')}</div></section>
  <h2 class="subhead">Answer review</h2><div class="panel list">${qs.map((item,j)=>`<div class="review"><strong>${j+1}. ${esc(item.q)}</strong>${correctAnswer(item,answers[j])?'':`<p class="red">You chose ${esc(answerText(item,answers[j]))}</p>`}<p class="correct">✓ ${esc(answerText(item,item.answer))}</p>${item.explanation?`<p>${esc(item.explanation)}</p>`:''}</div>`).join('')}</div></div>`;
 }
 return `<div class="reading">${top}<section class="panel quiz">
 <div class="row"><strong>${esc(name)}</strong><small>Question ${pos+1} of ${total}</small></div>
 <div class="track"><i style="width:${100*(pos+1)/total}%"></i></div><h2>${esc(q.q)}</h2>
 <form data-form="answer" class="stack">${q.options?q.options.map((o,k)=>`<label class="choice"><input required type="radio" name="answer" value="${k}" ${answers[pos]===k?'checked':''}><span>${String.fromCharCode(65+k)}</span>${esc(o)}</label>`).join(''):`<label>Your answer<input name="answer" required value="${esc(answers[pos]??'')}" autocomplete="off"></label>`}
 <div class="row">${pos?action('prevQ',icon('arrow-left',16)+'Previous','text-link'):'<span></span>'}${submit(pos+1===total?'Finish quiz':'Next '+icon('arrow-right',17))}</div><p class="error" hidden></p></form></section></div>`;
}
function redrawQuiz(){
 ui('#page').innerHTML=quizMarkup();window.scrollTo(0,0);topBar();sideNav();
}
function inputAnswer(value){
 session.answers[session.pos]=session.questions[session.pos].options?Number(value):value.trim();
 saveDraft();
}
forms.answer=data=>{
 if(session.complete)return;
 if(!data.answer?.trim())return invalid('Enter an answer first.');
 inputAnswer(data.answer);
 const {questions:qs,answers,mode,name}=session;
 if(session.pos+1<qs.length){session.pos++;saveDraft();redrawQuiz();return}
 session.complete=true;
 const score=qs.filter((q,i)=>correctAnswer(q,answers[i])).length;
 if(mode==='subject'&&levelOf(session)===session.level){
  profile.subjectLevels[name]=session.level+1;
  profile.history[name]=[...(profile.history[name]||[]),...qs.map(questionKey)].slice(-300);
  session.result=applyQuizScoring(score,qs.length,15);
  if(typeof shSaveSoloHistory==='function')shSaveSoloHistory({game:'quiz',opponent:'Solo practice',result:'completed',score:score+' / '+qs.length,rp:session.result.actualRP,playedAt:new Date().toISOString()});
  localStorage.removeItem(draftKey(session));
 }else if(mode==='file')session.result=applyQuizScoring(score,qs.length,5);
 recordStudy('quizzes');completeIntro('quiz');redrawQuiz();
};
Object.assign(handlers,{
 quick,subjectForm,question:questionForm,
 deleteSubject:i=>ask('Delete subject?',`Remove ${esc(subjects[i].name)} and all its questions from this device?`,'Delete',()=>{
  const s=subjects[i];if(!s.custom)return;
  if(changeLibrary(subjects.filter((_,j)=>j!==Number(i)))){
    localStorage.removeItem(draftKey(s));delete profile.subjectLevels[s.name];delete profile.history[s.name];saveProfile();hubGo('subjects');
  }
 }),
 deleteQ:(i,j)=>ask('Remove question?','This will remove it from your question bank.','Remove',()=>{
  const next=subjects.slice(),s=next[i];next[i]={...s,questions:s.questions.filter((_,k)=>k!==Number(j))};
  if(changeLibrary(next))renderHub();
 }),
 bank:i=>{const s=subjects[i];practice=newSession(s.name,shuffle(s.questions),'practice');hubGo('test')},
 prevQ:()=>{if(session.pos>0)session.pos--;saveDraft();redrawQuiz()},
 retry:()=>{practice=newSession(session.name,session.questions.filter((q,i)=>!correctAnswer(q,session.answers[i])),'practice');hubGo('test')},
 nextQuiz:()=>renderHub()
});

