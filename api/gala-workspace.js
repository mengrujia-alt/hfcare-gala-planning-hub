module.exports=async function(req,res){

res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('X-Content-Type-Options','nosniff');

if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'});}

let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch{return res.status(400).json({error:'Invalid request'})}}

const token=b?.token,mode=b?.mode,action=b?.action;

if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||!['edit','view'].includes(mode)||!['read','revision','write'].includes(action))return res.status(403).json({error:'A valid private workspace link is required.'});

if(action==='write'&&mode!=='edit')return res.status(403).json({error:'Read-only link.'});

const baseUrl=process.env.HFCARE_SUPABASE_URL,apiKey=process.env.HFCARE_SUPABASE_PUBLISHABLE_KEY;
if(!baseUrl||!apiKey)return res.status(503).json({error:'Cloud workspace is not configured.'});
const headers={apikey:apiKey,Accept:'application/json',[mode==='edit'?'x-gala-edit':'x-gala-share']:token};

let path='hfcare_gala_workspace?id=eq.1&select='+(action==='revision'?'revision':action==='write'?'revision,updated_at':'state,revision,updated_at');

let opts={headers,cache:'no-store'};

if(action==='write'){const s=b.state;if(!Number.isSafeInteger(b.base)||b.base<0||!s||!Array.isArray(s.quotes)||s.quotes.length>500||!s.quotes.every(q=>q&&typeof q.id==='string'&&typeof q.product==='string'&&typeof q.name==='string'&&['CNY','CAD','USD'].includes(q.currency))||new Set(s.quotes.map(q=>q.id)).size!==s.quotes.length||JSON.stringify(s).length>4000000)return res.status(400).json({error:'Invalid or oversized workspace. Export a backup and check the data.'});path+='&revision=eq.'+b.base;opts={...opts,method:'PATCH',headers:{...headers,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({state:s,revision:b.base+1,updated_at:new Date().toISOString()})};}

try{const upstream=await fetch(baseUrl.replace(/\/+$/,'')+'/rest/v1/'+path,opts);if(!upstream.ok)return res.status(502).json({error:'Unable to connect to the workspace.'});const rows=await upstream.json();if(!Array.isArray(rows))return res.status(502).json({error:'Unexpected workspace response.'});if(action!=='write'&&rows.length!==1)return res.status(403).json({error:'This link is invalid or has expired.'});return res.status(200).json(rows)}catch{return res.status(502).json({error:'Unable to connect to the cloud.'})}

};
