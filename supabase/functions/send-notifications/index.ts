import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push";

const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  if(req.method!=="POST")return new Response("Method not allowed",{status:405,headers:cors});
  try{
    const url=Deno.env.get("SUPABASE_URL")!, serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader=req.headers.get("Authorization")||"";
    const adminClient=createClient(url,serviceKey);
    const token=authHeader.replace(/^Bearer\s+/i,"");
    const {data:{user},error:userError}=await adminClient.auth.getUser(token);
    if(userError||!user)return new Response("Unauthorized",{status:401,headers:cors});
    const {data:admin}=await adminClient.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
    if(!admin)return new Response("Forbidden",{status:403,headers:cors});
    webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT")!,Deno.env.get("VAPID_PUBLIC_KEY")!,Deno.env.get("VAPID_PRIVATE_KEY")!);
    const body=await req.json();
    const payload=JSON.stringify({title:String(body.title||"Город ЧУДЕС").slice(0,80),body:String(body.message||"На сайте появились обновления.").slice(0,180),url:String(body.url||"/")});
    const {data:subs,error}=await adminClient.from("push_subscriptions").select("endpoint,p256dh,auth");
    if(error)throw error;
    const stale:string[]=[];
    await Promise.all((subs||[]).map(async sub=>{
      try{await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},payload);}
      catch(err){if(err?.statusCode===404||err?.statusCode===410)stale.push(sub.endpoint);else console.error("Push delivery failed",err);}
    }));
    if(stale.length)await adminClient.from("push_subscriptions").delete().in("endpoint",stale);
    return new Response(JSON.stringify({sent:(subs||[]).length-stale.length,removed:stale.length}),{headers:{...cors,"Content-Type":"application/json"}});
  }catch(error){console.error(error);return new Response(JSON.stringify({error:error.message||"Push failed"}),{status:500,headers:{...cors,"Content-Type":"application/json"}});}
});