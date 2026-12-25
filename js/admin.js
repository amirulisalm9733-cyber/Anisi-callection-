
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

          <button data-section="books">
            Book creator
          </button>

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

            <label class="span2">
              Image URL
              <input
                name="image_url"
                placeholder="Paste a public image URL"
              >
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
            image_url: f.get('image_url'),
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

        c.innerHTML = `
          <h2>Special offers</h2>

          <form id="offerForm" class="admin-form">

            <label>
              Title
              <input name="title" required>
            </label>

            <label>
              Discount %
              <input name="discount_percent" type="number">
            </label>

            <label class="span2">
              Description
              <input name="description">
            </label>

            <label>
              Expiry date
              <input name="expires_at" type="date">
            </label>

            <button class="btn primary span2">
              Create offer
            </button>

          </form>

          ${offers.map(x => `
            <p>
              ${x.title} —
              ${x.discount_percent || 0}%
              ${x.is_active ? '(Active)' : '(Inactive)'}
            </p>
          `).join('')}
        `;

        $('#offerForm').onsubmit = async (e) => {

          e.preventDefault();

          const f = new FormData(e.target);

          const r = await sb.from('offers').insert({
            title: f.get('title'),
            discount_percent: Number(
              f.get('discount_percent') || 0
            ),
            description: f.get('description'),
            expires_at: f.get('expires_at') || null,
            is_active: true
          });

          if (r.error) {
            return notice(r.error.message);
          }

          await window.ANISI.refresh();
          renderSection();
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


      
      // BOOK CREATOR
      if (section === 'books') {

        c.innerHTML = `
          <h2>Book creator / notepad</h2>

          <p class="muted">
            Write your manuscript and export it
            as a Markdown file.
          </p>

          <form id="bookForm" class="admin-form">

            <label class="span2">
              Book title
              <input name="title" required>
            </label>

            <label class="span2">
              Author
              <input name="author">
            </label>

            <label class="span2">
              Manuscript
              <textarea
                name="body"
                rows="12"
                placeholder="# Chapter 1
Write your book here..."
              ></textarea>
            </label>

            <button class="btn primary span2">
              Export manuscript (.md)
            </button>

          </form>
        `;

        $('#bookForm').onsubmit = (e) => {
          e.preventDefault();

          const f = new FormData(e.target);

          const content =
            `# ${f.get('title')}\n\n` +
            `By ${f.get('author')}\n\n` +
            `${f.get('body')}`;

          const blob = new Blob(
            [content],
            { type: 'text/markdown' }
          );

          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');

          a.href = url;
          a.download =
            (f.get('title') || 'book') + '.md';

          a.click();

          setTimeout(() => {
            URL.revokeObjectURL(url);
          }, 1000);
        };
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
