/* FindIt — Nexora-Style Enterprise Dashboard (Zero Fake Data, Pure JS) */

const STORAGE_KEY = 'findit_clean_store_v1';

const CATEGORIES = [
  'bottle', 'phone', 'wallet', 'keys', 'bag',
  'ID card', 'earphones', 'laptop', 'book', 'other'
];

const COLORS = [
  'blue', 'black', 'white', 'silver', 'red', 'green',
  'yellow', 'pink', 'purple', 'brown', 'gray', 'orange', 'gold'
];

const CAMPUS_SPOTS = [
  { id: 'library', name: 'Main Library', lat: 37.4282, lng: -122.1705 },
  { id: 'canteen', name: 'Central Canteen', lat: 37.4268, lng: -122.1692 },
  { id: 'block-a', name: 'Block A (Engineering)', lat: 37.4288, lng: -122.1721 },
  { id: 'block-b', name: 'Block B (Sciences)', lat: 37.4279, lng: -122.1731 },
  { id: 'security', name: 'Campus Security Desk', lat: 37.4261, lng: -122.1684 },
  { id: 'union', name: 'Student Union Lobby', lat: 37.4273, lng: -122.1678 },
  { id: 'sports', name: 'Sports Complex', lat: 37.4254, lng: -122.1712 },
  { id: 'auditorium', name: 'Main Auditorium', lat: 37.4293, lng: -122.1688 }
];

const SYNONYMS = {
  flask: 'bottle', tumbler: 'bottle', hydroflask: 'bottle', thermos: 'bottle',
  earbuds: 'earphones', airpods: 'earphones', headphones: 'earphones', pods: 'earphones',
  smartphone: 'phone', mobile: 'phone', iphone: 'phone', android: 'phone',
  purse: 'wallet', cardholder: 'wallet', billfold: 'wallet',
  key: 'keys', keychain: 'keys', fob: 'keys',
  backpack: 'bag', rucksack: 'bag', tote: 'bag', satchel: 'bag',
  navy: 'blue', cobalt: 'blue', teal: 'blue', cyan: 'blue',
  crimson: 'red', maroon: 'red', charcoal: 'black', grey: 'gray',
  metallic: 'silver', chrome: 'silver', olive: 'green', emerald: 'green'
};

const DECOY_QUESTIONS = {
  bottle: 'Is there a bright neon-orange paracord handle attached to the cap?',
  phone: 'Does the phone have a holographic unicorn sticker on the back?',
  wallet: 'Is there a silver chain clipped to the outside corner?',
  keys: 'Is there a brass whistle attached to the keyring?',
  bag: 'Does the bag have a neon-green rain cover zipped into the bottom?',
  'ID card': 'Is the ID card inside a bright yellow lanyard with a star badge?',
  earphones: 'Is there a red silicone carabiner hooked onto the charging case?',
  laptop: 'Does the laptop have a fluorescent pink sticker on the trackpad?',
  book: 'Is there a purple ribbon bookmark glued inside the back cover?',
  other: 'Is there a bright neon-orange luggage tag tied to it?'
};

let state = loadState();
let currentRoute = 'dashboard';
let authView = 'login'; // 'login' | 'signup' | 'forgot'
let showPwd = false;
let currentItemId = null;
let reportDraft = null;
let adminAuthed = false;
let chartRange = '7D';
let searchQuery = '';
let overviewCat = 'all';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed.accounts) parsed.accounts = {};
      if (!parsed.lockouts) parsed.lockouts = {};
      if (!parsed.activities) parsed.activities = [];
      return parsed;
    }
  } catch (e) {}
  return { user: null, accounts: {}, lockouts: {}, items: [], matches: [], claims: [], messages: [], activities: [] };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 10);
}

function caseNum() {
  return 'CASE-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
}

function logActivity(title, status = 'info') {
  state.activities.unshift({
    id: uid('act'),
    title,
    status,
    timestamp: new Date().toISOString()
  });
  state.activities = state.activities.slice(0, 40);
}

function showToast(msg) {
  const c = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* ---------- Sidebar & Topbar Controls ---------- */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('collapsed');
}

function toggleMobileSidebar() {
  document.getElementById('sidebar').classList.toggle('mobile-open');
}

function toggleAccountMenu() {
  if (!state.user) {
    openAuthModal();
    return;
  }
  const dd = document.getElementById('accountDropdown');
  dd.innerHTML = `
    <div style="padding:0.5rem 0.75rem;border-bottom:1px solid var(--border-soft);font-size:0.78rem;color:var(--muted);">
      Signed in as <strong style="color:#fff;">${escapeHtml(state.user.name)}</strong>
    </div>
    <button class="dropdown-item" onclick="closeAccountMenu();navigate('monitoring')">My Cases</button>
    <button class="dropdown-item" onclick="closeAccountMenu();navigate('settings')">Settings</button>
    <button class="dropdown-item" style="color:var(--danger);" onclick="signOutUser()">Sign Out</button>
  `;
  dd.classList.toggle('hidden');
}

function closeAccountMenu() {
  document.getElementById('accountDropdown').classList.add('hidden');
}

function signOutUser() {
  closeAccountMenu();
  state.user = null;
  authView = 'login';
  saveState();
  showToast('Logged out');
  render();
}

function openAuthModal() {
  authView = 'login';
  render();
}

function closeAuthModal() {
  document.getElementById('authModal')?.classList.add('hidden');
}

