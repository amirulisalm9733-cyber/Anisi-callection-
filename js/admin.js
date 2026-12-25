(() => {
const $=s=>document.querySelector(s),sb=window.ANISI?.sb;let user=null,section='dashboard';
$('#loginForm').onsubmit = async e => {
  e.preventDefault();

  if (!sb) {
    $('#loginError').textContent =
      'Supabase connection is not available.';
    return;
  }

  const f = new FormData(e.target);

  try {
    const { data, error } = await sb.auth.signInWithPassword({
      email: f.get('email'),
      password: f.get('password')
    });

    if (error) {
      $('#loginError').textContent = error.message;
      return;
    }

    user = data.user;

    const { data: admin, error: adminError } = await sb
      .from('admins')
      .select('user_id, display_name')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminError) {
      console.error('Admin verification error:', adminError);

      $('#loginError').textContent =
        'Database Error: ' + adminError.message;
      return;
    }

    if (!admin) {
      await sb.auth.signOut();

      $('#loginError').textContent =
        'Admin record not found. Please check admin authorization.';
      return;
    }

    showAdmin();

  } catch (err) {
    console.error('Login error:', err);

    $('#loginError').textContent =
      'Error: ' + (err.message || 'Unknown error');
  }
};
function showAdmin(){const root=$('#adminApp');root.innerHTML=`<div class="admin-layout"><aside class="admin-sidebar"><b>ANISI ADMIN</b><button class="active" data-section="dashboard">Dashboard</button><button data-section="products">Products</button><button data-section="categories">Categories</button><button data-section="orders">Orders</button><button data-section="offers">Offers</button><button data-section="banners">Notices & banners</button><button data-section="books">Book creator</button><button data-section="settings">Store settings</button><button data-section="themes">Website themes</button><button id="logoutBtn">Sign out</button></aside><section class="admin-content" id="adminContent"></section></div>`;root.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{root.querySelectorAll('[data-section]').forEach(x=>x.classList.remove('active'));b.classList.add('active');section=b.dataset.section;renderSection()});$('#logoutBtn').onclick=async()=>{await sb.auth.signOut();location.reload()};renderSection()}
async function get(table){const {data,error}=await sb.from(table).select('*').order('created_at',{ascending:false});if(error)throw error;return data||[]}
function notice(msg){alert(msg)}
async function renderSection(){const c=$('#adminContent');c.innerHTML='<p>Loading…</p>';try{
if(section==='dashboard'){const [p,o]=await Promise.all([get('products'),get('orders')]);c.innerHTML=`<h2>Dashboard</h2><p class="muted">Welcome to Anisi Callection management.</p><div class="admin-stats"><div class="stat">Products<b>${p.length}</b></div><div class="stat">Orders<b>${o.length}</b></div><div class="stat">Pending<b>${o.filter(x=>x.status==='pending').length}</b></div></div><p>Use the menu to manage your store. WhatsApp orders should be confirmed by the seller before fulfilment.</p>`}
if(section==='products'){const [p,cats]=await Promise.all([get('products'),get('categories')]);c.innerHTML=`<h2>Products</h2><form id="productForm" class="admin-form"><input name="id" type="hidden"><label>Product name<input name="name" required></label><label>Bengali name<input name="name_bn"></label><label>Category<select name="category_id">${cats.map(x=>`<option value="${x.id}">${x.name}</option>`).join('')}</select></label><label>Unit<select name="unit"><option>Piece</option><option>Meter</option><option>Kg</option><option>Gram</option><option>Packet</option></select></label><label>Price (₹)<input name="price" type="number" min="0" step=".01" required></label><label>Sale price<input name="sale_price" type="number" min="0" step=".01"></label><label>Stock<input name="stock" type="number" min="0" value="0"></label><label>Discount %<input name="discount_percent" type="number" min="0" max="100"></label><label class="span2">Image URL<input name="image_url" placeholder="Paste a public image URL"></label><label class="span2">Description<textarea name="description"></textarea></label><label><span><input type="checkbox" name="is_featured"> Featured</span></label><label><span><input type="checkbox" name="is_active" checked> Active</span></label><button class="btn primary span2">Save product</button></form><table class="admin-table"><tr><th>Product</th><th>Price</th><th>Actions</th></tr>${p.map(x=>`<tr><td>${x.name}</td><td>₹${x.price}</td><td><button data-edit="${x.id}">Edit</button><button data-del="${x.id}">Delete</button></td></tr>`).join('')}</table>`;$('#productForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),id=f.get('id');const obj={name:f.get('name'),name_bn:f.get('name_bn'),category_id:f.get('category_id'),unit:f.get('unit'),price:Number(f.get('price')),sale_price:Number(f.get('sale_price')||0),stock:Number(f.get('stock')||0),discount_percent:Number(f.get('discount_percent')||0),image_url:f.get('image_url'),description:f.get('description'),is_featured:f.has('is_featured'),is_active:f.h
as('is_active')};const r=id?await sb.from('products').update(obj).eq('id',id):await sb.from('products').insert(obj);if(r.error)return notice(r.error.message);await window.ANISI.refresh();renderSection()};c.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const x=p.find(z=>z.id===b.dataset.edit),f=$('#productForm');Object.entries(x).forEach(([k,v])=>{if(f.elements[k]){if(f.elements[k].type==='checkbox')f.elements[k].checked=!!v;else f.elements[k].value=v??''}});f.scrollIntoView({behavior:'smooth'})});c.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this product?')){const r=await sb.from('products').delete().eq('id',b.dataset.del);if(r.error)notice(r.error.message);renderSection();window.ANISI.refresh()}})}
if(section==='categories'){const cats=await get('categories');c.innerHTML=`<h2>Categories & subcategories</h2><form id="catForm" class="admin-form"><label>Category name<input name="name" required></label><label>Bengali name<input name="name_bn"></label><label>Description<input name="description"></label><label>Parent category<select name="parent_id"><option value="">Main category</option>${cats.map(x=>`<option value="${x.id}">${x.name}</option>`).join('')}</select></label><button class="btn primary span2">Add category</button></form><table class="admin-table"><tr><th>Name</th><th>Parent</th><th>Action</th></tr>${cats.map(x=>`<tr><td>${x.name}</td><td>${x.parent_id||'Main'}</td><td><button data-cdel="${x.id}">Delete</button></td></tr>`).join('')}</table>`;$('#catForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const r=await sb.from('categories').insert({name:f.get('name'),name_bn:f.get('name_bn'),description:f.get('description'),parent_id:f.get('parent_id')||null});if(r.error)notice(r.error.message);renderSection();window.ANISI.refresh()};c.querySelectorAll('[data-cdel]').forEach(b=>b.onclick=async()=>{if(confirm('Delete category?')){const r=await sb.from('categories').delete().eq('id',b.dataset.cdel);if(r.error)notice(r.error.message);renderSection()}})}
if(section==='orders'){const o=await get('orders');c.innerHTML=`<h2>Orders</h2><table class="admin-table"><tr><th>Customer</th><th>Total</th><th>Status</th><th>Update</th></tr>${o.map(x=>`<tr><td>${x.customer_name}<br>${x.phone}</td><td>₹${x.total}</td><td>${x.status}</td><td><select data-status="${x.id}">${['pending','confirmed','processing','shipped','delivered','cancelled'].map(s=>`<option ${s===x.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table>`;c.querySelectorAll('[data-status]').forEach(s=>s.onchange=async()=>{const r=await sb.from('orders').update({status:s.value}).eq('id',s.dataset.status);if(r.error)notice(r.error.message)})}
if(section==='offers'){const o=await get('offers');c.innerHTML=`<h2>Special offers</h2><form id="offerForm" class="admin-form"><label>Title<input name="title" required></label><label>Discount %<input name="discount_percent" type="number"></label><label class="span2">Description<input name="description"></label><label>Expiry date<input name="expires_at" type="date"></label><button class="btn primary span2">Create offer</button></form>${o.map(x=>`<p>${x.title} — ${x.discount_percent||0}% ${x.is_active?'(Active)':'(Inactive)'}</p>`).join('')}`;$('#offerForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const r=await sb.from('offers').insert({title:f.get('title'),discount_percent:Number(f.get('discount_percent')||0),description:f.get('description'),expires_at:f.get('expires_at')||null,is_active:true});if(r.error)notice(r.error.message);renderSection();window.ANISI.refresh()}}
if(section==='banners'){c.innerHTML=`<h2>Notices & banners</h2><form id="noticeForm" class="admin-form"><label class="span2">Announcement text<input name="announcement"></label><label class="span2">About text<textarea name="about_text"></textarea></label><button class="btn primary span2">Save notice</button></form>`;$('#noticeForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const r=await sb.from('site_settings').upsert({id:1,announcement:f.get('announcement'),about_text:f.get('about_text')});if(r.error)notice(r.error.message);else{notice('Saved');window.ANISI.refresh()}}}
if(section==='books'){c.innerHTML=`<h2>Book creator / notepad</h2><p class="muted">Write a manuscript in Markdown. Export to a local .md file. For secure PDF publication, upload the generated PDF to the private book-files bucket and create a book record in Supabase.</p><form id="bookForm" class="admin-form"><label class="span2">Book title<input name="title" required></label><label class="span2">Author<input name="author"></label><label class="span2">Manuscript<textarea name="body" rows="12" placeholder="# Chapter 1&#10;Write your book here..."></textarea></label><button class="btn primary span2">Export manuscript (.md)</button></form>`;$('#bookForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),blob=new Blob([`# ${f.get('title')}\\n\\nBy ${f.get('author')}\\n\\n${f.get('body')}`],{type:'text/markdown'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(f.get('title')||'book')+'.md';a.click();URL.revokeObjectURL(a.href)}}
if(section==='settings'){const {data:s}=await sb.from('site_settings').select('*').limit(1).maybeSingle();c.innerHTML=`<h2>Store settings</h2><form id="settingsForm" class="admin-form"><label>WhatsApp number<input name="whatsapp_number" value="${s?.whatsapp_number||'919883196018'}"></label><label>Email<input name="email" value="${s?.email||''}"></label><label class="span2">Address<input name="address" value="${s?.address||''}"></label><label>Delivery charge (₹)<input name="delivery_charge" type="number" value="${s?.delivery_charge||0}"></label><label>Minimum order (₹)<input name="minimum_order" type="number" value="${s?.minimum_order||0}"></label><label class="span2">Allowed delivery PIN codes (comma separated)<input name="delivery_pincodes" value="${(s?.delivery_pincodes||[]).join(',')}"></label><label class="span2">Return policy<textarea name="return_policy">${s?.return_policy||''}</textarea></label><label class="span2">Privacy policy<textarea name="privacy_policy">${s?.privacy_policy||''}</textarea></label><label class="span2">Terms<textarea name="terms">${s?.terms||''}</textarea></label><button class="btn primary span2">Save settings</button></form>`;$('#settingsForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),obj={id:1,whatsapp_number:f.get('whatsapp_number'),email:f.get('email'),address:f.get('address'),delivery_charge:Number(f.get('delivery_charge')||0),minimum_order:Number(f.get('minimum_order')||0),delivery_pincodes:f.get('delivery_pincodes').split(',').map(x=>x.trim()).filter(Boolean),return_policy:f.get('return_policy'),privacy_policy:f.get('privacy_policy'),terms:f.get('terms')};const r=await sb.from('site_settings').upsert(obj);if(r.error)notice(r.error.message);else{notice('Settings saved');window.ANISI.refresh()}}}
if(section==='themes'){c.innerHTML=`<h2>Website themes</h2><p>Select a theme for the storefront. Saved as the store-wide theme.</p><div class="theme-options">${[['emerald','Emerald Green + Gold'],['midnight','Midnight Blue'],['royal','Royal Plum'],['sand','Warm Sand'],['minimal','Minimal Sage']].map(([v,n])=>`<button class="theme-swatch" data-theme="${v}">${n}</button>`).join('')}</div>`;c.querySelectorAll('[data-theme]').forEach(b=>b.onclick=async()=>{document.body.dataset.theme=b.dataset.theme;const r=await sb.from('site_settings').upsert({id:1,theme:b.dataset.theme});if(r.error)notice(r.error.message);else notice('Theme saved')})}
}catch(e){c.innerHTML=`<p class="error">${e.message||e}</p>`}}
})();