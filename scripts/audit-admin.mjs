import { chromium } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { execFileSync } from 'node:child_process';
import { dirname,resolve } from 'node:path';
import fs from 'node:fs';
import { env } from './env.mjs';
env();
if(process.env.SUPABASE_SCHEMA!=='car_site_preview')throw Error('Admin audit fixtures require Preview');
const sql=query=>execFileSync(process.execPath,[resolve(dirname(process.execPath),'node_modules/supabase/dist/supabase.js'),'db','query','--remote=dnxsksdoipdctstpqtsa','--yes',query,'-o','json'],{stdio:'pipe'});
const service=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
const link=await service.auth.admin.generateLink({type:'magiclink',email:'fuyang854771076@gmail.com'});
if(link.error)throw link.error;
const cookies=[];
const auth=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{cookieOptions:{name:'car-site-auth'},cookies:{getAll:()=>[],setAll:items=>{cookies.push(...items);}}});
const verified=await auth.auth.verifyOtp({token_hash:link.data.properties.hashed_token,type:'magiclink'});
if(verified.error)throw verified.error;
const claims=JSON.parse(Buffer.from(verified.data.session.access_token.split('.')[1],'base64url'));
if(!/^[a-f0-9-]{36}$/.test(claims.session_id)||!/^[a-f0-9-]{36}$/.test(claims.sub))throw Error('Invalid fixture');
sql(`insert into car_site_preview_private.google_sessions(session_id,user_id) values('${claims.session_id}','${claims.sub}')`);
const base=process.env.AUDIT_BASE_URL||'http://localhost:4179';
const browser=await chromium.launch({headless:true});
try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addCookies(cookies.map(c=>({name:c.name,value:c.value,domain:'localhost',path:'/',sameSite:'Lax'})));
  const page=await context.newPage();
  const resources=['dashboard','vehicles','categories','body_types','brands','fuels','transmissions','drive_types','parts','part_categories','inquiries','pages','news','faq','faq_categories','process','media','contacts','settings','translations'];
  const rows=[];
  for(const resource of resources){
    const start=Date.now();
    const ready=page.waitForResponse(r=>r.url().includes('/api/admin/'+(resource==='dashboard'?'stats':resource)+'?')||resource==='dashboard'&&r.url().endsWith('/api/admin/stats'));
    await page.goto(base+(resource==='dashboard'?'/admin':'/admin/'+resource),{waitUntil:'domcontentloaded'});
    const api=await ready;const data=await api.json();
    await page.waitForFunction(()=>!document.querySelector('.admin-empty[role="status"]'));
    rows.push({resource,status:api.status(),panelReadyMs:Date.now()-start,records:data.data?.length??null,total:data.total??null,apiBytes:(await api.body()).length});
    if(resource==='vehicles'||resource==='contacts')await page.screenshot({path:`reports/admin-${resource}.png`,fullPage:false});
    if(resource==='settings'){
      await page.getByRole('button',{name:'编辑 SEO 与网站元数据',exact:true}).click();
      await page.getByRole('dialog').waitFor();
      await page.screenshot({path:'reports/admin-site-settings.png',fullPage:false});
      await page.getByRole('button',{name:'关闭编辑',exact:true}).click();
    }
  }
  fs.writeFileSync('reports/performance-admin.json' ,JSON.stringify({capturedAt:new Date().toISOString(),base,environment:'Local production build, Preview trusted session fixture, no throttle',pages:rows},null,2));
  console.log(JSON.stringify(rows));
}finally{
  await browser.close();sql(`delete from car_site_preview_private.google_sessions where session_id='${claims.session_id}'`);await auth.auth.signOut({scope:'local'});
}
