
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const sb = window.ANISI?.sb;

  let user = null;
  let section = 'dashboard';

  // ==============================
  // ADMIN LOGIN
  // ==============================

  const loginForm = $('#loginForm');

  if (!loginForm) {
    console.error('Admin login form not found.');
    return;
  }

  loginForm.onsubmit = async (e) => {
    e.preventDefault();

    const errorBox = $('#loginError');

    if (!sb) {
      errorBox.textContent =
        'Supabase connection is not available.';
      return;
    }

    const f = new FormData(loginForm);

    errorBox.textContent = 'Checking login...';

    try {
      const { data, error } =
        await sb.auth.signInWithPassword({
          email: f.get('email'),
          password: f.get('password')
        });

      if (error) {
        errorBox.textContent = error.message;
        return;
      }

      user = data.user;

      if (!user) {
        errorBox.textContent =
          'User authentication failed.';
        return;
      }

      // Verify admin from public.admins table
      const {
        data: admin,
        error: adminError
      } = await sb
        .from('admins')
        .select('user_id, display_name')
        .eq('user_id', user.id)
        .maybeSingle();

      if (adminError) {
        console.error(
          'Admin verification error:',
          adminError
        );

        errorBox.textContent =
          'Database Error: ' + adminError.message;

        return;
      }

      if (!admin) {
        await sb.auth.signOut();

        errorBox.textContent =
          'Admin record not found. Please check admin authorization.';

        return;
      }

      errorBox.textContent = '';

      showAdmin();

    } catch (err) {
      console.error('Login error:', err);

      errorBox.textContent =
        'Error: ' + (err.message || 'Unknown error');
    }
  };


  // ==============================
  // ADMIN DASHBOARD
  // ==============================

  function showAdmin() {
    const root = $('#adminApp');

    if (!root) {
      console.error('Admin app container not found.');
      return;
    }

    root.innerHTML = `
      <div class="admin-layout">

        <aside class="admin-sidebar">

          <b>ANISI ADMIN</b>

          <button class="active" data-section="dashboard">
            Dashboard
          </button>

          <button data-section="products">
            Products
          </button>

          <button data-section="categories">
            Categories
          </button>

          <button data-section="orders">
            Orders
          </button>

          <button data-section="offers">
            Offers
          </button>

          <button data-section="banners">
            Notices & banners
          </button>

          <button data-section="reviews">Reviews</button>
          <button data-section="books">Books Store</button>
          <button data-section="creator">Book Creator</button>
          <button data-section="editor">Website Editor</button>

          <button data-section="settings">
            Store settings
          </button>

          <button data-section="themes">
            Website themes
          </button>

          <button id="logoutBtn">
            Sign out
          </button>

        </aside>

        <section
          class="admin-content"
          id="adminContent">
        </section>

      </div>
    `;

    root.querySelectorAll('[data-section]')
      .forEach((button) => {

        button.onclick = () => {

          root.querySelectorAll('[data-section]')
            .forEach((b) => b.classList.remove('active'));

          button.classList.add('active');

          section = button.dataset.section;

          renderSection();
        };
      });

    $('#logoutBtn').onclick = async () => {
      await sb.auth.signOut();
      location.reload();
    };

    renderSection();
  }


  // ==============================
  // DATABASE HELPERS
  // ==============================

  async function get(table) {

    const { data, error } = await sb
      .from(table)
      .select('*')
      .order('created_at', {
        ascending: false
      });

    if (error) throw error;

    return data || [];
  }

  function notice(message) {
    alert(message);
  }


  // ==============================
  // SECTION RENDERER
  // ==============================

  async function renderSection() {

    const c = $('#adminContent');

    if (!c) return;

    c.innerHTML = '<p>Loading...</p>';

    try {

      // DASHBOARD
      if (section === 'dashboard') {

        const [products, orders] = await Promise.all([
          get('products'),
          get('orders')
        ]);

        c.innerHTML = `
          <h2>Dashboard</h2>

          <p class="muted">
            Welcome to Anisi Callection management.
          </p>

          <div class="admin-stats">

            <div class="stat">
              Products
              <b>${products.length}</b>
            </div>

            <div class="stat">
              Orders
              <b>${orders.length}</b>
            </div>

            <div class="stat">
              Pending
              <b>${orders.filter(x =>
                x.status === 'pending'
              ).length}</b>
            </div>

          </div>

          <p>
            Use the menu to manage your store.
            WhatsApp orders should be confirmed
            by the seller before fulfilment.
          </p>
        `;
      }


      // PRODUCTS
      if (section === 'products') {

        const [products, cats] = await Promise.all([
          get('products'),
          get('categories')
        ]);

        c.innerHTML = `
          <h2>Products</h2>

          <form id="productForm" class="admin-form">

            <input name="id" type="hidden">

            <label>
              Product name
              <input name="name" required>
            </label>

            <label>
              Bengali name
              <input name="name_bn">
            </label>

            <label>
              Category
              <select name="category_id">
                ${cats.map(x => `
                  <option value="${x.id}">
                    ${x.name}
                  </option>
                `).join('')}
              </select>
            </label>

            <label>
              Unit
              <select name="unit">
                <option>Piece</option>
                <option>Meter</option>
                <option>Kg</option>
                <option>Gram</option>
                <option>Packet</option>
              </select>
            </label>

            <label>
              Price (₹)
              <input
                name="price"
                type="number"
                min="0"
                step=".01"
                required
              >
            </label>

            <label>
              Sale price
              <input
                name="sale_price"
                type="number"
                min="0"
                step=".01"
              >
            </label>

            <label>
              Stock
              <input
                name="stock"
                type="number"
                min="0"
                value="0"
              >
            </label>

            <label>
              Discount %
              <input
                name="discount_percent"
                type="number"
                min="0"
                max="100"
              >
            </label>

            <label class="span2">Product photos (select multiple to add)
              <input name="photos" type="file" accept="image/*" multiple>
              <input name="image_url" type="hidden">
              <input name="images" type="hidden">
              <small id="photoPreview"></small>
            </label>
            <label class="span2">Variants (JSON: array of objects with label, price, stock)
              <textarea name="variant_json" placeholder='[{"label":"M / Blue","price":500,"stock":10}]'></textarea>
            </label>
            <label class="span2">Product details (JSON: author, publisher, ingredients, expiry etc.)
              <textarea name="metadata_json" placeholder='{"author":""}'></textarea>
            </label>

            <label class="span2">
              Description
              <textarea name="description"></textarea>
            </label>

            <label>
              <span>
                <input
                  type="checkbox"
                  name="is_featured"
                >
                Featured
              </span>
            </label>

            <label>
              <span>
                <input
                  type="checkbox"
                  name="is_active"
                  checked
                >
                Active
              </span>
            </label>

            <button class="btn primary span2">
              Save product
            </button>

          </form>

          <table class="admin-table">

            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Actions</th>
            </tr>

            ${products.map(x => `
              <tr>
                <td>${x.name}</td>
                <td>₹${x.price}</td>
                <td>
                  <button data-edit="${x.id}">
                    Edit
                  </button>

                  <button data-del="${x.id}">
                    Delete
                  </button>
                </td>
              </tr>
            `).join('')}

          </table>
        `;

        $('#productForm').onsubmit = async (e) => {

          e.preventDefault();

          const f = new FormData(e.target);
          const id = f.get('id');

          let variantList, metadata;
          try {
            variantList = JSON.parse(f.get('variant_json') || '[]');
            metadata = JSON.parse(f.get('metadata_json') || '{}');
            if (!Array.isArray(variantList) || !metadata || Array.isArray(metadata) || typeof metadata !== 'object') throw Error();
          } catch { return notice('Invalid variants or product details JSON.'); }
          const photos = JSON.parse(f.get('images') || '[]');
          const submit = e.target.querySelector('button'); submit.disabled = true;
          try {
            for (const file of e.target.elements.photos.files) {
              const path = crypto.randomUUID() + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
              const upload = await sb.storage.from('product-images').upload(path,file);
              if (upload.error) throw upload.error;
              photos.push(sb.storage.from('product-images').getPublicUrl(path).data.publicUrl);
            }
          } catch (err) { submit.disabled = false; return notice(err.message); }
          submit.disabled = false;
          const obj = {
            name: f.get('name'),
            name_bn: f.get('name_bn'),
            category_id: f.get('category_id') || null,
            unit: f.get('unit'),
            price: Number(f.get('price')),
            sale_price: Number(f.get('sale_price') || 0),
            stock: Number(f.get('stock') || 0),
            discount_percent: Number(
              f.get('discount_percent') || 0
            ),
            image_url: photos[0] || f.get('image_url') || null,
            images: photos, variants: {options: variantList}, metadata,
            description: f.get('description'),
            is_featured: f.has('is_featured'),
            is_active: f.has('is_active')
          };

          const r = id
            ? await sb.from('products')
                .update(obj).eq('id', id)
            : await sb.from('products')
                .insert(obj);

          if (r.error) {
            return notice(r.error.message);
          }

          await window.ANISI.refresh();
          renderSection();
        };

        c.querySelectorAll('[data-edit]')
          .forEach(button => {

            button.onclick = () => {

              const x = products.find(
                z => z.id === button.dataset.edit
              );

              const form = $('#productForm');

              Object.entries(x).forEach(([key, value]) => {

                if (form.elements[key]) {

                  if (
                    form.elements[key].type === 'checkbox'
                  ) {
                    form.elements[key].checked = !!value;
                  } else {
                    form.elements[key].value = value ?? '';
                  }
                }
              });

              form.elements.images.value = JSON.stringify(x.images || (x.image_url ? [x.image_url] : []));
              form.elements.variant_json.value = JSON.stringify(x.variants?.options || [],null,2);
              form.elements.metadata_json.value = JSON.stringify(x.metadata || {},null,2);
              $('#photoPreview').textContent = (x.images || []).length + ' saved photos';
              form.scrollIntoView({
                behavior: 'smooth'
              });
            };
          });

        c.querySelectorAll('[data-del]')
          .forEach(button => {

            button.onclick = async () => {

              if (!confirm('Delete this product?')) return;

              const r = await sb
                .from('products')
                .delete()
                .eq('id', button.dataset.del);

              if (r.error) {
                return notice(r.error.message);
              }

              await window.ANISI.refresh();
              renderSection();
            };
          });
      }


      // CATEGORIES
      if (section === 'categories') {

        const cats = await get('categories');

        c.innerHTML = `
          <h2>Categories & subcategories</h2>

          <form id="catForm" class="admin-form">

            <label>
              Category name
              <input name="name" required>
            </label>

            <label>
              Bengali name
              <input name="name_bn">
            </label>

            <label>
              Description
              <input name="description">
            </label>

            <label>
              Parent category
              <select name="parent_id">
                <option value="">Main category</option>

                ${cats.map(x => `
                  <option value="${x.id}">
                    ${x.name}
                  </option>
                `).join('')}

              </select>
            </label>

            <button class="btn primary span2">
              Add category
            </button>

          </form>

          <table class="admin-table">

            <tr>
              <th>Name</th>
              <th>Parent</th>
              <th>Action</th>
            </tr>

            ${cats.map(x => `
              <tr>
                <td>${x.name}</td>
                <td>${x.parent_id || 'Main'}</td>
                <td>
                  <button data-cdel="${x.id}">
                    Delete
                  </button>
                </td>
              </tr>
            `).join('')}

          </table>
        `;

        $('#catForm').onsubmit = async (e) => {

          e.preventDefault();

          const f = new FormData(e.target);

          const r = await sb.from('categories').insert({
            name: f.get('name'),
            name_bn: f.get('name_bn'),
            description: f.get('description'),
            parent_id: f.get('parent_id') || null
          });

          if (r.error) {
            return notice(r.error.message);
          }

          await window.ANISI.refresh();
          renderSection();
        };

        c.querySelectorAll('[data-cdel]')
          .forEach(button => {

            button.onclick = async () => {

              if (!confirm('Delete category?')) return;

              const r = await sb
                .from('categories')
                .delete()
                .eq('id', button.dataset.cdel);

              if (r.error) {
                return notice(r.error.message);
              }

              renderSection();
            };
          });
      }


      // ORDERS
      if (section === 'orders') {

        const orders = await get('orders');

        c.innerHTML = `
          <h2>Orders</h2>

          <table class="admin-table">

            <tr>
              <th>Customer</th>
              <th>Total</th>
              <th>Status</th>
              <th>Update</th>
            </tr>

            ${orders.map(x => `
              <tr>
                <td>
                  ${x.customer_name}
                  <br>
                  ${x.phone}
                </td>

                <td>₹${x.total}</td>

                <td>${x.status}</td>

                <td>
                  <select data-status="${x.id}">

                    ${[
                      'pending',
                      'confirmed',
                      'processing',
                      'shipped',
                      'delivered',
                      'cancelled'
                    ].map(s => `
                      <option
                        value="${s}"
                        ${s === x.status ? 'selected' : ''}
                      >
                        ${s}
                      </option>
                    `).join('')}

                  </select>
                </td>
              </tr>
            `).join('')}

          </table>
        `;

        c.querySelectorAll('[data-status]')
          .forEach(select => {

            select.onchange = async () => {

              const r = await sb
                .from('orders')
                .update({
                  status: select.value
                })
                .eq('id', select.dataset.status);

              if (r.error) {
                notice(r.error.message);
              }
            };
          });
      }


      // OFFERS
      if (section === 'offers') {
        const offers = await get('offers');
        c.innerHTML = `<h2>Special offers</h2><form id="offerForm" class="admin-form">
          <input type="hidden" name="id"><label>Title<input name="title" required></label>
          <label>Discount %<input name="discount_percent" type="number" min="0" max="100"></label>
          <label>Description<input name="description"></label><label>Expiry date<input name="expires_at" type="date"></label>
          <label><input type="checkbox" name="is_active" checked> Active</label>
          <button class="btn primary span2">Save offer</button></form><div id="offerRows"></div>`;
        const form = $('#offerForm'), rows = $('#offerRows');
        offers.forEach(x => {
          const row = document.createElement('p');
          const label = document.createElement('span'); label.textContent = x.title+' — '+(x.discount_percent||0)+'% ';
          const edit = document.createElement('button'); edit.textContent='Edit';
          const del = document.createElement('button'); del.textContent='Delete';
          edit.onclick=()=>{form.elements.id.value=x.id; form.elements.title.value=x.title; form.elements.description.value=x.description||''; form.elements.discount_percent.value=x.discount_percent||0; form.elements.expires_at.value=(x.expires_at||'').slice(0,10); form.elements.is_active.checked=x.is_active; form.scrollIntoView();};
          del.onclick=async()=>{if(!confirm('Delete offer?'))return; const r=await sb.from('offers').delete().eq('id',x.id); if(r.error)return notice(r.error.message); await window.ANISI.refresh(); renderSection();};
          row.append(label,edit,del); rows.append(row);
        });
        form.onsubmit=async e=>{e.preventDefault(); const f=new FormData(form), id=f.get('id');
          const obj={title:f.get('title'),description:f.get('description'),discount_percent:Number(f.get('discount_percent')||0),expires_at:f.get('expires_at')||null,is_active:f.has('is_active')};
          const r=id?await sb.from('offers').update(obj).eq('id',id):await sb.from('offers').insert(obj);
          if(r.error)return notice(r.error.message); await window.ANISI.refresh(); renderSection();
        };
      }

      // NOTICES AND BANNERS
      if (section === 'banners') {

        c.innerHTML = `
          <h2>Notices & banners</h2>

          <form id="noticeForm" class="admin-form">

            <label class="span2">
              Announcement text
              <input name="announcement">
            </label>

            <label class="span2">
              About text
              <textarea name="about_text"></textarea>
            </label>

            <button class="btn primary span2">
              Save notice
            </button>

          </form>
        `;

        $('#noticeForm').onsubmit = async (e) => {

          e.preventDefault();

          const f = new FormData(e.target);

          const r = await sb
            .from('site_settings')
            .upsert({
              id: 1,
              announcement: f.get('announcement'),
              about_text: f.get('about_text')
            });

          if (r.error) {
            return notice(r.error.message);
          }

          notice('Saved');
          await window.ANISI.refresh();
        };
      }


      
      if (section === 'reviews') {
        const reviews=await get('reviews'); c.innerHTML='<h2>Review moderation</h2><div id="reviewRows"></div>';
        const rows=$('#reviewRows');
        reviews.forEach(x=>{const row=document.createElement('p'); const label=document.createElement('span'); label.textContent=(x.customer_name||'Guest')+' · '+x.rating+'/5 · '+(x.review_text||'')+' '; row.append(label);
          for(const [name,approved] of [['Approve',true],['Reject',false]]){const b=document.createElement('button');b.textContent=name;b.onclick=async()=>{const r=await sb.from('reviews').update({is_approved:approved}).eq('id',x.id);if(r.error)return notice(r.error.message);renderSection()};row.append(b)}rows.append(row);
        });
      }

      // BOOKS: catalog records
      if (section === 'books') {
        const books = await get('books');
        const products = await get('products');
        const h = s => String(s ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
        c.innerHTML = `<h2>Books & PDF</h2>
          <p>Book records are linked to products. PDF files are stored separately.</p>
          <form id="bookRecord" class="admin-form">
          <input type="hidden" name="id">
          <label>Book product<select name="product_id" required><option value="">Select product</option>${products.map(p=>`<option value="${h(p.id)}">${h(p.name)}</option>`).join('')}</select></label>
          <label>Author<input name="author"></label><label>Publisher<input name="publisher"></label>
          <label>Edition<input name="edition"></label><label>Language<input name="language"></label>
          <label>PDF price<input name="pdf_price" type="number" min="0" step=".01" required></label>
          <label>Printed book price<input name="original_price" type="number" min="0" step=".01" required></label>
          <label>Cover image<input name="cover" type="file" accept="image/*"></label>
          <label>PDF file<input name="pdf" type="file" accept="application/pdf,.pdf"></label>
          <label class="check"><input name="pdf_enabled" type="checkbox"> Allow PDF download</label>
          <button class="btn primary">Save book record</button><button type="button" id="bookReset">New record</button></form>
          <h3>Book records</h3>${books.map(b=>`<p>${h(products.find(p=>p.id===b.product_id)?.name||'Book')} · ${h(b.author)} <button data-book-edit="${h(b.id)}">Edit</button> <button data-book-del="${h(b.id)}">Delete record</button></p>`).join('')||'<p>No records yet.</p>'}
          `;
        const rec = $('#bookRecord');
        let coverUrl = '', pdfPath = '', illustration = '';
        const upload = async (bucket,file) => {
          const path = crypto.randomUUID() + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
          const r = await sb.storage.from(bucket).upload(path,file); if(r.error) throw r.error; return path;
        };
        rec.onsubmit = async e => {
          e.preventDefault(); const f = new FormData(rec); const btn=rec.querySelector('button'); btn.disabled=true;
          try {
            const cover=rec.elements.cover.files[0], pdf=rec.elements.pdf.files[0];
            if(cover){const path=await upload('product-images',cover);coverUrl=sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;}
            if(pdf) pdfPath=await upload('book-files',pdf);
            const obj={product_id:f.get('product_id'),author:f.get('author'),publisher:f.get('publisher'),edition:f.get('edition'),language:f.get('language'),pdf_price:Number(f.get('pdf_price')),original_price:Number(f.get('original_price')),pdf_enabled:f.has('pdf_enabled'),cover_url:coverUrl||null,pdf_storage_path:pdfPath||null};
            const id=f.get('id');const r=id?await sb.from('books').update(obj).eq('id',id):await sb.from('books').insert(obj);if(r.error)throw r.error;
            notice('Book record saved.');renderSection();
          }catch(err){notice(err.message)}finally{btn.disabled=false;}
        };
        $('#bookReset').onclick=()=>{rec.reset();rec.elements.id.value='';coverUrl='';pdfPath='';};
        c.querySelectorAll('[data-book-edit]').forEach(b=>b.onclick=()=>{
          const x=books.find(v=>v.id===b.dataset.bookEdit);rec.reset();
          for(const k of ['id','product_id','author','publisher','edition','language','pdf_price','original_price']) rec.elements[k].value=x[k]??'';
          rec.elements.pdf_enabled.checked=!!x.pdf_enabled;coverUrl=x.cover_url||'';pdfPath=x.pdf_storage_path||'';rec.scrollIntoView();
        });
        c.querySelectorAll('[data-book-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this book record?'))return;const r=await sb.from('books').delete().eq('id',b.dataset.bookDel);if(r.error)return notice(r.error.message);renderSection();});
      }

      if (section === 'creator') {
        const drafts = await get('book_manuscripts');
        const h = s => String(s ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
        c.innerHTML = `<p>Write chapters using one line per paragraph. Use # for a heading and **bold** for bold text. Export via the print dialog → Save as PDF.</p>
          <form id="bookForm" class="admin-form"><input type="hidden" name="id">
          <label>Title<input name="title" required></label><label>Author<input name="author"></label><label>Category (write your own)<input name="category" placeholder="e.g. Islamic, Story, Education"></label>
          <label class="span2">Manuscript<textarea name="body" rows="14" placeholder="# Chapter 1&#10;Your text here"></textarea></label>
          <label class="span2">Upload PDF file<input name="pdf" type="file" accept="application/pdf,.pdf"></label>
          <label><input name="download_enabled" type="checkbox" checked> Allow PDF download</label><label><input name="publish" type="checkbox"> Publish to PDF Books Library</label>
          <label class="span2">Optional illustration<input name="illustration" type="file" accept="image/*"></label>
          <button class="btn primary">Save draft</button><button type="button" id="printBook">Print / Save PDF</button><button type="button" id="newDraft">New draft</button></form>
          <h3>Saved drafts</h3>${drafts.map(d=>`<p>${h(d.title)} · ${h(d.category||'Uncategorized')} · ${h(d.status||'draft')} <button data-draft="${h(d.id)}">Open</button> <button data-draft-del="${h(d.id)}">Delete</button></p>`).join('')||'<p>No drafts yet.</p>'}`;
        const form = $('#bookForm');
        let illustration = '', pdfPath = '';
        const upload = async (bucket,file) => {
          const path=crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
          const r=await sb.storage.from(bucket).upload(path,file); if(r.error) throw r.error; return path;
        };
                const readBody=()=>({body:form.elements.body.value,illustration,pdfPath});
        form.onsubmit=async e=>{e.preventDefault();try{
          const f=new FormData(form), file=form.elements.illustration.files[0];
          const pdf=form.elements.pdf.files[0]; if(pdf) pdfPath=await upload('book-files',pdf);
          if(file){const path=await upload('product-images',file);illustration=sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;}
          const obj={title:f.get('title'),author:f.get('author'),category:f.get('category'),content:JSON.stringify(readBody()),pdf_storage_path:pdfPath||null,download_enabled:f.has('download_enabled'),status:f.has('publish')?'published':'draft',updated_at:new Date().toISOString()};
          const id=f.get('id');const r=id?await sb.from('book_manuscripts').update(obj).eq('id',id):await sb.from('book_manuscripts').insert(obj);if(r.error)throw r.error;notice('Draft saved');renderSection();
        }catch(err){notice(err.message)}};
        $('#newDraft').onclick=()=>{form.reset();form.elements.id.value='';illustration='';pdfPath='';};
        c.querySelectorAll('[data-draft]').forEach(b=>b.onclick=()=>{
          const d=drafts.find(x=>x.id===b.dataset.draft);let content;try{content=JSON.parse(d.content)}catch{content={body:d.content}}
          if(!content||typeof content!=='object')content={body:d.content};
          form.elements.id.value=d.id;form.elements.title.value=d.title;form.elements.author.value=d.author||'';form.elements.category.value=d.category||'';form.elements.body.value=content.body||'';form.elements.download_enabled.checked=d.download_enabled!==false;form.elements.publish.checked=d.status==='published';illustration=content.illustration||'';pdfPath=d.pdf_storage_path||content.pdfPath||'';form.scrollIntoView();
        });
        c.querySelectorAll('[data-draft-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete draft?'))return;const r=await sb.from('book_manuscripts').delete().eq('id',b.dataset.draftDel);if(r.error)return notice(r.error.message);renderSection();});
        $('#printBook').onclick=()=>{
          const title=form.elements.title.value,author=form.elements.author.value,body=form.elements.body.value;
          if(!title.trim()){notice('Enter a title first.');return;}
          const win=window.open('','_blank');if(!win)return notice('Allow the print window to open.');
          const file=form.elements.illustration.files[0];const src=file?URL.createObjectURL(file):illustration;
          const lines=body.split('\n').map(line=>{const m=line.match(/^(#{1,3})\s+(.*)$/);if(m)return `<h${m[1].length+1}>${h(m[2])}</h${m[1].length+1}>`;return `<p>${h(line).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')||'&nbsp;'}</p>`}).join('');
          win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${h(title)}</title><style>@page{size:A5;margin:18mm}body{font:16px/1.6 Georgia,serif;color:#222}h1{text-align:center;margin-top:20%}h2{break-before:page}img{max-width:100%;max-height:70vh}p{overflow-wrap:anywhere}</style></head><body><h1>${h(title)}</h1><p style="text-align:center">${h(author)}</p>${src?`<img src="${h(src)}">`:''}${lines}</body></html>`);
          win.document.close();win.onload=()=>{win.focus();win.print();};
        };
      }

      if (section === 'editor') {
        const {data:site,error}=await sb.from('site_settings').select('*').eq('id',1).maybeSingle();
        if(error) throw error;
        const v=site||{};
        const h=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
        c.innerHTML=`<h2>Website Editor</h2><p>Change the storefront branding and homepage content.</p>
          <form id="editorForm" class="admin-form">
          <label>Store name<input name="brand_name" value="${h(v.brand_name||'Anisi Callection')}"></label>
          <label>Brand tagline<input name="brand_tagline" value="${h(v.brand_tagline||'SHOP WITH CARE')}"></label>
          <label>Logo image URL<input name="logo_url" value="${h(v.logo_url)}"></label>
          <label>Upload logo<input name="logo_file" type="file" accept="image/*"></label>
          <label>Hero banner image URL<input name="banner_url" value="${h(v.banner_url)}"></label>
          <label>Upload banner<input name="banner_file" type="file" accept="image/*"></label>
          <label>Hero heading<input name="hero_title" value="${h(v.hero_title||'Thoughtful choices. Beautiful living.')}"></label>
          <label>Hero eyebrow<input name="hero_eyebrow" value="${h(v.hero_eyebrow||'WELCOME TO ANISI CALLECTION')}"></label>
          <label class="span2">Hero description<textarea name="hero_text">${h(v.hero_text||'Explore books, clothing and carefully selected foods in one place.')}</textarea></label>
          <label class="span2">About text<textarea name="about_text">${h(v.about_text)}</textarea></label>
          <label class="span2">Announcement<input name="announcement" value="${h(v.announcement)}"></label>
          <button class="btn primary span2">Save website content</button></form>`;
        const form=$('#editorForm');
        form.onsubmit=async e=>{e.preventDefault();try{
          const f=new FormData(form),obj={id:1};
          for(const k of ['brand_name','brand_tagline','logo_url','banner_url','hero_title','hero_eyebrow','hero_text','about_text','announcement']) obj[k]=f.get(k);
          for(const [fileKey,urlKey] of [['logo_file','logo_url'],['banner_file','banner_url']]){
            const file=form.elements[fileKey].files[0];if(!file)continue;
            const path=crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
            const r=await sb.storage.from('product-images').upload(path,file);if(r.error)throw r.error;
            obj[urlKey]=sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
          }
          const r=await sb.from('site_settings').upsert(obj);if(r.error)throw r.error;
          await window.ANISI.refresh();notice('Website content saved');
        }catch(err){notice(err.message)}};
      }

      // STORE SETTINGS
      if (section === 'settings') {

        const { data: s, error } = await sb
          .from('site_settings')
          .select('*')
          .limit(1)
          .maybeSingle();

        if (error) throw error;

        c.innerHTML = `
          <h2>Store settings</h2>

          <form id="settingsForm" class="admin-form">

            <label>
              WhatsApp number
              <input
                name="whatsapp_number"
                value="${s?.whatsapp_number || '919883196018'}"
              >
            </label>

            <label>
              Email
              <input
                name="email"
                value="${s?.email || ''}"
              >
            </label>

            <label class="span2">
              Address
              <input
                name="address"
                value="${s?.address || ''}"
              >
            </label>

            <label>
              Delivery charge (₹)
              <input
                name="delivery_charge"
                type="number"
                value="${s?.delivery_charge || 0}"
              >
            </label>

            <label>
              Minimum order (₹)
              <input
                name="minimum_order"
                type="number"
                value="${s?.minimum_order || 0}"
              >
            </label>

            <label class="span2">
              Allowed delivery PIN codes
              <input
                name="delivery_pincodes"
                value="${(s?.delivery_pincodes || []).join(',')}"
              >
            </label>

            <label class="span2">
              Return policy
              <textarea name="return_policy">${s?.return_policy || ''}</textarea>
            </label>

            <label class="span2">
              Privacy policy
              <textarea name="privacy_policy">${s?.privacy_policy || ''}</textarea>
            </label>

            <label class="span2">
              Terms
              <textarea name="terms">${s?.terms || ''}</textarea>
            </label>

            <button class="btn primary span2">
              Save settings
            </button>

          </form>
        `;

        $('#settingsForm').onsubmit = async (e) => {
          e.preventDefault();

          const f = new FormData(e.target);

          const obj = {
            id: 1,
            whatsapp_number: f.get('whatsapp_number'),
            email: f.get('email'),
            address: f.get('address'),
            delivery_charge: Number(
              f.get('delivery_charge') || 0
            ),
            minimum_order: Number(
              f.get('minimum_order') || 0
            ),
            delivery_pincodes: f
              .get('delivery_pincodes')
              .split(',')
              .map(x => x.trim())
              .filter(Boolean),
            return_policy: f.get('return_policy'),
            privacy_policy: f.get('privacy_policy'),
            terms: f.get('terms')
          };

          const r = await sb
            .from('site_settings')
            .upsert(obj);

          if (r.error) {
            return notice(r.error.message);
          }

          notice('Settings saved');
          await window.ANISI.refresh();
        };
      }


      // WEBSITE THEMES
      if (section === 'themes') {

        const themes = [
          ['emerald', 'Emerald Green + Gold'],
          ['midnight', 'Midnight Blue'],
          ['royal', 'Royal Plum'],
          ['sand', 'Warm Sand'],
          ['minimal', 'Minimal Sage']
        ];

        c.innerHTML = `
          <h2>Website themes</h2>

          <p>
            Select a theme for the storefront.
            Saved as the store-wide theme.
          </p>

          <div class="theme-options">
            ${themes.map(([value, name]) => `
              <button
                class="theme-swatch"
                data-theme="${value}"
              >
                ${name}
              </button>
            `).join('')}
          </div>
        `;

        c.querySelectorAll('[data-theme]')
          .forEach(button => {

            button.onclick = async () => {

              document.body.dataset.theme =
                button.dataset.theme;

              const r = await sb
                .from('site_settings')
                .upsert({
                  id: 1,
                  theme: button.dataset.theme
                });

              if (r.error) {
                return notice(r.error.message);
              }

              notice('Theme saved');
            };
          });
      }

    } catch (e) {

      console.error('Admin section error:', e);

      c.innerHTML = `
        <p class="error">
          ${e.message || e}
        </p>
      `;
    }
  }

})();
