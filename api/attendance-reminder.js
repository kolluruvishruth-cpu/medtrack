import {createHash, timingSafeEqual} from 'node:crypto';

export function dailyMessage(appId, audience = 'medtrack-nightly', now = new Date()) {
  const date = new Date(now.getTime() + 330 * 60000).toISOString().slice(0,10);
  const delivery = new Date(`${date}T16:00:00Z`);
  if (now >= delivery) return null;
  const hex = createHash('sha256').update(`${appId}:${audience}:${date}`).digest('hex');
  const id = `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-a${hex.slice(17,20)}-${hex.slice(20,32)}`;
  return {
    app_id: appId, target_channel:'push', filters:[{field:'tag',key:'medtrack_reminder',relation:'=',value:'enabled'}],
    headings:{en:'Time to mark your attendance'},
    contents:{en:'A quick check-in before bed. Record today’s attendance in MedTrack.'},
    url:'https://medtrack-gems.vercel.app', send_after:delivery.toISOString(),
    ttl:3600, idempotency_key:id,
  };
}

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
  const secret=process.env.CRON_SECRET;
  const supplied=Buffer.from(req.headers.authorization || '');
  const expected=Buffer.from(`Bearer ${secret || ''}`);
  if(!secret || supplied.length!==expected.length || !timingSafeEqual(supplied,expected)) return res.status(401).json({error:'Unauthorized'});
  const appId=process.env.VITE_ONESIGNAL_APP_ID;
  const key=process.env.ONESIGNAL_API_KEY;
  if(!appId||!key) return res.status(503).json({error:'Notification setup is incomplete'});
  const body=dailyMessage(appId);
  if(!body) return res.status(200).json({status:'Too late to queue today; next scheduled run will queue tomorrow'});
  try {
    const response=await fetch('https://api.onesignal.com/notifications',{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:`Key ${key}`},
      body:JSON.stringify(body),signal:AbortSignal.timeout(15000),
    });
    const result=await response.json();
    if(response.ok && !result.id && Array.isArray(result.errors) && result.errors.some(error=>/not subscribed|no subscribed|no users|not players/i.test(error))) return res.status(200).json({status:'No subscribed phones yet'});
    if(!response.ok||!result.id) {
      console.error('Attendance push queue failed',{status:response.status});
      return res.status(502).json({error:'Push service did not accept the reminder'});
    }
    return res.status(200).json({status:'queued',delivery:body.send_after});
  } catch {
    console.error('Attendance push service could not be reached');
    return res.status(502).json({error:'Push service unavailable'});
  }
}
