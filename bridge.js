// These globals let the supplied arcade and paper editor navigate into the new workspace.
function showHome(){hubGo('home')}
function showSettings(){hubGo('settings')}
function showStudyPlanner(){hubGo('planner')}
function showAchievements(){hubGo('progress')}
function showFileStudio(){hubGo('files')}
function openSubject(index){hubGo('subject/'+index)}
function renderSubject(){hubGo((currentTab==='quiz'?'quiz/':'subject/')+currentSubject)}
function changeTab(tab){hubGo((tab==='quiz'?'quiz/':'subject/')+currentSubject)}
function renderAuth(message=''){hubAuth(message)}
function enterStudyHub(){
 if(!currentUser)return;
 profile.username=currentUser.user_metadata?.display_name||currentUser.user_metadata?.username||profile.username;
 saveProfile();
 startStudyHubPresence();
 hubSignedIn();
}
function cleanStudyNote(value){
 return DOMPurify.sanitize(String(value||''),{USE_PROFILES:{html:true},FORBID_TAGS:['form','input','button','style','video','audio','iframe'],FORBID_ATTR:['id','name','autofocus']});
}
function hubStore(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}
 catch{hubNotify('Storage is full or unavailable. Export a backup in Settings before leaving.');return false}
}
function hubRead(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function loadData(){
 // Trust the active library. Only consider recovery sources if that library is unreadable.
 const keys=['studyHubData',STUDYHUB_SUBJECT_BACKUP_KEY,'studyHubSubjects','studyhub_subjects','subjects'];
 subjects=[];
 for(const key of keys){
   const rows=normalizeStudyHubSubjects(hubRead(key,null));
   if(!rows.length)continue;
   for(const row of rows){
     if(!subjects.some(s=>s.name.toLowerCase()===row.name.toLowerCase()))subjects.push(row);
   }
   if(key===keys[0])break;
 }
 for(const s of defaultSubjects)if(!subjects.some(x=>x.name.toLowerCase()===s.name.toLowerCase()))subjects.push(structuredClone(s));
 for(const s of subjects)s.questions=s.questions.filter(q=>q&&typeof q.q==='string'&&Array.isArray(q.options)&&q.options.length>1&&q.options[Number(q.answer)]!=null).map(q=>({...q,answer:Number(q.answer)}));
}
function saveData(){
 const previous=hubRead('studyHubData',null);
 if(previous&&normalizeStudyHubSubjects(previous).length&&!hubStore(STUDYHUB_SUBJECT_BACKUP_KEY,previous))return false;
 return hubStore('studyHubData',subjects);
}
const extraLoads=new Map();
// Intercept guest actions before the older game-specific click listeners.
document.addEventListener('click',ev=>{
 const button=ev.target.closest?.('#app button');
 if(!button||loggedIn()||page!=='games')return;
 if(/multiplayer|online 1v1|quick join|join room|join game|join match/i.test(button.textContent)){
  ev.preventDefault();ev.stopImmediatePropagation();authNext='games';hubGo('login');
 }
},true);
function hubScript(name){
 if(!extraLoads.has(name)) extraLoads.set(name,new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='vendor/'+name;
  script.onload=resolve;
  script.onerror=()=>{extraLoads.delete(name);reject(Error('Could not load '+name))};
  document.head.append(script);
 }));
 return extraLoads.get(name);
}

