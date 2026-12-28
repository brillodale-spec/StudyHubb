// The new workspace lives in a shadow root, keeping the game styles out of the study tools.
const hub=document.getElementById('workspace').attachShadow({mode:'open'});
const ui=s=>hub.querySelector(s);
const esc=escapeHTML;
const icon=(name,size=19)=>`<svg class="icon ${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true">${lucidePaths[name]||''}</svg>`;
const art=(i,size=64)=>`<span aria-hidden="true" class="sprite" style="--size:${size}px;background-position:${[1.1,48.8,96.3][i%3]}% ${[1.2,48.5,95.8][Math.floor(i/3)]}%"></span>`;
const action=(act,label,cls='btn',more='')=>`<button type="button" class="${cls}" data-do="${esc(act)}" ${more}>${label}</button>`;
const ib=(act,i,label,cls='')=>action(act,icon(i), 'icon-btn '+cls,`aria-label="${esc(label)}" title="${esc(label)}"`);
const link=(path,label,cls='text-link')=>action('go:'+path,label,cls);
const back=(path,label)=>link(path,icon('arrow-left',16)+label,'backlink');
const submit=(text)=>`<button type="submit" class="btn primary">${text}</button>`;
const heading=(title,btn='')=>`<div class="row heading"><h1>${title}</h1>${btn}</div>`;
const subhead=(title,path)=>`<div class="row subhead"><h2>${title}</h2>${link(path,'View all '+icon('arrow-right',16))}</div>`;
const emptyState=(i,label,cta='')=>`<div class="empty">${icon(i,28)}<p>${label}</p>${cta}</div>`;
const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const displayDate=(date,opts={month:'short',day:'numeric'})=>new Date(date).toLocaleDateString('en-US',opts);
const todayLabel=()=>displayDate(new Date(),{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const routes={
 home:['Dashboard','layout-dashboard'],subjects:['My subjects','book-open'],planner:['Planner','calendar-days'],notes:['Notes','notebook-pen'],files:['File studio','files'],
 games:['Game Center','gamepad-2'],local:['Local 1v1','swords'],party:['Party Hub','party-popper'],friends:['Friends','users'],
 progress:['Achievements','trophy'],settings:['Settings','settings'],profile:['Profile','user-round'],login:['Sign in','log-in']
};
const classicApp=document.getElementById('app');
const handlers={},forms={};
let hubPath='',page='',param='',dayLog=hubRead('studyHub_activity_v2',{}),noticeTimeout,menuFocus;
const loggedIn=()=>currentUser&&!currentUser.is_anonymous;
function avatar(){
 return `<span class="avatar">${profile.avatar?`<img alt="" src="${esc(profile.avatar)}">`:art(7,39)}</span>`;
}
function recordStudy(kind,value=1){
 const d=dayKey(),row=dayLog[d]||={};
 row[kind]=(row[kind]||0)+value;
 hubStore('studyHub_activity_v2',dayLog);
}
function streak(){
 const d=new Date();d.setHours(12);
 if(!dayLog[dayKey(d)])d.setDate(d.getDate()-1);
 let n=0;
 while(dayLog[dayKey(d)]){n++;d.setDate(d.getDate()-1)}
 return n;
}
function hubNotify(message){
 const el=ui('#notice');if(!el)return;
 el.textContent=message;el.hidden=false;
 clearTimeout(noticeTimeout);noticeTimeout=setTimeout(()=>el.hidden=true,3900);
}
function modal(title,content,id=''){
 const dialog=ui('dialog');
 dialog.innerHTML=`<div class="row dialog-head"><h2 id="dialog-title">${title}</h2>${ib('close','x','Close dialog')}</div>${id?`<form data-form="${id}" class="stack">${content}<p class="error" role="alert" hidden></p></form>`:content}`;
 if(!dialog.open)dialog.showModal();
 dialog.querySelector('[autofocus]')?.focus();
}
function invalid(msg){
 const el=ui('dialog[open] .error')||ui('#page .error');
 if(el){el.textContent=msg;el.hidden=false}else hubNotify(msg);
}
function closeModal(){ui('dialog').close()}
function ask(title,body,btn,yes){
 modal(title,`<p>${body}</p><div class="actions end">${action('close','Cancel')}${action('confirm',btn,'btn danger')}</div>`);
 handlers.confirm=()=>{closeModal();yes()};
}
function sideNav(){
 const active=({subject:'subjects',quiz:'subjects',note:'notes',test:'files'})[page]||page;
 const nav=(id)=>link(id,icon(routes[id][1],20)+`<span>${routes[id][0]}</span>`,'nav-item '+(active===id?'active':''));
 const current=profile.xp%100;
 ui('#side').innerHTML=`<div class="brand-row">${link('home',art(8,46)+'<span>StudyHub</span>','brand')}${ib('drawer','x','Close menu','mobile')}</div>
 <nav aria-label="Main"><div class="nav-caption">Workspace</div>${['home','subjects','planner','notes','files'].map(nav).join('')}
 <div class="nav-caption split">Play & connect</div>${['games','local','party','friends'].map(nav).join('')}</nav>
 <div class="side-bottom">
 ${link('progress',`<span class="row"><strong>${icon('trophy',18)} Level ${getLevel()}</strong>${icon('chevron-right',15)}</span><span class="track"><i style="width:${current}%"></i></span><small>${current} / 100 XP</small>`,'level')}
 <div class="row settings-link">${nav('settings')}${ib('theme',profile.darkMode?'sun':'moon','Switch to '+(profile.darkMode?'light':'dark')+' theme')}</div></div>`;
 ui('.nav-item.active')?.setAttribute('aria-current','page');
}
function topBar(){
 const pending=getPlannerTasks().filter(t=>!t.done&&t.date&&t.date<=dayKey()).length;
 ui('#bar').innerHTML=`${ib('drawer','menu','Open menu','mobile')}
 ${action('search',icon('search',19)+'<span>Search StudyHub...</span><kbd>Ctrl K</kbd>','search-box','aria-label="Search StudyHub"')}
 <div class="bar-end">
 ${action('timerOptions',icon('timer',17)+'<span id="mini-time"></span>','mini-timer')}
 ${link('progress',icon('flame',21)+`<b>${streak()}</b><span>day streak</span>`,'stat')}
 ${link('progress',icon('zap',20)+`<b>${Number(profile.xp).toLocaleString()}</b> XP`,'stat xp')}
 <span class="rule"></span>
 ${ib('inbox','bell','Notifications',pending?'new':'')}
 ${action('account',avatar()+icon('chevron-down',16),'user-button','aria-label="Account menu"')}
 </div>${ib('compact','minimize','Hide toolbar','compact')}`;
 updateTimer();
}
function dashboard(){
 const h=new Date().getHours();
 const greeting=h<5||h>=18?'evening':h<12?'morning':'afternoon';
 const name=String(profile.username||'Student').split(' ')[0];
 return `<section class="hero">
 <div class="hero-copy"><div class="date">${icon('calendar-days',16)} ${todayLabel()}</div>
 <h1>Good ${greeting}, <span>${esc(name)}!</span></h1>
 <div class="actions">${action('quick',icon('zap',18)+'Quick quiz','btn primary')}${action('createNote',icon('square-pen',18)+'New note','btn glass')}</div></div></section>
 <div class="home-grid"><div class="home-left">
 <section>${subhead('My subjects','subjects')}<div class="subjects">${subjects.slice(0,6).map(subjectCard).join('')}</div></section>
 <section class="recent">${subhead('Recent notes','notes')}${notesPreview()}</section></div>
 <div class="home-right">${timerCard()}${planPreview()}</div></div>`;
}
function drawer(open){
 if(open)ui('#frame').classList.remove('compact');
 ui('#frame').classList.toggle('expanded',open);
 ui('#shade').hidden=!open;
 ui('#content').inert=open;
 document.documentElement.style.overflow=open?'hidden':'';
 if(open){ui('#side').scrollTop=0;menuFocus=hub.activeElement;ui('#side .mobile').focus()}
 else if(menuFocus){menuFocus.focus();menuFocus=null}
}
function hubGo(path){
 if(location.hash==='#'+path)renderHub();
 else location.hash=path;
}
function renderHub(){
 if(!ready)return;
 const oldPage=page;
 hubPath=location.hash.slice(1)||'home';
 [page,param]=hubPath.split('/');
 if(!loggedIn()){page='login';authNext=''}
 ui('#frame').classList.toggle('locked',!loggedIn());
 const classic={games:showGameCenter,local:showLocal1v1Hub,party:showStudyHubPrivateRooms,friends:showStudyHubFriends,profile:showFullProfile,note:editNote};
 const views={home:dashboard,subjects:subjectList,subject:subjectDetails,quiz:quizView,test:quizView,notes:notesView,files:fileStudio,planner:planner,settings:settingsView,progress:progressView,login:authView};
 if(!loggedIn()){delete classic.profile;views.profile=localProfile}
 if(!Object.hasOwn(views,page)&&!Object.hasOwn(classic,page))page='home';
 if(['friends','party'].includes(page)&&!loggedIn()){authNext=page;page='login'}
 if(page==='login'&&loggedIn())page='profile';
 if(oldPage==='note'){flushNote();noteCanvasResizeObserver?.disconnect()}
 if(page!=='login'){authNext='';authMessage=''}
 if(oldPage&&['games','party','local'].includes(oldPage))stopGameView();
 if(page!=='planner')taskFilter='all';
 closeModal();drawer(false);
 classicApp.replaceChildren();
 document.body.classList.remove('studyhub-online1v1-screen','auth-only');
 const isClassic=Object.hasOwn(classic,page);
 document.body.dataset.view=page;
 ui('slot').hidden=!isClassic;
 ui('#page').hidden=isClassic;
 ui('#page').innerHTML=isClassic?'':views[page]();
 if(isClassic)classic[page]();
 document.title=(routes[page]?.[0]||ui('h1')?.textContent||'Study')+' · StudyHub';
 sideNav();topBar();window.scrollTo(0,0);
}
function stopGameView(){
 for(const fn of ['stopOnlinePolling','stopConnectingWordsPolling','stopWordLadderPolling','stopArcadeRoomPolling','stopArcadeRematchTimers','stopShOnline1v1NewGameRematchPoll','shPrivateStopRealtime','shPartyStopPolling']){
  if(typeof window[fn]==='function')window[fn]();
 }
 window.studyHubLocalDuelActive=false;
 clearInterval(duelTimer);
 clearInterval(soloCW.timer);clearInterval(soloWL.timer);
 if(typeof shArcade!=='undefined')clearInterval(shArcade.turnTimer);
 if(typeof shPartyStop==='function')shPartyStop();
}
function searchIndex(){
 const index=Object.entries(routes).filter(([id])=>id!=='login').map(([id,[name,i]])=>[name,'Open',i,'go:'+id]);
 index.push(['Quick quiz','Practice','zap','quick'],['Focus timer','Study','timer','timerOptions'],['New note','Create','square-pen','createNote'],['Add task','Planner','plus','task'],['New subject','Create','book-open','subjectForm']);
 subjects.forEach((s,i)=>index.push([s.name,'Subject','book-open','go:subject/'+i,s.description+' '+s.lesson]));
 notesLoad().forEach((n,i)=>index.push([n.title,'Note','notebook-pen','go:note/'+i,[n.folder,n.tags,n.content?.replace(/<[^>]+>/g,' ')].join(' ')]));
 getPlannerTasks().forEach((t,i)=>index.push([t.title,'Task','calendar-check','task:'+i]));
 return index;
}
function searchResults(q=''){
 const lower=q.trim().toLowerCase();
 const rows=searchIndex().filter(([title,,,,extra])=>(title+' '+(extra||'')).toLowerCase().includes(lower));
 rows.sort((a,b)=>Number(b[0].toLowerCase().startsWith(lower))-Number(a[0].toLowerCase().startsWith(lower)));
 ui('#results').innerHTML=rows.map(([title,type,i,act])=>action(act,icon(i)+`<span>${esc(title)}</span><small>${type}</small>`,'menu-item')).join('')||'<p>No matches found.</p>';
}
Object.assign(handlers,{
 compact:()=>ui('#frame').classList.add('compact'),
 go:hubGo,close:closeModal,drawer:()=>drawer(ui('#shade').hidden),
 theme:()=>{profile.darkMode=!profile.darkMode;document.body.classList.toggle('dark',profile.darkMode);saveProfile();sideNav();if(page==='settings')renderHub()},
 search:()=>{modal('Search StudyHub','<input id="lookup" type="search" aria-label="Search" placeholder="Find subjects, notes, tasks or tools" autofocus><div class="menu-list" id="results"></div>');searchResults();ui('#lookup').oninput=e=>searchResults(e.target.value)},
 account:()=>modal('My account',`<div class="identity">${avatar()}<div><strong>${esc(profile.username)}</strong><p>${loggedIn()?'Signed in':'Local workspace'} · Level ${getLevel()}</p></div></div>
 <div class="menu-list">${['profile','progress','settings'].map(id=>link(id,icon(routes[id][1])+routes[id][0],'menu-item')).join('')}
 ${loggedIn()?action('logout',icon('log-out')+'Sign out','menu-item'):link('login',icon('log-in')+'Sign in or create account','menu-item')}</div>`),
 inbox:()=>{
  const tasks=getPlannerTasks().filter(t=>!t.done&&t.date&&t.date<=dayKey());
  modal('Notifications',`<div class="menu-list">${tasks.map(t=>link('planner',icon('calendar-days')+`<span>${esc(t.title)}</span><small>${t.date===dayKey()?'Due today':'Overdue'}</small>`,'menu-item')).join('')||emptyState('bell','No overdue tasks or deadlines today.')}</div>${link('planner','Open planner '+icon('arrow-right',16))}`)
 }
});


