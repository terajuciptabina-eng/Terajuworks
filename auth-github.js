(() => {
  const role = document.body.dataset.role;
  if (!role) return;
  const AUTH_API_BASE = 'https://auth.hellogomogie.com';
  // Account API requests must pass through the authenticated gateway. The data API
  // rejects direct browser requests because it requires the gateway's proxy secret.
  const API_BASE = AUTH_API_BASE;
  const isHomeowner = role === 'homeowner';
  const idKey = isHomeowner ? 'homeownerId' : 'contractorId';
  const storageKey = `teraju.${role}.github.v1`;
  const form = document.getElementById(isHomeowner ? 'homeownerAuth' : 'contractorLogin');
  const signInTab = document.getElementById('signInTab'), signUpTab = document.getElementById('signUpTab');
  const idInput = document.getElementById(isHomeowner ? 'homeownerIdInput' : 'contractorIdInput');
  const nameInput = document.getElementById(isHomeowner ? 'homeownerNameInput' : 'contractorNameInput');
  const emailInput = document.getElementById('accountEmailInput'), phoneInput = document.getElementById('accountPhoneInput'), countryInput = document.getElementById('accountCountryInput');
  const countryField = document.getElementById('accountCountryField');
  const DIAL_CODES = { MY:'60', SG:'65', ID:'62', TH:'66', PH:'63', VN:'84', BN:'673' };
  const normalizePhoneForCountry = (value, country) => { const digits=String(value||'').replace(/\D/g,''); const dial=DIAL_CODES[country]||''; if(!dial||!digits)return ''; if(String(value||'').trim().startsWith('+'))return '+'+digits; if(digits.startsWith(dial))return '+'+digits; return '+'+dial+digits.replace(/^0+/, ''); };
  const idField = document.getElementById(isHomeowner ? 'homeownerIdField' : 'contractorIdField'), nameField = document.getElementById(isHomeowner ? 'homeownerNameField' : 'contractorNameField');
  const button = document.getElementById('authButton'), title = document.getElementById('authTitle'), description = document.getElementById('authDescription'), error = document.getElementById('authError'), generated = document.getElementById('authGeneratedId');
  const panel = document.getElementById('authPanel') || document.getElementById('loginPanel'), portal = document.getElementById('portal'), welcome = document.getElementById('welcome'), buildLink = document.getElementById('buildLink'), renoLink = document.getElementById('renoLink');
  const workspaceAccountIdValue = document.getElementById('workspaceAccountIdValue');
  const profileButton = document.getElementById('profileButton'), profileModal = document.getElementById('profileModal'), profileClose = document.getElementById('profileClose'), profileCancel = document.getElementById('profileCancel'), profileSave = document.getElementById('profileSave'), profileUseBranding = document.getElementById('profileUseBranding'), profileResetBranding = document.getElementById('profileResetBranding'), profileStatus = document.getElementById('profileStatus'), profileLogoInput = document.getElementById('profileLogoInput'), profileLogoWrap = document.getElementById('profileLogoWrap');
  const profileAccountId = document.getElementById('profileAccountId'), homeProfileAccountId = document.getElementById('homeProfileAccountId');
  const profileCountry = document.getElementById('profileCountry');
  const profileFields = { name: document.getElementById('profileName'), registrationNo: document.getElementById('profileRegistration'), phone: document.getElementById('profilePhone'), address: document.getElementById('profileAddress'), email: document.getElementById('profileEmail'), website: document.getElementById('profileWebsite') };
  const homeProfileButton = document.getElementById('homeProfileButton'), homeProfileModal = document.getElementById('homeProfileModal'), homeProfileClose = document.getElementById('homeProfileClose'), homeProfileCancel = document.getElementById('homeProfileCancel'), homeProfileSave = document.getElementById('homeProfileSave'), homeProfileStatus = document.getElementById('homeProfileStatus');
  const homeProfileFields = { name: document.getElementById('homeProfileName'), phone: document.getElementById('homeProfilePhone'), email: document.getElementById('homeProfileEmail'), propertyAddress: document.getElementById('homeProfileAddress'), propertyType: document.getElementById('homeProfilePropertyType'), projectNotes: document.getElementById('homeProfileNotes') };
  let currentRecord = null, profileLogoDataUrl = '';
  let mode = 'signup';
  const getLocal = () => { try { return JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { return null; } };
  // GitHub is the source of truth. Browser storage is only a small convenience cache,
  // never a prerequisite for signing in. Do not cache planner records or embedded logo data.
  const setLocal = record => {
    const id = String(record?.[idKey] || '').trim().toUpperCase();
    if (!id) return false;
    const sourceProfile = record?.profile && typeof record.profile === 'object' ? record.profile : {};
    const profile = {};
    const profileFieldsToCache = isHomeowner
      ? ['name', 'phone', 'email', 'propertyAddress', 'propertyType', 'projectNotes']
      : ['name', 'registrationNo', 'phone', 'address', 'email', 'website', 'previewBrandingMode', 'previewBrandingConfigured', 'contractorProfileConfigured'];
    profileFieldsToCache.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(sourceProfile, key)) profile[key] = sourceProfile[key];
    });
    const cache = {
      schemaVersion: record.schemaVersion || 1,
      recordType: record.recordType || 'user-account',
      role,
      country: String(record.country || '').trim().toUpperCase(),
      [idKey]: id,
      profile,
      state: record.state || 'active',
      createdAt: record.createdAt || '',
      updatedAt: record.updatedAt || ''
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(cache));
      return true;
    } catch (storageError) {
      // A full/disabled browser cache must not turn a successful server login into a failure.
      console.warn('TerajuWorks account cache skipped:', storageError?.name || 'StorageError');
      return false;
    }
  };
  const trackEvent = (name, extra = {}) => { try { if (typeof window.TERAJU_GA_EVENT === 'function') window.TERAJU_GA_EVENT(name, Object.fromEntries(Object.entries({ role, ...extra }).filter(([,v]) => v !== undefined && v !== ''))); } catch {} };
  const setError = message => { error.textContent = message; error.classList.remove('hidden'); };
  const clearError = () => { error.textContent = ''; error.classList.add('hidden'); };
  const escapeHtml = value => String(value ?? '').replace(/[&<>\"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '\"':'&quot;', "'":'&#39;' }[char]));
  const validEmail = value => {
    const email = String(value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return false;
    return !new Set(['a@b.com', 'test@test.com', 'abc@abc.com', 'test@example.com', 'user@example.com']).has(email);
  };
  const normalizePhone = value => String(value || '').replace(/[\s().-]/g, '');
  const validPhone = (value, country = '') => {
    const normalized = normalizePhoneForCountry(value, country);
    const dial = DIAL_CODES[country];
    if (!normalized || !dial || !normalized.startsWith('+' + dial)) return false;
    const national = normalized.slice(dial.length + 1);
    if (!/^\d{7,12}$/.test(national) || /^(\d)\1+$/.test(national)) return false;
    if (country === 'MY' && national === '123456789') return false;
    return true;
  };


  const passwordField = document.createElement('label');
  passwordField.className = 'block';
  passwordField.id = 'accountPasswordField';
  passwordField.innerHTML = '<span class="mb-2 block text-sm font-semibold">Password</span><input id="accountPasswordInput" type="password" minlength="9" autocomplete="new-password" required class="w-full rounded-2xl border border-slate-300 bg-white/90 px-4 py-3 outline-none transition focus:border-[#b58a3a] focus:ring-2 focus:ring-[#b58a3a]/15" placeholder="At least 9 characters"><span class="mt-1 block text-xs text-slate-500" id="passwordHint">Minimum 9 characters.</span>';
  const passwordInput = passwordField.querySelector('input');
  const passwordConfirmField = document.createElement('label');
  passwordConfirmField.className = 'block';
  passwordConfirmField.id = 'accountPasswordConfirmField';
  passwordConfirmField.innerHTML = '<span class="mb-2 block text-sm font-semibold">Confirm password</span><input id="accountPasswordConfirmInput" type="password" minlength="9" autocomplete="new-password" required class="w-full rounded-2xl border border-slate-300 bg-white/90 px-4 py-3 outline-none transition focus:border-[#b58a3a] focus:ring-2 focus:ring-[#b58a3a]/15" placeholder="Enter password again">';
  const passwordConfirmInput = passwordConfirmField.querySelector('input');
  const oauthActions = document.createElement('div');
  oauthActions.id = 'oauthActions';
  oauthActions.className = 'grid grid-cols-2 gap-2';
  oauthActions.innerHTML = '<button type="button" id="googleAuthButton" class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-semibold text-slate-800"><svg aria-hidden="true" viewBox="0 0 48 48" class="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.9c-.58 2.96-2.25 5.48-4.73 7.18l7.65 5.94c4.46-4.12 7.16-10.2 7.16-17.59z"/><path fill="#FBBC05" d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.98-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.43-4.85 2.28-8.25 2.28-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Continue with Google</span></button><button type="button" id="facebookAuthButton" class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-semibold text-slate-800"><svg aria-hidden="true" viewBox="0 0 24 24" class="h-5 w-5" fill="#1877F2"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.195 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.49 0-1.956.93-1.956 1.885v2.266h3.328l-.532 3.49h-2.796V24C19.612 23.195 24 18.1 24 12.073z"/></svg><span>Continue with Facebook</span></button>';
  const accountHelp = document.createElement('div');
  accountHelp.id = 'accountHelpActions';
  accountHelp.className = 'flex flex-wrap justify-between gap-3 text-xs';
  accountHelp.innerHTML = '<button type="button" id="forgotPasswordButton" class="font-semibold text-slate-600 underline">Forgot password?</button><button type="button" id="resendVerificationButton" class="font-semibold text-slate-600 underline">Resend activation email</button>';
  const submitButton = document.getElementById('authButton');
  form.insertBefore(passwordField, submitButton);
  form.insertBefore(passwordConfirmField, submitButton);
  form.insertBefore(oauthActions, submitButton);
  form.insertBefore(accountHelp, submitButton);
  async function authRequest(path, body) {
    const response = await fetch(AUTH_API_BASE + path, { method: body ? 'POST' : 'GET', credentials:'include', headers: body ? {'Content-Type':'application/json'} : {}, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
    if (!response) throw new Error('Secure account service is not reachable yet.');
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.message || 'Account request failed.');
    return data;
  }
  function startOAuth(provider) { window.location.assign(AUTH_API_BASE + '/auth/oauth/' + provider + '?role=' + encodeURIComponent(role)); }
  document.getElementById('googleAuthButton').addEventListener('click', () => startOAuth('google'));
  document.getElementById('facebookAuthButton').addEventListener('click', () => startOAuth('facebook'));
  document.getElementById('forgotPasswordButton').addEventListener('click', async () => {
    const email = String(emailInput?.value || '').trim().toLowerCase();
    if (!validEmail(email)) return setError('Enter your registered email address first.');
    try { await authRequest('/auth/forgot', { role, email }); clearError(); alert('If the account exists, password reset instructions will be emailed.'); }
    catch (err) { setError(err.message); }
  });
  document.getElementById('resendVerificationButton').addEventListener('click', async () => {
    const email = String(emailInput?.value || '').trim().toLowerCase();
    if (!validEmail(email)) return setError('Enter your registered email address first.');
    try { await authRequest('/auth/resend-verification', { role, email }); clearError(); alert('If the account requires verification, an activation email will be sent.'); }
    catch (err) { setError(err.message); }
  });

  if (emailInput) { emailInput.type = 'email'; emailInput.autocomplete = 'email'; }
  if (phoneInput) { phoneInput.type = 'tel'; phoneInput.autocomplete = 'tel'; phoneInput.inputMode = 'tel'; phoneInput.placeholder = 'Enter your local phone number'; }

  function setMode(next) {
    mode = next; clearError(); generated.classList.add('hidden'); const signup = next === 'signup';
    title.textContent = signup ? `Create ${isHomeowner ? 'homeowner' : 'contractor'} account` : `${isHomeowner ? 'Homeowner' : 'Contractor'} sign in`;
    description.textContent = signup ? `Create your ${isHomeowner ? 'home project' : 'contractor'} workspace.` : 'Sign in securely using your registered email and password.';
    idField.classList.add('hidden'); nameField.classList.toggle('hidden', !signup); emailInput?.parentElement.classList.remove('hidden'); phoneInput?.parentElement.classList.toggle('hidden', !signup); countryField?.classList.toggle('hidden', !signup); passwordField.classList.remove('hidden'); passwordConfirmField.classList.toggle('hidden', !signup); passwordConfirmInput.required = signup; passwordConfirmInput.autocomplete = 'new-password'; passwordInput.autocomplete = signup ? 'new-password' : 'current-password'; document.getElementById('passwordHint').textContent = signup ? 'Minimum 9 characters.' : 'Enter your account password.'; oauthActions.classList.remove('hidden'); accountHelp.classList.toggle('hidden', signup); if(countryInput) countryInput.required = signup;
    idInput.required = false; nameInput.required = signup; if (emailInput) emailInput.required = true; if (phoneInput) phoneInput.required = signup; passwordInput.required = true; passwordInput.minLength = signup ? 9 : 1; button.textContent = signup ? 'Create workspace' : 'Enter workspace';
    signInTab.className = signup ? 'rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500' : 'tab-active rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-950';
    signUpTab.className = signup ? 'tab-active rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-950' : 'rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500';
  }
  function showSignupPopup(record, emailSent, email, whatsappUrl, activationSent = false) {
    // Signup confirmation must never sit above or block the Contractor Profile onboarding modal.
    const existing = document.getElementById('terajuSignupPopup');
    existing?.remove();
    const label = isHomeowner ? 'Homeowner' : 'Contractor';
    const popup = document.createElement('aside');
    popup.id = 'terajuSignupPopup';
    popup.setAttribute('role', 'status');
    popup.setAttribute('aria-live', 'polite');
    popup.style.cssText = 'position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:900;width:min(92vw,420px);max-height:42vh;overflow:auto;padding:14px 16px;border:1px solid #d9c49a;border-radius:16px;background:rgba(255,255,255,.98);box-shadow:0 12px 34px rgba(15,23,42,.16);font-family:inherit;color:#0f172a;opacity:0;transform:translateY(8px);transition:opacity .2s ease,transform .2s ease';
    const note = activationSent
      ? 'Activation link sent to ' + escapeHtml(email) + '. Open it to verify your email and activate your account.'
      : 'Your account was created, but the activation email could not be sent. Switch to Sign in and use Resend activation email.';
    const noteClass = activationSent ? 'color:#166534' : 'color:#b45309';
    const idNote = emailSent ? 'Your account ID notice was also emailed.' : 'The account ID email was not sent; keep the ID shown above.';
    popup.innerHTML = '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px"><div style="min-width:0"><div style="font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#64748b">Account created</div><div style="margin-top:5px;font-size:13px;font-weight:700">Your ' + label + ' ID</div><div style="margin-top:3px;font-size:19px;font-weight:800;letter-spacing:.04em;overflow-wrap:anywhere">' + escapeHtml(record[idKey]) + '</div><div style="margin-top:6px;font-size:11px;line-height:1.45;' + noteClass + '">' + note + '</div><div style="margin-top:5px;font-size:10px;line-height:1.4;color:#64748b">' + idNote + '</div></div><button type="button" id="terajuSignupPopupClose" aria-label="Dismiss account confirmation" style="flex:0 0 auto;width:32px;height:32px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;color:#475569;font-size:20px;line-height:1">×</button></div>' +
      (whatsappUrl ? '<a href="' + escapeHtml(whatsappUrl) + '" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:10px;padding:9px 12px;border-radius:10px;background:#166534;color:#fff;text-align:center;font-size:12px;font-weight:700;text-decoration:none">Continue to WhatsApp in a new tab ↗</a>' : '<div style="margin-top:8px;font-size:11px;color:#64748b">Check your inbox to activate your account. You can close this notice after saving your ID.</div>');
    document.body.appendChild(popup);
    popup.querySelector('#terajuSignupPopupClose')?.addEventListener('click', () => popup.remove());
    const whatsappLink = popup.querySelector('a[href^="https://wa.me/"]');
    if (whatsappLink) {
      // Open WhatsApp directly from the tap (user gesture), then dismiss the signup notice
      // when the user returns to this tab or when the tab becomes visible again.
      whatsappLink.addEventListener('click', () => {
        popup.dataset.whatsappOpened = '1';
        window.setTimeout(() => {
          if (popup.isConnected && popup.dataset.whatsappOpened === '1') popup.remove();
        }, 900);
      }, { once: true });
      const dismissOnReturn = () => {
        if (popup.dataset.whatsappOpened === '1' && document.visibilityState === 'visible') {
          popup.remove();
          window.removeEventListener('focus', dismissOnFocus);
          document.removeEventListener('visibilitychange', dismissOnReturn);
          window.removeEventListener('pageshow', dismissOnReturn);
        }
      };
      const dismissOnFocus = () => dismissOnReturn();
      document.addEventListener('visibilitychange', dismissOnReturn);
      window.addEventListener('focus', dismissOnFocus);
      window.addEventListener('pageshow', dismissOnReturn);
    }
    requestAnimationFrame(() => { popup.style.opacity = '1'; popup.style.transform = 'translateY(0)'; });
  }
  function openSignupWhatsApp(record, name, phone) {
    const normalizedPhone = normalizePhone(phone);
    const recipient = normalizePhoneForCountry(record?.profile?.phone || phone, record?.country || countryInput?.value || '').replace(/^\+/, '');
    if (!recipient) throw new Error('A valid registered phone number is required to open WhatsApp.');
    const id = record?.[idKey] || '';
    const label = isHomeowner ? 'HOMEOWNER' : 'CONTRACTOR';
    const workspaceUrl = isHomeowner
      ? 'https://terajuworks.hellogomogie.com/homeowner.html'
      : 'https://terajuworks.hellogomogie.com/contractor.html';
    const message = `Hello ${name},

Thank you for registering with TERAJU WORKS ${label} WORKSPACE.
Your registration has been received successfully. Your account has been assigned the following reference number for your log in:

${id}.

Please keep this reference number for your records. Happy log in 😇

${workspaceUrl}`;
    return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
  }
  function showPortal(record) {
    currentRecord = record; setLocal(record); panel.classList.add('hidden'); portal.classList.remove('hidden'); const id = record[idKey];
    welcome.innerHTML = `<span class=\"block\">Welcome, ${escapeHtml(record.profile?.name || '')}.</span>`;
    if (workspaceAccountIdValue) workspaceAccountIdValue.textContent = id;
    if (buildLink) buildLink.href = `quotations.html?audience=${role}&role=${role}&${idKey}=${encodeURIComponent(id)}&id=${encodeURIComponent(id)}&plannerType=build`;
    if (renoLink) renoLink.href = `quotations.html?audience=${role}&role=${role}&${idKey}=${encodeURIComponent(id)}&id=${encodeURIComponent(id)}&plannerType=renovation`;
  }
  function setProfileStatus(message, type='error') {
    if (!profileStatus) return;
    profileStatus.textContent = message;
    profileStatus.style.display = message ? 'block' : 'none';
    profileStatus.style.background = type === 'success' ? '#f0fdf4' : '#fff1f2';
    profileStatus.style.color = type === 'success' ? '#166534' : '#be123c';
  }
  function renderProfileLogo(dataUrl) {
    if (!profileLogoWrap) return;
    if (dataUrl) {
      profileLogoWrap.className = '';
      profileLogoWrap.innerHTML = '<img src="' + escapeHtml(dataUrl) + '" alt="Company logo">';
    } else {
      profileLogoWrap.className = 'profile-logo-empty';
      profileLogoWrap.textContent = 'No logo uploaded';
    }
  }
  function setHomeProfileStatus(message, type='error') {
    if (!homeProfileStatus) return;
    homeProfileStatus.textContent = message;
    homeProfileStatus.style.display = message ? 'block' : 'none';
    homeProfileStatus.style.background = type === 'success' ? '#f0fdf4' : '#fff1f2';
    homeProfileStatus.style.color = type === 'success' ? '#166534' : '#be123c';
  }
  function openHomeProfile(record) {
    if (!homeProfileModal || role !== 'homeowner') return;
    if (homeProfileAccountId) homeProfileAccountId.value = record?.[idKey] || '';
    const p = record?.profile || {};
    Object.entries(homeProfileFields).forEach(([key, input]) => { if (input) input.value = p[key] || ''; });
    setHomeProfileStatus('');
    homeProfileModal.classList.add('open');
    homeProfileModal.setAttribute('aria-hidden','false');
  }
  function closeHomeProfile() {
    homeProfileModal?.classList.remove('open');
    homeProfileModal?.setAttribute('aria-hidden','true');
    setHomeProfileStatus('');
  }
  async function saveHomeProfile() {
    if (!currentRecord || role !== 'homeowner') return;
    const profile = {};
    Object.entries(homeProfileFields).forEach(([key, input]) => { profile[key] = input?.value.trim() || ''; });
    if (!profile.name) return setHomeProfileStatus('Name is required.');
    if (!validEmail(profile.email)) return setHomeProfileStatus('Please use a valid email address.');
    if (!validPhone(profile.phone, currentRecord?.country || getLocal()?.country || '')) return setHomeProfileStatus('Please enter a valid phone number for your account country.');
    homeProfileSave.disabled = true;
    homeProfileSave.textContent = 'Saving…';
    setHomeProfileStatus('');
    try {
      const response = await fetch(API_BASE + '/api/auth', { method:'PATCH', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ role:'homeowner', id:currentRecord[idKey], profile }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to save homeowner profile.');
      currentRecord = data.record || { ...currentRecord, profile:{ ...(currentRecord.profile||{}), ...profile } };
      setLocal(currentRecord);
      welcome.innerHTML = '<span class="block">Welcome, ' + escapeHtml(currentRecord.profile?.name || '') + '.</span>';
      setHomeProfileStatus('Profile saved successfully.', 'success');
      setTimeout(closeHomeProfile, 650);
      trackEvent('homeowner_profile_saved');
    } catch (err) {
      setHomeProfileStatus(err.message || 'Unable to save homeowner profile.');
    } finally {
      homeProfileSave.disabled = false;
      homeProfileSave.textContent = 'Save Profile';
    }
  }
  homeProfileButton?.addEventListener('click', () => openHomeProfile(currentRecord), true);
  homeProfileClose?.addEventListener('click', closeHomeProfile, true);
  homeProfileCancel?.addEventListener('click', closeHomeProfile, true);
  homeProfileModal?.addEventListener('click', event => { if (event.target === homeProfileModal) closeHomeProfile(); }, true);

  function openProfile(record, options = {}) {
    if (!profileModal || role !== 'contractor') return;
    const onboarding = options.onboarding === true;
    const onboardingNote = document.getElementById('profileOnboardingNote');
    if (onboardingNote) onboardingNote.style.display = onboarding ? 'block' : 'none';
    if (profileCancel) profileCancel.textContent = onboarding ? 'Skip for now' : 'Cancel';
    if (profileAccountId) profileAccountId.value = record?.[idKey] || '';
    const countryNames = { MY: 'Malaysia', SG: 'Singapore', ID: 'Indonesia', TH: 'Thailand', PH: 'Philippines', VN: 'Vietnam', BN: 'Brunei' };
    if (profileCountry) profileCountry.value = countryNames[String(record?.country || getLocal()?.country || '').toUpperCase()] || 'Country not set';
    const p = record?.profile || {};
    Object.entries(profileFields).forEach(([key, input]) => { if (input) input.value = p[key] || ''; });
    profileLogoDataUrl = p.logoDataUrl || '';
    renderProfileLogo(profileLogoDataUrl);
    if (profileLogoInput) profileLogoInput.value = '';
    setProfileStatus('');
    profileModal.classList.add('open');
    profileModal.setAttribute('aria-hidden','false');
  }
  function closeProfile() {
    const onboardingNote = document.getElementById('profileOnboardingNote');
    if (onboardingNote) onboardingNote.style.display = 'none';
    if (profileCancel) profileCancel.textContent = 'Cancel';
    profileModal?.classList.remove('open');
    profileModal?.setAttribute('aria-hidden','true');
    setProfileStatus('');
  }
  function compressLogoDataUrl(dataUrl) {
    return new Promise(resolve => {
      if (!dataUrl || dataUrl.length <= 300000) return resolve(dataUrl || '');
      const img = new Image();
      img.onload = () => {
        const maxSide = 800;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let out = canvas.toDataURL('image/webp', 0.78);
        if (out.length > 350000) out = canvas.toDataURL('image/jpeg', 0.72);
        resolve(out);
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function saveProfile() {
    if (!currentRecord || role !== 'contractor') return;
    const profile = {};
    Object.entries(profileFields).forEach(([key, input]) => { profile[key] = input?.value.trim() || ''; });
    profile.logoDataUrl = await compressLogoDataUrl(profileLogoDataUrl || '');
    profile.contractorProfileConfigured = true;
    profileLogoDataUrl = profile.logoDataUrl;
    renderProfileLogo(profileLogoDataUrl);
    if (!profile.name) return setProfileStatus('Company / Contractor Name is required.');
    if (!validEmail(profile.email)) return setProfileStatus('Please enter a valid email address.');
    if (!validPhone(profile.phone, getLocal()?.country || '')) return setProfileStatus('Please enter a valid phone number for your account country.');
    if (profile.logoDataUrl.length > 900000) return setProfileStatus('Logo image is too large. Please use a smaller image.');
    profileSave.disabled = true; profileSave.textContent = 'Saving…'; setProfileStatus('');
    try {
      const response = await fetch(API_BASE + '/api/auth', { method:'PATCH', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ role:'contractor', id:currentRecord[idKey], profile }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to save contractor profile.');
      currentRecord = data.record || { ...currentRecord, profile:{ ...(currentRecord.profile||{}), ...profile } };
      setLocal(currentRecord);
      welcome.innerHTML = '<span class="block">Welcome, ' + escapeHtml(currentRecord.profile?.name || '') + '.</span>';
      setProfileStatus('Profile saved successfully.', 'success');
      setTimeout(closeProfile, 650);
      trackEvent('contractor_profile_saved');
    } catch (err) {
      setProfileStatus(err.message || 'Unable to save contractor profile.');
    } finally {
      profileSave.disabled = false; profileSave.textContent = 'Save Profile'; 
    }
  }
  profileButton?.addEventListener('click', () => openProfile(currentRecord), true);
  profileClose?.addEventListener('click', closeProfile, true);
  profileCancel?.addEventListener('click', closeProfile, true);
  profileModal?.addEventListener('click', event => { if (event.target === profileModal) closeProfile(); }, true);
  profileLogoInput?.addEventListener('change', () => {
    const file = profileLogoInput.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return setProfileStatus('Please choose a PNG, JPG or WEBP image.');
    if (file.size > 5000000) return setProfileStatus('Logo image is too large. Please choose a smaller file.');
    const reader = new FileReader();
    reader.onload = async () => { profileLogoDataUrl = await compressLogoDataUrl(String(reader.result || '')); renderProfileLogo(profileLogoDataUrl); setProfileStatus(''); };
    reader.readAsDataURL(file);
  });
  async function useContractorProfileBranding() {
    if (!currentRecord || role !== 'contractor') return;
    const profile = currentRecord.profile || {};
    if (profile.contractorProfileConfigured !== true) {
      setProfileStatus('Save your Contractor Profile first before using it in Preview.');
      return;
    }
    if (!profile.name || !profile.logoDataUrl) {
      setProfileStatus('Complete your Contractor Profile first, including your company logo.');
      return;
    }
    profileUseBranding.disabled = true;
    profileUseBranding.textContent = 'Applying…';
    setProfileStatus('');
    try {
      const response = await fetch(API_BASE + '/api/auth', {
        method:'PATCH',
        credentials:'include',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          role:'contractor',
          id:currentRecord[idKey],
          profile:{
            previewBrandingMode:'custom',
            previewBrandingConfigured:true
          }
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to activate Company Profile for Preview.');
      currentRecord = data.record || currentRecord;
      setLocal(currentRecord);
      setProfileStatus('Company Profile is now active for Cost Estimate Preview.', 'success');
      trackEvent('contractor_preview_branding_custom');
    } catch (err) {
      setProfileStatus(err.message || 'Unable to activate Company Profile for Preview.');
    } finally {
      profileUseBranding.disabled = false;
      profileUseBranding.textContent = 'Use My Company Profile for Preview';
    }
  }
  profileUseBranding?.addEventListener('click', useContractorProfileBranding, true);

  async function resetPreviewBranding() {
    if (!currentRecord || role !== 'contractor') return;
    if (!confirm('Reset Cost Estimate Preview to TERAJU Default? Your Contractor Profile will be kept.')) return;
    profileResetBranding.disabled = true;
    profileResetBranding.textContent = 'Resetting…';
    setProfileStatus('');
    try {
      const response = await fetch(API_BASE + '/api/auth', {
        method:'PATCH',
        credentials:'include',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          role:'contractor',
          id:currentRecord[idKey],
          profile:{
            previewBrandingMode:'teraju',
            previewBrandingConfigured:true
          }
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to reset Preview branding.');
      currentRecord = data.record || currentRecord;
      setLocal(currentRecord);
      setProfileStatus('Preview reset to TERAJU Default. Contractor Profile is kept.', 'success');
      trackEvent('contractor_preview_branding_reset');
    } catch (err) {
      setProfileStatus(err.message || 'Unable to reset Preview branding.');
    } finally {
      profileResetBranding.disabled = false;
      profileResetBranding.textContent = 'Reset Preview to TERAJU Default';
    }
  }
  profileResetBranding?.addEventListener('click', resetPreviewBranding, true);
  profileSave?.addEventListener('click', saveProfile, true);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { if (profileModal?.classList.contains('open')) closeProfile(); if (homeProfileModal?.classList.contains('open')) closeHomeProfile(); } });
  homeProfileSave?.addEventListener('click', saveHomeProfile, true);

  async function getAccount(id) {
    const response = await fetch(`${API_BASE}/api/auth?role=${encodeURIComponent(role)}&id=${encodeURIComponent(id)}`, {credentials:'include'}).catch(() => null);
    if (!response) throw new Error('Unable to reach the account service.'); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message || 'Account not found.'); return data;
  }
  async function syncLocalAccount(record) {
    const id = String(record?.[idKey] || '').trim().toUpperCase();
    if (!id) return;
    try {
      const latest = await getAccount(id);
      if (latest?.[idKey]) showPortal(latest);
    } catch {
      // Keep the locally cached account if the sync service is temporarily unavailable.
    }
  }
  async function postAccount(body) {
    const response = await fetch(`${API_BASE}/api/auth`, {method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(() => null);
    if (!response) throw new Error('Unable to reach the account service.'); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message || 'Account request failed.'); return data;
  }
  form.addEventListener('submit', async event => {
    event.preventDefault(); event.stopImmediatePropagation(); clearError();
    button.disabled = true; button.textContent = mode === 'signup' ? 'Creating…' : 'Signing in…';
    try {
      const email = String(emailInput?.value || '').trim().toLowerCase();
      const password = String(passwordInput.value || '');
      if (!validEmail(email)) throw new Error('Please enter a valid email address.');
      if (!password || (mode === 'signup' && password.length < 9)) throw new Error('Password must contain at least 9 characters.');
      if (mode === 'signup' && password !== passwordConfirmInput.value) throw new Error('Passwords do not match.');
      if (mode === 'signup') {
        const name = nameInput.value.trim(), phone = phoneInput?.value.trim() || '', country = String(countryInput?.value || '').trim().toUpperCase();
        if (!name) throw new Error('Name is required.');
        if (!DIAL_CODES[country]) throw new Error('Please select your country of registration.');
        if (!validPhone(phone, country)) throw new Error('Please enter a valid local phone number for the selected country.');
        const pendingKey = 'teraju.pending.' + role + '.' + email;
        let legacyId = sessionStorage.getItem(pendingKey) || '';
        let legacyRecord;
        if (legacyId) legacyRecord = await getAccount(legacyId);
        else {
          const legacy = await postAccount({role,name,email,phone,country});
          legacyId = legacy.id || legacy.record?.[idKey];
          if (!legacyId) throw new Error('Legacy account reference was not returned.');
          sessionStorage.setItem(pendingKey, legacyId);
          legacyRecord = legacy.record;
        }
        const secure = await authRequest('/auth/signup', {role,name,email,password,legacyAccountId:legacyId});
        sessionStorage.removeItem(pendingKey);
        trackEvent('sign_up', { signup_role: role, generated_id: legacyId, method: 'email_password' });
        generated.innerHTML = '<strong>Your existing ' + (isHomeowner ? 'Homeowner' : 'Contractor') + ' ID:</strong><br><span class="mt-1 inline-block text-lg font-bold tracking-wide text-slate-950">' + escapeHtml(legacyId) + '</span><br><span class="text-xs text-slate-500">Your account is created. Check your email to activate it before signing in.</span>';
        generated.classList.remove('hidden');
        let whatsappUrl = '';
        try { whatsappUrl = openSignupWhatsApp(legacyRecord, name, legacyRecord?.profile?.phone || phone); } catch (whatsappError) { console.warn('WhatsApp link unavailable:', whatsappError); }
        showSignupPopup(legacyRecord, legacy.emailSent === true, email, whatsappUrl, secure.verificationEmailSent === true);
        if (role === 'contractor') setError('After activating your email, sign in to complete your Contractor Profile.');
      } else {
        const result = await authRequest('/auth/login', {role,email,password});
        let account;
        try { account = await getAccount(result.account.id); }
        catch { account = { [idKey]: result.account.id, role, country:'', profile:{name:result.account.name,email:result.account.email,phone:''}, state:'active' }; }
        trackEvent('login', { login_role: role, method: 'email_password' });
        showPortal(account);
        if (role === 'contractor' && !account.profile?.contractorProfileConfigured) openProfile(account, { onboarding:true });
        else if (role === 'homeowner' && (!account.profile?.phone || !account.country)) openHomeProfile(account);
      }
    } catch (err) {
      setError(err.message || 'Unable to complete the request.');
    } finally { button.disabled = false; button.textContent = mode === 'signup' ? 'Create workspace' : 'Sign in'; }
  }, true);
  signInTab.addEventListener('click', () => setMode('signin'), true); signUpTab.addEventListener('click', () => setMode('signup'), true);
  document.getElementById('logout')?.addEventListener('click', async () => { const logoutButton=document.getElementById('logout'); if(logoutButton){ logoutButton.disabled=true; logoutButton.textContent='Logging out…'; } try { await authRequest('/auth/logout', {}); } catch {} localStorage.removeItem(storageKey); try{ sessionStorage.removeItem('teraju.workspace.context.v1'); }catch{} window.location.replace(new URL('/index.html', window.location.origin).toString()); }, true);
  const hadCachedAccount = !!getLocal();
  setMode(hadCachedAccount ? 'signin' : 'signup');
  authRequest('/auth/me').then(async result => {
    if (!result.account) throw new Error('No active session');
    const sessionRole = String(result.account.role || '').toLowerCase();
    if (sessionRole && sessionRole !== role) {
      // A signed-in account is bound to its registered workspace. Never offer a
      // cross-workspace sign-in/switch from an active session.
      if (sessionRole === 'homeowner' || sessionRole === 'contractor') {
        const ownWorkspace = sessionRole === 'homeowner' ? 'homeowner.html' : 'contractor.html';
        window.location.replace(new URL(ownWorkspace, location.href).toString());
        return;
      }
      throw new Error('Your account workspace could not be verified. Please sign in again.');
    }
    const sessionId = String(result.account.legacy_account_id || result.account.id || '').toUpperCase();
    const expectedPrefix = role === 'homeowner' ? 'HME-' : 'CTR-';
    if (sessionId && !sessionId.startsWith(expectedPrefix)) {
      throw new Error('Account ID and workspace do not match. Sign out and sign in through the correct workspace.');
    }
    let account;
    try { account = await getAccount(result.account.legacy_account_id || result.account.id); }
    catch { throw new Error('Unable to load your registered workspace profile. Please retry; your account data has not been changed.'); }
    showPortal(account);
    if (role === 'contractor' && !account.profile?.contractorProfileConfigured) openProfile(account, { onboarding:true });
    else if (role === 'homeowner' && (!account.profile?.phone || !account.country)) openHomeProfile(account);
  }).catch(() => {
    localStorage.removeItem(storageKey);
    setMode(hadCachedAccount ? 'signin' : 'signup');
    if (new URLSearchParams(location.search).get('oauth') === 'signup_required') {
      setMode('signup');
      setError('No existing TERAJUWORKS account was found for this email. Create your account with email and password first, verify it, then use Google or Facebook to sign in.');
    }
  });
})();
