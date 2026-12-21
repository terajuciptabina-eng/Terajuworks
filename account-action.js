(() => {
 const API='https://auth.terajuworks.hellogomogie.com';
 const token=new URLSearchParams(location.search).get('token')||'';
 const status=document.getElementById('status');
 const form=document.getElementById('passwordForm');
 const password=document.getElementById('password');
 const confirm=document.getElementById('confirmPassword');
 const submit=document.getElementById('submit');
 const path=location.pathname.toLowerCase();
 const mode=path.includes('activate-account')?'activate':path.includes('reset-password')?'reset':'verify';
 const say=(message,ok=false)=>{status.textContent=message;status.className=ok?'success':'error';};
 const post=async(endpoint,body)=>{const r=await fetch(API+endpoint,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||d.message||'Unable to complete request.');return d;};
 if(mode==='verify'){
  form.hidden=true;
  if(!token){if(new URLSearchParams(location.search).get('sent')==='1'){say('Check your inbox. We sent a verification link to the email address on your account.',true);return;}say('Verification link is missing or invalid.');return;}
  post('/auth/verify',{token}).then(()=>{say('Email verified successfully. You can now sign in to your workspace.',true);}).catch(e=>say(e.message));
  return;
 }
 if(!token){say('This link is missing or invalid.');form.hidden=true;return;}
 document.getElementById('heading').textContent=mode==='activate'?'Activate your existing account':'Reset your password';
 document.getElementById('intro').textContent=mode==='activate'?'Choose a password to activate your existing TERAJUWORKS account. Your account ID and saved data will remain unchanged.':'Choose a new password for your TERAJUWORKS account.';
 submit.addEventListener('click',async e=>{
  e.preventDefault();
  if(password.value.length<9)return say('Password must contain at least 9 characters.');
  if(password.value!==confirm.value)return say('Passwords do not match.');
  submit.disabled=true;submit.textContent='Please wait…';
  try{
   const d=await post(mode==='activate'?'/auth/activate-legacy':'/auth/reset',{token,password:password.value});
   say(mode==='activate'?'Account activated. Opening your workspace…':'Password updated. You can now sign in.',true);
   if(mode==='activate'){const page=d.account?.role==='contractor'?'contractor.html':'homeowner.html';setTimeout(()=>location.assign(page),900);}
   else setTimeout(()=>location.assign('homeowner.html'),1200);
  }catch(err){say(err.message);}
  finally{submit.disabled=false;submit.textContent=mode==='activate'?'Activate account':'Save new password';}
 });
})();