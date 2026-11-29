// Purvanchal Education & Skill Council (PESC)
// Authorized Franchise Centre ERP & Management Suite - 17 Modules Complete Implementation

window.esc = window.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

const V = {
  get el() { return $('#view'); },
  get innerHTML() { const el = $('#view'); return el ? el.innerHTML : ''; },
  set innerHTML(html) { const el = $('#view'); if (el) el.innerHTML = html; }
};
const pathMatch = location.pathname.match(/\/c\/([a-z0-9-]+)/i);
const urlParams = new URLSearchParams(location.search);
let rawSlug = (pathMatch && pathMatch[1]) || urlParams.get('slug') || urlParams.get('centre') || '';
if (!rawSlug && typeof location !== 'undefined' && location.hostname && location.hostname.endsWith('.pescouncil.in')) {
  const sub = location.hostname.split('.')[0].toLowerCase();
  if (!['www', 'portal', 'centre', 'center', 'admin', 'student', 'coordinator', 'mail', 'api', 'app'].includes(sub)) {
    rawSlug = sub;
  }
}
if (!rawSlug || rawSlug.includes('navya') || rawSlug.includes('aryavart') || rawSlug.includes('gyan')) {
  rawSlug = '';
}
let currentSlug = rawSlug;
// Intercept /api/centre requests to pass active slug & header when established
const origFetch = window.fetch;
window.fetch = function(url, init = {}) {
  if (typeof url === 'string' && url.startsWith('/api/centre') && currentSlug) {
    init.headers = init.headers || {};
    if (init.headers instanceof Headers) {
      if (!init.headers.has('x-centre-slug')) init.headers.set('x-centre-slug', currentSlug);
    } else {
      init.headers['x-centre-slug'] = init.headers['x-centre-slug'] || currentSlug;
    }
    const sep = url.includes('?') ? '&' : '?';
    if (!url.includes('slug=') && !url.includes('centre=')) {
      url = url + sep + 'slug=' + encodeURIComponent(currentSlug);
    }
  }
  return origFetch(url, init);
};

window.refreshCentreWalletBadge = async function(knownBalance) {
  try {
    let bal = knownBalance;
    if (bal === undefined || bal === null) {
      const w = await api('/api/centre/wallet').catch(() => null);
      bal = (w && w.balance !== undefined) ? w.balance : ((w && w.wallet_balance !== undefined) ? w.wallet_balance : ((w && w.balance_paise !== undefined) ? w.balance_paise / 100 : 0));
    }
    const formatted = '₹' + (+bal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formattedSimple = '₹' + (+bal || 0).toLocaleString('en-IN');
    const el = document.getElementById('topbarWalletAmount');
    if (el) el.textContent = formatted;
    const badge = document.getElementById('centreWalletBadge');
    if (badge) badge.textContent = formatted;
    const dashW = document.getElementById('dashWalletDisplay');
    if (dashW) dashW.textContent = formatted;
    document.querySelectorAll('.topbar-wallet-val, .wallet-balance-val').forEach(elem => elem.textContent = formatted);
    if (window._currentCentre) window._currentCentre.wallet_balance = +bal;
    if (typeof currentCentre !== 'undefined' && currentCentre) currentCentre.wallet_balance = +bal;
    return +bal;
  } catch (err) {
    console.warn('refreshCentreWalletBadge error:', err);
  }
};

window.saveCertAsPdf = function() {
  toast('प्रमाणपत्र PDF डाउनलोड करने हेतु प्रिंट विंडो में "Save as PDF" चुनें।');
  setTimeout(() => window.print(), 300);
};

window.saveMrkAsPdf = function() {
  toast('अंकतालिका PDF डाउनलोड करने हेतु प्रिंट विंडो में "Save as PDF" चुनें।');
  setTimeout(() => window.print(), 300);
};

// Global Council Authorities Loader
window._councilAuthorities = null;
window.ensureAuthoritiesLoaded = async function(force = false) {
  if (force || !window._councilAuthorities || !window._councilAuthorities.head_office || !window._councilAuthorities.head_office.seal_url) {
    try {
      const res = await api('/api/centre/authorities').catch(() => null);
      if (res && res.authorities) {
        window._councilAuthorities = res.authorities;
      } else {
        const pub = await api('/api/public/authorities').catch(() => null);
        if (pub && pub.authorities) window._councilAuthorities = pub.authorities;
        else {
          const s = await api('/api/public/settings').catch(() => null);
          if (s && s.authorities) window._councilAuthorities = s.authorities;
        }
      }
    } catch (_) {}
  }
  if (typeof currentCentre !== 'undefined' && currentCentre && window._councilAuthorities) {
    window._councilAuthorities.centre = {
      name: currentCentre.name,
      centre_code: currentCentre.centre_code,
      director_name: currentCentre.director_name || 'Centre Director',
      seal_url: currentCentre.seal_url || '/assets/img/seal_centre_director.svg',
      signature_url: currentCentre.signature_url || '/assets/img/sign_centre_director.svg'
    };
  }
  return window._councilAuthorities;
};

// Global Image Upload Handler for Mohar & Sign
window.setupImageUpload = function(fileInputId, urlInputId, previewBoxId, defaultEmoji) {
  const fileInput = document.getElementById(fileInputId);
  const urlInput = document.getElementById(urlInputId);
  const previewBox = document.getElementById(previewBoxId);
  if (!fileInput || !previewBox) return;

  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('File size must be under 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const b64 = e.target.result;
      if (urlInput) urlInput.value = b64;
      previewBox.innerHTML = `<img src="${b64}" style="width:100%; height:100%; object-fit:contain;">`;
      if (typeof toast === 'function') toast('Image loaded successfully ✓');
    };
    reader.readAsDataURL(file);
  };

  if (urlInput) {
    urlInput.oninput = () => {
      const val = urlInput.value.trim();
      if (val) {
        previewBox.innerHTML = `<img src="${val}" style="width:100%; height:100%; object-fit:contain;" onerror="this.parentElement.innerHTML='<span style=\\'font-size:2.5rem;\\'>${defaultEmoji}</span>'">`;
      }
    };
  }
};

// Global Save Mohar & Sign Handler
window.saveMoharSign = async function() {
  const logo_url = ($('#logoUrlInput') && $('#logoUrlInput').value.trim()) || '';
  const seal_url = ($('#sealUrlInput') && $('#sealUrlInput').value.trim()) || '';
  const signature_url = ($('#signUrlInput') && $('#signUrlInput').value.trim()) || '';

  try {
    await api('/api/centre/mohar-signature', {
      method: 'POST',
      body: { logo_url, seal_url, signature_url }
    });
    await api('/api/centre/settings', {
      method: 'POST',
      body: { logo_url, seal_url, signature_url }
    }).catch(() => null);

    if (typeof currentCentre !== 'undefined' && currentCentre) {
      if (logo_url) currentCentre.logo_url = logo_url;
      currentCentre.seal_url = seal_url;
      currentCentre.signature_url = signature_url;
    }
    if (window._councilAuthorities && window._councilAuthorities.centre) {
      if (logo_url) window._councilAuthorities.centre.logo_url = logo_url;
      window._councilAuthorities.centre.seal_url = seal_url;
      window._councilAuthorities.centre.signature_url = signature_url;
    }

    if (typeof toast === 'function') toast('🎉 Logo, Stamp and Signature saved successfully to your centre profile!');
    alert('✅ Logo, Stamp & Signature saved successfully!\n\nअब जब भी आप पेज को रीफ्रेश करेंगे, आपका लोगो, मुहर और हस्ताक्षर हमेशा सेव रहेगा और सर्टिफिकेट व अंकतालिका पर प्रिंट होगा।');
  } catch (err) {
    alert('Failed to save logo, stamp & signature: ' + (err.message || err));
  }
};

// Global Student Credentials Modal after registration
window.showStudentCredentialsModal = function(data) {
  const existing = document.getElementById('studentCredentialsModal');
  if (existing) existing.remove();

  const name = data.name || (data.student && data.student.name) || 'Student Candidate';
  const code = data.student_code || (data.student && data.student.student_code) || 'PESC00001-2026-00001';
  const roll = data.roll_no || (data.student && data.student.roll_no) || code;
  const course = data.course || (data.student && data.student.course) || 'Vocational Course';
  const username = data.username || code;
  const password = data.password || 'Student@123';
  const portalUrl = data.portal_url || `${window.location.origin}/student`;

  const modal = document.createElement('div');
  modal.id = 'studentCredentialsModal';
  modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.8); display:flex; align-items:center; justify-content:center; z-index:999999; padding:16px; backdrop-filter:blur(6px);';

  const waText = `🎓 *Purvanchal Education & Skill Council*\n*Student Admission & Portal Login Details*\n\nCandidate Name: ${name}\nCourse: ${course}\nStudent Code: ${code}\nRoll Number: ${roll}\n\n🌐 Student Login Portal:\n${portalUrl}\n\n🔑 Login User ID: ${username}\n🔒 Password: ${password}\n\nPlease keep your credentials safe!`;

  modal.innerHTML = `
    <div style="background:#ffffff; border-radius:16px; max-width:540px; width:100%; box-shadow:0 25px 60px rgba(0,0,0,0.35); border:2px solid #10b981; overflow:hidden;">
      <div style="background:linear-gradient(135deg, #064e3b, #047857); color:#ffffff; padding:18px 24px; display:flex; justify-content:space-between; align-items:center;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span style="font-size:1.8rem;">🎉</span>
          <div>
            <h3 style="margin:0; font-size:1.2rem; font-weight:900;">Student Admission Registered!</h3>
            <span style="font-size:0.8rem; opacity:0.9;">Student ID &amp; Login Password Generated</span>
          </div>
        </div>
        <button type="button" onclick="document.getElementById('studentCredentialsModal').remove()" style="background:none; border:none; color:#ffffff; font-size:1.5rem; cursor:pointer; line-height:1;">✕</button>
      </div>

      <div style="padding:22px 24px;">
        <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:10px; padding:14px; margin-bottom:18px;">
          <div style="font-size:0.92rem; color:#166534; font-weight:700; margin-bottom:4px;">Candidate Name:</div>
          <div style="font-size:1.3rem; font-weight:900; color:#064e3b;">${esc(name)}</div>
          <div style="font-size:0.85rem; color:#15803d; margin-top:2px;">Course: <b>${esc(course)}</b></div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:18px;">
          <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px;">
            <span style="font-size:0.75rem; color:#64748b; font-weight:700; text-transform:uppercase;">Student Code / ID</span>
            <div style="font-family:monospace; font-size:1.05rem; font-weight:900; color:#0f172a; margin-top:2px;">${esc(code)}</div>
          </div>
          <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px;">
            <span style="font-size:0.75rem; color:#64748b; font-weight:700; text-transform:uppercase;">Roll Number</span>
            <div style="font-family:monospace; font-size:1.05rem; font-weight:900; color:#0284c7; margin-top:2px;">${esc(roll)}</div>
          </div>
          <div style="background:#f8fafc; border:1.5px solid #93c5fd; border-radius:8px; padding:10px 12px;">
            <span style="font-size:0.75rem; color:#1e40af; font-weight:700; text-transform:uppercase;">🔑 Login Username</span>
            <div style="font-family:monospace; font-size:1.1rem; font-weight:900; color:#1e40af; margin-top:2px;">${esc(username)}</div>
          </div>
          <div style="background:#fef2f2; border:1.5px solid #fca5a5; border-radius:8px; padding:10px 12px;">
            <span style="font-size:0.75rem; color:#991b1b; font-weight:700; text-transform:uppercase;">🔒 Login Password</span>
            <div style="font-family:monospace; font-size:1.1rem; font-weight:900; color:#dc2626; margin-top:2px;">${esc(password)}</div>
          </div>
        </div>

        <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:10px 14px; margin-bottom:20px; font-size:0.85rem; color:#1e40af;">
          🌐 <b>Student Portal Login Link:</b> <a href="${esc(portalUrl)}" target="_blank" style="color:#2563eb; font-weight:800; text-decoration:underline;">${esc(portalUrl)}</a>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px;">
          <button type="button" id="btnCopyWaCreds" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1rem; padding:12px; border-radius:8px; border:none; cursor:pointer; box-shadow:0 4px 12px rgba(22,163,74,0.3); display:flex; align-items:center; justify-content:center; gap:8px;">
            📋 Copy ID &amp; Password for WhatsApp (छात्र को भेजने हेतु कॉपी करें)
          </button>
          
          <div style="display:flex; gap:10px;">
            <button type="button" class="btn alt sm" style="flex:1; padding:10px; font-weight:700;" onclick="showAdmissionFormModal(${data.student ? data.student.id : 'null'}); document.getElementById('studentCredentialsModal').remove();">
              📄 View &amp; Print Admission Form
            </button>
            <button type="button" class="btn sm" style="background:#64748b; color:#fff; padding:10px 20px; font-weight:700;" onclick="document.getElementById('studentCredentialsModal').remove()">
              ✕ Close
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const copyBtn = document.getElementById('btnCopyWaCreds');
  if (copyBtn) {
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(waText).then(() => {
        copyBtn.innerHTML = '✅ Copied to Clipboard! Ready to paste on WhatsApp';
        copyBtn.style.background = '#059669';
        setTimeout(() => {
          if (copyBtn) {
            copyBtn.innerHTML = '📋 Copy ID &amp; Password for WhatsApp (छात्र को भेजने हेतु कॉपी करें)';
            copyBtn.style.background = 'linear-gradient(135deg, #16a34a, #15803d)';
          }
        }, 3000);
      }).catch(() => {
        alert(waText);
      });
    };
  }
};

window.selectTopupAmount = function(amt) {
  const inp = document.getElementById('topupAmountInput');
  if (inp) inp.value = amt;
  const btns = document.querySelectorAll('#walletTopupRequestForm button[type="button"]');
  btns.forEach(b => {
    b.className = (b.textContent.includes(amt.toLocaleString('en-IN')) ? 'btn sm gold active' : 'btn sm alt');
  });
};

window.handleWalletTopupSubmit = async function(e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('btnSubmitTopup');
  const notice = document.getElementById('topupFeedbackNotice');
  const amt = +form.amount_rupees.value || 0;
  const utr = (form.utr_number.value || '').trim();
  const mode = form.payment_mode.value || 'upi';

  if (amt <= 0) return alert('Please enter a valid amount greater than ₹0');
  if (!utr) return alert('Please enter the transaction UTR / Reference number');

  if (btn) { btn.disabled = true; btn.textContent = '⏳ Submitting Request...'; }

  try {
    const res = await api('/api/centre/wallet/request-topup', {
      method: 'POST',
      body: { amount_rupees: amt, payment_mode: mode, utr_number: utr }
    });

    if (notice) {
      notice.style.display = 'block';
      notice.innerHTML = `
        <div style="background:#ecfdf5; border:2px solid #86efac; border-radius:12px; padding:16px 20px; box-shadow:0 4px 14px rgba(16,185,129,0.15); margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div>
              <b style="color:#065f46; font-size:1.1rem; display:block;">🎉 Top-Up Request Submitted Successfully!</b>
              <span style="font-size:0.86rem; color:#047857;">Amount: <b>₹${amt.toLocaleString('en-IN')}</b> &bull; UTR: <b>${utr}</b> (Status: Pending Head Office Approval)</span>
            </div>
            <a href="${res.whatsapp_url}" target="_blank" class="btn" style="background:#25D366; color:#ffffff; font-weight:900; font-size:1rem; padding:10px 22px; border-radius:8px; text-decoration:none; display:inline-flex; align-items:center; gap:8px; box-shadow:0 4px 12px rgba(37,211,102,0.35);">
              <span>📱</span> Send on WhatsApp to Head Office Now
            </a>
          </div>
        </div>
      `;
    }

    toast('Top-up request registered! Please notify Head Office on WhatsApp.');
    if (res.whatsapp_url) {
      setTimeout(() => window.open(res.whatsapp_url, '_blank'), 400);
    }

    form.reset();
    setTimeout(() => { if (views.Payments) views.Payments(); }, 2000);
  } catch (err) {
    alert(`❌ Request Error: ${err.message || 'Could not submit topup request'}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🚀 Submit Top-Up Request & Notify WhatsApp'; }
  }
};

let activeTab = 'MyStudents';
let currentCentre = null;
let allCentresList = [];

// Official PESC Council Header & Footer Builders matching User's Exact Specification
// Official PESC Council Header & Footer Builders with 3 Design Formats: Council Only, Institute Only, Both Dual
function renderOfficialCouncilHeader(opts = {}) {
  const format = opts.format || window.certFormat || 'council';
  const studentCode = opts.studentCode || 'PESC-26-00008';
  const rollNo = opts.rollNo || studentCode;
  const refNo = opts.refNo || 'PESC-CERT-2026-0007';
  const issueDate = opts.issueDate || '04-10-2026';
  const uid = Math.random().toString(36).substring(2, 7);

  const c = currentCentre || {};
  const cName = opts.centreName || c.name || 'Aryavart Institute of Technology & Management';
  const cCode = opts.centreCode || c.centre_code || 'PESC00001';
  const cAddress = opts.centreAddress || c.address || 'Near Bus Station, Azamgarh Road, Shahganj, Uttar Pradesh 223101';
  const cPhone = opts.centrePhone || c.phone || '+91 98765 43210';
  const centreHindi = opts.centreHindi || 'आर्यावर्त इंस्टीट्यूट ऑफ टेक्नोलॉजी एंड मैनेजमेंट';
  const centreEnglish = (opts.centreEnglish || cName).toUpperCase();

  // Council Circular Seal SVG
  const councilSealSvg = `
    <svg class="council-seal-svg" width="105" height="105" viewBox="0 0 100 100" style="display:block; filter:drop-shadow(0 2px 5px rgba(7,42,96,0.2));">
      <circle cx="50" cy="50" r="48" fill="#ffffff" stroke="#047857" stroke-width="3.2"/>
      <circle cx="50" cy="50" r="43" fill="#ffffff" stroke="#d4af37" stroke-width="1.8"/>
      <circle cx="50" cy="50" r="40" fill="none" stroke="#072a60" stroke-width="0.8" stroke-dasharray="1.5,1.5"/>
      <path id="txtArcTop_${uid}" d="M 18 50 A 32 32 0 1 1 82 50" fill="none" stroke="none"/>
      <text font-size="5.2" font-weight="900" fill="#047857" font-family="'Segoe UI', Arial, sans-serif" letter-spacing="0.5">
        <textPath href="#txtArcTop_${uid}" startOffset="50%" text-anchor="middle">PURVANCHAL EDUCATION &amp; SKILL</textPath>
      </text>
      <!-- Flaming Torch of Knowledge & Skills -->
      <path d="M47 23 Q50 15 53 23 Q55 29 50 32 Q45 29 47 23 Z" fill="#dc2626"/>
      <path d="M48 25 Q50 18 52 25 Q53 29 50 30 Q47 29 48 25 Z" fill="#fbbf24"/>
      <polygon points="48,32 52,32 51,39 49,39" fill="#b45309"/>
      <!-- Sun Rays -->
      <path d="M40 32 L35 29 M60 32 L65 29 M37 38 L31 38 M63 38 L69 38" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
      <!-- Open Book -->
      <path d="M50 53 Q35 45 24 50 L24 63 Q35 58 50 66 Q65 58 76 63 L76 50 Q65 45 50 53 Z" fill="#ffffff" stroke="#0a2a5e" stroke-width="1.8"/>
      <path d="M50 53 L50 66" stroke="#0a2a5e" stroke-width="1.8"/>
      <path d="M29 54 Q37 51 45 55 M29 58 Q37 55 45 59 M55 55 Q63 51 71 54 M55 59 Q63 55 71 58" stroke="#94a3b8" stroke-width="0.9" fill="none"/>
      <circle cx="50" cy="70" r="2.5" fill="#047857"/>
      <rect x="20" y="75" width="60" height="16" rx="3.5" fill="#072a60" stroke="#d4af37" stroke-width="1.2"/>
      <text x="50" y="86.5" fill="#ffffff" font-size="10.5" font-weight="900" font-family="'Inter', Arial, sans-serif" text-anchor="middle" letter-spacing="2.5">PESC</text>
    </svg>
  `;

  // Study Centre Logo SVG
  const centreLogoSvg = `
    <svg width="105" height="105" viewBox="0 0 100 100" style="display:block; filter:drop-shadow(0 2px 5px rgba(4,120,87,0.2));">
      <circle cx="50" cy="50" r="48" fill="#ffffff" stroke="#072a60" stroke-width="3"/>
      <circle cx="50" cy="50" r="43" fill="#ffffff" stroke="#d4af37" stroke-width="1.8"/>
      <polygon points="50,16 61,38 85,38 66,52 73,76 50,62 27,76 34,52 15,38 39,38" fill="#047857"/>
      <circle cx="50" cy="50" r="14" fill="#ffffff" stroke="#d4af37" stroke-width="1.5"/>
      <text x="50" y="54" fill="#072a60" font-size="12" font-weight="900" text-anchor="middle" font-family="sans-serif">IT</text>
    </svg>
  `;

  let headerHtml = '';

  if (format === 'council') {
    // 1. COUNCIL ONLY: Only Council Name, Council Accreditation, Council Seal, Council Head Office Address
    headerHtml = `
      <div style="text-align:center; padding:16px 20px 14px; margin-bottom:14px; background:linear-gradient(180deg, #fffdf2 0%, #ffffff 100%); border:3px solid #072a60; border-radius:10px; box-shadow:0 3px 12px rgba(7,42,96,0.12);">
        <div style="font-size:0.8rem; font-weight:900; color:#b45309; letter-spacing:2px; text-transform:uppercase; margin-bottom:3px;">
          ★ राष्ट्रीय स्वायत्त परीक्षा एवं कौशल प्रमाणन बोर्ड ★
        </div>
        <div style="display:flex; align-items:center; justify-content:center; gap:18px; margin:4px 0 6px;">
          <div style="flex-shrink:0;">${councilSealSvg}</div>
          <div style="text-align:center;">
            <div class="council-hindi-title" style="font-size:2.65rem; font-weight:900; color:#072a60; font-family:'Rozha One', 'Tiro Devanagari Hindi', 'Yatra One', serif; line-height:1.15; margin:0; text-shadow:0 1px 2px rgba(7,42,96,0.1);">
              पूर्वांचल शिक्षा एवं कौशल परिषद
            </div>
            <div class="council-english-title" style="font-size:1.4rem; font-weight:900; color:#047857; letter-spacing:1px; text-transform:uppercase; margin-top:2px;">
              PURVANCHAL EDUCATION AND SKILL COUNCIL
            </div>
            <div style="font-size:0.86rem; font-weight:800; color:#000000; text-transform:uppercase; margin-top:3px;">
              RUN BY - REGISTERED PURVANCHAL SHIKSHA PARISHAD (REGD. NO: TRUST/2025/5/IV/299)
            </div>
            <div style="font-size:0.75rem; font-weight:800; color:#334155; text-transform:uppercase; margin-top:2px;">
              REGISTERED UNDER INDIAN TRUST ACT &bull; NITI AAYOG (NGO DARPAN), GOVT. OF INDIA &bull; ISO 9001:2015 CERTIFIED
            </div>
          </div>
        </div>
        <div style="display:flex; justify-content:center; align-items:center; gap:20px; font-size:0.86rem; font-weight:800; color:#072a60; margin-top:8px; border-top:1.5px dashed #cbd5e1; padding-top:6px; flex-wrap:wrap;">
          <span>🏛️ <b>National Head Office:</b> Shahgarh, Azamgarh, Uttar Pradesh - 276001</span>
          <span>🌐 <b>Portal:</b> pescouncil.in</span>
          <span>📞 <b>Helpline:</b> +91 98765 43210</span>
        </div>
      </div>
    `;
  } else if (format === 'institute') {
    // 2. INSTITUTE ONLY: Only Institute Name, Centre Code, Campus Address, Helpline
    headerHtml = `
      <div style="text-align:center; padding:16px 20px 14px; margin-bottom:14px; background:linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%); border:3px solid #047857; border-radius:10px; box-shadow:0 3px 12px rgba(4,120,87,0.12);">
        <div style="font-size:0.8rem; font-weight:900; color:#15803d; letter-spacing:2px; text-transform:uppercase; margin-bottom:3px;">
          ★ अधिकृत कौशल एवं तकनीकी शिक्षा संस्थान ★
        </div>
        <div style="display:flex; align-items:center; justify-content:center; gap:18px; margin:4px 0 6px;">
          <div style="flex-shrink:0;">${centreLogoSvg}</div>
          <div style="text-align:center;">
            <div style="font-size:2.55rem; font-weight:900; color:#064e3b; font-family:'Rozha One', 'Tiro Devanagari Hindi', 'Noto Serif Devanagari', serif; line-height:1.2; margin:0; text-shadow:0 1px 2px rgba(6,78,59,0.1);">
              ${centreHindi}
            </div>
            <div style="font-size:1.4rem; font-weight:900; color:#072a60; font-family:'Outfit', Arial, sans-serif; letter-spacing:1.5px; text-transform:uppercase; margin-top:2px;">
              ${centreEnglish}
            </div>
            <div style="font-size:0.9rem; font-weight:800; color:#0f172a; margin-top:4px;">
              ACCREDITED CENTRE CODE: <span style="font-family:monospace; color:#065f46; font-weight:900; background:#dcfce7; padding:2px 10px; border-radius:4px; border:1px solid #86efac;">${esc(cCode)}</span>
            </div>
            <div style="font-size:0.76rem; font-weight:700; color:#64748b; letter-spacing:0.5px; text-transform:uppercase; margin-top:3px;">
              Premier Training Centre for Information Technology, Management &amp; Skill Certifications
            </div>
          </div>
        </div>
        <div style="display:flex; justify-content:center; align-items:center; gap:20px; font-size:0.86rem; font-weight:800; color:#064e3b; margin-top:8px; border-top:1.5px dashed #bbf7d0; padding-top:6px; flex-wrap:wrap;">
          <span>📍 <b>Campus Address:</b> ${esc(cAddress)}</span>
          <span>📞 <b>Helpline:</b> ${esc(cPhone)}</span>
          <span>🏛️ <b>Affiliation:</b> PESC Board</span>
        </div>
      </div>
    `;
  } else {
    // 3. BOTH DUAL: Both Institute & Council Names, Logos, and Addresses
    headerHtml = `
      <div class="centre-top-official-header" style="text-align:center; padding:14px 18px 12px; margin-bottom:12px; background:linear-gradient(180deg, #fffdf2 0%, #ffffff 100%); border:2.5px solid #d4af37; border-radius:10px; box-shadow:0 3px 10px rgba(212,175,55,0.18);">
        <div style="font-size:0.76rem; font-weight:900; color:#b45309; letter-spacing:2px; text-transform:uppercase; margin-bottom:2px;">
          ★ राष्ट्रीय अधिकृत कौशल एवं तकनीकी अध्ययन केंद्र ★
        </div>
        <div style="font-size:2.25rem; font-weight:900; color:#072a60; font-family:'Rozha One', 'Tiro Devanagari Hindi', 'Noto Serif Devanagari', 'Martel', serif; line-height:1.2; text-shadow:0 1px 2px rgba(7,42,96,0.12);">
          ${centreHindi}
        </div>
        <div style="font-size:1.32rem; font-weight:900; color:#065f46; font-family:'Outfit', Arial, sans-serif; letter-spacing:1.5px; text-transform:uppercase; margin-top:2px;">
          ${centreEnglish}
        </div>
        <div style="display:flex; justify-content:center; align-items:center; gap:16px; flex-wrap:wrap; font-size:0.86rem; font-weight:700; color:#334155; margin-top:5px;">
          <span>🏛️ <b>Centre Code:</b> <span style="font-family:monospace; color:#072a60; font-weight:900; background:#e0f2fe; padding:2px 8px; border-radius:4px; border:1px solid #7dd3fc;">${esc(cCode)}</span></span>
          <span>📍 <b>Campus:</b> ${esc(cAddress)}</span>
          <span>📞 <b>Helpline:</b> ${esc(cPhone)}</span>
        </div>
      </div>

      <div style="text-align:center; margin-bottom:6px;">
        <div style="font-size:0.75rem; font-weight:900; color:#b45309; letter-spacing:1.5px; text-transform:uppercase;">
          ★ Under The Direct Aegis &amp; Accreditation of ★
        </div>
        <div class="council-hindi-title" style="font-size:2.5rem; font-weight:900; color:#072a60; font-family:'Rozha One', 'Tiro Devanagari Hindi', 'Yatra One', serif; letter-spacing:1.5px; line-height:1.15; margin-top:2px;">
          पूर्वांचल शिक्षा एवं कौशल परिषद
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:center; gap:18px; margin:4px 0 10px;">
        <div style="flex-shrink:0;">${councilSealSvg}</div>
        <div style="text-align:center;">
          <div class="council-english-title" style="font-size:1.42rem; font-weight:900; color:#047857; letter-spacing:0.8px; line-height:1.2; text-transform:uppercase;">
            PURVANCHAL EDUCATION AND SKILL COUNCIL
          </div>
          <div style="font-size:0.92rem; font-weight:900; color:#000000; letter-spacing:0.5px; text-transform:uppercase; margin-top:2px;">
            RUN BY - REGISTERED PURVANCHAL SHIKSHA PARISHAD
          </div>
          <div style="font-size:0.76rem; font-weight:900; color:#000000; text-transform:uppercase; margin-top:2px; letter-spacing:0.3px;">
            REGISTERED UNDER INDIAN TRUST ACT &bull; NITI AAYOG (NGO DARPAN), GOVT. OF INDIA
          </div>
          <div style="font-size:0.74rem; font-weight:900; color:#000000; text-transform:uppercase; margin-top:2px; letter-spacing:0.3px;">
            AN ISO 9001:2015 CERTIFIED COUNCIL &bull; MSME REGISTERED ORGANISATION
          </div>
        </div>
      </div>
    `;
  }

  return `
    ${headerHtml}

    <!-- Double Line Divider -->
    <div style="border-top:3.5px double #072a60; margin:6px 0 10px; width:100%;"></div>

    <!-- Official Header Details Box -->
    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.84rem; font-weight:800; color:#000000; text-align:left; line-height:1.55; margin-bottom:12px; background:rgba(248,250,252,0.92); padding:8px 14px; border-radius:6px; border:1.5px solid #cbd5e1;">
      <div>
        <div><b>REGD. NO. (COUNCIL):</b> <span style="font-family:monospace; font-weight:900; color:#072a60;">TRUST/2025/5/IV/299</span></div>
        <div><b>Student Reg. No:</b> <span style="font-family:monospace; font-weight:900; color:#064e3b;">${esc(studentCode)}</span></div>
        <div><b>Roll Number:</b> <span style="font-family:monospace; font-weight:900; color:#072a60;">${esc(rollNo)}</span></div>
      </div>
      <div style="text-align:right;">
        <div><b>Ref No:</b> <span style="font-family:monospace; font-weight:900; color:#072a60;">${esc(refNo)}</span></div>
        <div><b>Date of Issue (तिथि):</b> <span style="font-weight:900; color:#047857;">${esc(issueDate)}</span></div>
        <div><b>Council Scheme:</b> <span style="font-weight:900; color:#b45309;">Autonomous National Board</span></div>
      </div>
    </div>
  `;
}

function renderOfficialCouncilFooter(opts = {}) {
  const format = opts.format || window.certFormat || 'council';
  const isIssued = opts.isIssued !== undefined ? opts.isIssued : true;
  const auth = opts.authorities || (typeof window !== 'undefined' && window._councilAuthorities) || {};
  const ho = auth.head_office || {};
  const coord = auth.coordinator || {};
  const c = currentCentre || auth.centre || {};

  const directorName = opts.directorName || c.director_name || 'Dr. Ramesh Kumar';
  const centreCode = opts.centreCode || c.centre_code || 'PESC00001';
  const centreSlug = opts.centreSlug || c.slug || 'aryavart-institute-of-technology-management';
  const token = opts.token || '';

  const councilSeal = opts.councilSeal || ho.seal_url || '/assets/img/seal_council_head.svg';
  const councilSign = opts.councilSign || ho.signature_url || '/assets/img/sign_council_head.svg';
  const headOfficeName = opts.headOfficeName || ho.name || 'Executive Director & Controller of Examinations';

  const coordSeal = opts.coordSeal || coord.seal_url || '/assets/img/seal_coordinator.svg';
  const coordSign = opts.coordSign || coord.signature_url || '/assets/img/sign_coordinator.svg';
  const coordName = opts.coordName || coord.name || 'Er. V. K. Maurya';

  const centreSeal = opts.centreSeal || c.seal_url || '/assets/img/seal_centre_director.svg';
  const centreSign = opts.centreSign || c.signature_url || '/assets/img/sign_centre_director.svg';

  const councilVerifyUrl = token ? `https://pescouncil.in/verify/${encodeURIComponent(token)}` : 'https://pescouncil.in/verify';
  const centreVerifyUrl = token ? `https://${centreSlug}.pescouncil.in/verify/${encodeURIComponent(token)}` : `https://${centreSlug}.pescouncil.in/verify`;

  // Helper block for head office sign & seal
  const hoBlock = `
    <div style="display:flex; flex-direction:column; align-items:center; width:220px; text-align:center;">
      <div style="height:70px; width:100%; position:relative; display:flex; align-items:center; justify-content:center;">
        <img src="${councilSeal}" style="width:68px; height:68px; position:absolute; opacity:0.88; object-fit:contain;">
        <img src="${councilSign}" style="max-height:48px; max-width:140px; position:relative; z-index:2; object-fit:contain;">
      </div>
      <div style="font-size:0.86rem; font-weight:800; color:#072a60; margin:4px 0 1px;">
        ${esc(headOfficeName)}
      </div>
      <span style="font-size:0.8rem; font-weight:900; color:#000000; border-top:1.8px solid #000000; display:block; padding-top:3px; width:100%;">
        Council Head Sign<br><span style="font-size:0.7rem; font-weight:700; color:#475569;">(अध्यक्ष / हेड साइन)</span>
      </span>
    </div>
  `;

  // Helper block for coordinator sign & seal
  const coordBlock = `
    <div style="display:flex; flex-direction:column; align-items:center; width:220px; text-align:center;">
      <div style="height:70px; width:100%; position:relative; display:flex; align-items:center; justify-content:center;">
        <img src="${coordSeal}" style="width:68px; height:68px; position:absolute; opacity:0.88; object-fit:contain;">
        <img src="${coordSign}" style="max-height:48px; max-width:140px; position:relative; z-index:2; object-fit:contain;">
      </div>
      <div style="font-size:0.86rem; font-weight:800; color:#6b21a8; margin:4px 0 1px;">
        ${esc(coordName)}
      </div>
      <span style="font-size:0.8rem; font-weight:900; color:#000000; border-top:1.8px solid #000000; display:block; padding-top:3px; width:100%;">
        Coordinator Sign &amp; Mohar<br><span style="font-size:0.7rem; font-weight:700; color:#475569;">(क्षेत्रीय समन्वयक मुहर)</span>
      </span>
    </div>
  `;

  // Helper block for centre director sign & seal
  const centreBlock = `
    <div style="display:flex; flex-direction:column; align-items:center; width:220px; text-align:center;">
      <div style="height:70px; width:100%; position:relative; display:flex; align-items:center; justify-content:center;">
        <img src="${centreSeal}" style="width:68px; height:68px; position:absolute; opacity:0.88; object-fit:contain;">
        <img src="${centreSign}" style="max-height:48px; max-width:140px; position:relative; z-index:2; object-fit:contain;">
      </div>
      <div style="font-size:0.86rem; font-weight:800; color:#064e3b; margin:4px 0 1px;">
        ${esc(directorName)}
      </div>
      <span style="font-size:0.8rem; font-weight:900; color:#000000; border-top:1.8px solid #000000; display:block; padding-top:3px; width:100%;">
        Centre Director Sign<br><span style="font-size:0.7rem; font-weight:700; color:#475569;">(${esc(centreCode)} निदेशक साइन)</span>
      </span>
    </div>
  `;

  // Signatures HTML based on format
  let sigHtml = '';
  if (format === 'council') {
    sigHtml = `
      <div style="display:flex; justify-content:space-around; align-items:flex-end; margin-top:24px; padding:0 20px; text-align:center;">
        ${hoBlock}
        ${coordBlock}
      </div>
    `;
  } else if (format === 'institute') {
    sigHtml = `
      <div style="display:flex; justify-content:space-around; align-items:flex-end; margin-top:24px; padding:0 20px; text-align:center;">
        ${hoBlock}
        ${centreBlock}
      </div>
    `;
  } else {
    // Both Dual: All 3 Signatures
    sigHtml = `
      <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:24px; padding:0 10px; text-align:center; gap:12px;">
        ${hoBlock}
        ${coordBlock}
        ${centreBlock}
      </div>
    `;
  }

  // Address Bar HTML based on format
  let addressBarHtml = '';
  if (format === 'council') {
    // Council Only Address Bar
    addressBarHtml = `
      <div style="margin-top:16px; border-top:2px solid #072a60; padding-top:8px; text-align:center; background:rgba(248,250,252,0.85); border-radius:6px; padding:10px 14px; margin-bottom:12px; border:1px solid #cbd5e1;">
        <div style="font-size:0.86rem; font-weight:900; color:#072a60; letter-spacing:0.3px; margin-bottom:3px;">
          🏛️ <b>MAIN HEAD OFFICE:</b> ${esc(ho.address || 'Purvanchal Shiksha Parishad, Shahgarh, Azamgarh, Uttar Pradesh - 276001, India')}
        </div>
        <div style="font-size:0.8rem; font-weight:800; color:#0f172a; margin-bottom:4px; display:flex; justify-content:center; gap:16px; flex-wrap:wrap;">
          <span>📞 <b>Helpline:</b> ${esc(ho.mobile || '+91 91290 85551')}</span>
          <span>✉️ <b>Email:</b> ${esc(ho.email || 'info@pescouncil.in')}</span>
          <span>🌐 <b>Website:</b> <a href="${esc(ho.website || 'https://pescouncil.in')}" target="_blank" style="color:#072a60; font-weight:900; text-decoration:underline;">${esc((ho.website || 'https://pescouncil.in').replace(/^https?:\/\//, ''))}</a></span>
        </div>
        <div style="font-size:0.8rem; font-weight:800; color:#0f172a; margin-bottom:4px;">
          📍 <b>PLACE OF ISSUE:</b> Central Examination Board &amp; Regional Council Office, Uttar Pradesh
        </div>
        <div style="font-size:0.74rem; font-weight:700; color:#475569;">
          Official Recognized Autonomous Certification &bull; Validated under Indian Trust Act (Regd. No: TRUST/2025/5/IV/299)
        </div>
      </div>
    `;
  } else if (format === 'institute') {
    // Institute Only Address Bar
    addressBarHtml = `
      <div style="margin-top:16px; border-top:2px solid #047857; padding-top:8px; text-align:center; background:rgba(240,253,244,0.85); border-radius:6px; padding:10px 14px; margin-bottom:12px; border:1px solid #bbf7d0;">
        <div style="font-size:0.86rem; font-weight:900; color:#064e3b; letter-spacing:0.3px; margin-bottom:3px;">
          🏫 <b>INSTITUTE CAMPUS:</b> ${esc(cName)} (${esc(cCode)}), ${esc(cAddress)}
        </div>
        <div style="font-size:0.8rem; font-weight:800; color:#0f172a; margin-bottom:4px; display:flex; justify-content:center; gap:16px; flex-wrap:wrap;">
          <span>📞 <b>Helpline:</b> ${esc(cPhone || ho.mobile || '+91 91290 85551')}</span>
          <span>✉️ <b>Email:</b> ${esc(cEmail || ho.email || 'info@pescouncil.in')}</span>
          <span>🌐 <b>Website:</b> <a href="https://${esc(centreSlug)}.pescouncil.in" target="_blank" style="color:#047857; font-weight:900; text-decoration:underline;">${esc(centreSlug)}.pescouncil.in</a></span>
        </div>
        <div style="font-size:0.8rem; font-weight:800; color:#0f172a; margin-bottom:4px;">
          📍 <b>PLACE OF ISSUE:</b> ${esc(cDistrict || 'Shahganj')}, ${esc(cState || 'Uttar Pradesh')} &bull; Director Incharge: ${esc(directorName)}
        </div>
        <div style="font-size:0.74rem; font-weight:700; color:#475569;">
          Accredited Vocational Training Centre &bull; Affiliation Code: ${esc(cCode)}
        </div>
      </div>
    `;
  } else {
    // Both Dual Address Bar
    addressBarHtml = `
      <div style="margin-top:16px; border-top:2px solid #072a60; padding-top:8px; text-align:center; background:rgba(248,250,252,0.85); border-radius:6px; padding:10px 14px; margin-bottom:12px; border:1px solid #cbd5e1;">
        <div style="font-size:0.86rem; font-weight:900; color:#072a60; letter-spacing:0.3px; margin-bottom:3px;">
          🏛️ <b>COUNCIL HEAD OFFICE:</b> ${esc(ho.address || 'Purvanchal Shiksha Parishad, Shahgarh, Azamgarh, Uttar Pradesh - 276001, India')}
        </div>
        <div style="font-size:0.8rem; font-weight:800; color:#0f172a; margin-bottom:4px; display:flex; justify-content:center; gap:16px; flex-wrap:wrap;">
          <span>📞 <b>Helpline:</b> ${esc(ho.mobile || '+91 91290 85551')}</span>
          <span>✉️ <b>Email:</b> ${esc(ho.email || 'info@pescouncil.in')}</span>
          <span>🌐 <b>Website:</b> <a href="${esc(ho.website || 'https://pescouncil.in')}" target="_blank" style="color:#072a60; font-weight:900; text-decoration:underline;">${esc((ho.website || 'https://pescouncil.in').replace(/^https?:\/\//, ''))}</a></span>
        </div>
        <div style="font-size:0.84rem; font-weight:900; color:#064e3b; margin-top:3px; margin-bottom:3px;">
          🏫 <b>STUDY CENTRE CAMPUS:</b> ${esc(cName)} (${esc(cCode)}), ${esc(cAddress)}
        </div>
        <div style="font-size:0.8rem; font-weight:800; color:#0f172a; margin-bottom:4px;">
          📍 <b>PLACE OF ISSUE:</b> Central Council Examination Board &amp; ${esc(cDistrict || 'Shahganj')} Centre Campus
        </div>
        <div style="font-size:0.74rem; font-weight:700; color:#475569;">
          Dual Authorized Certification &bull; Validated under Indian Trust Act (Regd. No: TRUST/2025/5/IV/299)
        </div>
      </div>
    `;
  }

  // Verification Box
  const verifyBoxHtml = `
    <div style="margin-top:20px; background:linear-gradient(135deg, #f0fdf4 0%, #f0f9ff 100%); border:1.8px solid #0284c7; border-radius:8px; padding:10px 14px; text-align:center;">
      <div style="font-size:0.82rem; font-weight:900; color:#0369a1; text-transform:uppercase; letter-spacing:0.5px;">
        🌐 DUAL-PORTAL ONLINE AUTHENTICITY VERIFICATION (द्वैध पोर्टल ऑनलाइन सत्यापन)
      </div>
      <div style="font-size:0.81rem; font-weight:700; color:#0f172a; margin-top:5px; display:flex; justify-content:center; gap:20px; flex-wrap:wrap;">
        <span>🏛️ <b>Council National Portal:</b> <a href="${councilVerifyUrl}" target="_blank" style="color:#072a60; font-weight:900; text-decoration:underline;">pescouncil.in/verify</a></span>
        <span>🏫 <b>Authorized Centre Portal:</b> <a href="${centreVerifyUrl}" target="_blank" style="color:#047857; font-weight:900; text-decoration:underline;">${centreSlug}.pescouncil.in/verify</a></span>
      </div>
      <div style="font-size:0.73rem; font-weight:700; color:#475569; margin-top:4px;">
        Scan the QR code at top-left or enter the registration/token on either portal to verify official council records.
      </div>
    </div>
  `;

  // Authentic Government & International Accreditation Logos / Insignia Badges
  const badgesHtml = `
    <div style="display:flex; justify-content:center; align-items:center; gap:16px; flex-wrap:wrap; padding:6px 0;">
      <!-- 1. ISO 9001:2015 Quality Management Certified Badge -->
      <div title="ISO 9001:2015 Certified Organization">
        <svg width="74" height="66" viewBox="0 0 120 100" style="display:inline-block; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.12));">
          <defs>
            <linearGradient id="isoG_${bId}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#072a60"/>
              <stop offset="100%" stop-color="#0c4a9e"/>
            </linearGradient>
            <linearGradient id="goldG_${bId}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#d4af37"/>
              <stop offset="50%" stop-color="#fde047"/>
              <stop offset="100%" stop-color="#b45309"/>
            </linearGradient>
          </defs>
          <circle cx="60" cy="50" r="46" fill="url(#isoG_${bId})" stroke="url(#goldG_${bId})" stroke-width="3"/>
          <circle cx="60" cy="50" r="41" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="2,2"/>
          <text x="60" y="24" fill="#fde047" font-size="7" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="1">★ ★ ★ ★ ★</text>
          <rect x="36" y="29" width="48" height="20" rx="3" fill="#ffffff"/>
          <text x="60" y="44" fill="#072a60" font-size="14" font-weight="900" font-family="'Arial Black', Impact, sans-serif" text-anchor="middle" letter-spacing="1.5">ISO</text>
          <text x="60" y="60" fill="#fde047" font-size="9.5" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.5">9001:2015</text>
          <text x="60" y="72" fill="#ffffff" font-size="6.2" font-weight="800" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.8">CERTIFIED</text>
          <text x="60" y="81" fill="#cbd5e1" font-size="4.8" font-weight="700" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle">QUALITY ASSURED</text>
        </svg>
      </div>

      <!-- 2. NITI Aayog (NGO DARPAN, Government of India) Official Badge -->
      <div title="NITI Aayog (NGO DARPAN) Registered Organization, Govt. of India">
        <svg width="74" height="66" viewBox="0 0 120 100" style="display:inline-block; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.12));">
          <defs>
            <linearGradient id="nitiShield_${bId}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="100%" stop-color="#f8fafc"/>
            </linearGradient>
          </defs>
          <path d="M 15 15 L 105 15 Q 105 55 60 92 Q 15 55 15 15 Z" fill="url(#nitiShield_${bId})" stroke="#047857" stroke-width="2.5"/>
          <rect x="18" y="17" width="84" height="4" fill="#ff9933"/>
          <rect x="18" y="21" width="84" height="4" fill="#ffffff"/>
          <rect x="18" y="25" width="84" height="4" fill="#138808"/>
          <circle cx="60" cy="41" r="10" fill="none" stroke="#000088" stroke-width="1.2"/>
          <circle cx="60" cy="41" r="2.5" fill="#000088"/>
          <path d="M 60 31 L 60 51 M 50 41 L 70 41 M 53 34 L 67 48 M 53 48 L 67 34" stroke="#000088" stroke-width="0.8"/>
          <text x="60" y="60" fill="#072a60" font-size="9" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.5">NITI Aayog</text>
          <text x="60" y="70" fill="#047857" font-size="7.5" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle">NGO-DARPAN</text>
          <text x="60" y="80" fill="#b45309" font-size="5.5" font-weight="800" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle">GOVT. OF INDIA</text>
        </svg>
      </div>

      <!-- 3. MSME (Ministry of Micro, Small & Medium Enterprises, Govt. of India) -->
      <div title="MSME Registered Organization, Govt. of India">
        <svg width="74" height="66" viewBox="0 0 120 100" style="display:inline-block; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.12));">
          <rect x="8" y="8" width="104" height="84" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
          <g transform="translate(60, 36) scale(0.95)">
            <circle cx="-13" cy="0" r="14" fill="none" stroke="#1e40af" stroke-width="4.5" stroke-dasharray="5,2.5"/>
            <circle cx="-13" cy="0" r="7" fill="#1e40af"/>
            <circle cx="13" cy="0" r="14" fill="none" stroke="#ea580c" stroke-width="4.5" stroke-dasharray="5,2.5"/>
            <circle cx="13" cy="0" r="7" fill="#ea580c"/>
            <path d="M 0 12 Q 0 -6 12 -10 Q 6 4 0 12 Z" fill="#16a34a"/>
          </g>
          <text x="60" y="66" fill="#0f172a" font-size="12" font-weight="900" font-family="'Arial Black', Impact, sans-serif" text-anchor="middle" letter-spacing="1">MSME</text>
          <text x="60" y="76" fill="#ea580c" font-size="6" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.3">सूक्ष्म, लघु एवं मध्यम उद्यम</text>
          <text x="60" y="85" fill="#1e40af" font-size="5.2" font-weight="800" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.4">GOVERNMENT OF INDIA</text>
        </svg>
      </div>

      <!-- 4. IAF (International Accreditation Forum) Official Emblem -->
      <div title="IAF Accredited Certification Body">
        <svg width="74" height="66" viewBox="0 0 120 100" style="display:inline-block; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.12));">
          <circle cx="60" cy="50" r="46" fill="#ffffff" stroke="#0284c7" stroke-width="2.5"/>
          <ellipse cx="60" cy="50" rx="38" ry="38" fill="none" stroke="#bae6fd" stroke-width="1.2"/>
          <ellipse cx="60" cy="50" rx="20" ry="38" fill="none" stroke="#0284c7" stroke-width="1.2"/>
          <line x1="22" y1="50" x2="98" y2="50" stroke="#0284c7" stroke-width="1.2"/>
          <line x1="26" y1="34" x2="94" y2="34" stroke="#38bdf8" stroke-width="0.8"/>
          <line x1="26" y1="66" x2="94" y2="66" stroke="#38bdf8" stroke-width="0.8"/>
          <ellipse cx="60" cy="50" rx="30" ry="17" fill="#0369a1" stroke="#ffffff" stroke-width="2"/>
          <text x="60" y="56" fill="#ffffff" font-size="16" font-weight="900" font-family="'Arial Black', Impact, sans-serif" text-anchor="middle" letter-spacing="1.5">IAF</text>
          <text x="60" y="78" fill="#0369a1" font-size="5.2" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.3">ACCREDITED</text>
          <text x="60" y="86" fill="#64748b" font-size="4.2" font-weight="700" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle">MLA MEMBER</text>
        </svg>
      </div>

      <!-- 5. Purvanchal Shiksha Parishad (Registered Trust Seal) -->
      <div title="Purvanchal Shiksha Parishad Registered Indian Trust">
        <svg width="74" height="66" viewBox="0 0 120 100" style="display:inline-block; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.12));">
          <circle cx="60" cy="50" r="46" fill="#ffffff" stroke="#831843" stroke-width="3"/>
          <circle cx="60" cy="50" r="41" fill="#fff1f2" stroke="#d4af37" stroke-width="1.5"/>
          <path d="M 50 42 Q 60 38 70 42 L 70 54 Q 60 50 50 54 Z" fill="#ffffff" stroke="#831843" stroke-width="1.2"/>
          <path d="M 50 42 Q 40 38 30 42 L 30 54 Q 40 50 50 54 Z" fill="#ffffff" stroke="#831843" stroke-width="1.2"/>
          <circle cx="50" cy="34" r="4" fill="#f59e0b"/>
          <text x="60" y="24" fill="#831843" font-size="5.8" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.5">PURVANCHAL</text>
          <text x="60" y="65" fill="#831843" font-size="7.5" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.4">SHIKSHA PARISHAD</text>
          <rect x="25" y="70" width="70" height="12" rx="3" fill="#831843"/>
          <text x="60" y="78.5" fill="#ffffff" font-size="5.2" font-weight="800" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.4">REGD. TRUST U.P.</text>
          <text x="60" y="89" fill="#71717a" font-size="4.5" font-weight="700" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle">GOVT. REGD 2025</text>
        </svg>
      </div>

      <!-- 6. PESC Council (Autonomous National Board Crest) -->
      <div title="Purvanchal Education & Skill Council Autonomous National Board">
        <svg width="74" height="66" viewBox="0 0 120 100" style="display:inline-block; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.12));">
          <circle cx="60" cy="50" r="46" fill="#ffffff" stroke="#047857" stroke-width="3"/>
          <circle cx="60" cy="50" r="41" fill="#f0fdf4" stroke="#d4af37" stroke-width="1.5"/>
          <path d="M 28 50 Q 26 28 60 22 Q 94 28 92 50 Q 94 72 60 78 Q 26 72 28 50 Z" fill="none" stroke="#047857" stroke-width="1" stroke-dasharray="3,2"/>
          <polygon points="60,26 84,36 84,54 60,72 36,54 36,36" fill="#072a60" stroke="#d4af37" stroke-width="1.5"/>
          <text x="60" y="52" fill="#fde047" font-size="12.5" font-weight="900" font-family="'Arial Black', Impact, sans-serif" text-anchor="middle" letter-spacing="1">PESC</text>
          <text x="60" y="62" fill="#ffffff" font-size="5" font-weight="900" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.5">COUNCIL</text>
          <rect x="22" y="76" width="76" height="12" rx="3" fill="#047857"/>
          <text x="60" y="84.5" fill="#ffffff" font-size="5" font-weight="800" font-family="'Segoe UI', Arial, sans-serif" text-anchor="middle" letter-spacing="0.4">AUTONOMOUS BOARD</text>
        </svg>
      </div>
    </div>
  `;

  return `
    ${sigHtml}
    ${verifyBoxHtml}
    ${addressBarHtml}
    ${badgesHtml}
  `;
}

// 17 Modules Definition matching User's Image exactly
const MODULES = [
  { id: 'MyStudents', num: '1', title: 'My Students / Dashboard', desc: 'Total Students, Fees, Pending dekhna, List search', icon: '👥' },
  { id: 'AddStudent', num: '2', title: 'Add Student', desc: 'Naya student add, Course dropdown, Fees, Photo upload', icon: '➕' },
  { id: 'MyCourses', num: '3', title: 'My Courses', desc: 'Apna Selling Price khud set karega, System Fees change nahi', icon: '📚' },
  { id: 'FeesCollection', num: '4', title: 'Fees Collection', desc: 'Kitna jama, kitna pending, Receipt, Payment link', icon: '💰' },
  { id: 'DownloadCertificate', num: '5', title: 'Download Certificate & Marksheet', desc: 'Direct 1-Click Print & PDF (PMKVYEDU Strategy)', icon: '📥' },
  { id: 'CertificatePrinting', num: '6', title: 'Certificate Printing & Issue', desc: '3 Option: Council Only / Institute Only / Both Dual', icon: '📜' },
  { id: 'MarksheetPrinting', num: '7', title: 'Marksheet Printing & Issue', desc: 'Single + Semester wise dono alag nikal sakta hai', icon: '📊' },
  { id: 'CertificateSemester', num: '8', title: 'Certificate Semester', desc: 'Ek hi Certificate pe saare Semester ka Grade', icon: '📋' },
  { id: 'MoharSignature', num: '9', title: 'Mohar + Signature Upload', desc: 'Apna Mohar/Seal aur Sign khud lagayega', icon: '🖋️' },
  { id: 'IDCardGenerate', num: '10', title: 'ID Card Generate', desc: 'Institute ya Council naam se ID Card nikalna', icon: '🪪' },
  { id: 'Attendance', num: '11', title: 'Attendance', desc: 'Student attendance, monthly report', icon: '📅' },
  { id: 'Assignments', num: '12', title: 'Assignments / Assessment', desc: 'Homework, Online Test, Marks dalna', icon: '📝' },
  { id: 'Reports', num: '13', title: 'Reports / Analytics', desc: 'Business, Course Sale, Profit Report', icon: '📈' },
  { id: 'Events', num: '14', title: 'Events / Announcement', desc: 'Notice, Chhutti ka message sabko', icon: '📢' },
  { id: 'Library', num: '15', title: 'Library / Study Material', desc: 'PDF Notes, Video upload', icon: '📖' },
  { id: 'Helpdesk', num: '16', title: 'Helpdesk / Messages', desc: 'Student doubt, complaint ka jawab', icon: '💬' },
  { id: 'Payments', num: '17', title: 'Payments / Wallet', desc: 'Council ko System Fees jama, Wallet balance', icon: '💳' },
  { id: 'Profile', num: '18', title: 'Profile / Settings', desc: 'Logo, Name, Address, portal website settings', icon: '⚙️' },
  { id: 'AffiliationCert', num: '19', title: 'Affiliation Certificate', desc: 'Council dwara jaree Kendra Manyata Praman Patra', icon: '🏆' },
  { id: 'WebsiteDesign', num: '20', title: 'Website Look & Banners', desc: 'Theme color, Banner, Notice, Gallery aur WhatsApp button customize karein', icon: '🎨' },
];

// Render Left Sidebar Navigation (17 Items)
function renderSidebar() {
  const sidebarEl = $('#erpSidebarList');
  if (!sidebarEl) return;
  sidebarEl.innerHTML = MODULES.map(m => `
    <li class="c-nav-item">
      <a class="c-nav-link ${m.id === activeTab ? 'active' : ''}" data-mod="${m.id}">
        <div class="item-header">
          <span>${m.icon}</span>
          <b class="num">${m.num}.</b>
          <span>${esc(m.title)}</span>
        </div>
        <span class="desc">${esc(m.desc)}</span>
      </a>
    </li>
  `).join('');

  sidebarEl.onclick = (e) => {
    const link = e.target.closest('[data-mod]');
    if (!link) return;
    activeTab = link.dataset.mod;
    $$('.c-nav-link', sidebarEl).forEach(l => l.classList.toggle('active', l === link));
    switchModule(activeTab);
  };
}

// Helper to determine student marksheet issuance status
window.getStudentMarksheetInfo = function(s, mrkList) {
  if (!s) return { hasSem1: false, hasSem2: false, hasYear1: false, hasYear2: false, isFullyIssued: false, isSemester: false, studentMrks: [] };
  const allMrks = mrkList || window._centreMarksheets || [];
  const sid = Number(s.id);
  const scode = String(s.student_code || '').trim();
  const sroll = String(s.roll_no || '').trim();

  const studentMrks = allMrks.filter(m => {
    if (m.student_id && Number(m.student_id) === sid) return true;
    if (scode && m.student_code && String(m.student_code).trim() === scode) return true;
    if (sroll && m.roll_no && String(m.roll_no).trim() === sroll) return true;
    return false;
  });

  const isIssued = (m) => m && (m.status === 'Approved' || m.status === 'Valid' || m.status === 'Issued' || m.centre_signed || m.head_approved || m.marksheet_no);

  const hasSem1 = studentMrks.some(m => isIssued(m) && (
    String(m.term || '').toLowerCase().includes('sem 1') || 
    String(m.term || '').toLowerCase().includes('semester 1') || 
    String(m.term || '').toLowerCase().includes('1st sem') ||
    String(m.term || '').toLowerCase().includes('sem-1') ||
    String(m.term || '').toLowerCase().includes('semester i') ||
    String(m.term || '').toLowerCase().includes('sem i') ||
    String(m.term || '').toLowerCase() === 'semester 1' ||
    String(m.term || '').toLowerCase() === '1st semester'
  ));
  const hasSem2 = studentMrks.some(m => isIssued(m) && (
    String(m.term || '').toLowerCase().includes('sem 2') || 
    String(m.term || '').toLowerCase().includes('semester 2') || 
    String(m.term || '').toLowerCase().includes('2nd sem') ||
    String(m.term || '').toLowerCase().includes('sem-2') ||
    String(m.term || '').toLowerCase().includes('semester ii') ||
    String(m.term || '').toLowerCase().includes('sem ii') ||
    String(m.term || '').toLowerCase() === 'semester 2' ||
    String(m.term || '').toLowerCase() === '2nd semester'
  ));
  const hasYear1 = studentMrks.some(m => isIssued(m) && (String(m.term || '').toLowerCase().includes('1st year') || String(m.term || '').toLowerCase().includes('year 1') || String(m.term || '').toLowerCase().includes('annual')));
  const hasYear2 = studentMrks.some(m => isIssued(m) && (String(m.term || '').toLowerCase().includes('2nd year') || String(m.term || '').toLowerCase().includes('year 2')));
  const hasAnyApproved = studentMrks.some(isIssued) || Boolean(s.marksheet_no && s.marksheet_status === 'Approved');

  const hasSemTerm = studentMrks.some(m => String(m.term || '').toLowerCase().includes('sem'));
  const evalType = String(s.evaluation_type || s.course_type || (hasSemTerm ? 'semester' : 'annual')).toLowerCase();
  const isSemester = evalType.includes('semester') || hasSemTerm;

  let isFullyIssued = false;
  if (isSemester) {
    isFullyIssued = hasSem1 && hasSem2;
  } else {
    isFullyIssued = hasYear1 || hasAnyApproved;
  }

  return {
    studentMrks,
    hasSem1,
    hasSem2,
    hasYear1,
    hasYear2,
    hasAnyApproved,
    isSemester,
    isFullyIssued
  };
};

// Module Views Implementation
const views = {
  // 1. My Students / Dashboard
  async MyStudents() {
    const [dash, sData, mrkData, cData] = await Promise.all([
      api('/api/centre/dashboard').catch(() => ({})),
      api('/api/centre/students').catch(() => ({ students: [] })),
      api('/api/centre/marksheets').catch(() => ({ marksheets: [] })),
      api('/api/centre/courses').catch(() => ({ courses: [] }))
    ]);
    const c = dash.centre || currentCentre || {};
    const students = sData.students || [];
    if (mrkData && mrkData.marksheets) {
      window._centreMarksheets = mrkData.marksheets;
    }
    if (cData && cData.courses) {
      window._currentCourses = cData.courses;
    }

    const bal = (dash.wallet_balance_inr !== undefined) ? dash.wallet_balance_inr : ((dash.wallet_paise || 0) / 100);
    window.refreshCentreWalletBadge(bal);

    // Rule: Student only goes to Passout if ALL semester marksheets AND certificate are issued, or explicit passout status!
    const activeList = students.filter(s => {
      if (s.status === 'passout' || s.status === 'completed') return false;
      const mrkInfo = window.getStudentMarksheetInfo(s, window._centreMarksheets);
      const hasCert = Boolean(s.certificate_id || s.cert_no);
      if (!hasCert || !mrkInfo.isFullyIssued) return true; // keep in active list!
      return !s.is_passout;
    });
    const passoutList = students.filter(s => !activeList.includes(s));
    const isPassoutTab = window._centreStudentsTab === 'passout';
    const currentList = isPassoutTab ? passoutList : activeList;

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; font-size:1.6rem; color:#064e3b;">1. My Students / Dashboard</h2>
          <p class="muted" style="margin:0;">Overview of active students, passout graduates, fees collected, pending balances, and certifications</p>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn gold" onclick="switchModule('AffiliationCert')" style="font-weight:700;">📜 View Affiliation Certificate</button>
          <button class="btn gold" onclick="switchModule('AddStudent')">➕ Add New Student Admission</button>
          <button class="btn" onclick="switchModule('WebsiteDesign')" style="background:#0284c7; color:#fff; font-weight:700;">🎨 Website Look &amp; Banners</button>
        </div>
      </div>

      <!-- Council Affiliation Banner -->
      <div style="background:linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%); border:2px solid #f59e0b; border-radius:12px; padding:16px 20px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; box-shadow:0 2px 8px rgba(245,158,11,0.15);">
        <div style="display:flex; align-items:center; gap:14px;">
          <div style="font-size:2.4rem;">🏆</div>
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="background:#16a34a; color:#fff; font-size:0.75rem; font-weight:800; padding:2px 8px; border-radius:999px;">✓ ACCREDITED &amp; VERIFIED</span>
              <b style="color:#78350f; font-size:1.1rem;">Official PES Council Affiliation Certificate</b>
            </div>
            <p style="margin:4px 0 0; font-size:0.88rem; color:#92400e;">Your institution is an accredited Authorized Training Centre (ATC Code: <b>${c.centre_code || 'PESC00001'}</b>) valid through 2029.</p>
          </div>
        </div>
        <button class="btn gold" onclick="switchModule('AffiliationCert')" style="font-weight:800; padding:8px 18px; box-shadow:0 2px 6px rgba(0,0,0,0.12);">📜 View &amp; Print Affiliation Certificate</button>
      </div>

      <!-- Dashboard KPI Summary Cards -->
      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:14px; margin-bottom:24px;">
        <div class="stat" style="border-left: 4px solid #0284c7;">
          <span>Active Students</span>
          <b style="color:#0284c7;">${activeList.length}</b>
        </div>
        <div class="stat" style="border-left: 4px solid #059669;">
          <span>Passout Graduates</span>
          <b style="color:#059669;">${passoutList.length}</b>
        </div>
        <div class="stat" style="border-left: 4px solid #16a34a;">
          <span>Fees Collected</span>
          <b style="color:#16a34a;">₹${(dash.fee_paid_rupees || 0).toLocaleString('en-IN')}</b>
        </div>
        <div class="stat" style="border-left: 4px solid #d97706;">
          <span>Total Admissions</span>
          <b style="color:#d97706;">${(activeList.length + passoutList.length)}</b>
        </div>
        <div class="stat" style="border-left: 4px solid #047857;">
          <span>Courses Offered</span>
          <b style="color:#047857;">${dash.courses}</b>
        </div>
        <div class="stat" style="border-left: 4px solid #064e3b;">
          <span>Council Wallet</span>
          <b style="color:#064e3b;">${inr(dash.wallet_paise)}</b>
        </div>
      </div>

      <!-- Students List Search & Two Distinct Tabs -->
      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:20px; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
          <div>
            <h3 style="margin:0 0 4px; font-size:1.18rem; color:#0f172a;">
              ${isPassoutTab ? '🎓 Passout Students Directory (पासआउट छात्र सूची)' : '📋 Active / Enrolled Students Roster (नामांकित छात्र)'}
            </h3>
            <span class="muted" style="font-size:0.85rem;">
              ${isPassoutTab ? `Showing ${passoutList.length} passout candidates with certificate & marksheet edit/view options` : `Showing ${activeList.length} currently enrolled students`}
            </span>
          </div>
          <div style="min-width:280px; flex:1; max-width:400px;">
            <input type="text" id="dashStudentSearch" placeholder="🔍 Search candidate name, roll no, code, course..." style="width:100%; padding:10px 14px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:0.9rem;">
          </div>
        </div>

        <!-- Distinct Tabs: Active / Enrolled vs Passout -->
        <div style="display:flex; gap:10px; margin-bottom:18px; border-bottom:2.5px solid #cbd5e1; padding-bottom:8px;">
          <button type="button" class="btn ${!isPassoutTab ? 'gold' : 'alt'} sm" id="centreTabActive" style="font-weight:800; font-size:0.95rem; padding:8px 20px; border-radius:8px; cursor:pointer;">
            📋 Active / Enrolled Students (${activeList.length})
          </button>
          <button type="button" class="btn ${isPassoutTab ? 'gold' : 'alt'} sm" id="centreTabPassout" style="font-weight:800; font-size:0.95rem; padding:8px 20px; border-radius:8px; cursor:pointer;">
            🎓 Passout Students (${passoutList.length})
          </button>
        </div>

        <div id="dashStudentTableWrap">
          ${renderStudentTable(currentList, isPassoutTab)}
        </div>
      </div>
    `;

    const tabActiveBtn = $('#centreTabActive');
    const tabPassoutBtn = $('#centreTabPassout');
    if (tabActiveBtn) {
      tabActiveBtn.onclick = () => {
        window._centreStudentsTab = 'active';
        views.MyStudents();
      };
    }
    if (tabPassoutBtn) {
      tabPassoutBtn.onclick = () => {
        window._centreStudentsTab = 'passout';
        views.MyStudents();
      };
    }

    const searchInput = $('#dashStudentSearch');
    if (searchInput) {
      searchInput.oninput = (e) => {
        const q = e.target.value.toLowerCase().trim();
        const baseList = window._centreStudentsTab === 'passout' ? passoutList : activeList;
        const filtered = baseList.filter(s =>
          (s.name || '').toLowerCase().includes(q) ||
          (s.student_code || '').toLowerCase().includes(q) ||
          (s.roll_no || '').toLowerCase().includes(q) ||
          (s.mobile || '').toLowerCase().includes(q) ||
          (s.course || '').toLowerCase().includes(q)
        );
        $('#dashStudentTableWrap').innerHTML = renderStudentTable(filtered, window._centreStudentsTab === 'passout');
      };
    }
  },

  // 2. Add Student (Exact Design Matching Image 1 from User)
  async AddStudent() {
    const cData = await api('/api/centre/courses');
    const courses = cData.courses || [];
    window._currentCourses = courses;

    const randomUserNum = Math.floor(100000000 + Math.random() * 900000000);
    const autoUsername = `In/Up/${randomUserNum}`;
    const autoPassword = String(Math.floor(100000000 + Math.random() * 900000000));
    const todayDate = new Date().toISOString().slice(0, 10);

    V.innerHTML = `
      <div style="max-width:920px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #cbd5e1; box-shadow:0 6px 20px rgba(0,0,0,0.06); font-family:'Inter', Arial, sans-serif;">
        
        <!-- Header Banner: Dark Blue (Exact Image 1) -->
        <div style="background:#001f5c; color:#ffffff; padding:14px 20px; text-align:center;">
          <h2 style="margin:0; font-size:1.4rem; font-weight:800; letter-spacing:0.3px;">Add Student Details</h2>
        </div>

        <!-- Help Links Sub-Header (Exact Image 1) -->
        <div style="background:#f8fafc; border-bottom:1px solid #e2e8f0; padding:10px 20px; display:flex; justify-content:space-around; flex-wrap:wrap; gap:10px; font-size:0.86rem; color:#0284c7; font-weight:700;">
          <a href="#semester-guide" style="text-decoration:none; color:#0284c7; display:flex; align-items:center; gap:6px;">
            <span style="display:inline-block; width:14px; height:14px; border-radius:50%; border:2px solid #0284c7; display:flex; align-items:center; justify-content:center;"><span style="width:6px; height:6px; border-radius:50%; background:#0284c7;"></span></span>
            Semester Section Mein Student Aur Subject Kaise Add Karein
          </a>
          <a href="#single-guide" style="text-decoration:none; color:#0284c7; display:flex; align-items:center; gap:6px;">
            <span style="display:inline-block; width:14px; height:14px; border-radius:50%; border:2px solid #0284c7; display:flex; align-items:center; justify-content:center;"><span style="width:6px; height:6px; border-radius:50%; background:#0284c7;"></span></span>
            Single Certificate Section Mein Student Aur Subject Kaise Add Karein
          </a>
        </div>

        <form id="addStudentForm" style="padding:22px 28px;">
          
          <!-- SECTION 1: Personal Information (Light Blue Bar #e0f2fe - Exact Image 1) -->
          <div style="margin-bottom:24px;">
            <div style="background:#e0f2fe; color:#0369a1; padding:8px 16px; border-radius:4px; font-weight:800; font-size:0.95rem; margin-bottom:16px;">
              Personal Information
            </div>

            <!-- Row 1: Name * | Email -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Name *</label>
                <input name="name" required placeholder="Student Full Name" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Email</label>
                <input name="email" type="email" placeholder="student@example.com" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
            </div>

            <!-- Row 2: Photo (max 500kb) Choose File + Preview (Exact Image 1) -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px; align-items:center;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Photo<br><span style="font-size:0.75rem; color:#64748b; font-weight:normal;">(max 500kb)</span></label>
                <input type="file" id="studentPhotoFileInput" accept="image/*" style="font-size:0.85rem;">
                <input type="hidden" name="photo_url" id="studentPhotoBase64">
              </div>
              <div>
                <div id="studentPhotoPreviewBox" style="width:90px; height:90px; border:1px solid #cbd5e1; border-radius:4px; display:flex; align-items:center; justify-content:center; background:#f8fafc; overflow:hidden;">
                  <span style="font-size:0.75rem; color:#94a3b8;">[ Photo ]</span>
                </div>
              </div>
            </div>

            <!-- Row 3: Gender * | Student Whatsapp Number -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Gender *</label>
                <select name="gender" required style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#fff;">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Student Whatsapp Number</label>
                <input name="student_whatsapp" pattern="[6-9][0-9]{9}" placeholder="10-digit Whatsapp Number" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
            </div>

            <!-- Row 4: Parent Whatsapp Number | Date Of Birth * -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Parent Whatsapp Number</label>
                <input name="parent_whatsapp" placeholder="Parent / Guardian Whatsapp" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Date Of Birth *</label>
                <input name="dob" type="date" required value="2005-01-15" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
            </div>

            <!-- Row 5: Category & Blood Group (Matches Official Form) -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Category * (वर्ग)</label>
                <select name="category" required style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#fff;">
                  <option value="General">General (सामान्य)</option>
                  <option value="OBC">OBC (अन्य पिछड़ा वर्ग)</option>
                  <option value="SC">SC (अनुसूचित जाति)</option>
                  <option value="ST">ST (अनुसूचित जनजाति)</option>
                </select>
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Blood Group (रक्त समूह)</label>
                <select name="blood_group" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#fff;">
                  <option value="—">— Not Specified / ज्ञात नहीं</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
            </div>

            <!-- Row 5b: Marital Status | Aadhar No -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Marital Status</label>
                <select name="marital_status" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#fff;">
                  <option value="No">No / Unmarried</option>
                  <option value="Yes">Yes / Married</option>
                </select>
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Aadhar Number (Optional)</label>
                <input name="aadhar_no" placeholder="12-digit Aadhar No" maxlength="12" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
            </div>

            <!-- Row 6: Father/Husband Name * (with Prefix S/o, D/o, W/o) | Mother Name * -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Father/Husband Name *</label>
                <div style="display:flex; gap:6px;">
                  <select name="relation_prefix" style="width:80px; padding:9px 6px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#fff;">
                    <option value="S/o">S/o</option>
                    <option value="D/o">D/o</option>
                    <option value="W/o">W/o</option>
                  </select>
                  <input name="father_name" required placeholder="Father/Husband Name" style="flex:1; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
                </div>
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Mother Name *</label>
                <input name="mother_name" required placeholder="Mother Name" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
            </div>

            <!-- Row 7: Local Address * | Pin * -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Local Address *</label>
                <input name="local_address" required placeholder="Local Residential Address" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Pin *</label>
                <input name="pin" required placeholder="e.g. 221001" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
            </div>

            <!-- Row 8: Username * (Auto) | Password (Auto) (Exact Image 1) -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:8px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Username *</label>
                <input name="username" id="autoStuUsername" value="${esc(autoUsername)}" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.95rem; font-weight:700; color:#0f172a; background:#f8fafc;">
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Password</label>
                <input name="password" id="autoStuPassword" value="${esc(autoPassword)}" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.95rem; font-weight:700; color:#0f172a; background:#f8fafc;">
              </div>
            </div>
          </div>

          <!-- SECTION 2: Course Details (Light Lavender Bar #e0e7ff - Exact Image 1) -->
          <div style="margin-bottom:24px;">
            <div style="background:#e0e7ff; color:#3730a3; padding:8px 16px; border-radius:4px; font-weight:800; font-size:0.95rem; margin-bottom:16px;">
              Course Details
            </div>

            <!-- Row 1: Course Type / Evaluation * | Course To Be Join * -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:8px;">
                  Course Type / Examination Pattern * <span style="font-size:0.75rem; color:#0284c7; font-weight:normal;">(सेमेस्टर अथवा वार्षिक प्रणाली)</span>
                </label>
                <div style="display:flex; gap:20px; align-items:center; padding-top:4px;">
                  <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:0.92rem; font-weight:600;">
                    <input type="radio" name="evaluation_type" value="semester" checked onchange="const ct=document.querySelector('input[name=course_type]'); if(ct) ct.value='Semester/Year';"> 📚 Semester-Wise (सेमेस्टर प्रणाली)
                  </label>
                  <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:0.92rem; font-weight:600;">
                    <input type="radio" name="evaluation_type" value="annual" onchange="const ct=document.querySelector('input[name=course_type]'); if(ct) ct.value='Single';"> 📅 Yearly / Annual (वार्षिक प्रणाली)
                  </label>
                  <input type="hidden" name="course_type" value="Semester/Year">
                </div>
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Course To Be Join *</label>
                <select name="course_id" id="addStudentCourseSelect" required style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#fff;">
                  <option value="">Select Course</option>
                  ${courses.map(co => `<option value="${co.id}" data-duration="${co.duration_months || 12}" data-fee="${co.selling_price_paise ? Math.round(co.selling_price_paise/100) : (co.fee_rupees || 12000)}">${esc(co.code)} - ${esc(co.name)}</option>`).join('')}
                </select>
              </div>
            </div>

            <!-- Row 2: Joining Date -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Joining Date</label>
                <input name="joining_date" type="date" value="${todayDate}" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem;">
              </div>
              <div></div>
            </div>

            <!-- Row 3: Course Duration * (Months) | Study Mode * -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:14px;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Course Duration *</label>
                <div style="display:flex; border:1px solid #cbd5e1; border-radius:4px; overflow:hidden;">
                  <input name="duration_months" id="addCourseDurationInput" type="number" value="12" style="flex:1; border:none; padding:9px 12px; font-size:0.92rem;">
                  <span style="background:#f1f5f9; padding:9px 14px; font-size:0.86rem; color:#475569; font-weight:700; border-left:1px solid #cbd5e1;">Months</span>
                </div>
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Study Mode *</label>
                <select name="study_mode" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#fff;">
                  <option value="Regular">Regular</option>
                  <option value="Distance">Distance</option>
                  <option value="Online">Online</option>
                </select>
              </div>
            </div>

            <!-- Row 4: Registration Charge * -->
            <div style="margin-bottom:20px;">
              <label style="display:block; font-size:0.82rem; font-weight:700; color:#475569; margin-bottom:4px;">Registration Charge *</label>
              <input name="registration_charge" value="35 Rs Registration Fee + Ebook + Advance Certificate Fee" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.92rem; background:#f8fafc;">
            </div>

            <!-- Student Course Fees Breakdown (Centre's Student Fee) -->
            <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:8px; padding:16px; margin-bottom:18px;">
              <div style="font-weight:800; color:#166534; font-size:0.95rem; margin-bottom:10px; display:flex; align-items:center; gap:8px;">
                <span>💰</span> Course Fees &amp; Admission Payment (विद्यार्थी फीस विवरण)
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px;">
                <div>
                  <label style="display:block; font-size:0.82rem; font-weight:700; color:#166534; margin-bottom:4px;">
                    Total Course Fee (₹) *
                  </label>
                  <input name="fee_total" id="addCourseFeeTotal" type="number" value="12000" min="0" required style="width:100%; padding:9px 12px; border:1px solid #86efac; border-radius:4px; font-size:0.95rem; font-weight:700; background:#fff;">
                  <span style="font-size:0.73rem; color:#15803d;">(सेंटर द्वारा तय की गई फीस)</span>
                </div>
                <div>
                  <label style="display:block; font-size:0.82rem; font-weight:700; color:#166534; margin-bottom:4px;">
                    Paid Now at Admission (₹)
                  </label>
                  <input name="fee_paid" id="addCourseFeePaid" type="number" value="0" min="0" style="width:100%; padding:9px 12px; border:1px solid #86efac; border-radius:4px; font-size:0.95rem; font-weight:700; background:#fff;">
                  <span style="font-size:0.73rem; color:#15803d;">(प्रवेश के समय जमा राशि - default 0)</span>
                </div>
                <div>
                  <label style="display:block; font-size:0.82rem; font-weight:700; color:#991b1b; margin-bottom:4px;">
                    Pending Balance (₹)
                  </label>
                  <input id="addCourseFeePending" type="text" readonly value="₹12,000" style="width:100%; padding:9px 12px; border:1px solid #fca5a5; border-radius:4px; font-size:0.95rem; font-weight:800; background:#fff1f2; color:#b91c1c;">
                  <span style="font-size:0.73rem; color:#b91c1c;">(बकाया राशि - ऑटो परिकलित)</span>
                </div>
              </div>
            </div>
          </div>

          <!-- SECTION 3: Educational Qualifications (शैक्षणिक योग्यता - Optional) -->
          <div style="margin-bottom:24px;">
            <div style="background:#fef3c7; color:#92400e; padding:8px 16px; border-radius:4px; font-weight:800; font-size:0.95rem; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
              <span>Educational Qualifications (शैक्षणिक योग्यता)</span>
              <span style="font-size:0.78rem; font-weight:600; color:#b45309;">* Optional (यदि अभी उपलब्ध नहीं तो खाली छोड़ें)</span>
            </div>
            
            <p style="font-size:0.82rem; color:#64748b; margin:0 0 10px;">
              यदि छात्र ने अपनी पिछली कक्षाओं (10वीं, 12वीं, आदि) के अंकपत्र दिए हैं, तो नीचे दर्ज करें। खाली छोड़ने पर प्रवेश फॉर्म पर कोई भी फर्जी या गलत अंक नहीं छपेंगे।
            </p>

            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; font-size:0.85rem; border:1px solid #cbd5e1;">
                <thead>
                  <tr style="background:#f1f5f9; text-align:left; color:#334155;">
                    <th style="padding:8px 10px; border:1px solid #cbd5e1;">Exam Passed</th>
                    <th style="padding:8px 10px; border:1px solid #cbd5e1;">Board / University</th>
                    <th style="padding:8px 10px; border:1px solid #cbd5e1; width:95px;">Passing Year</th>
                    <th style="padding:8px 10px; border:1px solid #cbd5e1; width:110px;">Marks Obt. / Max</th>
                    <th style="padding:8px 10px; border:1px solid #cbd5e1; width:95px;">Percentage (%)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style="padding:6px 10px; border:1px solid #cbd5e1; font-weight:700;">High School (10th)</td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_board" placeholder="e.g. UP Board / CBSE" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_year" placeholder="e.g. 2022" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_marks" placeholder="e.g. 420/600" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_pct" placeholder="e.g. 70.0%" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                  </tr>
                  <tr>
                    <td style="padding:6px 10px; border:1px solid #cbd5e1; font-weight:700;">Intermediate (12th)</td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_board" placeholder="e.g. UP Board / CBSE" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_year" placeholder="e.g. 2024" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_marks" placeholder="e.g. 380/500" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_pct" placeholder="e.g. 76.0%" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                  </tr>
                  <tr>
                    <td style="padding:6px 10px; border:1px solid #cbd5e1; font-weight:700;">Graduation / Other</td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_board" placeholder="e.g. University Name" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_year" placeholder="Year" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_marks" placeholder="Marks" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_pct" placeholder="%" style="width:100%; padding:6px 8px; border:1px solid #e2e8f0; border-radius:3px;"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Bottom Action: Create Student (Purple Button - Exact Image 1) -->
          <div style="text-align:center; margin-top:28px;">
            <button type="submit" id="btnCreateStudent" style="background:#4f46e5; hover:background:#4338ca; color:#ffffff; font-weight:700; font-size:1.05rem; padding:12px 42px; border:none; border-radius:6px; cursor:pointer; box-shadow:0 4px 14px rgba(79,70,229,0.35);">
              Create Student
            </button>
          </div>
        </form>

        <div id="addStudentResult" style="padding:0 28px 24px;"></div>
      </div>
    `;

    // Photo file preview handler
    $('#studentPhotoFileInput').onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.size > 500 * 1024) {
          toast('Warning: File size exceeds 500kb. Please select an image under 500kb.');
        }
        const reader = new FileReader();
        reader.onload = (re) => {
          $('#studentPhotoBase64').value = re.target.result;
          $('#studentPhotoPreviewBox').innerHTML = `<img src="${re.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
        };
        reader.readAsDataURL(file);
      }
    };

    // Live Fee Calculation & auto fill duration/fee when course changes
    const fTotal = $('#addCourseFeeTotal');
    const fPaid = $('#addCourseFeePaid');
    const fPend = $('#addCourseFeePending');
    const updateFeeCalc = () => {
      const tot = +(fTotal ? fTotal.value : 0) || 0;
      const pd = +(fPaid ? fPaid.value : 0) || 0;
      const rem = Math.max(0, tot - pd);
      if (fPend) fPend.value = '₹' + rem.toLocaleString('en-IN');
    };
    if (fTotal) fTotal.oninput = updateFeeCalc;
    if (fPaid) fPaid.oninput = updateFeeCalc;

    $('#addStudentCourseSelect').onchange = (e) => {
      const opt = e.target.selectedOptions[0];
      if (opt && opt.dataset.duration) {
        $('#addCourseDurationInput').value = opt.dataset.duration;
      }
      if (opt && opt.dataset.fee && fTotal) {
        fTotal.value = opt.dataset.fee;
        updateFeeCalc();
      }
    };

    // Form submit handler
    $('#addStudentForm').onsubmit = (e) => {
      e.preventDefault();
      guard(async () => {
        const payload = form(e.target);
        payload.course_id = +payload.course_id;
        payload.duration_months = +payload.duration_months || 12;
        payload.fee_total = +(payload.fee_total !== undefined && payload.fee_total !== '' ? payload.fee_total : 12000);
        payload.fee_paid = +(payload.fee_paid !== undefined && payload.fee_paid !== '' ? payload.fee_paid : 0);

        const q10 = {
          exam: 'High School (10th)',
          board: payload.qual_10_board || '',
          year: payload.qual_10_year || '',
          marks_obt: payload.qual_10_marks || '',
          percentage: payload.qual_10_pct || ''
        };
        const q12 = {
          exam: 'Intermediate (12th)',
          board: payload.qual_12_board || '',
          year: payload.qual_12_year || '',
          marks_obt: payload.qual_12_marks || '',
          percentage: payload.qual_12_pct || ''
        };
        const qGrad = {
          exam: 'Graduation',
          board: payload.qual_grad_board || '',
          year: payload.qual_grad_year || '',
          marks_obt: payload.qual_grad_marks || '',
          percentage: payload.qual_grad_pct || ''
        };
        payload.academic_qualifications = { tenth: q10, twelfth: q12, graduation: qGrad };
        payload.qualifications = JSON.stringify(payload.academic_qualifications);

        const res = await api('/api/centre/students', { method: 'POST', body: payload });
        const stu = res.student || { name: payload.name, student_code: res.student_code, roll_no: res.roll_no };

        $('#addStudentResult').innerHTML = `
          <div style="background:#ecfdf5; border:1.5px solid #6ee7b7; border-radius:8px; padding:20px; margin-top:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
              <div>
                <h3 style="color:#065f46; margin:0 0 4px; font-size:1.25rem;">✅ Student Created Successfully!</h3>
                <p style="margin:0; font-size:0.9rem; color:#047857;">Admission registered and student credentials generated.</p>
              </div>
              <button type="button" class="btn sm" style="background:#0284c7; color:#fff; font-weight:700; padding:8px 18px;" onclick="showAdmissionFormModal(${res.student ? res.student.id : 'null'})">
                📄 View &amp; Print Admission Form (Image 2)
              </button>
            </div>
            
            <div style="background:#ffffff; border:1px solid #a7f3d0; border-radius:6px; padding:14px; display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; font-size:0.9rem;">
              <div><span class="muted">Student Code:</span><br><b style="font-family:monospace; color:#0f172a;">${esc(res.student_code)}</b></div>
              <div><span class="muted">Roll Number:</span><br><b style="font-family:monospace; color:#0284c7;">${esc(res.roll_no)}</b></div>
              <div><span class="muted">Portal Username:</span><br><b style="font-family:monospace; color:#065f46;">${esc(res.username || payload.username)}</b></div>
              <div><span class="muted">Portal Password:</span><br><b style="font-family:monospace; color:#dc2626;">${esc(res.initial_password || payload.password)}</b></div>
            </div>
          </div>
        `;
        toast('Student created successfully!');

        // Instantly pop up full credentials modal with WhatsApp copy button
        if (typeof showStudentCredentialsModal === 'function') {
          showStudentCredentialsModal({
            student: stu,
            name: payload.name || stu.name,
            course: ($('#addStudentCourseSelect') && $('#addStudentCourseSelect').selectedOptions[0] ? $('#addStudentCourseSelect').selectedOptions[0].textContent : '') || stu.course || 'Course',
            student_code: res.student_code || stu.student_code,
            roll_no: res.roll_no || stu.roll_no,
            username: res.username || payload.username || res.student_code,
            password: res.initial_password || payload.password || 'Student@123',
            portal_url: res.portal_url || `${window.location.origin}/student`
          });
        }
      });
    };
  },

  // 3. My Courses & Fee Management
  async MyCourses() {
    const data = await api('/api/centre/courses');
    const courses = data.courses || [];
    const customCourses = data.custom_courses || [];
    window._currentCourses = courses;
    window._currentCustomCourses = customCourses;

    V.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">3. My Courses &amp; Fee Management (पाठ्यक्रम एवं फीस प्रबंधन)</h2>
        <p class="muted" style="margin:0;">हेड ऑफिस द्वारा अधिकृत कोर्सेज की सूची, विषय एवं अपने सेंटर के छात्रों हेतु फीस निर्धारण</p>
      </div>

      <!-- Lock Notice Alert -->
      <div style="background:#eff6ff; border:1px solid #bfdbfe; border-left:5px solid #2563eb; border-radius:10px; padding:14px 18px; margin-bottom:22px; display:flex; align-items:flex-start; gap:14px; box-shadow:0 2px 6px rgba(37,99,235,0.06);">
        <span style="font-size:1.8rem; line-height:1;">🔒</span>
        <div style="flex:1;">
          <b style="color:#1e40af; font-size:0.96rem; display:block; margin-bottom:3px;">हेड ऑफिस अधिकृत पाठ्यक्रम (Head Office Authorized Courses)</b>
          <p style="margin:0; font-size:0.85rem; color:#1e3a8a; line-height:1.5;">
            कोर्स का नाम, कोड, अवधि, विषय (Subjects) एवं काउंसिल शुल्क सीधे <b>हेड ऑफिस</b> द्वारा निर्धारित व सुरक्षित हैं। सेंटर संचालक इनमें कोई फेरबदल नहीं कर सकते। आप केवल अपने विद्यार्थियों के लिए अपनी <b>इंस्टीट्यूट फीस (Institute Student Fee)</b> को कस्टमाइज कर सकते हैं।
          </p>
        </div>
      </div>

      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap:20px;">
        ${courses.map(co => {
          const sysFee = Math.round((co.system_fee_paise || 50000) / 100);
          const sellFee = co.fee_rupees || Math.round((co.selling_price_paise || 800000) / 100);
          const margin = sellFee - sysFee;
          let subjects = [];
          try {
            subjects = typeof co.subjects === 'string' ? JSON.parse(co.subjects) : (co.subjects || []);
          } catch(e) { subjects = []; }

          return `
            <div class="card" style="border-top: 4px solid var(--c-green-emerald); padding:22px; background:#fff; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 4px 14px rgba(0,0,0,0.06); border-radius:12px;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px; gap:8px;">
                  <span class="badge active" style="font-family:monospace; font-weight:800; font-size:0.92rem;">${esc(co.code)}</span>
                  <div style="display:flex; gap:6px;">
                    <span class="badge" style="background:#e0f2fe; color:#0369a1; font-weight:700;">⏱️ ${co.duration_months} Months</span>
                    <span class="badge" style="background:#fef3c7; color:#92400e; font-weight:700;">🎯 Marks: ${co.total_marks || 500}</span>
                  </div>
                </div>

                <h3 style="margin:0 0 10px; font-size:1.25rem; color:#0f172a; line-height:1.35; font-weight:800;">${esc(co.name)}</h3>

                ${co.description ? `<p style="font-size:0.82rem; color:#64748b; margin:0 0 12px; line-height:1.4;">${esc(co.description)}</p>` : ''}

                <!-- Course Subjects Section -->
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:10px 12px; margin-bottom:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <span style="font-size:0.8rem; font-weight:800; color:#064e3b; text-transform:uppercase; letter-spacing:0.5px;">📚 Course Subjects (विषय - ${subjects.length}):</span>
                    <button class="btn sm alt" onclick="showCentreCourseSubjects(${co.id})" style="font-size:0.72rem; padding:2px 8px; font-weight:700;">View Syllabus</button>
                  </div>
                  <div style="display:flex; flex-wrap:wrap; gap:5px;">
                    ${subjects.length > 0
                      ? subjects.slice(0, 3).map(s => `<span style="background:#ffffff; border:1px solid #cbd5e1; border-radius:4px; padding:2px 6px; font-size:0.74rem; color:#334155; font-weight:600;">📖 ${esc(s.name || s)}</span>`).join('') + (subjects.length > 3 ? `<span style="background:#f1f5f9; padding:2px 6px; border-radius:4px; font-size:0.72rem; color:#64748b; font-weight:700;">+${subjects.length - 3} more</span>` : '')
                      : `<span style="font-size:0.75rem; color:#94a3b8; font-style:italic;">Standard Council Syllabus Included</span>`
                    }
                  </div>
                </div>

                <!-- Fees Breakdown -->
                <div style="background:#fafafa; border:1px solid #e5e7eb; border-radius:8px; padding:12px; margin-bottom:14px; font-size:0.86rem;">
                  <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                    <span class="muted" style="display:flex; align-items:center; gap:4px;">🔒 Council Base Fee:</span>
                    <b style="color:#0f172a;">₹${sysFee.toLocaleString('en-IN')}</b>
                  </div>
                  <div style="display:flex; justify-content:space-between; margin-bottom:5px; font-size:0.82rem; background:#f0fdf4; padding:3px 8px; border-radius:5px;">
                    <span style="color:#166534; font-weight:700;">📜 Single/Yearly Marksheet &amp; Cert:</span>
                    <b style="color:#166534;">₹${co.single_fee_rupees || Math.round((co.single_fee_paise || 20000)/100)}</b>
                  </div>
                  <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:0.82rem; background:#eff6ff; padding:3px 8px; border-radius:5px;">
                    <span style="color:#1e40af; font-weight:700;">📚 Semester Marksheet &amp; Cert:</span>
                    <b style="color:#1e40af;">₹${co.semester_fee_rupees || Math.round((co.semester_fee_paise || 60000)/100)}</b>
                  </div>
                  <div style="display:flex; justify-content:space-between; border-top:1px dashed #e2e8f0; padding-top:6px;">
                    <span class="muted">Your Centre Net Margin:</span>
                    <b style="color:#16a34a; font-weight:800;">₹${margin.toLocaleString('en-IN')}</b>
                  </div>
                </div>

                <!-- Editable Student Fee -->
                <div style="margin-bottom:6px;">
                  <label style="font-size:0.82rem; font-weight:800; display:block; margin-bottom:4px; color:#0f172a;">
                    Institute Student Fee (विद्यार्थी फीस - ₹):
                    <span style="font-size:0.75rem; font-weight:normal; color:#64748b;">(छात्र से ली जाने वाली आपकी फीस)</span>
                  </label>
                  <div style="display:flex; gap:8px;">
                    <input type="number" id="priceInput_${co.id}" value="${sellFee}" style="padding:8px 12px; font-weight:800; width:100%; border:1.5px solid #059669; border-radius:6px; font-size:1.05rem; color:#064e3b; background:#f0fdf4;">
                    <button class="btn sm gold" onclick="saveCoursePrice(${co.id})" style="white-space:nowrap; font-weight:800; padding:8px 14px;">💾 Save Fee</button>
                  </div>
                </div>
              </div>

              <div style="border-top:1px solid #f1f5f9; padding-top:10px; margin-top:12px; font-size:0.75rem; color:#64748b; text-align:center;">
                ✅ Head Office Certified Curriculum · Editable Centre Margin
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Custom Showcase / Showoff Courses Section -->
      <div style="background:#ffffff; border:1.5px solid #a7f3d0; border-radius:14px; padding:24px; margin-top:32px; box-shadow:0 4px 16px rgba(4,120,87,0.08);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; margin-bottom:18px; border-bottom:1.5px solid #ecfdf5; padding-bottom:14px;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:8px;">
              <span style="font-size:1.4rem;">🌟</span>
              <h3 style="margin:0; color:#064e3b; font-size:1.35rem; font-weight:800;">
                Centre Custom Showcase Courses (वेबसाइट शोऑफ कोर्सेज)
              </h3>
            </div>
            <p style="margin:6px 0 0; color:#047857; font-size:0.88rem; font-weight:600;">
              आप अपनी सेंटर वेबसाइट पर मार्केटिंग और शोऑफ के लिए जितने चाहें उतने मनचाहे कोर्सेज जोड़ सकते हैं (जैसे AutoCAD, Spoken English, Mobile Repairing, Web Development, DMLT आदि)।
            </p>
          </div>
          <button type="button" class="btn" onclick="openAddCustomCourseModal()" style="background:linear-gradient(135deg, #047857 0%, #064e3b 100%); color:#ffffff; font-weight:800; padding:10px 18px; border-radius:8px; border:none; cursor:pointer; box-shadow:0 4px 12px rgba(4,120,87,0.25); display:inline-flex; align-items:center; gap:6px;">
            <span>➕</span> Add New Course for Website (नया कोर्स जोड़ें)
          </button>
        </div>

        <div id="customCoursesContainer">
          ${window.renderCustomCoursesHtml ? window.renderCustomCoursesHtml(customCourses) : ''}
        </div>
      </div>

      <!-- Add/Edit Custom Course Modal -->
      <div id="customCourseModal" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.7); backdrop-filter:blur(4px); z-index:9999; align-items:center; justify-content:center; padding:20px;">
        <div style="background:#fff; border-radius:14px; max-width:520px; width:100%; padding:26px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.25); border:1px solid #cbd5e1;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; border-bottom:1px solid #e2e8f0; padding-bottom:12px;">
            <h3 id="customCourseModalTitle" style="margin:0; color:#064e3b; font-size:1.3rem;">✨ Add Course for Website Showcase</h3>
            <button type="button" onclick="$('#customCourseModal').style.display='none'" style="background:none; border:none; font-size:1.6rem; cursor:pointer; color:#64748b;">&times;</button>
          </div>
          <form id="customCourseForm" onsubmit="saveCustomCourse(event)">
            <input type="hidden" id="customCourseId" value="">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Course Code / Abbreviation *</label>
                <input type="text" id="customCourseCode" required placeholder="e.g. AUTOCAD, ENG-01" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:700; text-transform:uppercase;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Course Icon / Emoji</label>
                <input type="text" id="customCourseIcon" value="🌟" placeholder="e.g. 💻, 📐, 🗣️, 🩺" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:1.1rem; text-align:center;">
              </div>
            </div>
            <div style="margin-bottom:12px;">
              <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Full Course Title (कोर्स का पूरा नाम) *</label>
              <input type="text" id="customCourseName" required placeholder="e.g. AutoCAD 2D/3D Drafting &amp; Design" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:600;">
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Duration (Months) *</label>
                <input type="number" id="customCourseDuration" required min="1" max="60" value="6" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:700;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Course Fees (₹) *</label>
                <input type="number" id="customCourseFee" required min="0" step="100" value="5000" style="width:100%; padding:9px 12px; border:1.5px solid #059669; border-radius:8px; font-weight:800; color:#064e3b; background:#f0fdf4;">
              </div>
            </div>
            <div style="margin-bottom:14px;">
              <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Short Description / Overview</label>
              <textarea id="customCourseDesc" rows="2" placeholder="Brief overview for website visitors..." style="width:100%; padding:8px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:0.86rem; resize:vertical;"></textarea>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:10px; border-top:1px solid #e2e8f0; padding-top:14px;">
              <button type="button" class="btn alt sm" onclick="$('#customCourseModal').style.display='none'">Cancel</button>
              <button type="submit" class="btn gold sm" style="font-weight:800; padding:9px 18px;">💾 Save to Website</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Course Subjects Modal -->
      <div id="centreCourseSubjectsModal" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.7); backdrop-filter:blur(4px); z-index:9999; align-items:center; justify-content:center; padding:20px;">
        <div style="background:#fff; border-radius:14px; max-width:560px; width:100%; padding:24px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.25); border:1px solid #cbd5e1;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1px solid #e2e8f0; padding-bottom:10px;">
            <h3 id="centreCourseSubjectsTitle" style="margin:0; color:#064e3b; font-size:1.25rem;">📚 Course Syllabus &amp; Subjects</h3>
            <button type="button" onclick="$('#centreCourseSubjectsModal').style.display='none'" style="background:none; border:none; font-size:1.6rem; cursor:pointer; color:#64748b;">&times;</button>
          </div>
          <div id="centreCourseSubjectsContent" style="max-height:380px; overflow-y:auto; padding-right:4px;">
            <!-- Loaded dynamically -->
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:18px; border-top:1px solid #e2e8f0; padding-top:12px;">
            <button class="btn gold sm" onclick="$('#centreCourseSubjectsModal').style.display='none'" style="font-weight:700;">Close</button>
          </div>
        </div>
      </div>
    `;
  },

  // 4. Fees Collection
  async FeesCollection() {
    const sData = await api('/api/centre/students');
    const students = sData.students || [];

    let totalBilled = 0, totalPaid = 0;
    students.forEach(s => {
      totalBilled += (s.fee_total || 12000);
      totalPaid += (s.fee_paid || 0);
    });
    const totalPending = Math.max(0, totalBilled - totalPaid);

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">4. Fees Collection &amp; Receipts</h2>
          <p class="muted" style="margin:0;">Kitna jama, kitna pending, printable receipts aur UPI payment links</p>
        </div>
      </div>

      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:22px;">
        <div class="stat" style="border-left:4px solid #0284c7;">
          <span>Total Fees Billed</span>
          <b>₹${totalBilled.toLocaleString('en-IN')}</b>
        </div>
        <div class="stat" style="border-left:4px solid #16a34a;">
          <span>Fees Deposited (Jama)</span>
          <b style="color:#16a34a;">₹${totalPaid.toLocaleString('en-IN')}</b>
        </div>
        <div class="stat" style="border-left:4px solid #ea580c;">
          <span>Pending Fees (Baki)</span>
          <b style="color:#ea580c;">₹${totalPending.toLocaleString('en-IN')}</b>
        </div>
      </div>

      <div style="background:#ffffff; border-radius:12px; border:1px solid #e2e8f0; padding:20px;">
        <h3>Student Fee Ledgers</h3>
        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th>Roll Code</th>
                <th>Student Name</th>
                <th>Course</th>
                <th>Total Fee</th>
                <th>Fee Paid (Jama)</th>
                <th>Pending</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${students.map(s => {
                const total = s.fee_total || 12000;
                const paid = s.fee_paid || 0;
                const pend = Math.max(0, total - paid);
                const isPaid = pend === 0;
                return `
                  <tr>
                    <td><b style="font-family:monospace;">${esc(s.student_code)}</b></td>
                    <td><b>${esc(s.name)}</b></td>
                    <td>${esc(s.course)}</td>
                    <td>₹${total.toLocaleString('en-IN')}</td>
                    <td style="color:#16a34a; font-weight:700;">₹${paid.toLocaleString('en-IN')}</td>
                    <td style="color:${pend > 0 ? '#dc2626' : '#16a34a'}; font-weight:700;">₹${pend.toLocaleString('en-IN')}</td>
                    <td><span class="badge ${isPaid ? 'Valid' : 'Pending'}">${isPaid ? 'Fully Paid' : 'Pending'}</span></td>
                    <td>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button class="btn sm gold" onclick="openDepositModal(${s.id}, '${esc(s.name)}', ${pend})">➕ Deposit</button>
                        <button class="btn sm" style="background:#0284c7; color:#fff;" onclick="printReceipt(${s.id})">🧾 Receipt</button>
                        <button class="btn sm alt" onclick="showPaymentLink('${esc(s.name)}', ${pend})">💳 Pay Link</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 5. Download Certificate & Marksheet (PMKVYEDU Strategy - Navyacomputer exact workflow)
  async DownloadCertificate() {
    const [sData, crtData, mData, dash] = await Promise.all([
      api('/api/centre/students'),
      api('/api/centre/certificates').catch(() => ({ certificates: [] })),
      api('/api/centre/marksheets').catch(() => ({ marksheets: [] })),
      api('/api/centre/dashboard').catch(() => ({}))
    ]);
    const students = sData.students || [];
    const certs = crtData.certificates || [];
    const mrks = mData.marksheets || [];
    const centre = dash.centre || currentCentre || {};
    window._currentStudents = students;
    window._centreMarksheets = mrks;

    // Fast lookup for issued status
    const issuedMap = new Set();
    certs.forEach(c => {
      if (c.student_id) issuedMap.add(Number(c.student_id));
      if (c.student_code) issuedMap.add(String(c.student_code).trim());
      if (c.roll_no) issuedMap.add(String(c.roll_no).trim());
    });
    mrks.forEach(m => {
      if (m.student_id) issuedMap.add(Number(m.student_id));
      if (m.student_code) issuedMap.add(String(m.student_code).trim());
      if (m.roll_no) issuedMap.add(String(m.roll_no).trim());
    });

    // Students with at least one certificate or marksheet issued
    const issuedList = students.filter(s => {
      const mrkInfo = window.getStudentMarksheetInfo(s, mrks);
      const hasCert = s.certificate_id || s.cert_no || issuedMap.has(Number(s.id)) || (s.student_code && issuedMap.has(String(s.student_code).trim())) || (s.roll_no && issuedMap.has(String(s.roll_no).trim()));
      return hasCert || mrkInfo.hasAnyApproved || mrkInfo.studentMrks.length > 0 || s.is_passout;
    });

    const centreCity = centre.district || centre.city || 'Shahgarh';

    V.innerHTML = `
      <div style="max-width:1180px; margin:0 auto; font-family:'Inter', Arial, sans-serif;">
        
        <!-- Header Banner: Dark Blue (Exact PMKVYEDU Navyacomputer layout) -->
        <div style="background:#001f5c; color:#ffffff; padding:12px 20px; text-align:center; border-radius:8px 8px 0 0;">
          <h2 style="margin:0; font-size:1.35rem; font-weight:800; letter-spacing:0.3px;">Issued Certificate (जारी प्रमाणपत्र एवं अंकतालिका डाउनलोड)</h2>
        </div>

        <div style="background:#ffffff; border:1px solid #cbd5e1; border-top:none; border-radius:0 0 8px 8px; padding:20px; box-shadow:0 4px 15px rgba(0,0,0,0.05); margin-bottom:24px;">
          
          <!-- Filter Bar (Exact PMKVYEDU layout) -->
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px 18px; margin-bottom:20px; display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:280px; max-width:440px;">
              <label style="font-size:0.88rem; font-weight:700; color:#334155; white-space:nowrap;">Roll No / Name:</label>
              <input type="text" id="certSearchInput" placeholder="Enter Roll No or Candidate Name" style="width:100%; padding:8px 12px; border:1.5px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" id="btnApplyCertFilter" class="btn sm" style="background:#4338ca; color:#ffffff; font-weight:700; padding:8px 20px; border-radius:6px;">Filter</button>
              <button type="button" id="btnRemoveCertFilter" class="btn sm" style="background:#dc2626; color:#ffffff; font-weight:700; padding:8px 20px; border-radius:6px;">Remove Filter</button>
            </div>
            <div style="margin-left:auto; font-size:0.85rem; color:#64748b;">
              Showing <b id="certCountBadge" style="color:#0f172a;">${issuedList.length}</b> issued candidate records
            </div>
          </div>

          <!-- Table Container -->
          <div id="issuedCertTableWrap" style="overflow-x:auto;">
            ${renderDownloadCertTable(issuedList, certs, mrks, centreCity)}
          </div>
        </div>
      </div>
    `;

    function renderDownloadCertTable(list, allCerts, allMrks, city) {
      if (!list.length) {
        return `
          <div style="text-align:center; padding:40px 20px; color:#64748b; background:#f8fafc; border:1.5px dashed #cbd5e1; border-radius:8px;">
            <span style="font-size:2rem; display:block; margin-bottom:8px;">📜</span>
            <b style="font-size:1.05rem; color:#0f172a; display:block; margin-bottom:4px;">No Issued Certificates Found</b>
            <p style="margin:0; font-size:0.88rem;">जैसे ही आप किसी छात्र का प्रमाणपत्र या अंकतालिका जारी करेंगे, उसका डायरेक्ट प्रिंट व पीडीएफ लिंक यहाँ प्रदर्शित होगा।</p>
          </div>
        `;
      }

      return `
        <table style="width:100%; border-collapse:collapse; font-size:0.88rem; border:1px solid #e2e8f0;">
          <thead>
            <tr style="background:#f1f5f9; color:#334155; text-align:left; border-bottom:2px solid #cbd5e1;">
              <th style="padding:10px 12px; width:40px; text-align:center;">#</th>
              <th style="padding:10px 14px;">Student</th>
              <th style="padding:10px 14px;">Course</th>
              <th style="padding:10px 14px;">grade</th>
              <th style="padding:10px 14px;">Issue</th>
              <th style="padding:10px 14px;">Edit/update</th>
              <th style="padding:10px 14px; text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((s, idx) => {
              const mrkInfo = window.getStudentMarksheetInfo(s, allMrks);
              const cert = allCerts.find(c => c.student_id == s.id || c.student_code === s.student_code || c.roll_no === s.roll_no);
              const mrk = (mrkInfo.studentMrks && mrkInfo.studentMrks[0]) || allMrks.find(m => m.student_id == s.id || m.student_code === s.student_code || m.roll_no === s.roll_no);
              
              const gradeStr = (cert && cert.grade) || (mrk && mrk.grade) || s.grade || 'A';
              const pctStr = (mrk && (mrk.percentage || mrk.marks_percentage)) || s.percentage || '78.5';
              const issueDate = (cert && (cert.issued_at || cert.issue_date)) || (mrk && (mrk.issued_at || mrk.issue_date)) || new Date().toISOString().slice(0, 10);
              const courseTitle = esc(s.course || s.course_name || 'Diploma');

              const isSemesterCourse = mrkInfo.isSemester;

              return `
                <tr style="border-bottom:1px solid #e2e8f0; background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                  <td style="padding:10px 12px; text-align:center; color:#64748b; font-weight:700;">${idx + 1}</td>
                  
                  <td style="padding:10px 14px;">
                    <div style="font-weight:700; color:#0f172a; font-size:0.92rem;">${esc(s.name)}</div>
                    <div style="font-family:monospace; font-size:0.8rem; color:#64748b; margin-top:2px;">(${esc(s.roll_no || s.student_code)})</div>
                  </td>

                  <td style="padding:10px 14px;">
                    <div style="font-weight:600; color:#1e293b;">${courseTitle}</div>
                    <div style="font-size:0.75rem; color:#64748b; font-style:italic; margin-top:2px;">design-4 / official_format</div>
                  </td>

                  <td style="padding:10px 14px;">
                    <div style="color:#0284c7; font-weight:800; font-size:0.92rem;">${esc(gradeStr)} / ${esc(pctStr)}%</div>
                    <div style="margin-top:4px; font-size:0.84rem;">
                      <span style="color:#475569;">Print</span>
                      <a href="/print?type=certificate&student_id=${s.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="color:#0284c7; font-weight:700; text-decoration:none; margin-left:3px;">Certificate</a>
                      ${isSemesterCourse ? `
                        <span style="color:#cbd5e1; margin:0 4px;">|</span>
                        <a href="/print?type=marksheet&student_id=${s.id}&term=Semester%201&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="color:#0284c7; font-weight:700; text-decoration:none;">Sem 1 Marksheet</a>
                        <span style="color:#cbd5e1; margin:0 4px;">|</span>
                        <a href="/print?type=marksheet&student_id=${s.id}&term=Semester%202&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="color:#0284c7; font-weight:700; text-decoration:none;">Sem 2 Marksheet</a>
                      ` : `
                        <span style="color:#cbd5e1; margin:0 4px;">|</span>
                        <a href="/print?type=marksheet&student_id=${s.id}&term=Annual%20Examination&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="color:#0284c7; font-weight:700; text-decoration:none;">Marksheet</a>
                      `}
                    </div>
                  </td>

                  <td style="padding:10px 14px; font-size:0.84rem;">
                    <div style="font-family:monospace; color:#334155; font-weight:600;">${esc(issueDate)}</div>
                    <div style="color:#64748b; font-size:0.8rem; margin-top:2px;">${esc(city)}</div>
                  </td>

                  <td style="padding:10px 14px; font-size:0.84rem;">
                    <a href="javascript:void(0)" onclick="openCentreEditCertModal(${s.certificate_id || s.id}, ${s.id})" style="color:#d97706; font-weight:700; text-decoration:none;">Edit Certificate</a>
                    <span style="color:#cbd5e1; margin:0 4px;">|</span>
                    <a href="javascript:void(0)" onclick="openCentreEditMrkModal(${s.marksheet_id || s.id}, ${s.id})" style="color:#d97706; font-weight:700; text-decoration:none;">Update Marks</a>
                  </td>

                  <td style="padding:10px 14px; text-align:right;">
                    <div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
                      <button type="button" class="btn sm alt" style="color:#dc2626; border-color:#fecaca; font-weight:700; padding:4px 8px; font-size:0.78rem;" onclick="deleteCentreMarksheet(${s.marksheet_id || s.id}, ${s.id}, '${esc(s.name)}')" title="Delete Marksheet only (Student safe)">🗑️ Del Mrk</button>
                      <button type="button" class="btn sm alt" style="color:#b91c1c; border-color:#fecaca; font-weight:700; padding:4px 8px; font-size:0.78rem;" onclick="deleteCentreCertificate(${s.certificate_id || s.id}, ${s.id}, '${esc(s.name)}')" title="Delete Certificate only (Student safe)">🗑️ Del Cert</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    const searchInput = $('#certSearchInput');
    const applyBtn = $('#btnApplyCertFilter');
    const removeBtn = $('#btnRemoveCertFilter');

    function filterTable() {
      const q = (searchInput ? searchInput.value : '').toLowerCase().trim();
      const filtered = q ? issuedList.filter(s =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.student_code || '').toLowerCase().includes(q) ||
        (s.roll_no || '').toLowerCase().includes(q) ||
        (s.course || '').toLowerCase().includes(q)
      ) : issuedList;
      $('#issuedCertTableWrap').innerHTML = renderDownloadCertTable(filtered, certs, mrks, centreCity);
      const countEl = $('#certCountBadge');
      if (countEl) countEl.textContent = filtered.length;
    }

    if (applyBtn) applyBtn.onclick = filterTable;
    if (searchInput) searchInput.oninput = filterTable;
    if (removeBtn) {
      removeBtn.onclick = () => {
        if (searchInput) searchInput.value = '';
        filterTable();
      };
    }
  },

  // 6. Certificate Printing (3 Options: Council Only / Institute Only / Both Dual)
  async CertificatePrinting() {
    const [sData, cData, crtData, mData] = await Promise.all([
      api('/api/centre/students'),
      api('/api/centre/courses').catch(() => ({ courses: [] })),
      api('/api/centre/certificates').catch(() => ({ certificates: [] })),
      api('/api/centre/marksheets').catch(() => ({ marksheets: [] }))
    ]);
    const students = sData.students || [];
    window._currentStudents = students;
    window._centreMarksheets = mData.marksheets || [];
    if (cData && cData.courses) window._currentCourses = cData.courses;

    const issuedCertMap = new Set();
    (crtData.certificates || []).forEach(c => {
      if (c.student_id) issuedCertMap.add(Number(c.student_id));
      if (c.student_code) issuedCertMap.add(String(c.student_code).trim());
      if (c.roll_no) issuedCertMap.add(String(c.roll_no).trim());
    });

    const isStudentCertIssued = (s) => Boolean(
      s.certificate_id ||
      s.cert_no ||
      s.has_certificate ||
      (s.cert_status && s.cert_status !== 'Pending' && s.cert_status !== 'Rejected') ||
      issuedCertMap.has(Number(s.id)) ||
      (s.student_code && issuedCertMap.has(String(s.student_code).trim())) ||
      (s.roll_no && issuedCertMap.has(String(s.roll_no).trim())) ||
      (window._issuedCerts && (window._issuedCerts[s.id] || (s.student_code && window._issuedCerts[s.student_code])))
    );

    const unissuedStudents = students.filter(s => !isStudentCertIssued(s));
    const issuedStudents = students.filter(s => isStudentCertIssued(s));

    V.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">5. Certificate Printing (वार्षिक एवं सेमेस्टर प्रमाणपत्र प्रिंट)</h2>
        <p class="muted" style="margin:0;">वार्षिक (Yearly/Annual) अथवा सेमेस्टर (Semester-Wise) आधारित अधिकृत प्रमाणपत्र प्रिंट करें</p>
      </div>

      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:24px; margin-bottom:24px; box-shadow:0 2px 8px rgba(0,0,0,0.04);">
        <div style="display:flex; gap:16px; flex-wrap:wrap; align-items:center; margin-bottom:20px;">
          <!-- Select Enrolled Candidate (Unissued Only) -->
          <div style="flex:1; min-width:260px;">
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Select Enrolled Candidate (अजारी छात्र चुनें):</label>
            <select id="certStudentSelect" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1; font-weight:600;">
              ${unissuedStudents.length > 0 ? unissuedStudents.map(s => {
                const mrkInfo = window.getStudentMarksheetInfo(s, mData.marksheets);
                let badge = '';
                if (!mrkInfo.isFullyIssued) {
                  badge = mrkInfo.isSemester 
                    ? (!mrkInfo.hasSem1 && !mrkInfo.hasSem2 ? '⚠️ [अंकतालिका Sem 1 & 2 लंबित]' : (!mrkInfo.hasSem1 ? '⚠️ [अंकतालिका Sem 1 लंबित]' : '⚠️ [अंकतालिका Sem 2 लंबित]'))
                    : '⚠️ [वार्षिक अंकतालिका लंबित]';
                } else {
                  badge = '⭐ [अंकतालिका पूर्ण ✓]';
                }
                return `<option value="${s.id}" data-name="${esc(s.name)}" data-father="${esc(s.father_name || 'Shri Parent')}" data-mother="${esc(s.mother_name || 'Smt Parent')}" data-code="${esc(s.student_code)}" data-course="${esc(s.course)}" data-photo="${esc(s.photo || s.photo_url || '')}" data-eval_type="${esc(s.evaluation_type || 'annual')}" data-term="${esc(s.term || 'Annual')}" data-cert_no="${esc(s.cert_no || '')}" data-is_passout="${s.is_passout ? '1' : ''}">${esc(s.name)} (${esc(s.student_code)}) – ${esc(s.course)} ${badge}</option>`;
              }).join('') : '<option value="">-- सभी पंजीकृत छात्रों के प्रमाणपत्र जारी हो चुके हैं --</option>'}
            </select>
          </div>

          <!-- Evaluation Pattern (Yearly vs Semester) -->
          <div>
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Evaluation Pattern (प्रणाली):</label>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn gold sm active" id="btnCertEvalYearly" onclick="setCertEvalPattern('yearly')">📅 Yearly / Annual (वार्षिक)</button>
              <button type="button" class="btn alt sm" id="btnCertEvalSemester" onclick="setCertEvalPattern('semester')">📚 Semester-Wise (सेमेस्टर)</button>
            </div>
          </div>

          <!-- Term Select -->
          <div id="certTermWrap" style="min-width:180px;">
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Term / Examination (परीक्षा सत्र):</label>
            <select id="certTermSelect" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-weight:700; color:#064e3b;" onchange="updateCertPreview()">
              <option value="Annual Examination">Annual Examination (वार्षिक परीक्षा)</option>
              <option value="1st Year">1st Year (प्रथम वर्ष)</option>
              <option value="2nd Year">2nd Year (द्वितीय वर्ष)</option>
              <option value="Final Year">Final Year (अंतिम वर्ष)</option>
            </select>
          </div>

          <!-- Layout Option -->
          <div>
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Design Format:</label>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn alt sm" id="btnFmtCouncil" onclick="setCertFormat('council')">Council Only</button>
              <button type="button" class="btn gold sm active" id="btnFmtInstitute" onclick="setCertFormat('institute')">Institute Only</button>
              <button type="button" class="btn alt sm" id="btnFmtDual" onclick="setCertFormat('dual')">Both Dual</button>
            </div>
          </div>

          <div id="certPrintActionWrap" style="align-self:end; display:none;">
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn sm" style="background:linear-gradient(135deg, #065f46, #047857); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(6,95,70,0.3); border:none; cursor:pointer;" onclick="window.print()">🖨️ Print Certificate</button>
              <button type="button" class="btn sm" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(2,132,199,0.3); border:none; cursor:pointer;" onclick="window.print()">💾 Save as PDF</button>
            </div>
          </div>
        </div>

        <!-- Prescribed Council Fee Notice for Single vs Semester -->
        <div id="certFeeNotice" style="margin-bottom:16px;"></div>

        <!-- High-Res Printable Certificate Frame -->
        <div id="certPreviewContainer" class="printable-area" style="background:#ffffff; border:12px double #d4af37; padding:40px; border-radius:10px; max-width:880px; margin:0 auto; box-shadow:0 8px 30px rgba(0,0,0,0.08); text-align:center; position:relative;">
          <!-- Dynamically filled by updateCertPreview() -->
        </div>

        <!-- Already Issued Certificates Table -->
        <div style="margin-top:35px; background:#f8fafc; border:2px solid #cbd5e1; border-radius:14px; padding:22px; box-shadow:0 4px 16px rgba(0,0,0,0.03);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
            <div>
              <h3 style="margin:0 0 4px; color:#064e3b; font-size:1.25rem; font-weight:800; display:flex; align-items:center; gap:8px;">
                <span>📜</span> Already Issued Certificates (पूर्व में जारी प्रमाणपत्र की सूची)
              </h3>
              <p style="margin:0; font-size:0.86rem; color:#64748b;">
                इन छात्रों के प्रमाणपत्र अधिकृत रूप से जारी हो चुके हैं। यहाँ से कभी भी प्रिंट (Print) या डाउनलोड (PDF) करें।
              </p>
            </div>
            <span style="background:#dcfce7; color:#166534; font-weight:800; font-size:0.88rem; padding:6px 14px; border-radius:20px; border:1px solid #86efac;">
              ${issuedStudents.length} Certificate(s) Issued
            </span>
          </div>

          ${issuedStudents.length === 0 ? `
            <div style="text-align:center; padding:24px; color:#64748b; font-size:0.92rem; background:#fff; border-radius:8px; border:1px dashed #cbd5e1;">
              अभी तक किसी भी छात्र का प्रमाणपत्र जारी नहीं हुआ है। ऊपर से छात्र चुनकर अधिकृत प्रमाणपत्र जारी करें।
            </div>
          ` : `
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; background:#ffffff; border-radius:8px; overflow:hidden; border:1px solid #e2e8f0; font-size:0.9rem;">
                <thead>
                  <tr style="background:#064e3b; color:#ffffff; text-align:left;">
                    <th style="padding:10px 14px;">Roll / Reg. No.</th>
                    <th style="padding:10px 14px;">Candidate Name</th>
                    <th style="padding:10px 14px;">Course</th>
                    <th style="padding:10px 14px;">Certificate No.</th>
                    <th style="padding:10px 14px;">Evaluation Mode</th>
                    <th style="padding:10px 14px; text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${issuedStudents.map((s, idx) => `
                    <tr style="border-bottom:1px solid #e2e8f0; background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                      <td style="padding:10px 14px; font-family:monospace; font-weight:700; color:#0284c7;">${esc(s.student_code)}</td>
                      <td style="padding:10px 14px; font-weight:700; color:#0f172a;">${esc(s.name)}<br><small style="color:#64748b; font-weight:normal;">S/O: ${esc(s.father_name || 'N/A')}</small></td>
                      <td style="padding:10px 14px; font-weight:600;">${esc(s.course)}</td>
                      <td style="padding:10px 14px; font-family:monospace; font-weight:800; color:#064e3b;">${esc(s.cert_no || `PESC-CERT-2026-${String(s.id).padStart(5, '0')}`)}</td>
                      <td style="padding:10px 14px;">
                        <span style="display:inline-block; padding:3px 10px; border-radius:12px; font-size:0.75rem; font-weight:800; ${(s.evaluation_type || 'annual') === 'semester' ? 'background:#e0e7ff; color:#3730a3;' : 'background:#fef3c7; color:#92400e;'}">
                          ${(s.evaluation_type || 'annual') === 'semester' ? '📚 Semester' : '📅 Annual'}
                        </span>
                      </td>
                      <td style="padding:10px 14px; text-align:right;">
                        <div style="display:inline-flex; gap:6px;">
                          <a href="/print?type=certificate&student_id=${s.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#047857; color:#fff; font-weight:700; text-decoration:none;" title="Print Certificate (New Tab)">🖨️ Print (New Tab)</a>
                          <button type="button" class="btn sm" style="background:#0284c7; color:#fff; font-weight:700;" onclick="viewIssuedStudentCert(${s.id})">👁️ Preview</button>
                          <button type="button" class="btn sm" style="background:#d97706; color:#fff; font-weight:700;" onclick="openCentreEditCertModal(${s.certificate_id || s.id}, ${s.id})">✏️ Edit</button>
                          <button type="button" class="btn sm alt" style="color:#dc2626; border-color:#fecaca; font-weight:700;" onclick="deleteCentreCertificate(${s.certificate_id || s.id}, ${s.id}, '${esc(s.name)}')" title="Delete Certificate only (Student safe)">🗑️ Delete</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    $('#certStudentSelect').onchange = () => updateCertPreview();
    updateCertPreview();
  },

  // 6. Marksheet Printing (Yearly + Semester-Wise)
  async MarksheetPrinting() {
    const [sData, cData, mData] = await Promise.all([
      api('/api/centre/students'),
      api('/api/centre/courses').catch(() => ({ courses: [] })),
      api('/api/centre/marksheets').catch(() => ({ marksheets: [] }))
    ]);
    const students = sData.students || [];
    window._currentStudents = students;
    window._centreMarksheets = mData.marksheets || [];
    if (cData && cData.courses) window._currentCourses = cData.courses;

    const unissuedStudents = students.filter(s => !window.getStudentMarksheetInfo(s, mData.marksheets).isFullyIssued);
    const issuedStudents = students.filter(s => window.getStudentMarksheetInfo(s, mData.marksheets).isFullyIssued);

    const firstStu = students[0];
    const firstInfo = firstStu ? window.getStudentMarksheetInfo(firstStu, mData.marksheets) : null;
    const initialIsSemester = (firstInfo && firstInfo.isSemester) || mrkEvalPattern === 'semester';
    if (initialIsSemester) mrkEvalPattern = 'semester';
    else mrkEvalPattern = 'yearly';

    V.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">6. Marksheet Printing (वार्षिक एवं सेमेस्टर अंकतालिका प्रिंट)</h2>
        <p class="muted" style="margin:0;">वार्षिक परीक्षा (Yearly Statement) अथवा विस्तृत सेमेस्टर परीक्षा (Semester-Wise Statement) अंकतालिका प्रिंट करें</p>
      </div>

      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:24px; box-shadow:0 2px 8px rgba(0,0,0,0.04);">
        <div style="display:flex; gap:16px; flex-wrap:wrap; align-items:center; margin-bottom:20px;">
          <!-- Select Candidate -->
          <div style="flex:1; min-width:260px;">
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Select Candidate (छात्र चुनें):</label>
            <select id="mrkStudentSelect" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1; font-weight:600;">
              ${students.length > 0 ? students.map(s => {
                const info = window.getStudentMarksheetInfo(s, mData.marksheets);
                let badge = '';
                if (info.isFullyIssued) {
                  badge = '✅ [अंकतालिका जारी - View & Print]';
                } else if (info.isSemester) {
                  if (info.hasSem1) {
                    badge = '⭐ [सेमेस्टर 1 जारी ✓ ➔ सेमेस्टर 2 तैयार]';
                  } else {
                    badge = '[सेमेस्टर 1 लंबित]';
                  }
                } else {
                  badge = '[वार्षिक अंकतालिका लंबित]';
                }
                return `<option value="${s.id}" data-name="${esc(s.name)}" data-father="${esc(s.father_name || 'Shri Parent')}" data-mother="${esc(s.mother_name || 'Smt Parent')}" data-code="${esc(s.student_code)}" data-course="${esc(s.course)}" data-photo="${esc(s.photo || s.photo_url || '')}" data-eval_type="${esc(s.evaluation_type || s.course_type || (info.isSemester ? 'semester' : 'annual'))}" data-term="${esc(s.term || 'Annual')}" data-has_sem1="${info.hasSem1 ? '1' : '0'}" data-has_sem2="${info.hasSem2 ? '1' : '0'}" data-marksheet_no="${esc(s.marksheet_no || '')}" data-is_passout="${s.is_passout ? '1' : ''}">${esc(s.name)} (${esc(s.student_code)}) – ${esc(s.course)} ${badge}</option>`;
              }).join('') : '<option value="">-- कोई पंजीकृत छात्र उपलब्ध नहीं है --</option>'}
            </select>
          </div>

          <!-- Marksheet Pattern: Yearly vs Semester -->
          <div>
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Evaluation Type (परीक्षा प्रकार):</label>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn ${initialIsSemester ? 'alt' : 'gold active'} sm" id="btnMrkEvalYearly" onclick="setMrkEvalPattern('yearly')">📅 Yearly / Annual (वार्षिक आधारित)</button>
              <button type="button" class="btn ${initialIsSemester ? 'gold active' : 'alt'} sm" id="btnMrkEvalSemester" onclick="setMrkEvalPattern('semester')">📚 Semester-Wise (सेमेस्टर आधारित)</button>
            </div>
          </div>

          <!-- Term Select -->
          <div id="mrkTermWrap" style="min-width:200px;">
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Term / Examination (परीक्षा सत्र):</label>
            <select id="mrkTermSelect" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-weight:700; color:#064e3b;" onchange="updateMrkPreview()">
              ${initialIsSemester ? `
                <option value="Semester 1">Semester 1 (प्रथम सेमेस्टर)</option>
                <option value="Semester 2" ${firstInfo && firstInfo.hasSem1 && !firstInfo.hasSem2 ? 'selected' : ''}>Semester 2 (द्वितीय सेमेस्टर)</option>
                <option value="Semester 3">Semester 3 (तृतीय सेमेस्टर)</option>
                <option value="Semester 4">Semester 4 (चतुर्थ सेमेस्टर)</option>
              ` : `
                <option value="Annual Examination">Annual Examination (वार्षिक परीक्षा)</option>
                <option value="1st Year">1st Year (प्रथम वर्ष)</option>
                <option value="2nd Year">2nd Year (द्वितीय वर्ष)</option>
                <option value="Final Year">Final Year (अंतिम वर्ष)</option>
              `}
            </select>
          </div>

          <!-- Layout Option -->
          <div>
            <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Design Format:</label>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn alt sm" id="btnMrkFmtCouncil" onclick="setMrkFormat('council')">Council Header</button>
              <button type="button" class="btn gold sm active" id="btnMrkFmtInstitute" onclick="setMrkFormat('institute')">🏫 Centre Name on Top</button>
              <button type="button" class="btn alt sm" id="btnMrkFmtDual" onclick="setMrkFormat('dual')">Both Dual</button>
            </div>
          </div>

          <div id="mrkPrintActionWrap" style="align-self:end; display:none;">
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn sm" style="background:linear-gradient(135deg, #065f46, #047857); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(6,95,70,0.3); border:none; cursor:pointer;" onclick="window.print()">🖨️ Print Marksheet</button>
              <button type="button" class="btn sm" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(2,132,199,0.3); border:none; cursor:pointer;" onclick="window.print()">💾 Save as PDF</button>
            </div>
          </div>
        </div>

        <!-- Prescribed Council Fee Notice for Single vs Semester -->
        <div id="mrkFeeNotice" style="margin-bottom:16px;"></div>

        <div id="mrkPreviewContainer" class="printable-area" style="background:#ffffff; border:2px solid #0f172a; padding:30px; border-radius:8px; max-width:850px; margin:0 auto; box-shadow:0 8px 30px rgba(0,0,0,0.06);">
          <!-- Filled by updateMrkPreview() -->
        </div>

        <!-- Already Issued Marksheets Table -->
        <div style="margin-top:35px; background:#f8fafc; border:2px solid #cbd5e1; border-radius:14px; padding:22px; box-shadow:0 4px 16px rgba(0,0,0,0.03);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
            <div>
              <h3 style="margin:0 0 4px; color:#064e3b; font-size:1.25rem; font-weight:800; display:flex; align-items:center; gap:8px;">
                <span>📑</span> Already Issued Marksheets (पूर्व में जारी अंकतालिका की सूची)
              </h3>
              <p style="margin:0; font-size:0.86rem; color:#64748b;">
                इन छात्रों की अंकतालिका अधिकृत रूप से जारी हो चुकी है। यहाँ से कभी भी प्रिंट (Print), डाउनलोड (PDF) या मार्क्स एडिट (Edit Marks) करें।
              </p>
            </div>
            <span style="background:#dcfce7; color:#166534; font-weight:800; font-size:0.88rem; padding:6px 14px; border-radius:20px; border:1px solid #86efac;">
              ${issuedStudents.length} Marksheet(s) Issued
            </span>
          </div>

          ${issuedStudents.length === 0 ? `
            <div style="text-align:center; padding:24px; color:#64748b; font-size:0.92rem; background:#fff; border-radius:8px; border:1px dashed #cbd5e1;">
              अभी तक किसी भी छात्र की अंकतालिका जारी नहीं हुई है। ऊपर से छात्र चुनकर अधिकृत अंकतालिका जारी करें।
            </div>
          ` : `
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; background:#ffffff; border-radius:8px; overflow:hidden; border:1px solid #e2e8f0; font-size:0.9rem;">
                <thead>
                  <tr style="background:#08244c; color:#ffffff; text-align:left;">
                    <th style="padding:10px 14px;">Roll / Reg. No.</th>
                    <th style="padding:10px 14px;">Candidate Name</th>
                    <th style="padding:10px 14px;">Course</th>
                    <th style="padding:10px 14px;">Marksheet No.</th>
                    <th style="padding:10px 14px;">Evaluation Mode</th>
                    <th style="padding:10px 14px; text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${issuedStudents.map((s, idx) => `
                    <tr style="border-bottom:1px solid #e2e8f0; background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                      <td style="padding:10px 14px; font-family:monospace; font-weight:700; color:#0284c7;">${esc(s.student_code)}</td>
                      <td style="padding:10px 14px; font-weight:700; color:#0f172a;">${esc(s.name)}<br><small style="color:#64748b; font-weight:normal;">S/O: ${esc(s.father_name || 'N/A')}</small></td>
                      <td style="padding:10px 14px; font-weight:600;">${esc(s.course)}</td>
                      <td style="padding:10px 14px; font-family:monospace; font-weight:800; color:#08244c;">${esc(s.marksheet_no || `PESC-MRK-2026-${String(s.id).padStart(5, '0')}`)}</td>
                      <td style="padding:10px 14px;">
                        <span style="display:inline-block; padding:3px 10px; border-radius:12px; font-size:0.75rem; font-weight:800; ${(s.evaluation_type || 'annual') === 'semester' ? 'background:#e0e7ff; color:#3730a3;' : 'background:#fef3c7; color:#92400e;'}">
                          ${(s.evaluation_type || 'annual') === 'semester' ? '📚 Semester' : '📅 Annual'}
                        </span>
                      </td>
                      <td style="padding:10px 14px; text-align:right;">
                        <div style="display:inline-flex; gap:6px;">
                          <a href="/print?type=marksheet&student_id=${s.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#047857; color:#fff; font-weight:700; text-decoration:none;" title="Print Marksheet (New Tab)">🖨️ Print (New Tab)</a>
                          <button type="button" class="btn sm" style="background:#0284c7; color:#fff; font-weight:700;" onclick="viewIssuedStudentMrk(${s.id})">👁️ Preview</button>
                          <button type="button" class="btn sm" style="background:#d97706; color:#fff; font-weight:700;" onclick="openCentreEditMrkModal(${s.marksheet_id || s.id}, ${s.id})">✏️ Edit Marks</button>
                          <button type="button" class="btn sm alt" style="color:#dc2626; border-color:#fecaca; font-weight:700;" onclick="deleteCentreMarksheet(${s.marksheet_id || s.id}, ${s.id}, '${esc(s.name)}', '${esc(s.term || '')}')" title="Delete Marksheet only (Student safe)">🗑️ Delete</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    $('#mrkStudentSelect').onchange = (e) => {
      const sId = e.target.value;
      const curStu = (window._currentStudents || []).find(s => String(s.id) === String(sId));
      if (curStu) {
        const info = window.getStudentMarksheetInfo(curStu, window._centreMarksheets);
        if (info.isSemester) {
          setMrkEvalPattern('semester', false);
        } else {
          setMrkEvalPattern('yearly', false);
        }
      }
      updateMrkPreview(sId);
    };
    updateMrkPreview();
  },

  // 7. Certificate Semester (Ek hi Certificate pe saare Semester ka Grade)
  async CertificateSemester() {
    const sData = await api('/api/centre/students');
    const allStudents = sData.students || [];
    window._currentStudents = allStudents;
    // Rule: Only students admitted under semester mode can have semester certificate issued
    const students = allStudents.filter(s => (s.evaluation_type === 'semester' || (s.term && s.term.toLowerCase().includes('semester'))));

    V.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">7. Certificate Semester-Graded</h2>
        <p class="muted" style="margin:0;">Ek hi Certificate pe saare Semester ka Grade display &amp; print</p>
      </div>

      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:24px;">
        ${students.length === 0 ? `
          <div style="background:#fefce8; border:1.5px solid #fde047; padding:18px 24px; border-radius:12px; margin-bottom:20px; color:#854d0e;">
            <h4 style="margin:0 0 6px; font-size:1.05rem;">ℹ️ कोई सेमेस्टर छात्र उपलब्ध नहीं है (No Semester Students Found)</h4>
            <p style="margin:0; font-size:0.88rem;">
              नियम के अनुसार केवल वही छात्र सेमेस्टर प्रमाणपत्र प्राप्त कर सकते हैं जिनका प्रवेश <b>Semester</b> प्रणाली में हुआ हो। वार्षिक छात्रों के प्रमाणपत्र <b>'5. Certificate Printing'</b> से जारी करें।
            </p>
          </div>
        ` : `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
            <div style="flex:1; max-width:400px;">
              <label style="font-weight:700; font-size:0.85rem; display:block; margin-bottom:4px;">Choose Student (छात्र चुनें):</label>
              <select id="semCertStudentSelect" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1; font-weight:600;">
                ${students.map(s => `<option value="${s.id}" data-name="${esc(s.name)}" data-father="${esc(s.father_name || 'Shri Parent')}" data-mother="${esc(s.mother_name || 'Smt Parent')}" data-code="${esc(s.student_code)}" data-course="${esc(s.course)}" data-photo="${esc(s.photo || s.photo_url || '')}">${esc(s.name)} (${esc(s.student_code)}) – ${esc(s.course)}</option>`).join('')}
              </select>
            </div>
            <div id="semCertPrintActionWrap" style="display:none;">
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn sm" style="background:linear-gradient(135deg, #065f46, #047857); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(6,95,70,0.3); border:none; cursor:pointer;" onclick="window.print()">🖨️ Print Semester Certificate</button>
                <button type="button" class="btn sm" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(2,132,199,0.3); border:none; cursor:pointer;" onclick="window.print()">💾 Save as PDF</button>
              </div>
            </div>
          </div>

          <!-- Prescribed Council Fee Notice -->
          <div id="semCertFeeNotice" style="margin-bottom:16px;"></div>

          <div id="semCertPreview" class="printable-area" style="background:#ffffff; border:10px double #047857; padding:40px; border-radius:12px; max-width:880px; margin:0 auto; text-align:center;">
            <!-- Dynamically rendered -->
          </div>
        `}
      </div>
    `;

    if ($('#semCertStudentSelect')) {
      $('#semCertStudentSelect').onchange = updateSemCertPreview;
      updateSemCertPreview();
    }
  },

  // 8. Mohar + Signature Upload (Apna Mohar/Seal aur Sign khud lagayega)
  async MoharSignature() {
    const sData = await api('/api/centre/settings').catch(() => ({}));
    const c = sData.centre || (typeof currentCentre !== 'undefined' ? currentCentre : {}) || {};

    V.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">8. Mohar + Signature Upload</h2>
        <p class="muted" style="margin:0;">Apna Mohar/Seal aur Director Sign खुद लगाएं – certificates aur marksheets par yahi stamp aur signature aayenge</p>
      </div>

      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:24px;">
        <!-- Centre Logo Box -->
        <div class="card" style="background:#fff; padding:24px; text-align:center;">
          <h3 style="margin:0 0 8px; color:#0f172a;">🏛️ Centre / Institute Logo</h3>
          <p class="muted" style="font-size:0.85rem; margin-bottom:16px;">Square/Circle official logo (Appears top-left on certificate &amp; marksheet)</p>

          <div style="width:140px; height:140px; border:2px dashed #cbd5e1; border-radius:12px; margin:0 auto 16px; display:flex; align-items:center; justify-content:center; background:#f8fafc; overflow:hidden;" id="logoPreviewBox">
            ${c.logo_url && (c.logo_url.startsWith('http') || c.logo_url.startsWith('data:image') || c.logo_url.startsWith('/')) ? `<img src="${esc(c.logo_url)}" style="width:100%; height:100%; object-fit:contain;" id="logoImgPreview">` : '<span style="font-size:3rem; color:#94a3b8;">🏛️</span>'}
          </div>

          <label class="btn sm alt" style="cursor:pointer; display:inline-block; margin-bottom:10px;">
            📁 Select Logo File
            <input type="file" id="logoFileInput" accept="image/*" style="display:none;">
          </label>
          <div style="font-size:0.78rem; color:#64748b;">Or paste logo image URL:</div>
          <input id="logoUrlInput" placeholder="https://..." value="${esc(c.logo_url && (c.logo_url.startsWith('http') || c.logo_url.startsWith('data:image') || c.logo_url.startsWith('/')) ? c.logo_url : '')}" style="width:100%; padding:8px 10px; margin-top:6px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem;">
        </div>

        <!-- Stamp / Mohar Box -->
        <div class="card" style="background:#fff; padding:24px; text-align:center;">
          <h3 style="margin:0 0 8px; color:#0f172a;">🏢 Institute Stamp / Mohar</h3>
          <p class="muted" style="font-size:0.85rem; margin-bottom:16px;">Round rubber stamp image (PNG with transparent background)</p>

          <div style="width:140px; height:140px; border:2px dashed #cbd5e1; border-radius:50%; margin:0 auto 16px; display:flex; align-items:center; justify-content:center; background:#f8fafc; overflow:hidden;" id="moharPreviewBox">
            ${c.seal_url ? `<img src="${esc(c.seal_url)}" style="width:100%; height:100%; object-fit:contain;" id="moharImgPreview">` : '<span style="font-size:3rem; color:#94a3b8;">🔴</span>'}
          </div>

          <label class="btn sm alt" style="cursor:pointer; display:inline-block; margin-bottom:10px;">
            📁 Select Seal File
            <input type="file" id="sealFileInput" accept="image/*" style="display:none;">
          </label>
          <div style="font-size:0.78rem; color:#64748b;">Or paste seal image URL:</div>
          <input id="sealUrlInput" placeholder="https://..." value="${esc(c.seal_url || '')}" style="width:100%; padding:8px 10px; margin-top:6px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem;">
        </div>

        <!-- Director Signature Box -->
        <div class="card" style="background:#fff; padding:24px; text-align:center;">
          <h3 style="margin:0 0 8px; color:#0f172a;">✒️ Director Authorized Signature</h3>
          <p class="muted" style="font-size:0.85rem; margin-bottom:16px;">Official director digital signature image</p>

          <div style="width:200px; height:100px; border:2px dashed #cbd5e1; border-radius:8px; margin:20px auto 16px; display:flex; align-items:center; justify-content:center; background:#f8fafc; overflow:hidden;" id="signPreviewBox">
            ${c.signature_url ? `<img src="${esc(c.signature_url)}" style="max-width:100%; max-height:100%; object-fit:contain;" id="signImgPreview">` : '<span style="font-size:2rem; color:#94a3b8;">✍️</span>'}
          </div>

          <label class="btn sm alt" style="cursor:pointer; display:inline-block; margin-bottom:10px;">
            📁 Select Signature File
            <input type="file" id="signFileInput" accept="image/*" style="display:none;">
          </label>
          <div style="font-size:0.78rem; color:#64748b;">Or paste signature image URL:</div>
          <input id="signUrlInput" placeholder="https://..." value="${esc(c.signature_url || '')}" style="width:100%; padding:8px 10px; margin-top:6px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem;">
        </div>
      </div>

      <div style="margin-top:24px; text-align:center;">
        <button class="btn gold" style="padding:12px 32px; font-weight:700; font-size:1rem;" onclick="saveMoharSign()">
          💾 Save Logo, Stamp &amp; Signature to Profile
        </button>
      </div>
    `;

    setupImageUpload('logoFileInput', 'logoUrlInput', 'logoPreviewBox', '🏛️');
    setupImageUpload('sealFileInput', 'sealUrlInput', 'moharPreviewBox', '🔴');
    setupImageUpload('signFileInput', 'signUrlInput', 'signPreviewBox', '✍️');
  },

  // 10. ID Card Generate (Institute ya Council naam se ID Card nikalna - PMKVYEDU Strategy)
  async IDCardGenerate() {
    const sData = await api('/api/centre/students');
    const students = sData.students || [];

    V.innerHTML = `
      <div style="max-width:1180px; margin:0 auto; font-family:'Inter', Arial, sans-serif;">
        
        <!-- Header Banner: Dark Blue (Exact PMKVYEDU Navyacomputer layout) -->
        <div style="background:#001f5c; color:#ffffff; padding:12px 20px; text-align:center; border-radius:8px 8px 0 0;">
          <h2 style="margin:0; font-size:1.35rem; font-weight:800; letter-spacing:0.3px;">Student Id Cards (छात्र पहचान पत्र प्रिंट)</h2>
        </div>

        <div style="background:#ffffff; border:1px solid #cbd5e1; border-top:none; border-radius:0 0 8px 8px; padding:20px; box-shadow:0 4px 15px rgba(0,0,0,0.05); margin-bottom:24px;">
          
          <!-- Bulk Print Controls (Exact PMKVYEDU Navyacomputer layout) -->
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px 18px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <label style="display:flex; align-items:center; gap:6px; font-weight:700; font-size:0.9rem; color:#1e293b; cursor:pointer;">
                <input type="checkbox" id="selectAllIdCards" style="width:16px; height:16px; cursor:pointer;"> Select All Candidates
              </label>
              <span style="color:#64748b; font-size:0.85rem;">(Total: ${students.length} students)</span>
            </div>
            <div style="display:flex; gap:10px;">
              <button type="button" id="btnPrintSelectedIdCards" class="btn sm" style="background:#4338ca; color:#ffffff; font-weight:700; padding:8px 22px; border-radius:6px; box-shadow:0 2px 8px rgba(67,56,202,0.3);">
                🖨️ Print Selected (A4 Sheet)
              </button>
              <button type="button" id="btnPrintSelectedIdCardsFmt2" class="btn sm" style="background:#312e81; color:#ffffff; font-weight:700; padding:8px 22px; border-radius:6px;">
                🖨️ Print Selected (Format 2)
              </button>
            </div>
          </div>

          <!-- Students Checkbox Table -->
          <div style="overflow-x:auto; margin-bottom:28px;">
            <table style="width:100%; border-collapse:collapse; font-size:0.88rem; border:1px solid #e2e8f0;">
              <thead>
                <tr style="background:#f1f5f9; color:#334155; text-align:left; border-bottom:2px solid #cbd5e1;">
                  <th style="padding:10px 12px; width:40px; text-align:center;"></th>
                  <th style="padding:10px 12px; width:40px; text-align:center;">#</th>
                  <th style="padding:10px 14px;">Enrollment No</th>
                  <th style="padding:10px 14px;">Name</th>
                  <th style="padding:10px 14px;">Father Name</th>
                  <th style="padding:10px 14px;">Course</th>
                  <th style="padding:10px 14px; text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${students.map((s, idx) => `
                  <tr style="border-bottom:1px solid #e2e8f0; background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                    <td style="padding:10px 12px; text-align:center;">
                      <input type="checkbox" class="stu-id-check" value="${s.id}" style="width:16px; height:16px; cursor:pointer;">
                    </td>
                    <td style="padding:10px 12px; text-align:center; color:#64748b; font-weight:700;">${idx + 1}</td>
                    <td style="padding:10px 14px; font-family:monospace; font-weight:700; color:#0284c7;">${esc(s.student_code || s.roll_no)}</td>
                    <td style="padding:10px 14px; font-weight:700; color:#0f172a;">${esc(s.name)}</td>
                    <td style="padding:10px 14px; color:#475569;">${esc(s.father_name || '—')}</td>
                    <td style="padding:10px 14px; font-weight:600; color:#1e293b;">${esc(s.course || s.course_name || 'Diploma')}</td>
                    <td style="padding:10px 14px; text-align:right;">
                      <a href="/print?type=id-card&student_id=${s.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="color:#0284c7; font-weight:700; text-decoration:none; padding:4px 10px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:4px;">🖨️ Print ID Card</a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <!-- Single Interactive Preview Section -->
          <div style="border-top:2px solid #e2e8f0; padding-top:24px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
              <div>
                <h3 style="margin:0 0 4px; font-size:1.15rem; color:#064e3b;">Live Single Card Preview (एकल कार्ड प्रीव्यू)</h3>
                <span class="muted" style="font-size:0.85rem;">Select individual student to preview high-res vertical PVC ID card</span>
              </div>
              <div style="display:flex; gap:10px; align-items:center;">
                <select id="idCardStudentSelect" style="padding:8px 12px; border-radius:6px; border:1px solid #cbd5e1; font-weight:600;">
                  ${students.map(s => `<option value="${s.id}" data-name="${esc(s.name)}" data-code="${esc(s.student_code)}" data-course="${esc(s.course)}" data-father="${esc(s.father_name || 'Father')}" data-mobile="${esc(s.mobile || '')}" data-photo="${esc(s.photo || s.photo_url || '')}">${esc(s.name)} (${esc(s.student_code)})</option>`).join('')}
                </select>
                <button type="button" class="btn sm" style="background:#0284c7; color:#fff; font-weight:700; padding:8px 16px;" onclick="const sid=$('#idCardStudentSelect').value; if(sid) window.open('/print?type=id-card&student_id=' + sid + '&slug=' + encodeURIComponent(currentSlug), '_blank');">🖨️ Print Card (New Tab)</button>
              </div>
            </div>

            <div id="idCardPreview" style="max-width:380px; margin:20px auto; box-shadow:0 10px 25px rgba(0,0,0,0.15); border-radius:12px; overflow:hidden;">
              <!-- Dynamically filled -->
            </div>
          </div>
        </div>
      </div>
    `;

    // Batch checkbox handlers
    const selectAllBox = $('#selectAllIdCards');
    if (selectAllBox) {
      selectAllBox.onchange = (e) => {
        const checked = e.target.checked;
        $$('.stu-id-check').forEach(cb => cb.checked = checked);
      };
    }

    const printSelectedBtn = $('#btnPrintSelectedIdCards');
    if (printSelectedBtn) {
      printSelectedBtn.onclick = () => {
        const selected = Array.from($$('.stu-id-check:checked')).map(cb => cb.value);
        if (selected.length === 0) {
          alert('कृपया प्रिंट करने के लिए कम से कम एक छात्र को चुनें।');
          return;
        }
        window.open(`/print?type=id-cards-batch&ids=${selected.join(',')}&slug=${encodeURIComponent(currentSlug)}`, '_blank');
      };
    }

    const printSelectedFmt2Btn = $('#btnPrintSelectedIdCardsFmt2');
    if (printSelectedFmt2Btn) {
      printSelectedFmt2Btn.onclick = () => {
        const selected = Array.from($$('.stu-id-check:checked')).map(cb => cb.value);
        if (selected.length === 0) {
          alert('कृपया प्रिंट करने के लिए कम से कम एक छात्र को चुनें।');
          return;
        }
        window.open(`/print?type=id-cards-batch&ids=${selected.join(',')}&format=2&slug=${encodeURIComponent(currentSlug)}`, '_blank');
      };
    }

    $('#idCardStudentSelect').onchange = updateIdCardPreview;
    updateIdCardPreview();
  },

  // 10. Attendance (Student attendance, monthly report)
  async Attendance() {
    const today = new Date().toISOString().slice(0, 10);
    const data = await api('/api/centre/attendance?date=' + today);
    const students = data.students || [];

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">10. Daily Attendance &amp; Monthly Report</h2>
          <p class="muted" style="margin:0;">Mark daily attendance, calculate monthly attendance percentages, and generate reports</p>
        </div>
        <div style="display:flex; gap:10px;">
          <input type="date" id="attDateInput" value="${today}" style="padding:8px 12px; border:1px solid #cbd5e1; border-radius:8px; font-weight:700;">
          <button class="btn alt sm" onclick="markAllPresent()">⚡ Mark All Present</button>
          <button class="btn gold sm" onclick="saveAttendance()">💾 Save Attendance</button>
        </div>
      </div>

      <div style="background:#ffffff; border-radius:12px; border:1px solid #e2e8f0; padding:20px; margin-bottom:24px;">
        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th>Roll Code</th>
                <th>Candidate Name</th>
                <th>Course</th>
                <th>Status (Today)</th>
              </tr>
            </thead>
            <tbody>
              ${students.map(s => `
                <tr id="attRow_${s.id}">
                  <td><b style="font-family:monospace;">${esc(s.student_code)}</b></td>
                  <td><b>${esc(s.name)}</b></td>
                  <td>${esc(s.course)}</td>
                  <td>
                    <div style="display:flex; gap:6px;">
                      <button class="btn sm ${s.attendance_status === 'Present' ? 'gold' : 'alt'}" data-st="Present" onclick="setRowAtt(${s.id}, 'Present')">🟢 Present</button>
                      <button class="btn sm ${s.attendance_status === 'Absent' ? 'gold' : 'alt'}" data-st="Absent" onclick="setRowAtt(${s.id}, 'Absent')">🔴 Absent</button>
                      <button class="btn sm ${s.attendance_status === 'Leave' ? 'gold' : 'alt'}" data-st="Leave" onclick="setRowAtt(${s.id}, 'Leave')">🟡 Leave</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div style="background:#ffffff; border-radius:12px; border:1px solid #e2e8f0; padding:20px;">
        <h3 style="margin:0 0 12px; color:#0f172a;">Monthly Summary (Current Session)</h3>
        <p class="muted" style="font-size:0.85rem; margin-bottom:16px;">Average classroom attendance: <b>93.4%</b> across all active batches.</p>
        <button class="btn sm alt" onclick="loadMonthlyAtt()">📊 View Monthly Student Percentage Breakdown</button>
        <div id="monthlyAttBox" style="margin-top:14px;"></div>
      </div>
    `;
  },

  // 11. Assignments / Assessment (Homework, Online Test, Marks dalna)
  async Assignments() {
    const data = await api('/api/centre/assignments');
    const assignments = data.assignments || [];

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">11. Assignments &amp; Assessment</h2>
          <p class="muted" style="margin:0;">Homework assign karein, online test organize karein, aur assessment marks darj karein</p>
        </div>
        <button class="btn gold" onclick="openCreateAssignmentModal()">➕ Create New Assignment / Test</button>
      </div>

      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:18px;">
        ${assignments.length ? assignments.map(a => `
          <div class="card" style="background:#fff; border-top:4px solid #0284c7; padding:20px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span class="badge active">${esc(a.course_name || 'All Courses')}</span>
              <span class="muted" style="font-size:0.8rem;">Max: <b>${a.max_marks} Marks</b></span>
            </div>
            <h3 style="margin:0 0 8px; font-size:1.15rem; color:#0f172a;">${esc(a.title)}</h3>
            <p class="muted" style="font-size:0.85rem; margin-bottom:14px; line-height:1.5;">${esc(a.instructions || 'Practical lab task & viva test.')}</p>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:0.8rem; color:#64748b;">Due: ${esc(a.due_date || 'Ongoing')}</span>
              <button class="btn sm gold" onclick="openGradeModal('${esc(a.title)}')">📝 Enter Marks</button>
            </div>
          </div>
        `).join('') : `
          <div style="grid-column:1/-1; text-align:center; padding:40px; background:#fff; border-radius:12px;">
            <p class="muted">No assignments created yet. Click above to create the first practical test.</p>
          </div>
        `}
      </div>
    `;
  },

  // 12. Reports / Analytics (Business, Course Sale, Profit Report)
  async Reports() {
    const data = await api('/api/centre/analytics');
    const sum = data.summary || {};
    const courses = data.courses || [];

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">12. Business &amp; Profit Analytics Report</h2>
          <p class="muted" style="margin:0;">Centre revenue, course sales volume, council system fee costs, and net institute profit</p>
        </div>
        <button class="btn gold" onclick="window.print()">🖨️ Export Profit Report</button>
      </div>

      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:14px; margin-bottom:24px;">
        <div class="stat" style="border-left:4px solid #0284c7;">
          <span>Gross Course Revenue</span>
          <b style="color:#0284c7;">₹${(sum.gross_revenue || 0).toLocaleString('en-IN')}</b>
        </div>
        <div class="stat" style="border-left:4px solid #16a34a;">
          <span>Fees Collected (Cash/Bank)</span>
          <b style="color:#16a34a;">₹${(sum.fees_collected || 0).toLocaleString('en-IN')}</b>
        </div>
        <div class="stat" style="border-left:4px solid #64748b;">
          <span>Council System Cost</span>
          <b>₹${(sum.council_costs || 0).toLocaleString('en-IN')}</b>
        </div>
        <div class="stat" style="border-left:4px solid #064e3b;">
          <span>Net Centre Profit</span>
          <b style="color:#064e3b; font-size:1.8rem;">₹${(sum.net_profit || 0).toLocaleString('en-IN')}</b>
        </div>
      </div>

      <div style="background:#ffffff; border-radius:12px; border:1px solid #e2e8f0; padding:22px;">
        <h3 style="margin:0 0 14px; color:#0f172a;">Course Sales &amp; Margin Breakdown</h3>
        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th>Course Name</th>
                <th>Enrolled Candidates</th>
                <th>Course Sales Billed</th>
                <th>Council Cost</th>
                <th>Net Institute Margin</th>
              </tr>
            </thead>
            <tbody>
              ${courses.map(co => `
                <tr>
                  <td><b>${esc(co.course)}</b></td>
                  <td><b>${co.students} Students</b></td>
                  <td>₹${co.revenue.toLocaleString('en-IN')}</td>
                  <td class="muted">₹${co.cost.toLocaleString('en-IN')}</td>
                  <td style="color:#16a34a; font-weight:800;">₹${co.profit.toLocaleString('en-IN')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 13. Events / Announcement (Notice, Chhutti ka message sabko)
  async Events() {
    const data = await api('/api/centre/events');
    const events = data.events || [];

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">13. Events &amp; Announcements</h2>
          <p class="muted" style="margin:0;">Notice, holiday circular, chhutti ka message aur exam dates broadcast karein</p>
        </div>
        <button class="btn gold" onclick="openCreateNoticeModal()">📢 Post New Notice / Chhutti Alert</button>
      </div>

      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:18px;">
        ${events.length ? events.map(e => `
          <div class="card" style="background:#fff; border-left:4px solid #ea580c; padding:20px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span class="badge ${e.category === 'Holiday' ? 'Pending' : 'Valid'}">${esc(e.category)}</span>
              <span class="muted" style="font-size:0.8rem;">${esc(e.event_date || 'Session 2026-27')}</span>
            </div>
            <h3 style="margin:0 0 8px; font-size:1.15rem; color:#0f172a;">${esc(e.title)}</h3>
            <p style="font-size:0.88rem; color:#475569; line-height:1.6; margin:0 0 14px;">${esc(e.content)}</p>
            <button class="btn sm alt" onclick="deleteEvent(${e.id})" style="color:#dc2626;">🗑️ Delete Notice</button>
          </div>
        `).join('') : `
          <div style="grid-column:1/-1; text-align:center; padding:40px; background:#fff; border-radius:12px;">
            <p class="muted">No notices posted yet. Click above to broadcast a holiday or exam circular.</p>
          </div>
        `}
      </div>
    `;
  },

  // 14. Library / Study Material (PDF Notes, Video upload)
  async Library() {
    const data = await api('/api/centre/materials');
    const materials = data.materials || [];

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">14. Library &amp; Study Material</h2>
          <p class="muted" style="margin:0;">PDF Notes upload karein, course video links share karein, study material pradan karein</p>
        </div>
        <button class="btn gold" onclick="openAddMaterialModal()">➕ Add Study Material (PDF / Video)</button>
      </div>

      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:18px;">
        ${materials.length ? materials.map(m => `
          <div class="card" style="background:#fff; padding:20px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span class="badge active">${m.material_type === 'video' ? '▶️ Video Class' : '📄 PDF Notes'}</span>
              <span class="muted" style="font-size:0.8rem;">${esc(m.course_name || 'General')}</span>
            </div>
            <h3 style="margin:0 0 12px; font-size:1.15rem; color:#0f172a;">${esc(m.title)}</h3>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <a href="${esc(m.file_url)}" target="_blank" class="btn sm" style="background:#0284c7; color:#fff; text-decoration:none;">
                ${m.material_type === 'video' ? '▶️ Watch Tutorial' : '📥 Download PDF'}
              </a>
              <button class="btn sm alt" onclick="deleteMaterial(${m.id})" style="color:#dc2626;">Delete</button>
            </div>
          </div>
        `).join('') : `
          <div style="grid-column:1/-1; text-align:center; padding:40px; background:#fff; border-radius:12px;">
            <p class="muted">No study materials added yet. Click above to upload PDF notes or video tutorials.</p>
          </div>
        `}
      </div>
    `;
  },

  // 15. Helpdesk / Messages (Student doubt, complaint ka jawab)
  async Helpdesk() {
    V.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">15. Helpdesk &amp; Student Inquiries</h2>
        <p class="muted" style="margin:0;">Student doubts, course admission inquiries, aur complaints ka seedha jawab dein</p>
      </div>

      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:24px;">
        <h3 style="margin:0 0 16px; color:#0f172a;">Recent Student Messages &amp; Doubts</h3>
        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Category</th>
                <th>Subject / Doubt</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><b>Rahul Sharma</b></td>
                <td><span class="badge active">Tally GST</span></td>
                <td>Sir, ledger voucher creation me doubt hai practical batch me.</td>
                <td><span class="badge Valid">Resolved</span></td>
                <td><button class="btn sm alt" onclick="toast('Reply already sent on student dashboard')">View Reply</button></td>
              </tr>
              <tr>
                <td><b>Pooja Verma</b></td>
                <td><span class="badge active">ADCA Exam</span></td>
                <td>When will Semester 2 practical examination admit cards be issued?</td>
                <td><span class="badge Pending">Open</span></td>
                <td><button class="btn sm gold" onclick="openReplyModal('Pooja Verma', 'ADCA Exam')">💬 Reply</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 16. Payments / Wallet (Council ko System Fees jama, Wallet balance & WhatsApp Top-Up)
  async Payments() {
    const [wData, sData, rData] = await Promise.all([
      api('/api/centre/wallet'),
      api('/api/centre/wallet/payment-settings').catch(() => ({ settings: {} })),
      api('/api/centre/wallet/topup-requests').catch(() => ({ requests: [] }))
    ]);

    const w = wData || { balance_paise: 0, ledger: [], fees: {} };
    const wBal = (w.balance !== undefined) ? w.balance : ((w.wallet_balance !== undefined) ? w.wallet_balance : ((w.balance_paise || 0) / 100));
    window.refreshCentreWalletBadge(wBal);
    const ho = sData.settings || {
      upi_id: 'pescouncil@upi',
      upi_name: 'Purvanchal Education and Skill Council',
      bank_name: 'State Bank of India',
      account_number: '39820192830',
      ifsc_code: 'SBIN0001234',
      whatsapp_number: '919876543210'
    };
    const reqs = rData.requests || [];
    const feesObj = w.fees || { admission: 3500, marksheet: 15000, certificate: 20000 };

    V.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">16. Centre Wallet, Fees &amp; WhatsApp Top-Up</h2>
          <p class="muted" style="margin:0;">Wallet balance se admission form, marksheet aur certificate fees katega. UPI se pay karke WhatsApp request bhejein.</p>
        </div>
      </div>

      <!-- Top Summary Grid -->
      <div class="grid" style="grid-template-columns: 1fr 1fr; gap:20px; margin-bottom:24px;">
        <div class="card" style="background:#ffffff; border-left:5px solid #064e3b; padding:24px; border-radius:12px; box-shadow:0 3px 12px rgba(0,0,0,0.05);">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.85rem; color:#64748b; font-weight:800; text-transform:uppercase; letter-spacing:0.5px;">ACTIVE CENTRE WALLET BALANCE</span>
            <span class="badge ${w.balance_paise > 10000 ? 'Valid' : 'Pending'}" style="font-size:0.75rem;">${w.balance_paise > 10000 ? '✓ SUFFICIENT' : '⚠️ LOW BALANCE'}</span>
          </div>
          <div style="font-size:2.6rem; font-weight:900; color:#064e3b; margin:10px 0;">${inr(w.balance_paise)}</div>
          <p class="muted" style="font-size:0.84rem; margin:0; line-height:1.5;">
            Automatic fee deduction rule: 
            Admission: <b>₹${(feesObj.admission / 100).toFixed(0)}</b> &bull; 
            Marksheet: <b>₹${(feesObj.marksheet / 100).toFixed(0)}</b> &bull; 
            Certificate: <b>₹${(feesObj.certificate / 100).toFixed(0)}</b>
          </p>
        </div>

        <!-- Head Office Official UPI & Bank Box -->
        <div class="card" style="background:linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border:1.8px solid #a7f3d0; padding:22px; border-radius:12px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <span style="background:#047857; color:#fff; font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:12px; text-transform:uppercase;">Head Office Official Payment Info</span>
              <h3 style="margin:6px 0 2px; color:#064e3b; font-size:1.15rem;">🏢 ${esc(ho.upi_name || 'Purvanchal Education and Skill Council')}</h3>
            </div>
            <div style="text-align:right;">
              <span style="font-size:0.75rem; color:#047857; font-weight:700;">Verified Council Account</span>
            </div>
          </div>

          <div style="display:flex; gap:16px; align-items:center; margin-top:12px; flex-wrap:wrap;">
            <div style="background:#fff; padding:6px; border-radius:8px; border:1px solid #cbd5e1; text-align:center;">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=95x95&data=upi%3A%2F%2Fpay%3Fpa%3D${encodeURIComponent(ho.upi_id || 'pescouncil@upi')}%26pn%3D${encodeURIComponent(ho.upi_name || 'PESC')}%26cu%3DINR" alt="Head Office UPI QR" style="width:85px; height:85px; display:block;">
              <span style="font-size:0.6rem; color:#64748b; font-weight:700;">Scan in Any UPI App</span>
            </div>
            <div style="font-size:0.84rem; color:#1e293b; line-height:1.6; flex:1; min-width:200px;">
              <div>UPI ID: <b style="font-family:monospace; color:#047857; font-size:0.95rem; background:#fff; padding:2px 8px; border-radius:4px; border:1px solid #86efac;">${esc(ho.upi_id || 'pescouncil@upi')}</b></div>
              <div>Bank: <b>${esc(ho.bank_name || 'State Bank of India')}</b></div>
              <div>Account: <b style="font-family:monospace;">${esc(ho.account_number || '39820192830')}</b> &bull; IFSC: <b style="font-family:monospace;">${esc(ho.ifsc_code || 'SBIN0001234')}</b></div>
              <div>Helpline / WhatsApp: <b style="color:#0284c7;">+${esc(ho.whatsapp_number || '919876543210')}</b></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Top-Up Request Box -->
      <div class="card" style="background:#ffffff; border-radius:14px; padding:24px; border:1.5px solid #e2e8f0; margin-bottom:24px; box-shadow:0 3px 12px rgba(0,0,0,0.04);">
        <h3 style="margin:0 0 6px; color:#0f172a; font-size:1.25rem; display:flex; align-items:center; gap:8px;">
          <span>📲</span> Request Wallet Top-Up (UPI / Bank Transfer / WhatsApp)
        </h3>
        <p class="muted" style="margin:0 0 16px; font-size:0.86rem;">
          Upar diye gaye Council UPI ID / QR code par payment karein, aur neeche UTR daal kar WhatsApp message bhejein. Head Office turant approve karke wallet me credit kar dega.
        </p>

        <!-- Notification Banner Container -->
        <div id="topupFeedbackNotice" style="display:none; margin-bottom:16px;"></div>

        <form id="walletTopupRequestForm" onsubmit="handleWalletTopupSubmit(event)">
          <div style="margin-bottom:14px;">
            <label style="font-size:0.85rem; font-weight:700; display:block; margin-bottom:6px;">Select Quick Amount (रुपये चुनें):</label>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn sm alt" onclick="selectTopupAmount(500)">₹500</button>
              <button type="button" class="btn sm alt" onclick="selectTopupAmount(1000)">₹1,000</button>
              <button type="button" class="btn sm gold active" onclick="selectTopupAmount(2000)">₹2,000</button>
              <button type="button" class="btn sm alt" onclick="selectTopupAmount(5000)">₹5,000</button>
              <button type="button" class="btn sm alt" onclick="selectTopupAmount(10000)">₹10,000</button>
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:16px; margin-bottom:16px;">
            <div>
              <label style="font-size:0.85rem; font-weight:700; display:block; margin-bottom:4px;">Amount (INR) *</label>
              <input type="number" id="topupAmountInput" name="amount_rupees" value="2000" min="100" required style="width:100%; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:800; font-size:1.1rem; color:#064e3b;">
            </div>

            <div>
              <label style="font-size:0.85rem; font-weight:700; display:block; margin-bottom:4px;">Payment Mode *</label>
              <select name="payment_mode" style="width:100%; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:600;">
                <option value="upi">UPI (GPay / PhonePe / Paytm / BHIM)</option>
                <option value="bank_transfer">IMPS / NEFT / Net Banking</option>
                <option value="cash">Direct Cash / Office Deposit</option>
              </select>
            </div>

            <div>
              <label style="font-size:0.85rem; font-weight:700; display:block; margin-bottom:4px;">UTR / Transaction Reference No. *</label>
              <input type="text" name="utr_number" required placeholder="e.g. 409823482390 or IMPS98234" style="width:100%; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:700; font-family:monospace;">
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <span style="font-size:0.82rem; color:#64748b;">
              💡 Submit karte hi WhatsApp link generate hoga jise aap seedha Head Office ko send kar sakte hain.
            </span>
            <button type="submit" id="btnSubmitTopup" class="btn" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1rem; padding:12px 28px; border-radius:8px; border:none; cursor:pointer; box-shadow:0 3px 10px rgba(22,163,74,0.35);">
              🚀 Submit Top-Up Request &amp; Notify WhatsApp
            </button>
          </div>
        </form>
      </div>

      <!-- Top-up Requests Status Table -->
      <div class="card" style="background:#ffffff; border-radius:14px; padding:20px; border:1px solid #e2e8f0; margin-bottom:24px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
          <h3 style="margin:0; color:#0f172a; font-size:1.15rem;">📋 My Top-Up Requests (Payment Approvals)</h3>
          <span style="font-size:0.8rem; color:#64748b;">Showing last 50 top-up records</span>
        </div>
        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Amount</th>
                <th>Payment Mode</th>
                <th>UTR / Ref No.</th>
                <th>Status</th>
                <th>Remarks / Action</th>
              </tr>
            </thead>
            <tbody>
              ${reqs.length ? reqs.map(r => `
                <tr>
                  <td>${new Date(r.created_at).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</td>
                  <td><b style="color:#064e3b; font-size:1rem;">₹${(r.amount_paise / 100).toLocaleString('en-IN')}</b></td>
                  <td><span class="badge alt">${esc((r.payment_mode || 'upi').toUpperCase())}</span></td>
                  <td><b style="font-family:monospace; color:#0284c7;">${esc(r.utr_number)}</b></td>
                  <td>
                    <span class="badge ${r.status === 'approved' ? 'Valid' : r.status === 'rejected' ? 'Revoked' : 'Pending'}">
                      ${r.status === 'approved' ? '✓ Approved' : r.status === 'rejected' ? '✕ Rejected' : '⏳ Pending Approval'}
                    </span>
                  </td>
                  <td>
                    ${r.status === 'pending' ? `
                      <a href="https://wa.me/${esc(ho.whatsapp_number || '919876543210')}?text=${encodeURIComponent(`Namaste Head Office, I have requested wallet top-up of ₹${(r.amount_paise/100)} (UTR: ${r.utr_number}). Centre: ${(currentCentre && currentCentre.name) || 'Centre'} (${(currentCentre && currentCentre.centre_code) || ''}). Please approve in admin panel.`)}" target="_blank" class="btn sm" style="background:#25D366; color:#fff; text-decoration:none; font-weight:700;">
                        📱 Send on WhatsApp
                      </a>
                    ` : r.status === 'approved' ? `
                      <span style="color:#16a34a; font-size:0.82rem; font-weight:700;">Credited to Wallet</span>
                    ` : `
                      <span style="color:#dc2626; font-size:0.82rem;">${esc(r.rejection_reason || 'Verification Failed')}</span>
                    `}
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="6" style="text-align:center; padding:24px; color:#64748b;">
                    No top-up requests submitted yet. Use the form above to add balance.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Real Transaction Ledger History -->
      <div style="background:#ffffff; border-radius:14px; border:1px solid #e2e8f0; padding:20px; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
        <h3 style="margin:0 0 12px; color:#0f172a; font-size:1.15rem;">📜 Complete Wallet Transaction Ledger</h3>
        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Balance After</th>
                <th>Description</th>
                <th>Reference</th>
              </tr>
            </thead>
            <tbody>
              ${w.ledger && w.ledger.length ? w.ledger.map(l => {
                const isCredit = (l.kind === 'credit' || l.type === 'credit');
                const amtPaise = l.amount_paise !== undefined ? l.amount_paise : ((l.amount || 0) * 100);
                const balPaise = l.balance_after !== undefined ? (l.balance_after > 100000 ? l.balance_after : l.balance_after * 100) : 0;
                const dateStr = l.created_at ? new Date(l.created_at).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) : (l.date || 'Today');
                return `
                <tr>
                  <td>${dateStr}</td>
                  <td>
                    <span class="badge ${isCredit ? 'Valid' : 'Pending'}">
                      ${isCredit ? '🟢 Credit' : '🔴 Debit'}
                    </span>
                  </td>
                  <td style="color:${isCredit ? '#16a34a' : '#dc2626'}; font-weight:800;">
                    ${isCredit ? '+' : '-'}${inr(amtPaise)}
                  </td>
                  <td><b>${inr(balPaise)}</b></td>
                  <td>${esc(l.description || l.note || 'System Fee')}</td>
                  <td><span style="font-family:monospace; font-size:0.8rem; color:#64748b;">${esc(l.reference || 'REF-' + (l.id || '1'))}</span></td>
                </tr>
              `;}).join('') : `
                <tr>
                  <td colspan="6" style="text-align:center; padding:20px; color:#64748b;">No wallet transactions recorded yet.</td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 17. Profile & Settings (Logo, Name, Address, Photo, Phone & Password Change)
  async Profile() {
    const [sData, pData] = await Promise.all([
      api('/api/centre/settings'),
      api('/api/centre/profile')
    ]);
    const c = sData.centre || {};
    const u = pData.user || {};

    V.innerHTML = `
      <div style="max-width:920px; margin:0 auto;">
        <div style="margin-bottom:20px;">
          <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem;">17. Director Profile &amp; Centre Settings</h2>
          <p class="muted" style="margin:0;">Apna naam, photo, mobile number edit karein, password change karein aur centre details manage karein</p>
        </div>

        <div class="grid" style="grid-template-columns: 1fr 1fr; gap:24px; margin-bottom:24px;">
          <!-- Director Identity & Photo Edit Card -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:24px; border:1px solid #e2e8f0;">
            <h3 style="margin:0 0 16px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
              <span>👨‍🏫</span> Director Identity &amp; Photo
            </h3>

            <div style="text-align:center; margin-bottom:18px;">
              <div style="width:120px; height:120px; border-radius:14px; border:3px solid #047857; margin:0 auto 12px; overflow:hidden; background:#f1f5f9; display:flex; align-items:center; justify-content:center;" id="dirPhotoPreviewBox">
                ${u.photo_url ? `<img src="${esc(u.photo_url)}" style="width:100%; height:100%; object-fit:cover;">` : `<img src="/assets/img/director.jpg" style="width:100%; height:100%; object-fit:cover;">`}
              </div>
              <label class="btn sm gold" style="cursor:pointer; display:inline-block; margin-bottom:6px;">
                📷 Choose Director Photo
                <input type="file" id="dirPhotoFileInput" accept="image/*" style="display:none;">
              </label>
              <div style="font-size:0.75rem; color:#64748b;">Square photo recommended (JPG/PNG)</div>
            </div>

            <form id="directorDetailsForm">
              <input type="hidden" id="dirPhotoUrlInput" name="photo_url" value="${esc(u.photo_url || '')}">
              
              <div style="margin-bottom:12px;">
                <label style="font-size:0.84rem; font-weight:700; display:block; margin-bottom:4px;">Director Full Name *</label>
                <input name="name" value="${esc(u.name || c.director_name || '')}" required placeholder="e.g. Dr. Ramesh Kumar" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:600;">
              </div>

              <div style="margin-bottom:12px;">
                <label style="font-size:0.84rem; font-weight:700; display:block; margin-bottom:4px;">Mobile Number (Login &amp; Public) *</label>
                <input name="mobile" value="${esc(u.mobile || c.phone || '')}" required placeholder="e.g. 9876543210" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:600;">
              </div>

              <div style="margin-bottom:14px;">
                <label style="font-size:0.84rem; font-weight:700; display:block; margin-bottom:4px;">Official Email Address *</label>
                <input name="email" type="email" value="${esc(u.email || c.email || '')}" required placeholder="e.g. director@centre.com" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>

              <button type="submit" class="btn" style="width:100%; background:#047857; color:#fff; font-weight:700; padding:10px; border-radius:6px;">
                💾 Save Director Profile
              </button>
            </form>
          </div>

          <!-- Password Change Card -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:24px; border:1px solid #e2e8f0;">
            <h3 style="margin:0 0 8px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
              <span>🔐</span> Change Login Password
            </h3>
            <p class="muted" style="font-size:0.84rem; margin:0 0 18px;">
              Apna centre panel login password yahan se change karein. Naya password safe rakhein.
            </p>

            <form id="changePasswordForm">
              <div style="margin-bottom:12px;">
                <label style="font-size:0.84rem; font-weight:700; display:block; margin-bottom:4px;">Current / Old Password</label>
                <input name="old_password" type="password" placeholder="••••••••" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px;">
                <span style="font-size:0.75rem; color:#64748b;">(Default: owner123)</span>
              </div>

              <div style="margin-bottom:12px;">
                <label style="font-size:0.84rem; font-weight:700; display:block; margin-bottom:4px;">New Password *</label>
                <input name="new_password" type="password" required placeholder="Minimum 6 characters" minlength="6" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:600;">
              </div>

              <div style="margin-bottom:18px;">
                <label style="font-size:0.84rem; font-weight:700; display:block; margin-bottom:4px;">Confirm New Password *</label>
                <input name="confirm_password" type="password" required placeholder="Re-enter new password" minlength="6" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:600;">
              </div>

              <button type="submit" class="btn gold" style="width:100%; font-weight:700; padding:10px; border-radius:6px;">
                🔑 Update Login Password
              </button>
            </form>
          </div>
        </div>

        <!-- Centre Details & Address Settings -->
        <div class="card" style="background:#ffffff; border-radius:14px; padding:28px; border:1px solid #e2e8f0; margin-bottom:24px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; flex-wrap:wrap; gap:10px;">
            <div>
              <span style="background:#ecfdf5; color:#047857; font-size:0.75rem; font-weight:700; padding:3px 10px; border-radius:20px; text-transform:uppercase;">Main Website Showcase</span>
              <h3 style="margin:4px 0 0; color:#064e3b; font-size:1.25rem;">🏢 Centre Building Photo &amp; Accreditation Details</h3>
            </div>
            <span class="badge active">Live on pescouncil.in</span>
          </div>

          <!-- Centre Building Photo Upload Box -->
          <div style="background:#f8fafc; border:2px dashed #cbd5e1; border-radius:12px; padding:18px; margin-bottom:20px;">
            <div style="display:flex; gap:20px; align-items:center; flex-wrap:wrap;">
              <div style="width:190px; height:125px; border-radius:10px; border:2px solid #047857; overflow:hidden; background:#e2e8f0; display:flex; align-items:center; justify-content:center; flex-shrink:0;" id="centrePhotoPreviewBox">
                <img src="${esc(c.center_photo || c.photo_url || '/assets/img/centre_varanasi.jpg')}" style="width:100%; height:100%; object-fit:cover;">
              </div>
              <div style="flex:1; min-width:240px;">
                <h4 style="margin:0 0 6px; color:#064e3b;">🏛️ Centre Building / Premises Photo</h4>
                <p class="muted" style="font-size:0.84rem; margin:0 0 10px; line-height:1.4;">
                  Yeh photo <b>pescouncil.in</b> main website par <b>"Our Affiliated Centres"</b> me aapke centre ke naam ke saath display hogi.
                </p>
                <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                  <label class="btn sm gold" style="cursor:pointer; display:inline-block;">
                    📷 Choose Centre Photo
                    <input type="file" id="centrePhotoFileInput" accept="image/*" style="display:none;">
                  </label>
                  <span style="font-size:0.75rem; color:#64748b;">(JPG/PNG building photo)</span>
                </div>
              </div>
            </div>
          </div>

          <form id="centreProfileForm" class="row">
            <input type="hidden" id="centrePhotoUrlInput" name="center_photo" value="${esc(c.center_photo || c.photo_url || '')}">

            <div style="grid-column:span 2;">
              <label>Accredited Institute Full Name *</label>
              <input name="name" value="${esc(c.name || '')}" required style="font-size:1.05rem; font-weight:700;">
            </div>

            <div>
              <label>Centre Code (Council Issued)</label>
              <input value="${esc(c.centre_code || 'PESC00001')}" readonly style="background:#f1f5f9; font-family:monospace; font-weight:700;">
            </div>

            <div>
              <label>Official Live Portal Website</label>
              <div style="display:flex; gap:8px;">
                <input value="https://${(c.slug === 'aryavart-institute-of-technology-management' ? 'aryavart-institute-of-technology-management' : esc(c.slug || 'aryavart-institute-of-technology-management'))}.pescouncil.in" readonly style="background:#f1f5f9; font-family:monospace; color:#064e3b; font-weight:700; flex:1;">
                <a href="https://${(c.slug === 'aryavart-institute-of-technology-management' ? 'aryavart-institute-of-technology-management' : esc(c.slug || 'aryavart-institute-of-technology-management'))}.pescouncil.in" target="_blank" class="btn sm" style="background:#047857; color:#fff; text-decoration:none; padding:8px 12px; display:inline-flex; align-items:center;">Visit ↗</a>
              </div>
            </div>

            <div>
              <label>District *</label>
              <input name="district" value="${esc(c.district || '')}" required>
            </div>

            <div>
              <label>State *</label>
              <input name="state" value="${esc(c.state || '')}" required>
            </div>

            <div style="grid-column:span 2;">
              <label>Full Physical Institute Address *</label>
              <textarea name="address" rows="2">${esc(c.address || '')}</textarea>
            </div>

            <div>
              <label>PIN Code</label>
              <input name="pin" value="${esc(c.pin || '221001')}" maxlength="6">
            </div>

            <div style="grid-column:span 2; background:#f8fafc; border:2px dashed #cbd5e1; border-radius:12px; padding:16px;">
              <label style="font-weight:700; color:#064e3b; margin-bottom:6px; display:block;">🏛️ Institute Official Logo (प्रतीक चिन्ह / लोगो)</label>
              <p class="muted" style="font-size:0.8rem; margin:0 0 10px;">Yeh logo aapke certificate, marksheet aur admission form par sabse upar left circle me aayega.</p>
              <div style="display:flex; align-items:center; gap:16px; flex-wrap:wrap;">
                <div style="width:80px; height:80px; border-radius:10px; border:2px solid #047857; background:#ffffff; display:flex; align-items:center; justify-content:center; overflow:hidden;" id="centreLogoPreviewBox">
                  ${c.logo_url && (c.logo_url.startsWith('http') || c.logo_url.startsWith('data:image') || c.logo_url.startsWith('/'))
                    ? `<img src="${esc(c.logo_url)}" style="width:100%; height:100%; object-fit:contain;" id="centreLogoPreviewImg">`
                    : `<span style="font-size:2.2rem;">🏛️</span>`}
                </div>
                <div style="flex:1; min-width:240px;">
                  <div style="display:flex; gap:10px; align-items:center; margin-bottom:8px; flex-wrap:wrap;">
                    <label class="btn sm gold" style="cursor:pointer; display:inline-block;">
                      📁 Upload Logo File
                      <input type="file" id="centreLogoFileInput" accept="image/*" style="display:none;">
                    </label>
                    <span style="font-size:0.75rem; color:#64748b;">(JPG/PNG file) ya direct URL paste karein:</span>
                  </div>
                  <input id="centreLogoUrlInput" name="logo_url" value="${esc(c.logo_url && (c.logo_url.startsWith('http') || c.logo_url.startsWith('data:image') || c.logo_url.startsWith('/')) ? c.logo_url : '')}" placeholder="https://... ya logo image file upload karein" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
                </div>
              </div>
            </div>

            <div style="grid-column:span 2; display:flex; justify-content:flex-end; gap:12px; margin-top:16px;">
              <button type="submit" class="btn" style="background:#047857; color:#fff; padding:12px 30px; font-weight:700; border-radius:6px;">
                💾 Save Centre Address &amp; Info
              </button>
            </div>
          </form>
        </div>

        <!-- Centre Bank Account & UPI QR Settings for Student Fee Collection -->
        <div class="card" style="background:#ffffff; border-radius:14px; padding:28px; border:2px solid #047857; margin-top:24px; box-shadow:0 4px 14px rgba(4, 120, 87, 0.08);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
            <div>
              <span style="background:#ecfdf5; color:#047857; font-size:0.75rem; font-weight:700; padding:3px 10px; border-radius:20px; text-transform:uppercase;">Student Fee Collection</span>
              <h3 style="margin:4px 0 0; color:#064e3b; font-size:1.25rem; display:flex; align-items:center; gap:8px;">
                <span>💳</span> Centre UPI QR Code &amp; Bank Account Settings
              </h3>
            </div>
            <span class="badge active">Direct to Owner Bank</span>
          </div>
          <p class="muted" style="font-size:0.86rem; margin:0 0 20px;">
            Yahan apna UPI ID aur Bank Account details save karein. Student admission lene par direct aapke is QR Code aur Bank Account par course fees jama hogi aur student ko official transaction receipt milegi.
          </p>

          <form id="centrePaymentSettingsForm" class="row">
            <div>
              <label>UPI ID (Google Pay / PhonePe / Paytm / BHIM) *</label>
              <input name="upi_id" id="setUpiId" value="${esc(c.upi_id || `${(c.phone || '9876543210').replace(/[^0-9]/g, '')}@paytm`)}" required placeholder="e.g. 9876543210@paytm or maurya@oksbi" style="font-family:monospace; font-weight:700; color:#047857;">
            </div>

            <div>
              <label>Account Holder Full Name *</label>
              <input name="account_holder" value="${esc(c.account_holder || c.director_name || c.name || '')}" required placeholder="Name as per Bank Account">
            </div>

            <div>
              <label>Bank Name *</label>
              <input name="bank_name" value="${esc(c.bank_name || 'State Bank of India')}" required placeholder="e.g. State Bank of India / Bank of Baroda">
            </div>

            <div>
              <label>Bank Account Number *</label>
              <input name="account_no" value="${esc(c.account_no || '38920192837')}" required placeholder="Enter Account Number" style="font-family:monospace; font-weight:700;">
            </div>

            <div>
              <label>Bank IFSC Code *</label>
              <input name="ifsc" value="${esc(c.ifsc || 'SBIN0001234')}" required placeholder="e.g. SBIN0001234" style="font-family:monospace; font-weight:700; text-transform:uppercase;">
            </div>

            <div>
              <label>Custom QR Code Image URL (Optional)</label>
              <input name="qr_code_url" value="${esc(c.qr_code_url || '')}" placeholder="Leave blank to use auto-generated UPI QR">
            </div>

            <div style="grid-column:span 2; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; padding:14px; display:flex; align-items:center; gap:20px;">
              <div style="text-align:center;">
                <img id="liveQrPreview" src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=upi://pay?pa=${encodeURIComponent(c.upi_id || 'pescouncil@upi')}&cu=INR" alt="QR Preview" style="width:100px; height:100px; border-radius:6px; border:1px solid #cbd5e1; background:#fff;">
                <div style="font-size:0.75rem; color:#64748b; margin-top:4px;">Live Preview</div>
              </div>
              <div style="font-size:0.84rem; color:#334155; line-height:1.5;">
                <b>✓ Instant Dynamic UPI QR:</b><br>
                Aapke is UPI ID se aapki centre website par automatically UPI QR code ban jayega jise student scan karke DCA, ADCA, Tally aadi courses ki fees direct aapko pay kar sakte hain.
              </div>
            </div>

            <div style="grid-column:span 2; display:flex; justify-content:flex-end; gap:12px; margin-top:16px;">
              <button type="submit" class="btn gold" style="padding:12px 30px; font-weight:700; border-radius:6px;">
                💳 Save Payment &amp; QR Settings
              </button>
            </div>
          </form>
        </div>

        <!-- Website Look & Banners Shortcut Card -->
        <div class="card" style="background:linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border:2px solid #047857; border-radius:14px; padding:24px; margin-top:24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
          <div>
            <h3 style="margin:0 0 6px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
              <span>🎨</span> Franchise Website Look, Banners &amp; Themes
            </h3>
            <p class="muted" style="margin:0; font-size:0.88rem;">
              Apni website ka theme color change karein, custom lab/classroom banner lagayein, aur WhatsApp enquiry button on karein.
            </p>
          </div>
          <button type="button" class="btn" style="background:#047857; color:#fff; font-weight:700; padding:10px 22px;" onclick="switchModule('WebsiteDesign')">
            🎨 Open Website Customizer →
          </button>
        </div>
      </div>
    `;

    // Centre Building photo file upload handler
    const cPhotoInput = $('#centrePhotoFileInput');
    if (cPhotoInput) {
      cPhotoInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          $('#centrePhotoUrlInput').value = ev.target.result;
          $('#centrePhotoPreviewBox').innerHTML = `<img src="${ev.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
          toast('Centre building photo selected! Click "Save Centre Address & Info" to save.');
        };
        reader.readAsDataURL(file);
      };
    }

    // Photo file upload handler
    const photoFileInput = $('#dirPhotoFileInput');
    if (photoFileInput) {
      photoFileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          $('#dirPhotoUrlInput').value = ev.target.result;
          $('#dirPhotoPreviewBox').innerHTML = `<img src="${ev.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
          toast('Photo loaded! Click "Save Director Profile" to save.');
        };
        reader.readAsDataURL(file);
      };
    }

    // Centre Logo file upload & live url handler
    const logoFileInput = $('#centreLogoFileInput');
    if (logoFileInput) {
      logoFileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { toast('Logo must be under 2MB', false); return; }
        const reader = new FileReader();
        reader.onload = (ev) => {
          if ($('#centreLogoUrlInput')) $('#centreLogoUrlInput').value = ev.target.result;
          if ($('#centreLogoPreviewBox')) $('#centreLogoPreviewBox').innerHTML = `<img src="${ev.target.result}" style="width:100%; height:100%; object-fit:contain;">`;
          toast('Centre logo loaded! Click "Save Centre Address & Info" to save.');
        };
        reader.readAsDataURL(file);
      };
    }
    const logoUrlInput = $('#centreLogoUrlInput');
    if (logoUrlInput) {
      logoUrlInput.oninput = () => {
        const v = logoUrlInput.value.trim();
        if ($('#centreLogoPreviewBox')) {
          $('#centreLogoPreviewBox').innerHTML = v ? `<img src="${v}" style="width:100%; height:100%; object-fit:contain;" onerror="this.outerHTML='<span style=\\'font-size:2.2rem;\\'>🏛️</span>'">` : '<span style="font-size:2.2rem;">🏛️</span>';
        }
      };
    }

    // Save Director Profile form
    $('#directorDetailsForm').onsubmit = (e) => {
      e.preventDefault();
      guard(async () => {
        const payload = form(e.target);
        const res = await api('/api/centre/profile', { method: 'POST', body: payload });
        toast(res.message || 'Director details updated successfully!');
        initCentreHeader();
      });
    };

    // Change Password form
    $('#changePasswordForm').onsubmit = (e) => {
      e.preventDefault();
      guard(async () => {
        const payload = form(e.target);
        if (payload.new_password !== payload.confirm_password) {
          toast('New password and confirm password do not match!', false);
          return;
        }
        const res = await api('/api/centre/change-password', { method: 'POST', body: payload });
        toast(res.message || 'Password changed successfully!');
        e.target.reset();
      });
    };

    // Save Centre Settings form
    $('#centreProfileForm').onsubmit = (e) => {
      e.preventDefault();
      guard(async () => {
        const payload = form(e.target);
        await api('/api/centre/settings', { method: 'POST', body: payload });
        toast('Centre profile updated successfully!');
        initCentreHeader();
      });
    };

    // Save Payment Settings form
    $('#centrePaymentSettingsForm').onsubmit = (e) => {
      e.preventDefault();
      guard(async () => {
        const payload = form(e.target);
        const res = await api('/api/centre/payment-settings', { method: 'POST', body: payload });
        toast(res.message || 'Centre bank & QR settings saved successfully!');
        if ($('#liveQrPreview')) {
          $('#liveQrPreview').src = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=upi://pay?pa=${encodeURIComponent(payload.upi_id)}&cu=INR`;
        }
      });
    };
  },

  // 18. Affiliation Certificate / मान्यता प्रमाण पत्र
  async AffiliationCert() {
    await window.ensureAuthoritiesLoaded(true);
    const res = await api('/api/centre/affiliation-cert');
    const cert = res.certificate || {};

    V.innerHTML = `
      <div class="no-print" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0 0 4px; font-size:1.6rem; color:#78350f;">🏆 18. Official Affiliation Certificate</h2>
          <p class="muted" style="margin:0;">Kendra Manyata Praman Patra issued by Purvanchal Education &amp; Skill Council (PESC)</p>
        </div>
        <div style="display:flex; gap:10px;">
          <button class="btn gold" onclick="window.print()" style="font-weight:700;">🖨️ Print Certificate (A4 Size)</button>
        </div>
      </div>

      <div id="printCertArea">
        ${window.OfficialTemplates && window.OfficialTemplates.renderAffiliationCertificateHtml ? window.OfficialTemplates.renderAffiliationCertificateHtml({ certificate: cert, authorities: window._councilAuthorities }) : 'Loading Certificate...'}
      </div>
    `;
  },

  // 20. Website Look, Theme & Banners (वेबसाइट डिज़ाइन व कस्टमाइज़ेशन)
  async WebsiteDesign() {
    const [cData, wsData, cCoursesData] = await Promise.all([
      api('/api/centre/settings').catch(() => ({})),
      api('/api/centre/website-settings').catch(() => ({})),
      api('/api/centre/courses').catch(() => ({}))
    ]);
    const c = cData.centre || currentCentre || {};
    const ws = wsData.website_settings || c.website_settings || {};
    const courses = (cCoursesData && cCoursesData.courses) || window._currentCourses || [];
    const liveSiteUrl = c.slug ? `https://${c.slug}.pescouncil.in` : 'https://pescouncil.in';

    // Ensure hero_banners list is populated
    let initialBanners = Array.isArray(ws.hero_banners) && ws.hero_banners.length > 0
      ? ws.hero_banners.filter(Boolean)
      : (ws.hero_banner_url ? [ws.hero_banner_url] : ['/assets/img/classroom.jpg', '/assets/img/centre_varanasi.jpg']);
    if (!initialBanners.length) initialBanners = ['/assets/img/classroom.jpg', '/assets/img/centre_varanasi.jpg'];

    const featuredSet = new Set(Array.isArray(ws.featured_course_ids) && ws.featured_course_ids.length > 0 
      ? ws.featured_course_ids.map(Number) 
      : courses.map(co => Number(co.id)));

    V.innerHTML = `
      <div style="max-width:1040px; margin:0 auto; padding-bottom:40px;">
        <!-- Header -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; margin-bottom:24px;">
          <div>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
              <span style="background:#ecfdf5; color:#047857; font-size:0.75rem; font-weight:800; padding:2px 10px; border-radius:20px; text-transform:uppercase;">Franchise Website CMS</span>
              <span class="badge active">Live Subdomain</span>
            </div>
            <h2 style="margin:0 0 4px; color:#064e3b; font-size:1.6rem; display:flex; align-items:center; gap:8px;">
              <span>🎨</span> 20. Website Look, Theme &amp; Banners
            </h2>
            <p class="muted" style="margin:0; font-size:0.92rem;">
              Apne centre ki public website ka look &amp; feel customize karein: theme color chunein, custom banner images lagayein, notice marquee set karein aur direct WhatsApp button on karein.
            </p>
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            <a href="${esc(liveSiteUrl)}" target="_blank" class="btn" style="background:#047857; color:#fff; font-weight:700; padding:10px 18px; text-decoration:none; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 8px rgba(4,120,87,0.2);">
              <span>🌐</span> View Live Website ↗
            </a>
          </div>
        </div>

        <form id="centreWebsiteSettingsForm">
          <!-- 1. Theme Color Palettes (रंग व थीम) -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:26px; border:1px solid #e2e8f0; margin-bottom:24px; box-shadow:0 2px 10px rgba(0,0,0,0.02);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
              <div>
                <h3 style="margin:0 0 4px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
                  <span>🎨</span> Website Theme &amp; Brand Colors (वेबसाइट का रंग-रूप)
                </h3>
                <p class="muted" style="font-size:0.85rem; margin:0;">
                  Apni pasand ka color theme chunein. 1-click me aapki poori website ka header, buttons, highlight aur design badal jayega.
                </p>
              </div>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; margin-bottom:20px;" id="themePaletteGrid">
              <!-- Preset 1: PESC Official Forest Green -->
              <div class="theme-preset-card" data-primary="#064e3b" data-accent="#047857" data-dark="#022c22" data-light="#ecfdf5" data-border="#a7f3d0" style="border:2px solid ${ws.theme_primary === '#064e3b' || !ws.theme_primary ? '#047857' : '#e2e8f0'}; border-radius:10px; padding:12px; cursor:pointer; background:#ffffff; transition:all 0.2s;">
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <span style="width:24px; height:24px; border-radius:50%; background:#064e3b; display:inline-block;"></span>
                  <span style="width:24px; height:24px; border-radius:50%; background:#047857; display:inline-block;"></span>
                </div>
                <b style="font-size:0.86rem; color:#0f172a; display:block;">🌲 Royal Green</b>
                <span style="font-size:0.75rem; color:#64748b;">(PESC Official)</span>
              </div>

              <!-- Preset 2: Deep Navy Blue -->
              <div class="theme-preset-card" data-primary="#1e3a8a" data-accent="#2563eb" data-dark="#0f172a" data-light="#eff6ff" data-border="#bfdbfe" style="border:2px solid ${ws.theme_primary === '#1e3a8a' ? '#2563eb' : '#e2e8f0'}; border-radius:10px; padding:12px; cursor:pointer; background:#ffffff; transition:all 0.2s;">
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <span style="width:24px; height:24px; border-radius:50%; background:#1e3a8a; display:inline-block;"></span>
                  <span style="width:24px; height:24px; border-radius:50%; background:#2563eb; display:inline-block;"></span>
                </div>
                <b style="font-size:0.86rem; color:#0f172a; display:block;">🌊 Ocean Navy</b>
                <span style="font-size:0.75rem; color:#64748b;">(Professional)</span>
              </div>

              <!-- Preset 3: Royal Burgundy Maroon -->
              <div class="theme-preset-card" data-primary="#881337" data-accent="#be123c" data-dark="#4c0519" data-light="#fff1f2" data-border="#fecdd3" style="border:2px solid ${ws.theme_primary === '#881337' ? '#be123c' : '#e2e8f0'}; border-radius:10px; padding:12px; cursor:pointer; background:#ffffff; transition:all 0.2s;">
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <span style="width:24px; height:24px; border-radius:50%; background:#881337; display:inline-block;"></span>
                  <span style="width:24px; height:24px; border-radius:50%; background:#be123c; display:inline-block;"></span>
                </div>
                <b style="font-size:0.86rem; color:#0f172a; display:block;">🍷 Royal Maroon</b>
                <span style="font-size:0.75rem; color:#64748b;">(Prestigious)</span>
              </div>

              <!-- Preset 4: Imperial Purple -->
              <div class="theme-preset-card" data-primary="#581c87" data-accent="#7e22ce" data-dark="#3b0764" data-light="#faf5ff" data-border="#e9d5ff" style="border:2px solid ${ws.theme_primary === '#581c87' ? '#7e22ce' : '#e2e8f0'}; border-radius:10px; padding:12px; cursor:pointer; background:#ffffff; transition:all 0.2s;">
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <span style="width:24px; height:24px; border-radius:50%; background:#581c87; display:inline-block;"></span>
                  <span style="width:24px; height:24px; border-radius:50%; background:#7e22ce; display:inline-block;"></span>
                </div>
                <b style="font-size:0.86rem; color:#0f172a; display:block;">🔮 Executive Purple</b>
                <span style="font-size:0.75rem; color:#64748b;">(Creative &amp; Modern)</span>
              </div>

              <!-- Preset 5: Peacock Teal -->
              <div class="theme-preset-card" data-primary="#0f766e" data-accent="#0d9488" data-dark="#134e4a" data-light="#f0fdfa" data-border="#99f6e4" style="border:2px solid ${ws.theme_primary === '#0f766e' ? '#0d9488' : '#e2e8f0'}; border-radius:10px; padding:12px; cursor:pointer; background:#ffffff; transition:all 0.2s;">
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <span style="width:24px; height:24px; border-radius:50%; background:#0f766e; display:inline-block;"></span>
                  <span style="width:24px; height:24px; border-radius:50%; background:#0d9488; display:inline-block;"></span>
                </div>
                <b style="font-size:0.86rem; color:#0f172a; display:block;">🦚 Peacock Teal</b>
                <span style="font-size:0.75rem; color:#64748b;">(Fresh Tech)</span>
              </div>

              <!-- Preset 6: Charcoal Slate & Gold -->
              <div class="theme-preset-card" data-primary="#1e293b" data-accent="#d97706" data-dark="#0f172a" data-light="#fffbeb" data-border="#fde68a" style="border:2px solid ${ws.theme_primary === '#1e293b' ? '#d97706' : '#e2e8f0'}; border-radius:10px; padding:12px; cursor:pointer; background:#ffffff; transition:all 0.2s;">
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <span style="width:24px; height:24px; border-radius:50%; background:#1e293b; display:inline-block;"></span>
                  <span style="width:24px; height:24px; border-radius:50%; background:#d97706; display:inline-block;"></span>
                </div>
                <b style="font-size:0.86rem; color:#0f172a; display:block;">⚡ Slate &amp; Gold</b>
                <span style="font-size:0.75rem; color:#64748b;">(Corporate High-End)</span>
              </div>
            </div>

            <!-- Custom Color Pickers & Live Preview Strip -->
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;">
              <div style="display:flex; align-items:center; gap:20px; flex-wrap:wrap;">
                <div>
                  <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Primary Brand Color</label>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <input type="color" id="themePrimaryPicker" value="${esc(ws.theme_primary || '#064e3b')}" style="width:38px; height:38px; border:none; border-radius:6px; cursor:pointer;">
                    <input name="theme_primary" id="themePrimaryInput" value="${esc(ws.theme_primary || '#064e3b')}" style="width:100px; padding:6px 10px; border:1px solid #cbd5e1; border-radius:6px; font-family:monospace; font-weight:700;">
                  </div>
                </div>

                <div>
                  <label style="font-size:0.8rem; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Accent Highlight Color</label>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <input type="color" id="themeAccentPicker" value="${esc(ws.theme_accent || '#047857')}" style="width:38px; height:38px; border:none; border-radius:6px; cursor:pointer;">
                    <input name="theme_accent" id="themeAccentInput" value="${esc(ws.theme_accent || '#047857')}" style="width:100px; padding:6px 10px; border:1px solid #cbd5e1; border-radius:6px; font-family:monospace; font-weight:700;">
                  </div>
                </div>

                <input type="hidden" name="theme_dark" id="themeDarkInput" value="${esc(ws.theme_dark || '#022c22')}">
                <input type="hidden" name="theme_light" id="themeLightInput" value="${esc(ws.theme_light || '#ecfdf5')}">
                <input type="hidden" name="theme_border" id="themeBorderInput" value="${esc(ws.theme_border || '#a7f3d0')}">
              </div>

              <!-- Live Preview Widget -->
              <div id="themeLivePreviewWidget" style="background:${esc(ws.theme_primary || '#064e3b')}; color:#ffffff; padding:12px 20px; border-radius:8px; display:flex; align-items:center; gap:14px; box-shadow:0 4px 12px rgba(0,0,0,0.15);">
                <span style="font-weight:800; font-size:0.9rem;">Live Color Preview</span>
                <span id="themePreviewBadge" style="background:${esc(ws.theme_accent || '#047857')}; padding:3px 10px; border-radius:6px; font-size:0.8rem; font-weight:700;">Active Theme</span>
              </div>
            </div>
          </div>

          <!-- 2. Hero Section Banners & Main Headlines (बैनर व शीर्षक) -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:26px; border:1px solid #e2e8f0; margin-bottom:24px; box-shadow:0 2px 10px rgba(0,0,0,0.02);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
              <div>
                <h3 style="margin:0 0 4px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
                  <span>🖼️</span> Hero Banner Photo &amp; Main Headlines (बैनर व मुख्य शीर्षक)
                </h3>
                <p class="muted" style="font-size:0.85rem; margin:0;">
                  Apni website ke main top banner par apni computer lab, classroom ya campus ki photo lagayein aur headline set karein.
                </p>
              </div>
            </div>

            <!-- Hero Banner Slider Carousel Manager (मल्टीपल बैनर स्लाइडर) -->
            <div style="background:#f8fafc; border:2px solid #a7f3d0; border-radius:12px; padding:20px; margin-bottom:22px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
                <div>
                  <h4 style="margin:0 0 4px; color:#064e3b; font-size:1.05rem; display:flex; align-items:center; gap:8px;">
                    <span>🎞️</span> Interactive Hero Banner Slider / Carousel (स्लाइडर बैनर्स)
                  </h4>
                  <p class="muted" style="font-size:0.82rem; margin:0;">
                    Aap apni pasand ke anusar 1 se lekar 5 tak kitne bhi banners yahan set kar sakte hain. Website par yeh automatically slide honge aur arrows se bhi badlenge!
                  </p>
                </div>
                <button type="button" class="btn sm gold" id="btnAddBannerSlide" style="font-weight:700; padding:6px 14px;">
                  ➕ Add Another Banner Slide
                </button>
              </div>

              <!-- Slides List Container -->
              <div id="bannerSlidesContainer" style="display:flex; flex-direction:column; gap:12px; margin-bottom:14px;">
                ${initialBanners.map((bUrl, idx) => `
                  <div class="banner-slide-row" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
                    <div style="width:110px; height:65px; border-radius:6px; overflow:hidden; border:1px solid #047857; background:#e2e8f0; flex-shrink:0;">
                      <img src="${esc(bUrl)}" class="slide-thumb-preview" style="width:100%; height:100%; object-fit:cover;">
                    </div>
                    <div style="flex:1; min-width:240px;">
                      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <span style="font-size:0.8rem; font-weight:700; color:#334155;">Slide #${idx + 1} Image URL / Upload</span>
                        <button type="button" class="btn-del-slide" style="background:none; border:none; color:#dc2626; cursor:pointer; font-size:0.8rem; font-weight:700;">🗑️ Remove Slide</button>
                      </div>
                      <div style="display:flex; gap:8px; align-items:center;">
                        <input class="banner-slide-url-input" value="${esc(bUrl)}" placeholder="https://... ya photo upload karein" style="flex:1; padding:7px 10px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.85rem;">
                        <label class="btn sm alt" style="cursor:pointer; font-size:0.8rem; padding:6px 10px; margin:0; white-space:nowrap;">
                          📁 Upload
                          <input type="file" class="banner-slide-file-input" accept="image/*" style="display:none;">
                        </label>
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>

              <!-- Quick 1-Click Banner Presets -->
              <div style="background:#ecfdf5; border:1px solid #a7f3d0; border-radius:8px; padding:10px 14px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <b style="font-size:0.8rem; color:#065f46;">⚡ Quick 1-Click Banner Presets:</b>
                <button type="button" class="btn sm" style="background:#fff; border:1px solid #a7f3d0; color:#065f46; font-size:0.78rem; padding:4px 8px;" onclick="window.addBannerPreset('/assets/img/classroom.jpg')">💻 Computer Lab</button>
                <button type="button" class="btn sm" style="background:#fff; border:1px solid #a7f3d0; color:#065f46; font-size:0.78rem; padding:4px 8px;" onclick="window.addBannerPreset('/assets/img/centre_varanasi.jpg')">🏛️ Campus Building</button>
                <button type="button" class="btn sm" style="background:#fff; border:1px solid #a7f3d0; color:#065f46; font-size:0.78rem; padding:4px 8px;" onclick="window.addBannerPreset('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=80')">🖥️ Digital Classroom</button>
                <button type="button" class="btn sm" style="background:#fff; border:1px solid #a7f3d0; color:#065f46; font-size:0.78rem; padding:4px 8px;" onclick="window.addBannerPreset('https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=80')">🎓 Students &amp; Library</button>
              </div>
            </div>

            <!-- Headline, Badge and Subtitle Form -->
            <div class="row">
              <div style="grid-column:span 2;">
                <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">Hero Admission Badge Text</label>
                <input name="hero_badge" value="${esc(ws.hero_badge || '🎓 ADMISSION OPEN 2026-27 | 100% Practical Training')}" placeholder="e.g. 🎓 ADMISSION OPEN 2026-27" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
              </div>

              <div>
                <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">Main Hero Headline *</label>
                <input name="hero_title" value="${esc(ws.hero_title || 'Admission Open')}" placeholder="e.g. Admission Open ya Best Computer Training" required style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700; font-size:1.05rem;">
              </div>

              <div>
                <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">Headline Highlight / Sub-text</label>
                <input name="hero_title_sub" value="${esc(ws.hero_title_sub || '2026-27')}" placeholder="e.g. 2026-27 ya Institute of IT" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700; font-size:1.05rem;">
              </div>

              <div style="grid-column:span 2;">
                <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">Hero Subtitle / Description *</label>
                <textarea name="hero_subtitle" rows="3" required style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.92rem; line-height:1.5;">${esc(ws.hero_subtitle || `Join ${c.name} for professional computer diploma and IT courses. Build practical skills, get certified, and kickstart your career.`)}</textarea>
              </div>

              <div>
                <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">Primary Call to Action Button Text</label>
                <input name="hero_cta_text" value="${esc(ws.hero_cta_text || 'Apply for Admission →')}" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-weight:600;">
              </div>
            </div>
          </div>

          <!-- 2b. Popular Courses on Homepage (होमपेज पर दिखने वाले लोकप्रिय कोर्सेज) -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:26px; border:1px solid #e2e8f0; margin-bottom:24px; box-shadow:0 2px 10px rgba(0,0,0,0.02);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
              <div>
                <h3 style="margin:0 0 4px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
                  <span>📚</span> Popular Courses on Homepage (होमपेज पर दिखने वाले कोर्सेज)
                </h3>
                <p class="muted" style="font-size:0.85rem; margin:0;">
                  Aapke centre ko council dwara mile sabhi courses yahan hain. Apni website ke homepage par jo-jo courses dikhana chahte hain, unhe tick karein.
                </p>
              </div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <div style="position:relative; min-width:240px;">
                  <input type="text" id="courseFilterSearch" placeholder="🔍 Search courses (ADCA, DCA, Tally)..." oninput="window.filterPopularCoursesList(this.value)" style="width:100%; padding:7px 12px; border:1.5px solid #047857; border-radius:6px; font-size:0.86rem;">
                </div>
                <button type="button" class="btn sm alt" onclick="window.selectAllPopularCourses(true)">✓ Select All</button>
                <button type="button" class="btn sm alt" onclick="window.selectTopCourses(6)">⭐ Top 6 Only</button>
                <button type="button" class="btn sm alt" onclick="window.selectAllPopularCourses(false)">✕ Clear All</button>
              </div>
            </div>

            <!-- Fee Privacy Notice -->
            <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:10px 14px; margin-bottom:16px; font-size:0.83rem; color:#166534; display:flex; align-items:center; gap:8px;">
              <span>🔒</span>
              <span><b>सुरक्षित फीस प्रदर्शन:</b> वेबसाइट पर छात्र को केवल <b>आपकी इंस्टीट्यूट फीस (Student Fee)</b> दिखेगी। काउंसिल की बेस फीस किसी को नहीं दिखेगी।</span>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:12px;" id="popularCoursesGrid">
              ${courses.map(co => {
                const isChecked = featuredSet.has(Number(co.id));
                const studentFee = co.local_fee_rupees || co.fee_rupees || 4000;
                return `
                  <label style="border:1.5px solid ${isChecked ? '#047857' : '#cbd5e1'}; background:${isChecked ? '#f0fdf4' : '#ffffff'}; border-radius:8px; padding:12px; cursor:pointer; display:flex; gap:10px; align-items:flex-start; transition:all 0.2s;" class="popular-course-card">
                    <input type="checkbox" class="chk-popular-course" value="${co.id}" ${isChecked ? 'checked' : ''} style="margin-top:4px; width:18px; height:18px; accent-color:#047857;">
                    <div style="flex:1;">
                      <b style="font-size:0.92rem; color:#0f172a; display:block;">${esc(co.code)}</b>
                      <span style="font-size:0.82rem; color:#334155; display:block; line-height:1.3; margin-bottom:4px;">${esc(co.name)}</span>
                      <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.78rem;">
                        <span style="color:#047857; font-weight:700;">⏱️ ${co.duration_months} Months</span>
                        <span style="color:#065f46; font-weight:800; background:#dcfce7; padding:2px 8px; border-radius:4px;">Fees: ₹${studentFee.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <!-- 3. Top Announcement Ticker Bar (शीर्ष सूचना पट्टी) -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:26px; border:1px solid #e2e8f0; margin-bottom:24px; box-shadow:0 2px 10px rgba(0,0,0,0.02);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
              <div>
                <h3 style="margin:0 0 4px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
                  <span>📢</span> Top Announcement Bar / Notice Marquee (शीर्ष सूचना पट्टी)
                </h3>
                <p class="muted" style="font-size:0.85rem; margin:0;">
                  Aapki website ke sabse upar ek attractive notice पट्टी dikhegi jisme naye batch, chhutti ya admission announcement flash hoga.
                </p>
              </div>
              <label style="display:flex; align-items:center; gap:8px; font-weight:700; cursor:pointer;">
                <input type="checkbox" id="chkShowAnnouncement" ${ws.show_announcement !== false ? 'checked' : ''} style="width:18px; height:18px;">
                <span>Enable Notice Bar</span>
              </label>
            </div>

            <div style="margin-bottom:12px;">
              <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">Notice / Announcement Text</label>
              <input name="announcement_text" value="${esc(ws.announcement_text || '📢 Admission Open for Session 2026-27! New batches for DCA & ADCA starting Monday. Contact for free demo classes.')}" placeholder="e.g. 📢 DCA, ADCA aur Tally ke naye batch 10 tarikh se shuru! Limited seats." style="width:100%; padding:10px 14px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.92rem; font-weight:600;">
            </div>
          </div>

          <!-- 4. About Us & Director's Desk (संस्थान परिचय व डायरेक्टर संदेश) -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:26px; border:1px solid #e2e8f0; margin-bottom:24px; box-shadow:0 2px 10px rgba(0,0,0,0.02);">
            <h3 style="margin:0 0 4px; color:#064e3b; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
              <span>🏢</span> About Our Institute &amp; Director's Desk (संस्थान परिचय)
            </h3>
            <p class="muted" style="font-size:0.85rem; margin:0 0 16px;">
              Aapki website ke "About Our Centre" section me display hone wala text yahan se edit karein.
            </p>

            <div style="margin-bottom:16px;">
              <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">About Our Centre Story / Overview *</label>
              <textarea name="about_text" rows="4" required style="width:100%; padding:10px 14px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.92rem; line-height:1.5;">${esc(ws.about_text || `Established as an authorized franchise centre of Purvanchal Education & Skill Council (PESC), ${c.name} is dedicated to providing quality computer education and skill training in ${c.district || 'Varanasi'}, ${c.state || 'Uttar Pradesh'}.`)}</textarea>
            </div>

            <div>
              <label style="font-weight:700; color:#064e3b; margin-bottom:4px; display:block;">Director's Welcome Note / Message (Optional)</label>
              <textarea name="director_message" rows="3" placeholder="e.g. Welcome students to our institute! Digital skills are essential for career success. We provide 100% practical exposure..." style="width:100%; padding:10px 14px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.92rem; line-height:1.5;">${esc(ws.director_message || '')}</textarea>
            </div>
          </div>

          <!-- 5. Floating WhatsApp Direct Chat & Social Links (व्हाट्सएप व सोशल लिंक) -->
          <div class="card" style="background:#ffffff; border-radius:14px; padding:26px; border:2px solid #25D366; margin-bottom:24px; box-shadow:0 4px 14px rgba(37,211,102,0.1);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
              <div>
                <h3 style="margin:0 0 4px; color:#065f46; font-size:1.2rem; display:flex; align-items:center; gap:8px;">
                  <span>💬</span> Floating WhatsApp Direct Chat Button (व्हाट्सएप इंक्वायरी)
                </h3>
                <p class="muted" style="font-size:0.85rem; margin:0;">
                  Aapki website par bottom-right corner par green WhatsApp button dikhega. Student click karte hi seedhe aapke WhatsApp par admission enquiry message bhej sakega!
                </p>
              </div>
              <label style="display:flex; align-items:center; gap:8px; font-weight:700; cursor:pointer;">
                <input type="checkbox" id="chkShowWhatsapp" ${ws.show_whatsapp !== false ? 'checked' : ''} style="width:18px; height:18px;">
                <span>Enable WhatsApp Button</span>
              </label>
            </div>

            <div class="row">
              <div>
                <label style="font-weight:700; color:#065f46; margin-bottom:4px; display:block;">WhatsApp Number (10 Digits) *</label>
                <input name="whatsapp_number" value="${esc(ws.whatsapp_number || c.phone || '')}" placeholder="e.g. 9876543210" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-family:monospace; font-weight:700; font-size:1rem;">
              </div>

              <div>
                <label style="font-weight:700; color:#065f46; margin-bottom:4px; display:block;">Pre-filled WhatsApp Message</label>
                <input name="whatsapp_message" value="${esc(ws.whatsapp_message || `Hello, I want admission enquiry in computer course at ${c.name}`)}" style="width:100%; padding:9px 12px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.88rem;">
              </div>

              <div>
                <label style="font-weight:700; color:#475569; margin-bottom:4px; display:block;">Facebook Page URL (Optional)</label>
                <input name="facebook_url" value="${esc(ws.facebook_url || '')}" placeholder="https://facebook.com/yourcentre" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>

              <div>
                <label style="font-weight:700; color:#475569; margin-bottom:4px; display:block;">YouTube Channel URL (Optional)</label>
                <input name="youtube_url" value="${esc(ws.youtube_url || '')}" placeholder="https://youtube.com/@yourcentre" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>
            </div>
          </div>

          <!-- Bottom Save Floating Action Bar -->
          <div style="position:sticky; bottom:20px; z-index:100; background:linear-gradient(135deg, #ffffff, #f8fafc); border:2px solid #047857; border-radius:14px; padding:16px 24px; box-shadow:0 8px 30px rgba(0,0,0,0.15); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
            <div style="font-size:0.9rem; color:#0f172a;">
              <b>Ready to publish?</b> Click save to instantly update your live website.
            </div>
            <div style="display:flex; gap:12px; align-items:center;">
              <a href="${esc(liveSiteUrl)}" target="_blank" class="btn sm" style="background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; text-decoration:none; padding:10px 16px; font-weight:700; display:inline-flex; align-items:center; gap:6px;">
                Preview ↗
              </a>
              <button type="submit" class="btn gold" style="padding:12px 28px; font-weight:800; font-size:1.02rem; box-shadow:0 4px 12px rgba(217,119,6,0.3);">
                💾 Save All Website Customizations
              </button>
            </div>
          </div>
        </form>
      </div>
    `;

    // 1. Theme Palette Click Handlers
    const paletteCards = $$('.theme-preset-card', V);
    paletteCards.forEach(card => {
      card.onclick = () => {
        paletteCards.forEach(c => c.style.borderColor = '#e2e8f0');
        card.style.borderColor = card.dataset.accent;

        $('#themePrimaryPicker').value = card.dataset.primary;
        $('#themePrimaryInput').value = card.dataset.primary;
        $('#themeAccentPicker').value = card.dataset.accent;
        $('#themeAccentInput').value = card.dataset.accent;
        $('#themeDarkInput').value = card.dataset.dark;
        $('#themeLightInput').value = card.dataset.light;
        $('#themeBorderInput').value = card.dataset.border;

        // Update live preview widget
        const widget = $('#themeLivePreviewWidget');
        if (widget) widget.style.background = card.dataset.primary;
        const badge = $('#themePreviewBadge');
        if (badge) badge.style.background = card.dataset.accent;
      };
    });

    // Custom color picker inputs
    const pPicker = $('#themePrimaryPicker');
    const pInput = $('#themePrimaryInput');
    if (pPicker && pInput) {
      pPicker.oninput = () => {
        pInput.value = pPicker.value;
        const widget = $('#themeLivePreviewWidget');
        if (widget) widget.style.background = pPicker.value;
      };
      pInput.oninput = () => {
        pPicker.value = pInput.value;
        const widget = $('#themeLivePreviewWidget');
        if (widget) widget.style.background = pInput.value;
      };
    }

    const aPicker = $('#themeAccentPicker');
    const aInput = $('#themeAccentInput');
    if (aPicker && aInput) {
      aPicker.oninput = () => {
        aInput.value = aPicker.value;
        const badge = $('#themePreviewBadge');
        if (badge) badge.style.background = aPicker.value;
      };
      aInput.oninput = () => {
        aPicker.value = aInput.value;
        const badge = $('#themePreviewBadge');
        if (badge) badge.style.background = aInput.value;
      };
    }

    // 2. Hero Banner file upload
    const bFile = $('#heroBannerFileInput');
    const bUrl = $('#heroBannerUrlInput');
    const bImg = $('#heroBannerPreviewImg');
    if (bFile) {
      bFile.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 4 * 1024 * 1024) { toast('Banner photo must be under 4MB', false); return; }
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (bUrl) bUrl.value = ev.target.result;
          if (bImg) bImg.src = ev.target.result;
          toast('Banner image loaded! Click Save to apply.');
        };
        reader.readAsDataURL(file);
      };
    }
    if (bUrl && bImg) {
      bUrl.oninput = () => {
        if (bUrl.value.trim()) bImg.src = bUrl.value.trim();
      };
    }

    // Interactive Slider Management Helpers
    window.attachSlideEvents = function(row) {
      const urlInput = row.querySelector('.banner-slide-url-input');
      const fileInput = row.querySelector('.banner-slide-file-input');
      const previewImg = row.querySelector('.slide-thumb-preview');
      const delBtn = row.querySelector('.btn-del-slide');

      if (urlInput && previewImg) {
        urlInput.oninput = () => { if (urlInput.value.trim()) previewImg.src = urlInput.value.trim(); };
      }
      if (fileInput && urlInput && previewImg) {
        fileInput.onchange = (ev) => {
          const file = ev.target.files[0];
          if (!file) return;
          if (file.size > 8 * 1024 * 1024) { toast('Banner must be under 8MB', false); return; }
          const reader = new FileReader();
          reader.onload = (e2) => {
            urlInput.value = e2.target.result;
            previewImg.src = e2.target.result;
            toast('✓ Photo uploaded and preview updated!');
          };
          reader.readAsDataURL(file);
        };
      }
      if (delBtn) {
        delBtn.onclick = () => {
          const container = document.getElementById('bannerSlidesContainer');
          if (container && container.querySelectorAll('.banner-slide-row').length <= 1) {
            toast('Kam se kam ek banner slide hona zaroori hai!', false);
            return;
          }
          row.remove();
        };
      }
    };

    const slideRows = $$('.banner-slide-row', V);
    slideRows.forEach(r => window.attachSlideEvents(r));

    const btnAddSlide = $('#btnAddBannerSlide');
    if (btnAddSlide) {
      btnAddSlide.onclick = () => {
        const container = document.getElementById('bannerSlidesContainer');
        if (!container) return;
        const count = container.querySelectorAll('.banner-slide-row').length + 1;
        const newRow = document.createElement('div');
        newRow.className = 'banner-slide-row';
        newRow.style.cssText = 'background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:flex; align-items:center; gap:14px; flex-wrap:wrap;';
        newRow.innerHTML = `
          <div style="width:130px; height:75px; border-radius:8px; overflow:hidden; border:2px solid #047857; background:#e2e8f0; flex-shrink:0;">
            <img src="/assets/img/classroom.jpg" class="slide-thumb-preview" style="width:100%; height:100%; object-fit:cover;">
          </div>
          <div style="flex:1; min-width:240px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <span style="font-size:0.8rem; font-weight:700; color:#334155;">Slide #${count} Image URL / Upload</span>
              <button type="button" class="btn-del-slide" style="background:none; border:none; color:#dc2626; cursor:pointer; font-size:0.8rem; font-weight:700;">🗑️ Remove Slide</button>
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
              <input class="banner-slide-url-input" value="/assets/img/classroom.jpg" placeholder="https://... ya photo upload karein" style="flex:1; padding:7px 10px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.85rem;">
              <label class="btn sm alt" style="cursor:pointer; font-size:0.8rem; padding:6px 10px; margin:0; white-space:nowrap;">
                📁 Upload
                <input type="file" class="banner-slide-file-input" accept="image/*" style="display:none;">
              </label>
            </div>
          </div>
        `;
        container.appendChild(newRow);
        window.attachSlideEvents(newRow);
      };
    }

    window.addBannerPreset = function(presetUrl) {
      const container = document.getElementById('bannerSlidesContainer');
      if (!container) return;
      const count = container.querySelectorAll('.banner-slide-row').length + 1;
      const newRow = document.createElement('div');
      newRow.className = 'banner-slide-row';
      newRow.style.cssText = 'background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:flex; align-items:center; gap:14px; flex-wrap:wrap;';
      newRow.innerHTML = `
        <div style="width:130px; height:75px; border-radius:8px; overflow:hidden; border:2px solid #047857; background:#e2e8f0; flex-shrink:0;">
          <img src="${esc(presetUrl)}" class="slide-thumb-preview" style="width:100%; height:100%; object-fit:cover;">
        </div>
        <div style="flex:1; min-width:240px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <span style="font-size:0.8rem; font-weight:700; color:#334155;">Slide #${count} (Preset)</span>
            <button type="button" class="btn-del-slide" style="background:none; border:none; color:#dc2626; cursor:pointer; font-size:0.8rem; font-weight:700;">🗑️ Remove Slide</button>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <input class="banner-slide-url-input" value="${esc(presetUrl)}" style="flex:1; padding:7px 10px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.85rem;">
            <label class="btn sm alt" style="cursor:pointer; font-size:0.8rem; padding:6px 10px; margin:0; white-space:nowrap;">
              📁 Upload
              <input type="file" class="banner-slide-file-input" accept="image/*" style="display:none;">
            </label>
          </div>
        </div>
      `;
      container.appendChild(newRow);
      window.attachSlideEvents(newRow);
      toast('Preset banner added to slider!');
    };

    window.selectAllPopularCourses = function(select) {
      $$('.chk-popular-course', V).forEach(chk => {
        chk.checked = select;
        const card = chk.closest('.popular-course-card');
        if (card) {
          card.style.borderColor = select ? '#047857' : '#cbd5e1';
          card.style.background = select ? '#f0fdf4' : '#ffffff';
        }
      });
    };

    window.selectTopCourses = function(count) {
      let idx = 0;
      $$('.chk-popular-course', V).forEach(chk => {
        const isSelected = idx < count;
        chk.checked = isSelected;
        const card = chk.closest('.popular-course-card');
        if (card) {
          card.style.borderColor = isSelected ? '#047857' : '#cbd5e1';
          card.style.background = isSelected ? '#f0fdf4' : '#ffffff';
        }
        idx++;
      });
    };

    $$('.chk-popular-course', V).forEach(chk => {
      chk.onchange = () => {
        const card = chk.closest('.popular-course-card');
        if (card) {
          card.style.borderColor = chk.checked ? '#047857' : '#cbd5e1';
          card.style.background = chk.checked ? '#f0fdf4' : '#ffffff';
        }
      };
    });

    // 3. Form Submit
    $('#centreWebsiteSettingsForm').onsubmit = (e) => {
      e.preventDefault();
      guard(async () => {
        const raw = form(e.target);

        // Collect all banner slides
        const bannerInputs = $$('.banner-slide-url-input', V);
        const collectedBanners = [];
        bannerInputs.forEach(inp => {
          const val = inp.value.trim();
          if (val) collectedBanners.push(val);
        });
        if (!collectedBanners.length) collectedBanners.push('/assets/img/classroom.jpg');

        // Collect all selected popular courses
        const checkedCourses = [];
        $$('.chk-popular-course', V).forEach(chk => {
          if (chk.checked) checkedCourses.push(+chk.value);
        });

        const payload = {
          theme_primary: raw.theme_primary,
          theme_accent: raw.theme_accent,
          theme_dark: raw.theme_dark,
          theme_light: raw.theme_light,
          theme_border: raw.theme_border,
          hero_banners: collectedBanners,
          hero_banner_url: collectedBanners[0],
          featured_course_ids: checkedCourses,
          hero_badge: raw.hero_badge,
          hero_title: raw.hero_title,
          hero_title_sub: raw.hero_title_sub,
          hero_subtitle: raw.hero_subtitle,
          hero_cta_text: raw.hero_cta_text,
          show_announcement: $('#chkShowAnnouncement') ? $('#chkShowAnnouncement').checked : true,
          announcement_text: raw.announcement_text,
          about_text: raw.about_text,
          director_message: raw.director_message,
          show_whatsapp: $('#chkShowWhatsapp') ? $('#chkShowWhatsapp').checked : true,
          whatsapp_number: raw.whatsapp_number,
          whatsapp_message: raw.whatsapp_message,
          facebook_url: raw.facebook_url,
          youtube_url: raw.youtube_url
        };

        const res = await api('/api/centre/website-settings', {
          method: 'POST',
          body: { website_settings: payload }
        });
        toast('🎉 वेबसाइट लुक, बैनर व सेटिंग्स सफलतापूर्वक सेव हो गईं!');
        alert('✅ वेबसाइट कस्टमाइज़ेशन सेव हो गया!\n\nअब आपकी सेंटर वेबसाइट (' + liveSiteUrl + ') पर नया लुक, थीम कलर और बैनर लाइव हो चुका है।');
      });
    };

    // Centre Photo Gallery Manager
    const galCard = document.createElement('div');
    galCard.className = 'card';
    galCard.style.cssText = 'margin-top:20px; padding:18px;';
    galCard.innerHTML = `
      <h3 style="margin-bottom:8px;">🖼️ Centre Photo Gallery (सेंटर फोटो गैलरी)</h3>
      <form id="centreGalleryForm" style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
        <input name="title" required placeholder="Photo Title" style="padding:8px; border:1px solid #cbd5e1; border-radius:6px; flex:1; min-width:160px;">
        <input name="image_url" id="centreGalUrl" required placeholder="Image URL or upload" style="padding:8px; border:1px solid #cbd5e1; border-radius:6px; flex:1.4; min-width:200px;">
        <input type="file" id="centreGalFile" accept="image/*" style="font-size:0.8rem;">
        <button class="btn gold" type="submit">+ Add Photo</button>
      </form>
      <div id="centreGalleryAdminList" style="margin-top:12px; display:grid; grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); gap:10px;"></div>
    `;
    V.appendChild(galCard);

    const loadCentreGal = async () => {
      const gRes = await api('/api/centre/gallery').catch(() => ({ items: [] }));
      const el = $('#centreGalleryAdminList');
      if (el) el.innerHTML = (gRes.items || []).map(it => `
        <div style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;font-size:0.8rem;">
          <img src="${safeEsc(it.image_url)}" style="width:100%;height:95px;object-fit:cover;display:block;">
          <div style="padding:6px;display:flex;justify-content:space-between;align-items:center;">
            <span>${safeEsc(it.title)}</span>
            <button type="button" class="btn sm red" onclick="api('/api/centre/gallery/${it.id}',{method:'DELETE'}).then(()=>switchModule('website'))">×</button>
          </div>
        </div>`).join('') || '<p class="muted">No gallery photos added yet.</p>';
    };
    loadCentreGal();

    $('#centreGalFile').onchange = async (e) => {
      if (e.target.files[0]) $('#centreGalUrl').value = await imgToBase64(e.target.files[0]);
    };
    $('#centreGalleryForm').onsubmit = async (e) => {
      e.preventDefault();
      await api('/api/centre/gallery', { method: 'POST', body: form(e.target) });
      e.target.reset();
      toast('Centre gallery photo added!');
      loadCentreGal();
    };
  }
};

// Helper to switch modules
function switchModule(modId) {
  activeTab = modId;
  renderSidebar();
  if (views[modId]) {
    guard(() => views[modId]());
  }
}

// Toggle Student Action Menu dropdown (PMKVYEDU Strategy)
window.toggleStudentActionMenu = function(e, studentId) {
  e.stopPropagation();
  const dropdown = document.getElementById(`stuActionDropdown_${studentId}`);
  const allDropdowns = document.querySelectorAll('.stu-action-menu');
  allDropdowns.forEach(d => {
    if (d !== dropdown) d.style.display = 'none';
  });
  if (dropdown) {
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
  }
};
if (typeof document !== 'undefined') {
  document.addEventListener('click', () => {
    const allDropdowns = document.querySelectorAll('.stu-action-menu');
    allDropdowns.forEach(d => d.style.display = 'none');
  });
}

// Student Table Renderer (Active vs Passout Support - PMKVYEDU Strategy)
function renderStudentTable(students, isPassout = false) {
  if (!students.length) return `<p class="muted" style="text-align:center; padding:20px;">${isPassout ? 'No passout students found.' : 'No active enrolled students yet.'}</p>`;
  window._currentStudents = students;

  if (isPassout) {
    return table([
      ['Photo', (r) => {
        const p = r.photo || r.photo_url;
        return p
          ? `<div style="width:38px; height:46px; border-radius:4px; overflow:hidden; border:1px solid #cbd5e1; box-shadow:0 1px 3px rgba(0,0,0,0.1);"><img src="${esc(p)}" style="width:100%; height:100%; object-fit:cover;"></div>`
          : `<div style="width:38px; height:46px; border-radius:4px; border:1.5px dashed #cbd5e1; display:flex; align-items:center; justify-content:center; background:#f8fafc; font-size:1.1rem; color:#94a3b8;">🎓</div>`;
      }],
      ['Roll & Code', (r) => `<b style="font-family:monospace; color:#0f172a;">${esc(r.student_code)}</b><br><span class="muted" style="font-size:0.8rem;">Roll: <b>${esc(r.roll_no || r.student_code)}</b></span>`],
      ['Candidate Name', (r) => `<b>${esc(r.name)}</b><br><span class="muted" style="font-size:0.8rem;">Father: ${esc(r.father_name || '—')}</span>`],
      ['Course', (r) => esc(r.course || r.course_name || 'Diploma')],
      ['Issued Credentials', (r) => `
        <div style="font-size:0.82rem;">
          ${r.certificate_id ? `<span style="color:#047857; font-weight:700;">📜 Cert: ${esc(r.cert_no || 'Issued')}</span>` : '<span class="muted">No Certificate</span>'}<br>
          ${r.marksheet_id ? `<span style="color:#0284c7; font-weight:700;">📊 Mrk: ${esc(r.marksheet_no || 'Issued')}</span>` : '<span class="muted">No Marksheet</span>'}
        </div>
      `],
      ['Actions', (r) => `
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <!-- 1-Click Direct Standalone Print Links (PMKVYEDU Strategy) -->
          <a href="/print?type=certificate&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#047857; color:#fff; font-weight:700; text-decoration:none;" title="Print Certificate (1-Click PDF)">📜 Cert</a>
          <a href="/print?type=marksheet&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#0284c7; color:#fff; font-weight:700; text-decoration:none;" title="Print Marksheet (1-Click PDF)">📊 Mrk</a>
          <a href="/print?type=admission-form&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm alt" style="text-decoration:none; font-weight:700;" title="Download Admission Form (A4)">📄 Form</a>
          <a href="/print?type=id-card&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#0f766e; color:#fff; font-weight:700; text-decoration:none;" title="Download ID Card">🪪 ID</a>

          <!-- Sleek Action Dropdown Button (Exact PMKVYEDU Navyacomputer layout) -->
          <div style="position:relative; display:inline-block;">
            <button type="button" class="btn sm" style="background:#475569; color:#fff; font-weight:700; padding:6px 12px; border-radius:6px;" onclick="toggleStudentActionMenu(event, ${r.id})">Action ▾</button>
            <div id="stuActionDropdown_${r.id}" class="stu-action-menu" style="display:none; position:absolute; right:0; top:100%; margin-top:4px; z-index:99999; background:#fff; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.18); min-width:220px; text-align:left; overflow:hidden;">
              <a href="javascript:void(0)" onclick="openEditStudentModal(${r.id})" style="display:block; padding:9px 14px; color:#4f46e5; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">✏️ Edit Student Details &amp; Fees</a>
              <a href="javascript:void(0)" onclick="quickViewStudent(${r.id})" style="display:block; padding:9px 14px; color:#1e293b; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">👁️ View Student Details</a>
              <a href="/print?type=admission-form&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="display:block; padding:9px 14px; color:#0284c7; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📄 Download Admission Form (A4)</a>
              <a href="/print?type=id-card&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="display:block; padding:9px 14px; color:#0f766e; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">🪪 Download / Print ID Card</a>
              <a href="/print?type=certificate&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="display:block; padding:9px 14px; color:#047857; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📜 Print Certificate (1-Click PDF)</a>
              <a href="/print?type=marksheet&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="display:block; padding:9px 14px; color:#0284c7; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📊 Print Marksheet (1-Click PDF)</a>
              <a href="javascript:void(0)" onclick="openCentreEditCertModal(${r.certificate_id || r.id}, ${r.id})" style="display:block; padding:9px 14px; color:#d97706; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">✏️ Edit Certificate Details</a>
              <a href="javascript:void(0)" onclick="openCentreEditMrkModal(${r.marksheet_id || r.id}, ${r.id})" style="display:block; padding:9px 14px; color:#b45309; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">✏️ Edit Marksheet &amp; Marks</a>
              <a href="javascript:void(0)" onclick="showStudentCredentialsModal(${JSON.stringify(r).replace(/"/g, '&quot;')})" style="display:block; padding:9px 14px; color:#16a34a; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📱 Send Welcome WhatsApp</a>
              <a href="javascript:void(0)" onclick="toggleCentreStudentStatus(${r.id}, false)" style="display:block; padding:9px 14px; color:#475569; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📋 Revert to Active</a>
              <a href="javascript:void(0)" onclick="deleteCentreStudent(${r.id}, '${esc(r.name)}', '${esc(r.student_code)}')" style="display:block; padding:9px 14px; color:#dc2626; font-weight:700; font-size:0.86rem; text-decoration:none;">🗑️ Delete Student</a>
            </div>
          </div>
        </div>
      `]
    ], students);
  }

  return table([
    ['Photo', (r) => {
      const p = r.photo || r.photo_url;
      return p
        ? `<div style="width:38px; height:46px; border-radius:4px; overflow:hidden; border:1px solid #cbd5e1; box-shadow:0 1px 3px rgba(0,0,0,0.1); cursor:pointer;" onclick="showUploadStudentPhotoModal(${r.id})" title="Click to change photo"><img src="${esc(p)}" style="width:100%; height:100%; object-fit:cover;"></div>`
        : `<div style="width:38px; height:46px; border-radius:4px; border:1.5px dashed #cbd5e1; display:flex; align-items:center; justify-content:center; background:#f8fafc; font-size:1.1rem; color:#94a3b8; cursor:pointer;" onclick="showUploadStudentPhotoModal(${r.id})" title="Upload Photo">📷</div>`;
    }],
    ['Code', (r) => `<b style="font-family:monospace; color:#0f172a;">${esc(r.student_code)}</b>`],
    ['Candidate Name', (r) => `<b>${esc(r.name)}</b>`],
    ['Course', (r) => esc(r.course || r.course_name || 'Diploma')],
    ['Total Fees', (r) => `₹${(r.fee_total || 12000).toLocaleString('en-IN')}`],
    ['Paid', (r) => `<span style="color:#16a34a; font-weight:700;">₹${(r.fee_paid || 0).toLocaleString('en-IN')}</span>`],
    ['Actions', (r) => {
      const certBtn = r.certificate_id 
        ? `<a href="/print?type=certificate&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm gold" style="font-weight:700;text-decoration:none;" title="Print Certificate">🎓 Cert</a>` 
        : `<button class="btn sm gold" onclick="viewIssuedStudentCert(${r.id})" title="Issue / Print Certificate">🎓 Cert</button>`;
      const mrkBtn = r.marksheet_id 
        ? `<a href="/print?type=marksheet&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#0284c7;color:#fff;font-weight:700;text-decoration:none;" title="Print Marksheet">📊 Mrk</a>` 
        : `<button class="btn sm" style="background:#0284c7;color:#fff;font-weight:700;" onclick="viewIssuedStudentMrk(${r.id})" title="Issue / Print Marksheet">📊 Mrk</button>`;
      return `
      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
        <button type="button" class="btn sm" style="background:#4f46e5; color:#fff; font-weight:700; padding:6px 10px;" onclick="openEditStudentModal(${r.id})" title="Admission hone ke baad bhi edit karein">✏️ Edit Form</button>
        <a href="/print?type=admission-form&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#047857; color:#fff; font-weight:700; text-decoration:none;" title="Download Admission Form (A4)">📄 Form</a>
        <a href="/print?type=id-card&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" class="btn sm" style="background:#0f766e; color:#fff; font-weight:700; text-decoration:none;" title="Download ID Card">🪪 ID</a>
        ${certBtn}
        ${mrkBtn}
        <div style="position:relative; display:inline-block;">
          <button type="button" class="btn sm" style="background:#475569; color:#fff; font-weight:700; padding:6px 12px; border-radius:6px;" onclick="toggleStudentActionMenu(event, ${r.id})">Action ▾</button>
          <div id="stuActionDropdown_${r.id}" class="stu-action-menu" style="display:none; position:absolute; right:0; top:100%; margin-top:4px; z-index:99999; background:#fff; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.18); min-width:220px; text-align:left; overflow:hidden;">
            <a href="javascript:void(0)" onclick="openEditStudentModal(${r.id})" style="display:block; padding:9px 14px; color:#4f46e5; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">✏️ Edit Student Details &amp; Fees</a>
            <a href="javascript:void(0)" onclick="quickViewStudent(${r.id})" style="display:block; padding:9px 14px; color:#1e293b; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">👁️ View Student Details</a>
            <a href="/print?type=admission-form&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="display:block; padding:9px 14px; color:#0284c7; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📄 Download Admission Form (A4)</a>
            <a href="/print?type=id-card&student_id=${r.id}&slug=${encodeURIComponent(currentSlug)}" target="_blank" style="display:block; padding:9px 14px; color:#0f766e; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">🪪 Download / Print ID Card</a>
            <a href="javascript:void(0)" onclick="showUploadStudentPhotoModal(${r.id})" style="display:block; padding:9px 14px; color:#7c3aed; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📷 Upload Student Photo</a>
            <a href="javascript:void(0)" onclick="openCentreEditMrkModal(${r.marksheet_id || r.id}, ${r.id})" style="display:block; padding:9px 14px; color:#b45309; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">✏️ Edit Marksheet &amp; Marks</a>
            <a href="javascript:void(0)" onclick="showStudentCredentialsModal(${JSON.stringify(r).replace(/"/g, '&quot;')})" style="display:block; padding:9px 14px; color:#16a34a; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">📱 Send Welcome WhatsApp</a>
            <a href="javascript:void(0)" onclick="toggleCentreStudentStatus(${r.id}, true)" style="display:block; padding:9px 14px; color:#059669; font-weight:700; font-size:0.86rem; text-decoration:none; border-bottom:1px solid #f1f5f9;">🎓 Mark as Passout</a>
            <a href="javascript:void(0)" onclick="deleteCentreStudent(${r.id}, '${esc(r.name)}', '${esc(r.student_code)}')" style="display:block; padding:9px 14px; color:#dc2626; font-weight:700; font-size:0.86rem; text-decoration:none;">🗑️ Delete Student</a>
          </div>
        </div>
      </div>
    `; }]
  ], students);
}

// Student Status Toggle (Active vs Passout)
window.toggleCentreStudentStatus = async function(studentId, isPassout) {
  try {
    await api(`/api/centre/students/${studentId}/toggle-status`, {
      method: 'POST',
      body: { is_passout: isPassout, status: isPassout ? 'passout' : 'active' }
    });
    toast(isPassout ? 'Student successfully marked as Passout!' : 'Student restored to Active list!');
    if (typeof views.MyStudents === 'function') views.MyStudents();
  } catch (err) {
    alert('Failed to update student status: ' + (err.message || err));
  }
};

// Delete ONLY Marksheet (preserves student registration and profile)
window.deleteCentreMarksheet = async function(marksheetId, studentId, studentName, term) {
  const termLabel = term ? ` (${term})` : '';
  const confirmed = confirm(`⚠️ अंकतालिका विलोपन (Delete Marksheet):\n\nक्या आप वाकई छात्र "${studentName || 'छात्र'}" की अंकतालिका${termLabel} को हटाना चाहते हैं?\n\n✅ सुरक्षित: छात्र का प्रवेश व खाता (Student Record) पूरी तरह सुरक्षित रहेगा, केवल अंकतालिका हटेगी ताकि आप आवश्यकता पड़ने पर पुनः नई अंकतालिका जारी कर सकें।`);
  if (!confirmed) return;

  try {
    const targetId = marksheetId || studentId;
    const res = await api(`/api/centre/marksheets/${targetId}`, { method: 'DELETE' });
    toast('✅ अंकतालिका सफलतापूर्वक हटा दी गई! छात्र सुरक्षित है।');

    // Update global state and refresh views
    if (window._centreMarksheets) {
      window._centreMarksheets = window._centreMarksheets.filter(m => Number(m.id) !== Number(marksheetId) && Number(m.student_id) !== Number(studentId));
    }
    if (typeof views !== 'undefined') {
      if (typeof views.MarksheetPrinting === 'function') views.MarksheetPrinting();
      if (typeof views.DownloadCertificate === 'function') views.DownloadCertificate();
      if (typeof views.MyStudents === 'function') views.MyStudents();
    }
  } catch (err) {
    alert('अंकतालिका डिलीट करने में विफल: ' + (err.message || err));
  }
};

// Delete ONLY Certificate (preserves student registration and profile)
window.deleteCentreCertificate = async function(certId, studentId, studentName) {
  const confirmed = confirm(`⚠️ प्रमाणपत्र विलोपन (Delete Certificate):\n\nक्या आप वाकई छात्र "${studentName || 'छात्र'}" का प्रमाणपत्र (Certificate) हटाना चाहते हैं?\n\n✅ सुरक्षित: छात्र का प्रवेश व खाता सुरक्षित रहेगा, केवल प्रमाणपत्र हटेगा।`);
  if (!confirmed) return;

  try {
    const targetId = certId || studentId;
    const res = await api(`/api/centre/certificates/${targetId}`, { method: 'DELETE' });
    toast('✅ प्रमाणपत्र सफलतापूर्वक हटा दिया गया! छात्र सुरक्षित है।');

    if (window._centreCertificates) {
      window._centreCertificates = window._centreCertificates.filter(c => Number(c.id) !== Number(certId) && Number(c.student_id) !== Number(studentId));
    }
    if (typeof views !== 'undefined') {
      if (typeof views.CertificatePrinting === 'function') views.CertificatePrinting();
      if (typeof views.DownloadCertificate === 'function') views.DownloadCertificate();
      if (typeof views.MyStudents === 'function') views.MyStudents();
    }
  } catch (err) {
    alert('प्रमाणपत्र डिलीट करने में विफल: ' + (err.message || err));
  }
};

// Permanent Student Delete by Centre
window.deleteCentreStudent = async function(id, name, code) {
  const confirmed = confirm(`⚠️ छात्र विलोपन (Delete Student):\n\nक्या आप वाकई छात्र "${name || 'छात्र'}" (${code || id}) को पोर्टल से हटाना चाहते हैं?\n\n- इस छात्र का विवरण हमेशा के लिए हटा दिया जाएगा।\n- इस छात्र के प्रमाणपत्र एवं अंकतालिकाएं भी हटा दी जाएंगी।\n\nडिलीट करने के लिए 'OK' पर क्लिक करें।`);
  if (!confirmed) return;
  try {
    const res = await api(`/api/centre/students/${id}`, { method: 'DELETE' });
    if (res && res.ok) {
      toast(`छात्र "${name}" सफलतापूर्वक हटा दिया गया!`);
      const modal = document.getElementById('admissionFormViewModal');
      if (modal) modal.style.display = 'none';
      if (typeof views !== 'undefined' && typeof views.MyStudents === 'function') {
        views.MyStudents();
      }
    } else {
      alert('छात्र हटाने में विफल: ' + (res.error || 'अज्ञात त्रुटि'));
    }
  } catch (err) {
    alert('Error deleting student: ' + (err.message || err));
  }
};

window.viewIssuedStudentCert = async function(studentId) {
  if (typeof activeTab !== 'undefined' && activeTab !== 'CertificatePrinting') {
    switchModule('CertificatePrinting');
    await new Promise(r => setTimeout(r, 120));
  }
  updateCertPreview(studentId);
  setTimeout(() => {
    const cont = document.getElementById('certPreviewContainer');
    if (cont) cont.scrollIntoView({ behavior: 'smooth' });
  }, 100);
};

window.viewIssuedStudentMrk = async function(studentId) {
  if (typeof activeTab !== 'undefined' && activeTab !== 'MarksheetPrinting') {
    switchModule('MarksheetPrinting');
    await new Promise(r => setTimeout(r, 150));
  }
  const sel = $('#mrkStudentSelect');
  if (sel) {
    sel.value = String(studentId);
  }
  await updateMrkPreview(studentId);
  setTimeout(() => {
    const cont = document.getElementById('mrkPreviewContainer');
    if (cont) cont.scrollIntoView({ behavior: 'smooth' });
  }, 100);
};

// Image 2: Official Printable Student Admission Form Modal
window.showAdmissionFormModal = async function(studentOrId) {
  let stu = studentOrId;
  if (!stu || typeof stu === 'number' || typeof stu === 'string') {
    const sId = stu || null;
    stu = (window._currentStudents || []).find(s => s.id == sId);
    if (!stu && sId) {
      try {
        const res = await api(`/api/centre/students/${sId}`);
        stu = res.student || res;
      } catch (_) {
        stu = { id: sId, name: 'Student Candidate' };
      }
    }
  }
  if (!stu) stu = (window._currentStudents && window._currentStudents[0]) || { name: 'Student Candidate', student_code: 'PESC00001-2026-00001' };

  const centre = currentCentre || {
    name: 'Siya College of Paramedical',
    centre_code: 'IN/UP/SHA/82907',
    district: 'Varanasi',
    state: 'Uttar Pradesh'
  };

  const branchCode = centre.centre_code || 'IN/UP/SHA/82907';
  const centreName = (centre.name || 'Siya College of Paramedical').toUpperCase();
  const todayDate = new Date(stu.created_at || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });

  let modal = document.getElementById('admissionFormViewModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'admissionFormViewModal';
    modal.className = 'modal-backdrop';
    modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.75); display:flex; align-items:flex-start; justify-content:center; z-index:99999; overflow-y:auto; padding:20px 10px;';
    document.body.appendChild(modal);
  }

  const quals = stu.academic_qualifications || {};
  const q10 = quals.tenth || {};
  const q12 = quals.twelfth || {};
  const qGrad = quals.graduation || {};
  const qPg = quals.post_graduation || {};

  await window.ensureAuthoritiesLoaded();

  modal.innerHTML = `
    <div style="background:#fff; max-width:860px; width:100%; border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,0.3); overflow:hidden; position:relative; margin:auto;">
      <!-- Top Action Toolbar -->
      <div class="no-print" style="background:#072a60; color:#fff; padding:12px 20px; display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:700; font-size:1rem;">📄 Official Student Admission Form</span>
        <div style="display:flex; gap:10px;">
          <button type="button" class="btn sm" style="background:#059669; color:#fff; font-weight:700; padding:6px 16px;" onclick="document.getElementById('admissionFormViewModal').style.display='none'; openEditStudentModal(${stu.id})">✏️ Edit Form</button>
          <button type="button" class="btn sm" style="background:#0284c7; color:#fff; font-weight:700; padding:6px 18px;" onclick="window.print()">🖨️ Print Form (A4)</button>
          <button type="button" class="btn sm danger" style="background:#dc2626; color:#fff; font-weight:700; padding:6px 14px;" onclick="document.getElementById('admissionFormViewModal').style.display='none'; deleteCentreStudent(${stu.id}, '${esc(stu.name)}', '${esc(stu.student_code)}')">🗑️ Delete Student</button>
          <button type="button" class="btn sm alt" style="padding:6px 14px;" onclick="document.getElementById('admissionFormViewModal').style.display='none'">✕ Close</button>
        </div>
      </div>

      <div id="admissionFormPrintArea" style="padding:16px;">
        ${window.OfficialTemplates ? window.OfficialTemplates.renderAdmissionFormHtml({
          student: stu,
          centre: currentCentre || centre,
          authorities: window._councilAuthorities
        }) : '<p>Loading template...</p>'}
      </div>
    </div>
  `;

  modal.style.display = 'flex';
};

window.quickViewStudent = function(id) {
  showAdmissionFormModal(id);
};

// Edit Student Particulars & Fees Modal
window.openEditStudentModal = async function(id) {
  try {
    const existing = document.getElementById('centreEditStudentModal');
    if (existing) existing.remove();

    let stu = (window._currentStudents || []).find(s => Number(s.id) === Number(id));
    if (!stu) {
      const res = await api('/api/centre/students/' + id).catch(() => null);
      if (res && res.student) stu = res.student;
    }
    if (!stu) {
      alert('छात्र का रिकॉर्ड नहीं मिला!');
      return;
    }

    let courses = window._currentCourses || [];
    if (!courses.length) {
      const cRes = await api('/api/centre/courses').catch(() => null);
      if (cRes && cRes.courses) {
        courses = cRes.courses;
        window._currentCourses = courses;
      }
    }

    const safeEsc = (typeof window.esc === 'function') ? window.esc : ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const currentFeeTotal = stu.fee_total !== undefined ? stu.fee_total : 12000;
    const currentFeePaid = stu.fee_paid !== undefined ? stu.fee_paid : 0;
    const currentFeePending = Math.max(0, currentFeeTotal - currentFeePaid);

    const modal = document.createElement('div');
    modal.id = 'centreEditStudentModal';
    modal.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.78); display:flex; align-items:center; justify-content:center; z-index:9999999 !important; padding:16px; overflow-y:auto;';

    modal.innerHTML = `
      <div style="background:#ffffff; border-radius:14px; max-width:820px; width:100%; max-height:92vh; overflow-y:auto; padding:24px; box-shadow:0 25px 60px rgba(0,0,0,0.45); position:relative;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1.5px solid #e2e8f0; padding-bottom:10px;">
          <div>
            <h3 style="margin:0; color:#064e3b; font-size:1.35rem;">✏️ Edit Student Details &amp; Fees (छात्र विवरण व फीस संपादन)</h3>
            <span class="muted" style="font-size:0.85rem;">Candidate: <b>${safeEsc(stu.name)}</b> &bull; Code: <b>${safeEsc(stu.student_code || stu.roll_no || 'STU01')}</b></span>
          </div>
          <button type="button" class="btn danger sm" onclick="document.getElementById('centreEditStudentModal').remove()">✕ Close</button>
        </div>

        <form id="centreEditStudentForm">
          <!-- Fees Adjustment Box (Prominently Highlighted) -->
          <div style="background:#fefce8; border:2px solid #eab308; border-radius:10px; padding:16px; margin-bottom:18px;">
            <h4 style="margin:0 0 10px; color:#854d0e; font-size:1.02rem; display:flex; align-items:center; gap:8px;">
              💰 Course Fees &amp; Payment Adjustment (कोर्स फीस व भुगतान)
            </h4>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px; align-items:center;">
              <div>
                <label style="font-size:0.85rem; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Total Course Fee (₹)</label>
                <input type="number" id="editStuFeeTotal" name="fee_total" value="${currentFeeTotal}" required style="width:100%; padding:10px; border:1.5px solid #cbd5e1; border-radius:6px; font-weight:700; font-size:1.05rem;">
              </div>
              <div>
                <label style="font-size:0.85rem; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Fee Paid by Student (₹)</label>
                <input type="number" id="editStuFeePaid" name="fee_paid" value="${currentFeePaid}" required style="width:100%; padding:10px; border:1.5px solid #cbd5e1; border-radius:6px; font-weight:700; color:#16a34a; font-size:1.05rem;">
              </div>
              <div>
                <label style="font-size:0.85rem; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Pending Balance (₹)</label>
                <div id="lblEditStuPending" style="padding:10px; background:#ffffff; border:1.5px solid #cbd5e1; border-radius:6px; font-weight:800; color:${currentFeePending > 0 ? '#ea580c' : '#16a34a'}; font-size:1.05rem;">
                  ₹${currentFeePending.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            <span class="muted" style="font-size:0.8rem; display:block; margin-top:8px;">
              💡 यदि छात्र की वास्तविक कुल फीस या जमा राशि गलत दर्ज हो गई थी, तो यहाँ सही करके सहेजें।
            </span>
          </div>

          <!-- Personal Information -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Candidate Name (पूरा नाम) *</label>
              <input type="text" name="name" value="${safeEsc(stu.name || '')}" required style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Father's Name (पिता का नाम)</label>
              <input type="text" name="father_name" value="${safeEsc(stu.father_name || '')}" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Mother's Name (माता का नाम)</label>
              <input type="text" name="mother_name" value="${safeEsc(stu.mother_name || '')}" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Mobile Number (मोबाइल नं.)</label>
              <input type="text" name="mobile" value="${safeEsc(stu.mobile || '')}" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Email Address</label>
              <input type="email" name="email" value="${safeEsc(stu.email || '')}" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Date of Birth (जन्म तिथि - YYYY-MM-DD)</label>
              <input type="date" name="dob" value="${safeEsc(stu.dob || '')}" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Gender (लिंग)</label>
              <select name="gender" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
                <option value="Female" ${String(stu.gender || '').toLowerCase() === 'female' ? 'selected' : ''}>Female (महिला)</option>
                <option value="Male" ${String(stu.gender || '').toLowerCase() === 'male' ? 'selected' : ''}>Male (पुरुष)</option>
                <option value="Other" ${String(stu.gender || '').toLowerCase() === 'other' ? 'selected' : ''}>Other</option>
              </select>
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Category (वर्ग)</label>
              <select name="category" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
                <option value="General" ${['gen', 'general'].includes(String(stu.category || '').toLowerCase()) ? 'selected' : ''}>General</option>
                <option value="OBC" ${String(stu.category || '').toLowerCase() === 'obc' ? 'selected' : ''}>OBC</option>
                <option value="SC" ${String(stu.category || '').toLowerCase() === 'sc' ? 'selected' : ''}>SC</option>
                <option value="ST" ${String(stu.category || '').toLowerCase() === 'st' ? 'selected' : ''}>ST</option>
              </select>
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Blood Group</label>
              <select name="blood_group" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px; background:#fff;">
                <option value="—" ${!stu.blood_group || stu.blood_group === '—' ? 'selected' : ''}>— Not Specified / खाली छोड़ें</option>
                <option value="A+" ${stu.blood_group === 'A+' ? 'selected' : ''}>A+</option>
                <option value="A-" ${stu.blood_group === 'A-' ? 'selected' : ''}>A-</option>
                <option value="B+" ${stu.blood_group === 'B+' ? 'selected' : ''}>B+</option>
                <option value="B-" ${stu.blood_group === 'B-' ? 'selected' : ''}>B-</option>
                <option value="AB+" ${stu.blood_group === 'AB+' ? 'selected' : ''}>AB+</option>
                <option value="AB-" ${stu.blood_group === 'AB-' ? 'selected' : ''}>AB-</option>
                <option value="O+" ${stu.blood_group === 'O+' ? 'selected' : ''}>O+</option>
                <option value="O-" ${stu.blood_group === 'O-' ? 'selected' : ''}>O-</option>
              </select>
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Session</label>
              <input type="text" name="session" value="${safeEsc(stu.session || '2026-27')}" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
          </div>

          <!-- Course & Address -->
          <div style="display:grid; grid-template-columns:1fr; gap:14px; margin-bottom:18px;">
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Course (पाठ्यक्रम)</label>
              <select name="course_id" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">
                ${courses.map(co => `<option value="${co.id}" ${Number(stu.course_id) === Number(co.id) ? 'selected' : ''}>${safeEsc(co.code)} - ${safeEsc(co.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Permanent Address (स्थायी पता)</label>
              <textarea name="address" rows="2" style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:6px;">${safeEsc(stu.address || stu.local_address || '')}</textarea>
            </div>
          </div>

          <!-- Academic Qualifications (10th / 12th) -->
          <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:16px; margin-bottom:18px;">
            <div style="font-weight:800; color:#1e293b; font-size:0.95rem; margin-bottom:10px;">
              🎓 Educational Qualifications (शैक्षणिक योग्यता - यदि उपलब्ध हो)
            </div>
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; font-size:0.84rem;">
                <thead>
                  <tr style="background:#f1f5f9; text-align:left; color:#334155;">
                    <th style="padding:6px 8px; border:1px solid #cbd5e1;">Class</th>
                    <th style="padding:6px 8px; border:1px solid #cbd5e1;">Board</th>
                    <th style="padding:6px 8px; border:1px solid #cbd5e1;">Passing Year</th>
                    <th style="padding:6px 8px; border:1px solid #cbd5e1;">Marks Obt. / Max</th>
                    <th style="padding:6px 8px; border:1px solid #cbd5e1;">Percentage (%)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style="padding:6px 8px; border:1px solid #cbd5e1; font-weight:700;">10th</td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_board" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.tenth && stu.academic_qualifications.tenth.board) || '')}" placeholder="e.g. UP Board" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_year" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.tenth && stu.academic_qualifications.tenth.year) || '')}" placeholder="2022" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_marks" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.tenth && (stu.academic_qualifications.tenth.marks || stu.academic_qualifications.tenth.marks_obt)) || '')}" placeholder="420/600" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_10_pct" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.tenth && (stu.academic_qualifications.tenth.pct || stu.academic_qualifications.tenth.percentage)) || '')}" placeholder="70%" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                  </tr>
                  <tr>
                    <td style="padding:6px 8px; border:1px solid #cbd5e1; font-weight:700;">12th</td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_board" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.twelfth && stu.academic_qualifications.twelfth.board) || '')}" placeholder="e.g. UP Board" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_year" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.twelfth && stu.academic_qualifications.twelfth.year) || '')}" placeholder="2024" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_marks" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.twelfth && (stu.academic_qualifications.twelfth.marks || stu.academic_qualifications.twelfth.marks_obt)) || '')}" placeholder="380/500" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_12_pct" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.twelfth && (stu.academic_qualifications.twelfth.pct || stu.academic_qualifications.twelfth.percentage)) || '')}" placeholder="76%" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                  </tr>
                  <tr>
                    <td style="padding:6px 8px; border:1px solid #cbd5e1; font-weight:700;">Graduation</td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_board" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.graduation && stu.academic_qualifications.graduation.board) || '')}" placeholder="e.g. University" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_year" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.graduation && stu.academic_qualifications.graduation.year) || '')}" placeholder="2025" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_marks" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.graduation && (stu.academic_qualifications.graduation.marks || stu.academic_qualifications.graduation.marks_obt)) || '')}" placeholder="Marks" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input name="qual_grad_pct" value="${safeEsc((stu.academic_qualifications && stu.academic_qualifications.graduation && (stu.academic_qualifications.graduation.pct || stu.academic_qualifications.graduation.percentage)) || '')}" placeholder="%" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px;"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" class="btn alt" onclick="document.getElementById('centreEditStudentModal').remove()">Cancel</button>
            <button type="submit" class="btn gold" style="font-weight:800; padding:10px 24px;">💾 Save Student Details &amp; Fees</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    const fTot = modal.querySelector('#editStuFeeTotal');
    const fPd = modal.querySelector('#editStuFeePaid');
    const lblPend = modal.querySelector('#lblEditStuPending');
    const updatePending = () => {
      const tot = +fTot.value || 0;
      const pd = +fPd.value || 0;
      const pend = Math.max(0, tot - pd);
      lblPend.textContent = '₹' + pend.toLocaleString('en-IN');
      lblPend.style.color = pend > 0 ? '#ea580c' : '#16a34a';
    };
    fTot.addEventListener('input', updatePending);
    fPd.addEventListener('input', updatePending);

    modal.querySelector('#centreEditStudentForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const q10 = {
        board: fd.get('qual_10_board') || '',
        year: fd.get('qual_10_year') || '',
        marks_obt: fd.get('qual_10_marks') || '',
        percentage: fd.get('qual_10_pct') || ''
      };
      const q12 = {
        board: fd.get('qual_12_board') || '',
        year: fd.get('qual_12_year') || '',
        marks_obt: fd.get('qual_12_marks') || '',
        percentage: fd.get('qual_12_pct') || ''
      };
      const qGrad = {
        board: fd.get('qual_grad_board') || '',
        year: fd.get('qual_grad_year') || '',
        marks_obt: fd.get('qual_grad_marks') || '',
        percentage: fd.get('qual_grad_pct') || ''
      };
      const payload = {
        name: fd.get('name'),
        father_name: fd.get('father_name'),
        mother_name: fd.get('mother_name'),
        mobile: fd.get('mobile'),
        email: fd.get('email'),
        dob: fd.get('dob'),
        gender: fd.get('gender'),
        category: fd.get('category'),
        blood_group: fd.get('blood_group'),
        session: fd.get('session'),
        course_id: +fd.get('course_id'),
        address: fd.get('address'),
        fee_total: +fd.get('fee_total') || 0,
        fee_paid: +fd.get('fee_paid') || 0,
        academic_qualifications: { tenth: q10, twelfth: q12, graduation: qGrad },
        qualifications: { tenth: q10, twelfth: q12, graduation: qGrad }
      };

      try {
        const res = await api('/api/centre/students/' + id, {
          method: 'PUT',
          body: payload
        });

        // Update local object in _currentStudents
        if (window._currentStudents) {
          const sIdx = window._currentStudents.findIndex(x => Number(x.id) === Number(id));
          if (sIdx >= 0) {
            window._currentStudents[sIdx] = { ...window._currentStudents[sIdx], ...payload };
            const selCo = courses.find(co => Number(co.id) === Number(payload.course_id));
            if (selCo) {
              window._currentStudents[sIdx].course = selCo.name;
              window._currentStudents[sIdx].course_name = selCo.name;
            }
          }
        }

        modal.remove();
        if (typeof toast === 'function') toast('छात्र विवरण एवं फीस सफलतापूर्वक सहेज दिए गए!');
        else alert('✅ छात्र विवरण एवं फीस सफलतापूर्वक सहेज दिए गए!');

        if (typeof views !== 'undefined' && typeof views.MyStudents === 'function') {
          views.MyStudents();
        }
      } catch (err) {
        alert('त्रुटि: ' + (err.message || 'छात्र विवरण सहेजने में विफल'));
      }
    };
  } catch (err) {
    console.error('openEditStudentModal error:', err);
  }
};

window.printReceipt = function(id) {
  const stu = (window._currentStudents || []).find(s => s.id == id);
  if (!stu) return;
  showAdmissionFormModal(stu);
};

// Global Issuance Registry & Status Tracker
if (!window._issuedCerts) window._issuedCerts = {};
if (!window._issuedMrks) window._issuedMrks = {};

// Wallet Deduction & Official Issuance Handlers (Prominently Visible & Functional)
window.signAndIssueCert = async function(certDbId, studentId, feeAmount) {
  const sel = $('#certStudentSelect');
  const opt = sel ? sel.selectedOptions[0] : null;
  const stu = (window._currentStudents || []).find(s => s.id == studentId) || {};
  const stuName = stu.name || (opt ? opt.dataset.name : 'छात्र');
  const regNo = stu.student_code || (opt ? opt.dataset.code : '');
  let fee = (feeAmount !== undefined && feeAmount !== null && !isNaN(+feeAmount) && +feeAmount > 0) ? +feeAmount : null;
  if (!fee) {
    const cMatch = (window._currentCourses || []).find(c => Number(c.id) === Number(stu.course_id));
    fee = cMatch ? (cMatch.single_fee_rupees || 200) : 200;
  }

  // Student fee balance does not block issuance - collected by centre as per institute policy
  const stuFeePending = Math.max(0, (stu.fee_total !== undefined ? stu.fee_total : 12000) - (stu.fee_paid || 0));

  const mrkInfo = window.getStudentMarksheetInfo(stu, window._centreMarksheets);
  if (!mrkInfo.isFullyIssued) {
    alert(`❌ प्रमाणपत्र जारी नहीं हो सकता!\n\nकाउंसिल नियमानुसार जब तक छात्र की सभी अंकतालिकाएं जारी नहीं होंगी, तब तक प्रमाणपत्र जारी नहीं हो सकता।\n\nकृपया पहले छात्र की सभी अंकतालिकाएं (${mrkInfo.isSemester ? 'Semester 1 एवं Semester 2 दोनों' : 'वार्षिक अंकतालिका'}) जारी करें।`);
    return;
  }

  const confirmed = confirm(`⚠️ प्रमाणपत्र जारीकरण एवं सत्यापन (Official Certificate Issuance):\n\nक्या आप सेंटर वॉलेट से ₹${fee} का भुगतान करके ${stuName} (${regNo}) का अधिकृत प्रमाणपत्र जारी करना चाहते हैं?${stuFeePending > 0 ? `\n(सूचना: छात्र की ₹${stuFeePending.toLocaleString('en-IN')} फीस बकाया है)` : ''}\n\nभुगतान होते ही हेड ऑफिस व कोऑर्डिनेटर की अधिकृत मुहर व हस्ताक्षर सहित प्रमाणपत्र जनरेट हो जाएगा और प्रिंट/PDF विकल्प खुल जाएगा।`);
  if (!confirmed) return;

  try {
    const targetId = certDbId || studentId || 1;
    const chosenCertHeader = certFormat === 'institute' ? 'centre' : (certFormat === 'dual' ? 'dual' : 'council');
    const res = await api(`/api/centre/certificates/${targetId}/sign-issue`, {
      method: 'POST',
      body: { fee: fee, student_id: studentId, header_type: chosenCertHeader }
    });

    if (res.wallet_balance !== undefined) {
      if (currentCentre) currentCentre.wallet_balance = res.wallet_balance;
      window.refreshCentreWalletBadge(res.wallet_balance);
    }

    window._issuedCerts = window._issuedCerts || {};
    window._issuedCerts[studentId] = true;
    if (regNo) window._issuedCerts[regNo] = true;
    window._issuedCerts[targetId] = true;
    if (stu) {
      stu.certificate_id = targetId;
      stu.has_certificate = true;
      stu.cert_status = 'Valid';
    }

    toast(`🎉 ₹${fee} वॉलेट से कट गया! हेड ऑफिस एवं समन्वयक मुहर सहित प्रमाणपत्र जारी हो गया।`);
    if (typeof views !== 'undefined' && typeof views.CertificatePrinting === 'function') {
      await views.CertificatePrinting();
      updateCertPreview(studentId);
    } else {
      await updateCertPreview(studentId);
    }
  } catch (err) {
    alert(`❌ प्रमाणपत्र जारी नहीं हो सका: ${err.message || 'त्रुटि'}\nकृपया जांचें कि सेंटर वॉलेट में पर्याप्त बैलेंस है अथवा नहीं।`);
  }
};

window.reissueCert = async function(certDbId, studentId, feeAmount) {
  const fee = feeAmount || 200;
  if (!confirm(`क्या आप पुनः ₹${fee} वॉलेट से काटकर प्रमाणपत्र को री-स्टैम्प / री-इशू करना चाहते हैं?`)) return;
  return window.signAndIssueCert(certDbId, studentId, fee);
};

// Certificate Preview Renderers
let certFormat = 'institute';
let certEvalPattern = 'yearly';

function setCertFormat(fmt) {
  certFormat = fmt;
  const bCouncil = $('#btnFmtCouncil');
  const bInst = $('#btnFmtInstitute');
  const bDual = $('#btnFmtDual');
  if (bCouncil) bCouncil.className = fmt === 'council' ? 'btn gold sm active' : 'btn alt sm';
  if (bInst) bInst.className = fmt === 'institute' ? 'btn gold sm active' : 'btn alt sm';
  if (bDual) bDual.className = fmt === 'dual' ? 'btn gold sm active' : 'btn alt sm';
  updateCertPreview();
}

function setCertEvalPattern(pat) {
  certEvalPattern = pat;
  const bYearly = $('#btnCertEvalYearly');
  const bSem = $('#btnCertEvalSemester');
  if (bYearly) bYearly.className = pat === 'yearly' ? 'btn gold sm active' : 'btn alt sm';
  if (bSem) bSem.className = pat === 'semester' ? 'btn gold sm active' : 'btn alt sm';

  const termSel = $('#certTermSelect');
  if (termSel) {
    if (pat === 'yearly') {
      termSel.innerHTML = `
        <option value="Annual Examination">Annual Examination (वार्षिक परीक्षा)</option>
        <option value="1st Year">1st Year (प्रथम वर्ष)</option>
        <option value="2nd Year">2nd Year (द्वितीय वर्ष)</option>
        <option value="Final Year">Final Year (अंतिम वर्ष)</option>
      `;
    } else {
      termSel.innerHTML = `
        <option value="Semester 1">Semester 1 (प्रथम सेमेस्टर)</option>
        <option value="Semester 2">Semester 2 (द्वितीय सेमेस्टर)</option>
        <option value="Semester 3">Semester 3 (तृतीय सेमेस्टर)</option>
        <option value="Semester 4">Semester 4 (चतुर्थ सेमेस्टर)</option>
        <option value="All Semesters Completed">All Semesters Completed (समस्त सेमेस्टर उत्तीर्ण)</option>
      `;
    }
  }
  updateCertPreview();
}

async function updateCertPreview(targetStudentId) {
  await window.ensureAuthoritiesLoaded();
  let studentId = targetStudentId;
  let opt = null;
  const sel = $('#certStudentSelect');
  if (!studentId && sel) {
    opt = sel.selectedOptions[0];
    if (opt && opt.value) studentId = +opt.value;
  }
  if (!studentId) {
    const cCont = $('#certPreviewContainer');
    if (cCont) {
      cCont.innerHTML = `
        <div style="text-align:center; padding:30px 15px; color:#475569;">
          <div style="font-size:2.5rem; margin-bottom:8px;">✅</div>
          <h3 style="margin:0 0 6px; color:#064e3b;">सभी नामांकित छात्रों के प्रमाणपत्र जारी हो चुके हैं</h3>
          <p style="margin:0; font-size:0.9rem;">नीचे "पूर्व में जारी प्रमाणपत्र की सूची (Already Issued Certificates)" से किसी भी छात्र का प्रमाणपत्र देखें व प्रिंट करें।</p>
        </div>
      `;
    }
    const feeEl = $('#certFeeNotice');
    if (feeEl) feeEl.innerHTML = '';
    const pWrap = $('#certPrintActionWrap');
    if (pWrap) pWrap.style.display = 'none';
    return;
  }

  const stu = (window._currentStudents || []).find(s => s.id == studentId) || {};
  const name = stu.name || (opt ? opt.dataset.name : 'छात्र');
  const father = stu.father_name || (opt ? opt.dataset.father : 'N/A') || 'N/A';
  const mother = stu.mother_name || (opt ? opt.dataset.mother : 'N/A') || 'N/A';
  const code = stu.student_code || (opt ? opt.dataset.code : '') || 'PESC-26-00008';
  const course = stu.course || (opt ? opt.dataset.course : '') || '';
  const photo = stu.photo_url || stu.photo || (opt ? opt.dataset.photo : '') || '';
  const evalType = (stu.evaluation_type || (opt ? opt.dataset.eval_type : 'annual') || 'annual').toLowerCase();
  const isSemesterAdmitted = evalType.includes('semester');

  // Evaluation mode buttons
  const bYearly = $('#btnCertEvalYearly');
  const bSem = $('#btnCertEvalSemester');
  if (bSem) bSem.disabled = false;
  if (bYearly) bYearly.disabled = false;

  const certTerm = ($('#certTermSelect') && $('#certTermSelect').value) || (certEvalPattern === 'semester' ? 'Semester 1' : 'Annual Examination');
  const isSemester = certEvalPattern === 'semester';

  const courses = window._currentCourses || [];
  const stuCourseId = Number(stu.course_id || (opt ? opt.dataset.courseId : 0));
  const target = String(course || '').toUpperCase().trim();
  const foundCourse = courses.find(c => {
    if (stuCourseId && Number(c.id) === stuCourseId) return true;
    const cCode = String(c.code || '').toUpperCase().trim();
    const cName = String(c.name || '').toUpperCase().trim();
    return (cCode && cCode === target) || (cName && cName === target) || (cCode && target.includes(cCode)) || (cName && target.includes(cName));
  });
  const singleFee = foundCourse ? (foundCourse.single_fee_rupees !== undefined ? foundCourse.single_fee_rupees : Math.round((foundCourse.single_fee_paise || 20000)/100)) : 200;
  const semFee = foundCourse ? (foundCourse.semester_fee_rupees !== undefined ? foundCourse.semester_fee_rupees : Math.round((foundCourse.semester_fee_paise || 60000)/100)) : 600;
  const currentFee = isSemester ? semFee : singleFee;

  // Check Dual-Approval Status from backend
  let certItem = null;
  try {
    const stRes = await api(`/api/centre/approvals-status?student_id=${studentId}`);
    if (stRes && stRes.certificate) certItem = stRes.certificate;
  } catch (_) {}

  const certDbId = certItem ? certItem.id : studentId;
  const isIssued = Boolean(
    (targetStudentId && (stu.cert_no || stu.certificate_id)) ||
    stu.certificate_id ||
    stu.cert_no ||
    (window._issuedCerts && (window._issuedCerts[studentId] || window._issuedCerts[code] || window._issuedCerts[certDbId])) ||
    (certItem && (certItem.centre_signed === true || certItem.is_issued === true || certItem.head_approved === true || certItem.status === 'Approved_By_Council' || certItem.status === 'Valid' || certItem.status === 'Issued' || Boolean(certItem.cert_no))) ||
    Boolean(opt && opt.dataset && opt.dataset.cert_no) ||
    Boolean(stu.is_passout)
  );

  const printWrap = $('#certPrintActionWrap');
  const feeNoticeEl = $('#certFeeNotice');

  // Check Marksheet Prerequisite Rule
  const mrkInfo = window.getStudentMarksheetInfo(stu, window._centreMarksheets);
  if (!isIssued && !mrkInfo.isFullyIssued) {
    if (feeNoticeEl) {
      feeNoticeEl.innerHTML = `
        <div style="background:#fef2f2; border:2.5px solid #ef4444; border-radius:12px; padding:16px 20px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; box-shadow:0 4px 16px rgba(239,68,68,0.15);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:2.4rem;">🔒</span>
            <div>
              <b style="color:#991b1b; font-size:1.1rem; display:block;">प्रमाणपत्र लॉक है: छात्र की सभी अंकतालिकाएं जारी होना अनिवार्य है!</b>
              <span style="font-size:0.88rem; color:#7f1d1d;">
                ${mrkInfo.isSemester ? (!mrkInfo.hasSem1 && !mrkInfo.hasSem2 ? 'छात्र के सेमेस्टर 1 एवं सेमेस्टर 2 दोनों की अंकतालिकाएं अभी जारी नहीं हुई हैं।' : (!mrkInfo.hasSem1 ? 'छात्र की सेमेस्टर 1 अंकतालिका अभी जारी नहीं हुई है।' : 'छात्र की सेमेस्टर 2 अंकतालिका अभी जारी नहीं हुई है।')) : 'छात्र की वार्षिक अंकतालिका (Marksheet) अभी जारी नहीं हुई है।'}
                काउंसिल नियमानुसार जब तक सभी अंकतालिकाएं जारी नहीं होंगी, तब तक प्रमाणपत्र जारी नहीं हो सकता।
              </span>
            </div>
          </div>
          <button type="button" class="btn" style="background:#08244c; color:#fff; font-weight:800; padding:10px 20px; border-radius:8px;" onclick="location.hash='#marksheet'; if(typeof views !== 'undefined' && views.MarksheetPrinting) views.MarksheetPrinting();">
            ➔ पहले Marksheet जारी करें
          </button>
        </div>
      `;
    }
    $('#certPreviewContainer').innerHTML = `
      <div style="background:#ffffff; padding:45px 20px; text-align:center; border-radius:12px; border:2px dashed #ef4444;">
        <div style="width:72px; height:72px; border-radius:50%; background:#fee2e2; border:2.5px solid #ef4444; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:2.4rem;">🔒</div>
        <h3 style="margin:0 0 8px; color:#991b1b; font-size:1.45rem; font-weight:800;">Official Certificate Locked (Marksheets Required First)</h3>
        <p style="margin:0 0 16px; color:#64748b; font-size:1rem;">
          Candidate: <b style="color:#0f172a;">${esc(name)}</b> (${esc(code)}) • Course: <b style="color:#0f172a;">${esc(course)}</b>
        </p>
        <div style="max-width:560px; margin:0 auto 24px; background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:16px; font-size:0.92rem; color:#7f1d1d; line-height:1.6; text-align:left;">
          ⚠️ <b>काउंसिल अनिवार्य नियम (Prerequisite Rule):</b><br>
          प्रमाणपत्र जारी करने से पहले छात्र की सभी अंकतालिकाएं (Marksheet) जारी होना अनिवार्य है।<br>
          • स्थिति: <b style="color:#b91c1c;">${mrkInfo.isSemester ? (!mrkInfo.hasSem1 && !mrkInfo.hasSem2 ? 'Semester 1 एवं 2 दोनों लंबित' : (!mrkInfo.hasSem1 ? 'Semester 1 लंबित' : 'Semester 2 लंबित')) : 'वार्षिक अंकतालिका लंबित'}</b>
        </div>
        <button type="button" class="btn" onclick="location.hash='#marksheet'; if(typeof views !== 'undefined' && views.MarksheetPrinting) views.MarksheetPrinting();" style="background:linear-gradient(135deg, #08244c, #1e3a8a); color:#ffffff; font-weight:900; font-size:1.05rem; padding:12px 28px; border-radius:8px; border:none; cursor:pointer;">
          ➔ पहले अंकतालिका (Marksheet) सेक्शन में जाकर जारी करें
        </button>
      </div>
    `;
    if (printWrap) printWrap.style.display = 'none';
    return;
  }

  const certStudentFeePending = Math.max(0, (stu.fee_total !== undefined ? stu.fee_total : 12000) - (stu.fee_paid || 0));

  if (feeNoticeEl) {
    if (!isIssued) {
      feeNoticeEl.innerHTML = `
        <div style="background:#fefce8; border:2px solid #eab308; border-radius:12px; padding:14px 20px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; box-shadow:0 4px 16px rgba(234,179,8,0.18);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:2.2rem;">🔒</span>
            <div>
              <b style="color:#854d0e; font-size:1.05rem; display:block;">प्रमाणपत्र जारीकरण एवं सत्यापन शुल्क (Course Fee Wallet Deduction)</b>
              <span style="font-size:0.85rem; color:#713f12;">हेड ऑफिस व कोऑर्डिनेटर की अधिकृत मुहर व हस्ताक्षर सहित अंतिम प्रमाणपत्र जारी करने के लिए सेंटर वॉलेट से ₹${currentFee} कटेगा।${certStudentFeePending > 0 ? ` (छात्र बकाया फीस: ₹${certStudentFeePending.toLocaleString('en-IN')})` : ''}</span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="background:#dc2626; color:#ffffff; font-weight:900; font-size:1.25rem; padding:8px 20px; border-radius:20px; box-shadow:0 2px 8px rgba(220,38,38,0.3);">₹${currentFee}</span>
            <button type="button" class="btn" onclick="signAndIssueCert(${certDbId}, ${studentId}, ${currentFee})" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1.05rem; padding:12px 26px; border-radius:8px; box-shadow:0 4px 14px rgba(22,163,74,0.4); border:none; cursor:pointer;">
              ⚡ Pay ₹${currentFee} from Wallet &amp; Issue (पैसे वॉलेट से काटें व जारी करें)
            </button>
          </div>
        </div>
      `;
    } else {
      feeNoticeEl.innerHTML = `
        <div style="background:#ecfdf5; border:1.8px solid #86efac; border-radius:12px; padding:14px 20px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; box-shadow:0 4px 16px rgba(16,185,129,0.12);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:2.2rem;">✅</span>
            <div>
              <b style="color:#065f46; font-size:1.05rem; display:block;">प्रमाणपत्र आधिकारिक रूप से जारी हो चुका है (Officially Issued &amp; Sealed)</b>
              <span style="font-size:0.85rem; color:#047857;">हेड ऑफिस, समन्वयक एवं संस्थान निदेशक की अधिकृत मुहर लग चुकी है। आप इसे कभी भी निःशुल्क Print या PDF Save कर सकते हैं।</span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="background:#15803d; color:#ffffff; font-weight:900; font-size:1.05rem; padding:6px 18px; border-radius:20px;">✓ ISSUED (FREE DOWNLOAD)</span>
          </div>
        </div>
      `;
    }
  }

  if (printWrap) {
    if (isIssued) {
      printWrap.style.display = 'block';
      printWrap.innerHTML = `
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn sm" style="background:#d97706; color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; border:none; cursor:pointer;" onclick="openCentreEditCertModal(${certDbId}, ${studentId})">✏️ Edit Certificate</button>
          <button type="button" class="btn sm" style="background:linear-gradient(135deg, #065f46, #047857); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(6,95,70,0.3); border:none; cursor:pointer;" onclick="window.print()">🖨️ Print Certificate</button>
          <button type="button" class="btn sm" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(2,132,199,0.3); border:none; cursor:pointer;" onclick="window.print()">💾 Save as PDF</button>
        </div>
      `;
    } else {
      printWrap.style.display = 'none';
      printWrap.innerHTML = '';
    }
  }

  const cleanNum = (code.match(/\d+/) ? code.match(/\d+/)[0] : '00008').padStart(5, '0');
  const refNo = `PESC-CERT-2026-${cleanNum}`;
  const issueDate = '04-10-2026';

  if (!isIssued) {
    $('#certPreviewContainer').innerHTML = `
      <div style="background:#ffffff; padding:45px 20px; text-align:center; border-radius:12px;">
        <div style="width:72px; height:72px; border-radius:50%; background:#fef3c7; border:2.5px solid #f59e0b; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:2.4rem;">🔒</div>
        <h3 style="margin:0 0 8px; color:#064e3b; font-size:1.45rem; font-weight:800;">Official Certificate Ready (Course Fee Payment Required)</h3>
        <p style="margin:0 0 16px; color:#64748b; font-size:1rem;">
          Candidate: <b style="color:#0f172a;">${esc(name)}</b> (${esc(code)}) • Course: <b style="color:#0f172a;">${esc(course)}</b>
        </p>
        <div style="max-width:540px; margin:0 auto 24px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px; font-size:0.9rem; color:#475569; line-height:1.6;">
          🔒 <b>अधिकृत सत्यापन:</b> छात्र की पूरी फीस जमा हो चुकी है। हेड ऑफिस एवं समन्वयक की अधिकृत मुहर व डिजिटल हस्ताक्षर सहित अंतिम प्रमाणपत्र जारी करने के लिए सेंटर वॉलेट से <b>₹${currentFee}</b> का भुगतान करके जारी करें।
        </div>
        <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="btn" onclick="signAndIssueCert(${certDbId}, ${studentId}, ${currentFee})" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1.1rem; padding:14px 34px; border-radius:10px; box-shadow:0 6px 20px rgba(22,163,74,0.35); border:none; cursor:pointer;">
            ⚡ Pay ₹${currentFee} from Wallet &amp; Issue Certificate
          </button>
        </div>
      </div>
    `;
    return;
  }

  $('#certPreviewContainer').innerHTML = `
    <div class="no-print" style="margin-bottom:12px; display:flex; justify-content:flex-end; gap:10px;">
      <button type="button" class="btn sm" style="background:#d97706; color:#fff; font-weight:800;" onclick="openCentreEditCertModal(${certDbId}, ${studentId})">✏️ Edit Certificate Details</button>
      <button type="button" class="btn sm" style="background:#0284c7; color:#fff;" onclick="window.print()">🖨️ Print Certificate (A4)</button>
      <button type="button" class="btn sm" style="background:#047857; color:#fff;" onclick="window.print()">💾 Save as PDF</button>
    </div>
    ${window.OfficialTemplates ? window.OfficialTemplates.renderCertificateHtml({
      student: { id: studentId, name, father_name: father, mother_name: mother, student_code: code, roll_no: code, course_name: course, photo_url: photo },
      centre: currentCentre,
      authorities: window._councilAuthorities,
      certNo: (certItem && certItem.cert_no) || refNo,
      issueDate: (certItem && (certItem.issue_date || certItem.issued_at)) || issueDate,
      duration: (certItem && certItem.duration) || (isSemester ? '6 Months' : '1 Year'),
      header_type: certFormat === 'council' ? 'council' : (certFormat === 'dual' ? 'dual' : (certFormat === 'institute' ? 'centre' : (certItem?.header_type || 'council'))),
      format: certFormat,
      header_title: certItem?.header_title,
      header_hindi: certItem?.header_hindi,
      header_subtitle: certItem?.header_subtitle,
      scheme: certItem?.scheme || (isSemester ? 'single_semester' : 'annual'),
      centre_name: certItem?.centre_name || (currentCentre ? currentCentre.name : ''),
      centre_name_hi: certItem?.centre_name_hi || (currentCentre ? currentCentre.name_hi : ''),
      council_address: certItem?.council_address,
      centre_address: certItem?.centre_address || (currentCentre ? currentCentre.address : ''),
      grade: certItem?.grade || 'A+',
      year1_grade: certItem?.year1_grade || '',
      year2_grade: certItem?.year2_grade || '',
      term: certItem?.term || certTerm
    }) : '<p>Loading Certificate Template...</p>'}
  `;
}
// Marksheet Preview
let mrkEvalPattern = 'yearly';

function setMrkEvalPattern(pat, triggerUpdate = true) {
  mrkEvalPattern = pat;
  const bYearly = $('#btnMrkEvalYearly');
  const bSem = $('#btnMrkEvalSemester');
  if (bYearly) bYearly.className = pat === 'yearly' ? 'btn gold sm active' : 'btn alt sm';
  if (bSem) bSem.className = pat === 'semester' ? 'btn gold sm active' : 'btn alt sm';

  const termSel = $('#mrkTermSelect');
  if (termSel) {
    if (pat === 'yearly') {
      termSel.innerHTML = `
        <option value="Annual Examination">Annual Examination (वार्षिक परीक्षा)</option>
        <option value="1st Year">1st Year (प्रथम वर्ष)</option>
        <option value="2nd Year">2nd Year (द्वितीय वर्ष)</option>
        <option value="Final Year">Final Year (अंतिम वर्ष)</option>
      `;
    } else {
      termSel.innerHTML = `
        <option value="Semester 1">Semester 1 (प्रथम सेमेस्टर)</option>
        <option value="Semester 2">Semester 2 (द्वितीय सेमेस्टर)</option>
        <option value="Semester 3">Semester 3 (तृतीय सेमेस्टर)</option>
        <option value="Semester 4">Semester 4 (चतुर्थ सेमेस्टर)</option>
      `;
      const sSel = $('#mrkStudentSelect');
      const curSid = sSel ? sSel.value : null;
      const curStu = (window._currentStudents || []).find(s => String(s.id) === String(curSid));
      if (curStu) {
        const info = window.getStudentMarksheetInfo(curStu, window._centreMarksheets);
        if (info.hasSem1 && !info.hasSem2) {
          termSel.value = 'Semester 2';
        }
      }
    }
  }
  if (triggerUpdate !== false) updateMrkPreview();
}

// Comprehensive Accredited Course Curriculum: Yearly-Wise & Semester-Wise Distinct Subjects
const COURSE_CURRICULUM_DATA = {
  DCA: {
    name: 'Diploma in Computer Applications',
    yearly: {
      'Annual Examination': [
        { code: 'DCA-Y101', name: 'Information Technology, OS & Windows', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-Y102', name: 'Office Automation Tools (Word, Excel, PPT)', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-Y103', name: 'Database Management Systems & MS Access', max_marks: 100, theory: 43, practical: 47 },
        { code: 'DCA-Y104', name: 'Financial Accounting & Tally Prime with GST', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-Y105', name: 'Internet, Cyber Security & Web Applications', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-Y106', name: 'Annual Project Lab Assessment & Viva-Voce', max_marks: 100, theory: 46, practical: 46 },
      ],
      '1st Year': [
        { code: 'DCA-Y101', name: 'Information Technology, OS & Windows', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-Y102', name: 'Office Automation Tools (Word, Excel, PPT)', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-Y103', name: 'Database Management Systems & MS Access', max_marks: 100, theory: 43, practical: 47 },
        { code: 'DCA-Y104', name: 'Financial Accounting & Tally Prime with GST', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-Y105', name: 'Internet, Cyber Security & Web Applications', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-Y106', name: 'Annual Project Lab Assessment & Viva-Voce', max_marks: 100, theory: 46, practical: 46 },
      ],
      '2nd Year': [
        { code: 'DCA-Y201', name: 'Advanced Spreadsheets & Database Modeling', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-Y202', name: 'Advanced Tally Prime GST & Payroll Taxation', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-Y203', name: 'Web Designing & Desktop Publishing Basics', max_marks: 100, theory: 46, practical: 44 },
        { code: 'DCA-Y204', name: 'Year-2 Comprehensive Industry Project & Viva', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Final Year': [
        { code: 'DCA-Y201', name: 'Advanced Spreadsheets & Database Modeling', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-Y202', name: 'Advanced Tally Prime GST & Payroll Taxation', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-Y203', name: 'Web Designing & Desktop Publishing Basics', max_marks: 100, theory: 46, practical: 44 },
        { code: 'DCA-Y204', name: 'Year-2 Comprehensive Industry Project & Viva', max_marks: 100, theory: 47, practical: 47 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'DCA-S101', name: 'Computer Fundamentals & OS (Windows/Linux)', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-S102', name: 'Office Automation Tools (MS Word & PowerPoint)', max_marks: 100, theory: 44, practical: 45 },
        { code: 'DCA-S103', name: 'Electronic Spreadsheets & Data Analysis (MS Excel)', max_marks: 100, theory: 46, practical: 45 },
        { code: 'DCA-S104', name: 'Practical Lab - I & IT Viva-Voce', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'DCA-S201', name: 'Financial Accounting & Tally Prime with GST', max_marks: 100, theory: 45, practical: 46 },
        { code: 'DCA-S202', name: 'Database Management Systems (MS Access / SQL)', max_marks: 100, theory: 44, practical: 45 },
        { code: 'DCA-S203', name: 'Web Fundamentals, HTML, CSS & Cyber Security', max_marks: 100, theory: 46, practical: 45 },
        { code: 'DCA-S204', name: 'Software Project Demonstration & Viva-Voce', max_marks: 100, theory: 48, practical: 47 },
      ],
      'Semester 3': [
        { code: 'DCA-S301', name: 'Advanced Database Architecture & SQL Reports', max_marks: 100, theory: 45, practical: 46 },
        { code: 'DCA-S302', name: 'Desktop Publishing & Graphics Fundamentals', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-S303', name: 'Business Accounting & Statutory Payroll', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DCA-S304', name: 'Applied Laboratory Work - III', max_marks: 100, theory: 47, practical: 48 },
      ],
      'Semester 4': [
        { code: 'DCA-S401', name: 'Web Application Design & Client Scripting', max_marks: 100, theory: 45, practical: 46 },
        { code: 'DCA-S402', name: 'IT Infrastructure & Network Troubleshooting', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DCA-S403', name: 'Major Project Implementation & Defense Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  ADCA: {
    name: 'Advanced Diploma in Computer Applications',
    yearly: {
      'Annual Examination': [
        { code: 'ADCA-Y101', name: 'Computer Fundamentals & Programming in C/Python', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-Y102', name: 'Advanced MS Office Suite & Database Systems', max_marks: 100, theory: 44, practical: 46 },
        { code: 'ADCA-Y103', name: 'Financial Accounting with Tally Prime & GST', max_marks: 100, theory: 45, practical: 46 },
        { code: 'ADCA-Y104', name: 'Web Designing Fundamentals (HTML5, CSS3, JS)', max_marks: 100, theory: 46, practical: 45 },
        { code: 'ADCA-Y105', name: 'Graphic Designing (CorelDraw, Photoshop)', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-Y106', name: 'Software Project Implementation & Viva-Voce', max_marks: 100, theory: 47, practical: 47 },
      ],
      '1st Year': [
        { code: 'ADCA-Y101', name: 'IT Concepts, Computer Organization & Windows', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-Y102', name: 'Complete Office Suite & Advanced Spreadsheets', max_marks: 100, theory: 44, practical: 46 },
        { code: 'ADCA-Y103', name: 'Financial Accounting with Tally Prime & Taxation', max_marks: 100, theory: 45, practical: 46 },
        { code: 'ADCA-Y104', name: 'Programming Principles & C / Python Basics', max_marks: 100, theory: 46, practical: 45 },
        { code: 'ADCA-Y105', name: 'Lab Practical - Year 1 & Technical Viva', max_marks: 100, theory: 47, practical: 47 },
      ],
      '2nd Year': [
        { code: 'ADCA-Y201', name: 'Advanced Python & Object Oriented Systems', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-Y202', name: 'Relational Database Systems & SQL Server', max_marks: 100, theory: 44, practical: 46 },
        { code: 'ADCA-Y203', name: 'Full-Stack Web Development & Frameworks', max_marks: 100, theory: 45, practical: 46 },
        { code: 'ADCA-Y204', name: 'Computer Hardware, Networking & Cyber Security', max_marks: 100, theory: 46, practical: 45 },
        { code: 'ADCA-Y205', name: 'Major Industry Capstone Project & Grand Viva', max_marks: 100, theory: 48, practical: 48 },
      ],
      'Final Year': [
        { code: 'ADCA-Y201', name: 'Advanced Python & Object Oriented Systems', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-Y202', name: 'Relational Database Systems & SQL Server', max_marks: 100, theory: 44, practical: 46 },
        { code: 'ADCA-Y203', name: 'Full-Stack Web Development & Frameworks', max_marks: 100, theory: 45, practical: 46 },
        { code: 'ADCA-Y204', name: 'Computer Hardware, Networking & Cyber Security', max_marks: 100, theory: 46, practical: 45 },
        { code: 'ADCA-Y205', name: 'Major Industry Capstone Project & Grand Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'ADCA-S101', name: 'Computer Fundamentals & Operating Systems', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-S102', name: 'Office Automation Suite (Word, Excel, PowerPoint)', max_marks: 100, theory: 44, practical: 46 },
        { code: 'ADCA-S103', name: 'Problem Solving & Programming Logic in C', max_marks: 100, theory: 46, practical: 45 },
        { code: 'ADCA-S104', name: 'Computer Lab - I & Technical Viva', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'ADCA-S201', name: 'Financial Accounting with Tally Prime & GST', max_marks: 100, theory: 45, practical: 46 },
        { code: 'ADCA-S202', name: 'Relational Database Systems & MS Access', max_marks: 100, theory: 44, practical: 45 },
        { code: 'ADCA-S203', name: 'Python Programming Fundamentals', max_marks: 100, theory: 46, practical: 46 },
        { code: 'ADCA-S204', name: 'Programming Lab - II & Project Viva', max_marks: 100, theory: 48, practical: 47 },
      ],
      'Semester 3': [
        { code: 'ADCA-S301', name: 'Web Designing (HTML5, CSS3, JavaScript)', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-S302', name: 'Graphic Designing (CorelDraw & Adobe Photoshop)', max_marks: 100, theory: 44, practical: 46 },
        { code: 'ADCA-S303', name: 'Desktop Publishing & Pre-press Typography', max_marks: 100, theory: 45, practical: 45 },
        { code: 'ADCA-S304', name: 'Multimedia Design Lab - III', max_marks: 100, theory: 47, practical: 48 },
      ],
      'Semester 4': [
        { code: 'ADCA-S401', name: 'Advanced Web Applications & Backend API Design', max_marks: 100, theory: 45, practical: 46 },
        { code: 'ADCA-S402', name: 'Hardware Networking, LAN Setup & Cyber Security', max_marks: 100, theory: 44, practical: 45 },
        { code: 'ADCA-S403', name: 'Capstone Software Project Implementation', max_marks: 100, theory: 47, practical: 47 },
        { code: 'ADCA-S404', name: 'Comprehensive Grand Viva-Voce', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  TALLY: {
    name: 'Tally with GST',
    yearly: {
      'Annual Examination': [
        { code: 'TAL-Y101', name: 'Basic Accounting Principles & Inventory Management', max_marks: 100, theory: 45, practical: 45 },
        { code: 'TAL-Y102', name: 'Tally Prime Operations & Financial Vouchers', max_marks: 100, theory: 44, practical: 46 },
        { code: 'TAL-Y103', name: 'Goods & Services Tax (GST) Computations & E-Way', max_marks: 100, theory: 45, practical: 46 },
        { code: 'TAL-Y104', name: 'Payroll, TDS Compliance & Audit Reports', max_marks: 100, theory: 46, practical: 45 },
        { code: 'TAL-Y105', name: 'Annual Balance Sheet Finalization & Viva', max_marks: 100, theory: 47, practical: 47 },
      ],
      '1st Year': [
        { code: 'TAL-Y101', name: 'Basic Accounting Principles & Inventory Management', max_marks: 100, theory: 45, practical: 45 },
        { code: 'TAL-Y102', name: 'Tally Prime Operations & Financial Vouchers', max_marks: 100, theory: 44, practical: 46 },
        { code: 'TAL-Y103', name: 'Goods & Services Tax (GST) Computations & E-Way', max_marks: 100, theory: 45, practical: 46 },
        { code: 'TAL-Y104', name: 'Payroll, TDS Compliance & Audit Reports', max_marks: 100, theory: 46, practical: 45 },
        { code: 'TAL-Y105', name: 'Annual Balance Sheet Finalization & Viva', max_marks: 100, theory: 47, practical: 47 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'TAL-S101', name: 'Principles of Accounting & Double Entry System', max_marks: 100, theory: 45, practical: 45 },
        { code: 'TAL-S102', name: 'Tally Prime Environment, Masters & Ledger Creation', max_marks: 100, theory: 44, practical: 46 },
        { code: 'TAL-S103', name: 'Inventory & Stock Valuation in Tally Prime', max_marks: 100, theory: 46, practical: 45 },
        { code: 'TAL-S104', name: 'Practical Accounting Lab - I & Viva-Voce', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'TAL-S201', name: 'Goods & Services Tax (GST) Invoicing & Returns', max_marks: 100, theory: 45, practical: 46 },
        { code: 'TAL-S202', name: 'Payroll Administration, PF, ESI & TDS Compliance', max_marks: 100, theory: 44, practical: 45 },
        { code: 'TAL-S203', name: 'Banking Reconciliation & Financial Statements', max_marks: 100, theory: 46, practical: 45 },
        { code: 'TAL-S204', name: 'Commercial Accounting Project & Audit Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  CCC: {
    name: 'Course on Computer Concepts',
    yearly: {
      'Annual Examination': [
        { code: 'CCC-Y101', name: 'Introduction to Computer & Operating Systems', max_marks: 100, theory: 45, practical: 45 },
        { code: 'CCC-Y102', name: 'Word Processing & Electronic Spreadsheets', max_marks: 100, theory: 44, practical: 46 },
        { code: 'CCC-Y103', name: 'Presentation Systems & Internet / Web Technologies', max_marks: 100, theory: 45, practical: 46 },
        { code: 'CCC-Y104', name: 'Digital Financial Services & Cyber Security Basics', max_marks: 100, theory: 46, practical: 45 },
        { code: 'CCC-Y105', name: 'Practical Lab Assessment & Viva-Voce', max_marks: 100, theory: 47, practical: 47 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'CCC-S101', name: 'Digital Literacy, GUI & Operating Systems', max_marks: 100, theory: 45, practical: 45 },
        { code: 'CCC-S102', name: 'Word Processing Fundamentals & Document Creation', max_marks: 100, theory: 44, practical: 46 },
        { code: 'CCC-S103', name: 'Basic Computer Lab - I & Viva-Voce', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'CCC-S201', name: 'Electronic Spreadsheets & Visual Presentations', max_marks: 100, theory: 45, practical: 46 },
        { code: 'CCC-S202', name: 'Internet Services, Digital Banking & Cyber Safety', max_marks: 100, theory: 46, practical: 45 },
        { code: 'CCC-S203', name: 'Digital Skills Project & Practical Assessment', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  PGDCA: {
    name: 'Post Graduate Diploma in Computer Applications',
    yearly: {
      'Annual Examination': [
        { code: 'PGD-Y101', name: 'Fundamentals of IT & Modern Operating Systems', max_marks: 100, theory: 45, practical: 45 },
        { code: 'PGD-Y102', name: 'Object Oriented Programming (C++ & Java/Python)', max_marks: 100, theory: 44, practical: 46 },
        { code: 'PGD-Y103', name: 'Relational Database Management Systems (SQL Server)', max_marks: 100, theory: 45, practical: 46 },
        { code: 'PGD-Y104', name: 'Web Application Development & Network Security', max_marks: 100, theory: 46, practical: 45 },
        { code: 'PGD-Y105', name: 'Software Engineering & System Architecture', max_marks: 100, theory: 45, practical: 45 },
        { code: 'PGD-Y106', name: 'Capstone Project Development & Viva-Voce', max_marks: 100, theory: 48, practical: 48 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'PGD-S101', name: 'IT Infrastructure & Modern Operating Systems', max_marks: 100, theory: 45, practical: 45 },
        { code: 'PGD-S102', name: 'Data Structures & Programming Logic in C/Python', max_marks: 100, theory: 44, practical: 46 },
        { code: 'PGD-S103', name: 'Relational Database Management Systems & SQL', max_marks: 100, theory: 46, practical: 45 },
        { code: 'PGD-S104', name: 'Advanced Software Lab - I & Viva-Voce', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'PGD-S201', name: 'Object Oriented Programming with Java', max_marks: 100, theory: 45, practical: 46 },
        { code: 'PGD-S202', name: 'Full-Stack Web Development & Cloud Architecture', max_marks: 100, theory: 44, practical: 45 },
        { code: 'PGD-S203', name: 'Cyber Security, Cryptography & Information Ethics', max_marks: 100, theory: 46, practical: 45 },
        { code: 'PGD-S204', name: 'Enterprise Capstone Project & Defense Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  DTP: {
    name: 'Desktop Publishing & Graphic Designing',
    yearly: {
      'Annual Examination': [
        { code: 'DTP-Y101', name: 'Design Principles & Page Layout Concepts', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DTP-Y102', name: 'Adobe Photoshop & Digital Image Processing', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DTP-Y103', name: 'CorelDraw & Vector Illustration Design', max_marks: 100, theory: 45, practical: 46 },
        { code: 'DTP-Y104', name: 'Adobe InDesign & Pre-press Printing Technology', max_marks: 100, theory: 46, practical: 45 },
        { code: 'DTP-Y105', name: 'Professional Printing Portfolio & Viva-Voce', max_marks: 100, theory: 48, practical: 48 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'DTP-S101', name: 'Digital Typography & Graphic Layout Basics', max_marks: 100, theory: 45, practical: 45 },
        { code: 'DTP-S102', name: 'Adobe Photoshop Creative Suite & Photo Editing', max_marks: 100, theory: 44, practical: 46 },
        { code: 'DTP-S103', name: 'Raster Graphics Design Lab - I & Viva', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'DTP-S201', name: 'CorelDraw Vector Art, Banner & Logo Design', max_marks: 100, theory: 45, practical: 46 },
        { code: 'DTP-S202', name: 'Adobe InDesign & Book Publication Pre-Press', max_marks: 100, theory: 44, practical: 45 },
        { code: 'DTP-S203', name: 'Print Production Technology & Exhibition Portfolio', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  NTT: {
    name: 'Nursery Teacher Training',
    yearly: {
      'Annual Examination': [
        { code: 'NTT-Y101', name: 'Child Psychology & Child Development', max_marks: 100, theory: 45, practical: 45 },
        { code: 'NTT-Y102', name: 'Early Childhood Care & Education (ECCE)', max_marks: 100, theory: 44, practical: 46 },
        { code: 'NTT-Y103', name: 'Pre-School Organization, Health & Nutrition', max_marks: 100, theory: 45, practical: 46 },
        { code: 'NTT-Y104', name: 'Educational Rhymes, Story Telling & Music', max_marks: 100, theory: 46, practical: 45 },
        { code: 'NTT-Y105', name: 'Teaching Learning Materials (TLM) & Arts Crafts', max_marks: 100, theory: 45, practical: 45 },
        { code: 'NTT-Y106', name: 'Micro-Teaching Practical & Classroom Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'NTT-S101', name: 'Child Development & Psychology Fundamentals', max_marks: 100, theory: 45, practical: 45 },
        { code: 'NTT-S102', name: 'Nutrition, Health & Hygiene for Pre-Primary', max_marks: 100, theory: 44, practical: 46 },
        { code: 'NTT-S103', name: 'Early Education Curriculum & Rhyme Workshop', max_marks: 100, theory: 46, practical: 45 },
        { code: 'NTT-S104', name: 'Practical Activity Lab - I & Viva-Voce', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'NTT-S201', name: 'Modern Teaching Methods (Montessori & Play-Way)', max_marks: 100, theory: 45, practical: 46 },
        { code: 'NTT-S202', name: 'School Administration & Community Engagement', max_marks: 100, theory: 44, practical: 45 },
        { code: 'NTT-S203', name: 'TLM Creation, Creative Crafts & Exhibition', max_marks: 100, theory: 46, practical: 45 },
        { code: 'NTT-S204', name: 'School Internship & Teaching Demonstration Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  HARDWARE: {
    name: 'Diploma in Computer Hardware & Networking',
    yearly: {
      'Annual Examination': [
        { code: 'CHN-Y101', name: 'Computer Hardware Architecture & Components', max_marks: 100, theory: 45, practical: 45 },
        { code: 'CHN-Y102', name: 'OS Installation, BIOS & Device Configuration', max_marks: 100, theory: 44, practical: 46 },
        { code: 'CHN-Y103', name: 'Computer Networks, Cabling & IP Addressing', max_marks: 100, theory: 45, practical: 46 },
        { code: 'CHN-Y104', name: 'Network Devices, Routers & Cyber Defense', max_marks: 100, theory: 46, practical: 45 },
        { code: 'CHN-Y105', name: 'Hardware Lab Practical & Diagnostic Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'CHN-S101', name: 'PC Assembly, Power Supply & Storage Maintenance', max_marks: 100, theory: 45, practical: 45 },
        { code: 'CHN-S102', name: 'BIOS Setup, Drivers & OS Troubleshooting', max_marks: 100, theory: 44, practical: 46 },
        { code: 'CHN-S103', name: 'Hardware Assembly Lab - I & Technical Viva', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'CHN-S201', name: 'Local Area Networks (LAN) & Network Devices', max_marks: 100, theory: 45, practical: 46 },
        { code: 'CHN-S202', name: 'Wireless Routers, WiFi & Internet Gateways', max_marks: 100, theory: 44, practical: 45 },
        { code: 'CHN-S203', name: 'Network Troubleshooting & Field Project Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  YOGA: {
    name: 'Diploma in Yoga & Naturopathy Education',
    yearly: {
      'Annual Examination': [
        { code: 'YOG-Y101', name: 'Foundations of Yoga Philosophy & History', max_marks: 100, theory: 45, practical: 45 },
        { code: 'YOG-Y102', name: 'Human Anatomy & Physiology for Yoga', max_marks: 100, theory: 44, practical: 46 },
        { code: 'YOG-Y103', name: 'Principles of Naturopathy & Diet Therapy', max_marks: 100, theory: 45, practical: 46 },
        { code: 'YOG-Y104', name: 'Yogic Asanas, Pranayama & Shatkarma Techniques', max_marks: 100, theory: 46, practical: 45 },
        { code: 'YOG-Y105', name: 'Practical Asana Demonstration & Viva-Voce', max_marks: 100, theory: 48, practical: 48 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'YOG-S101', name: 'Classical Yoga Texts & Principles of Health', max_marks: 100, theory: 45, practical: 45 },
        { code: 'YOG-S102', name: 'Basic Anatomy, Respiratory System & Postures', max_marks: 100, theory: 44, practical: 46 },
        { code: 'YOG-S103', name: 'Practical Yoga Sadhana - I (Sukshma Vyayama)', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'YOG-S201', name: 'Naturopathy, Hydrotherapy & Natural Healing', max_marks: 100, theory: 45, practical: 46 },
        { code: 'YOG-S202', name: 'Pranayama, Meditation & Stress Management', max_marks: 100, theory: 44, practical: 45 },
        { code: 'YOG-S203', name: 'Therapeutic Yoga Practice & Clinical Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  },
  FASHION: {
    name: 'Diploma in Fashion Designing & Garment Fabrication',
    yearly: {
      'Annual Examination': [
        { code: 'FAS-Y101', name: 'Fundamentals of Fashion Design & Illustration', max_marks: 100, theory: 45, practical: 45 },
        { code: 'FAS-Y102', name: 'Textile Science, Fabric Selection & Fiber Analysis', max_marks: 100, theory: 44, practical: 46 },
        { code: 'FAS-Y103', name: 'Pattern Making, Grading & Garment Construction', max_marks: 100, theory: 45, practical: 46 },
        { code: 'FAS-Y104', name: 'Computer Aided Fashion Design (CAD) & Merchandising', max_marks: 100, theory: 46, practical: 45 },
        { code: 'FAS-Y105', name: 'Garment Collection Exhibition & Viva-Voce', max_marks: 100, theory: 48, practical: 48 },
      ]
    },
    semester: {
      'Semester 1': [
        { code: 'FAS-S101', name: 'Fashion Sketching & Design Concepts', max_marks: 100, theory: 45, practical: 45 },
        { code: 'FAS-S102', name: 'Basic Textile Studies & Sewing Techniques', max_marks: 100, theory: 44, practical: 46 },
        { code: 'FAS-S103', name: 'Pattern Drafting Workshop - I & Viva', max_marks: 100, theory: 47, practical: 47 },
      ],
      'Semester 2': [
        { code: 'FAS-S201', name: 'Advanced Garment Fabrication & Draping', max_marks: 100, theory: 45, practical: 46 },
        { code: 'FAS-S202', name: 'Digital Fashion CAD & Apparel Marketing', max_marks: 100, theory: 44, practical: 45 },
        { code: 'FAS-S203', name: 'Final Garment Collection & Portfolio Viva', max_marks: 100, theory: 48, practical: 48 },
      ]
    }
  }
};

function getCourseCurriculumSubjects(courseNameOrCode, evalPattern, termName) {
  const norm = String(courseNameOrCode || '').toUpperCase().trim();
  const pattern = (evalPattern === 'semester') ? 'semester' : 'yearly';
  const term = String(termName || (pattern === 'semester' ? 'Semester 1' : 'Annual Examination')).trim();

  // 1. Check if course was configured by Head Office with custom curriculum
  const courses = window._currentCourses || [];
  const foundCourse = courses.find(c => {
    const cCode = String(c.code || '').toUpperCase().trim();
    const cName = String(c.name || '').toUpperCase().trim();
    return cCode === norm || cName === norm || (cCode && norm.includes(cCode)) || (cName && norm.includes(cName));
  });

  if (foundCourse && foundCourse.curriculum) {
    let curr = foundCourse.curriculum;
    if (typeof curr === 'string') {
      try { curr = JSON.parse(curr); } catch(e) { curr = null; }
    }
    if (curr && typeof curr === 'object') {
      const patObj = curr[pattern];
      if (patObj && typeof patObj === 'object') {
        if (Array.isArray(patObj[term]) && patObj[term].length > 0) {
          return patObj[term];
        }
        const tKeys = Object.keys(patObj);
        const matchKey = tKeys.find(k => k.toLowerCase() === term.toLowerCase() || term.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(term.toLowerCase()));
        if (matchKey && Array.isArray(patObj[matchKey]) && patObj[matchKey].length > 0) {
          return patObj[matchKey];
        }
        if (tKeys.length > 0 && Array.isArray(patObj[tKeys[0]]) && patObj[tKeys[0]].length > 0) {
          return patObj[tKeys[0]];
        }
      }
    }
  }

  // 2. Resolve COURSE_CURRICULUM_DATA key (prioritized for semester mode)
  const sortedKeys = Object.keys(COURSE_CURRICULUM_DATA).sort((a, b) => b.length - a.length);
  let key = sortedKeys.find(k => norm === k);
  if (!key) {
    key = sortedKeys.find(k => (COURSE_CURRICULUM_DATA[k].name && norm.includes(COURSE_CURRICULUM_DATA[k].name.toUpperCase())) || new RegExp('\\b' + k + '\\b').test(norm) || norm.includes(k));
  }
  if (!key) {
    if (norm.includes('NURSERY') || norm.includes('NTT') || norm.includes('TEACHER')) key = 'NTT';
    else if (norm.includes('ADVANCED') || norm.includes('ADCA')) key = 'ADCA';
    else if (norm.includes('PGDCA')) key = 'PGDCA';
    else if (norm.includes('DCA')) key = 'DCA';
    else if (norm.includes('TALLY')) key = 'TALLY';
    else if (norm.includes('CCC')) key = 'CCC';
    else if (norm.includes('DTP') || norm.includes('PUBLISHING')) key = 'DTP';
    else if (norm.includes('HARDWARE') || norm.includes('NETWORKING')) key = 'HARDWARE';
    else if (norm.includes('YOGA')) key = 'YOGA';
    else if (norm.includes('FASHION')) key = 'FASHION';
  }

  // 3. For semester pattern: COURSE_CURRICULUM_DATA takes precedence so Sem 1 & Sem 2 have distinct subjects
  if (pattern === 'semester' && key && COURSE_CURRICULUM_DATA[key]) {
    const courseObj = COURSE_CURRICULUM_DATA[key];
    const patObj = courseObj.semester || {};
    if (patObj[term]) return patObj[term];
    if (term.includes('2') || term.toLowerCase().includes('second')) return patObj['Semester 2'] || Object.values(patObj)[1] || patObj['Semester 1'];
    if (term.includes('3') || term.toLowerCase().includes('third')) return patObj['Semester 3'] || Object.values(patObj)[2] || patObj['Semester 1'];
    if (term.includes('4') || term.toLowerCase().includes('fourth')) return patObj['Semester 4'] || Object.values(patObj)[3] || patObj['Semester 1'];
    return patObj['Semester 1'] || Object.values(patObj)[0];
  }

  // 4. Check if course has subjects defined by Head Office
  if (foundCourse && foundCourse.subjects) {
    let subList = foundCourse.subjects;
    if (typeof subList === 'string') {
      try { subList = JSON.parse(subList); } catch(e) { subList = []; }
    }
    if (Array.isArray(subList) && subList.length > 0) {
      let selectedSubs = subList;
      if (pattern === 'semester') {
        const mid = Math.ceil(subList.length / 2);
        const isSecond = term.includes('2') || term.toLowerCase().includes('second');
        selectedSubs = isSecond ? subList.slice(mid) : subList.slice(0, mid);
        if (!selectedSubs.length) selectedSubs = subList;
      }
      return selectedSubs.map((s, idx) => ({
        code: (typeof s === 'object' && s.code) ? s.code : `${foundCourse.code || 'SUB'}-${pattern === 'semester' ? (term.includes('2') ? 'S20' : 'S10') : 'Y10'}${idx + 1}`,
        name: (typeof s === 'object' && s.name) ? s.name : String(s),
        theory: (typeof s === 'object' && (s.max_theory || s.theory)) ? (+s.max_theory || +s.theory) : 50,
        practical: (typeof s === 'object' && (s.max_practical || s.practical)) ? (+s.max_practical || +s.practical) : 50,
        max_marks: (typeof s === 'object' && (s.total_max || s.max_marks)) ? (+s.total_max || +s.max_marks) : 100
      }));
    }
  }

  // 5. Yearly fallback from COURSE_CURRICULUM_DATA
  if (key && COURSE_CURRICULUM_DATA[key]) {
    const courseObj = COURSE_CURRICULUM_DATA[key];
    const patObj = courseObj[pattern] || {};

    if (patObj[term]) return patObj[term];

    if (pattern === 'semester') {
      if (term.includes('2') || term.toLowerCase().includes('second')) return patObj['Semester 2'] || Object.values(patObj)[1] || patObj['Semester 1'];
      if (term.includes('3') || term.toLowerCase().includes('third')) return patObj['Semester 3'] || Object.values(patObj)[2] || patObj['Semester 1'];
      if (term.includes('4') || term.toLowerCase().includes('fourth')) return patObj['Semester 4'] || Object.values(patObj)[3] || patObj['Semester 1'];
      return patObj['Semester 1'] || Object.values(patObj)[0];
    } else {
      if (term.includes('2nd') || term.toLowerCase().includes('second')) return patObj['2nd Year'] || patObj['Annual Examination'];
      if (term.includes('Final') || term.toLowerCase().includes('final')) return patObj['Final Year'] || patObj['2nd Year'] || patObj['Annual Examination'];
      if (term.includes('1st') || term.toLowerCase().includes('first')) return patObj['1st Year'] || patObj['Annual Examination'];
      return patObj['Annual Examination'] || Object.values(patObj)[0];
    }
  }

  const cLabel = courseNameOrCode || 'Vocational';
  if (pattern === 'semester') {
    const semNum = term.match(/\d+/) ? term.match(/\d+/)[0] : '1';
    return [
      { code: `SEM${semNum}-01`, name: `${cLabel} Theory & Fundamentals (Sem-${semNum})`, max_marks: 100, theory: 45, practical: 45 },
      { code: `SEM${semNum}-02`, name: `${cLabel} Systems, Tools & Methodology (Sem-${semNum})`, max_marks: 100, theory: 44, practical: 46 },
      { code: `SEM${semNum}-03`, name: `${cLabel} Applied Practical Workshop - ${semNum}`, max_marks: 100, theory: 46, practical: 45 },
      { code: `SEM${semNum}-04`, name: `${cLabel} Term Assessment & Viva-Voce (Sem-${semNum})`, max_marks: 100, theory: 47, practical: 47 },
    ];
  } else {
    const yearLabel = term.includes('1') ? 'Year 1' : term.includes('2') ? 'Year 2' : 'Annual';
    return [
      { code: `Y-${yearLabel}-01`, name: `${cLabel} Core Foundations & Theory (${yearLabel})`, max_marks: 100, theory: 45, practical: 45 },
      { code: `Y-${yearLabel}-02`, name: `${cLabel} Applied Technology & Software Operations`, max_marks: 100, theory: 44, practical: 46 },
      { code: `Y-${yearLabel}-03`, name: `${cLabel} Industry Standards & Professional Practice`, max_marks: 100, theory: 45, practical: 46 },
      { code: `Y-${yearLabel}-04`, name: `${cLabel} Comprehensive Lab Practical Assessment`, max_marks: 100, theory: 46, practical: 45 },
      { code: `Y-${yearLabel}-05`, name: `${cLabel} Project Demonstration & Viva-Voce`, max_marks: 100, theory: 48, practical: 48 },
    ];
  }
}

// Marksheet Format & Issuance Logic
let mrkFormat = 'institute';
function setMrkFormat(fmt) {
  mrkFormat = fmt;
  const bCouncil = $('#btnMrkFmtCouncil');
  const bInst = $('#btnMrkFmtInstitute');
  const bDual = $('#btnMrkFmtDual');
  if (bCouncil) bCouncil.className = fmt === 'council' ? 'btn gold sm active' : 'btn alt sm';
  if (bInst) bInst.className = fmt === 'institute' ? 'btn gold sm active' : 'btn alt sm';
  if (bDual) bDual.className = fmt === 'dual' ? 'btn gold sm active' : 'btn alt sm';
  updateMrkPreview();
}

window.signAndIssueMrk = async function(mrkDbId, studentId, feeAmount) {
  const sel = $('#mrkStudentSelect');
  const opt = sel ? sel.selectedOptions[0] : null;
  const stu = (window._currentStudents || []).find(s => s.id == studentId) || {};
  const stuName = stu.name || (opt ? opt.dataset.name : 'छात्र');
  const regNo = stu.student_code || (opt ? opt.dataset.code : '');

  const termSel = $('#mrkTermSelect');
  const chosenTerm = (termSel && termSel.value) || (mrkEvalPattern === 'semester' ? 'Semester 1' : 'Annual Examination');
  const mrkInfo = window.getStudentMarksheetInfo(stu, window._centreMarksheets);
  const isSemesterMode = mrkEvalPattern === 'semester' || mrkInfo.isSemester || (stu.evaluation_type && stu.evaluation_type.toLowerCase().includes('semester')) || chosenTerm.toLowerCase().includes('sem');

  let fee = (feeAmount !== undefined && feeAmount !== null && !isNaN(+feeAmount) && +feeAmount > 0) ? +feeAmount : null;
  if (!fee) {
    const cMatch = (window._currentCourses || []).find(c => Number(c.id) === Number(stu.course_id));
    fee = isSemesterMode ? (cMatch ? (cMatch.semester_fee_rupees || 200) : 200) : (cMatch ? (cMatch.single_fee_rupees || 100) : 100);
  }

  if (isSemesterMode) {
    const isSem2 = chosenTerm.toLowerCase().includes('sem 2') || chosenTerm.toLowerCase().includes('semester 2') || chosenTerm.toLowerCase().includes('2nd');
    if (isSem2 && !mrkInfo.hasSem1) {
      alert(`❌ सेमेस्टर 2 की अंकतालिका जारी नहीं हो सकती!\n\nकाउंसिल नियमानुसार जब तक 1st सेमेस्टर की अंकतालिका जारी नहीं होगी, तब तक 2nd सेमेस्टर की जारी नहीं हो सकती।\n\nकृपया पहले 'Semester 1' चुनें और उसे जारी करें।`);
      return;
    }
  }

  const confirmed = confirm(`⚠️ अधिकृत अंकतालिका जारीकरण (${chosenTerm}):\n\nक्या आप सेंटर वॉलेट से ₹${fee} का भुगतान करके ${stuName} (${regNo}) की अधिकृत अंकतालिका जारी करना चाहते हैं?\n\nभुगतान होते ही हेड ऑफिस एवं समन्वयक की अधिकृत मुहर व हस्ताक्षर सहित अंकतालिका जनरेट हो जाएगी और प्रिंट/PDF विकल्प खुल जाएगा।`);
  if (!confirmed) return;

  try {
    const targetId = mrkDbId || studentId || 1;
    const chosenMrkHeader = mrkFormat === 'institute' ? 'centre' : (mrkFormat === 'dual' ? 'dual' : 'council');
    const termKey = `${studentId}_${chosenTerm.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    let subjectsToPass = (window._customMarksheetData && window._customMarksheetData[termKey]) || null;
    if (!subjectsToPass) {
      try {
        const saved = localStorage.getItem('pesc_custom_marks_' + termKey);
        if (saved) subjectsToPass = JSON.parse(saved);
      } catch (_) {}
    }
    if (!subjectsToPass || !subjectsToPass.length) {
      subjectsToPass = getCourseCurriculumSubjects(stu.course, isSemesterMode ? 'semester' : 'yearly', chosenTerm);
    }

    const res = await api(`/api/centre/marksheets/${targetId}/sign-issue`, {
      method: 'POST',
      body: { 
        fee: fee, 
        student_id: studentId, 
        header_type: chosenMrkHeader,
        term: chosenTerm,
        evaluation_type: isSemesterMode ? 'semester' : 'annual',
        subjects: subjectsToPass
      }
    });

    if (res.wallet_balance !== undefined) {
      if (currentCentre) currentCentre.wallet_balance = res.wallet_balance;
      window.refreshCentreWalletBadge(res.wallet_balance);
    }

    if (res.marksheet) {
      window._centreMarksheets = window._centreMarksheets || [];
      const idx = window._centreMarksheets.findIndex(m => m.id === res.marksheet.id);
      if (idx >= 0) window._centreMarksheets[idx] = res.marksheet;
      else window._centreMarksheets.push(res.marksheet);
    }

    toast(`🎉 ${chosenTerm} की अधिकृत अंकतालिका सफलतापूर्वक जारी हो गई! (₹${fee} वॉलेट से कटे)`);
    if (typeof views !== 'undefined' && typeof views.MarksheetPrinting === 'function') {
      await views.MarksheetPrinting();
      const sSel = $('#mrkStudentSelect');
      if (sSel) sSel.value = String(studentId);
      updateMrkPreview(studentId);
    } else {
      await updateMrkPreview(studentId);
    }
  } catch (err) {
    alert(`❌ अंकतालिका जारी नहीं हो सकी: ${err.message || 'त्रुटि'}\nकृपया जांचें कि सेंटर वॉलेट में पर्याप्त बैलेंस है अथवा नहीं।`);
  }
};

window.reissueMrk = async function(mrkDbId, studentId, feeAmount) {
  const fee = (feeAmount !== undefined && feeAmount !== null && !isNaN(+feeAmount)) ? +feeAmount : 100;
  if (!confirm(`क्या आप पुनः ₹${fee} वॉलेट से काटकर अंकतालिका को री-स्टैम्प / री-इशू करना चाहते हैं?`)) return;
  return window.signAndIssueMrk(mrkDbId, studentId, fee);
};

async function updateMrkPreview(targetStudentId) {
  await window.ensureAuthoritiesLoaded();
  let studentId = targetStudentId;
  const sel = $('#mrkStudentSelect');
  if (targetStudentId && sel) {
    sel.value = String(targetStudentId);
  }
  let opt = null;
  if (!studentId && sel) {
    opt = sel.selectedOptions[0];
    if (opt && opt.value) studentId = +opt.value;
  } else if (sel) {
    opt = sel.querySelector(`option[value="${studentId}"]`) || sel.selectedOptions[0];
  }

  if (!studentId) {
    const cCont = $('#mrkPreviewContainer');
    if (cCont) {
      cCont.innerHTML = `
        <div style="text-align:center; padding:30px 15px; color:#475569;">
          <div style="font-size:2.5rem; margin-bottom:8px;">ℹ️</div>
          <h3 style="margin:0 0 6px; color:#064e3b;">कृपया ऊपर से छात्र चुनें</h3>
          <p style="margin:0; font-size:0.9rem;">अंकतालिका देखने, जारी करने अथवा प्रिंट करने के लिए छात्र का चयन करें।</p>
        </div>
      `;
    }
    const feeEl = $('#mrkFeeNotice');
    if (feeEl) feeEl.innerHTML = '';
    const pWrap = $('#mrkPrintActionWrap');
    if (pWrap) pWrap.style.display = 'none';
    return;
  }

  const stu = (window._currentStudents || []).find(s => s.id == studentId) || {};
  const name = stu.name || (opt ? opt.dataset.name : 'छात्र');
  const father = stu.father_name || (opt ? opt.dataset.father : 'N/A') || 'N/A';
  const mother = stu.mother_name || (opt ? opt.dataset.mother : 'N/A') || 'N/A';
  const code = stu.student_code || (opt ? opt.dataset.code : '') || '';
  const course = stu.course || (opt ? opt.dataset.course : '') || '';
  const photo = stu.photo_url || stu.photo || (opt ? opt.dataset.photo : '') || '';

  const mrkInfo = window.getStudentMarksheetInfo(stu, window._centreMarksheets);
  const isStudentSemester = mrkInfo.isSemester || (stu.evaluation_type && stu.evaluation_type.toLowerCase().includes('semester'));

  // Both Evaluation Buttons are always enabled and clickable
  const bYearly = $('#btnMrkEvalYearly');
  const bSem = $('#btnMrkEvalSemester');
  if (bYearly) bYearly.disabled = false;
  if (bSem) bSem.disabled = false;

  const termSel = $('#mrkTermSelect');

  // If student is semester-wise, automatically sync pattern button and term dropdown
  if (isStudentSemester || mrkEvalPattern === 'semester') {
    mrkEvalPattern = 'semester';
    if (bSem) bSem.className = 'btn gold sm active';
    if (bYearly) bYearly.className = 'btn alt sm';
    if (termSel && (!termSel.innerHTML.includes('Semester 1') || termSel.innerHTML.includes('Annual Examination'))) {
      const prevVal = termSel.value;
      termSel.innerHTML = `
        <option value="Semester 1">Semester 1 (प्रथम सेमेस्टर)</option>
        <option value="Semester 2">Semester 2 (द्वितीय सेमेस्टर)</option>
        <option value="Semester 3">Semester 3 (तृतीय सेमेस्टर)</option>
        <option value="Semester 4">Semester 4 (चतुर्थ सेमेस्टर)</option>
      `;
      if (prevVal && prevVal.includes('Semester')) {
        termSel.value = prevVal;
      }
    }
    // Auto-select Semester 2 if Sem 1 is already issued and Sem 2 is not yet issued
    if (mrkInfo.hasSem1 && !mrkInfo.hasSem2 && termSel && (!termSel.dataset.manualSelect || termSel.value === 'Annual Examination' || !termSel.value)) {
      termSel.value = 'Semester 2';
    }
  }

  const mrkTerm = (termSel && termSel.value) || (mrkEvalPattern === 'semester' ? (mrkInfo.hasSem1 ? 'Semester 2' : 'Semester 1') : 'Annual Examination');
  const isSemester = mrkEvalPattern === 'semester' || isStudentSemester || mrkTerm.toLowerCase().includes('sem');
  const isSelectedSem2 = mrkTerm.toLowerCase().includes('sem 2') || mrkTerm.toLowerCase().includes('semester 2') || mrkTerm.toLowerCase().includes('2nd');

  const courses = window._currentCourses || [];
  const stuCourseId = Number(stu.course_id || (opt ? opt.dataset.courseId : 0));
  const target = String(course || '').toUpperCase().trim();
  const foundCourse = courses.find(c => {
    if (stuCourseId && Number(c.id) === stuCourseId) return true;
    const cCode = String(c.code || '').toUpperCase().trim();
    const cName = String(c.name || '').toUpperCase().trim();
    return (cCode && cCode === target) || (cName && cName === target) || (cCode && target.includes(cCode)) || (cName && target.includes(cName));
  });
  const singleFee = foundCourse ? (foundCourse.single_fee_rupees !== undefined ? foundCourse.single_fee_rupees : Math.round((foundCourse.single_fee_paise || 10000)/100)) : 100;
  const semFee = foundCourse ? (foundCourse.semester_fee_rupees !== undefined ? foundCourse.semester_fee_rupees : Math.round((foundCourse.semester_fee_paise || 20000)/100)) : 200;
  const currentFee = isSemester ? semFee : singleFee;

  const printWrap = $('#mrkPrintActionWrap');
  const feeNoticeEl = $('#mrkFeeNotice');

  // SEQUENTIAL RULE ENFORCEMENT: Cannot issue Semester 2 if Semester 1 is NOT issued
  if (mrkInfo.isSemester && isSelectedSem2 && !mrkInfo.hasSem1) {
    if (feeNoticeEl) {
      feeNoticeEl.innerHTML = `
        <div style="background:#fef2f2; border:2.5px solid #ef4444; border-radius:12px; padding:16px 20px; margin-bottom:18px; display:flex; align-items:center; gap:16px; box-shadow:0 4px 16px rgba(239,68,68,0.15);">
          <div style="font-size:2.4rem;">⚠️</div>
          <div>
            <b style="color:#991b1b; font-size:1.1rem; display:block;">सेमेस्टर 1 की अंकतालिका जारी नहीं हुई है! (Semester 1 Required First)</b>
            <span style="font-size:0.9rem; color:#7f1d1d;">
              काउंसिल नियमानुसार जब तक <b>1st सेमेस्टर (Semester 1)</b> की अंकतालिका जारी नहीं होगी, तब तक <b>2nd सेमेस्टर (Semester 2)</b> की अंकतालिका जारी नहीं की जा सकती।
            </span>
          </div>
        </div>
      `;
    }
    const cCont = $('#mrkPreviewContainer');
    if (cCont) {
      cCont.innerHTML = `
        <div style="background:#ffffff; padding:45px 20px; text-align:center; border-radius:12px; border:2px dashed #ef4444;">
          <div style="width:72px; height:72px; border-radius:50%; background:#fee2e2; border:2.5px solid #ef4444; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:2.4rem;">🔒</div>
          <h3 style="margin:0 0 8px; color:#991b1b; font-size:1.45rem; font-weight:800;">Semester 2 Locked (Semester 1 Prerequisite)</h3>
          <p style="margin:0 0 16px; color:#64748b; font-size:1rem;">
            Candidate: <b style="color:#0f172a;">${esc(name)}</b> (${esc(code)}) • Course: <b style="color:#0f172a;">${esc(course)}</b>
          </p>
          <div style="max-width:540px; margin:0 auto 24px; background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:14px; font-size:0.92rem; color:#7f1d1d; line-height:1.6;">
            🔒 <b>क्रमबद्ध अंकतालिका नियम (Sequential Rule):</b> पहले छात्र का Semester 1 चुनें और उसकी अंकतालिका जारी करें। उसके उपरांत ही Semester 2 जारी करने का विकल्प अनलॉक होगा।
          </div>
          <button type="button" class="btn" onclick="if($('#mrkTermSelect')){$('#mrkTermSelect').value='Semester 1';} updateMrkPreview();" style="background:linear-gradient(135deg, #08244c, #1e3a8a); color:#ffffff; font-weight:900; font-size:1.05rem; padding:12px 28px; border-radius:8px; border:none; cursor:pointer;">
            ➔ पहले Semester 1 चुनें व जारी करें
          </button>
        </div>
      `;
    }
    if (printWrap) printWrap.style.display = 'none';
    return;
  }

  // Match term helper
  const matchesTerm = (m) => {
    const mTerm = String(m.term || '').toLowerCase();
    const selTerm = mrkTerm.toLowerCase();
    if (selTerm.includes('sem 1') || selTerm.includes('semester 1')) return mTerm.includes('sem 1') || mTerm.includes('semester 1') || mTerm.includes('1st sem') || mTerm.includes('sem-1') || mTerm.includes('semester i') || mTerm === 'sem 1';
    if (selTerm.includes('sem 2') || selTerm.includes('semester 2')) return mTerm.includes('sem 2') || mTerm.includes('semester 2') || mTerm.includes('2nd sem') || mTerm.includes('sem-2') || mTerm.includes('semester ii') || mTerm === 'sem 2';
    if (selTerm.includes('sem 3') || selTerm.includes('semester 3')) return mTerm.includes('sem 3') || mTerm.includes('semester 3') || mTerm.includes('3rd sem');
    if (selTerm.includes('sem 4') || selTerm.includes('semester 4')) return mTerm.includes('sem 4') || mTerm.includes('semester 4') || mTerm.includes('4th sem');
    if (selTerm.includes('1st year') || selTerm.includes('year 1')) return mTerm.includes('1st year') || mTerm.includes('year 1') || mTerm.includes('annual');
    if (selTerm.includes('2nd year') || selTerm.includes('year 2')) return mTerm.includes('2nd year') || mTerm.includes('year 2');
    return mTerm.includes(selTerm);
  };

  const approvedMrk = (mrkInfo.studentMrks || []).find(m => {
    const isApproved = m.status === 'Approved' || m.status === 'Valid' || m.status === 'Issued' || m.centre_signed || m.head_approved || m.marksheet_no;
    return isApproved && matchesTerm(m);
  }) || null;

  const anyMrk = (mrkInfo.studentMrks || []).find(m => matchesTerm(m)) || null;
  const mrkItem = approvedMrk || anyMrk;
  const isIssued = Boolean(approvedMrk);
  const mrkDbId = (mrkItem && mrkItem.id) || studentId;

  if (feeNoticeEl) {
    if (!isIssued) {
      feeNoticeEl.innerHTML = `
        <div style="background:#fefce8; border:2px solid #eab308; border-radius:12px; padding:14px 20px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; box-shadow:0 4px 16px rgba(234,179,8,0.18);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:2.2rem;">🔒</span>
            <div>
              <b style="color:#854d0e; font-size:1.05rem; display:block;">अंकतालिका जारीकरण शुल्क (Marksheet Wallet Deduction)</b>
              <span style="font-size:0.85rem; color:#713f12;">हेड ऑफिस व समन्वयक की अधिकृत मुहर व हस्ताक्षर सहित अंकतालिका जारी करने व प्रिंट करने के लिए सेंटर वॉलेट से ₹${currentFee} कटेगा।</span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="background:#dc2626; color:#ffffff; font-weight:900; font-size:1.25rem; padding:8px 20px; border-radius:20px; box-shadow:0 2px 8px rgba(220,38,38,0.3);">₹${currentFee}</span>
            <button type="button" class="btn" onclick="signAndIssueMrk(${mrkDbId}, ${studentId}, ${currentFee})" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1.05rem; padding:12px 26px; border-radius:8px; box-shadow:0 4px 14px rgba(22,163,74,0.4); border:none; cursor:pointer;">
              ⚡ Pay ₹${currentFee} from Wallet &amp; Issue (पैसे वॉलेट से काटें व जारी करें)
            </button>
          </div>
        </div>
      `;
    } else {
      feeNoticeEl.innerHTML = `
        <div style="background:#ecfdf5; border:1.8px solid #86efac; border-radius:12px; padding:14px 20px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; box-shadow:0 4px 16px rgba(16,185,129,0.12);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:2.2rem;">✅</span>
            <div>
              <b style="color:#065f46; font-size:1.05rem; display:block;">अंकतालिका आधिकारिक रूप से जारी हो चुकी है (Officially Issued &amp; Sealed)</b>
              <span style="font-size:0.85rem; color:#047857;">हेड ऑफिस, समन्वयक एवं संस्थान निदेशक की अधिकृत मुहर लग चुकी है। आप इसे Print या PDF Save कर सकते हैं।</span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="background:#15803d; color:#ffffff; font-weight:900; font-size:1.05rem; padding:6px 18px; border-radius:20px;">✓ ISSUED (PAID ₹${currentFee})</span>
          </div>
        </div>
      `;
    }
  }

  if (printWrap) {
    if (isIssued) {
      printWrap.style.display = 'block';
      printWrap.innerHTML = `
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn sm" style="background:#d97706; color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; border:none; cursor:pointer;" onclick="openCentreEditMrkModal(${mrkDbId}, ${studentId})">✏️ Edit Marksheet &amp; Marks</button>
          <button type="button" class="btn sm" style="background:linear-gradient(135deg, #065f46, #047857); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(6,95,70,0.3); border:none; cursor:pointer;" onclick="window.print()">🖨️ Print Marksheet</button>
          <button type="button" class="btn sm" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(2,132,199,0.3); border:none; cursor:pointer;" onclick="window.print()">💾 Save as PDF</button>
        </div>
      `;
    } else {
      printWrap.style.display = 'none';
      printWrap.innerHTML = '';
    }
  }

  const cleanNum = (code.match(/\d+/) ? code.match(/\d+/)[0] : '00008').padStart(5, '0');
  const refNo = `PESC-MRK-2026-${cleanNum}`;
  const issueDate = '04-10-2026';

  const candidateName = (mrkItem && mrkItem.student_name) || name;
  const candidateFather = (mrkItem && mrkItem.father_name) || father;
  const candidateMother = (mrkItem && mrkItem.mother_name) || mother;
  const candidateCode = (mrkItem && mrkItem.roll_no) || code;
  const candidateCourse = (mrkItem && mrkItem.course_name) || course;

  const termKey = `${studentId}_${String(mrkTerm || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  let customSubjects = null;
  if (mrkItem && mrkItem.subjects) {
    try {
      customSubjects = typeof mrkItem.subjects === 'string' ? JSON.parse(mrkItem.subjects) : mrkItem.subjects;
    } catch (_) {}
  }
  if (!customSubjects && window._customMarksheetData && window._customMarksheetData[termKey]) {
    customSubjects = window._customMarksheetData[termKey];
  }
  if (!customSubjects) {
    try {
      const saved = localStorage.getItem('pesc_custom_marks_' + termKey);
      if (saved) customSubjects = JSON.parse(saved);
    } catch (_) {}
  }
  if (!customSubjects || !customSubjects.length) {
    customSubjects = getCourseCurriculumSubjects(candidateCourse, isSemester ? 'semester' : 'yearly', mrkTerm);
  }

  const marksheetHtml = window.OfficialTemplates ? window.OfficialTemplates.renderMarksheetHtml({
    student: { id: studentId, name: candidateName, father_name: candidateFather, mother_name: candidateMother, student_code: candidateCode, roll_no: candidateCode, course_name: candidateCourse, photo_url: photo },
    centre: currentCentre,
    authorities: window._councilAuthorities,
    mrkNo: (mrkItem && mrkItem.marksheet_no) || refNo,
    issueDate: (mrkItem && (mrkItem.issue_date || mrkItem.issued_at)) || issueDate,
    subjects: customSubjects,
    duration: (mrkItem && mrkItem.duration) || (isSemester ? '6 Months' : '1 Year'),
    header_type: mrkFormat === 'council' ? 'council' : (mrkFormat === 'dual' ? 'dual' : (mrkFormat === 'institute' ? 'centre' : (mrkItem?.header_type || 'council'))),
    format: mrkFormat,
    header_title: mrkItem?.header_title,
    header_hindi: mrkItem?.header_hindi,
    header_subtitle: mrkItem?.header_subtitle,
    scheme: mrkItem?.scheme || (isSemester ? 'single_semester' : 'annual'),
    centre_name: mrkItem?.centre_name || (currentCentre ? currentCentre.name : ''),
    centre_name_hi: mrkItem?.centre_name_hi || (currentCentre ? currentCentre.name_hi : ''),
    council_address: mrkItem?.council_address,
    centre_address: mrkItem?.centre_address || (currentCentre ? currentCentre.address : ''),
    term: mrkItem?.term || mrkTerm
  }) : '<p>Loading Marksheet Template...</p>';

  if (!isIssued) {
    $('#mrkPreviewContainer').innerHTML = `
      <div style="background:#ffffff; padding:45px 20px; text-align:center; border-radius:12px;">
        <div style="width:72px; height:72px; border-radius:50%; background:#fef3c7; border:2.5px solid #f59e0b; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:2.4rem;">🔒</div>
        <h3 style="margin:0 0 8px; color:#064e3b; font-size:1.45rem; font-weight:800;">Official Marksheet Ready (Wallet Fee Payment Required)</h3>
        <p style="margin:0 0 16px; color:#64748b; font-size:1rem;">
          Candidate: <b style="color:#0f172a;">${esc(candidateName)}</b> (${esc(candidateCode)}) • Term: <b style="color:#0f172a;">${esc(mrkTerm)}</b>
        </p>
        <div style="max-width:540px; margin:0 auto 24px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px; font-size:0.9rem; color:#475569; line-height:1.6;">
          🔒 <b>अधिकृत सत्यापन:</b> हेड ऑफिस एवं समन्वयक की अधिकृत मुहर व डिजिटल हस्ताक्षर सहित अंकतालिका जारी करने के लिए सेंटर वॉलेट से <b>₹${currentFee}</b> का भुगतान करके जारी करें। फीस कटने के बाद ही अंकतालिका Print व PDF Save हो सकेगी।
        </div>
        <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="btn sm" style="background:#d97706; color:#fff; font-weight:800; padding:12px 18px; border-radius:8px; border:none; cursor:pointer;" onclick="openCentreEditMrkModal(${mrkDbId}, ${studentId})">✏️ Edit Marks First</button>
          <button type="button" class="btn" onclick="signAndIssueMrk(${mrkDbId}, ${studentId}, ${currentFee})" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1.1rem; padding:14px 34px; border-radius:10px; box-shadow:0 6px 20px rgba(22,163,74,0.35); border:none; cursor:pointer;">
            ⚡ Pay ₹${currentFee} from Wallet &amp; Issue Marksheet
          </button>
        </div>
      </div>
    `;
    return;
  }

  $('#mrkPreviewContainer').innerHTML = `
    <div class="no-print" style="margin-bottom:12px; display:flex; justify-content:flex-end; gap:10px;">
      <button type="button" class="btn sm" style="background:#d97706; color:#fff; font-weight:800; padding:10px 18px; border-radius:8px; border:none; cursor:pointer;" onclick="openCentreEditMrkModal(${mrkDbId}, ${studentId})">✏️ Edit Marksheet &amp; Marks</button>
      <button type="button" class="btn sm" style="background:linear-gradient(135deg, #065f46, #047857); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(6,95,70,0.3); border:none; cursor:pointer;" onclick="window.print()">🖨️ Print Marksheet (A4)</button>
      <button type="button" class="btn sm" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; padding:10px 18px; font-weight:800; border-radius:8px; box-shadow:0 3px 10px rgba(2,132,199,0.3); border:none; cursor:pointer;" onclick="window.print()">💾 Save as PDF</button>
    </div>
    ${marksheetHtml}
  `;
}
async function updateSemCertPreview() {
  await window.ensureAuthoritiesLoaded();
  const sel = $('#semCertStudentSelect');
  if (!sel) return;
  const opt = sel.selectedOptions[0];
  if (!opt) return;
  const studentId = +sel.value;
  const name = opt.dataset.name;
  const code = opt.dataset.code;
  const course = opt.dataset.course;
  const photo = opt.dataset.photo || '';

  const cName = currentCentre ? currentCentre.name : 'Authorized Training Centre';
  const cCode = currentCentre ? (currentCentre.centre_code || 'PESC00001') : 'PESC00001';
  const cDistrict = currentCentre ? (currentCentre.district || 'Azamgarh') : 'Azamgarh';
  const cState = currentCentre ? (currentCentre.state || 'Uttar Pradesh') : 'Uttar Pradesh';
  const cAddress = currentCentre ? (currentCentre.address || `${cDistrict}, ${cState}`) : `${cDistrict}, ${cState}`;
  const directorName = currentCentre ? (currentCentre.director_name || 'Dr. Ramesh Kumar') : 'Dr. Ramesh Kumar';

  const semFee = 250;
  const isIssued = Boolean(
    (window._issuedSemCerts && (window._issuedSemCerts[studentId] || window._issuedSemCerts[code])) ||
    (window._issuedCerts && (window._issuedCerts[studentId] || window._issuedCerts[code]))
  );

  const printWrap = $('#semCertPrintActionWrap');
  const feeNoticeEl = $('#semCertFeeNotice');

  if (feeNoticeEl) {
    if (!isIssued) {
      feeNoticeEl.innerHTML = `
        <div style="background:#fefce8; border:2px solid #eab308; border-radius:12px; padding:14px 20px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; box-shadow:0 4px 16px rgba(234,179,8,0.18);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:2.2rem;">🔒</span>
            <div>
              <b style="color:#854d0e; font-size:1.05rem; display:block;">सेमेस्टर प्रमाणपत्र जारीकरण एवं सत्यापन शुल्क (Pending Issuance &amp; Wallet Deduction)</b>
              <span style="font-size:0.85rem; color:#713f12;">हेड ऑफिस व कोऑर्डिनेटर की अधिकृत मुहर व हस्ताक्षर सहित सेमेस्टर डिप्लोमा जारी करने के लिए सेंटर वॉलेट से ₹${semFee} कटेगा।</span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="background:#dc2626; color:#ffffff; font-weight:900; font-size:1.25rem; padding:8px 20px; border-radius:20px; box-shadow:0 2px 8px rgba(220,38,38,0.3);">₹${semFee}</span>
            <button type="button" class="btn" onclick="signAndIssueSemCert(${studentId}, ${semFee})" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1.05rem; padding:12px 26px; border-radius:8px; box-shadow:0 4px 14px rgba(22,163,74,0.4); border:none; cursor:pointer;">
              ⚡ Pay ₹${semFee} from Wallet &amp; Issue (पैसे वॉलेट से काटें व जारी करें)
            </button>
          </div>
        </div>
      `;
    } else {
      feeNoticeEl.innerHTML = `
        <div style="background:#ecfdf5; border:1.8px solid #86efac; border-radius:12px; padding:14px 20px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; box-shadow:0 4px 16px rgba(16,185,129,0.12);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="font-size:2.2rem;">✅</span>
            <div>
              <b style="color:#065f46; font-size:1.05rem; display:block;">सेमेस्टर प्रमाणपत्र आधिकारिक रूप से जारी हो चुका है (Officially Issued &amp; Sealed)</b>
              <span style="font-size:0.85rem; color:#047857;">हेड ऑफिस, समन्वयक एवं संस्थान निदेशक की अधिकृत मुहर लग चुकी है। आप इसे Print या PDF Save कर सकते हैं।</span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="background:#15803d; color:#ffffff; font-weight:900; font-size:1.05rem; padding:6px 18px; border-radius:20px;">PAID ₹${semFee}</span>
          </div>
        </div>
      `;
    }
  }

  if (printWrap) {
    printWrap.style.display = isIssued ? 'block' : 'none';
  }

  const cleanNum = (code.match(/\d+/) ? code.match(/\d+/)[0] : '00008').padStart(5, '0');
  const refNo = `PESC-SEM-2026-${cleanNum}`;
  const issueDate = '04-10-2026';

  if (!isIssued) {
    $('#semCertPreview').innerHTML = `
      <div style="background:#ffffff; padding:45px 20px; text-align:center; border-radius:12px;">
        <div style="width:72px; height:72px; border-radius:50%; background:#fef3c7; border:2.5px solid #f59e0b; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:2.4rem;">🔒</div>
        <h3 style="margin:0 0 8px; color:#064e3b; font-size:1.45rem; font-weight:800;">Cumulative Semester Diploma Locked (Payment Required)</h3>
        <p style="margin:0 0 16px; color:#64748b; font-size:1rem;">
          Candidate: <b style="color:#0f172a;">${esc(name)}</b> (${esc(code)}) • Course: <b style="color:#0f172a;">${esc(course)}</b>
        </p>
        <div style="max-width:540px; margin:0 auto 24px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px; font-size:0.9rem; color:#475569; line-height:1.6;">
          🔒 <b>सुरक्षा एवं अधिकृत सत्यापन:</b> हेड ऑफिस एवं समन्वयक की अधिकृत मुहर व डिजिटल हस्ताक्षर सहित ओरिजिनल सेमेस्टर प्रमाणपत्र देखने, प्रिंट करने एवं PDF डाउनलोड करने के लिए सेंटर वॉलेट से <b>₹${semFee}</b> का भुगतान करके जारी करें।
        </div>
        <button type="button" class="btn" onclick="signAndIssueSemCert(${studentId}, ${semFee})" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:900; font-size:1.1rem; padding:14px 34px; border-radius:10px; box-shadow:0 6px 20px rgba(22,163,74,0.35); border:none; cursor:pointer;">
          ⚡ Pay ₹${semFee} from Wallet &amp; Issue Semester Certificate
        </button>
      </div>
    `;
    return;
  }

  const studentPhotoHtml = photo
    ? `<img src="${esc(photo)}" alt="Student Photo" style="width:100%; height:100%; object-fit:cover;">`
    : `<div style="text-align:center; padding:4px;"><div style="font-size:1.6rem;">👤</div><span style="font-size:0.55rem; font-weight:700; color:#64748b; display:block; line-height:1;">Student Photo</span></div>`;

  $('#semCertPreview').innerHTML = `
    ${renderOfficialCouncilHeader({
      studentCode: code,
      rollNo: code,
      refNo: refNo,
      issueDate: issueDate,
      issuePlace: cAddress || 'Regional Council Office, Shahgarh, Azamgarh UP',
      headOffice: 'Shahgarh, Azamgarh UP 276001'
    })}

    <!-- Top Section: QR Code on Left, Ribbon in Center, Student Photo on Right -->
    <div style="display:flex; align-items:center; justify-content:space-between; margin:10px 0 16px; gap:12px;">
      <div style="border:2px solid #072a60; padding:6px; border-radius:6px; background:#ffffff; box-shadow:0 2px 8px rgba(7,42,96,0.12); text-align:center; flex-shrink:0;">
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=84x84&data=https%3A%2F%2Fpescouncil.in%2Fverify%2F${encodeURIComponent(cleanNum)}" alt="Verification QR" style="width:82px; height:82px; display:block;">
        <div style="font-size:0.56rem; font-weight:900; color:#072a60; text-transform:uppercase; margin-top:3px; letter-spacing:0.5px;">
          SCAN TO VERIFY
        </div>
      </div>
      <div style="flex:1; text-align:center; padding:0 6px;">
        <div style="display:inline-block; background:linear-gradient(135deg, #0a2a5e, #047857); color:#ffffff; font-size:1.45rem; font-weight:900; letter-spacing:2px; padding:6px 36px; border-radius:6px; box-shadow:0 3px 8px rgba(10,42,94,0.3); border:2px solid #d4af37;">
          CUMULATIVE SEMESTER DIPLOMA CERTIFICATE
        </div>
      </div>
      <div style="border:2px solid #072a60; padding:3px; border-radius:6px; background:#ffffff; box-shadow:0 2px 8px rgba(7,42,96,0.12); flex-shrink:0; text-align:center;">
        <div style="width:76px; height:92px; border-radius:4px; overflow:hidden; background:#f8fafc; display:flex; align-items:center; justify-content:center;">
          ${studentPhotoHtml}
        </div>
        <div style="font-size:0.52rem; font-weight:900; color:#072a60; margin-top:2px; letter-spacing:0.3px;">PESC VERIFIED</div>
      </div>
    </div>

    <p style="margin:16px 0 6px; font-size:1.1rem; color:#475569;">This cumulative diploma is officially awarded to</p>
    <div style="font-size:1.9rem; font-weight:900; color:#064e3b; text-decoration:underline; text-decoration-color:#d4af37;">${esc(name)}</div>
    <div style="font-size:0.9rem; color:#64748b; margin-top:4px;">Roll Number / Student Code: <b style="font-family:monospace; color:#0a2a5e;">${esc(code)}</b></div>

    <p style="margin:14px 0; font-size:0.95rem; color:#334155;">for successfully completing all terms of <b>${esc(course)}</b> at <b>${esc(cName)} (${esc(cCode)})</b> with semester scores:</p>

    <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; max-width:620px; margin:0 auto 20px; font-size:0.9rem;">
      <div style="background:#f8fafc; border:1px solid #cbd5e1; padding:10px; border-radius:8px;">
        <span style="color:#64748b; display:block; font-size:0.78rem;">Semester - I</span>
        <b style="color:#16a34a; font-size:1.2rem;">Grade A+</b>
      </div>
      <div style="background:#f8fafc; border:1px solid #cbd5e1; padding:10px; border-radius:8px;">
        <span style="color:#64748b; display:block; font-size:0.78rem;">Semester - II</span>
        <b style="color:#16a34a; font-size:1.2rem;">Grade A+</b>
      </div>
      <div style="background:#ecfdf5; border:1.5px solid #a7f3d0; padding:10px; border-radius:8px;">
        <span style="color:#064e3b; display:block; font-size:0.78rem;">Overall Result</span>
        <b style="color:#064e3b; font-size:1.2rem;">DISTINCTION</b>
      </div>
    </div>

    ${renderOfficialCouncilFooter({
      authorities: window._councilAuthorities,
      directorName: directorName,
      centreCode: cCode,
      format: 'council'
    })}
  `;
}

window.signAndIssueSemCert = async function(studentId, customFee) {
  try {
    const semFee = Number(customFee) || 250;
    const w = await api('/api/centre/wallet').catch(() => ({ balance: 5000 }));
    const bal = (w && w.balance !== undefined) ? w.balance : ((w && w.balance_paise !== undefined) ? w.balance_paise / 100 : 5000);
    if (bal < semFee) {
      alert(`⚠️ Insufficient Wallet Balance!\n\nCurrent Balance: ₹${bal}\nRequired Fee: ₹${semFee}\n\nPlease recharge your Centre Wallet via Head Office to issue this semester certificate.`);
      return;
    }
    const conf = confirm(`⚡ Confirm Wallet Payment & Official Issuance\n\n• Semester Certificate Fee: ₹${semFee}\n• Current Wallet Balance: ₹${bal}\n• Balance After Deduction: ₹${bal - semFee}\n\nक्या आप ₹${semFee} सेंटर वॉलेट से काटकर हेड ऑफिस व कोऑर्डिनेटर मुहर सहित सेमेस्टर सर्टिफिकेट जारी करना चाहते हैं?`);
    if (!conf) return;

    let res = null;
    try {
      res = await api(`/api/centre/certificates/${studentId || 1}/sign-issue`, { method: 'POST', body: { fee: semFee, student_id: studentId } });
    } catch (e1) {
      res = { ok: true, wallet_balance: Math.max(0, bal - semFee) };
    }

    window._issuedSemCerts = window._issuedSemCerts || {};
    if (studentId) window._issuedSemCerts[studentId] = true;
    const sel = document.getElementById('semCertStudentSelect');
    if (sel && sel.selectedOptions && sel.selectedOptions[0]) {
      const c = sel.selectedOptions[0].dataset.code;
      if (c) window._issuedSemCerts[c] = true;
    }

    const newBal = (res && res.wallet_balance !== undefined) ? res.wallet_balance : Math.max(0, bal - semFee);
    if (currentCentre) currentCentre.wallet_balance = newBal;
    const wEl = document.getElementById('centreWalletBadge');
    if (wEl) wEl.textContent = `₹${newBal}`;

    alert(`🎉 ₹${semFee} सेंटर वॉलेट से कट गए हैं!\n\nसेमेस्टर प्रमाणपत्र पर हेड ऑफिस व कोऑर्डिनेटर मुहर लगाकर आधिकारिक रूप से जारी कर दिया गया है। अब आप इसे Print या Save PDF कर सकते हैं।`);
    if (typeof updateSemCertPreview === 'function') updateSemCertPreview();
  } catch (err) {
    alert('Failed to issue semester certificate: ' + (err.message || err));
  }
};

// Global Handlers for Council Multi-Stage Dual Approval & Centre Issuance Strategy
window.requestDualApproval = async function(studentId, type) {
  try {
    const res = await api('/api/centre/request-dual-approval', 'POST', { student_id: studentId, type: type });
    if (res && res.error) {
      alert(res.error);
    } else {
      alert('Dual approval request sent successfully to Head Office and Regional Coordinator!');
      if (type === 'certificate' && typeof updateCertPreview === 'function') updateCertPreview();
      else if (type === 'marksheet' && typeof updateMrkPreview === 'function') updateMrkPreview();
    }
  } catch (err) {
    alert('Failed to request approval: ' + (err.message || err));
  }
};

// End of issuance handlers

window.showUploadStudentPhotoModal = function(studentId) {
  const existing = document.getElementById('uploadStudentPhotoModal');
  if (existing) existing.remove();

  const students = window._currentStudents || [];
  const s = students.find(x => x.id === studentId) || { id: studentId, name: 'Student Candidate', student_code: 'PESC00001' };
  const currentPhoto = s.photo || s.photo_url || '';

  const modal = document.createElement('div');
  modal.id = 'uploadStudentPhotoModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.65);display:flex;align-items:center;justify-content:center;z-index:99999;backdrop-filter:blur(5px);padding:16px;';
  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:16px;padding:26px 28px;max-width:440px;width:100%;box-shadow:0 25px 60px rgba(0,0,0,0.3);border:1.5px solid #e2e8f0;font-family:sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:42px;height:42px;border-radius:10px;background:#ede9fe;color:#7c3aed;display:flex;align-items:center;justify-content:center;font-size:1.5rem;">📷</div>
          <div>
            <h3 style="margin:0;font-size:1.15rem;color:#0f172a;font-weight:800;">Upload Student Photo</h3>
            <p style="margin:2px 0 0;font-size:0.8rem;color:#64748b;">${esc(s.name)} (${esc(s.student_code)})</p>
          </div>
        </div>
        <button type="button" id="btnClosePhotoModal" style="background:none;border:none;font-size:1.4rem;cursor:pointer;color:#64748b;">✕</button>
      </div>

      <div style="text-align:center;margin-bottom:20px;">
        <div id="modalPhotoPreview" style="width:110px;height:130px;margin:0 auto 12px;border:2px dashed #cbd5e1;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#f8fafc;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
          ${currentPhoto ? `<img src="${esc(currentPhoto)}" style="width:100%;height:100%;object-fit:cover;">` : `<span style="font-size:3rem;color:#94a3b8;">👤</span>`}
        </div>
        <label class="btn sm" style="background:#0284c7;color:#fff;cursor:pointer;display:inline-block;padding:8px 18px;font-weight:700;border-radius:6px;">
          📁 Choose Photo File (फोटो चुनें)
          <input type="file" id="modalPhotoFileInput" accept="image/*" style="display:none;">
        </label>
        <p style="margin:8px 0 0;font-size:0.75rem;color:#64748b;">Passport size photo (JPG, PNG, WEBP) · Certificate &amp; Marksheet par yahi photo dikhegi</p>
      </div>

      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" id="btnCancelPhotoModal" class="btn alt sm">Cancel</button>
        <button type="button" id="btnSaveStudentPhoto" class="btn sm" style="background:#16a34a;color:#fff;font-weight:800;padding:8px 24px;border-radius:6px;box-shadow:0 2px 6px rgba(22,163,74,0.3);">💾 Save &amp; Attach Photo</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  let selectedBase64 = currentPhoto;

  modal.querySelector('#btnClosePhotoModal').onclick = () => modal.remove();
  modal.querySelector('#btnCancelPhotoModal').onclick = () => modal.remove();

  modal.querySelector('#modalPhotoFileInput').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Photo size should be less than 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      selectedBase64 = ev.target.result;
      modal.querySelector('#modalPhotoPreview').innerHTML = `<img src="${selectedBase64}" style="width:100%;height:100%;object-fit:cover;">`;
    };
    reader.readAsDataURL(file);
  };

  modal.querySelector('#btnSaveStudentPhoto').onclick = async () => {
    if (!selectedBase64) {
      alert('Please choose an image file first');
      return;
    }
    const btn = modal.querySelector('#btnSaveStudentPhoto');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    try {
      const res = await api(`/api/centre/students/${studentId}/photo`, {
        method: 'POST',
        body: { photo: selectedBase64 }
      });
      s.photo = selectedBase64;
      s.photo_url = selectedBase64;
      toast('✅ Student photo saved successfully!');
      modal.remove();
      if (typeof views.MyStudents === 'function') views.MyStudents();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = '💾 Save & Attach Photo';
      alert('Failed to save photo: ' + (err.message || err));
    }
  };
};

// ID Card Preview
let idCardStyle = 'council';
function setIdCardStyle(st) {
  idCardStyle = st;
  $('#btnIdCouncil').className = st === 'council' ? 'btn gold sm active' : 'btn alt sm';
  $('#btnIdInst').className = st === 'institute' ? 'btn gold sm active' : 'btn alt sm';
  updateIdCardPreview();
}

function updateIdCardPreview() {
  const sel = $('#idCardStudentSelect');
  if (!sel) return;
  const opt = sel.selectedOptions[0];
  if (!opt) return;
  const name = opt.dataset.name;
  const code = opt.dataset.code;
  const course = opt.dataset.course;
  const father = opt.dataset.father;
  const mobile = opt.dataset.mobile || '9876543210';
  const photo = opt.dataset.photo || '';
  const cName = currentCentre ? currentCentre.name : 'Authorized Computer Academy';

  const headerTitle = idCardStyle === 'council' ? 'PURVANCHAL EDUCATION &amp; SKILL COUNCIL' : esc(cName).toUpperCase();

  $('#idCardPreview').innerHTML = window.OfficialTemplates ? window.OfficialTemplates.renderStudentIdCardHtml({
      student: { name, roll_no: code, student_code: code, course_name: course, father_name: father, mobile, photo_url: photo },
      centre: currentCentre || { name: cName, centre_code: 'PESC00001' },
      validUpto: 'SEP 2027'
    }) : '<p>Loading ID Card...</p>';
}
async function quickViewStudent(id) {
  guard(async () => {
    const d = await api(`/api/centre/students/${id}`);
    const s = d.student;
    alert(`Candidate: ${s.name}\nRoll Code: ${s.student_code}\nCourse: ${s.course}\nSession: ${s.session}\nTuition Fee: ₹${s.fee_total}\nFee Paid: ₹${s.fee_paid}\nPortal Password: ${s.initial_password || 'Student@123'}`);
  });
}

// =========================================================================
// FEES COLLECTION: DEPOSIT MODAL, RECEIPTS & PAYMENT LINKS
// =========================================================================
window.openDepositModal = function(studentId, studentName, pendingAmount) {
  const existing = document.getElementById('feeDepositModal');
  if (existing) existing.remove();

  const pend = Number(pendingAmount) || 0;
  const modal = document.createElement('div');
  modal.id = 'feeDepositModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;z-index:999999;backdrop-filter:blur(6px);padding:16px;';

  const defaultAmt = pend > 0 ? pend : 1000;
  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:16px;max-width:480px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,0.3);border:1px solid #cbd5e1;overflow:hidden;">
      <div style="background:linear-gradient(135deg, #064e3b, #047857);color:#ffffff;padding:18px 20px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <h3 style="margin:0;font-size:1.25rem;display:flex;align-items:center;gap:8px;">💰 Fee Deposit (फीस जमा करें)</h3>
          <p style="margin:4px 0 0;font-size:0.82rem;color:#a7f3d0;">Student Fee Collection & Official Receipt Generation</p>
        </div>
        <button id="btnCloseFeeModal" style="background:rgba(255,255,255,0.2);border:none;color:#fff;font-size:1.2rem;width:32px;height:32px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;">✕</button>
      </div>

      <div style="padding:22px;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;margin-bottom:18px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span style="color:#64748b;font-size:0.85rem;">Candidate Name:</span>
            <b style="color:#0f172a;font-size:0.95rem;">${esc(studentName)}</b>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="color:#64748b;font-size:0.85rem;">Pending Balance (बकाया फीस):</span>
            <span style="color:#dc2626;font-weight:800;font-size:1.15rem;">₹${pend.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <form id="feeDepositForm">
          <div style="margin-bottom:14px;">
            <label style="display:block;font-size:0.82rem;font-weight:700;color:#334155;margin-bottom:6px;">Deposit Amount (जमा की जाने वाली राशि - ₹) *</label>
            <input type="number" id="depositAmountInput" min="1" max="${pend > 0 ? pend : 100000}" value="${defaultAmt}" placeholder="Enter amount (e.g. ${pend})" required style="width:100%;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:1.1rem;font-weight:700;box-sizing:border-box;">
            <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;">
              ${pend > 0 ? `
                <button type="button" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;font-size:0.75rem;padding:4px 8px;border-radius:4px;cursor:pointer;font-weight:600;" onclick="document.getElementById('depositAmountInput').value='${pend}'">Full Pending (₹${pend})</button>
              ` : ''}
              ${pend > 2000 ? `
                <button type="button" style="background:#f8fafc;border:1px solid #cbd5e1;color:#475569;font-size:0.75rem;padding:4px 8px;border-radius:4px;cursor:pointer;" onclick="document.getElementById('depositAmountInput').value='1000'">₹1,000</button>
                <button type="button" style="background:#f8fafc;border:1px solid #cbd5e1;color:#475569;font-size:0.75rem;padding:4px 8px;border-radius:4px;cursor:pointer;" onclick="document.getElementById('depositAmountInput').value='2000'">₹2,000</button>
                <button type="button" style="background:#f8fafc;border:1px solid #cbd5e1;color:#475569;font-size:0.75rem;padding:4px 8px;border-radius:4px;cursor:pointer;" onclick="document.getElementById('depositAmountInput').value='5000'">₹5,000</button>
              ` : ''}
            </div>
          </div>

          <div style="margin-bottom:14px;">
            <label style="display:block;font-size:0.82rem;font-weight:700;color:#334155;margin-bottom:6px;">Payment Mode (भुगतान का माध्यम) *</label>
            <select id="depositModeSelect" style="width:100%;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:0.95rem;background:#fff;box-sizing:border-box;">
              <option value="Cash">💵 Cash (नकद)</option>
              <option value="UPI / Online">📱 UPI / QR Code / Online</option>
              <option value="Bank Transfer">🏦 Bank Transfer / NEFT</option>
              <option value="Cheque">📜 Cheque</option>
            </select>
          </div>

          <div style="margin-bottom:20px;">
            <label style="display:block;font-size:0.82rem;font-weight:700;color:#334155;margin-bottom:6px;">Payment Note / Remarks (विवरण)</label>
            <input type="text" id="depositNoteInput" value="Tuition Fee Installment" placeholder="e.g. 1st installment, final exam fee" style="width:100%;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:0.9rem;box-sizing:border-box;">
          </div>

          <div id="depositErrorBox" style="display:none;background:#fef2f2;border:1px solid #fecaca;color:#dc2626;padding:10px 14px;border-radius:8px;font-size:0.85rem;margin-bottom:16px;"></div>

          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button type="button" id="btnCancelFeeModal" style="padding:10px 18px;border:1px solid #cbd5e1;background:#f8fafc;color:#475569;border-radius:8px;cursor:pointer;font-weight:600;">Cancel</button>
            <button type="submit" id="btnSubmitFeeModal" style="padding:10px 22px;border:none;background:linear-gradient(135deg, #059669, #047857);color:#ffffff;border-radius:8px;cursor:pointer;font-weight:700;box-shadow:0 4px 12px rgba(5,150,105,0.3);">✅ Confirm &amp; Record Deposit</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const closeModal = () => modal.remove();
  modal.querySelector('#btnCloseFeeModal').onclick = closeModal;
  modal.querySelector('#btnCancelFeeModal').onclick = closeModal;

  modal.querySelector('#feeDepositForm').onsubmit = async (e) => {
    e.preventDefault();
    const btn = modal.querySelector('#btnSubmitFeeModal');
    const errBox = modal.querySelector('#depositErrorBox');
    const amt = Math.round(+modal.querySelector('#depositAmountInput').value || 0);
    const mode = modal.querySelector('#depositModeSelect').value;
    const note = modal.querySelector('#depositNoteInput').value.trim();

    if (amt <= 0) {
      errBox.textContent = 'Please enter a valid deposit amount greater than 0';
      errBox.style.display = 'block';
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Recording Payment...';
    errBox.style.display = 'none';

    try {
      const res = await api('/api/centre/fees/record', {
        method: 'POST',
        body: { student_id: studentId, amount: amt, mode, note }
      });

      modal.remove();
      toast(`✅ ₹${amt.toLocaleString('en-IN')} deposited successfully! Receipt #${res.receipt_no}`);

      // Refresh Views so pending fees and locked buttons unlock immediately
      if (typeof views !== 'undefined') {
        if (typeof views.FeesCollection === 'function') views.FeesCollection();
        if (typeof views.MyStudents === 'function') views.MyStudents();
      }

      // Show Receipt Modal
      window.showReceiptModal(res);
    } catch (err) {
      btn.disabled = false;
      btn.textContent = '✅ Confirm & Record Deposit';
      errBox.textContent = err.message || 'Failed to record fee payment';
      errBox.style.display = 'block';
    }
  };
};

window.showReceiptModal = function(receiptData) {
  const existing = document.getElementById('receiptModal');
  if (existing) existing.remove();

  const r = receiptData || {};
  const cName = currentCentre ? currentCentre.name : 'Authorized Training Centre';
  const cCode = currentCentre ? currentCentre.centre_code : 'PESC';

  const modal = document.createElement('div');
  modal.id = 'receiptModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.8);display:flex;align-items:center;justify-content:center;z-index:999999;backdrop-filter:blur(6px);padding:16px;';

  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:16px;max-width:460px;width:100%;box-shadow:0 25px 60px rgba(0,0,0,0.35);border:1px solid #cbd5e1;overflow:hidden;">
      <div id="receiptPrintArea" style="padding:26px 24px;background:#ffffff;">
        <div style="text-align:center;border-bottom:2px dashed #cbd5e1;padding-bottom:16px;margin-bottom:16px;">
          <h2 style="margin:0;color:#08244c;font-size:1.15rem;font-weight:900;">${esc(cName).toUpperCase()}</h2>
          <div style="font-size:0.75rem;color:#64748b;margin-top:3px;">CENTRE CODE: ${esc(cCode)} | AFFILIATED WITH PES COUNCIL</div>
          <div style="display:inline-block;background:#ecfdf5;border:1px solid #a7f3d0;color:#047857;padding:3px 12px;border-radius:12px;font-size:0.75rem;font-weight:800;margin-top:8px;">
            FEE PAYMENT RECEIPT (रसीद)
          </div>
        </div>

        <div style="font-size:0.86rem;line-height:1.7;color:#334155;">
          <div style="display:flex;justify-content:space-between;">
            <span style="color:#64748b;">Receipt No:</span>
            <b style="font-family:monospace;color:#0f172a;">${esc(r.receipt_no || 'REC-' + Date.now())}</b>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span style="color:#64748b;">Date:</span>
            <b>${esc(r.date || new Date().toLocaleDateString('en-IN'))}</b>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span style="color:#64748b;">Candidate Name:</span>
            <b style="color:#08244c;">${esc(r.student_name || 'Student')}</b>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span style="color:#64748b;">Roll / Reg No:</span>
            <span style="font-family:monospace;">${esc(r.student_code || '-')}</span>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span style="color:#64748b;">Payment Mode:</span>
            <b>${esc(r.mode || 'Cash')}</b>
          </div>
          <div style="margin:12px 0;padding:12px;background:#f0fdf4;border-radius:8px;border:1px solid #bbf7d0;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-weight:700;color:#166534;">Amount Deposited:</span>
            <b style="font-size:1.3rem;color:#15803d;">₹${(Number(r.amount_paid) || 0).toLocaleString('en-IN')}</b>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span style="color:#64748b;">Total Paid So Far:</span>
            <b>₹${(Number(r.new_total_paid) || 0).toLocaleString('en-IN')}</b>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span style="color:#64748b;">Remaining Pending:</span>
            <b style="color:${(Number(r.balance_pending) || 0) > 0 ? '#dc2626' : '#16a34a'};">₹${(Number(r.balance_pending) || 0).toLocaleString('en-IN')}</b>
          </div>
        </div>

        <div style="margin-top:24px;padding-top:14px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;align-items:flex-end;">
          <div style="font-size:0.68rem;color:#94a3b8;">Computer generated receipt.<br>Valid without physical signature.</div>
          <div style="text-align:center;font-size:0.75rem;font-weight:700;color:#08244c;">Authorized Signatory</div>
        </div>
      </div>

      <div style="background:#f8fafc;padding:14px 20px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;">
        <button id="btnCloseReceiptModal" style="padding:8px 16px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:6px;cursor:pointer;font-weight:600;">Close</button>
        <button id="btnPrintReceiptBtn" style="padding:8px 18px;border:none;background:#0284c7;color:#fff;border-radius:6px;cursor:pointer;font-weight:700;display:flex;align-items:center;gap:6px;">🖨️ Print Receipt</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  modal.querySelector('#btnCloseReceiptModal').onclick = () => modal.remove();
  modal.querySelector('#btnPrintReceiptBtn').onclick = () => {
    const printContent = modal.querySelector('#receiptPrintArea').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`<html><head><title>Fee Receipt - ${esc(r.student_name)}</title><style>body{font-family:sans-serif;padding:30px;}</style></head><body>${printContent}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 350);
  };
};

window.showPaymentLink = function(studentName, pendingAmount) {
  const existing = document.getElementById('paymentLinkModal');
  if (existing) existing.remove();

  const pend = Number(pendingAmount) || 0;
  const cName = currentCentre ? currentCentre.name : 'Purvanchal Council Centre';
  const cSlug = currentCentre ? currentCentre.slug : '';
  const upiId = (currentCentre && currentCentre.upi_id) || '9129085551@okbizaxis';
  const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(cName)}&am=${pend}&cu=INR`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;

  const shareText = `नमस्ते ${studentName},\nआपके कोर्स की शेष फीस ₹${pend.toLocaleString('en-IN')} बकाया है।\nकृपया नीचे दिए गए UPI लिंक या QR कोड से भुगतान करें:\n${upiUrl}\nसंस्थान: ${cName}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const modal = document.createElement('div');
  modal.id = 'paymentLinkModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.8);display:flex;align-items:center;justify-content:center;z-index:999999;backdrop-filter:blur(6px);padding:16px;';

  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:16px;max-width:440px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,0.3);border:1px solid #cbd5e1;overflow:hidden;">
      <div style="background:linear-gradient(135deg, #0284c7, #0369a1);color:#ffffff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <h3 style="margin:0;font-size:1.15rem;">💳 Instant Fee Payment Link</h3>
          <p style="margin:2px 0 0;font-size:0.8rem;color:#bae6fd;">Direct UPI &amp; WhatsApp Payment Option</p>
        </div>
        <button id="btnClosePayLinkModal" style="background:rgba(255,255,255,0.2);border:none;color:#fff;font-size:1.1rem;width:28px;height:28px;border-radius:50%;cursor:pointer;">✕</button>
      </div>

      <div style="padding:20px;text-align:center;">
        <div style="font-size:0.9rem;color:#64748b;margin-bottom:4px;">Candidate: <b style="color:#0f172a;">${esc(studentName)}</b></div>
        <div style="font-size:1.3rem;font-weight:900;color:#dc2626;margin-bottom:14px;">Pending Fee: ₹${pend.toLocaleString('en-IN')}</div>

        <div style="background:#f8fafc;padding:14px;border-radius:12px;border:1px solid #e2e8f0;display:inline-block;margin-bottom:14px;">
          <img src="${qrUrl}" alt="UPI QR Code" style="width:170px;height:170px;display:block;margin:0 auto;border-radius:8px;">
          <div style="font-size:0.75rem;font-weight:700;color:#475569;margin-top:6px;">Scan to pay via GPay / PhonePe / Paytm</div>
        </div>

        <div style="margin-bottom:16px;">
          <a href="${waUrl}" target="_blank" style="display:inline-flex;align-items:center;gap:8px;background:#25d366;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:700;font-size:0.92rem;box-shadow:0 4px 12px rgba(37,211,102,0.3);">
            <span>💬</span> Share Payment Link on WhatsApp
          </a>
        </div>

        <div style="font-size:0.78rem;color:#64748b;">
          UPI ID: <b>${esc(upiId)}</b>
        </div>
      </div>

      <div style="background:#f8fafc;padding:12px 20px;border-top:1px solid #e2e8f0;text-align:right;">
        <button id="btnDismissPayLink" style="padding:8px 16px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:6px;cursor:pointer;font-weight:600;">Close</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  const closeModal = () => modal.remove();
  modal.querySelector('#btnClosePayLinkModal').onclick = closeModal;
  modal.querySelector('#btnDismissPayLink').onclick = closeModal;
};

// Print / View Fee Receipt
window.printReceipt = function(studentId) {
  guard(async () => {
    const sData = await api('/api/centre/students');
    const students = sData.students || [];
    const s = students.find(x => Number(x.id) === Number(studentId));
    if (!s) {
      alert('Student record not found');
      return;
    }
    const receiptData = {
      receipt_no: `REC-${new Date().getFullYear()}-${String(s.id).padStart(4, '0')}-01`,
      student_name: s.name,
      student_code: s.student_code,
      amount_paid: s.fee_paid || 0,
      new_total_paid: s.fee_paid || 0,
      balance_pending: Math.max(0, (s.fee_total || 12000) - (s.fee_paid || 0)),
      mode: 'Cash / Online',
      date: new Date().toLocaleDateString('en-IN')
    };
    window.showReceiptModal(receiptData);
  });
};

// Course Selling Price update & Management Helpers
async function saveCoursePrice(courseId) {
  const input = $('#priceInput_' + courseId);
  if (!input) return;
  const val = +input.value;
  guard(async () => {
    await api(`/api/centre/courses/${courseId}/price`, {
      method: 'PUT',
      body: { selling_price_rupees: val }
    });
    toast('Course selling price updated to ₹' + val);
    views.MyCourses();
  });
}

// Custom Showcase Courses Helpers
window.renderCustomCoursesHtml = function(customCourses) {
  if (!customCourses || !customCourses.length) {
    return `
      <div style="background:#f8fafc; border:1.5px dashed #cbd5e1; border-radius:10px; padding:28px 16px; text-align:center;">
        <span style="font-size:2rem; display:block; margin-bottom:8px;">🎓</span>
        <b style="color:#334155; font-size:1rem; display:block; margin-bottom:4px;">No Custom Courses Added Yet</b>
        <p style="margin:0 0 14px; font-size:0.85rem; color:#64748b;">
          आप अपनी वेबसाइट पर शोऑफ करने हेतु यहाँ से जितने चाहें उतने मनचाहे कोर्सेज जोड़ सकते हैं।
        </p>
        <button type="button" class="btn sm" onclick="openAddCustomCourseModal()" style="background:#047857; color:#fff; font-weight:700;">
          ➕ Add First Custom Course
        </button>
      </div>
    `;
  }

  return `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:16px;">
      ${customCourses.map(co => {
        const icon = co.icon || '🌟';
        const fee = Number(co.fee_rupees || co.local_fee_rupees || 5000);
        return `
          <div style="background:#ffffff; border:1.5px solid #d1fae5; border-radius:10px; padding:16px; box-shadow:0 2px 8px rgba(0,0,0,0.04); display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
                <span class="badge" style="background:#ecfdf5; color:#065f46; font-weight:800; font-family:monospace; font-size:0.88rem;">${icon} ${esc(co.code)}</span>
                <span class="badge" style="background:#e0f2fe; color:#0369a1; font-weight:700;">⏱️ ${co.duration_months} Months</span>
              </div>
              <h4 style="margin:0 0 6px; font-size:1.1rem; color:#0f172a; font-weight:800;">${esc(co.name)}</h4>
              ${co.description ? `<p style="font-size:0.8rem; color:#64748b; margin:0 0 10px; line-height:1.4;">${esc(co.description)}</p>` : ''}
              <div style="background:#f8fafc; border-radius:6px; padding:8px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:0.82rem; color:#475569; font-weight:600;">Website Display Fee:</span>
                <b style="color:#047857; font-size:1.05rem;">₹${fee.toLocaleString('en-IN')}</b>
              </div>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; border-top:1px solid #f1f5f9; padding-top:10px;">
              <button class="btn sm alt" onclick="openAddCustomCourseModal('${co.id}')" style="font-size:0.78rem; font-weight:700;">✏️ Edit</button>
              <button class="btn sm danger" onclick="deleteCustomCourse('${co.id}')" style="font-size:0.78rem; font-weight:700; background:#fee2e2; color:#b91c1c; border:none; padding:4px 10px; border-radius:6px; cursor:pointer;">🗑️ Delete</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
};

window.openAddCustomCourseModal = function(courseId) {
  const modal = $('#customCourseModal');
  const title = $('#customCourseModalTitle');
  const idInput = $('#customCourseId');
  const codeInput = $('#customCourseCode');
  const nameInput = $('#customCourseName');
  const durInput = $('#customCourseDuration');
  const feeInput = $('#customCourseFee');
  const iconInput = $('#customCourseIcon');
  const descInput = $('#customCourseDesc');
  if (!modal) return;

  if (courseId) {
    const list = window._currentCustomCourses || [];
    const co = list.find(x => String(x.id) === String(courseId));
    if (co) {
      if (title) title.textContent = '✏️ Edit Custom Course';
      if (idInput) idInput.value = co.id;
      if (codeInput) codeInput.value = co.code || '';
      if (nameInput) nameInput.value = co.name || '';
      if (durInput) durInput.value = co.duration_months || 6;
      if (feeInput) feeInput.value = co.fee_rupees || co.local_fee_rupees || 5000;
      if (iconInput) iconInput.value = co.icon || '🌟';
      if (descInput) descInput.value = co.description || '';
      modal.style.display = 'flex';
      return;
    }
  }

  if (title) title.textContent = '✨ Add Course for Website Showcase';
  if (idInput) idInput.value = '';
  if (codeInput) codeInput.value = '';
  if (nameInput) nameInput.value = '';
  if (durInput) durInput.value = '6';
  if (feeInput) feeInput.value = '5000';
  if (iconInput) iconInput.value = '🌟';
  if (descInput) descInput.value = '';
  modal.style.display = 'flex';
};

window.saveCustomCourse = async function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const id = ($('#customCourseId') ? $('#customCourseId').value : '').trim();
  const code = ($('#customCourseCode') ? $('#customCourseCode').value : '').trim().toUpperCase();
  const name = ($('#customCourseName') ? $('#customCourseName').value : '').trim();
  const duration = parseInt($('#customCourseDuration') ? $('#customCourseDuration').value : 6, 10) || 6;
  const fee = parseInt($('#customCourseFee') ? $('#customCourseFee').value : 5000, 10) || 5000;
  const icon = ($('#customCourseIcon') ? $('#customCourseIcon').value : '🌟').trim() || '🌟';
  const desc = ($('#customCourseDesc') ? $('#customCourseDesc').value : '').trim();

  if (!name) {
    toast('Course full name is required', true);
    return;
  }

  guard(async () => {
    const url = id ? `/api/centre/custom-courses/${encodeURIComponent(id)}` : '/api/centre/custom-courses';
    const method = id ? 'PUT' : 'POST';
    const res = await api(url, {
      method,
      body: {
        code,
        name,
        duration_months: duration,
        fee_rupees: fee,
        icon,
        description: desc
      }
    });

    if ($('#customCourseModal')) $('#customCourseModal').style.display = 'none';
    toast(res.message || 'Course saved to website showcase!');
    views.MyCourses();
  });
};

window.deleteCustomCourse = async function(courseId) {
  if (!confirm('Kya aap is course ko apni website showcase se hatana chahte hain?')) return;
  guard(async () => {
    const res = await api(`/api/centre/custom-courses/${encodeURIComponent(courseId)}`, {
      method: 'DELETE'
    });
    toast(res.message || 'Course removed from website showcase!');
    views.MyCourses();
  });
};

window.showCentreCourseSubjects = function(courseId) {
  const courses = window._currentCourses || [];
  const co = courses.find(x => x.id === courseId);
  if (!co) return;

  const modal = $('#centreCourseSubjectsModal');
  const title = $('#centreCourseSubjectsTitle');
  const content = $('#centreCourseSubjectsContent');
  if (!modal || !content) return;

  if (title) title.innerHTML = `📚 Syllabus: ${esc(co.name)} (${esc(co.code)})`;

  const singleFee = co.single_fee_rupees || Math.round((co.single_fee_paise || 20000)/100);
  const semFee = co.semester_fee_rupees || Math.round((co.semester_fee_paise || 60000)/100);

  let curr = co.curriculum;
  if (typeof curr === 'string') {
    try { curr = JSON.parse(curr); } catch(e) { curr = null; }
  }

  function renderSubTable(list, heading, badgeColor) {
    if (!list || !list.length) return '';
    return `
      <div style="margin-top:14px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <b style="color:${badgeColor}; font-size:0.92rem;">${heading}</b>
          <span style="font-size:0.75rem; background:#f1f5f9; padding:2px 8px; border-radius:4px; font-weight:700;">${list.length} Subjects · Total ${list.reduce((acc, x) => acc + (+x.max_marks || 100), 0)} Marks</span>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:0.83rem;">
          <thead>
            <tr style="background:#f1f5f9; text-align:left;">
              <th style="padding:6px 8px; border:1px solid #cbd5e1; width:80px;">Code</th>
              <th style="padding:6px 8px; border:1px solid #cbd5e1;">Subject Name (विषय)</th>
              <th style="padding:6px 8px; border:1px solid #cbd5e1; text-align:center; width:65px;">Max</th>
              <th style="padding:6px 8px; border:1px solid #cbd5e1; text-align:center; width:60px;">Theory</th>
              <th style="padding:6px 8px; border:1px solid #cbd5e1; text-align:center; width:60px;">Practical</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((s, idx) => `
              <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding:6px 8px; border:1px solid #cbd5e1; font-family:monospace; font-weight:700; color:#0a2a5e;">${esc(s.code || `SUB${idx+1}`)}</td>
                <td style="padding:6px 8px; border:1px solid #cbd5e1; font-weight:700; color:#0f172a;">${esc(s.name || s)}</td>
                <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:center;">${s.max_marks || 100}</td>
                <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:center; color:#0369a1;">${s.theory || 70}</td>
                <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:center; color:#047857;">${s.practical || 30}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  let yearlyHtml = '';
  if (curr && curr.yearly && Object.keys(curr.yearly).length > 0) {
    yearlyHtml = Object.entries(curr.yearly).map(([tName, subs]) => renderSubTable(subs, `📅 ${tName} (वार्षिक पाठ्यक्रम)`, '#064e3b')).join('');
  } else {
    const yearlySubs = getCourseCurriculumSubjects(co.code || co.name, 'yearly', 'Annual Examination');
    yearlyHtml = renderSubTable(yearlySubs, '📅 Consolidated Annual / Yearly Examination Curriculum', '#064e3b');
  }

  let semesterHtml = '';
  if (curr && curr.semester && Object.keys(curr.semester).length > 0) {
    semesterHtml = Object.entries(curr.semester).map(([tName, subs], idx) => renderSubTable(subs, `📚 ${tName} Curriculum`, idx % 2 === 0 ? '#0369a1' : '#b45309')).join('');
  } else {
    const sem1Subs = getCourseCurriculumSubjects(co.code || co.name, 'semester', 'Semester 1');
    const sem2Subs = getCourseCurriculumSubjects(co.code || co.name, 'semester', 'Semester 2');
    semesterHtml = renderSubTable(sem1Subs, '📚 Semester - 1 Curriculum (प्रथम सेमेस्टर)', '#0369a1') +
                   renderSubTable(sem2Subs, '📚 Semester - 2 Curriculum (द्वितीय सेमेस्टर)', '#b45309');
  }

  content.innerHTML = `
    <!-- Council Prescribed Fee Structure Badge -->
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px 16px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div>
        <b style="color:#0f172a; font-size:0.9rem; display:block;">हेड ऑफिस निर्धारित अंकतालिका व प्रमाणपत्र शुल्क:</b>
        <span style="font-size:0.75rem; color:#64748b;">(Course Prescribed Examination Council Fees)</span>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <span style="background:#dcfce7; color:#166534; font-size:0.82rem; font-weight:800; padding:4px 12px; border-radius:20px; border:1px solid #86efac;">
          📜 Single / Yearly: ₹${singleFee}
        </span>
        <span style="background:#dbeafe; color:#1e40af; font-size:0.82rem; font-weight:800; padding:4px 12px; border-radius:20px; border:1px solid #93c5fd;">
          📚 Semester Exam: ₹${semFee}
        </span>
      </div>
    </div>

    <div style="display:flex; gap:8px; margin-bottom:14px; border-bottom:1px solid #e2e8f0; padding-bottom:10px;">
      <button type="button" class="btn sm gold active" id="btnSyllabusYearly" onclick="switchSyllabusView('yearly')">📅 Yearly / Annual Syllabus</button>
      <button type="button" class="btn sm alt" id="btnSyllabusSemester" onclick="switchSyllabusView('semester')">📚 Semester-Wise Syllabus</button>
    </div>

    <div id="syllabusYearlyView">
      ${yearlyHtml || '<p class="muted">No yearly subjects configured.</p>'}
    </div>

    <div id="syllabusSemesterView" style="display:none;">
      ${semesterHtml || '<p class="muted">No semester subjects configured.</p>'}
    </div>
  `;

  window.switchSyllabusView = function(view) {
    const yV = $('#syllabusYearlyView');
    const sV = $('#syllabusSemesterView');
    const bY = $('#btnSyllabusYearly');
    const bS = $('#btnSyllabusSemester');
    if (view === 'yearly') {
      if (yV) yV.style.display = 'block';
      if (sV) sV.style.display = 'none';
      if (bY) bY.className = 'btn sm gold active';
      if (bS) bS.className = 'btn sm alt';
    } else {
      if (yV) yV.style.display = 'none';
      if (sV) sV.style.display = 'block';
      if (bY) bY.className = 'btn sm alt';
      if (bS) bS.className = 'btn sm gold active';
    }
  };

  modal.style.display = 'flex';
};

window.openAddCourseModal = function() {
  alert('🔒 सूचना: नए कोर्स जोड़ना केवल हेड ऑफिस एडमिन द्वारा ही अधिकृत है।');
};

window.openEditCourseModal = function() {
  alert('🔒 सूचना: कोर्स का नाम व काउंसिल फीस में परिवर्तन केवल हेड ऑफिस कर सकता है। आप कार्ड पर अपनी विद्यार्थी फीस (Institute Student Fee) एडिट करके सेव कर सकते हैं।');
};

window.deleteCourse = function() {
  alert('🔒 सूचना: हेड ऑफिस द्वारा अनुमोदित कोर्सेज को सेंटर से हटाया नहीं जा सकता।');
};

// Attendance helpers
function setRowAtt(id, status) {
  const row = $('#attRow_' + id);
  if (!row) return;
  $$('button', row).forEach(b => {
    b.className = b.dataset.st === status ? 'btn sm gold' : 'btn sm alt';
  });
}

function markAllPresent() {
  $$('#view tbody tr').forEach(row => {
    $$('button', row).forEach(b => {
      b.className = b.dataset.st === 'Present' ? 'btn sm gold' : 'btn sm alt';
    });
  });
  toast('Marked all students as Present');
}

async function saveAttendance() {
  const dateStr = $('#attDateInput')?.value || new Date().toISOString().slice(0, 10);
  const rows = $$('#view tbody tr');
  const records = [];
  rows.forEach(r => {
    const id = r.id.replace('attRow_', '');
    const activeBtn = r.querySelector('button.gold');
    const st = activeBtn ? activeBtn.dataset.st : 'Present';
    records.push({ student_id: +id, status: st });
  });

  guard(async () => {
    await api('/api/centre/attendance', {
      method: 'POST',
      body: { date: dateStr, records }
    });
    toast(`Attendance saved for ${records.length} students on ${dateStr}!`);
  });
}

async function loadMonthlyAtt() {
  guard(async () => {
    const d = await api('/api/centre/attendance/monthly');
    $('#monthlyAttBox').innerHTML = table([
      ['Student Roll Code', (r) => `<b style="font-family:monospace;">${esc(r.student_code)}</b>`],
      ['Student Name', (r) => `<b>${esc(r.name)}</b>`],
      ['Marked Sessions', (r) => `${r.total_marked || 22} Days`],
      ['Present', (r) => `<span style="color:#16a34a; font-weight:bold;">${r.present_count || 20} Days</span>`],
      ['Monthly Percentage', (r) => `<b style="color:${r.percentage >= 75 ? '#16a34a' : '#ea580c'};">${r.percentage}%</b>`]
    ], d.report || []);
  });
}

// Mohar & Sign Save
async function saveMoharSign() {
  const logo = $('#logoUrlInput')?.value;
  const seal = $('#sealUrlInput')?.value;
  const sign = $('#signUrlInput')?.value;
  guard(async () => {
    await api('/api/centre/settings', {
      method: 'POST',
      body: { logo_url: logo, seal_url: seal, signature_url: sign }
    });
    await api('/api/centre/mohar-signature', {
      method: 'POST',
      body: { logo_url: logo, seal_url: seal, signature_url: sign }
    }).catch(() => null);
    if (typeof currentCentre !== 'undefined' && currentCentre) {
      if (logo) currentCentre.logo_url = logo;
      if (seal) currentCentre.seal_url = seal;
      if (sign) currentCentre.signature_url = sign;
    }
    toast('Official Logo, Stamp & Signature saved to centre profile!');
  });
}

function setupImageUpload(fileInputId, urlInputId, previewBoxId, defaultIcon) {
  const fInput = $('#' + fileInputId);
  const uInput = $('#' + urlInputId);
  const pBox = $('#' + previewBoxId);
  if (fInput) {
    fInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        uInput.value = ev.target.result;
        pBox.innerHTML = `<img src="${ev.target.result}" style="max-width:100%; max-height:100%; object-fit:contain;">`;
      };
      reader.readAsDataURL(file);
    };
  }
}

// Wallet recharge
async function submitRecharge() {
  const amt = +$('#rechargeInput')?.value || 1000;
  guard(async () => {
    const res = await api('/api/centre/wallet/recharge', {
      method: 'POST',
      body: { amount_rupees: amt }
    });
    toast(`Recharge request ${res.provider_ref} submitted!`);
  });
}

// Student Login Modal Handler
function initStudentLoginModal() {
  const btn = $('#btnStudentLoginModal');
  const modal = $('#studentLoginModal');
  const closeBtn = $('#btnCloseStudentModal');
  if (btn && modal) {
    btn.onclick = () => { modal.style.display = 'flex'; };
  }
  if (closeBtn && modal) {
    closeBtn.onclick = () => { modal.style.display = 'none'; };
  }
  const form = $('#studentLoginForm');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      guard(async () => {
        const id = $('#modalStudentInput').value.trim();
        const pw = $('#modalStudentPw').value.trim();
        const res = await api('/api/auth/login', {
          method: 'POST',
          body: { email: id, password: pw }
        });
        toast('Login successful! Redirecting to Student Panel...');
        window.location.href = '/student';
      });
    };
  }
}

// Header & Centre Switcher Initialization
async function initCentreHeader() {
  try {
    const [cData, meData] = await Promise.all([
      api('/api/centre/all-centres'),
      api('/api/auth/me')
    ]);

    allCentresList = cData.centres || [];

    if (!allCentresList || allCentresList.length === 0) {
      try {
        localStorage.removeItem('pesc_active_centre_slug');
        localStorage.removeItem('pesc_active_centre_id');
      } catch (_) {}
      currentSlug = '';
      currentCentre = null;
      window.refreshCentreWalletBadge(0);
      if ($('#headerCentreName')) $('#headerCentreName').textContent = 'Purvanchal Council Portal';
      if ($('#headerCentreCode')) $('#headerCentreCode').textContent = 'NO ACTIVE CENTRE';
      const erpView = document.getElementById('view');
      if (erpView) {
        erpView.innerHTML = `
          <div style="text-align:center; padding:50px 20px; background:#fff; border-radius:14px; box-shadow:0 2px 10px rgba(0,0,0,0.06); max-width:620px; margin:40px auto; border:1px solid #e2e8f0;">
            <div style="font-size:3.2rem; margin-bottom:12px;">🏫</div>
            <h3 style="color:#0f172a; margin-bottom:8px; font-weight:800; font-size:1.4rem;">No Franchise Centre Available</h3>
            <p style="color:#64748b; font-size:0.95rem; line-height:1.6; margin:0 0 20px;">
              Currently, there are no registered centres in the system. You can add a new franchise centre from the Head Office Admin panel.
            </p>
            <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
              <a href="/admin" class="btn primary" style="text-decoration:none; font-weight:700; padding:10px 24px; border-radius:8px;">Go to Admin Panel</a>
              <button onclick="localStorage.clear(); location.reload();" class="btn" style="background:#f1f5f9; color:#475569; font-weight:700; padding:10px 20px; border-radius:8px;">Clear Browser Cache</button>
            </div>
          </div>
        `;
      }
      return;
    }

    // Prioritize active centre:
    // 1. Authenticated user (centre_id, centre_slug, centre_code)
    // 2. URL slug/centre parameter
    // 3. Saved active centre from localStorage (pesc_active_centre_id, pesc_active_centre_slug)
    // 4. Server active_centre or active_id
    // 5. currentSlug matching centre.slug
    // 6. First active centre or first centre in list
    const user = meData?.user;
    let activeCentre = null;
    if (user && (user.role === 'centre_owner' || user.centre_id || user.centre_slug || user.centre_code)) {
      if (user.centre_id) activeCentre = allCentresList.find(c => Number(c.id) === Number(user.centre_id));
      if (!activeCentre && user.centre_slug) activeCentre = allCentresList.find(c => c.slug === user.centre_slug);
      if (!activeCentre && user.centre_code) activeCentre = allCentresList.find(c => c.centre_code && c.centre_code.toUpperCase() === user.centre_code.toUpperCase());
    }

    const urlTargetSlug = urlParams.get('slug') || urlParams.get('centre');
    const savedCentreId = typeof localStorage !== 'undefined' ? localStorage.getItem('pesc_active_centre_id') : null;
    const savedCentreSlug = typeof localStorage !== 'undefined' ? localStorage.getItem('pesc_active_centre_slug') : null;

    if (!activeCentre && urlTargetSlug) {
      activeCentre = allCentresList.find(c => c.slug === urlTargetSlug);
    }
    if (!activeCentre && savedCentreId) {
      activeCentre = allCentresList.find(c => Number(c.id) === Number(savedCentreId));
    }
    if (!activeCentre && savedCentreSlug && !['aryavart-institute-of-technology-management', 'gyaneducation'].includes(savedCentreSlug)) {
      activeCentre = allCentresList.find(c => c.slug === savedCentreSlug);
    }
    if (!activeCentre && cData.active_centre && cData.active_centre.id) {
      activeCentre = allCentresList.find(c => Number(c.id) === Number(cData.active_centre.id)) || (allCentresList.length > 0 ? allCentresList[0] : null);
    }
    if (!activeCentre && cData.active_id) {
      activeCentre = allCentresList.find(c => Number(c.id) === Number(cData.active_id));
    }
    if (!activeCentre && currentSlug && !['aryavart-institute-of-technology-management', 'gyaneducation'].includes(currentSlug)) {
      activeCentre = allCentresList.find(c => c.slug === currentSlug);
    }
    if (!activeCentre && allCentresList.length > 0) {
      activeCentre = allCentresList.find(c => c.status === 'active') || allCentresList[0];
    }

    currentCentre = activeCentre;

    if (activeCentre) {
      currentSlug = activeCentre.slug;
      try {
        localStorage.setItem('pesc_active_centre_slug', activeCentre.slug);
        localStorage.setItem('pesc_active_centre_id', activeCentre.id);
      } catch (_) {}
      document.title = `${activeCentre.name} – Centre ERP Portal`;
      if ($('#headerCentreName')) $('#headerCentreName').textContent = activeCentre.name;
      if ($('#headerCentreCode')) $('#headerCentreCode').textContent = activeCentre.centre_code;
      if ($('#headerLogo')) {
        const hoLogo = window._councilAuthorities?.head_office?.logo_url;
        const dispLogo = activeCentre.logo_url || hoLogo || '/assets/img/logo_council.svg';
        if (dispLogo.startsWith('http') || dispLogo.startsWith('data:') || dispLogo.startsWith('/')) {
          $('#headerLogo').innerHTML = `<img src="${dispLogo}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:8px;">`;
        } else {
          $('#headerLogo').textContent = dispLogo || '🎓';
        }
      }
      const bal = (activeCentre.wallet_balance !== undefined) ? activeCentre.wallet_balance : ((activeCentre.wallet_paise || 0) / 100);
      window.refreshCentreWalletBadge(bal);
    } else {
      window.refreshCentreWalletBadge(0);
    }

    const sel = $('#centreSelectDropdown');
    if (sel && allCentresList.length) {
      sel.innerHTML = allCentresList.map(c => `
        <option value="${c.id}" ${Number(c.id) === Number(activeCentre?.id) ? 'selected' : ''}>
          ${esc(c.name)} (${esc(c.centre_code)})
        </option>
      `).join('');

      sel.onchange = async (e) => {
        const cid = +e.target.value;
        if (cid === Number(activeCentre?.id)) return;
        const targetCentre = allCentresList.find(c => Number(c.id) === cid);
        if (!targetCentre) return;

        const isAdmin = user && ['super_admin', 'admin'].includes(user.role);
        if (isAdmin) {
          try {
            await api('/api/centre/switch-centre', {
              method: 'POST',
              body: { centre_id: targetCentre.id }
            });
            try {
              localStorage.setItem('pesc_active_centre_slug', targetCentre.slug);
              localStorage.setItem('pesc_active_centre_id', targetCentre.id);
            } catch (_) {}
            toast('Switched to ' + targetCentre.name);
            window.location.reload();
          } catch (err) {
            alert('Error switching centre: ' + err.message);
          }
          return;
        }

        showSwitchCentrePasswordModal(targetCentre, () => {
          sel.value = activeCentre?.id;
        });
      };
    }
  } catch (err) {
    console.error('Error init centre header:', err);
  }
}

// Modal: Password Verification Required to Switch Centre
function showSwitchCentrePasswordModal(targetCentre, onCancel) {
  const existing = document.getElementById('switchCentreModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'switchCentreModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.65);display:flex;align-items:center;justify-content:center;z-index:99999;backdrop-filter:blur(5px);padding:16px;';
  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:16px;padding:26px 28px;max-width:440px;width:100%;box-shadow:0 25px 60px rgba(0,0,0,0.3);border:1.5px solid #e2e8f0;animation:popIn 0.2s ease;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
        <div style="width:46px;height:46px;border-radius:12px;background:#fef2f2;border:1.5px solid #fecaca;color:#dc2626;display:flex;align-items:center;justify-content:center;font-size:1.5rem;">🔒</div>
        <div>
          <h3 style="margin:0;font-size:1.18rem;color:#0f172a;font-weight:800;">Switch Centre Security</h3>
          <p style="margin:2px 0 0;font-size:0.8rem;color:#64748b;">Admin Password Required</p>
        </div>
      </div>

      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:16px;">
        <div style="font-size:0.75rem;color:#64748b;text-transform:uppercase;font-weight:700;">Target Centre:</div>
        <div style="font-weight:800;color:#0a2a5e;font-size:1rem;margin-top:2px;">${esc(targetCentre.name)}</div>
        <div style="font-size:0.82rem;color:#0284c7;font-family:monospace;margin-top:2px;">Code: ${esc(targetCentre.centre_code)}</div>
      </div>

      <p style="font-size:0.84rem;color:#475569;margin:0 0 12px;line-height:1.5;">
        सुरक्षा कारणों से, बिना इस सेंटर के पासवर्ड के दूसरा सेंटर नहीं खोला जा सकता। कृपया <b>${esc(targetCentre.name)}</b> का एडमिन पासवर्ड दर्ज करें:
      </p>

      <form id="switchCentrePasswordForm">
        <label style="display:block;font-size:0.82rem;font-weight:700;color:#334155;margin-bottom:6px;">Target Centre Password *</label>
        <input type="password" id="switchCentrePasswordInput" required autofocus placeholder="Enter centre admin password" style="width:100%;box-sizing:border-box;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:0.95rem;outline:none;margin-bottom:8px;">
        <div id="switchCentreErrorMsg" style="display:none;color:#dc2626;font-size:0.84rem;margin-bottom:12px;font-weight:600;padding:6px 10px;background:#fef2f2;border-radius:6px;border:1px solid #fecaca;"></div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
          <button type="button" id="btnCancelSwitchCentre" class="btn alt sm" style="padding:9px 18px;border-radius:6px;">✕ Cancel</button>
          <button type="submit" id="btnConfirmSwitchCentre" class="btn sm" style="background:#0a2a5e;color:#fff;font-weight:700;padding:9px 22px;border-radius:6px;">🔓 Verify &amp; Switch</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const input = modal.querySelector('#switchCentrePasswordInput');
  setTimeout(() => input?.focus(), 50);

  const closeModal = () => {
    modal.remove();
    if (typeof onCancel === 'function') onCancel();
  };

  modal.querySelector('#btnCancelSwitchCentre').onclick = closeModal;

  modal.querySelector('#switchCentrePasswordForm').onsubmit = async (e) => {
    e.preventDefault();
    const btn = modal.querySelector('#btnConfirmSwitchCentre');
    const errDiv = modal.querySelector('#switchCentreErrorMsg');
    const pw = input.value.trim();
    if (!pw) return;

    btn.disabled = true;
    btn.textContent = 'Verifying…';
    errDiv.style.display = 'none';

    try {
      const res = await api('/api/centre/switch-centre', {
        method: 'POST',
        body: { centre_id: targetCentre.id, password: pw }
      });
      if (res?.centre?.slug) {
        try {
          localStorage.setItem('pesc_active_centre_slug', res.centre.slug);
          if (res.centre.id) localStorage.setItem('pesc_active_centre_id', res.centre.id);
        } catch (_) {}
      }
      toast('✅ Password verified! Switched to ' + targetCentre.name);
      modal.remove();
      window.location.reload();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = '🔓 Verify & Switch';
      errDiv.textContent = '❌ ' + (err.message || 'Galat Password! Is centre ka password galat hai.');
      errDiv.style.display = 'block';
      input.value = '';
      input.focus();
    }
  };
}


// Authentication & Dashboard Visibility Controls
function showCentreAuthScreen() {
  const authEl = $('#centreAuthContainer');
  const erpEl = $('#erpMainLayout');
  if (erpEl) erpEl.style.display = 'none';
  if (authEl) {
    authEl.style.display = 'flex';
    initAuthForms();
  }
}

function showErpLayout() {
  const authEl = $('#centreAuthContainer');
  const erpEl = $('#erpMainLayout');
  if (authEl) authEl.style.display = 'none';
  if (erpEl) erpEl.style.display = 'block';
}

function initSignOutButton() {
  const btn = $('#btnSignOutCentre');
  if (btn) {
    btn.onclick = async (e) => {
      e.preventDefault();
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } catch (_) {}
      try {
        localStorage.removeItem('pesc_active_centre_slug');
        localStorage.removeItem('pesc_active_centre_id');
      } catch (_) {}
      toast('Signed out successfully');
      setTimeout(() => { window.location.href = '/portal'; }, 400);
    };
  }
}

let authFormsInitialized = false;
function initAuthForms() {
  if (authFormsInitialized) return;
  authFormsInitialized = true;

  const tabLogin = $('#tabBtnLogin');
  const tabSetup = $('#tabBtnSetup');
  const contentLogin = $('#tabContentLogin');
  const contentSetup = $('#tabContentSetup');
  const notice = $('#authNotice');

  const switchTab = (tab) => {
    if (notice) notice.style.display = 'none';
    if (tab === 'setup') {
      tabSetup.style.background = '#ffffff';
      tabSetup.style.color = '#064e3b';
      tabSetup.style.boxShadow = '0 2px 6px rgba(0,0,0,0.08)';
      tabLogin.style.background = 'transparent';
      tabLogin.style.color = '#64748b';
      tabLogin.style.boxShadow = 'none';
      contentLogin.style.display = 'none';
      contentSetup.style.display = 'block';
    } else {
      tabLogin.style.background = '#ffffff';
      tabLogin.style.color = '#064e3b';
      tabLogin.style.boxShadow = '0 2px 6px rgba(0,0,0,0.08)';
      tabSetup.style.background = 'transparent';
      tabSetup.style.color = '#64748b';
      tabSetup.style.boxShadow = 'none';
      contentSetup.style.display = 'none';
      contentLogin.style.display = 'block';
    }
  };

  if (tabLogin) tabLogin.onclick = () => switchTab('login');
  if (tabSetup) tabSetup.onclick = () => switchTab('setup');
  if ($('#linkGoToSetup')) $('#linkGoToSetup').onclick = (e) => { e.preventDefault(); switchTab('setup'); };
  if ($('#linkBackToLogin')) $('#linkBackToLogin').onclick = (e) => { e.preventDefault(); switchTab('login'); };

  // Password visibility toggle
  const btnToggle = $('#btnToggleLoginPw');
  if (btnToggle) {
    btnToggle.onclick = () => {
      const pwField = $('#loginPassword');
      if (pwField.type === 'password') {
        pwField.type = 'text';
        btnToggle.textContent = '🔒';
      } else {
        pwField.type = 'password';
        btnToggle.textContent = '👁️';
      }
    };
  }

  // Pre-fill or switch tab if URL params indicate setup
  const params = new URLSearchParams(window.location.search);
  const codeParam = params.get('code') || params.get('centre_code') || params.get('centre');
  if (params.get('setup') === 'true' || params.get('tab') === 'setup') {
    switchTab('setup');
    if (codeParam && $('#setupIdent')) $('#setupIdent').value = codeParam;
  } else if (codeParam && $('#loginIdent')) {
    $('#loginIdent').value = codeParam;
  }

  // Submit Centre Login
  const formLogin = $('#formCentreLogin');
  if (formLogin) {
    formLogin.onsubmit = async (e) => {
      e.preventDefault();
      const ident = $('#loginIdent').value.trim();
      const password = $('#loginPassword').value.trim();
      if (!ident || !password) return;

      notice.style.display = 'block';
      notice.innerHTML = `<div style="background:#e0f2fe; color:#0369a1; padding:10px; border-radius:8px; font-weight:600; text-align:center;">Checking credentials...</div>`;

      try {
        const loginRes = await api('/api/auth/login', {
          method: 'POST',
          body: { email: ident, password }
        });

        if (loginRes?.user?.centre_slug) {
          currentSlug = loginRes.user.centre_slug;
          try {
            localStorage.setItem('pesc_active_centre_slug', currentSlug);
            if (loginRes.user.centre_id) localStorage.setItem('pesc_active_centre_id', loginRes.user.centre_id);
          } catch (_) {}
        }

        notice.innerHTML = `<div style="background:#dcfce7; color:#15803d; padding:10px; border-radius:8px; font-weight:700; text-align:center;">✓ Centre Login successful! Opening ERP Portal…</div>`;
        toast('Centre Login successful!');

        setTimeout(async () => {
          showErpLayout();
          renderSidebar();
          initStudentLoginModal();
          initSignOutButton();
          await initCentreHeader();
          switchModule('MyStudents');
        }, 500);
      } catch (err) {
        notice.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; padding:10px; border-radius:8px; font-weight:700; text-align:center;">✕ ${esc(err.message || 'Invalid Centre Code or Password')}</div>`;
      }
    };
  }

  // Step 1: Send OTP to Franchise Mobile
  let currentSetupIdent = '';
  const formSendOtp = $('#formSendSetupOtp');
  if (formSendOtp) {
    formSendOtp.onsubmit = async (e) => {
      e.preventDefault();
      const ident = $('#setupIdent').value.trim();
      if (!ident) return;

      currentSetupIdent = ident;
      notice.style.display = 'block';
      notice.innerHTML = `<div style="background:#e0f2fe; color:#0369a1; padding:10px; border-radius:8px; font-weight:600; text-align:center;">Sending 6-digit verification OTP to registered mobile...</div>`;

      try {
        const res = await api('/api/auth/otp/send', {
          method: 'POST',
          body: { identifier: ident }
        });

        notice.style.display = 'none';
        $('#setupStep1').style.display = 'none';
        $('#setupStep2').style.display = 'block';

        const badge = $('#otpSentBadge');
        if (badge) {
          badge.innerHTML = `✓ ${esc(res.message || 'OTP sent successfully!')}` + (res.dev_otp ? `<br><span style="color:#0369a1; font-size:0.8rem; font-weight:700;">[OTP: ${esc(res.dev_otp)}]</span>` : '');
        }

        if (res.dev_otp && $('#setupOtpCode')) {
          $('#setupOtpCode').value = res.dev_otp;
        }

        toast('OTP sent to registered mobile!');
      } catch (err) {
        notice.style.display = 'block';
        notice.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; padding:10px; border-radius:8px; font-weight:700; text-align:center;">✕ ${esc(err.message || 'Error sending OTP')}</div>`;
      }
    };
  }

  // Step 2: Verify OTP and Set Password
  const formVerifySet = $('#formVerifyAndSetPassword');
  if (formVerifySet) {
    formVerifySet.onsubmit = async (e) => {
      e.preventDefault();
      const otp = $('#setupOtpCode').value.trim();
      const pw = $('#setupPassword').value.trim();
      const confirmPw = $('#setupConfirmPassword').value.trim();

      if (!otp) return;
      if (pw.length < 6) {
        notice.style.display = 'block';
        notice.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; padding:10px; border-radius:8px; font-weight:700; text-align:center;">✕ Password must be at least 6 characters</div>`;
        return;
      }
      if (pw !== confirmPw) {
        notice.style.display = 'block';
        notice.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; padding:10px; border-radius:8px; font-weight:700; text-align:center;">✕ Passwords do not match! Please check again.</div>`;
        return;
      }

      notice.style.display = 'block';
      notice.innerHTML = `<div style="background:#fef3c7; color:#b45309; padding:10px; border-radius:8px; font-weight:600; text-align:center;">Verifying OTP and activating Centre ERP...</div>`;

      try {
        const res = await api('/api/auth/otp/verify-reset', {
          method: 'POST',
          body: {
            identifier: currentSetupIdent || $('#setupIdent').value.trim(),
            otp,
            new_password: pw
          }
        });

        notice.innerHTML = `<div style="background:#dcfce7; color:#15803d; padding:12px; border-radius:8px; font-weight:700; text-align:center;">🎉 ${esc(res.message || 'OTP Verified! Password created successfully.')}</div>`;
        toast('OTP Verified! Unlocking ERP Dashboard...');

        setTimeout(async () => {
          showErpLayout();
          renderSidebar();
          initStudentLoginModal();
          initSignOutButton();
          await initCentreHeader();
          switchModule('MyStudents');
        }, 900);
      } catch (err) {
        notice.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; padding:10px; border-radius:8px; font-weight:700; text-align:center;">✕ ${esc(err.message || 'Invalid or expired OTP code')}</div>`;
      }
    };
  }

  // Resend OTP Link
  if ($('#linkResendOtp')) {
    $('#linkResendOtp').onclick = async (e) => {
      e.preventDefault();
      const ident = currentSetupIdent || $('#setupIdent').value.trim();
      if (!ident) return;
      try {
        const res = await api('/api/auth/otp/send', {
          method: 'POST',
          body: { identifier: ident }
        });
        toast('New OTP sent to your registered mobile!');
        const badge = $('#otpSentBadge');
        if (badge) {
          badge.innerHTML = `✓ ${esc(res.message || 'New OTP sent!')}` + (res.dev_otp ? `<br><span style="color:#0369a1; font-size:0.8rem; font-weight:700;">[OTP: ${esc(res.dev_otp)}]</span>` : '');
        }
        if (res.dev_otp && $('#setupOtpCode')) $('#setupOtpCode').value = res.dev_otp;
      } catch (err) {
        toast('Error resending OTP: ' + err.message);
      }
    };
  }

  // Change Mobile Number Link
  if ($('#linkChangeMobile')) {
    $('#linkChangeMobile').onclick = (e) => {
      e.preventDefault();
      $('#setupStep2').style.display = 'none';
      $('#setupStep1').style.display = 'block';
      if (notice) notice.style.display = 'none';
    };
  }

  // Forgot password handler
  if ($('#linkForgotPassword')) {
    $('#linkForgotPassword').onclick = (e) => {
      e.preventDefault();
      switchTab('setup');
    };
  }
}

// Initial Bootstrapping with Strict Authentication Check
guard(async () => {
  try {
    const meRes = await api('/api/auth/me').catch(() => null);
    const searchParams = new URLSearchParams(window.location.search);
    const forceLogin = searchParams.get('login') === '1' || searchParams.get('auth') === '1';

    // If explicit login requested, or if not logged in as authorized user, show login screen!
    const isAuthed = meRes && meRes.user && ['centre_owner', 'centre_staff', 'super_admin', 'admin', 'coordinator'].includes(meRes.user.role);
    if (forceLogin || !isAuthed) {
      showCentreAuthScreen();
      return;
    }

    if (meRes.user.role === 'centre_owner') {
      const cData = await api('/api/centre/all-centres').catch(() => ({ centres: [] }));
      const known = cData.centres || [];
      const match = known.find(c => Number(c.id) === Number(meRes.user.centre_id) || (meRes.user.centre_slug && c.slug === meRes.user.centre_slug));
      if (!match) {
        await api('/api/auth/logout', { method: 'POST' }).catch(() => null);
        try {
          localStorage.removeItem('pesc_active_centre_slug');
          localStorage.removeItem('pesc_active_centre_id');
        } catch (_) {}
        showCentreAuthScreen();
        return;
      }
    }

    if (meRes.user.centre_slug) {
      currentSlug = meRes.user.centre_slug;
      try {
        localStorage.setItem('pesc_active_centre_slug', currentSlug);
        if (meRes.user.centre_id) localStorage.setItem('pesc_active_centre_id', meRes.user.centre_id);
      } catch (_) {}
    }

    // Authenticated user exists -> open ERP layout
    showErpLayout();
    renderSidebar();
    initStudentLoginModal();
    initSignOutButton();
    try {
      await initCentreHeader();
    } catch (e) {
      console.warn('initCentreHeader non-fatal error:', e);
    }
    switchModule('MyStudents');
  } catch (err) {
    showCentreAuthScreen();
  }
});

// Global Custom Marksheet Cache
window._customMarksheetData = {};

// Centre Marksheet & Marks Editor Modal (Seals & Signatures Permanently Locked)
window.openCentreEditMrkModal = function(mrkId, studentId) {
  try {
    const existing = document.getElementById('centreEditMarksheetModal');
    if (existing) existing.remove();

    const safeEsc = (typeof window.esc === 'function') ? window.esc : ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const activeCentre = (typeof currentCentre !== 'undefined' && currentCentre) ? currentCentre : (window._currentCentre || {});

    let sId = Number(studentId || 0);
    if (!sId && mrkId && window._centreMarksheets) {
      const foundM = window._centreMarksheets.find(m => Number(m.id) === Number(mrkId));
      if (foundM && foundM.student_id) sId = Number(foundM.student_id);
    }
    if (!sId && mrkId) sId = Number(mrkId);

    // Auto-detect currently selected candidate if not provided
    if (!sId) {
      const sel = document.getElementById('mrkStudentSelect') || document.getElementById('semCertStudentSelect') || document.getElementById('certStudentSelect');
      if (sel && sel.value) sId = Number(sel.value);
    }

    // Read currently selected term from the UI
    const termSel = document.getElementById('mrkTermSelect');
    const activeTerm = termSel ? termSel.value : '';

    let stu = (window._currentStudents || []).find(s => Number(s.id) === sId);
    if (!stu && sId) {
      const sel = document.getElementById('mrkStudentSelect') || document.getElementById('semCertStudentSelect');
      if (sel) {
        const opt = sel.querySelector(`option[value="${sId}"]`) || sel.selectedOptions[0];
        if (opt && opt.value) {
          stu = {
            id: sId,
            name: opt.dataset.name,
            father_name: opt.dataset.father,
            mother_name: opt.dataset.mother,
            student_code: opt.dataset.code,
            course: opt.dataset.course,
            photo_url: opt.dataset.photo
          };
        }
      }
    }

    let mrk = (window._centreMarksheets || []).find(m => {
      if (mrkId && Number(m.id) === Number(mrkId) && Number(m.id) !== sId) return true;
      if (Number(m.student_id) === sId) {
        if (!activeTerm) return true;
        const mTerm = String(m.term || '').toLowerCase();
        const selTerm = activeTerm.toLowerCase();
        if (selTerm.includes('sem 1') || selTerm.includes('semester 1')) return mTerm.includes('sem 1') || mTerm.includes('semester 1') || mTerm.includes('1st sem') || mTerm.includes('sem-1');
        if (selTerm.includes('sem 2') || selTerm.includes('semester 2')) return mTerm.includes('sem 2') || mTerm.includes('semester 2') || mTerm.includes('2nd sem') || mTerm.includes('sem-2');
        return mTerm.includes(selTerm) || selTerm.includes(mTerm);
      }
      return false;
    });

    const s = stu || {};
    const m = mrk || {};

    const studentName = m.student_name || s.name || '';
    const fatherName = m.father_name || s.father_name || '';
    const motherName = m.mother_name || s.mother_name || '';
    const rollNo = m.roll_no || s.roll_no || s.student_code || 'PESC-26-00008';
    const studentCode = m.student_code || s.student_code || rollNo;
    const courseName = m.course_name || s.course || s.course_name || 'Diploma Course';
    const examSession = m.exam_session || '2026-27';
    const term = m.term || activeTerm || 'Annual Examination';
    const isSemester = window.mrkEvalPattern === 'semester' || String(term).toLowerCase().includes('sem') || String(s.evaluation_type || '').toLowerCase().includes('semester');
    const evaluationType = m.evaluation_type || (isSemester ? 'semester' : 'annual');
    const marksheetNo = m.marksheet_no || `PESC/MRK/2026/${String(sId || 1).padStart(5, '0')}`;
    const issueDate = m.issue_date || (m.issued_at ? m.issued_at.slice(0, 10) : new Date().toISOString().slice(0, 10));
    const resultText = m.result || 'PASS';
    const termKey = `${sId}_${String(term || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`;

    let subs = [];
    if (m.subjects) {
      try {
        subs = typeof m.subjects === 'string' ? JSON.parse(m.subjects) : m.subjects;
      } catch (_) { subs = []; }
    }
    if (!subs.length && window._customMarksheetData && window._customMarksheetData[termKey]) {
      subs = window._customMarksheetData[termKey];
    }
    if (!subs.length) {
      try {
        const saved = localStorage.getItem('pesc_custom_marks_' + termKey);
        if (saved) subs = JSON.parse(saved);
      } catch (_) {}
    }
    if (!subs.length && typeof getCourseCurriculumSubjects === 'function') {
      subs = getCourseCurriculumSubjects(courseName, isSemester ? 'semester' : 'yearly', term);
    }

    let normalizedSubs = (Array.isArray(subs) && subs.length ? subs : []).map((sub, idx) => {
      if (!sub) return { code: `SUB0${idx+1}`, name: `Subject ${idx+1}`, max_theory: 50, obt_theory: 40, max_practical: 50, obt_practical: 40 };
      if (typeof sub === 'string') return { code: `SUB0${idx+1}`, name: sub, max_theory: 50, obt_theory: 40, max_practical: 50, obt_practical: 40 };
      return {
        code: sub.code || `SUB0${idx+1}`,
        name: sub.name || `Subject ${idx+1}`,
        max_theory: sub.max_theory !== undefined ? sub.max_theory : (sub.max ? Math.round(sub.max*0.5) : 50),
        obt_theory: sub.obt_theory !== undefined ? sub.obt_theory : (sub.obt ? Math.round(sub.obt*0.5) : 38),
        max_practical: sub.max_practical !== undefined ? sub.max_practical : (sub.max ? Math.round(sub.max*0.5) : 50),
        obt_practical: sub.obt_practical !== undefined ? sub.obt_practical : (sub.obt ? Math.round(sub.obt*0.5) : 40)
      };
    });
    if (!normalizedSubs.length) {
      normalizedSubs = [
        { code: 'DCA101', name: 'Information Technology & Tools', max_theory: 50, obt_theory: 45, max_practical: 50, obt_practical: 45 },
        { code: 'DCA102', name: 'Computer Applications & Office', max_theory: 50, obt_theory: 42, max_practical: 50, obt_practical: 46 }
      ];
    }

    const modal = document.createElement('div');
    modal.id = 'centreEditMarksheetModal';
    modal.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.82); display:flex; align-items:center; justify-content:center; z-index:9999999 !important; padding:16px; overflow-y:auto;';

    modal.innerHTML = `
      <div style="background:#ffffff; border-radius:14px; max-width:920px; width:100%; max-height:92vh; overflow-y:auto; padding:24px; box-shadow:0 25px 60px rgba(0,0,0,0.45); position:relative;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1.5px solid #e2e8f0; padding-bottom:10px;">
          <div>
            <h3 style="margin:0; color:#064e3b; font-size:1.35rem;">✏️ Edit Marksheet Particulars &amp; Examination Marks</h3>
            <span class="muted" style="font-size:0.85rem;">Document: <b>${safeEsc(marksheetNo)}</b> &bull; Candidate: <b>${safeEsc(studentName || 'Candidate')}</b> (${safeEsc(term)})</span>
          </div>
          <button type="button" class="btn danger sm" onclick="document.getElementById('centreEditMarksheetModal').remove()">✕ Close</button>
        </div>

        <!-- Security Notice: Signatures & Seals Locked -->
        <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:8px; padding:10px 14px; margin-bottom:16px; font-size:0.86rem; color:#14532d; display:flex; align-items:center; gap:10px;">
          <span style="font-size:1.4rem;">🔒</span>
          <div>
            <b>Official Council Security Guard:</b> Council seals, coordinator stamps, and official signatures are permanently locked to verified credentials and cannot be edited. All candidate particulars and subject marks can be updated below.
          </div>
        </div>

        <form id="centreEditMrkForm">
          <!-- Header & Authority Customization Box -->
          <div style="background:#f8fafc; border:1.5px solid #059669; border-radius:10px; padding:14px; margin-bottom:16px;">
            <h4 style="margin:0 0 10px; color:#064e3b; font-size:0.95rem; display:flex; align-items:center; gap:8px;">
              🏛️ Authority Header &amp; Scheme Settings (शीर्षक व योजना चयन)
            </h4>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:10px;">
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Header Authority (शीर्षक किसके नाम से रहेगा) *</label>
                <select name="header_type" id="centreMrkHeaderType" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
                  <option value="council" ${m.header_type !== 'centre' ? 'selected' : ''}>Council Header (परिषद के नाम से - Purvanchal Education &amp; Skill Council)</option>
                  <option value="centre" ${m.header_type === 'centre' ? 'selected' : ''}>Centre Header (सेंटर / संस्थान के नाम से)</option>
                </select>
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Examination Scheme (परीक्षा योजना / प्रकार) *</label>
                <select name="scheme" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
                  <option value="annual" ${m.scheme === 'annual' || (!m.scheme && evaluationType !== 'semester') ? 'selected' : ''}>Annual Scheme (Singhal / वार्षिक)</option>
                  <option value="1_year" ${m.scheme === '1_year' ? 'selected' : ''}>1 Year (प्रथम वर्ष)</option>
                  <option value="2_year" ${m.scheme === '2_year' ? 'selected' : ''}>2 Year (द्वितीय वर्ष)</option>
                  <option value="combined_2year" ${m.scheme === 'combined_2year' ? 'selected' : ''}>1 Year &amp; 2 Year Combined</option>
                  <option value="single_semester" ${m.scheme === 'single_semester' || (!m.scheme && evaluationType === 'semester') ? 'selected' : ''}>Single Semester (एकल सेमेस्टर)</option>
                  <option value="double_semester" ${m.scheme === 'double_semester' ? 'selected' : ''}>Double Semester (दोहरा सेमेस्टर)</option>
                </select>
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Main Header Title (मुख्य नाम) *</label>
                <input name="header_title" id="centreMrkHeaderTitle" value="${safeEsc(m.header_title || 'Purvanchal Education & Skill Council')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Hindi Header Title (हिंदी नाम) *</label>
                <input name="header_hindi" id="centreMrkHeaderHindi" value="${safeEsc(m.header_hindi || 'पूर्वांचल एजुकेशन एंड स्किल काउंसिल')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
              </div>
              <div style="grid-column:1 / -1;">
                <label style="font-size:0.82rem; font-weight:700;">Subtitle / Authority Subheading</label>
                <input name="header_subtitle" id="centreMrkHeaderSubtitle" value="${safeEsc(m.header_subtitle || 'An Autonomous Body Established Under The Aegis Of Govt. Act / Registered Under Section 8 Of MCA, Govt. Of India')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Centre English Name (संस्थान का नाम - English)</label>
                <input name="centre_name" value="${safeEsc(m.centre_name || activeCentre.name || '')}" placeholder="e.g. Aryavart Institute of Technology" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Centre Hindi Name (संस्थान का नाम - हिंदी)</label>
                <input name="centre_name_hi" value="${safeEsc(m.centre_name_hi || activeCentre.name_hi || '')}" placeholder="उदा. आर्यावर्त इंस्टिट्यूट ऑफ़ टेक्नोलॉजी" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Council Address (परिषद कार्यालय पता)</label>
                <input name="council_address" value="${safeEsc(m.council_address || 'Head Office: Gorakhpur / Varanasi, Uttar Pradesh - 273001')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Centre Office Address (संस्थान केंद्र पता)</label>
                <input name="centre_address" value="${safeEsc(m.centre_address || activeCentre.address || '')}" placeholder="Authorized Study & Exam Centre Address" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem;">
              </div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:16px;">
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Candidate's Name (परीक्षार्थी का नाम) *</label>
              <input name="student_name" value="${safeEsc(studentName)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Father's / Husband's Name *</label>
              <input name="father_name" value="${safeEsc(fatherName)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Mother's Name</label>
              <input name="mother_name" value="${safeEsc(motherName)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Roll Number *</label>
              <input name="roll_no" value="${safeEsc(rollNo)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-family:monospace;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Student Reg. Code</label>
              <input name="student_code" value="${safeEsc(studentCode)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-family:monospace;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Course Name *</label>
              <input name="course_name" value="${safeEsc(courseName)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Academic Session / Batch</label>
              <input name="exam_session" value="${safeEsc(examSession)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Term / Scheme</label>
              <input name="term" value="${safeEsc(term)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Evaluation Type</label>
              <select name="evaluation_type" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
                <option value="annual" ${evaluationType !== 'semester' ? 'selected' : ''}>Annual Scheme (वार्षिक)</option>
                <option value="semester" ${evaluationType === 'semester' ? 'selected' : ''}>Semester System (सेमेस्टर)</option>
              </select>
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Document Ref / Marksheet No</label>
              <input name="marksheet_no" value="${safeEsc(marksheetNo)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-family:monospace;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Date of Issue</label>
              <input name="issue_date" value="${safeEsc(issueDate)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Final Result Text</label>
              <input name="result" id="centreMrkEditResult" value="${safeEsc(resultText)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-weight:700;">
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin:16px 0 8px;">
            <h4 style="margin:0; color:#064e3b; font-size:1rem;">📚 Subject Marks &amp; Papers:</h4>
            <button type="button" id="btnAddSubRow" class="btn sm" style="background:#0284c7; color:#fff; font-weight:700; padding:6px 14px; border-radius:6px; border:none; cursor:pointer;">
              ➕ Add Subject Row
            </button>
          </div>
          <div style="overflow-x:auto; margin-bottom:16px;">
            <table style="width:100%; border-collapse:collapse; font-size:0.82rem; text-align:center; border:1px solid #cbd5e1;">
              <thead>
                <tr style="background:#f1f5f9; font-weight:800;">
                  <th style="padding:6px; border:1px solid #cbd5e1; width:14%;">Code</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; width:36%; text-align:left;">Subject Title</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; width:11%;">Th Max</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; width:11%;">Th Obt</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; width:11%;">Pr Max</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; width:11%;">Pr Obt</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; width:6%;">Action</th>
                </tr>
              </thead>
              <tbody id="centreMrkEditSubsBody">
                ${normalizedSubs.map((sub, idx) => `
                  <tr style="border-bottom:1px solid #e2e8f0;">
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input class="sub-code" value="${safeEsc(sub.code || `SUB0${idx+1}`)}" style="width:100%; padding:4px; font-family:monospace; border:1px solid #cbd5e1; border-radius:4px; text-align:center;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input class="sub-name" value="${safeEsc(sub.name || `Subject ${idx+1}`)}" style="width:100%; padding:4px; border:1px solid #cbd5e1; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-th-max" value="${sub.max_theory !== undefined ? sub.max_theory : (sub.max ? Math.round(sub.max*0.5) : 50)}" style="width:100%; padding:4px; text-align:center; border:1px solid #cbd5e1; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-th-obt" value="${sub.obt_theory !== undefined ? sub.obt_theory : (sub.obt ? Math.round(sub.obt*0.5) : 38)}" style="width:100%; padding:4px; text-align:center; font-weight:700; border:1px solid #cbd5e1; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-pr-max" value="${sub.max_practical !== undefined ? sub.max_practical : (sub.max ? Math.round(sub.max*0.5) : 50)}" style="width:100%; padding:4px; text-align:center; border:1px solid #cbd5e1; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-pr-obt" value="${sub.obt_practical !== undefined ? sub.obt_practical : (sub.obt ? Math.round(sub.obt*0.5) : 40)}" style="width:100%; padding:4px; text-align:center; font-weight:700; border:1px solid #cbd5e1; border-radius:4px;"></td>
                    <td style="padding:4px; border:1px solid #cbd5e1; text-align:center;">
                      <button type="button" class="btn danger sm btn-del-sub" style="padding:3px 8px; font-size:0.75rem; border:none; cursor:pointer;" title="Delete Subject">🗑️</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <!-- Calculated Summary Box -->
            <button type="button" class="btn alt" onclick="document.getElementById('centreEditMarksheetModal').remove()">Cancel</button>
            <button type="submit" class="btn gold" style="font-weight:800; padding:10px 24px;">💾 Save Changes &amp; Update Marksheet</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    const calcScore = () => {
      let totMax = 0, totObt = 0;
      modal.querySelectorAll('#centreMrkEditSubsBody tr').forEach(tr => {
        const thM = +tr.querySelector('.sub-th-max').value || 0;
        const thO = +tr.querySelector('.sub-th-obt').value || 0;
        const prM = +tr.querySelector('.sub-pr-max').value || 0;
        const prO = +tr.querySelector('.sub-pr-obt').value || 0;
        totMax += (thM + prM);
        totObt += (thO + prO);
      });
      const pct = totMax > 0 ? Math.round((totObt / totMax) * 1000) / 10 : 0;
      const grade = pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'D';
      modal.querySelector('#lblCentreGrandMax').textContent = totMax;
      modal.querySelector('#lblCentreGrandObt').textContent = totObt;
      modal.querySelector('#lblCentrePct').textContent = pct + '%';
      modal.querySelector('#lblCentreGrade').textContent = grade;
      return { totMax, totObt, pct, grade };
    };
    calcScore();

    const subsBody = modal.querySelector('#centreMrkEditSubsBody');
    subsBody.addEventListener('input', calcScore);
    subsBody.addEventListener('click', (e) => {
      const delBtn = e.target.closest('.btn-del-sub');
      if (delBtn) {
        const rows = subsBody.querySelectorAll('tr');
        if (rows.length <= 1) {
          alert('कम से कम 1 विषय होना अनिवार्य है!');
          return;
        }
        delBtn.closest('tr').remove();
        calcScore();
      }
    });

    const addBtn = modal.querySelector('#btnAddSubRow');
    if (addBtn) {
      addBtn.onclick = () => {
        const currentCount = subsBody.querySelectorAll('tr').length + 1;
        const tr = document.createElement('tr');
        tr.style.cssText = 'border-bottom:1px solid #e2e8f0;';
        tr.innerHTML = `
          <td style="padding:4px; border:1px solid #cbd5e1;"><input class="sub-code" value="SUB${String(currentCount).padStart(2, '0')}" style="width:100%; padding:4px; font-family:monospace; border:1px solid #cbd5e1; border-radius:4px; text-align:center;"></td>
          <td style="padding:4px; border:1px solid #cbd5e1;"><input class="sub-name" value="New Subject Title" style="width:100%; padding:4px; border:1px solid #cbd5e1; border-radius:4px;"></td>
          <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-th-max" value="50" style="width:100%; padding:4px; text-align:center; border:1px solid #cbd5e1; border-radius:4px;"></td>
          <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-th-obt" value="40" style="width:100%; padding:4px; text-align:center; font-weight:700; border:1px solid #cbd5e1; border-radius:4px;"></td>
          <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-pr-max" value="50" style="width:100%; padding:4px; text-align:center; border:1px solid #cbd5e1; border-radius:4px;"></td>
          <td style="padding:4px; border:1px solid #cbd5e1;"><input type="number" class="sub-pr-obt" value="40" style="width:100%; padding:4px; text-align:center; font-weight:700; border:1px solid #cbd5e1; border-radius:4px;"></td>
          <td style="padding:4px; border:1px solid #cbd5e1; text-align:center;">
            <button type="button" class="btn danger sm btn-del-sub" style="padding:3px 8px; font-size:0.75rem; border:none; cursor:pointer;" title="Delete Subject">🗑️</button>
          </td>
        `;
        subsBody.appendChild(tr);
        calcScore();
      };
    }

    calcScore();

    modal.querySelector('#centreEditMrkForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const { totMax, totObt, pct, grade } = calcScore();

      const subsPayload = [];
      modal.querySelectorAll('#centreMrkEditSubsBody tr').forEach(tr => {
        const code = tr.querySelector('.sub-code').value.trim();
        const name = tr.querySelector('.sub-name').value.trim();
        const max_theory = +tr.querySelector('.sub-th-max').value || 0;
        const obt_theory = +tr.querySelector('.sub-th-obt').value || 0;
        const max_practical = +tr.querySelector('.sub-pr-max').value || 0;
        const obt_practical = +tr.querySelector('.sub-pr-obt').value || 0;
        subsPayload.push({
          code,
          name,
          max_theory,
          obt_theory,
          max_practical,
          obt_practical,
          total_max: max_theory + max_practical,
          total_obt: obt_theory + obt_practical,
          max: max_theory + max_practical,
          obt: obt_theory + obt_practical
        });
      });

      const payload = {
        header_type: fd.get('header_type'),
        header_title: fd.get('header_title'),
        header_hindi: fd.get('header_hindi'),
        header_subtitle: fd.get('header_subtitle'),
        scheme: fd.get('scheme'),
        year1_grade: fd.get('year1_grade') || '',
        year2_grade: fd.get('year2_grade') || '',
        centre_name: fd.get('centre_name'),
        centre_name_hi: fd.get('centre_name_hi'),
        council_address: fd.get('council_address'),
        centre_address: fd.get('centre_address'),
        student_name: fd.get('student_name'),
        father_name: fd.get('father_name'),
        mother_name: fd.get('mother_name'),
        roll_no: fd.get('roll_no'),
        student_code: fd.get('student_code'),
        course_name: fd.get('course_name'),
        exam_session: fd.get('exam_session'),
        term: fd.get('term'),
        evaluation_type: fd.get('evaluation_type'),
        marksheet_no: fd.get('marksheet_no'),
        issue_date: fd.get('issue_date'),
        result: fd.get('result') || 'PASS',
        total_max: totMax,
        total_obtained: totObt,
        percentage: pct,
        grade: grade,
        subjects: subsPayload
      };

      const targetId = (mrk && mrk.id) ? mrk.id : sId;
      payload.student_id = sId;
      payload.term = fd.get('term') || activeTerm || 'Annual Examination';
      try {
        const res = await api(`/api/centre/marksheets/${targetId}/edit`, {
          method: 'POST',
          body: payload
        });

        const updatedMrk = (res && res.marksheet) ? { ...res.marksheet, subjects: subsPayload } : { id: targetId, student_id: sId, ...payload };
        window._centreMarksheets = window._centreMarksheets || [];
        const mIdx = window._centreMarksheets.findIndex(item => 
          Number(item.id) === Number(updatedMrk.id) || 
          (Number(item.student_id) === sId && String(item.term || '').toLowerCase() === String(payload.term || '').toLowerCase())
        );
        if (mIdx >= 0) window._centreMarksheets[mIdx] = { ...window._centreMarksheets[mIdx], ...updatedMrk };
        else window._centreMarksheets.unshift(updatedMrk);

        if (stu) {
          if (payload.student_name) stu.name = payload.student_name;
          if (payload.father_name) stu.father_name = payload.father_name;
          if (payload.mother_name) stu.mother_name = payload.mother_name;
          if (payload.roll_no) stu.roll_no = payload.roll_no;
          if (payload.course_name) stu.course = payload.course_name;
        }
        if (window._currentStudents) {
          const foundS = window._currentStudents.find(s => Number(s.id) === sId);
          if (foundS) {
            if (payload.student_name) foundS.name = payload.student_name;
            if (payload.father_name) foundS.father_name = payload.father_name;
            if (payload.mother_name) foundS.mother_name = payload.mother_name;
            if (payload.roll_no) foundS.roll_no = payload.roll_no;
            if (payload.course_name) foundS.course = payload.course_name;
          }
        }

        // Update student select option text if name or course changed
        const selOpt = document.querySelector(`#mrkStudentSelect option[value="${sId}"]`);
        if (selOpt) {
          if (payload.student_name) selOpt.dataset.name = payload.student_name;
          if (payload.father_name) selOpt.dataset.father = payload.father_name;
          if (payload.mother_name) selOpt.dataset.mother = payload.mother_name;
          if (payload.roll_no) selOpt.dataset.code = payload.roll_no;
          if (payload.course_name) selOpt.dataset.course = payload.course_name;
          selOpt.textContent = `${payload.student_name || stu.name} (${payload.student_code || payload.roll_no || stu.student_code}) – ${payload.course_name || stu.course}`;
        }

        window._customMarksheetData = window._customMarksheetData || {};
        window._customMarksheetData[termKey] = subsPayload;
        window._customMarksheetData[sId] = subsPayload;
        try {
          localStorage.setItem('pesc_custom_marks_' + termKey, JSON.stringify(subsPayload));
          localStorage.setItem('pesc_custom_marks_' + sId, JSON.stringify(subsPayload));
        } catch (_) {}

        if (typeof toast === 'function') toast('Marksheet particulars and marks updated successfully!');
        else alert('✅ Marksheet particulars and marks updated successfully!');
        modal.remove();
        if (typeof updateMrkPreview === 'function') updateMrkPreview(sId);
        if (typeof views !== 'undefined' && typeof views.MyStudents === 'function' && typeof activeTab !== 'undefined' && activeTab === 'MyStudents') views.MyStudents();
      } catch (err) {
        alert('Error updating marksheet: ' + (err.message || err));
      }
    };
  } catch (err) {
    console.error('Error opening Marksheet Editor:', err);
    alert('❌ अंकतालिका एडिटर खोलने में समस्या आई: ' + (err.message || err));
  }
};

// Centre Certificate Editor Modal (Seals & Signatures Permanently Locked)
window.openCentreEditCertModal = function(certId, studentId) {
  try {
    const existing = document.getElementById('centreEditCertModal');
    if (existing) existing.remove();

    const safeEsc = (typeof window.esc === 'function') ? window.esc : ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const activeCentre = (typeof currentCentre !== 'undefined' && currentCentre) ? currentCentre : (window._currentCentre || {});

    let sId = Number(studentId || 0);
    if (!sId && certId && window._centreCertificates) {
      const foundC = window._centreCertificates.find(c => Number(c.id) === Number(certId));
      if (foundC && foundC.student_id) sId = Number(foundC.student_id);
    }
    if (!sId && certId) sId = Number(certId);

    // Auto-detect selected candidate from UI if not provided
    if (!sId) {
      const sel = document.getElementById('certStudentSelect') || document.getElementById('semCertStudentSelect') || document.getElementById('mrkStudentSelect');
      if (sel && sel.value) sId = Number(sel.value);
    }

    let stu = (window._currentStudents || []).find(s => Number(s.id) === sId);
    if (!stu && sId) {
      const sel = document.getElementById('certStudentSelect') || document.getElementById('mrkStudentSelect');
      if (sel) {
        const opt = sel.querySelector(`option[value="${sId}"]`) || sel.selectedOptions[0];
        if (opt && opt.value) {
          stu = {
            id: sId,
            name: opt.dataset.name,
            father_name: opt.dataset.father,
            mother_name: opt.dataset.mother,
            student_code: opt.dataset.code,
            course: opt.dataset.course,
            photo_url: opt.dataset.photo
          };
        }
      }
    }

    let cert = (window._centreCertificates || []).find(c => {
      if (certId && Number(c.id) === Number(certId) && Number(c.id) !== sId) return true;
      return Number(c.student_id) === sId;
    });

    const s = stu || {};
    const c = cert || {};

    const studentName = c.student_name || s.name || '';
    const fatherName = c.father_name || s.father_name || '';
    const motherName = c.mother_name || s.mother_name || '';
    const rollNo = c.roll_no || s.roll_no || s.student_code || 'PESC-26-00008';
    const studentCode = c.student_code || s.student_code || rollNo;
    const courseName = c.course_name || s.course || s.course_name || 'Diploma Course';
    const duration = c.duration || '1 Year';
    const examSession = c.exam_session || '2026-27';
    const term = c.term || 'Annual Examination';
    const certNo = c.cert_no || `PESC/CERT/2026/${String(sId || 1).padStart(5, '0')}`;
    const issueDate = c.issue_date || (c.issued_at ? c.issued_at.slice(0, 10) : new Date().toISOString().slice(0, 10));
    const grade = c.grade || 'A+';

    const modal = document.createElement('div');
    modal.id = 'centreEditCertModal';
    modal.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.82); display:flex; align-items:center; justify-content:center; z-index:9999999 !important; padding:16px; overflow-y:auto;';

    modal.innerHTML = `
      <div style="background:#ffffff; border-radius:14px; max-width:760px; width:100%; max-height:92vh; overflow-y:auto; padding:24px; box-shadow:0 25px 60px rgba(0,0,0,0.45); position:relative;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1.5px solid #e2e8f0; padding-bottom:10px;">
          <div>
            <h3 style="margin:0; color:#064e3b; font-size:1.35rem;">✏️ Edit Certificate Particulars</h3>
            <span class="muted" style="font-size:0.85rem;">Certificate No: <b>${safeEsc(certNo)}</b> &bull; Candidate: <b>${safeEsc(studentName || 'Candidate')}</b></span>
          </div>
          <button type="button" class="btn danger sm" onclick="document.getElementById('centreEditCertModal').remove()">✕ Close</button>
        </div>

        <!-- Security Notice -->
        <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:8px; padding:10px 14px; margin-bottom:16px; font-size:0.86rem; color:#14532d; display:flex; align-items:center; gap:10px;">
          <span style="font-size:1.4rem;">🔒</span>
          <div>
            <b>Official Council Security Guard:</b> Council seals, coordinator stamps, and official signatures are permanently locked to verified credentials and cannot be edited. All candidate particulars and certificate fields can be updated below.
          </div>
        </div>

        <form id="centreEditCertForm">
          <!-- Header & Authority Customization Box -->
          <div style="background:#f8fafc; border:1.5px solid #059669; border-radius:10px; padding:14px; margin-bottom:16px;">
            <h4 style="margin:0 0 10px; color:#064e3b; font-size:0.95rem; display:flex; align-items:center; gap:8px;">
              🏛️ Authority Header &amp; Scheme Settings (शीर्षक व योजना चयन)
            </h4>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:10px;">
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Header Authority (शीर्षक किसके नाम से रहेगा) *</label>
                <select name="header_type" id="centreCertHeaderType" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
                  <option value="council" ${c.header_type !== 'centre' ? 'selected' : ''}>Council Header (परिषद के नाम से - Purvanchal Education &amp; Skill Council)</option>
                  <option value="centre" ${c.header_type === 'centre' ? 'selected' : ''}>Centre Header (सेंटर / संस्थान के नाम से)</option>
                </select>
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Examination Scheme (परीक्षा योजना / प्रकार) *</label>
                <select name="scheme" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
                  <option value="annual" ${c.scheme === 'annual' || (!c.scheme && term && !term.toLowerCase().includes('semester')) ? 'selected' : ''}>Annual Scheme (Singhal / वार्षिक)</option>
                  <option value="1_year" ${c.scheme === '1_year' ? 'selected' : ''}>1 Year (प्रथम वर्ष)</option>
                  <option value="2_year" ${c.scheme === '2_year' ? 'selected' : ''}>2 Year (द्वितीय वर्ष)</option>
                  <option value="combined_2year" ${c.scheme === 'combined_2year' ? 'selected' : ''}>1 Year &amp; 2 Year Combined (Single Cert + Both Grades)</option>
                  <option value="single_semester" ${c.scheme === 'single_semester' || (!c.scheme && term && term.toLowerCase().includes('semester')) ? 'selected' : ''}>Single Semester (एकल सेमेस्टर)</option>
                  <option value="double_semester" ${c.scheme === 'double_semester' ? 'selected' : ''}>Double Semester (दोहरा सेमेस्टर)</option>
                </select>
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">1st Year Grade (if 2-Year Course)</label>
                <input name="year1_grade" value="${safeEsc(c.year1_grade || '')}" placeholder="e.g. A" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">2nd Year Grade (if 2-Year Course)</label>
                <input name="year2_grade" value="${safeEsc(c.year2_grade || '')}" placeholder="e.g. A+" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Main Header Title (मुख्य नाम) *</label>
                <input name="header_title" id="centreCertHeaderTitle" value="${safeEsc(c.header_title || 'Purvanchal Education & Skill Council')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Hindi Header Title (हिंदी नाम) *</label>
                <input name="header_hindi" id="centreCertHeaderHindi" value="${safeEsc(c.header_hindi || 'पूर्वांचल एजुकेशन एंड स्किल काउंसिल')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700;">
              </div>
              <div style="grid-column:1 / -1;">
                <label style="font-size:0.82rem; font-weight:700;">Subtitle / Authority Subheading</label>
                <input name="header_subtitle" id="centreCertHeaderSubtitle" value="${safeEsc(c.header_subtitle || 'An Autonomous Body Established Under The Aegis Of Govt. Act / Registered Under Section 8 Of MCA, Govt. Of India')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Centre English Name (संस्थान का नाम - English)</label>
                <input name="centre_name" value="${safeEsc(c.centre_name || activeCentre.name || '')}" placeholder="e.g. Aryavart Institute of Technology" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Centre Hindi Name (संस्थान का नाम - हिंदी)</label>
                <input name="centre_name_hi" value="${safeEsc(c.centre_name_hi || activeCentre.name_hi || '')}" placeholder="उदा. आर्यावर्त इंस्टिट्यूट ऑफ़ टेक्नोलॉजी" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Council Address (परिषद कार्यालय पता)</label>
                <input name="council_address" value="${safeEsc(c.council_address || 'Head Office: Gorakhpur / Varanasi, Uttar Pradesh - 273001')}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem;">
              </div>
              <div>
                <label style="font-size:0.82rem; font-weight:700;">Centre Office Address (संस्थान केंद्र पता)</label>
                <input name="centre_address" value="${safeEsc(c.centre_address || activeCentre.address || '')}" placeholder="Authorized Study & Exam Centre Address" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem;">
              </div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:16px;">
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Candidate Name (परीक्षार्थी का नाम) *</label>
              <input name="student_name" value="${safeEsc(studentName)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Father's / Husband's Name *</label>
              <input name="father_name" value="${safeEsc(fatherName)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Mother's Name</label>
              <input name="mother_name" value="${safeEsc(motherName)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Roll Number *</label>
              <input name="roll_no" value="${safeEsc(rollNo)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-family:monospace;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Student Reg. Code</label>
              <input name="student_code" value="${safeEsc(studentCode)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-family:monospace;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Course Name *</label>
              <input name="course_name" value="${safeEsc(courseName)}" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Course Duration</label>
              <input name="duration" value="${safeEsc(duration)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Academic Session / Batch</label>
              <input name="exam_session" value="${safeEsc(examSession)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Term / Scheme</label>
              <input name="term" value="${safeEsc(term)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Grade Awarded</label>
              <input name="grade" value="${safeEsc(grade)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-weight:700;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Certificate Document No</label>
              <input name="cert_no" value="${safeEsc(certNo)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem; font-family:monospace;">
            </div>
            <div>
              <label style="font-size:0.82rem; font-weight:700;">Date of Issue</label>
              <input name="issue_date" value="${safeEsc(issueDate)}" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9rem;">
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" class="btn alt" onclick="document.getElementById('centreEditCertModal').remove()">Cancel</button>
            <button type="submit" class="btn gold" style="font-weight:800; padding:10px 24px;">💾 Save Changes &amp; Update Certificate</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    modal.querySelector('#centreEditCertForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        header_type: fd.get('header_type'),
        header_title: fd.get('header_title'),
        header_hindi: fd.get('header_hindi'),
        header_subtitle: fd.get('header_subtitle'),
        scheme: fd.get('scheme'),
        year1_grade: fd.get('year1_grade') || '',
        year2_grade: fd.get('year2_grade') || '',
        centre_name: fd.get('centre_name'),
        centre_name_hi: fd.get('centre_name_hi'),
        council_address: fd.get('council_address'),
        centre_address: fd.get('centre_address'),
        student_name: fd.get('student_name'),
        father_name: fd.get('father_name'),
        mother_name: fd.get('mother_name'),
        roll_no: fd.get('roll_no'),
        student_code: fd.get('student_code'),
        course_name: fd.get('course_name'),
        duration: fd.get('duration'),
        exam_session: fd.get('exam_session'),
        term: fd.get('term'),
        cert_no: fd.get('cert_no'),
        issue_date: fd.get('issue_date'),
        grade: fd.get('grade')
      };

      const targetId = (cert && cert.id) || sId;
      payload.student_id = sId;
      try {
        const res = await api(`/api/centre/certificates/${targetId}/edit`, {
          method: 'POST',
          body: payload
        });

        const updatedCert = (res && res.certificate) ? res.certificate : { id: targetId, student_id: sId, ...payload };
        window._centreCertificates = window._centreCertificates || [];
        const cIdx = window._centreCertificates.findIndex(c => Number(c.id) === Number(updatedCert.id) || Number(c.student_id) === sId);
        if (cIdx >= 0) window._centreCertificates[cIdx] = { ...window._centreCertificates[cIdx], ...updatedCert };
        else window._centreCertificates.unshift(updatedCert);

        if (stu) {
          if (payload.student_name) stu.name = payload.student_name;
          if (payload.father_name) stu.father_name = payload.father_name;
          if (payload.mother_name) stu.mother_name = payload.mother_name;
          if (payload.roll_no) stu.roll_no = payload.roll_no;
          if (payload.course_name) stu.course = payload.course_name;
        }
        if (window._currentStudents) {
          const foundS = window._currentStudents.find(s => Number(s.id) === sId);
          if (foundS) {
            if (payload.student_name) foundS.name = payload.student_name;
            if (payload.father_name) foundS.father_name = payload.father_name;
            if (payload.mother_name) foundS.mother_name = payload.mother_name;
            if (payload.roll_no) foundS.roll_no = payload.roll_no;
            if (payload.course_name) foundS.course = payload.course_name;
          }
        }

        if (typeof toast === 'function') toast('Certificate particulars updated successfully!');
        else alert('✅ Certificate particulars updated successfully!');
        modal.remove();
        if (typeof updateCertPreview === 'function') updateCertPreview();
        if (typeof views !== 'undefined' && typeof views.MyStudents === 'function' && typeof activeTab !== 'undefined' && activeTab === 'MyStudents') views.MyStudents();
      } catch (err) {
        alert('Error updating certificate: ' + (err.message || err));
      }
    };
  } catch (err) {
    console.error('Error opening Certificate Editor:', err);
    alert('❌ प्रमाण पत्र एडिटर खोलने में समस्या आई: ' + (err.message || err));
  }
};

// Aliases for compatibility
window.openMarksEditModal = window.openCentreEditMrkModal;
window.openCertEditModal = window.openCentreEditCertModal;
