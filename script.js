(function(){
	const $ = sel => document.querySelector(sel);
	const $$ = sel => Array.from(document.querySelectorAll(sel));

	// State
	let currentLang = localStorage.getItem('lang') || 'en';
	let ttsEnabled = localStorage.getItem('tts') !== 'off';
	let retryQueue = JSON.parse(localStorage.getItem('retryQueue')||'[]');
	let selfieStream = null;
	let otpVerified = localStorage.getItem('otpVerified') === 'true';
	let sanctionContext = null;
	let sigDrawing=false, sigLast=null;

	const dict = {
		en: { home:'Home', journey:'Journey', decision:'Decision', repayment:'Repayment', deck:'Deck (Optional)', welcome:'Apply for a Loan', intro:'Simple steps, your language, with voice help.', start_apply:'Start Application', journey_title:'Loan Journey', step_otp:'Mobile OTP', step_kyc:'Aadhaar & PAN', step_selfie:'Selfie', step_apply:'Loan Details', mobile_number:'Mobile Number', send_otp:'Send OTP', enter_otp:'Enter OTP', verify:'Verify', resend:'Resend', aadhaar_number:'Aadhaar Number', pan_number:'PAN Number', upload_aadhaar:'Upload Aadhaar Image', upload_pan:'Upload PAN Image', next:'Next', back:'Back', start_camera:'Start Camera', capture:'Capture', apply_title:'Loan Application', loan_purpose:'Loan Purpose', loan_amount:'Loan Amount (₹)', monthly_income:'Monthly Income (₹)', repayment_season:'Repayment Season (optional)', alt_data:'Alternative Data', save_draft:'Save', submit:'Submit', decision_title:'AI Decision', run_ai:'Run AI', repay_title:'Repayment Calendar', assistant_title:'AI Assistant', voice_on:'Voice On', voice_off:'Voice Off', export_sanction:'Export Sanction PDF', repay_mode:'Repayment Mode', set_reminders:'Set Reminders', full_name:'Full Name', address:'Address', alt_mobile:'Alternate Mobile', signature:'Signature' },
		hi: { home:'होम', journey:'यात्रा', decision:'निर्णय', repayment:'भुगतान', deck:'डेक (वैकल्पिक)', welcome:'ऋण के लिए आवेदन करें', intro:'आसान चरण, आपकी भाषा, वॉयस मदद के साथ।', start_apply:'शुरू करें', journey_title:'ऋण यात्रा', step_otp:'मोबाइल ओटीपी', step_kyc:'आधार और पैन', step_selfie:'सेल्फी', step_apply:'ऋण विवरण', mobile_number:'मोबाइल नंबर', send_otp:'ओटीपी भेजें', enter_otp:'ओटीपी दर्ज करें', verify:'सत्यापित करें', resend:'दोबारा भेजें', aadhaar_number:'आधार नंबर', pan_number:'पैन नंबर', upload_aadhaar:'आधार छवि अपलोड', upload_pan:'पैन छवि अपलोड', next:'अगला', back:'पीछे', start_camera:'कैमरा चालू करें', capture:'कैप्चर', apply_title:'ऋण आवेदन', loan_purpose:'ऋण का उद्देश्य', loan_amount:'ऋण राशि (₹)', monthly_income:'मासिक आय (₹)', repayment_season:'भुगतान मौसम (वैकल्पिक)', alt_data:'वैकल्पिक डेटा', save_draft:'सेव', submit:'सबमिट', decision_title:'एआई निर्णय', run_ai:'एआई चलाएँ', repay_title:'भुगतान कैलेंडर', assistant_title:'एआई सहायक', voice_on:'वॉयस चालू', voice_off:'वॉयस बंद', export_sanction:'मंजूरी PDF', repay_mode:'भुगतान मोड', set_reminders:'रिमाइंडर सेट करें', full_name:'पूरा नाम', address:'पता', alt_mobile:'वैकल्पिक मोबाइल', signature:'हस्ताक्षर' },
		ta: { home:'முகப்பு', journey:'பயணம்', decision:'முடிவு', repayment:'கட்டணம்', deck:'டெக் (விருப்பம்)', welcome:'கடன் விண்ணப்பிக்க', intro:'எளிய படிகள், உங்கள் மொழி, குரல் உதவி.', start_apply:'தொடங்க', journey_title:'கடன் பயணம்', step_otp:'மொபைல் OTP', step_kyc:'ஆதார் & PAN', step_selfie:'செல்ஃபி', step_apply:'கடன் விவரங்கள்', mobile_number:'மொபைல் எண்', send_otp:'OTP அனுப்பு', enter_otp:'OTP உள்ளிடுக', verify:'சரிபார்', resend:'மீண்டும் அனுப்பு', aadhaar_number:'ஆதார் எண்', pan_number:'PAN எண்', upload_aadhaar:'ஆதார் படம் பதிவேற்று', upload_pan:'PAN படம் பதிவேற்று', next:'அடுத்து', back:'பின்', start_camera:'கேமரா தொடங்கு', capture:'பிடி', apply_title:'கடன் விண்ணப்பம்', loan_purpose:'கடன் நோக்கம்', loan_amount:'கடன் தொகை (₹)', monthly_income:'மாத வருமானம் (₹)', repayment_season:'செலுத்தும் காலம் (விருப்பம்)', alt_data:'மாற்று தரவு', save_draft:'சேமிக்க', submit:'சமர்ப்பிக்க', decision_title:'AI முடிவு', run_ai:'AI இயக்கு', repay_title:'கட்டண நாட்காட்டி', assistant_title:'AI உதவியாளர்', voice_on:'குரல் இயக்கம்', voice_off:'குரல் ஆஃப்', export_sanction:'அனுமதி PDF', repay_mode:'கட்டணம் முறை', set_reminders:'நினைவூட்டல் அமை', full_name:'முழு பெயர்', address:'முகவரி', alt_mobile:'மாற்று மொபைல்', signature:'கையொப்பம்' }
	};
	function i18nRender(){ $$('#languageSelect option').forEach(o=>o.selected = o.value===currentLang); $$("[data-i18n]").forEach(el=>{ const key=el.getAttribute('data-i18n'); el.textContent = (dict[currentLang]&&dict[currentLang][key]) || dict.en[key] || el.textContent; }); }

	// Tabs gate by OTP
	function setTabsEnabled(enabled){
		$$('.tab').forEach(t=>{
			const tab = t.getAttribute('data-tab');
			if(tab==='decision' || tab==='repay') t.disabled = !enabled;
		});
	}
	setTabsEnabled(otpVerified);

	// Tab switching
	$$('.tab').forEach(btn => btn.addEventListener('click', () => {
		if((btn.getAttribute('data-tab')==='decision' || btn.getAttribute('data-tab')==='repay') && !otpVerified){ toast(localizeText('Please verify OTP first')); return; }
		$$('.tab').forEach(b=>b.classList.remove('active'));
		btn.classList.add('active');
		const tab = btn.getAttribute('data-tab');
		$$('.panel').forEach(p=>p.classList.remove('active'));
		$('#'+tab).classList.add('active');
	}));
	$('#startApply').addEventListener('click', ()=>{ $$('.tab').find(b=>b.getAttribute('data-tab')==='flow').click(); assistantSpeak(localizeText('Let us verify your mobile number first.')); });

	// Language
	$('#languageSelect').value = currentLang;
	$('#languageSelect').addEventListener('change', e=>{ currentLang=e.target.value; localStorage.setItem('lang', currentLang); i18nRender(); assistantSpeak(localizeText('Language updated.')); });
	i18nRender();

	// TTS
	function assistantSpeak(text){ if(!ttsEnabled) return; try { const u = new SpeechSynthesisUtterance(text); u.lang=currentLang==='en'?'en-IN':currentLang; speechSynthesis.speak(u); } catch {} }
	$('#ttsToggle').addEventListener('click', ()=>{ ttsEnabled=!ttsEnabled; localStorage.setItem('tts', ttsEnabled?'on':'off'); $('#ttsToggle span[data-i18n="voice_on"]').textContent = ttsEnabled ? (dict[currentLang].voice_on) : (dict[currentLang].voice_off); });

	// STT helper
	function startSTT(forFieldId){ const SR=window.SpeechRecognition||window.webkitSpeechRecognition; if(!SR){ toast('Speech not supported'); return; } const rec=new SR(); rec.lang=currentLang==='en'?'en-IN':currentLang; rec.onresult=e=>{ const text=e.results[0][0].transcript; const input=$('#'+forFieldId); if(forFieldId==='mobile') input.value = text.replace(/\D/g,'').slice(0,10); else if(forFieldId==='altMobile') input.value = text.replace(/\D/g,'').slice(0,10); else input.value=text; }; rec.start(); }
	$$('.icon-btn').forEach(btn=>{ if(btn.getAttribute('data-voice')) btn.addEventListener('click', ()=> startSTT(btn.getAttribute('data-voice'))); });

	// OTP flow (accept any 6-digit code)
	$('#sendOtp').addEventListener('click', ()=>{ const m=$('#mobile').value.trim(); if(!/^[0-9]{10}$/.test(m)) return toast('Enter valid 10-digit mobile'); $('#otpArea').hidden=false; startOtpTimer(30); assistantSpeak(localizeText('OTP sent. Please enter six digits.')); });
	$('#verifyOtp').addEventListener('click', ()=>{ const code=$('#otp').value.trim(); if(/^[0-9]{6}$/.test(code)){ otpVerified=true; localStorage.setItem('otpVerified','true'); toast('Verified'); goStep('finger'); setTabsEnabled(true); } else { toast('Enter a valid 6-digit OTP'); } });
	$('#resendOtp').addEventListener('click', ()=>{ startOtpTimer(30); toast('OTP resent'); });
	let otpTimerId=null; function startOtpTimer(sec){ clearInterval(otpTimerId); let left=sec; $('#otpTimer').textContent=`00:${String(left).padStart(2,'0')}`; otpTimerId=setInterval(()=>{ left--; $('#otpTimer').textContent=`00:${String(Math.max(0,left)).padStart(2,'0')}`; if(left<=0) { clearInterval(otpTimerId); $('#otpTimer').textContent=''; } },1000); }

	// Step navigation
	function goStep(id){ $$('.step').forEach(s=> s.classList.toggle('active', s.getAttribute('data-step')===id)); $$('.step-panel').forEach(p=> p.classList.toggle('active', p.id==='step-'+id)); autoPrompt(id); }
	$('#kycBack').addEventListener('click', ()=> goStep('finger'));
	$('#selfieBack').addEventListener('click', ()=> goStep('kyc'));

	// WebAuthn Fingerprint (simulated if unavailable)
	$('#fingerStart').addEventListener('click', async ()=>{
		const status=$('#fingerStatus');
		try {
			if(window.PublicKeyCredential){
				status.textContent = 'Checking device...';
				const pubKey = { publicKey: { challenge: Uint8Array.from(crypto.getRandomValues(new Uint8Array(16))), rp: { name: 'Grameen Loans' }, user: { id: Uint8Array.from([1,2,3,4]), name: 'user@example.com', displayName: 'User' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }], timeout: 60000, attestation: 'none' } };
				await navigator.credentials.create(pubKey);
				status.textContent = 'Fingerprint verified';
				goStep('kyc');
			} else {
				status.textContent = 'Device does not support fingerprint. Skipped.';
				goStep('kyc');
			}
		} catch(e){ status.textContent = 'Verification skipped.'; goStep('kyc'); }
	});
	$('#fingerSkip').addEventListener('click', ()=>{ $('#fingerStatus').textContent='Skipped'; goStep('kyc'); });

	// OCR
	async function runOcr(file){ const worker=await Tesseract.createWorker(); await worker.loadLanguage('eng'); await worker.initialize('eng'); const { data:{ text } } = await worker.recognize(file); await worker.terminate(); return text; }
	$('#aadhaarImg').addEventListener('change', async e=>{ const f=e.target.files[0]; if(!f) return; $('#kycOcrStatus').textContent='Reading Aadhaar...'; try { const t=(await runOcr(f)).slice(0,800); $('#kycOcrResult').textContent=t; $('#kycOcrStatus').textContent='Aadhaar read'; } catch { $('#kycOcrStatus').textContent='Failed to read Aadhaar'; } });
	$('#panImg').addEventListener('change', async e=>{ const f=e.target.files[0]; if(!f) return; $('#kycOcrStatus').textContent='Reading PAN...'; try { const t=(await runOcr(f)).slice(0,800); $('#kycOcrResult').textContent+=`\n\n--- PAN ---\n`+t; $('#kycOcrStatus').textContent='PAN read'; } catch { $('#kycOcrStatus').textContent='Failed to read PAN'; } });
	$('#kycNext').addEventListener('click', ()=>{ if(!$('#fullName').value.trim()) return toast('Enter full name'); if(!$('#address').value.trim()) return toast('Enter address'); goStep('selfie'); });

	// Selfie
	$('#startSelfie').addEventListener('click', async ()=>{ try { selfieStream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'user' } }); $('#selfieVideo').srcObject=selfieStream; $('#captureSelfie').disabled=false; } catch { toast('Camera not available'); } });
	$('#captureSelfie').addEventListener('click', ()=>{ const v=$('#selfieVideo'); const c=$('#selfieCanvas'); const ctx=c.getContext('2d'); ctx.drawImage(v,0,0,c.width,c.height); c.hidden=false; $('#selfieNext').disabled=false; assistantSpeak(localizeText('Selfie captured. Proceed to loan details.')); });
	$('#selfieNext').addEventListener('click', ()=> goStep('apply'));

	// Signature pad
	const sig=$('#sigCanvas'); if(sig){ const ctx=sig.getContext('2d'); ctx.lineWidth=2; ctx.lineCap='round'; const pos=e=>{ const r=sig.getBoundingClientRect(); const x=(e.touches?e.touches[0].clientX:e.clientX)-r.left; const y=(e.touches?e.touches[0].clientY:e.clientY)-r.top; return {x,y}; }; const draw=(p)=>{ if(!sigLast) sigLast=p; ctx.beginPath(); ctx.moveTo(sigLast.x,sigLast.y); ctx.lineTo(p.x,p.y); ctx.stroke(); sigLast=p; }; const start=e=>{ sigDrawing=true; sigLast=null; draw(pos(e)); }; const move=e=>{ if(!sigDrawing) return; draw(pos(e)); }; const end=()=>{ sigDrawing=false; sigLast=null; }; sig.addEventListener('mousedown',start); sig.addEventListener('mousemove',move); window.addEventListener('mouseup',end); sig.addEventListener('touchstart',e=>{ e.preventDefault(); start(e); }); sig.addEventListener('touchmove',e=>{ e.preventDefault(); move(e); }); sig.addEventListener('touchend',end); $('#sigClear').addEventListener('click', ()=> ctx.clearRect(0,0,sig.width,sig.height)); }

	// Loan form + offline
	const DRAFT_KEY='loanDraft'; const form=$('#loanForm'); form.addEventListener('input', updateProgress);
	function updateProgress(){ const fields=['purpose','amount','income']; const filled=fields.filter(id=> $('#'+id).value).length; $('#progressBar').style.width = Math.round((filled/fields.length)*100)+'%'; }
	$('#saveDraft').addEventListener('click', ()=>{ localStorage.setItem(DRAFT_KEY, JSON.stringify(readForm())); toast('Draft saved'); });
	(function loadDraft(){ const d=localStorage.getItem(DRAFT_KEY); if(!d) return; const v=JSON.parse(d); ['purpose','amount','income','season'].forEach(k=>{ if(v[k]!==undefined) $('#'+k).value=v[k]; }); ['hasUpi','hasRecharge','hasUtilities'].forEach(k=> $('#'+k).checked=!!v[k]); updateProgress(); })();
	function readForm(){ return { purpose:$('#purpose').value.trim(), amount:Number($('#amount').value||0), income:Number($('#income').value||0), season:$('#season').value.trim(), hasUpi:$('#hasUpi').checked, hasRecharge:$('#hasRecharge').checked, hasUtilities:$('#hasUtilities').checked }; }
	form.addEventListener('submit', ev=>{ ev.preventDefault(); const payload=readForm(); const success=Math.random()>0.2; if(success){ toast('Submitted successfully'); queueDecision(payload); localStorage.removeItem(DRAFT_KEY); $$('.tab').find(b=>b.getAttribute('data-tab')==='decision').click(); } else { retryQueue.push({ id:Date.now(), payload }); localStorage.setItem('retryQueue', JSON.stringify(retryQueue)); toast('No network. Saved to retry queue.'); } });
	setInterval(()=>{ if(!retryQueue.length) return; if(navigator.onLine && Math.random()>0.5){ const job=retryQueue.shift(); localStorage.setItem('retryQueue', JSON.stringify(retryQueue)); toast('Retrying submission...'); queueDecision(job.payload); } }, 4000);

	// Decision + localized tips + sanction PDF
	$('#simulateDecision').addEventListener('click', ()=> runDecision(readForm()));
	function queueDecision(payload){ setTimeout(()=> runDecision(payload), 600); }
	function runDecision(payload){ const signals=computeSignals(payload); const risk=clamp(100 - (signals.capacityScore + signals.altDataBoost - signals.fraudRisk), 1, 99); const approved=risk<60; const principal=payload.amount||20000; const months=12; const rate=approved?0.18:0.28; const emi=computeEMI(principal, rate/12, months); $('#riskScore').textContent=Math.round(risk); $('#decisionText').textContent = approved ? localized('Approved')+` ₹${principal.toLocaleString()} | ${months} `+localized('months') : localized('Review/Modify/Reject'); $('#emiText').textContent=`EMI ₹${Math.round(emi).toLocaleString()} / `+localized('month'); const fraudMsg=signals.fraudFlags.length?('Flags: '+signals.fraudFlags.join(', ')):''; $('#fraudText').textContent=fraudMsg; buildRepaymentGrid(months, Math.round(emi), $('#repayMode').value); renderTips(approved, risk, payload); $('#exportSanction').disabled = !approved; if(approved){ sanctionContext={ principal, months, rate, emi, payload, risk:Math.round(risk), name:$('#fullName').value.trim(), address:$('#address').value.trim(), altMobile:$('#altMobile').value.trim(), aadhaar:$('#aadhaar').value.trim(), pan:$('#pan').value.trim(), selfie: tryGetCanvas('#selfieCanvas'), signature: tryGetCanvas('#sigCanvas'), schedule: generateSchedule(months, $('#repayMode').value) }; assistantSpeak(localizeText('Approved. Tap Export to download sanction letter.')); $$('.tab').find(b=>b.getAttribute('data-tab')==='repay').disabled=false; }
	}
	function tryGetCanvas(sel){ const c=$(sel); try { return c && c.toDataURL('image/png'); } catch { return null; } }
	function computeSignals(p){ const income=p.income||0; const amount=p.amount||0; const capacityScore=clamp((income - amount/12) / Math.max(1000, income) * 70 + 20, 0, 90); let altDataBoost=0; if(p.hasUpi) altDataBoost+=8; if(p.hasRecharge) altDataBoost+=6; if(p.hasUtilities) altDataBoost+=6; let fraudRisk=0; const fraudFlags=[]; if(amount>income*12*0.5){ fraudRisk+=20; fraudFlags.push('Amount unusually high'); } if(!p.purpose){ fraudRisk+=10; fraudFlags.push('No stated purpose'); } if((p.season||'').toLowerCase().includes('harvest')){ altDataBoost+=4; } return { capacityScore, altDataBoost, fraudRisk, fraudFlags }; }
	function computeEMI(P, r, n){ if(r===0) return P/n; return P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1); }
	function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
	function localized(s){
		const map = {
			Approved:{ en:'Approved', hi:'मंजूर', ta:'அனுமதி' }, months:{ en:'months', hi:'महीने', ta:'மாதங்கள்' }, month:{ en:'month', hi:'महीना', ta:'மாதம்' }, 'Review/Modify/Reject':{ en:'Review / Modify / Reject', hi:'समीक्षा / बदलें / अस्वीकार', ta:'மீளாய்வு / மாற்று / நிராகரி' }
		};
		return (map[s] && (map[s][currentLang]||map[s].en)) || s;
	}
	function renderTips(approved, risk, p){
		const t=$('#localizedTips');
		if(approved){
			const tip={ en:'Great! Repay on time to keep your score strong.', hi:'बहुत अच्छा! समय पर भुगतान करें।', ta:'நன்று! காலத்திற்கு கட்டணம் செலுத்தவும்.' };
			t.textContent = tip[currentLang];
		}else{
			const tip={ en:'Lower amount or add UPI/bill data to improve approval.', hi:'राशि कम करें या UPI/बिल डेटा जोड़ें।', ta:'தொகையை குறைக்க அல்லது UPI/பில்கள் சேர்க்கவும்.' };
			t.textContent = tip[currentLang];
		}
	}
	$('#exportSanction').addEventListener('click', ()=>{ if(!sanctionContext) return; const el=document.createElement('div'); el.style.padding='18px'; el.style.fontFamily='Inter, Arial'; el.innerHTML = `
		<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
			<div style="font-size:20px;font-weight:800;">Grameen Loans</div>
			<div style="padding:4px 8px;border:1px solid #16a34a;color:#16a34a;border-radius:8px;font-weight:700;">SANCTIONED</div>
		</div>
		<h2 style="margin:6px 0;">Loan Sanction Letter</h2>
		<table style="width:100%;border-collapse:collapse;font-size:14px;">
			<tr><td style="padding:6px;border:1px solid #e5e7eb;width:40%">Name</td><td style="padding:6px;border:1px solid #e5e7eb;">${escapeHtml(sanctionContext.name||'-')}</td></tr>
			<tr><td style="padding:6px;border:1px solid #e5e7eb;">Address</td><td style="padding:6px;border:1px solid #e5e7eb;white-space:pre-wrap;">${escapeHtml(sanctionContext.address||'-')}</td></tr>
			<tr><td style="padding:6px;border:1px solid #e5e7eb;">Mobile</td><td style="padding:6px;border:1px solid #e5e7eb;">${escapeHtml($('#mobile').value||'-')}</td></tr>
			<tr><td style="padding:6px;border:1px solid #e5e7eb;">Alternate Mobile</td><td style="padding:6px;border:1px solid #e5e7eb;">${escapeHtml(sanctionContext.altMobile||'-')}</td></tr>
			<tr><td style="padding:6px;border:1px solid #e5e7eb;">Aadhaar</td><td style="padding:6px;border:1px solid #e5e7eb;">${escapeHtml(sanctionContext.aadhaar||'-')}</td></tr>
			<tr><td style="padding:6px;border:1px solid #e5e7eb;">PAN</td><td style="padding:6px;border:1px solid #e5e7eb;">${escapeHtml(sanctionContext.pan||'-')}</td></tr>
		</table>
		<div style="display:flex;gap:16px;margin:10px 0;align-items:center;">
			<div>
				<div style="font-weight:700;">Loan Details</div>
				<div>Principal: ₹${sanctionContext.principal.toLocaleString()}</div>
				<div>Tenure: ${sanctionContext.months} months</div>
				<div>EMI: ₹${Math.round(sanctionContext.emi).toLocaleString()} / month</div>
				<div>Rate (annual): ${(sanctionContext.rate*100).toFixed(1)}%</div>
				<div>Risk Score: ${sanctionContext.risk}</div>
			</div>
			<div style="margin-left:auto;display:grid;gap:8px;justify-items:center;">
				<div style="font-weight:700;">Borrower Photo</div>
				${sanctionContext.selfie ? `<img src="${sanctionContext.selfie}" style="width:120px;height:90px;object-fit:cover;border:1px solid #e5e7eb;border-radius:8px;"/>` : '<div style="width:120px;height:90px;border:1px dashed #e5e7eb;border-radius:8px;display:grid;place-items:center;">N/A</div>'}
			</div>
		</div>
		<div style="margin-top:8px;">
			<div style="font-weight:700;margin:6px 0;">Repayment Schedule</div>
			<table style="width:100%;border-collapse:collapse;font-size:13px;">
				<tr><th style="text-align:left;border:1px solid #e5e7eb;padding:6px;">#</th><th style="text-align:left;border:1px solid #e5e7eb;padding:6px;">Due Date</th><th style="text-align:left;border:1px solid #e5e7eb;padding:6px;">Amount</th></tr>
				${sanctionContext.schedule.map((s,i)=>`<tr><td style=\"border:1px solid #e5e7eb;padding:6px;\">${i+1}</td><td style=\"border:1px solid #e5e7eb;padding:6px;\">${s}</td><td style=\"border:1px solid #e5e7eb;padding:6px;\">₹${Math.round(sanctionContext.emi).toLocaleString()}</td></tr>`).join('')}
			</table>
		</div>
		<div style="margin-top:12px;display:flex;align-items:center;gap:16px;">
			<div>
				<div style="font-weight:700;">Signature</div>
				${sanctionContext.signature ? `<img src="${sanctionContext.signature}" style="width:180px;height:68px;object-fit:contain;border:1px solid #e5e7eb;border-radius:6px;"/>` : '<div style="width:180px;height:68px;border:1px dashed #e5e7eb;border-radius:6px;display:grid;place-items:center;">N/A</div>'}
			</div>
		</div>`; const opt={ margin:0.5, filename:'Sanction_Letter.pdf', image:{type:'jpeg',quality:0.98}, html2canvas:{scale:2}, jsPDF:{unit:'in', format:'a4', orientation:'portrait'} }; html2pdf().from(el).set(opt).save(); });
	function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;' }[m])); }

	// Repayment calendar with modes and reminders
	$('#repayMode').addEventListener('change', ()=>{ const emiText=$('#emiText').textContent; const m=emiText.match(/₹([0-9,]+)/); const emi=m?Number(m[1].replace(/,/g,'')):1500; buildRepaymentGrid(12, emi, $('#repayMode').value); });
	function buildRepaymentGrid(months, emi, mode){ const grid=$('#repayGrid'); grid.innerHTML=''; const schedule=generateSchedule(months, mode); schedule.forEach((label, idx)=>{ const cell=document.createElement('div'); cell.className='cell'; cell.innerHTML = `<strong>${label}</strong><div>₹${emi.toLocaleString()}</div>`; cell.addEventListener('click', ()=> cell.classList.toggle('paid')); grid.appendChild(cell); }); }
	function generateSchedule(months, mode){ const arr=[]; const now=new Date(); const addDays=(d,n)=>{ const x=new Date(d); x.setDate(x.getDate()+n); return x; }; const fmt=d=>`${d.getDate().toString().padStart(2,'0')}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getFullYear()}`;
		if(mode==='weekly'){ let d=now; for(let i=0;i<months*4;i++){ d=addDays(d,7); arr.push('Week '+(i+1)+' • '+fmt(d)); } }
		else if(mode==='biweekly'){ let d=now; for(let i=0;i<months*2;i++){ d=addDays(d,14); arr.push('Bi-Week '+(i+1)+' • '+fmt(d)); } }
		else { let d=now; for(let i=0;i<months;i++){ d=new Date(d.getFullYear(), d.getMonth()+1, d.getDate()); arr.push('Month '+(i+1)+' • '+fmt(d)); } }
		return arr;
	}
	$('#setReminders').addEventListener('click', async ()=>{ try { const perm = await Notification.requestPermission(); if(perm!=='granted') return toast('Notifications blocked'); scheduleNotifications(); toast('Reminders scheduled'); } catch { toast('Notifications not available'); } });
	function scheduleNotifications(){ const mode=$('#repayMode').value; const msgs={ en:'EMI due reminder', hi:'ईएमआई देय अनुस्मारक', ta:'EMI செலுத்த நினைவூட்டல்' }; const body=msgs[currentLang]||msgs.en; for(let i=0;i<3;i++){ setTimeout(()=> new Notification('Loan Reminder', { body }), 1000*(i+1)); } }

	// Assistant chat remains same
	$('#assistant').addEventListener('click', ()=>{ $('#chatModal').hidden=false; pushBot(localizeText('Hello! Ask me about EMI, interest, or steps.')); });
	$('#closeChat').addEventListener('click', ()=>{ $('#chatModal').hidden=true; });
	$('#chatSend').addEventListener('click', sendChat);
	$('#chatText').addEventListener('keydown', e=>{ if(e.key==='Enter') sendChat(); });
	$('#chatMic').addEventListener('click', ()=> startChatSTT());
	function startChatSTT(){ const SR=window.SpeechRecognition||window.webkitSpeechRecognition; if(!SR){ toast('No voice input support'); return; } const rec=new SR(); rec.lang=currentLang==='en'?'en-IN':currentLang; rec.onresult=e=>{ $('#chatText').value=e.results[0][0].transcript; sendChat(); }; rec.start(); }
	function sendChat(){ const text=$('#chatText').value.trim(); if(!text) return; pushUser(text); $('#chatText').value=''; const reply = chatBrain(text); pushBot(reply); assistantSpeak(reply); }
	function pushUser(msg){ const div=document.createElement('div'); div.className='msg user'; div.textContent=msg; $('#chatBody').appendChild(div); scrollChat(); }
	function pushBot(msg){ const div=document.createElement('div'); div.className='msg bot'; div.textContent=msg; $('#chatBody').appendChild(div); scrollChat(); }
	function scrollChat(){ const b=$('#chatBody'); b.scrollTop=b.scrollHeight; }
	function chatBrain(q){ const s=q.toLowerCase(); const langs={ emi:{ en:'EMI is your monthly fixed payment.', hi:'ईएमआई आपकी मासिक स्थिर किस्त है।', ta:'EMI என்பது மாதாந்திர நிலையான கட்டணம்.' }, steps:{ en:'Steps: Verify OTP → KYC → Selfie → Loan → Decision.', hi:'चरण: ओटीपी → केवाईसी → सेल्फी → ऋण → निर्णय।', ta:'படிகள்: OTP → KYC → செல்ஃபி → கடன் → முடிவு.' }, docs:{ en:'We need Aadhaar, PAN, photo, and signature.', hi:'हमें आधार, पैन, फोटो और हस्ताक्षर चाहिए।', ta:'ஆதார், PAN, படம், கையொப்பம் தேவை.' } }; if(s.includes('emi')) return langs.emi[currentLang]; if(s.includes('step')||s.includes('apply')) return langs.steps[currentLang]; if(s.includes('document')||s.includes('aadhaar')||s.includes('pan')) return langs.docs[currentLang]; return localizeText('I can help with EMI, interest, steps, or documents.'); }
	function localizeText(en){ const map={ 'Let us verify your mobile number first.':{ hi:'पहले मोबाइल नंबर सत्यापित करें।', ta:'முதலில் மொபைல் எண்ணை சரிபார்ப்போம்.' }, 'OTP sent. Please enter six digits.':{ hi:'ओटीपी भेजा गया। छह अंक दर्ज करें।', ta:'OTP அனுப்பப்பட்டது. ஆறு இலக்கங்களை உள்ளிடவும்.' }, 'Selfie captured. Proceed to loan details.':{ hi:'सेल्फी कैप्चर हुई। ऋण विवरण पर जाएँ।', ta:'செல்ஃபி பிடித்தது. கடன் விவரங்களுக்கு செல்லவும்.' }, 'Approved. Tap Export to download sanction letter.':{ hi:'मंजूर। पत्र डाउनलोड करने हेतु एक्सपोर्ट करें।', ta:'அனுமதி. கடன் கடிதத்தை பதிவிறக்க Export செய்யவும்.' }, 'Hello! Ask me about EMI, interest, or steps.':{ hi:'नमस्ते! ईएमआई, ब्याज या चरण पूछें।', ta:'வணக்கம்! EMI, வட்டி, அல்லது படிகள் குறித்து கேளுங்கள்.' }, 'I can help with EMI, interest, steps, or documents.':{ hi:'मैं ईएमआई, ब्याज, चरण या दस्तावेज़ में मदद कर सकता हूं।', ta:'EMI, வட்டி, படிகள், ஆவணங்களில் உதவ முடியும்.' } }; const obj=map[en]; return obj ? (obj[currentLang]||en) : en; }

	// Utilities
	function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; $('#toasts').appendChild(t); setTimeout(()=> t.remove(), 2500); }

	// App Info export
	const exportBtn = $('#exportAppDetails');
	if(exportBtn){
		exportBtn.addEventListener('click', ()=>{
			const el=document.createElement('div');
			el.style.padding='16px';
			el.innerHTML = `
				<h2>Application Details</h2>
				<p><strong>Name:</strong> ${escape($('#fullName')?.value)}</p>
				<p><strong>Address:</strong><br/>${escape($('#address')?.value)}</p>
				<p><strong>Mobile:</strong> ${escape($('#mobile')?.value)}</p>
				<p><strong>Alternate Mobile:</strong> ${escape($('#altMobile')?.value)}</p>
				<p><strong>Aadhaar:</strong> ${escape($('#aadhaar')?.value)}</p>
				<p><strong>PAN:</strong> ${escape($('#pan')?.value)}</p>
				<p><strong>Purpose:</strong> ${escape($('#purpose')?.value)}</p>
				<p><strong>Amount:</strong> ₹${Number($('#amount')?.value||0).toLocaleString()}</p>
				<p><strong>Income:</strong> ₹${Number($('#income')?.value||0).toLocaleString()}</p>
			`;
			html2pdf().from(el).set({ margin:0.5, filename:'Application_Details.pdf', image:{type:'jpeg',quality:0.98}, html2canvas:{scale:2}, jsPDF:{unit:'in', format:'a4', orientation:'portrait'} }).save();
		});
	}
	function escape(s){ return String(s||'').replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;' }[m])); }

	// Chat close fix: ensure modal hides
	const closeBtn=$('#closeChat');
	if(closeBtn){ closeBtn.onclick = ()=>{ const m=$('#chatModal'); if(m) m.hidden=true; }; }

	// Paid summary + Pay Now
	const paidSummary = $('#paidSummary');
	const payNow = $('#payNow');
	if(payNow){
		payNow.addEventListener('click', ()=>{
			const cells=$$('#repayGrid .cell');
			const next=cells.find(c=>!c.classList.contains('paid'));
			if(next){ next.classList.add('paid'); updatePaidSummary(); toast('Payment received.'); }
			else { toast('All installments are paid.'); }
		});
	}
	function updatePaidSummary(){ const paid=$$('#repayGrid .cell.paid').length; paidSummary.textContent = `Paid: ${paid}`; }

	// Improve chat intents
	function chatBrain(q){
		const s=q.toLowerCase();
		const ans = {
			en: {
				greet:'Hello! I can help with EMI, interest, steps, or payments.',
				interest:'We use reducing balance. EMI includes interest and principal.',
				payment:'You can pay from the Repayment tab using Pay Now.',
				status:()=>`You have marked ${$$('#repayGrid .cell.paid').length} installments as paid.`
			},
			hi: {
				greet:'नमस्ते! मैं ईएमआई, ब्याज, चरण, और भुगतान में मदद कर सकता हूँ।',
				interest:'हम घटती शेष राशि पर ब्याज लेते हैं। EMI में ब्याज व मूलधन होता है।',
				payment:'भुगतान टैब में Pay Now से भुगतान कर सकते हैं।',
				status:()=>`आपने ${$$('#repayGrid .cell.paid').length} किस्तें भुगतान की हैं।`
			},
			ta: {
				greet:'வணக்கம்! EMI, வட்டி, படிகள், பணப்பரிவர்த்தனை உதவ முடியும்.',
				interest:'குறைந்து வரும் இருப்பில் வட்டி கணக்கு. EMI வட்டி+முதல்தொகை.',
				payment:'Repayment தாவலில் Pay Now மூலம் செலுத்தலாம்.',
				status:()=>`நீங்கள் ${$$('#repayGrid .cell.paid').length} தவணைகளை செலுத்தியுள்ளீர்கள்.`
			}
		};
		const a=ans[currentLang];
		if(s.includes('hello')||s.includes('hi')||s.includes('namaste')) return a.greet;
		if(s.includes('interest')) return a.interest;
		if(s.includes('pay')||s.includes('payment')) return a.payment;
		if(s.includes('status')||s.includes('paid')) return a.status();
		if(s.includes('emi')) return currentLang==='hi'?'ईएमआई आपकी मासिक स्थिर किस्त है।': currentLang==='ta'?'EMI என்பது மாதாந்திர நிலையான கட்டணம்.':'EMI is your monthly fixed payment.';
		if(s.includes('step')||s.includes('apply')) return currentLang==='hi'?'चरण: ओटीपी → फिंगरप्रिंट → केवाईसी → सेल्फी → ऋण → निर्णय।': currentLang==='ta'?'படிகள்: OTP → விரல் → KYC → செல்ஃபி → கடன் → முடிவு.':'Steps: OTP → Fingerprint → KYC → Selfie → Loan → Decision.';
		return currentLang==='hi'?'मैं आपकी कैसे सहायता कर सकता हूँ?':'ta'?'எப்படி உதவலாம்?':'How can I help?';
	}
	// Rebind chatBrain
	window.chatBrain = chatBrain;
})();