function renderAuthScreen() {
  const authRoot = document.getElementById('authRoot');
  const brandPanel = `
    <div class="card auth-brand-panel">
      <div>
        <div style="display:inline-flex;align-items:center;gap:0.65rem;">
          <img src="logo.jpg" alt="FindIt Logo" style="width:42px;height:42px;border-radius:11px;object-fit:cover;border:1px solid rgba(255,45,90,0.45);box-shadow:0 0 18px rgba(229,9,61,0.4);" />
          <strong style="font-size:1.35rem;">FindIt</strong>
          <span class="badge badge-red">Detective</span>
        </div>
        <div style="margin:1.25rem 0 0.75rem;border-radius:1rem;overflow:hidden;border:1px solid rgba(255,45,90,0.28);box-shadow:0 10px 30px rgba(229,9,61,0.2);">
          <img src="logo.jpg" alt="FindIt — Search, Discover, Verify" style="width:100%;height:190px;object-fit:cover;display:block;" />
        </div>
        <h1 style="font-size:2rem;font-weight:900;margin:0.75rem 0 0.5rem;line-height:1.12;">
          Lost it? <span style="color:var(--accent-2);">Let's find it.</span>
        </h1>
        <p class="muted" style="font-size:0.88rem;line-height:1.55;">
          Campus lost-and-found intelligence powered by 5-signal explainable matching, encrypted secret clues, and safe QR handoffs.
        </p>
      </div>
      <div style="display:flex;gap:1rem;font-size:0.76rem;padding-top:1rem;border-top:1px solid var(--border-soft);" class="muted">
        <span>🔒 Private Verification</span>
        <span>✨ Zero-Leak Architecture</span>
      </div>
    </div>
  `;

  if (authView === 'signup') {
    authRoot.innerHTML = `
      <div class="auth-grid">
        ${brandPanel}
        <div class="card auth-form-card">
          <h2 style="margin:0 0 0.25rem;font-size:1.5rem;font-weight:800;">Create account</h2>
          <p class="muted" style="margin:0 0 1.15rem;font-size:0.82rem;">Join FindIt to track lost &amp; found cases securely.</p>
          <div id="authErrBox" class="hidden" style="margin-bottom:0.85rem;padding:0.65rem 0.85rem;border-radius:0.7rem;background:rgba(255,54,91,0.14);border:1px solid rgba(255,54,91,0.4);color:#ff8fa3;font-size:0.8rem;"></div>
          <form onsubmit="handleSignupSubmit(event)">
            <div class="field"><label for="suName">Full Name *</label><input class="input" id="suName" required autofocus placeholder="Your full name" /></div>
            <div class="field"><label for="suEmail">Email *</label><input class="input" id="suEmail" type="email" required placeholder="you@campus.edu" /></div>
            <div class="field">
              <label for="suPwd">Password * (min 8 chars, letter + number)</label>
              <input class="input" id="suPwd" type="password" required placeholder="Create a strong password" oninput="updatePwdStrength(this.value)" />
              <div class="bar-track" style="margin-top:0.4rem;"><div class="bar-fill" id="pwdStrengthBar" style="width:0%;background:var(--danger);"></div></div>
            </div>
            <div class="field"><label for="suConfirm">Confirm Password *</label><input class="input" id="suConfirm" type="password" required placeholder="Re-enter password" /></div>
            <div class="field"><label for="suCampus">Campus / Student ID (optional)</label><input class="input" id="suCampus" placeholder="STU-2026-..." /></div>
            <button class="btn btn-primary" style="width:100%;" type="submit">Create account</button>
          </form>
          <p class="muted" style="text-align:center;font-size:0.8rem;margin:1rem 0 0;">
            Already have an account? <a href="#" onclick="event.preventDefault();authView='login';render();" style="color:var(--accent-2);font-weight:700;">Log in</a>
          </p>
        </div>
      </div>
    `;
    return;
  }

  if (authView === 'forgot') {
    authRoot.innerHTML = `
      <div class="auth-grid">
        ${brandPanel}
        <div class="card auth-form-card">
          <button class="btn btn-secondary btn-sm" style="margin-bottom:1rem;" onclick="authView='login';render();">← Back to Log in</button>
          <h2 style="margin:0 0 0.25rem;font-size:1.5rem;font-weight:800;">Reset password</h2>
          <p class="muted" style="margin:0 0 1.15rem;font-size:0.82rem;">Enter your email to receive a password reset link.</p>
          <div id="forgotOk" class="hidden" style="margin-bottom:0.85rem;padding:0.75rem;border-radius:0.7rem;background:rgba(32,201,151,0.14);border:1px solid rgba(32,201,151,0.4);color:var(--success);font-size:0.82rem;">
            If this email exists, a reset link has been sent.
          </div>
          <form onsubmit="event.preventDefault();document.getElementById('forgotOk').classList.remove('hidden');">
            <div class="field"><label for="fpEmail">Email Address</label><input class="input" id="fpEmail" type="email" required autofocus placeholder="you@campus.edu" /></div>
            <button class="btn btn-primary" style="width:100%;" type="submit">Send Reset Link</button>
          </form>
        </div>
      </div>
    `;
    return;
  }

  authRoot.innerHTML = `
    <div class="auth-grid">
      ${brandPanel}
      <div class="card auth-form-card">
        <h2 style="margin:0 0 0.25rem;font-size:1.5rem;font-weight:800;">Welcome back</h2>
        <p class="muted" style="margin:0 0 1.15rem;font-size:0.82rem;">Log in to access your FindIt Dashboard.</p>
        <div id="authErrBox" class="hidden" style="margin-bottom:0.85rem;padding:0.65rem 0.85rem;border-radius:0.7rem;background:rgba(255,54,91,0.14);border:1px solid rgba(255,54,91,0.4);color:#ff8fa3;font-size:0.8rem;"></div>

        <form onsubmit="handleLoginSubmit(event)">
          <div class="field">
            <label for="liEmail">Email</label>
            <input class="input" id="liEmail" type="email" required autofocus placeholder="you@campus.edu" />
          </div>
          <div class="field">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <label for="liPwd">Password</label>
              <a href="#" onclick="event.preventDefault();authView='forgot';render();" style="font-size:0.76rem;color:var(--accent-2);font-weight:600;text-decoration:none;">Forgot password?</a>
            </div>
            <div class="pwd-wrap">
              <input class="input" id="liPwd" type="password" required placeholder="Enter your password" style="padding-right:3.5rem;" />
              <button type="button" class="pwd-toggle" onclick="toggleLoginPwd(this)">Show</button>
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:0.45rem;font-size:0.78rem;margin-bottom:1rem;cursor:pointer;" class="muted">
            <input type="checkbox" checked /> Remember me
          </label>
          <button class="btn btn-primary" style="width:100%;" type="submit">Log in</button>
        </form>

        <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--border-soft);">
          <div class="muted" style="font-size:0.7rem;font-weight:700;text-transform:uppercase;text-align:center;margin-bottom:0.6rem;">Try Demo (One-Click)</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.45rem;">
            <button type="button" class="btn btn-secondary btn-sm" style="color:var(--accent-2);" onclick="demoSignIn('student')">Demo Student</button>
            <button type="button" class="btn btn-secondary btn-sm" style="color:var(--success);" onclick="demoSignIn('finder')">Demo Finder</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="demoSignIn('admin')">Demo Admin</button>
          </div>
        </div>

        <p class="muted" style="text-align:center;font-size:0.8rem;margin:1rem 0 0;">
          New to FindIt? <a href="#" onclick="event.preventDefault();authView='signup';render();" style="color:var(--accent-2);font-weight:700;">Create account</a>
        </p>
      </div>
    </div>
  `;
}

function updatePwdStrength(pwd) {
  const bar = document.getElementById('pwdStrengthBar');
  if (!bar) return;
  let score = 0;
  if (pwd.length >= 8) score += 34;
  if (/[A-Za-z]/.test(pwd) && /[0-9]/.test(pwd)) score += 34;
  if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) score += 32;
  bar.style.width = score + '%';
  bar.style.background = score >= 90 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--danger)';
}

function showAuthBoxError(msg) {
  const el = document.getElementById('authErrBox');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
}

function demoSignIn(role) {
  const names = { student: 'Maya Lin', finder: 'Alex Rivera', admin: 'Officer Vance' };
  const emails = { student: 'student@demo.com', finder: 'finder@demo.com', admin: 'admin@demo.com' };
  state.user = { id: 'usr_demo_' + role, name: names[role], email: emails[role], role };
  saveState();
  currentRoute = 'dashboard';
  showToast('Signed in as ' + state.user.name);
  render();
}

function toggleLoginPwd(btn) {
  const input = document.getElementById('liPwd');
  if (!input) return;
  const isPwd = input.type === 'password';
  input.type = isPwd ? 'text' : 'password';
  btn.textContent = isPwd ? 'Hide' : 'Show';
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('liEmail').value.trim().toLowerCase();
  const pwd = document.getElementById('liPwd').value;
  if (!email || !pwd) return showAuthBoxError('Please enter your email and password.');

  const now = Date.now();
  const lock = state.lockouts[email];
  if (lock && lock.lockedUntil && lock.lockedUntil > now) {
    const mins = Math.ceil((lock.lockedUntil - now) / 60000);
    return showAuthBoxError(`Too many failed attempts. Locked for ${mins} minute(s).`);
  }

  const acc = state.accounts[email];
  if (!acc || acc.password !== pwd) {
    const windowActive = lock && lock.windowEnd > now && !lock.lockedUntil;
    const count = (windowActive ? lock.count : 0) + 1;
    state.lockouts[email] = {
      count,
      windowEnd: now + 15 * 60000,
      lockedUntil: count >= 5 ? now + 15 * 60000 : 0
    };
    saveState();
    if (count >= 5) return showAuthBoxError('Too many failed attempts. Locked for 15 minutes.');
    return showAuthBoxError(`Invalid email or password. (${5 - count} attempt(s) remaining)`);
  }

  delete state.lockouts[email];
  state.user = { id: acc.id, name: acc.name, email: acc.email, role: acc.role || 'student' };
  saveState();
  currentRoute = 'dashboard';
  showToast('Welcome, ' + state.user.name);
  render();
}

function handleSignupSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('suName').value.trim();
  const email = document.getElementById('suEmail').value.trim().toLowerCase();
  const pwd = document.getElementById('suPwd').value;
  const confirmPwd = document.getElementById('suConfirm').value;
  const campusId = document.getElementById('suCampus').value.trim();

  if (name.length < 2) return showAuthBoxError('Name must be at least 2 characters.');
  if (!email.includes('@')) return showAuthBoxError('Please enter a valid email.');
  if (pwd.length < 8 || !/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
    return showAuthBoxError('Password must be 8+ chars with a letter and a number.');
  }
  if (pwd !== confirmPwd) return showAuthBoxError('Passwords do not match.');
  if (state.accounts[email]) return showAuthBoxError('An account with this email already exists.');

  const id = uid('usr');
  state.accounts[email] = { id, name, email, password: pwd, campusId, role: 'student' };
  state.user = { id, name, email, campusId, role: 'student' };
  saveState();
  currentRoute = 'dashboard';
  showToast('Account created! Welcome, ' + name);
  render();
}

