const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='shoppilot_v1';
const today=()=>new Date().toISOString().slice(0,10);
let db=loadDB(), selectedDate=today(), toastTimer;
function loadDB(){try{return JSON.parse(localStorage.getItem(KEY))||{products:[],customers:[],sales:[],shopName:'My Store'}}catch{return{products:[],customers:[],sales:[],shopName:'My Store'}}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));renderAll();window.dispatchEvent(new CustomEvent('shoppilot:db-changed',{detail:{db}}))}
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateFmt=d=>new Date(d+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}
function nav(view){$$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+view));$$('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('#pageTitle').textContent=({overview:'Overview',sales:'Daily sales',inventory:'Inventory',customers:'Customers',insights:'Business insights'})[view];if(view==='sales')renderSales();if(view==='inventory')renderInventory();if(view==='customers')renderCustomers();if(view==='insights')renderInsights();if(view==='overview')renderOverview();window.scrollTo(0,0)}
$$('.nav-link').forEach(b=>b.onclick=()=>nav(b.dataset.view));$$('[data-goto]').forEach(b=>b.onclick=()=>nav(b.dataset.goto));
$('#todayLabel').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}).toUpperCase();
$('#shopNameSide').textContent=db.shopName||'My Store';
function addSampleIfEmpty(){if(db.products.length||db.customers.length||db.sales.length)return;db.products=[{id:id(),name:'Aashirvaad Atta 5kg',sku:'GRO-001',price:290,cost:235,stock:18,min:5},{id:id(),name:'Tata Salt 1kg',sku:'GRO-002',price:28,cost:20,stock:4,min:8},{id:id(),name:'Toor Dal 1kg',sku:'GRO-003',price:145,cost:118,stock:22,min:6},{id:id(),name:'Bathing Soap',sku:'PER-001',price:42,cost:31,stock:2,min:5},{id:id(),name:'Tea 250g',sku:'GRO-004',price:125,cost:98,stock:14,min:4}];db.customers=[{id:id(),name:'Rahul Sharma',phone:'9876543210',email:'rahul@example.com'}];localStorage.setItem(KEY,JSON.stringify(db))}
function id(){return 'SP-'+Math.random().toString(36).slice(2,8).toUpperCase()}
function productBy(idv){return db.products.find(p=>p.id===idv)}
function daySales(date){return db.sales.filter(s=>s.date===date)}
function total(sales){return sales.reduce((a,s)=>a+s.total,0)}
function renderAll(){renderOverview();if($('#view-sales').classList.contains('active'))renderSales();if($('#view-inventory').classList.contains('active'))renderInventory();if($('#view-customers').classList.contains('active'))renderCustomers();if($('#view-insights').classList.contains('active'))renderInsights()}
function renderOverview(){let ds=daySales(today()),rev=total(ds),profit=ds.reduce((a,s)=>a+s.items.reduce((x,i)=>x+(i.price-i.cost)*i.qty,0),0),low=db.products.filter(p=>p.stock<=p.min);$('#statTodaySales').textContent=money(rev);$('#statTodayCount').textContent=ds.length+' bills today';$('#statProfit').textContent=money(profit);$('#statProducts').textContent=db.products.length;$('#statLowStock').textContent=low.length+' need restocking';$('#statCustomers').textContent=db.customers.length;
let last=Array.from({length:7},(_,i)=>{let d=new Date();d.setDate(d.getDate()-(6-i));let key=d.toISOString().slice(0,10);return{key,label:d.toLocaleDateString('en-IN',{weekday:'short'}),value:total(daySales(key))}}),max=Math.max(1,...last.map(x=>x.value));$('#salesChart').innerHTML=last.map(x=>`<div class="chart-col"><span class="chart-value">${x.value?Math.round(x.value):''}</span><div class="chart-bar-wrap"><div class="chart-bar ${x.key===today()?'today':''}" style="height:${Math.max(3,x.value/max*100)}%"></div></div><span class="chart-label">${x.label}</span></div>`).join('');
$('#stockWatch').innerHTML=low.length?low.slice(0,5).map(p=>`<div class="compact-item"><div class="product-dot">▤</div><div><b>${esc(p.name)}</b><small>Minimum stock: ${p.min}</small></div><span class="stock-count">${p.stock} left</span></div>`).join(''):'<div class="empty-state">All products are above minimum stock.</div>';
let recent=[...db.sales].sort((a,b)=>(b.date+b.createdAt).localeCompare(a.date+a.createdAt)).slice(0,5);$('#recentSales').innerHTML=recent.length?recent.map(s=>`<tr><td><b>${s.id}</b></td><td>${dateFmt(s.date)}</td><td>${esc(s.customerName||'Walk-in')}</td><td>${s.items.length} products</td><td><b>${money(s.total)}</b></td></tr>`).join(''):'<tr><td colspan="5" class="empty-state">No sales recorded yet. Create your first sale.</td></tr>'}
function renderSales(){selectedDate=$('#saleDate').value||selectedDate;$('#saleDate').value=selectedDate;let sales=daySales(selectedDate),rev=total(sales),units=sales.reduce((a,s)=>a+s.items.reduce((x,i)=>x+i.qty,0),0);$('#dailySummary').innerHTML=`<div class="summary-tile"><span>Sales revenue</span><strong>${money(rev)}</strong></div><div class="summary-tile"><span>Bills created</span><strong>${sales.length}</strong></div><div class="summary-tile"><span>Units sold</span><strong>${units}</strong></div>`;$('#reconcileSales').textContent=money(rev);$('#dailyTitle').textContent='Sales for '+dateFmt(selectedDate);$('#dailyBillCount').textContent=sales.length+' BILLS';$('#dailySalesRows').innerHTML=sales.length?sales.slice().reverse().map(s=>`<tr><td><b>${s.id}</b><br><small>${esc(s.time)}</small></td><td>${esc(s.customerName||'Walk-in')}</td><td>${s.items.map(i=>`${esc(i.name)} × ${i.qty}`).join('<br>')}</td><td>${esc(s.payment)}</td><td><b>${money(s.total)}</b></td><td><button class="mini-btn danger" onclick="deleteSale('${s.id}')">Delete</button></td></tr>`).join(''):'<tr><td colspan="6" class="empty-state">No bills for this date yet.</td></tr>';populateCustomerSelect();if(!$('#saleLines').children.length)addSaleLine()}
function populateCustomerSelect(){let v=$('#saleCustomer').value;$('#saleCustomer').innerHTML='<option value="">Walk-in customer</option>'+db.customers.map(c=>`<option value="${c.id}">${esc(c.name)}${c.phone?' · '+esc(c.phone):''}</option>`).join('');$('#saleCustomer').value=v}
function addSaleLine(){let row=document.createElement('div');row.className='sale-line';row.innerHTML=`<select class="line-product"><option value="">Select product</option>${db.products.map(p=>`<option value="${p.id}">${esc(p.name)} (${p.stock} left)</option>`).join('')}</select><input class="line-qty" type="number" min="1" step="1" value="1" aria-label="Quantity"><input class="line-price" type="number" min="0" step=".01" placeholder="Price" aria-label="Unit price"><button type="button" class="remove-line">×</button>`;$('#saleLines').append(row);row.querySelector('.line-product').onchange=()=>{let p=productBy(row.querySelector('.line-product').value);row.querySelector('.line-price').value=p?p.price:'';updateBill()};row.querySelectorAll('input').forEach(i=>i.oninput=updateBill);row.querySelector('.remove-line').onclick=()=>{row.remove();updateBill()};updateBill()}
function updateBill(){let sum=0;$$('.sale-line').forEach(r=>sum+=(Number(r.querySelector('.line-qty').value)||0)*(Number(r.querySelector('.line-price').value)||0));$('#billTotal').textContent=money(sum)}
$('#addLineBtn').onclick=addSaleLine;$('#saleDate').value=selectedDate;$('#saleDate').onchange=()=>{selectedDate=$('#saleDate').value;renderSales();$('#reconcileResult').textContent='Enter the actual amount collected to cross-check your books.';$('#reconcileResult').className='reconcile-result'};
$('#saleForm').onsubmit=e=>{e.preventDefault();let items=[];for(const r of $$('.sale-line')){let p=productBy(r.querySelector('.line-product').value),qty=Number(r.querySelector('.line-qty').value),price=Number(r.querySelector('.line-price').value);if(!p||!Number.isInteger(qty)||qty<1||price<0){toast('Please complete each bill item correctly.');return}if(qty>p.stock){toast(`Not enough stock for ${p.name}. Available: ${p.stock}`);return}items.push({productId:p.id,name:p.name,qty,price,cost:p.cost})}if(!items.length){toast('Add at least one product to the bill.');return}let c=db.customers.find(c=>c.id===$('#saleCustomer').value);items.forEach(i=>productBy(i.productId).stock-=i.qty);let sale={id:id(),date:selectedDate,time:new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),createdAt:Date.now(),customerId:c?.id||'',customerName:c?.name||'Walk-in',payment:$('#paymentMethod').value,note:$('#saleNote').value,items,total:items.reduce((a,i)=>a+i.qty*i.price,0)};db.sales.push(sale);save();$('#saleLines').innerHTML='';addSaleLine();$('#saleNote').value='';$('#reconcileResult').textContent='Sale saved. Enter the actual amount collected to cross-check.';$('#reconcileResult').className='reconcile-result';toast('Sale saved and inventory updated.')};
$('#reconcileBtn').onclick=()=>{let actual=Number($('#actualCollected').value);if($('#actualCollected').value===''||actual<0){toast('Enter the actual collected amount.');return}let expected=total(daySales(selectedDate)),diff=actual-expected;let el=$('#reconcileResult');el.className='reconcile-result '+(Math.abs(diff)<.005?'good':'bad');el.textContent=Math.abs(diff)<.005?`Matched! Recorded sales and actual collection are equal (${money(expected)}).`:`Difference: ${money(Math.abs(diff))} ${diff>0?'extra collected':'short collected'}. Recorded sales: ${money(expected)}; actual: ${money(actual)}.`};
function deleteSale(sid){if(!confirm('Delete this sale and restore its quantities to inventory?'))return;let s=db.sales.find(x=>x.id===sid);if(!s)return;s.items.forEach(i=>{let p=productBy(i.productId);if(p)p.stock+=i.qty});db.sales=db.sales.filter(x=>x.id!==sid);save();toast('Sale deleted; stock restored.')}
function renderInventory(){let q=($('#productSearch').value||'').toLowerCase(),f=$('#stockFilter').value;let list=db.products.filter(p=>(p.name+' '+p.sku).toLowerCase().includes(q)&&(f==='all'||(f==='low'&&p.stock>0&&p.stock<=p.min)||(f==='out'&&p.stock===0)));$('#inventoryRows').innerHTML=list.length?list.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.sku||'—')}</td><td>${money(p.price)}</td><td>${money(p.cost)}</td><td><b>${p.stock}</b></td><td><span class="status ${p.stock===0?'out':p.stock<=p.min?'low':'ok'}">${p.stock===0?'OUT OF STOCK':p.stock<=p.min?'LOW STOCK':'IN STOCK'}</span></td><td><div class="row-actions"><button class="mini-btn" onclick="editProduct('${p.id}')">Edit</button><button class="mini-btn danger" onclick="deleteProduct('${p.id}')">Delete</button></div></td></tr>`).join(''):'<tr><td colspan="7" class="empty-state">No products found. Add your first product.</td></tr>'}
$('#productSearch').oninput=renderInventory;$('#stockFilter').onchange=renderInventory;$('#newProductBtn').onclick=()=>openProductForm();
function openModal(title,html,onSubmit){$('#modalTitle').textContent=title;$('#modalForm').innerHTML=html;$('#modalBackdrop').classList.add('show');$('#modalForm').onsubmit=e=>{e.preventDefault();onSubmit(new FormData(e.target));}}
function closeModal(){$('#modalBackdrop').classList.remove('show')}$('#closeModal').onclick=closeModal;$('#modalBackdrop').onclick=e=>{if(e.target.id==='modalBackdrop')closeModal()};
function openProductForm(p={}){openModal(p.id?'Edit product':'Add product',`<div class="modal-form-grid"><label class="field wide">Product name<input name="name" required value="${esc(p.name||'')}" placeholder="e.g. Basmati Rice 1kg"></label><label class="field">SKU / Code<input name="sku" value="${esc(p.sku||'')}" placeholder="Optional"></label><label class="field">Selling price (₹)<input name="price" type="number" min="0" step=".01" required value="${p.price??''}"></label><label class="field">Purchase cost (₹)<input name="cost" type="number" min="0" step=".01" required value="${p.cost??''}"></label><label class="field">Current quantity<input name="stock" type="number" min="0" step="1" required value="${p.stock??0}"></label><label class="field">Low-stock alert at<input name="min" type="number" min="0" step="1" required value="${p.min??5}"></label></div><div class="modal-actions"><button type="button" class="btn btn-secondary" id="cancelModal">Cancel</button><button class="btn btn-primary" type="submit">Save product</button></div>` ,fd=>{let v=Object.fromEntries(fd);let item={id:p.id||id(),name:v.name.trim(),sku:v.sku.trim(),price:+v.price,cost:+v.cost,stock:+v.stock,min:+v.min};if(p.id)db.products=db.products.map(x=>x.id===p.id?item:x);else db.products.push(item);save();closeModal();toast('Product saved successfully.')});$('#cancelModal').onclick=closeModal}
function editProduct(pid){let p=productBy(pid);if(p)openProductForm(p)}function deleteProduct(pid){if(db.sales.some(s=>s.items.some(i=>i.productId===pid))){toast('This product is used in sales history; edit it instead of deleting.');return}if(confirm('Delete this product?')){db.products=db.products.filter(p=>p.id!==pid);save();toast('Product deleted.')}}
function renderCustomers(){let q=($('#customerSearch').value||'').toLowerCase();let list=db.customers.filter(c=>(c.name+' '+c.phone+' '+c.email).toLowerCase().includes(q));$('#customerRows').innerHTML=list.length?list.map(c=>{let ss=db.sales.filter(s=>s.customerId===c.id);return`<tr><td><div class="customer-cell"><span class="customer-avatar">${esc(c.name.slice(0,1).toUpperCase())}</span><b>${esc(c.name)}</b></div></td><td>${esc(c.phone||'—')}</td><td>${esc(c.email||'—')}</td><td><b>${money(total(ss))}</b></td><td>${ss.length}</td><td><div class="row-actions"><button class="mini-btn" onclick="editCustomer('${c.id}')">Edit</button><button class="mini-btn danger" onclick="deleteCustomer('${c.id}')">Delete</button></div></td></tr>`}).join(''):'<tr><td colspan="6" class="empty-state">No customers found. Add your first customer.</td></tr>'}
$('#customerSearch').oninput=renderCustomers;$('#newCustomerBtn').onclick=()=>openCustomerForm();
function openCustomerForm(c={}){openModal(c.id?'Edit customer':'Add customer',`<div class="modal-form-grid"><label class="field wide">Customer name<input name="name" required value="${esc(c.name||'')}"></label><label class="field">Phone number<input name="phone" value="${esc(c.phone||'')}"></label><label class="field">Email address<input name="email" type="email" value="${esc(c.email||'')}"></label></div><div class="modal-actions"><button type="button" class="btn btn-secondary" id="cancelModal">Cancel</button><button class="btn btn-primary" type="submit">Save customer</button></div>`,fd=>{let v=Object.fromEntries(fd),item={id:c.id||id(),name:v.name.trim(),phone:v.phone.trim(),email:v.email.trim()};if(c.id)db.customers=db.customers.map(x=>x.id===c.id?item:x);else db.customers.push(item);save();closeModal();toast('Customer saved.')});$('#cancelModal').onclick=closeModal}
function editCustomer(cid){let c=db.customers.find(x=>x.id===cid);if(c)openCustomerForm(c)}function deleteCustomer(cid){if(db.sales.some(s=>s.customerId===cid)){toast('Customer has sales history; keep the record for accurate reports.');return}if(confirm('Delete this customer?')){db.customers=db.customers.filter(c=>c.id!==cid);save()}}
function renderInsights(){let cutoff=Date.now()-30*86400000, recent=db.sales.filter(s=>new Date(s.date+'T00:00:00').getTime()>=cutoff),sold={};recent.forEach(s=>s.items.forEach(i=>sold[i.productId]=(sold[i.productId]||0)+i.qty));let low=db.products.filter(p=>p.stock<=p.min),slow=db.products.filter(p=>(sold[p.id]||0)===0&&p.stock>0),top=db.products.slice().sort((a,b)=>(sold[b.id]||0)-(sold[a.id]||0))[0],gross=recent.reduce((a,s)=>a+s.items.reduce((x,i)=>x+(i.price-i.cost)*i.qty,0),0);let cards=[];cards.push({icon:'⚑',title:'Restock priority',text:low.length?`${low.length} product(s) are at or below their minimum stock: ${low.slice(0,4).map(p=>p.name+' ('+p.stock+')').join(', ')}. Review supplier lead times and replenish before they run out.`:'No products are below their minimum-stock alert. Keep monitoring fast-moving items.'});cards.push({icon:'◌',title:'Slow-moving stock',text:slow.length?`${slow.length} stocked product(s) had no recorded sales in the last 30 days: ${slow.slice(0,4).map(p=>p.name).join(', ')}. Consider a small bundle, better shelf placement or a limited promotion; avoid reordering until demand improves.`:'Every in-stock product has at least one recorded sale in the last 30 days.'});cards.push({icon:'↗',title:'Best seller',text:top&&(sold[top.id]||0)>0?`${top.name} is currently your top unit seller with ${sold[top.id]} unit(s) sold in the last 30 days. Check its margin and keep enough stock available.`:'Not enough sales history yet. Record sales regularly to identify your best seller.'});cards.push({icon:'₹',title:'Estimated gross profit',text:`Estimated gross profit from recorded sales in the last 30 days is ${money(gross)}. This is sales price minus product purchase cost; it does not include rent, wages, taxes or other expenses.`});cards.push({icon:'✦',title:'Ways to improve sales',text:'Try grouping complementary products, displaying frequently purchased items near the counter, contacting repeat customers about relevant offers and tracking which promotions lead to actual repeat sales.'});cards.push({icon:'◎',title:'Data quality tip',text:'Enter purchase cost for every product and record every bill on the correct date. Accurate costs and complete sales records make stock and profit insights more useful.'});$('#insightCards').innerHTML=cards.map(c=>`<div class="insight-card"><div class="insight-symbol">${c.icon}</div><div><h4>${c.title}</h4><p>${c.text}</p></div></div>`).join('');$('#movementRows').innerHTML=db.products.length?db.products.map(p=>{let n=sold[p.id]||0,rec=p.stock<=p.min?'Restock soon':n===0?'Review / promote':n>=p.stock?'Watch stock':'Stock looks OK';return`<tr><td><b>${esc(p.name)}</b></td><td>${n}</td><td>${p.stock}</td><td>${rec}</td></tr>`}).join(''):'<tr><td colspan="4" class="empty-state">Add products to see movement analysis.</td></tr>'}
$('#backupBtn').onclick=()=>{let blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='shoppilot-backup-'+today()+'.json';a.click();URL.revokeObjectURL(a.href);toast('Backup downloaded.')};
const SUPPORT_WEBHOOK_URL='https://sagardixit.app.n8n.cloud/webhook/shoppilot-support-v2';
const supportLauncher=$('#supportLauncher'),supportPanel=$('#supportPanel'),supportMessages=$('#supportMessages'),supportForm=$('#supportForm'),supportInput=$('#supportInput'),supportSend=$('#supportSend');
let supportStep='',supportTicket={name:'',email:'',message:''},supportGreeted=false;
function supportMessage(text,actionLabel,action,role='bot'){
  const message=document.createElement('div');message.className='support-message support-'+role;message.textContent=text;
  if(action){const button=document.createElement('button');button.type='button';button.className='support-action';button.textContent=actionLabel;button.onclick=action;message.appendChild(button)}
  supportMessages.appendChild(message);supportMessages.scrollTop=supportMessages.scrollHeight;
}
function supportReply(body){
  if(!body)return '';
  try{let data=JSON.parse(body);if(typeof data==='string')return data;if(Array.isArray(data))data=data[0]||{};if(data.json&&typeof data.json==='object')data=data.json;const reply=data.reply||data.message||data.output||data.text;return typeof reply==='string'?reply:body}
  catch(error){console.warn('Support webhook returned non-JSON text; displaying it as-is.',error);return body}
}
async function sendSupportWebhook(payload){
  if(!SUPPORT_WEBHOOK_URL)throw new Error('Support requests are not connected yet.');
  const response=await fetch(SUPPORT_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error(`Support service returned ${response.status}.`);
  return supportReply((await response.text()).trim());
}
function openSupportChat(){
  supportPanel.hidden=false;supportLauncher.setAttribute('aria-expanded','true');supportInput.focus();
  if(!supportGreeted){supportGreeted=true;supportMessage('Namaste! Sales, inventory, backup aur account sync mein madad kar sakta hoon.');supportMessage('Aapko kis cheez mein help chahiye?', 'Contact support', startSupportTicket)}
}
function startSupportTicket(){
  supportTicket={name:'',email:'',message:''};supportStep='name';supportInput.type='text';supportInput.value='';supportInput.placeholder='Your name';supportInput.focus();
  supportMessage('Sure — what name should we use for your support request?');
}
function answerSupportFaq(text){
  const query=text.toLowerCase();
  if(/what can|features|kya kar sak|kya hota|app me kya|app mein kya|madad|help/.test(query))return 'ShopPilot mein aap:\n1. Daily sales aur bills record kar sakte hain.\n2. Inventory, stock aur low-stock alerts manage kar sakte hain.\n3. Customers aur unki purchase history save kar sakte hain.\n4. Day-end sales reconcile aur JSON backup download kar sakte hain.\n5. Business insights aur sales reports dekh sakte hain.';
  if(/customer|customers|grahak|ग्राहक|कस्टमर/.test(query)){
    const asksVisits=/kon|kaun|who|aaya|aaye|aya|came|visit|visited|कौन|आया|आए|आये/.test(query);
    const asksList=/list|all|sab|saare|naam|name|सूची|सभी|सब|नाम/.test(query);
    if(asksVisits){
      const sales=daySales(today());
      if(!sales.length)return `Customer visits — ${dateFmt(today())}\nNo customer visits or sales are recorded today.\nSaved customers: ${db.customers.length}`;
      const visits=new Map();
      sales.forEach(sale=>{const name=sale.customerName||'Walk-in';visits.set(name,(visits.get(name)||0)+1)});
      const rows=[...visits].map(([name,bills],index)=>`${index+1}. ${name} — ${bills} bill${bills===1?'':'s'}`);
      return `Customer visits — ${dateFmt(today())}\n${rows.join('\n')}\nTotal bills: ${sales.length}\nUnique customer entries: ${visits.size}`;
    }
    if(asksList){
      if(!db.customers.length)return 'Saved customers\nNo customer profiles have been added yet.';
      return `Saved customers (${db.customers.length})\n${db.customers.map((customer,index)=>`${index+1}. ${customer.name}${customer.phone?' — '+customer.phone:''}`).join('\n')}`;
    }
  }
  if(/sale|bill|checkout|बिक्री|बिल|सेल|बेच/.test(query))return 'Sale record karne ke liye Daily sales kholen, products aur quantity add karein, phir Save sale dabayein. Stock apne aap update hoga.';
  if(/stock|inventory|product|माल|स्टॉक|उत्पाद|प्रोडक्ट/.test(query))return 'Inventory section mein products add/edit karein, quantity badlein, aur low-stock alerts dekhein.';
  if(/backup|export|download|बैकअप|डाउनलोड|एक्सपोर्ट/.test(query))return 'Top bar ke download icon par click karke apne shop data ka JSON backup download karein.';
  if(/sync|cloud|account|sign.?in|login|सिंक|खाता|लॉग.?इन/.test(query))return 'Shop data aapke signed-in Google account par sync hota hai. Sync error aaye to changes is device par rehte hain; notification check karke dobara try karein.';
  return '';
}
supportLauncher.onclick=openSupportChat;
$('#supportClose').onclick=()=>{supportPanel.hidden=true;supportLauncher.setAttribute('aria-expanded','false');supportLauncher.focus()};
supportForm.onsubmit=async event=>{
  event.preventDefault();const value=supportInput.value.trim();if(!value)return;
  supportMessage(value,'',null,'user');supportInput.value='';
  if(supportStep==='name'){
    supportTicket.name=value;supportStep='email';supportInput.type='email';supportInput.placeholder='Your email address';supportMessage('What email address can we use to follow up?');return;
  }
  if(supportStep==='email'){
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)){supportMessage('That email address does not look valid. Please enter it again.');return}
    supportTicket.email=value;supportStep='message';supportInput.type='text';supportInput.placeholder='How can we help?';supportMessage('Please describe the issue or question.');return;
  }
  if(supportStep==='message'){
    supportTicket.message=value;supportSend.disabled=true;supportInput.disabled=true;
    try{
      const reply=await sendSupportWebhook({action:'support_ticket',name:supportTicket.name,email:supportTicket.email,message:supportTicket.message,chatInput:supportTicket.message,source:'ShopPilot website',submittedAt:new Date().toISOString()});
      supportMessage(reply||'Your support request was sent. We’ll follow up at '+supportTicket.email+'.');
      supportStep='';supportInput.type='text';supportInput.placeholder='Type a message...';
    }catch(error){
      console.error('Unable to submit support request.',error);
      supportMessage('Sorry, your request could not be sent right now. Please try again later.');
      supportInput.value=supportTicket.message;
    }finally{supportSend.disabled=false;supportInput.disabled=false;supportInput.focus()}
    return;
  }
  const answer=answerSupportFaq(value);
  if(answer)supportMessage(answer,'Contact support',startSupportTicket);
  else{
    supportSend.disabled=true;supportInput.disabled=true;supportMessage('Let me check that for you...');
    try{
      const reply=await sendSupportWebhook({action:'chat_message',message:value,chatInput:value,source:'ShopPilot website',submittedAt:new Date().toISOString()});
      supportMessage(reply||'The n8n workflow received your message but did not return an answer.', 'Contact support', startSupportTicket);
    }catch(error){
      console.error('Unable to get a support chat reply.',error);
      supportMessage('I could not reach the support workflow. Please try again or contact support.', 'Contact support', startSupportTicket);
    }finally{supportSend.disabled=false;supportInput.disabled=false;supportInput.focus()}
  }
};
addSampleIfEmpty();renderAll();$('#saleLines').innerHTML='';addSaleLine();
