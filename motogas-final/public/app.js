(() => {
  const money = n => `KSh ${Number(n).toLocaleString('en-KE')}`;
  const statuses = ['Pending','Confirmed','Out for Delivery','Delivered','Cancelled'];
  const api = async (url, options = {}) => {
    const r = await fetch(url, { credentials: 'include', ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Request failed');
    return data;
  };
  const escapeHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const state = { products: [], brands: {} };
  // ISO 3166-1 country and territory names; Kenya is the default market, not a hard-coded location limit.
  const countries = [
    "Kenya",
    "Afghanistan",
    "Albania",
    "Algeria",
    "American Samoa",
    "Andorra",
    "Angola",
    "Anguilla",
    "Antarctica",
    "Antigua and Barbuda",
    "Argentina",
    "Armenia",
    "Aruba",
    "Australia",
    "Austria",
    "Azerbaijan",
    "Bahamas",
    "Bahrain",
    "Bangladesh",
    "Barbados",
    "Belarus",
    "Belgium",
    "Belize",
    "Benin",
    "Bermuda",
    "Bhutan",
    "Bolivia, Plurinational State of",
    "Bonaire, Sint Eustatius and Saba",
    "Bosnia and Herzegovina",
    "Botswana",
    "Bouvet Island",
    "Brazil",
    "British Indian Ocean Territory",
    "Brunei Darussalam",
    "Bulgaria",
    "Burkina Faso",
    "Burundi",
    "Cabo Verde",
    "Cambodia",
    "Cameroon",
    "Canada",
    "Cayman Islands",
    "Central African Republic",
    "Chad",
    "Chile",
    "China",
    "Christmas Island",
    "Cocos (Keeling) Islands",
    "Colombia",
    "Comoros",
    "Congo",
    "Congo, The Democratic Republic of the",
    "Cook Islands",
    "Costa Rica",
    "Croatia",
    "Cuba",
    "Curaçao",
    "Cyprus",
    "Czechia",
    "Côte d'Ivoire",
    "Denmark",
    "Djibouti",
    "Dominica",
    "Dominican Republic",
    "Ecuador",
    "Egypt",
    "El Salvador",
    "Equatorial Guinea",
    "Eritrea",
    "Estonia",
    "Eswatini",
    "Ethiopia",
    "Falkland Islands (Malvinas)",
    "Faroe Islands",
    "Fiji",
    "Finland",
    "France",
    "French Guiana",
    "French Polynesia",
    "French Southern Territories",
    "Gabon",
    "Gambia",
    "Georgia",
    "Germany",
    "Ghana",
    "Gibraltar",
    "Greece",
    "Greenland",
    "Grenada",
    "Guadeloupe",
    "Guam",
    "Guatemala",
    "Guernsey",
    "Guinea",
    "Guinea-Bissau",
    "Guyana",
    "Haiti",
    "Heard Island and McDonald Islands",
    "Holy See (Vatican City State)",
    "Honduras",
    "Hong Kong",
    "Hungary",
    "Iceland",
    "India",
    "Indonesia",
    "Iran, Islamic Republic of",
    "Iraq",
    "Ireland",
    "Isle of Man",
    "Israel",
    "Italy",
    "Jamaica",
    "Japan",
    "Jersey",
    "Jordan",
    "Kazakhstan",
    "Kiribati",
    "Korea, Democratic People's Republic of",
    "Korea, Republic of",
    "Kuwait",
    "Kyrgyzstan",
    "Lao People's Democratic Republic",
    "Latvia",
    "Lebanon",
    "Lesotho",
    "Liberia",
    "Libya",
    "Liechtenstein",
    "Lithuania",
    "Luxembourg",
    "Macao",
    "Madagascar",
    "Malawi",
    "Malaysia",
    "Maldives",
    "Mali",
    "Malta",
    "Marshall Islands",
    "Martinique",
    "Mauritania",
    "Mauritius",
    "Mayotte",
    "Mexico",
    "Micronesia, Federated States of",
    "Moldova, Republic of",
    "Monaco",
    "Mongolia",
    "Montenegro",
    "Montserrat",
    "Morocco",
    "Mozambique",
    "Myanmar",
    "Namibia",
    "Nauru",
    "Nepal",
    "Netherlands",
    "New Caledonia",
    "New Zealand",
    "Nicaragua",
    "Niger",
    "Nigeria",
    "Niue",
    "Norfolk Island",
    "North Macedonia",
    "Northern Mariana Islands",
    "Norway",
    "Oman",
    "Pakistan",
    "Palau",
    "Palestine, State of",
    "Panama",
    "Papua New Guinea",
    "Paraguay",
    "Peru",
    "Philippines",
    "Pitcairn",
    "Poland",
    "Portugal",
    "Puerto Rico",
    "Qatar",
    "Romania",
    "Russian Federation",
    "Rwanda",
    "Réunion",
    "Saint Barthélemy",
    "Saint Helena, Ascension and Tristan da Cunha",
    "Saint Kitts and Nevis",
    "Saint Lucia",
    "Saint Martin (French part)",
    "Saint Pierre and Miquelon",
    "Saint Vincent and the Grenadines",
    "Samoa",
    "San Marino",
    "Sao Tome and Principe",
    "Saudi Arabia",
    "Senegal",
    "Serbia",
    "Seychelles",
    "Sierra Leone",
    "Singapore",
    "Sint Maarten (Dutch part)",
    "Slovakia",
    "Slovenia",
    "Solomon Islands",
    "Somalia",
    "South Africa",
    "South Georgia and the South Sandwich Islands",
    "South Sudan",
    "Spain",
    "Sri Lanka",
    "Sudan",
    "Suriname",
    "Svalbard and Jan Mayen",
    "Sweden",
    "Switzerland",
    "Syrian Arab Republic",
    "Taiwan, Province of China",
    "Tajikistan",
    "Tanzania, United Republic of",
    "Thailand",
    "Timor-Leste",
    "Togo",
    "Tokelau",
    "Tonga",
    "Trinidad and Tobago",
    "Tunisia",
    "Turkmenistan",
    "Turks and Caicos Islands",
    "Tuvalu",
    "Türkiye",
    "Uganda",
    "Ukraine",
    "United Arab Emirates",
    "United Kingdom",
    "United States",
    "United States Minor Outlying Islands",
    "Uruguay",
    "Uzbekistan",
    "Vanuatu",
    "Venezuela, Bolivarian Republic of",
    "Viet Nam",
    "Virgin Islands, British",
    "Virgin Islands, U.S.",
    "Wallis and Futuna",
    "Western Sahara",
    "Yemen",
    "Zambia",
    "Zimbabwe",
    "Åland Islands"
  ];

  async function loadProducts() {
    state.products = await api('/api/products');
    state.brands = Object.fromEntries(state.products.map(p => [p.brand, { name: p.brandName, sizes: Object.fromEntries(state.products.filter(x => x.brand === p.brand).map(x => [x.size, x])) }]));
  }
  const product = (brand, size) => state.brands[brand]?.sizes[size];

  async function initHome() {
    await loadProducts();
    const slider = document.getElementById('sizeSlider');
    if (!slider) return;
    const tabs = document.querySelectorAll('.brand-tab');
    const sizes = ['6kg','13kg','50kg']; let brand = tabs[0]?.dataset.brand || 'progas'; let index = 1; let type = 'refill';
    const render = () => {
      const p = product(brand, sizes[index]); if (!p) return;
      const total = p.refillPrice + (type === 'new' ? p.newCylinderFee : 0);
      document.getElementById('totalPrice').textContent = Number(total).toLocaleString();
      document.getElementById('selectedSize').textContent = sizes[index];
      const link = document.getElementById('quickOrderLink'); if (link) link.href = `/order?brand=${encodeURIComponent(brand)}&size=${encodeURIComponent(sizes[index])}&type=${type}`;
    };
    tabs.forEach(tab => tab.addEventListener('click', () => { brand = tab.dataset.brand; tabs.forEach(t => t.classList.remove('border-primary','font-semibold','text-primary')); tab.classList.add('border-primary','font-semibold','text-primary'); render(); }));
    slider.addEventListener('input', e => { index = Number(e.target.value); render(); });
    document.getElementById('optRefill')?.addEventListener('click', () => { type='refill'; toggleType('optRefill','optNew'); render(); });
    document.getElementById('optNew')?.addEventListener('click', () => { type='new'; toggleType('optNew','optRefill'); render(); });
    render();
  }
  function toggleType(active, inactive) { document.getElementById(active)?.classList.add('bg-primary','text-white'); document.getElementById(active)?.classList.remove('text-dark/60'); document.getElementById(inactive)?.classList.remove('bg-primary','text-white'); document.getElementById(inactive)?.classList.add('text-dark/60'); }

  async function initOrder() {
    if (!document.getElementById('step1')) return;

    // Initialize delivery-location controls before loading products so the
    // country field remains usable even if the product API is temporarily slow.

    await loadProducts();
    const params = new URLSearchParams(location.search);
    let brand = state.brands[params.get('brand')] ? params.get('brand') : Object.keys(state.brands)[0];
    let size = ['6kg','13kg','50kg'].includes(params.get('size')) ? params.get('size') : '13kg';
    let type = ['refill','new'].includes(params.get('type')) ? params.get('type') : 'refill'; let qty = 1; let savedOrder = null;
    const countryInput = document.getElementById('customerCountry');
    const countryList = document.getElementById('countryOptions');
    const regionLabel = document.getElementById('customerRegionLabel');
    const regionInput = document.getElementById('customerRegion');
    const updateLocationFields = () => {
      const country = String(countryInput?.value || '').trim().toLowerCase();
      const isKenya = country === 'kenya';
      if (regionLabel) regionLabel.textContent = isKenya ? 'County' : 'State / Province / Region';
      if (regionInput) regionInput.placeholder = isKenya ? 'e.g. Nairobi County' : 'e.g. State, Province or Region';
    };
    if (countryInput) {
      if (countryList) countryList.innerHTML = countries.map(c => `<option value="${escapeHtml(c)}"></option>`).join('');
      countryInput.value = countryInput.value.trim() || 'Kenya';
      countryInput.addEventListener('input', updateLocationFields);
      countryInput.addEventListener('change', updateLocationFields);
      updateLocationFields();
    }
    // Authentication is optional: prefill saved customer details when a session exists, but never block guest ordering.
    try { const session = await api('/api/auth/me'); if (session?.authenticated && session.user) { const u=session.user; const name=document.getElementById('customerName'); const phone=document.getElementById('customerPhone'); if(name&&!name.value) name.value=u.fullName||''; if(phone&&!phone.value) phone.value=u.phone||''; } } catch (_) { /* guest ordering remains available */ }
    const buildAddress = () => [document.getElementById('customerArea')?.value.trim(), document.getElementById('customerRegion')?.value.trim(), document.getElementById('customerCountry')?.value, document.getElementById('customerAddress')?.value.trim()].filter(Boolean).join(', ');
    const render = () => { const p=product(brand,size); const unit=p.refillPrice+(type==='new'?p.newCylinderFee:0); document.getElementById('orderProduct').textContent=`${p.brandName} ${size.toUpperCase()}`; document.getElementById('orderUnitPrice').textContent=money(unit); document.getElementById('orderQty').textContent=qty; document.getElementById('reviewProduct').textContent=`${p.brandName} ${size.toUpperCase()} (${type==='new'?'New Cylinder':'Refill'})`; document.getElementById('reviewQty').textContent=qty; document.getElementById('reviewTotal').textContent=money(unit*qty); document.getElementById('reviewAddress').textContent=buildAddress()||'—';  return {p,unit}; };
    document.getElementById('qtyMinus')?.addEventListener('click',()=>{qty=Math.max(1,qty-1);render();}); document.getElementById('qtyPlus')?.addEventListener('click',()=>{qty=Math.min(10,qty+1);render();});
    ['customerName','customerPhone','customerRegion','customerArea','customerAddress'].forEach(id=>document.getElementById(id)?.addEventListener('input',render));
    countryInput?.addEventListener('input', render); countryInput?.addEventListener('change', render);
    window.nextStep = async step => {
      if (step===3) { const name=document.getElementById('customerName').value.trim(), phone=document.getElementById('customerPhone').value.trim(), country=document.getElementById('customerCountry').value, region=document.getElementById('customerRegion').value.trim(), area=document.getElementById('customerArea').value.trim(), address=document.getElementById('customerAddress').value.trim(); if(!name||!phone||!country||!region||!area||!address) return alert('Please complete your name, phone, country, region, area and address.'); render(); }
      document.querySelectorAll('.step-content').forEach(c=>c.classList.remove('active')); document.querySelectorAll('.step-indicator').forEach(s=>s.classList.remove('active')); document.getElementById(`step${step}`)?.classList.add('active'); for(let i=1;i<=step;i++) document.getElementById(`dot${i}`)?.classList.add('active'); window.scrollTo({top:0,behavior:'smooth'});
      if(step===4) await submitOrder();
    };
    async function submitOrder() {
      if(savedOrder) return;
      const {unit,p}=render(); const payload={brand,size,type,qty,customer:document.getElementById('customerName').value.trim(),phone:document.getElementById('customerPhone').value.trim(),country:document.getElementById('customerCountry').value,region:document.getElementById('customerRegion').value.trim(),area:document.getElementById('customerArea').value.trim(),address:document.getElementById('customerAddress').value.trim()};
      try {
        savedOrder=await api('/api/orders',{method:'POST',body:JSON.stringify(payload)});
        if (!savedOrder.whatsappUrl) { savedOrder = null; throw new Error('WhatsApp ordering is temporarily unavailable. Please try again later.'); }
        document.getElementById('orderId')?.replaceChildren(document.createTextNode(savedOrder.id));
        const wa=document.getElementById('whatsappLink');
        if (wa) {
          wa.href=savedOrder.whatsappUrl;
          wa.classList.remove('hidden');
          wa.removeAttribute('aria-disabled');
          wa.setAttribute('target','_blank');
          wa.setAttribute('rel','noopener noreferrer');
          wa.onclick=event => {
            if (!savedOrder?.whatsappUrl) { event.preventDefault(); return; }
            // Direct navigation avoids popup blockers after the asynchronous order request.
            event.preventDefault();
            window.location.assign(savedOrder.whatsappUrl);
          };
        }
      } catch(e){
        alert(e.message);
        document.querySelectorAll('.step-content').forEach(c=>c.classList.remove('active'));
        document.getElementById('step3')?.classList.add('active');
      }
    }
    render();
  }

  async function initAdmin() {
    if (!document.getElementById('adminApp')) return;
    const login=document.getElementById('loginView'), app=document.getElementById('dashboardView'), loginForm=document.getElementById('loginForm');
    const showLogin=()=>{login.classList.remove('hidden');app.classList.add('hidden');}; const showApp=()=>{login.classList.add('hidden');app.classList.remove('hidden');loadDashboard();};
    try { await api('/api/admin/me'); showApp(); } catch { showLogin(); }
    loginForm?.addEventListener('submit',async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;try{await api('/api/admin/login',{method:'POST',body:JSON.stringify({email:loginForm.email.value,password:loginForm.password.value})});showApp();loginForm.reset();}catch(err){document.getElementById('loginError').textContent=err.message;}finally{btn.disabled=false;}});
    document.getElementById('changePasswordBtn')?.addEventListener('click',async()=>{const current=prompt('Current password:');if(current===null)return;const next=prompt('New password (minimum 12 characters):');if(next===null)return;try{await api('/api/admin/password',{method:'POST',body:JSON.stringify({currentPassword:current,newPassword:next})});alert('Password changed successfully.');}catch(e){alert(e.message);}});
    document.getElementById('logoutBtn')?.addEventListener('click',async()=>{await api('/api/auth/logout',{method:'POST'});showLogin();});
    const websitePages=[
      {name:'Home',path:'/',description:'Main customer landing page with products, ordering guidance and WhatsApp CTA.',audience:'Public'},
      {name:'Order',path:'/order',description:'Guest-friendly order flow for collecting delivery details and preparing a WhatsApp order.',audience:'Public'},
      {name:'Login',path:'/login',description:'Optional customer sign-in for repeat ordering and account access.',audience:'Public'},
      {name:'Sign up',path:'/signup',description:'Optional customer account creation for faster repeat ordering.',audience:'Public'},
      {name:'My Account',path:'/account',description:'Authenticated customer area for saved details and order history.',audience:'Customer'},
      {name:'Terms',path:'/terms',description:'Terms and conditions for MotoGas services and WhatsApp ordering.',audience:'Public'},
      {name:'Privacy',path:'/privacy',description:'Privacy information for MotoGas customers.',audience:'Public'},
      {name:'Admin',path:'/admin',description:'Protected operations dashboard. This page is intentionally not exposed in the customer navigation.',audience:'Admin'}
    ];
    function renderPages(){
      const grid=document.getElementById('pagesGrid'); if(!grid) return;
      const origin=window.location.origin;
      grid.innerHTML=websitePages.map(page=>`<article class="border border-black/10 rounded-2xl p-4 bg-black/[.015]"><div class="flex items-start justify-between gap-3"><div><h3 class="font-bold">${escapeHtml(page.name)}</h3><p class="text-xs text-black/40 mt-1">${escapeHtml(page.audience)} · ${escapeHtml(page.path)}</p></div><span class="text-[11px] font-bold px-2 py-1 rounded-full bg-green-50 text-green-700">Published</span></div><p class="text-sm text-black/60 mt-3 min-h-[42px]">${escapeHtml(page.description)}</p><div class="flex gap-2 mt-4"><a href="${page.path}" target="_blank" rel="noopener" class="px-3 py-2 rounded-lg bg-primary text-white text-xs font-bold">Preview</a><button type="button" data-copy-page="${escapeHtml(origin+page.path)}" class="px-3 py-2 rounded-lg border border-black/15 text-xs font-bold">Copy link</button></div></article>`).join('');
      grid.querySelectorAll('[data-copy-page]').forEach(btn=>btn.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(btn.dataset.copyPage);const old=btn.textContent;btn.textContent='Copied';setTimeout(()=>btn.textContent=old,1200);}catch{alert('Could not copy the page link.');}}));
    }
    async function loadDashboard(){try{const [stats,orders,products]=await Promise.all([api('/api/admin/stats'),api('/api/admin/orders'),api('/api/admin/products')]); document.getElementById('statOrders').textContent=stats.orders;document.getElementById('statPending').textContent=stats.pending;document.getElementById('statRevenue').textContent=money(stats.orderValue);document.getElementById('statUnpaid').textContent=money(stats.activeValue ?? 0);renderOrders(orders);renderProducts(products);renderPages();}catch(e){alert(e.message);if(e.message.includes('Session'))showLogin();}}
    function renderOrders(orders){const tbody=document.getElementById('ordersBody');const search=document.getElementById('orderSearch').value.toLowerCase();const filtered=orders.filter(o=>`${o.id} ${o.customer} ${o.phone} ${o.country} ${o.region} ${o.area}`.toLowerCase().includes(search));tbody.innerHTML=filtered.length?filtered.map(o=>`<tr class="border-b border-ink/60"><td class="py-4 font-bold">${escapeHtml(o.id)}<div class="text-xs text-dark/40">${new Date(o.createdAt).toLocaleString()}</div></td><td class="py-4">${escapeHtml(o.customer)}<div class="text-xs text-dark/40">${escapeHtml(o.phone)}<div class="text-xs text-dark/40">${escapeHtml(o.area)}, ${escapeHtml(o.region)}, ${escapeHtml(o.country)}</div></div></td><td class="py-4">${escapeHtml(o.brandName)} ${o.size.toUpperCase()}<div class="text-xs text-dark/40">${o.type==='new'?'New cylinder':'Refill'} × ${o.qty}</div></td><td class="py-4 font-bold">${money(o.total)}<div class="text-xs text-dark/40">${escapeHtml(o.paymentMethod||'WhatsApp')}</div></td><td class="py-4"><select data-order="${escapeHtml(o.id)}" class="border border-ink rounded px-2 py-2 text-xs bg-white">${statuses.map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join(''):`<tr><td colspan="5" class="py-12 text-center text-dark/40">No matching orders.</td></tr>`;tbody.querySelectorAll('select').forEach(s=>s.addEventListener('change',async e=>{try{await api(`/api/admin/orders/${encodeURIComponent(e.target.dataset.order)}/status`,{method:'PATCH',body:JSON.stringify({status:e.target.value})});loadDashboard();}catch(err){alert(err.message);}}));}
    function renderProducts(products){document.getElementById('productsBody').innerHTML=products.map(p=>`<tr class="border-b border-ink/60"><td class="py-3 font-semibold">${escapeHtml(p.brandName)}</td><td class="py-3">${p.size}</td><td class="py-3"><input data-id="${p.id}" data-field="refillPrice" value="${p.refillPrice}" type="number" min="1" class="w-28 border border-ink rounded px-2 py-2"></td><td class="py-3"><input data-id="${p.id}" data-field="newCylinderFee" value="${p.newCylinderFee}" type="number" min="0" class="w-28 border border-ink rounded px-2 py-2"></td><td class="py-3"><button data-save="${p.id}" class="px-3 py-2 rounded-lg bg-primary text-white text-xs font-bold">Save</button></td></tr>`).join('');document.querySelectorAll('[data-save]').forEach(btn=>btn.addEventListener('click',async()=>{const id=btn.dataset.save;const refill=document.querySelector(`[data-id="${id}"][data-field="refillPrice"]`).value;const fee=document.querySelector(`[data-id="${id}"][data-field="newCylinderFee"]`).value;try{await api(`/api/admin/products/${id}`,{method:'PATCH',body:JSON.stringify({refillPrice:refill,newCylinderFee:fee,active:true})});btn.textContent='Saved';setTimeout(()=>btn.textContent='Save',1200);}catch(e){alert(e.message);}}));}
    document.getElementById('orderSearch')?.addEventListener('input',loadDashboard);document.getElementById('refreshBtn')?.addEventListener('click',loadDashboard);
  }
  initHome().catch(e=>console.error(e)); initOrder().catch(e=>console.error(e)); initAdmin();
})();