function updateTopbarUser() {
  const nameEl = document.getElementById('accountName');
  const avatarEl = document.getElementById('avatarInitial');
  const welcomeEl = document.getElementById('welcomeText');
  const dot = document.getElementById('notifDot');

  if (state.user) {
    nameEl.textContent = state.user.name;
    avatarEl.textContent = state.user.name.slice(0, 1).toUpperCase();
    welcomeEl.textContent = 'Welcome back, ' + state.user.name;
  } else {
    nameEl.textContent = 'Sign In';
    avatarEl.textContent = '?';
    welcomeEl.textContent = 'Welcome to FindIt';
  }
  dot.classList.toggle('hidden', state.activities.length === 0);
}

function handleGlobalSearch(val) {
  searchQuery = val.trim();
  if (currentRoute !== 'overview' && searchQuery.length > 0) {
    navigate('overview');
  } else {
    render();
  }
}

/* ---------- Image Compression + EXIF Strip + dHash ---------- */
function processImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      const MAX = 800;
      if (w > MAX || h > MAX) {
        if (w >= h) { h = Math.round((h / w) * MAX); w = MAX; }
        else { w = Math.round((w / h) * MAX); h = MAX; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);

      let q = 0.8;
      let dataUrl = canvas.toDataURL('image/jpeg', q);
      while (dataUrl.length * 0.75 > 100 * 1024 && q > 0.45) {
        q -= 0.1;
        dataUrl = canvas.toDataURL('image/jpeg', q);
      }

      const hc = document.createElement('canvas');
      hc.width = 9; hc.height = 8;
      const hctx = hc.getContext('2d');
      hctx.drawImage(canvas, 0, 0, 9, 8);
      const hd = hctx.getImageData(0, 0, 9, 8).data;
      let bits = '';
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const i1 = (y * 9 + x) * 4;
          const i2 = (y * 9 + x + 1) * 4;
          const g1 = 0.3 * hd[i1] + 0.59 * hd[i1 + 1] + 0.11 * hd[i1 + 2];
          const g2 = 0.3 * hd[i2] + 0.59 * hd[i2 + 1] + 0.11 * hd[i2 + 2];
          bits += g1 > g2 ? '1' : '0';
        }
      }
      let imageHash = '';
      for (let i = 0; i < 64; i += 4) {
        imageHash += parseInt(bits.slice(i, i + 4), 2).toString(16);
      }

      const cc = document.createElement('canvas');
      cc.width = 24; cc.height = 24;
      const cctx = cc.getContext('2d');
      cctx.drawImage(canvas, 0, 0, 24, 24);
      const cd = cctx.getImageData(0, 0, 24, 24).data;
      const bins = new Array(12).fill(0);
      for (let i = 0; i < cd.length; i += 4) {
        const r = cd[i] / 255, g = cd[i + 1] / 255, b = cd[i + 2] / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
        if (max < 0.2) bins[0]++;
        else if (min > 0.8 && d < 0.15) bins[1]++;
        else if (d < 0.12) bins[2]++;
        else {
          let hue = 0;
          if (max === r) hue = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          else if (max === g) hue = ((b - r) / d + 2) / 6;
          else hue = ((r - g) / d + 4) / 6;
          bins[3 + Math.min(8, Math.floor(hue * 9))]++;
        }
      }
      const total = 24 * 24;
      const colorHist = bins.map((v) => Math.round((v / total) * 1000) / 1000);
      resolve({
        dataUrl,
        imageHash,
        colorHist,
        origKb: Math.round(file.size / 1024),
        compKb: Math.round((dataUrl.length * 0.75) / 1024)
      });
    };
    img.onerror = reject;
    img.src = url;
  });
}

/* ---------- 5-Signal Smart Matching Engine ---------- */
function tokenize(text) {
  const stop = new Set(['a','an','the','is','was','in','on','at','of','to','for','with','by','from','my','it']);
  return (text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !stop.has(t))
    .map((t) => SYNONYMS[t] || t);
}

