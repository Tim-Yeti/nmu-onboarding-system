import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {encode} from 'next-auth/jwt';

// Only synthetic credentials and identities are used. No test bypass is added to the app.
const secret='nmu-integration-only-secret-never-use-in-production';
async function withServer(configuration, run) {
  const env={...process.env};
  for(const key of Object.keys(env))if(/^(AUTH_|NEXTAUTH_|GOOGLE_)/.test(key))delete env[key];
  const port=configuration==='missing'?3101:configuration==='partial'?3102:3103;
  const origin=`http://localhost:${port}`;
  Object.assign(env,{NODE_ENV:'production',AUTH_URL:origin});
  if(configuration!=='missing')env.AUTH_SECRET=secret;
  if(configuration==='complete')Object.assign(env,{AUTH_GOOGLE_ID:'nmu-integration.apps.googleusercontent.com',AUTH_GOOGLE_SECRET:'integration-only'});
  const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env,stdio:['ignore','pipe','pipe']});
  let logs='';server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
  try {
    let ready=false;
    for(let i=0;i<100;i++) {
      if(server.exitCode!==null)throw new Error(`Server exited: ${logs}`);
      try{const r=await fetch(origin);if(r.ok){ready=true;break;}}catch{}
      await delay(100);
    }
    assert.ok(ready,`Server should start: ${logs}`);
    await run(origin);
  } finally {
    server.kill('SIGTERM');
    await new Promise(resolve=>server.once('exit',resolve));
  }
}
for(const mode of ['missing','partial'])test(`${mode} OAuth configuration keeps login and demo usable`,()=>withServer(mode,async origin=>{
  const root=await fetch(origin);assert.equal(root.status,200);
  const html=await root.text();assert.match(html,/Google sign-in is not configured yet/);assert.match(html,/href="\/demo"/);assert.doesNotMatch(html,/<button[^>]*>Sign in with Google/);
  const demo=await fetch(`${origin}/demo`);assert.equal(demo.status,200);assert.match(await demo.text(),/Demo workspace/);
  for(const method of ['GET','POST']){
    const api=await fetch(`${origin}/api/auth/session`,{method});assert.equal(api.status,503);assert.match((await api.json()).error,/not configured/);
  }
}));
test('configured authentication exposes Google and enforces sessions, CSRF and sign-out',()=>withServer('complete',async origin=>{
  const root=await fetch(origin);assert.equal(root.status,200);assert.match(await root.text(),/Sign in with Google/);
  const providers=await fetch(`${origin}/api/auth/providers`);assert.equal(providers.status,200);
  const google=(await providers.json()).google;assert.equal(google.id,'google');assert.equal(google.callbackUrl,`${origin}/api/auth/callback/google`);
  assert.equal(await (await fetch(`${origin}/api/auth/session`)).json(),null);
  const jwt=await encode({token:{name:'NMU Integration Test',email:'nmu-test@example.invalid',sub:'integration-user'},secret,salt:'authjs.session-token'});
  const sessionCookie=`authjs.session-token=${jwt}`;
  const signed=await fetch(origin,{headers:{cookie:sessionCookie}});assert.equal(signed.status,200);const html=await signed.text();assert.match(html,/Sign out/);assert.match(html,/nmu-test@example.invalid/);
  const session=await (await fetch(`${origin}/api/auth/session`,{headers:{cookie:sessionCookie}})).json();assert.equal(session.user.email,'nmu-test@example.invalid');
  const csrf=await fetch(`${origin}/api/auth/csrf`);
  const csrfToken=(await csrf.json()).csrfToken;assert.ok(csrfToken);
  const csrfCookies=csrf.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
  const loggedOut=await fetch(`${origin}/api/auth/signout`,{method:'POST',redirect:'manual',headers:{cookie:`${sessionCookie}; ${csrfCookies}`,'content-type':'application/x-www-form-urlencoded','X-Auth-Return-Redirect':'1'},body:new URLSearchParams({csrfToken,callbackUrl:origin})});
  assert.equal(loggedOut.status,200);
  assert.ok(loggedOut.headers.getSetCookie().some(c=>c.startsWith('authjs.session-token=;')&&c.includes('Max-Age=0')),'Sign out must clear the session cookie');
  const after=await fetch(origin);assert.doesNotMatch(await after.text(),/Signed in as/);
  const tampered=await fetch(`${origin}/api/auth/session`,{headers:{cookie:'authjs.session-token=invalid'}});assert.equal(await tampered.json(),null);
  const denied=await fetch(`${origin}/api/auth/signout`,{method:'POST',redirect:'manual',headers:{cookie:sessionCookie,'content-type':'application/x-www-form-urlencoded'},body:'csrfToken=invalid'});assert.match(denied.headers.get('location')||'',/error=MissingCSRF/);
  const errorPage=await fetch(`${origin}/?error=AccessDenied`);assert.equal(errorPage.status,200);assert.match(await errorPage.text(),/Sign-in did not complete/);
  const demo=await fetch(`${origin}/demo`);assert.equal(demo.status,200);
}));
