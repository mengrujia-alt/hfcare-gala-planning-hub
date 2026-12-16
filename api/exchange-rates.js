module.exports=async function(req,res){if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}

try{const upstream=await fetch('https://www.bankofcanada.ca/valet/observations/FXCNYCAD,FXUSDCAD/json?recent=5',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});if(!upstream.ok)throw Error('Bank of Canada unavailable');

const data=await upstream.json();const rows=(data.observations||[]).filter(o=>/^\d{4}-\d{2}-\d{2}$/.test(o.d)&&Number(o.FXCNYCAD?.v)>0&&Number(o.FXUSDCAD?.v)>0).sort((a,b)=>b.d.localeCompare(a.d));if(!rows.length)throw Error('Missing observations');

const row=rows[0];res.setHeader('Cache-Control','public, max-age=300, s-maxage=3600, stale-while-revalidate=300');return res.status(200).json({date:row.d,CNY:Number(row.FXCNYCAD.v),USD:Number(row.FXUSDCAD.v),source:'Bank of Canada'});

}catch{res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'Exchange rate source temporarily unavailable'});}

};