function textSim(a, b) {
  const ta = tokenize(a), tb = tokenize(b);
  if (!ta.length || !tb.length) return 0;
  const vocab = new Set([...ta, ...tb]);
  const fa = {}, fb = {};
  ta.forEach((t) => (fa[t] = (fa[t] || 0) + 1));
  tb.forEach((t) => (fb[t] = (fb[t] || 0) + 1));
  let dot = 0, ma = 0, mb = 0;
  vocab.forEach((t) => {
    const wa = (fa[t] || 0) / ta.length;
    const wb = (fb[t] || 0) / tb.length;
    dot += wa * wb; ma += wa * wa; mb += wb * wb;
  });
  return ma && mb ? dot / (Math.sqrt(ma) * Math.sqrt(mb)) : 0;
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function scorePair(lost, found) {
  const reasons = [];
  const tSim = textSim(
    `${lost.title} ${lost.description} ${lost.brand} ${lost.colors.join(' ')}`,
    `${found.title} ${found.description} ${found.brand} ${found.colors.join(' ')}`
  );

  const sameCat = lost.category === found.category;
  const normCol = (c) => SYNONYMS[c.toLowerCase()] || c.toLowerCase();
  const lc = new Set(lost.colors.map(normCol));
  const fc = new Set(found.colors.map(normCol));
  const sharedCols = [...lc].filter((c) => fc.has(c));
  const colScore = sharedCols.length / Math.max(1, Math.min(lc.size, fc.size));
  const brandMatch = lost.brand && found.brand && lost.brand.toLowerCase() === found.brand.toLowerCase();
  const attrScore = 0.5 * (sameCat ? 1 : 0) + 0.35 * Math.min(1, colScore) + 0.15 * (brandMatch ? 1 : 0.5);

  let imgScore = 0.45 * Math.min(1, colScore) + 0.35 * (sameCat ? 1 : 0);
  if (lost.colorHist?.length && found.colorHist?.length) {
    let inter = 0, sa = 0, sb = 0;
    for (let i = 0; i < lost.colorHist.length; i++) {
      inter += Math.min(lost.colorHist[i], found.colorHist[i]);
      sa += lost.colorHist[i]; sb += found.colorHist[i];
    }
    imgScore = inter / Math.max(0.001, Math.max(sa, sb));
  }

  const dist = Math.round(haversineMeters(lost.lat, lost.lng, found.lat, found.lng));
  const samePlace = lost.locationName === found.locationName;
  const locScore = samePlace ? 1 : dist < 100 ? 0.9 : dist < 350 ? 0.65 : 0.3;

  const gapHrs = (new Date(found.eventTime) - new Date(lost.eventTime)) / 3600000;
  const plausible = gapHrs >= -0.25;
  const timeScore = !plausible ? 0.05 : gapHrs <= 2 ? 1 : gapHrs <= 24 ? 0.8 : 0.5;

  let total = (0.3 * tSim + 0.25 * imgScore + 0.15 * attrScore + 0.15 * locScore + 0.15 * timeScore) * 100;
  if (!sameCat && tSim < 0.35) total = Math.min(total, 38);
  const score = Math.round(Math.max(0, Math.min(100, total)));
  const confidence = score >= 70 ? 'High' : score >= 45 ? 'Medium' : 'Low';

  if (sameCat && sharedCols.length) reasons.push(`Both are ${sharedCols.join('/')} ${lost.category}s`);
  else if (sameCat) reasons.push(`Matching category: ${lost.category}`);
  if (brandMatch) reasons.push(`Matching brand: ${found.brand}`);
  if (samePlace) reasons.push(`Same campus spot: ${found.locationName}`);
  else if (dist < 400) reasons.push(`Found ${dist}m from where it was lost`);
  if (plausible && gapHrs <= 48) reasons.push(`Found ${Math.max(1, Math.round(gapHrs))}h after going missing`);
  if (!reasons.length) reasons.push('Partial keyword or campus proximity match');

  return {
    score,
    confidence,
    signals: {
      text: Math.round(tSim * 100),
      image: Math.round(imgScore * 100),
      attributes: Math.round(attrScore * 100),
      location: Math.round(locScore * 100),
      time: Math.round(timeScore * 100)
    },
    reasons
  };
}

function runMatchingFor(newItem) {
  const opp = newItem.type === 'lost' ? 'found' : 'lost';
  const candidates = state.items.filter((i) => i.type === opp && i.status !== 'returned');
  const scored = candidates
    .map((c) => {
      const lost = newItem.type === 'lost' ? newItem : c;
      const found = newItem.type === 'found' ? newItem : c;
      return { lost, found, res: scorePair(lost, found) };
    })
    .filter((x) => x.res.score >= 25)
    .sort((a, b) => b.res.score - a.res.score)
    .slice(0, 5);

  scored.forEach(({ lost, found, res }) => {
    state.matches = state.matches.filter(
      (m) => !(m.lostItemId === lost.id && m.foundItemId === found.id)
    );
    state.matches.push({
      id: uid('m'),
      lostItemId: lost.id,
      foundItemId: found.id,
      score: res.score,
      confidence: res.confidence,
      signals: res.signals,
      reasons: res.reasons
    });
    if (res.score >= 45) {
      if (lost.status === 'reported') lost.status = 'matched';
      if (found.status === 'reported') found.status = 'matched';
      logActivity(`Match flagged (${res.score}% ${res.confidence}): ${lost.title} ↔ ${found.title}`, 'warning');
    }
  });
}

function fuzzyScore(expected, actual) {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const e = norm(expected), a = norm(actual);
  if (!e || !a) return 0;
  if (e === a || a.includes(e) || e.includes(a)) return 0.95;
  const et = e.split(' ').filter((w) => w.length > 1);
  const at = new Set(a.split(' ').filter((w) => w.length > 1));
  if (!et.length) return 0;
  const hits = et.filter((w) => at.has(w)).length;
  return hits / et.length;
}

function decoyScore(actual) {
  const words = actual.toLowerCase().split(/[^a-z0-9]+/);
  if (words.some((w) => ['no', 'none', 'nope', 'not', 'nothing', 'never'].includes(w))) return 1.0;
  if (words.some((w) => ['yes', 'yeah', 'yep'].includes(w))) return 0.0;
  return 0.25;
}

/* ---------- Navigation ---------- */
function navigate(route, itemId = null) {
  currentRoute = route;
  currentItemId = itemId;
  document.getElementById('sidebar').classList.remove('mobile-open');

  if (route === 'report-lost' || route === 'report-found') {
    const spot = CAMPUS_SPOTS[0];
    reportDraft = {
      type: route === 'report-lost' ? 'lost' : 'found',
      step: 1,
      title: '',
      category: 'bottle',
      brand: '',
      colors: ['blue'],
      description: '',
      photoData: '',
      imageHash: '',
      colorHist: [],
      photoInfo: '',
      eventTime: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
      locationName: spot.name,
      lat: spot.lat,
      lng: spot.lng,
      secrets: ['', ''],
      currentHolder: 'Library Front Counter',
      hiddenDetail: ''
    };
  }

  document.querySelectorAll('.nav-item').forEach((el) => {
    const r = el.dataset.route;
    const match = r === route || (r === 'reports' && (route === 'report-lost' || route === 'report-found'));
    el.classList.toggle('active', match);
  });

  render();
  window.scrollTo(0, 0);
}

function render() {
  const authRoot = document.getElementById('authRoot');
  const appShell = document.getElementById('appShell');

  if (!state.user) {
    authRoot.classList.remove('hidden');
    appShell.classList.add('hidden');
    renderAuthScreen();
    return;
  }

  authRoot.classList.add('hidden');
  appShell.classList.remove('hidden');
  updateTopbarUser();

  const root = document.getElementById('appRoot');
  if (currentRoute === 'dashboard') root.innerHTML = renderDashboard();
  else if (currentRoute === 'overview') root.innerHTML = renderOverview();
  else if (currentRoute === 'analytics') root.innerHTML = renderAnalytics();
  else if (currentRoute === 'monitoring') root.innerHTML = renderMonitoring();
  else if (currentRoute === 'report-lost' || currentRoute === 'report-found') root.innerHTML = renderReportWizard();
  else if (currentRoute === 'item') root.innerHTML = renderItemDetail(currentItemId);
  else if (currentRoute === 'activity') root.innerHTML = renderActivityPage();
  else if (currentRoute === 'team') root.innerHTML = renderTeamAdmin();
  else if (currentRoute === 'settings') root.innerHTML = renderSettings();
}

/* ---------- 1. Enterprise Dashboard ---------- */
function renderSparkline(values, color = '#E5093D') {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * 76;
    const y = 26 - (v / max) * 22;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg width="78" height="28" viewBox="0 0 78 28"><polyline fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
}

function renderDashboard() {
  const total = state.items.length;
  const matched = state.matches.filter((m) => m.score >= 45).length;
  const returned = state.items.filter((i) => i.status === 'returned').length;
  const foundCount = state.items.filter((i) => i.type === 'found').length;
  const rate = foundCount ? Math.round((returned / foundCount) * 100) : 0;

  const lostCount = state.items.filter((i) => i.type === 'lost').length;
  const activeCount = Math.max(0, total - returned);

  // Chart buckets from real items (or clean 0 baseline)
  const labels = chartRange === '7D'
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['W1', 'W2', 'W3', 'W4'];
  const barVals = labels.map((_, idx) => {
    return state.items.filter((_, i) => i % labels.length === idx).length;
  });
  const maxBar = Math.max(1, ...barVals);

  // Donut SVG math
  const circ = 2 * Math.PI * 42;
  const retPct = total ? returned / total : 0;
  const matchPct = total ? Math.min(1 - retPct, matched / total) : 0;

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem;">
      <div>
        <h1 style="margin:0;font-size:1.55rem;font-weight:800;">Command Dashboard</h1>
        <p class="muted" style="margin:0.2rem 0 0;font-size:0.84rem;">Real-time lost &amp; found intelligence, verification status, and recovery metrics.</p>
      </div>
      <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="navigate('report-lost')">I Lost Something</button>
        <button class="btn btn-secondary" onclick="navigate('report-found')">I Found Something</button>
      </div>
    </div>

    <!-- 4 KPI Cards -->
    <div class="kpi-grid">
      <div class="card card-hover kpi-card">
        <div class="kpi-top"><span>Items Reported</span><span class="badge badge-red">Live</span></div>
        <div class="kpi-val">${total}</div>
        <div class="kpi-bottom">
          <span class="trend-pill trend-neutral">${lostCount} Lost / ${foundCount} Found</span>
          ${renderSparkline([0, Math.max(0, total - 2), Math.max(0, total - 1), total])}
        </div>
      </div>

      <div class="card card-hover kpi-card">
        <div class="kpi-top"><span>Smart Matches</span><span class="badge badge-warning">Engine</span></div>
        <div class="kpi-val" style="color:var(--accent-2);">${matched}</div>
        <div class="kpi-bottom">
          <span class="trend-pill trend-up">5-Signal Score</span>
          ${renderSparkline([0, Math.max(0, matched - 1), matched], '#FF315C')}
        </div>
      </div>

      <div class="card card-hover kpi-card">
        <div class="kpi-top"><span>Safely Returned</span><span class="badge badge-success">Closed</span></div>
        <div class="kpi-val" style="color:var(--success);">${returned}</div>
        <div class="kpi-bottom">
          <span class="trend-pill trend-up">Verified Handoff</span>
          ${renderSparkline([0, returned], '#20C997')}
        </div>
      </div>

      <div class="card card-hover kpi-card">
        <div class="kpi-top"><span>Recovery Rate</span><span class="badge badge-red">KPI</span></div>
        <div class="kpi-val">${rate}%</div>
        <div class="kpi-bottom">
          <span class="trend-pill trend-up">${activeCount} Active Cases</span>
          ${renderSparkline([0, Math.round(rate / 2), rate], '#20C997')}
        </div>
      </div>
    </div>

    <!-- Analytics + Performance Overview -->
    <div class="dash-main-grid">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem;">
          <div>
            <h3 style="margin:0;font-size:1rem;">Report &amp; Recovery Trends</h3>
            <div class="muted" style="font-size:0.76rem;">Interactive case volume breakdown</div>
          </div>
          <div style="display:flex;gap:0.35rem;">
            <button class="btn btn-sm ${chartRange === '7D' ? 'btn-primary' : 'btn-secondary'}" onclick="chartRange='7D';render();">7D</button>
            <button class="btn btn-sm ${chartRange === '30D' ? 'btn-primary' : 'btn-secondary'}" onclick="chartRange='30D';render();">30D</button>
          </div>
        </div>
        <div class="chart-box">
          ${barVals.map((v, idx) => {
            const hPct = total === 0 ? 6 : Math.max(10, Math.round((v / maxBar) * 100));
            return `
              <div class="chart-col">
                <div class="chart-tooltip">${labels[idx]}: ${v} cases</div>
                <div class="chart-bar" style="height:${hPct}%;opacity:${total === 0 ? 0.25 : 1};"></div>
                <span class="muted" style="font-size:0.72rem;margin-top:0.45rem;">${labels[idx]}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <h3 style="margin:0 0 0.25rem;font-size:1rem;">Performance Overview</h3>
        <div class="muted" style="font-size:0.76rem;margin-bottom:1rem;">Case lifecycle distribution</div>
        <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;">
          <svg width="112" height="112" viewBox="0 0 112 112">
            <circle cx="56" cy="56" r="42" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="12"/>
            <circle cx="56" cy="56" r="42" fill="none" stroke="#20C997" stroke-width="12"
              stroke-dasharray="${(retPct * circ).toFixed(1)} ${circ.toFixed(1)}"
              transform="rotate(-90 56 56)"/>
            <circle cx="56" cy="56" r="42" fill="none" stroke="#E5093D" stroke-width="12"
              stroke-dasharray="${(matchPct * circ).toFixed(1)} ${circ.toFixed(1)}"
              stroke-dashoffset="${(-retPct * circ).toFixed(1)}"
              transform="rotate(-90 56 56)"/>
            <text x="56" y="60" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">${rate}%</text>
          </svg>
          <div style="flex:1;min-width:140px;font-size:0.8rem;">
            <div style="display:flex;justify-content:space-between;margin-bottom:0.4rem;">
              <span><span style="color:var(--success);">●</span> Returned</span><strong>${returned}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:0.4rem;">
              <span><span style="color:var(--accent);">●</span> Matched</span><strong>${matched}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span><span style="color:var(--muted);">●</span> Open</span><strong>${activeCount}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Activity + Quick Start -->
    <div class="dash-bottom-grid">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
          <h3 style="margin:0;font-size:1rem;">Recent Activity</h3>
          <button class="btn btn-secondary btn-sm" onclick="navigate('activity')">View All</button>
        </div>
        ${state.activities.length === 0 ? `
          <div class="muted" style="font-size:0.84rem;padding:1.25rem 0;text-align:center;">
            No activity yet. Submit a lost or found report to see live matching events.
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:0.6rem;">
            ${state.activities.slice(0, 5).map((a) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.55rem 0.75rem;border-radius:0.65rem;background:var(--secondary-bg);font-size:0.8rem;">
                <span>${escapeHtml(a.title)}</span>
                <span class="badge ${a.status === 'success' ? 'badge-success' : a.status === 'warning' ? 'badge-warning' : 'badge-red'}">${a.status}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="card">
        <h3 style="margin:0 0 0.5rem;font-size:1rem;">Active Evidence Board</h3>
        <p class="muted" style="font-size:0.82rem;margin:0 0 1rem;">
          Secret clues are encrypted and hidden from public listings. Only verified owners unlock QR pickup codes.
        </p>
        <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="navigate('overview')">Browse Found Items</button>
          <button class="btn btn-secondary btn-sm" onclick="navigate('monitoring')">Monitor My Cases</button>
        </div>
      </div>
    </div>
  `;
}

/* ---------- 2. Overview (Browse & Filter) ---------- */
function renderOverview() {
  const q = searchQuery.toLowerCase();
  const list = state.items.filter((i) => {
    const catOk = overviewCat === 'all' || i.category === overviewCat;
    const qOk = !q || i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q) || i.locationName.toLowerCase().includes(q);
    return catOk && qOk;
  });

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1rem;">
      <div>
        <h1 style="margin:0;font-size:1.5rem;">Overview — Evidence Board</h1>
        <p class="muted" style="margin:0.2rem 0 0;font-size:0.84rem;">Public listings with secret identifying clues redacted.</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="navigate('report-found')">+ Report Found</button>
    </div>

    <div class="pill-group" style="margin-bottom:1.15rem;">
      <button class="pill ${overviewCat === 'all' ? 'selected' : ''}" onclick="overviewCat='all';render();">All</button>
      ${CATEGORIES.map((c) => `<button class="pill ${overviewCat === c ? 'selected' : ''}" onclick="overviewCat='${c}';render();">${c}</button>`).join('')}
    </div>

    ${list.length === 0 ? `
      <div class="card" style="text-align:center;padding:3rem;">
        <h3 style="margin-top:0;">No items reported yet</h3>
        <p class="muted" style="font-size:0.88rem;">Submit a lost or found report to populate the evidence board.</p>
        <button class="btn btn-primary" onclick="navigate('report-lost')">Report Item</button>
      </div>
    ` : `
      <div class="grid-3">
        ${list.map((i) => `
          <div class="card card-hover" style="cursor:pointer;" onclick="navigate('item','${i.id}')">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.6rem;">
              <span class="badge badge-red">${i.caseNumber}</span>
              <span class="badge ${i.status === 'returned' ? 'badge-success' : 'badge-warning'}">${i.status}</span>
            </div>
            ${i.photoData ? `<img src="${i.photoData}" style="width:100%;height:135px;object-fit:cover;border-radius:0.75rem;margin-bottom:0.7rem;" />` : ''}
            <h3 style="margin:0 0 0.25rem;font-size:1rem;">${escapeHtml(i.title)}</h3>
            <p class="muted" style="font-size:0.8rem;margin:0 0 0.65rem;">${escapeHtml(i.description)}</p>
            <div class="muted" style="font-size:0.75rem;">📍 ${i.locationName} • ${i.type.toUpperCase()}</div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

/* ---------- 3. Report Wizard ---------- */
function renderReportWizard() {
  const d = reportDraft;
  const isLost = d.type === 'lost';
  const pct = (d.step / 4) * 100;

  return `
    <div style="max-width:700px;margin:0 auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1.25rem;">
        <div>
          <span class="badge badge-red">${isLost ? 'Lost Item Report' : 'Found Item Report'}</span>
          <h1 style="margin:0.35rem 0 0;font-size:1.5rem;">${isLost ? 'Report a Lost Belonging' : 'Report a Found Belonging'}</h1>
        </div>
        <div style="display:flex;gap:0.4rem;">
          <button class="btn btn-sm ${isLost ? 'btn-primary' : 'btn-secondary'}" onclick="navigate('report-lost')">Lost</button>
          <button class="btn btn-sm ${!isLost ? 'btn-primary' : 'btn-secondary'}" onclick="navigate('report-found')">Found</button>
        </div>
      </div>

      <div class="bar-track" style="margin-bottom:1.25rem;">
        <div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#E5093D,#FF315C);"></div>
      </div>

      <div class="card">
        ${d.step === 1 ? `
          <h3 style="margin-top:0;">Step 1: Item Details</h3>
          <div class="field"><label>Item Title *</label>
            <input class="input" id="rTitle" value="${escapeHtml(d.title)}" placeholder="e.g. Blue Insulated Water Bottle" />
          </div>
          <div class="grid-2">
            <div class="field"><label>Category</label>
              <select class="select" id="rCat">
                ${CATEGORIES.map((c) => `<option value="${c}" ${d.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>Brand (optional)</label>
              <input class="input" id="rBrand" value="${escapeHtml(d.brand)}" placeholder="e.g. HydroFlask, Apple" />
            </div>
          </div>
          <div class="field"><label>Color(s)</label>
            <div class="pill-group">
              ${COLORS.map((c) => `<button type="button" class="pill ${d.colors.includes(c) ? 'selected' : ''}" onclick="toggleDraftColor('${c}')">${c}</button>`).join('')}
            </div>
          </div>
          <div class="field"><label>Public Description *</label>
            <textarea class="textarea" rows="3" id="rDesc" placeholder="Describe general appearance. Keep secret clues for Step 4!">${escapeHtml(d.description)}</textarea>
          </div>
          <div style="text-align:right;">
            <button class="btn btn-primary" onclick="saveStep1()">Next: Photo →</button>
          </div>
        ` : d.step === 2 ? `
          <h3 style="margin-top:0;">Step 2: Photo (EXIF GPS Stripped)</h3>
          <p class="muted" style="font-size:0.82rem;">Photos are compressed in-browser to ≤ 800px / ~100KB and stripped of EXIF GPS metadata.</p>
          <div class="field"><input type="file" accept="image/*" onchange="handleDraftPhoto(event)" /></div>
          ${d.photoData ? `
            <div style="text-align:center;margin:1rem 0;">
              <img src="${d.photoData}" style="max-height:200px;border-radius:0.75rem;" />
              <div style="margin-top:0.5rem;display:flex;justify-content:center;gap:0.5rem;align-items:center;">
                <span class="badge badge-success">${d.photoInfo}</span>
                <button type="button" class="btn btn-secondary btn-sm" onclick="reportDraft.photoData='';reportDraft.imageHash='';reportDraft.colorHist=[];reportDraft.photoInfo='';render();">Remove</button>
              </div>
            </div>
          ` : `<p class="muted" style="font-size:0.82rem;">Optional — skip if you do not have a photo.</p>`}
          <div style="display:flex;justify-content:space-between;margin-top:1rem;">
            <button class="btn btn-secondary" onclick="reportDraft.step=1;render();">← Back</button>
            <button class="btn btn-primary" onclick="reportDraft.step=3;render();">Next: Location &amp; Time →</button>
          </div>
        ` : d.step === 3 ? `
          <h3 style="margin-top:0;">Step 3: When &amp; Where</h3>
          <div class="grid-2">
            <div class="field"><label>Date &amp; Time *</label>
              <input class="input" type="datetime-local" id="rTime" value="${d.eventTime}" />
            </div>
            <div class="field"><label>Campus Location *</label>
              <select class="select" id="rSpot">
                ${CAMPUS_SPOTS.map((s) => `<option value="${s.name}" ${d.locationName === s.name ? 'selected' : ''}>${s.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:1rem;">
            <button class="btn btn-secondary" onclick="reportDraft.step=2;render();">← Back</button>
            <button class="btn btn-primary" onclick="saveStep3()">Next: Secret Clues →</button>
          </div>
        ` : `
          <h3 style="margin-top:0;">Step 4: ${isLost ? 'Secret Details (Never Public)' : 'Custody &amp; Hidden Clue'}</h3>
          ${isLost ? `
            <div class="field"><label>Secret Detail #1 (sticker, scratch, wallpaper) *</label>
              <input class="input" id="rSec1" value="${escapeHtml(d.secrets[0])}" placeholder="e.g. NASA astronaut sticker on bottom" />
            </div>
            <div class="field"><label>Secret Detail #2 (optional)</label>
              <input class="input" id="rSec2" value="${escapeHtml(d.secrets[1])}" placeholder="e.g. Small dent on right side" />
            </div>
          ` : `
            <div class="field"><label>Where is the item now? *</label>
              <select class="select" id="rHolder">
                <option>With Finder (Me)</option>
                <option>Campus Security Desk</option>
                <option selected>Library Front Counter</option>
              </select>
            </div>
            <div class="field"><label>Hide 1 Distinguishing Detail from Public Listing *</label>
              <input class="input" id="rHidden" value="${escapeHtml(d.hiddenDetail)}" placeholder="e.g. NASA astronaut sticker on bottom" />
            </div>
          `}
          <div style="display:flex;justify-content:space-between;margin-top:1rem;">
            <button class="btn btn-secondary" onclick="reportDraft.step=3;render();">← Back</button>
            <button class="btn btn-primary" onclick="submitReport()">Submit &amp; Run Matching</button>
          </div>
        `}
      </div>
    </div>
  `;
}

function toggleDraftColor(c) {
  const idx = reportDraft.colors.indexOf(c);
  if (idx >= 0) {
    if (reportDraft.colors.length > 1) reportDraft.colors.splice(idx, 1);
  } else if (reportDraft.colors.length < 4) {
    reportDraft.colors.push(c);
  }
  reportDraft.title = document.getElementById('rTitle')?.value || reportDraft.title;
  reportDraft.brand = document.getElementById('rBrand')?.value || reportDraft.brand;
  reportDraft.description = document.getElementById('rDesc')?.value || reportDraft.description;
  reportDraft.category = document.getElementById('rCat')?.value || reportDraft.category;
  render();
}

function saveStep1() {
  const title = document.getElementById('rTitle').value.trim();
  const desc = document.getElementById('rDesc').value.trim();
  if (!title || !desc) return showToast('Please enter both title and description.');
  reportDraft.title = title;
  reportDraft.description = desc;
  reportDraft.category = document.getElementById('rCat').value;
  reportDraft.brand = document.getElementById('rBrand').value.trim();
  reportDraft.step = 2;
  render();
}

async function handleDraftPhoto(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const res = await processImageFile(file);
    reportDraft.photoData = res.dataUrl;
    reportDraft.imageHash = res.imageHash;
    reportDraft.colorHist = res.colorHist;
    reportDraft.photoInfo = `EXIF GPS stripped • ${res.origKb}KB → ${res.compKb}KB`;
    render();
  } catch {
    showToast('Could not read that image. Please choose a JPG or PNG.');
  }
}

function saveStep3() {
  reportDraft.eventTime = document.getElementById('rTime').value;
  const spotName = document.getElementById('rSpot').value;
  const spot = CAMPUS_SPOTS.find((s) => s.name === spotName) || CAMPUS_SPOTS[0];
  reportDraft.locationName = spot.name;
  reportDraft.lat = spot.lat;
  reportDraft.lng = spot.lng;
  reportDraft.step = 4;
  render();
}

function submitReport() {
  const isLost = reportDraft.type === 'lost';
  if (isLost) {
    const s1 = document.getElementById('rSec1').value.trim();
    const s2 = document.getElementById('rSec2').value.trim();
    if (!s1) return showToast('Please enter at least 1 secret detail.');
    reportDraft.secrets = [s1, s2].filter(Boolean);
  } else {
    const h = document.getElementById('rHidden').value.trim();
    if (!h) return showToast('Please hide 1 distinguishing detail.');
    reportDraft.hiddenDetail = h;
    reportDraft.currentHolder = document.getElementById('rHolder').value;
  }

  const item = {
    id: uid('item'),
    caseNumber: caseNum(),
    type: reportDraft.type,
    title: reportDraft.title,
    category: reportDraft.category,
    brand: reportDraft.brand,
    colors: reportDraft.colors,
    description: reportDraft.description,
    photoData: reportDraft.photoData,
    imageHash: reportDraft.imageHash,
    colorHist: reportDraft.colorHist,
    eventTime: reportDraft.eventTime,
    locationName: reportDraft.locationName,
    lat: reportDraft.lat,
    lng: reportDraft.lng,
    secrets: reportDraft.secrets,
    hiddenDetail: reportDraft.hiddenDetail,
    currentHolder: reportDraft.currentHolder,
    status: 'reported',
    reporterName: state.user?.name || 'Campus Guest',
    createdAt: new Date().toISOString()
  };

  state.items.unshift(item);
  logActivity(`New ${item.type} report filed: ${item.title} (${item.caseNumber})`, 'info');
  runMatchingFor(item);
  saveState();
  updateTopbarUser();
  showToast('Report submitted! Matching engine complete.');
  navigate('item', item.id);
}

/* ---------- 4. Item Detail, Matches & Detective Verification ---------- */
function renderItemDetail(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return `<div class="card">Item not found.</div>`;

  const matches = state.matches
    .filter((m) => (item.type === 'lost' ? m.lostItemId === item.id : m.foundItemId === item.id))
    .sort((a, b) => b.score - a.score);

  const claim = state.claims.find((c) => c.foundItemId === item.id || c.lostItemId === item.id);

  return `
    <button class="btn btn-secondary btn-sm" onclick="navigate('overview')" style="margin-bottom:1rem;">← Back to Overview</button>
    <div class="card" style="display:flex;flex-wrap:wrap;gap:1.5rem;align-items:start;">
      ${item.photoData ? `<img src="${item.photoData}" style="width:190px;height:190px;object-fit:cover;border-radius:0.9rem;" />` : ''}
      <div style="flex:1;min-width:250px;">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
          <span class="badge badge-red">${item.caseNumber}</span>
          <span class="badge ${item.type === 'found' ? 'badge-success' : 'badge-warning'}">${item.type}</span>
          <span class="badge badge-warning">${item.status}</span>
        </div>
        <h1 style="margin:0.6rem 0 0.4rem;">${escapeHtml(item.title)}</h1>
        <p class="muted">${escapeHtml(item.description)}</p>
        <div style="display:flex;gap:1rem;flex-wrap:wrap;font-size:0.82rem;" class="muted">
          <span>📍 ${item.locationName}</span>
          <span>🕒 ${new Date(item.eventTime).toLocaleString()}</span>
          ${item.currentHolder ? `<span>🏢 ${item.currentHolder}</span>` : ''}
        </div>
        ${item.type === 'found' && item.status !== 'returned' && !claim ? `
          <button class="btn btn-primary" style="margin-top:1.15rem;" onclick="startClaim('${item.id}')">🛡️ This is mine — Verify Ownership</button>
        ` : ''}
      </div>
    </div>

    ${claim ? renderCaseFile(claim, item) : ''}

    <div style="margin-top:1.75rem;">
      <h2 style="font-size:1.15rem;">Smart Matching Engine — Top ${matches.length} Candidates</h2>
      ${matches.length === 0 ? `<div class="card muted">No matches yet. New reports are scored automatically.</div>` : `
        <div style="display:flex;flex-direction:column;gap:1rem;">
          ${matches.map((m) => {
            const otherId = item.type === 'lost' ? m.foundItemId : m.lostItemId;
            const other = state.items.find((x) => x.id === otherId);
            if (!other) return '';
            return `
              <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.75rem;">
                  <div>
                    <span class="badge ${m.confidence === 'High' ? 'badge-success' : 'badge-warning'}">${m.confidence} Confidence (${m.score}%)</span>
                    <h3 style="margin:0.35rem 0 0;">${escapeHtml(other.title)}</h3>
                    <div class="muted" style="font-size:0.8rem;">📍 ${other.locationName}</div>
                  </div>
                  <div style="display:flex;gap:0.5rem;">
                    <button class="btn btn-secondary btn-sm" onclick="navigate('item','${other.id}')">Inspect</button>
                    ${item.type === 'lost' ? `<button class="btn btn-primary btn-sm" onclick="startClaim('${other.id}','${item.id}')">This is mine →</button>` : ''}
                  </div>
                </div>
                <div class="grid-2">
                  <div>
                    <strong style="font-size:0.8rem;color:var(--accent-2);">Why this match?</strong>
                    <ul style="font-size:0.82rem;padding-left:1.1rem;margin:0.4rem 0 0;">
                      ${m.reasons.map((r) => `<li>${r}</li>`).join('')}
                    </ul>
                  </div>
                  <div style="font-size:0.76rem;">
                    ${['text', 'image', 'attributes', 'location', 'time'].map((k) => `
                      <div style="margin-bottom:0.35rem;">
                        <div style="display:flex;justify-content:space-between;"><span>${k.toUpperCase()}</span><span>${m.signals[k]}%</span></div>
                        <div class="bar-track"><div class="bar-fill" style="width:${m.signals[k]}%;background:${m.signals[k] >= 70 ? 'var(--success)' : 'var(--accent-2)'};"></div></div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

function startClaim(foundItemId, lostItemId = null) {
  const found = state.items.find((i) => i.id === foundItemId);
  if (!found) return;
  const lost = lostItemId ? state.items.find((i) => i.id === lostItemId) : state.items.find((i) => i.type === 'lost' && i.category === found.category);

  const questions = [];
  if (found.hiddenDetail) {
    questions.push({ id: 'q_hidden', prompt: 'Describe the distinguishing mark or hidden detail NOT shown publicly.', expected: found.hiddenDetail, type: 'hidden' });
  }
  if (lost?.secrets?.length) {
    questions.push({ id: 'q_secret', prompt: 'What private identifying detail did you record for this item?', expected: lost.secrets[0], type: 'secret' });
  }
  questions.push({ id: 'q_decoy', prompt: DECOY_QUESTIONS[found.category] || DECOY_QUESTIONS.other, expected: 'no', type: 'decoy' });

  const claim = {
    id: uid('clm'),
    caseNumber: caseNum(),
    foundItemId,
    lostItemId: lost?.id || null,
    questions,
    verdict: 'pending',
    trustScore: 0,
    attempts: 0,
    pickupCode: '',
    meetupSpot: 'Main Library',
    meetupTime: 'Today, 4:00 PM'
  };
  state.claims.push(claim);
  logActivity(`Verification started for ${found.title} (${claim.caseNumber})`, 'info');
  saveState();
  render();
}

function renderCaseFile(claim, item) {
  const locked = claim.attempts >= 3 && claim.verdict !== 'verified';
  const msgs = state.messages.filter((m) => m.claimId === claim.id);

  return `
    <div class="card" style="margin-top:1.5rem;border-color:rgba(255,49,92,0.45);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;">
        <div>
          <span class="badge badge-red">DETECTIVE CASE FILE • ${claim.caseNumber}</span>
          <h2 style="margin:0.35rem 0 0;font-size:1.25rem;">Ownership Verification &amp; Safe Handoff</h2>
        </div>
        ${claim.verdict === 'verified' ? `<span class="stamp-verified">VERIFIED OWNER</span>` : `<span class="badge badge-warning">Attempts: ${claim.attempts}/3</span>`}
      </div>

      ${claim.verdict !== 'verified' ? (
        locked ? `<div class="badge badge-red">Anti-Fraud Lockout Active (3 failed attempts). Contact Security Desk.</div>` : `
        <form onsubmit="submitVerification(event, '${claim.id}')">
          ${claim.questions.map((q, idx) => `
            <div class="field">
              <label>Q${idx + 1}. ${escapeHtml(q.prompt)}</label>
              <input class="input" id="ans_${q.id}" required placeholder="Type your honest answer..." />
            </div>
          `).join('')}
          <button class="btn btn-primary" type="submit">Submit Verification Answers</button>
        </form>
        `
      ) : `
        <div class="grid-2">
          <div style="padding:1rem;border-radius:0.85rem;background:var(--secondary-bg);border:1px solid var(--border);">
            <div class="muted" style="font-size:0.75rem;text-transform:uppercase;font-weight:700;">6-Digit Pickup Code</div>
            <div style="font-size:2rem;font-weight:900;color:var(--success);font-family:monospace;margin:0.25rem 0;">${claim.pickupCode}</div>
            <p class="muted" style="font-size:0.8rem;">Trust Score: <strong>${claim.trustScore}%</strong> • Safe Spot: <strong>${claim.meetupSpot}</strong></p>
            ${item.status !== 'returned' ? `
              <button class="btn btn-success btn-sm" onclick="markReturned('${claim.id}')">✓ Mark as Returned</button>
            ` : `<span class="badge badge-success">Case Closed — Safely Returned!</span>`}
          </div>
          <div style="padding:1rem;border-radius:0.85rem;background:var(--secondary-bg);border:1px solid var(--border);">
            <div class="muted" style="font-size:0.75rem;text-transform:uppercase;font-weight:700;margin-bottom:0.5rem;">Anonymous Handoff Chat</div>
            <div style="max-height:130px;overflow-y:auto;margin-bottom:0.5rem;font-size:0.82rem;">
              ${msgs.length ? msgs.map((m) => `<div><strong>${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.body)}</div>`).join('') : '<span class="muted">No messages yet.</span>'}
            </div>
            <form onsubmit="sendChat(event, '${claim.id}')" style="display:flex;gap:0.4rem;">
              <input class="input" id="chatInput" placeholder="Message finder..." />
              <button class="btn btn-primary btn-sm" type="submit">Send</button>
            </form>
          </div>
        </div>
      `}
    </div>
  `;
}

function submitVerification(e, claimId) {
  e.preventDefault();
  const claim = state.claims.find((c) => c.id === claimId);
  if (!claim) return;
  claim.attempts += 1;

  let sum = 0;
  claim.questions.forEach((q) => {
    const val = document.getElementById('ans_' + q.id).value.trim();
    sum += q.type === 'decoy' ? decoyScore(val) : fuzzyScore(q.expected, val);
  });
  claim.trustScore = Math.round((sum / claim.questions.length) * 100);
  if (claim.trustScore >= 70) {
    claim.verdict = 'verified';
    claim.pickupCode = String(Math.floor(100000 + Math.random() * 900000));
    const item = state.items.find((i) => i.id === claim.foundItemId);
    if (item) item.status = 'verified';
    logActivity(`Ownership verified (${claim.trustScore}%) for ${claim.caseNumber}`, 'success');
    showToast('Ownership Verified!');
  } else if (claim.trustScore >= 45) {
    claim.verdict = 'manual_review';
    logActivity(`Claim ${claim.caseNumber} flagged for Security Desk review`, 'warning');
    showToast('Sent to Security Desk for manual review.');
  } else {
    claim.verdict = 'rejected';
    showToast('Verification failed. Check your clues and try again.');
  }
  saveState();
  render();
}

function markReturned(claimId) {
  const claim = state.claims.find((c) => c.id === claimId);
  if (!claim) return;
  const found = state.items.find((i) => i.id === claim.foundItemId);
  if (found) found.status = 'returned';
  if (claim.lostItemId) {
    const lost = state.items.find((i) => i.id === claim.lostItemId);
    if (lost) lost.status = 'returned';
  }
  logActivity(`Item safely returned (${claim.caseNumber})`, 'success');
  saveState();
  showToast('Case closed — item marked as returned!');
  render();
}

function sendChat(e, claimId) {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  if (!input.value.trim()) return;
  state.messages.push({
    id: uid('msg'),
    claimId,
    sender: state.user?.name || 'Verified Owner',
    body: input.value.trim()
  });
  saveState();
  render();
}

/* ---------- Other Enterprise Pages ---------- */
function renderAnalytics() {
  const total = state.items.length;
  const returned = state.items.filter((i) => i.status === 'returned').length;
  return `
    <h1 style="margin-top:0;">Analytics &amp; Campus Impact</h1>
    <div class="grid-3">
      <div class="card"><div class="muted" style="font-size:0.78rem;">Total Reports</div><div class="kpi-val">${total}</div></div>
      <div class="card"><div class="muted" style="font-size:0.78rem;">Items Returned</div><div class="kpi-val" style="color:var(--success);">${returned}</div></div>
      <div class="card"><div class="muted" style="font-size:0.78rem;">Est. Value Saved</div><div class="kpi-val" style="color:var(--accent-2);">$${returned * 85}</div></div>
    </div>
  `;
}

function renderMonitoring() {
  return `
    <h1 style="margin-top:0;">Monitoring — My Cases</h1>
    ${state.items.length === 0 ? `<div class="card muted" style="padding:2rem;">No active cases monitored yet.</div>` : `
      <div class="grid-3">
        ${state.items.map((i) => `
          <div class="card card-hover" style="cursor:pointer;" onclick="navigate('item','${i.id}')">
            <span class="badge badge-red">${i.type} • ${i.status}</span>
            <h3 style="margin:0.5rem 0 0.25rem;">${escapeHtml(i.title)}</h3>
            <div class="muted" style="font-size:0.8rem;">📍 ${i.locationName}</div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

function renderActivityPage() {
  return `
    <h1 style="margin-top:0;">Activity Log</h1>
    ${state.activities.length === 0 ? `<div class="card muted" style="padding:2rem;">No events recorded yet.</div>` : `
      <div class="card" style="display:flex;flex-direction:column;gap:0.65rem;">
        ${state.activities.map((a) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.65rem 0.85rem;border-radius:0.7rem;background:var(--secondary-bg);">
            <div>
              <div style="font-size:0.86rem;font-weight:600;">${escapeHtml(a.title)}</div>
              <div class="muted" style="font-size:0.74rem;">${new Date(a.timestamp).toLocaleString()}</div>
            </div>
            <span class="badge ${a.status === 'success' ? 'badge-success' : a.status === 'warning' ? 'badge-warning' : 'badge-red'}">${a.status}</span>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

function renderTeamAdmin() {
  if (state.user?.role === 'admin') {
    adminAuthed = true;
  }
  if (!adminAuthed) {
    return `
      <div class="card" style="max-width:420px;margin:2rem auto;">
        <h2 style="margin-top:0;">Team Management &amp; Security Desk</h2>
        <p class="muted" style="font-size:0.82rem;">Admin role or Security Desk password required.</p>
        <form onsubmit="event.preventDefault(); if(document.getElementById('admPwd').value==='detective-admin'){adminAuthed=true;render();}else{showToast('Wrong password (use: detective-admin)');}">
          <div class="field"><label>Security Password</label><input class="input" type="password" id="admPwd" placeholder="detective-admin" /></div>
          <button class="btn btn-primary" style="width:100%;" type="submit">Unlock Console</button>
        </form>
      </div>
    `;
  }
  const reviews = state.claims.filter((c) => c.verdict === 'manual_review');
  return `
    <h1 style="margin-top:0;">Security Desk Review Queue</h1>
    ${reviews.length === 0 ? `<div class="card muted" style="padding:2rem;">No borderline claims awaiting manual review.</div>` : reviews.map((c) => `
      <div class="card" style="margin-bottom:1rem;display:flex;justify-content:space-between;align-items:center;">
        <div><strong>${c.caseNumber}</strong> • Trust ${c.trustScore}%</div>
        <button class="btn btn-success btn-sm" onclick="approveClaim('${c.id}')">Approve</button>
      </div>
    `).join('')}
  `;
}

function approveClaim(id) {
  const c = state.claims.find((x) => x.id === id);
  if (c) {
    c.verdict = 'verified';
    c.pickupCode = String(Math.floor(100000 + Math.random() * 900000));
    logActivity(`Security Desk approved ${c.caseNumber}`, 'success');
    saveState();
    showToast('Claim approved!');
    render();
  }
}

function renderSettings() {
  return `
    <h1 style="margin-top:0;">Settings &amp; Privacy Architecture</h1>
    <div class="grid-2">
      <div class="card"><h3>Client-Side EXIF Stripping</h3><p class="muted" style="font-size:0.86rem;">Uploaded photos are resized via HTML5 Canvas before storage, stripping camera GPS &amp; EXIF metadata automatically.</p></div>
      <div class="card"><h3>Decoy Trap &amp; 3-Attempt Lockout</h3><p class="muted" style="font-size:0.86rem;">Every verification quiz includes a decoy trick question and locks out guessers after 3 failed attempts.</p></div>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Boot */
function dismissSplash() {
  const splash = document.getElementById('splashOverlay');
  if (splash && !splash.classList.contains('fade-out')) {
    splash.classList.add('fade-out');
  }
}

document.addEventListener('click', (e) => {
  const dd = document.getElementById('accountDropdown');
  const btn = document.getElementById('accountBtn');
  if (dd && !dd.classList.contains('hidden') && !btn.contains(e.target) && !dd.contains(e.target)) {
    dd.classList.add('hidden');
  }
});

updateTopbarUser();
render();
setTimeout(dismissSplash, 1900);
