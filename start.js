let authNext='',authMessage='';
function authView(){
 const login=studyHubAuthMode==='login';
 const feature=routes[authNext]?.[0];
 return `<section class="panel access"><div class="centered">${art(7,90)}<h1>${login?'Sign in to StudyHub':'Create an account'}</h1>
 <p>${feature?'Sign in to use '+feature+'.':'Play online, invite friends and track matches.'}</p></div>
 <form data-form="auth" class="stack">
 <label>Username<input id="${login?'shAuthId':'shAuthDisplayName'}" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" value="${login?esc(localStorage.getItem('studyhub_remembered_username')||''):''}" required></label>
 <label>Password<input type="password" autocomplete="${login?'current':'new'}-password" minlength="8" maxlength="128" placeholder="At least 8 characters" id="shAuthPassword" required></label>
 ${login?'<label class="inline"><input type="checkbox" id="shRememberAccount" checked>Remember username</label>':'<p>Use 3 to 24 letters, numbers or underscores for your username.</p>'}
 <div id="shAuthMessage" class="error" role="status" ${authMessage?'':'hidden'}>${esc(authMessage)}</div>
 <button type="submit" class="btn primary" id="shAuthSubmit">${login?'Sign in':'Create account'}</button>
 ${action('authMode',login?'Create account':'Sign in instead','btn')}

 </form></section>`;
}
function hubAuth(msg){
 authMessage=msg||'';
 if(page==='login')ui('#page').innerHTML=authView();
 else hubGo('login');
}
function hubSignedIn(){
 const dest=authNext||'home';authNext='';authMessage='';hubGo(dest);
}
forms.auth=(_,__,e)=>{
 if(!supabaseClient||!navigator.onLine)return invalid('Connect to the internet to sign in.');
 return submitStudyHubAuth(e);
};
handlers.authMode=()=>{studyHubAuthMode=studyHubAuthMode==='login'?'register':'login';hubAuth('')};
handlers.logout=()=>ask('Sign out?','Your local notes, subjects and planner will stay on this device.','Sign out',async()=>{
 const {error}=await supabaseClient.auth.signOut();
 if(error)return hubNotify(error.message);
 stopStudyHubPresence();currentUser=null;authNext='';hubGo('home');hubNotify('Signed out');
});
handlers.export=()=>{
 const snapshot={subjects,notes:notesLoad(),tasks:getPlannerTasks(),profile,activity:dayLog};
 downloadTextFile('StudyHub-'+dayKey()+'.json',JSON.stringify(snapshot,null,2),'application/json');
};
function settingsView(){
 const row=(title,hint,btn)=>`<div class="row setting"><div><h3>${title}</h3><p>${hint}</p></div>${btn}</div>`;
 return heading('Settings')+`<div class="panel list">
 ${row('Appearance',profile.darkMode?'Dark theme':'Light theme',action('theme',icon(profile.darkMode?'sun':'moon')+(profile.darkMode?'Use light':'Use dark')))}
 ${row('Profile',esc(profile.username),link('profile','View profile','btn'))}
 ${row('Account',loggedIn()?'Online account connected':'Studying locally on this device',loggedIn()?action('logout','Sign out','btn danger'):link('login','Sign in','btn primary'))}
 ${row('Focus timer',focus.minutes+' minutes per session',action('timerOptions','Change duration'))}
 ${row('Export study data','Download subjects, notes, tasks, profile and daily activity as JSON. This data is stored in this browser.',action('export',icon('download')+'Export'))}
 </div>`;
}
function flushNote(){
 clearTimeout(noteHistoryTimer);
 const editor=document.getElementById('noteContent');
 if(editor&&editor.dataset.dirty){
  saveActiveNote();recordStudy('notes');completeIntro('note');delete editor.dataset.dirty;
 }
}
classicApp.addEventListener('input',e=>{
 if(e.target.id==='noteContent')e.target.dataset.dirty='1';
});
window.addEventListener('pagehide',flushNote);
// An accepted invitation can arrive while the user is working in any tool.
const joinInvite=window.__shJoinInviteRoom;
if(joinInvite)window.__shJoinInviteRoom=async result=>{
 if(page!=='games'){
  history.pushState(null,'','#games');
  renderHub();
 }
 try{await joinInvite(result)}catch(e){hubNotify(e.message||'Could not join the invited game.');throw e}
};
hub.innerHTML=`<link rel="stylesheet" href="workspace.css">
<div id="frame" hidden><aside id="side"></aside><button id="shade" type="button" aria-label="Close menu" data-do="drawer" hidden></button>
<div id="content"><header id="bar"></header><main id="page"></main><slot name="classic" hidden></slot></div>
<dialog aria-labelledby="dialog-title"></dialog><div id="notice" role="status" hidden></div></div>`;
ui('link').onload=()=>ui('#frame').hidden=false;
ui('link').onerror=()=>ui('#frame').hidden=false;
hub.addEventListener('click',e=>{
 if(e.target===ui('dialog')){
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
 }
 const btn=e.target.closest('[data-do]');if(!btn)return;
 const [key,...args]=btn.dataset.do.split(':');
 if(btn.closest('#results')||key==='go')closeModal();
 handlers[key]?.(...args);
});
hub.addEventListener('submit',e=>{
 const form=e.target;if(!form.dataset.form)return;
 e.preventDefault();forms[form.dataset.form](Object.fromEntries(new FormData(form)),form,e);
});
hub.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='note-filter')ui('#note-list').innerHTML=noteCards(Infinity,el.value)||emptyState('search','No matching notes.');
 if(el.name==='answer')inputAnswer(el.value);
});
hub.addEventListener('change',e=>{
 const el=e.target;
 if(el.name==='studyFiles')ui('#filename').textContent=[...el.files].map(f=>f.name).join(', ');
 if(el.name==='type')ui('#difficulty').hidden=el.value!=='multiple';
 if(el.dataset.task!==undefined){
  const rows=getPlannerTasks(),t=rows[el.dataset.task];t.done=el.checked;
  if(hubStore(STUDYHUB_TASKS_KEY,rows)&&t.done)recordStudy('tasks');
  refreshTasks();
 }
});
document.addEventListener('keydown',e=>{
 if(!ready||!loggedIn())return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();handlers.search()}
 if(e.key==='Escape'&&!ui('dialog').open)drawer(false);
 if(ui('#lookup')&&hub.activeElement===ui('#lookup')&&e.key==='Enter')ui('#results button')?.click();
 if(ui('dialog').open&&ui('#results')&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();
  const buttons=[ui('#lookup'),...hub.querySelectorAll('#results button')];
  buttons[(buttons.indexOf(hub.activeElement)+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();
 }
});
let ready=false;
window.addEventListener("hashchange",renderHub);
matchMedia('(min-width:1081px)').addEventListener('change',()=>drawer(false));
hub.addEventListener('click',e=>{
 if(!ui('#shade').hidden&&e.target.closest('#side button:not(.mobile)'))drawer(false);
},true);
loadProfile();loadData();introTasks();
document.body.classList.toggle('dark',!!profile.darkMode);
async function startWorkspace(){
 const intro=document.getElementById("intro");
 const animation=new Promise(resolve=>setTimeout(resolve,matchMedia("(prefers-reduced-motion: reduce)").matches?0:1750));
 try{const {data,error}=await supabaseClient.auth.getSession();if(error)throw error;currentUser=data.session?.user||null}catch{authMessage=!SUPABASE_URL?"Add your new Supabase project URL to project.js.":"Could not restore your session. Please sign in."}
 await animation;ready=true;
 if(loggedIn()){
  startStudyHubPresence();
  if(location.hash)history.replaceState(null,'','#home');
 }
 renderHub();intro.remove();setInterval(updateTimer,500);
 supabaseClient?.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"){currentUser=null;stopStudyHubPresence();renderHub()}else if(event==="TOKEN_REFRESHED")currentUser=session.user});
}
startWorkspace();
