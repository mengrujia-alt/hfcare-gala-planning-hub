(() => {

'use strict';

const params=new URLSearchParams(location.hash.slice(1));const linkMode=params.has('edit')?'edit':'view';const linkToken=params.get(linkMode==='edit'?'edit':'share')||'';const DRAFT_KEY='hfcare-gala-cloud-draft-v1';const DRAFT_OWNER='ace33e69-1aba-42ab-ac65-1162580f812b';

const blank=()=>({quotes:[],selected:[],shortlist:[],rates:{CNY:'',USD:'',CAD:1},budget:'',logistics:{packing:'',international:''}});

let role=null,revision=null,pending=false,busy=false,conflict=false,serial=0,timer=null,lastCloud='',lastError='';

const login=$('#galaLogin'),shell=$('#galaShell'),message=$('#galaLoginMessage');

function readStore(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}

function valid(s){return !!s&&Array.isArray(s.quotes)&&s.quotes.every(q=>q&&typeof q.id==='string'&&typeof q.product==='string'&&typeof q.name==='string'&&['CNY','USD','CAD'].includes(q.currency))&&new Set(s.quotes.map(q=>q.id)).size===s.quotes.length}

function normalize(s){return {...blank(),...s,rates:{CNY:'',USD:'',CAD:1,...s.rates},logistics:{packing:'',international:'',...s.logistics},selected:Array.isArray(s.selected)?s.selected:[],shortlist:Array.isArray(s.shortlist)?s.shortlist:[]}}

function localDraft(){if(role!=='admin')return;try{localStorage.setItem(DRAFT_KEY,JSON.stringify({uid:DRAFT_OWNER,revision,pending,state}));storageOK=true}catch{storageOK=false}}

async function api(path,opts={}){const action=opts.method==='PATCH'?'write':path.includes('select=revision')?'revision':'read';const payload={mode:linkMode,token:linkToken,action};if(action==='write'){payload.base=Number(new URLSearchParams(path.split('?')[1]).get('revision')?.replace('eq.',''));payload.state=opts.body.state}const res=await fetch('/api/gala-workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});const data=await res.json();if(!res.ok)throw Error(data?.error||'Cloud request failed.');return data;}

async function getWorkspace(){const rows=await api('hfcare_gala_workspace?id=eq.1&select=state,revision,updated_at');if(!Array.isArray(rows)||rows.length!==1||!valid(rows[0].state))throw Error('Cloud workspace unavailable or access denied.');return rows[0]}

function status(){const el=$('#saveStatus');if(!el)return;el.dataset.error=String(!!lastError||conflict);if(role==='viewer'){el.textContent='Read-only cloud workspace';return}el.textContent=conflict?'Conflict — export your draft, then refresh cloud':lastError?'Cloud save failed · '+(storageOK?'draft kept on this device':'export backup now') :busy?'Saving to cloud…':pending?'Unsynced changes · saving…':lastCloud?'Saved to cloud · '+new Date(lastCloud).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'Cloud workspace';}

window.galaStatus=status;

function applyRole(){const view=role==='viewer';$$('#content input,#content select,#content textarea,#content [data-act="edit"],#content [data-act="apply-qty"],#content [data-act="rates"],#content [data-act="quick-rate"],#content [data-act="import"],#add,#saveWorkspace').forEach(el=>{if(el.id!=='search')el.disabled=view});}

window.galaApplyRole=applyRole;

function queue(){clearTimeout(timer);if(role==='admin'&&!conflict)timer=setTimeout(()=>flush(),750)}

window.galaPersist=()=>{if(role!=='admin'){notify('This link has read-only access.');return false}state.lastSavedAt=new Date().toISOString();serial++;pending=true;lastError='';localDraft();status();queue();return true};

async function flush(){if(role!=='admin'||!pending||busy||conflict||revision===null)return;clearTimeout(timer);busy=true;lastError='';status();const n=serial,base=revision,snapshot=JSON.parse(JSON.stringify(state));try{const rows=await api('hfcare_gala_workspace?id=eq.1&revision=eq.'+base+'&select=revision,updated_at',{method:'PATCH',prefer:'return=representation',body:{state:snapshot,revision:base+1,updated_at:new Date().toISOString()}});if(!Array.isArray(rows)||rows.length!==1){conflict=true;lastError='A newer version exists or access was removed.';notify('Cloud version changed. Export your draft before refreshing.');return}revision=Number(rows[0].revision);lastCloud=rows[0].updated_at;pending=serial!==n;localDraft();}catch(e){lastError=e.message;notify('Cloud save failed. Your draft is '+(storageOK?'kept locally.':'not backed up; export it now.'))}finally{busy=false;status();if(pending&&!lastError&&!conflict)queue()}}

window.galaFlush=flush;

function loadRow(row){state=normalize(row.state);revision=Number(row.revision);lastCloud=row.updated_at;pending=false;conflict=false;lastError='';localDraft();render();status()}

async function connect(){if(!/^[a-f0-9]{64}$/.test(linkToken))throw Error('Please open the complete private Gala link. No login is required.');const row=await getWorkspace();role=linkMode==='edit'?'admin':'viewer';const draft=readStore(DRAFT_KEY);state=normalize(row.state);revision=Number(row.revision);lastCloud=row.updated_at;pending=false;conflict=false;lastError='';

if(role==='admin'&&draft?.uid===DRAFT_OWNER&&draft.pending&&valid(draft.state)){state=normalize(draft.state);revision=Number(draft.revision);pending=true;conflict=revision!==Number(row.revision);if(conflict)lastError='A newer cloud version exists.';if(!conflict)queue()}

localDraft();render();login.style.display='none';shell.style.display='grid';status();applyRole();}

$('#galaRefresh').onclick=async()=>{if(busy){notify('A cloud save is in progress.');return}if(pending&&!confirm('Replace your unsaved local draft with the latest cloud version? Export JSON first if you need to keep the draft.'))return;clearTimeout(timer);try{loadRow(await getWorkspace());notify('Latest cloud workspace loaded')}catch(e){notify(e.message)}};

window.addEventListener('beforeunload',e=>{if(pending&&!storageOK){e.preventDefault();e.returnValue=''}});

async function backgroundRefresh(){if(!role||pending||busy||conflict||document.hidden||$('#editor').open||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;try{const rows=await api('hfcare_gala_workspace?id=eq.1&select=revision');if(rows?.length===1&&Number(rows[0].revision)!==revision&&!pending&&!busy){const row=await getWorkspace();if(!pending&&!busy)loadRow(row)}}catch{}}

setInterval(backgroundRefresh,20000);

window.addEventListener('focus',backgroundRefresh);

(async()=>{try{await connect()}catch(e){role=null;message.textContent=e.message||'Unable to open the workspace.'}})();

})();
