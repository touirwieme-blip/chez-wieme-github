(() => {
  const STORAGE_KEYS = {
    cart: 'cw_cart_v1',
    users: 'cw_users_v1',
    session: 'cw_session_v1',
    pendingVerify: 'cw_pending_verify_v1',
    orders: 'cw_orders_v1'
  };

  const WHATSAPP_NUMBER = '21653011697';
  const FREE_DELIVERY_THRESHOLD = 35;
  const DELIVERY_FEE = 3;

  const CATALOG = [
    {
      id: 'couscous-poulet',
      name: 'Couscous poulet & légumes',
      category: 'plats-principaux',
      price: 11.5,
      image: 'images/couscous-poulet-legumes.jpg',
      description: 'Semoule légère, bouillon parfumé aux épices maison, poulet tendre et légumes de saison.',
      featured: true
    },
    {
      id: 'riz-poulet-marine',
      name: 'Riz au poulet mariné',
      category: 'plats-principaux',
      price: 10.5,
      image: 'images/riz-poulet-marine.jpg',
      description: 'Riz savoureux accompagné de morceaux de poulet marinés et dorés au four.',
      featured: true
    },
    {
      id: 'ojja-merguez',
      name: 'Ojja merguez maison',
      category: 'plats-principaux',
      price: 9.5,
      image: 'images/ojja-merguez.jpg',
      description: 'Sauce tomate relevée, poivrons, merguez grillées et œufs pochés selon votre goût.',
      featured: true
    },
    {
      id: 'formule-5-repas',
      name: 'Formule étudiante — 5 repas / semaine',
      category: 'formules-etudiantes',
      price: 45,
      image: 'images/couscous-poulet-legumes.jpg',
      description: '5 repas maison au choix du lundi au vendredi, livrés au foyer ou à la faculté.',
      featured: false
    }
  ];

  const readJSON = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeJSON = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  };

  const formatDT = (amount) => `${Number(amount || 0).toFixed(2).replace('.', ',')} DT`;

  const getCart = () => readJSON(STORAGE_KEYS.cart, []);
  const saveCart = (cart) => {
    writeJSON(STORAGE_KEYS.cart, cart);
    updateCartBadge();
  };

  const addToCart = (dishId, qty = 1) => {
    const dish = CATALOG.find((item) => item.id === dishId);
    if (!dish) return;
    const cart = getCart();
    const existing = cart.find((item) => item.id === dishId);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ id: dish.id, name: dish.name, price: dish.price, image: dish.image, qty });
    }
    saveCart(cart);
  };

  const updateCartBadge = () => {
    const totalQty = getCart().reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(totalQty);
      el.dataset.empty = totalQty === 0 ? 'true' : 'false';
    });
    document.querySelectorAll('[data-cart-link]').forEach((link) => {
      link.setAttribute('aria-label', totalQty === 0 ? 'Mon panier, vide' : `Mon panier, ${totalQty} article(s)`);
    });
  };

  const buildWaUrl = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

  const initChrome = () => {
    document.querySelectorAll('[data-year]').forEach((el) => {
      el.textContent = String(new Date().getFullYear());
    });

    document.querySelectorAll('[data-whatsapp]').forEach((link) => {
      const msg = link.getAttribute('data-whatsapp') || 'Bonjour Chez Wieme';
      link.href = buildWaUrl(msg);
    });

    const toggle = document.querySelector('.menu-toggle');
    const nav = document.getElementById('site-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!expanded));
        nav.classList.toggle('is-open', !expanded);
      });
    }

    const session = readJSON(STORAGE_KEYS.session, null);
    document.querySelectorAll('[data-account-link]').forEach((link) => {
      if (session?.email) link.href = 'compte.html';
    });

    updateCartBadge();
  };

  const renderCatalogs = () => {
    document.querySelectorAll('[data-catalog]').forEach((container) => {
      const mode = container.getAttribute('data-catalog');
      let items = CATALOG;
      if (mode === 'featured') items = CATALOG.filter((d) => d.featured);
      else if (mode && mode !== 'all') items = CATALOG.filter((d) => d.category === mode);

      container.innerHTML = items.map((dish) => `
        <article class="dish-card">
          <img src="${dish.image}" alt="${dish.name}" loading="lazy">
          <div class="dish-body">
            <h3>${dish.name}</h3>
            <p>${dish.description}</p>
            <div class="dish-footer">
              <strong>${formatDT(dish.price)}</strong>
              <button class="btn btn-primary btn-small" type="button" data-add-dish="${dish.id}">Ajouter</button>
            </div>
          </div>
        </article>
      `).join('');

      container.querySelectorAll('[data-add-dish]').forEach((btn) => {
        btn.addEventListener('click', () => {
          addToCart(btn.getAttribute('data-add-dish'), 1);
          btn.textContent = 'Ajouté ✓';
          setTimeout(() => { btn.textContent = 'Ajouter'; }, 1000);
        });
      });
    });
  };

  const initCartPage = () => {
    const page = document.querySelector('[data-cart-page]');
    if (!page) return;

    const emptyEl = page.querySelector('[data-cart-empty]');
    const contentEl = page.querySelector('[data-cart-content]');
    const listEl = page.querySelector('[data-cart-list]');
    const subtotalEl = page.querySelector('[data-cart-subtotal]');
    const deliveryEl = page.querySelector('[data-cart-delivery]');
    const totalEl = page.querySelector('[data-cart-total]');
    const freeShipEl = page.querySelector('[data-free-shipping]');

    const render = () => {
      const cart = getCart();
      if (!cart.length) {
        if (emptyEl) emptyEl.hidden = false;
        if (contentEl) contentEl.hidden = true;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      if (contentEl) contentEl.hidden = false;

      const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
      const delivery = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
      const total = subtotal + delivery;

      if (freeShipEl) {
        freeShipEl.textContent = delivery === 0
          ? 'Livraison offerte dès 35,00 DT !'
          : `Ajoutez ${formatDT(FREE_DELIVERY_THRESHOLD - subtotal)} pour la livraison offerte.`;
      }
      if (subtotalEl) subtotalEl.textContent = formatDT(subtotal);
      if (deliveryEl) deliveryEl.textContent = formatDT(delivery);
      if (totalEl) totalEl.textContent = formatDT(total);

      if (listEl) {
        listEl.innerHTML = cart.map((item) => `
          <div class="cart-item">
            <div>
              <strong>${item.name}</strong>
              <p>${formatDT(item.price)} l'unité</p>
            </div>
            <div class="qty-controls">
              <button type="button" data-qty-delta="-1" data-id="${item.id}" aria-label="Diminuer">−</button>
              <span>${item.qty}</span>
              <button type="button" data-qty-delta="1" data-id="${item.id}" aria-label="Augmenter">+</button>
              <button type="button" data-remove="${item.id}" aria-label="Supprimer">✕</button>
            </div>
          </div>
        `).join('');

        listEl.querySelectorAll('[data-qty-delta]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            const delta = Number(btn.getAttribute('data-qty-delta'));
            const next = getCart().map((i) => i.id === id ? { ...i, qty: i.qty + delta } : i).filter((i) => i.qty > 0);
            saveCart(next);
            render();
          });
        });

        listEl.querySelectorAll('[data-remove]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-remove');
            saveCart(getCart().filter((i) => i.id !== id));
            render();
          });
        });
      }
    };

    render();
  };

  const initCheckoutPage = () => {
    const page = document.querySelector('[data-checkout-page]');
    if (!page) return;

    const cart = getCart();
    const emptyEl = page.querySelector('[data-checkout-empty]');
    const contentEl = page.querySelector('[data-checkout-content]');

    if (!cart.length) {
      if (emptyEl) emptyEl.hidden = false;
      if (contentEl) contentEl.hidden = true;
      return;
    }

    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const delivery = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const total = subtotal + delivery;

    const itemsBox = page.querySelector('[data-checkout-items]');
    if (itemsBox) {
      itemsBox.innerHTML = cart.map((i) => `<p>${i.qty} × ${i.name} — <strong>${formatDT(i.price * i.qty)}</strong></p>`).join('');
    }
    const subEl = page.querySelector('[data-checkout-subtotal]');
    const delEl = page.querySelector('[data-checkout-delivery]');
    const totEl = page.querySelector('[data-checkout-total]');
    if (subEl) subEl.textContent = formatDT(subtotal);
    if (delEl) delEl.textContent = formatDT(delivery);
    if (totEl) totEl.textContent = formatDT(total);

    const form = page.querySelector('[data-checkout-form]');
    const errBox = page.querySelector('[data-checkout-error]');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        const required = ['prenom', 'nom', 'email', 'telephone', 'adresse', 'ville', 'codepostal', 'pays'];
        const missing = required.filter((k) => !String(data[k] || '').trim());
        if (missing.length) {
          if (errBox) {
            errBox.textContent = 'Veuillez remplir tous les champs obligatoires.';
            errBox.hidden = false;
          }
          return;
        }
        const ref = `CW-${Math.floor(1000 + Math.random() * 9000)}`;
        const orders = readJSON(STORAGE_KEYS.orders, []);
        orders.unshift({
          ref,
          date: new Date().toLocaleDateString('fr-TN'),
          items: cart,
          subtotal,
          delivery,
          total,
          customer: data
        });
        writeJSON(STORAGE_KEYS.orders, orders);
        saveCart([]);
        window.location.href = `confirmation.html?ref=${encodeURIComponent(ref)}`;
      });
    }
  };

  const initConfirmationPage = () => {
    const page = document.querySelector('[data-confirmation-page]');
    if (!page) return;

    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref');
    const orders = readJSON(STORAGE_KEYS.orders, []);
    const order = orders.find((o) => o.ref === refParam) || orders[0];

    const contentEl = page.querySelector('[data-confirmation-content]');
    const missingEl = page.querySelector('[data-confirmation-missing]');

    if (!order) {
      if (missingEl) missingEl.hidden = false;
      return;
    }
    if (contentEl) contentEl.hidden = false;

    const setText = (sel, val) => {
      const el = page.querySelector(sel);
      if (el) el.textContent = val;
    };

    setText('[data-confirmation-reference]', order.ref);
    setText('[data-confirmation-date]', order.date);
    setText('[data-confirmation-payment]', order.customer?.paiement || 'livraison');
    setText('[data-confirmation-subtotal]', formatDT(order.subtotal));
    setText('[data-confirmation-delivery]', formatDT(order.delivery));
    setText('[data-confirmation-total]', formatDT(order.total));
    setText('[data-confirmation-phone]', order.customer?.telephone || 'ton numéro');
    setText('[data-confirmation-email]', order.customer?.email || 'ton adresse');
    setText(
      '[data-confirmation-address]',
      `Livraison pour ${order.customer?.prenom || ''} ${order.customer?.nom || ''} : ${order.customer?.adresse || ''}, ${order.customer?.codepostal || ''} ${order.customer?.ville || ''}, ${order.customer?.pays || ''}`
    );

    const itemsList = page.querySelector('[data-confirmation-items]');
    if (itemsList) {
      itemsList.innerHTML = (order.items || []).map((i) => `<li>${i.qty} × ${i.name} — ${formatDT(i.price * i.qty)}</li>`).join('');
    }

    const summaryText = `Commande ${order.ref} (${formatDT(order.total)}) — ${(order.items || []).map((i) => `${i.qty}x ${i.name}`).join(', ')}`;
    const waShop = page.querySelector('[data-order-whatsapp]');
    if (waShop) waShop.href = buildWaUrl(`Bonjour Chez Wieme, voici ma commande : ${summaryText}`);

    const mailBtn = page.querySelector('[data-order-mail]');
    if (mailBtn && order.customer?.email) {
      mailBtn.href = `mailto:${encodeURIComponent(order.customer.email)}?subject=${encodeURIComponent(`Récapitulatif commande ${order.ref}`)}&body=${encodeURIComponent(summaryText)}`;
    }
  };

  const initAuthAndAccount = () => {
    const signupForm = document.querySelector('[data-signup-form]');
    if (signupForm) {
      signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(signupForm);
        const prenom = String(fd.get('prenom') || '').trim();
        const nom = String(fd.get('nom') || '').trim();
        const email = String(fd.get('email') || '').trim();
        const password = String(fd.get('password') || '');
        const confirm = String(fd.get('confirm') || '');
        const errEl = document.querySelector('[data-signup-error]');

        if (!prenom || !nom || !email || password.length < 8 || password !== confirm) {
          if (errEl) {
            errEl.textContent = 'Vérifiez vos champs (mot de passe : 8 caractères minimum et identique).';
            errEl.hidden = false;
          }
          return;
        }

        const users = readJSON(STORAGE_KEYS.users, []);
        users.push({ prenom, nom, email, password, createdAt: new Date().toLocaleDateString('fr-TN'), verified: false });
        writeJSON(STORAGE_KEYS.users, users);
        writeJSON(STORAGE_KEYS.pendingVerify, email);
        window.location.href = 'verification.html';
      });
    }

    const verifyForm = document.querySelector('[data-verify-form]');
    if (verifyForm) {
      const pendingEmail = readJSON(STORAGE_KEYS.pendingVerify, '');
      const emailEl = document.querySelector('[data-verify-email]');
      const noEmailEl = document.querySelector('[data-verify-no-email]');
      if (!pendingEmail) {
        verifyForm.hidden = true;
        if (noEmailEl) noEmailEl.hidden = false;
      } else if (emailEl) {
        emailEl.textContent = pendingEmail;
      }

      verifyForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = String(new FormData(verifyForm).get('code') || '').trim();
        const errEl = document.querySelector('[data-verify-error]');
        if (code !== '123456') {
          if (errEl) {
            errEl.textContent = 'Code invalide. Utilisez 123456 pour la démonstration.';
            errEl.hidden = false;
          }
          return;
        }
        const users = readJSON(STORAGE_KEYS.users, []).map((u) => u.email === pendingEmail ? { ...u, verified: true } : u);
        writeJSON(STORAGE_KEYS.users, users);
        writeJSON(STORAGE_KEYS.session, { email: pendingEmail });
        window.location.href = 'compte.html';
      });
    }

    const loginForm = document.querySelector('[data-login-form]');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(loginForm);
        const email = String(fd.get('email') || '').trim();
        const password = String(fd.get('password') || '');
        const users = readJSON(STORAGE_KEYS.users, []);
        const found = users.find((u) => u.email === email && u.password === password);
        const errEl = document.querySelector('[data-login-error]');
        if (!found) {
          if (errEl) {
            errEl.textContent = 'E-mail ou mot de passe incorrect (créez un compte si besoin).';
            errEl.hidden = false;
          }
          return;
        }
        writeJSON(STORAGE_KEYS.session, { email: found.email });
        window.location.href = 'compte.html';
      });
    }

    const accountPage = document.querySelector('[data-account-page]');
    if (accountPage) {
      const session = readJSON(STORAGE_KEYS.session, null);
      const users = readJSON(STORAGE_KEYS.users, []);
      const user = users.find((u) => u.email === session?.email) || users[0] || {
        prenom: 'Étudiant',
        nom: 'Chez Wieme',
        email: session?.email || 'demo@chez-wieme.tn',
        createdAt: '2026',
        verified: true
      };

      const setText = (sel, v) => {
        const el = accountPage.querySelector(sel);
        if (el) el.textContent = v;
      };
      setText('[data-account-firstname]', user.prenom);
      setText('[data-account-fullname]', `${user.prenom} ${user.nom}`);
      setText('[data-account-email]', user.email);
      setText('[data-account-since]', user.createdAt || '2026');
      setText('[data-account-status]', user.verified ? 'Vérifié' : 'En attente');

      const orders = readJSON(STORAGE_KEYS.orders, []);
      const emptyOrders = accountPage.querySelector('[data-account-orders-empty]');
      const ordersList = accountPage.querySelector('[data-account-orders]');
      if (!orders.length) {
        if (emptyOrders) emptyOrders.hidden = false;
      } else if (ordersList) {
        ordersList.hidden = false;
        ordersList.innerHTML = orders.map((o) => `
          <div class="order-summary-row">
            <strong>${o.ref}</strong> — ${o.date} — <strong>${formatDT(o.total)}</strong>
          </div>
        `).join('');
      }

      const logoutBtn = accountPage.querySelector('[data-logout]');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
          localStorage.removeItem(STORAGE_KEYS.session);
          window.location.href = 'connexion.html';
        });
      }
    }
  };

  const initContactForm = () => {
    const form = document.getElementById('contact-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const prenom = String(fd.get('prenom') || '').trim();
      const tel = String(fd.get('telephone') || '').trim();
      const sujet = String(fd.get('sujet') || '');
      const message = String(fd.get('message') || '').trim();

      const errPrenom = document.getElementById('erreur-prenom');
      const errMessage = document.getElementById('erreur-message');
      if (errPrenom) errPrenom.textContent = '';
      if (errMessage) errMessage.textContent = '';

      if (!prenom || !message) {
        if (!prenom && errPrenom) errPrenom.textContent = 'Veuillez saisir votre prénom.';
        if (!message && errMessage) errMessage.textContent = 'Veuillez écrire votre message.';
        return;
      }

      const text = `Bonjour Chez Wieme, je suis ${prenom}${tel ? ` (${tel})` : ''}. Sujet : ${sujet}. Message : ${message}`;
      const conf = document.getElementById('confirmation');
      if (conf) {
        const span = conf.querySelector('[data-prenom]');
        if (span) span.textContent = prenom;
        conf.hidden = false;
      }
      window.open(buildWaUrl(text), '_blank', 'noopener');
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    initChrome();
    renderCatalogs();
    initCartPage();
    initCheckoutPage();
    initConfirmationPage();
    initAuthAndAccount();
    initContactForm();
  });
})();
const PLACEHOLDER_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">' +
      '<rect width="600" height="360" fill="#f2ece2"/>' +
      '<text x="300" y="185" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" fill="#67584e">Chez Wieme • Plat maison</text>' +
    '</svg>'
  );

const attachImageFallbacks = () => {
  document.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = 'true';
      img.src = PLACEHOLDER_IMG;
    });
  });
};

const initCatalogFilters = () => {
  const allGrid = document.querySelector('.dish-grid[data-catalog="all"]');
  if (!allGrid) return;

  let activeCat = 'all';
  let query = '';

  const applyFilter = () => {
    const q = query.trim().toLowerCase();
    const filtered = CATALOG.filter((dish) => {
      const matchCat = activeCat === 'all' || dish.category === activeCat;
      const matchText =
        !q ||
        dish.name.toLowerCase().includes(q) ||
        dish.description.toLowerCase().includes(q);
      return matchCat && matchText;
    });

    allGrid.innerHTML = filtered.length
      ? filtered
          .map(
            (dish) => `
          <article class="dish-card">
            <img src="${dish.image}" alt="${dish.name}" loading="lazy">
            <div class="dish-body">
              <h3>${dish.name}</h3>
              <p>${dish.description}</p>
              <div class="dish-footer">
                <strong>${formatDT(dish.price)}</strong>
                <button class="btn btn-primary btn-small" type="button" data-add-dish="${dish.id}">Ajouter</button>
              </div>
            </div>
          </article>
        `
          )
          .join('')
      : '<p class="empty-state">Aucun plat ne correspond à votre recherche.</p>';

    allGrid.querySelectorAll('[data-add-dish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        addToCart(btn.getAttribute('data-add-dish'), 1);
        btn.textContent = 'Ajouté ✓';
        setTimeout(() => {
          btn.textContent = 'Ajouter';
        }, 1000);
      });
    });

    attachImageFallbacks();
  };

  document.querySelectorAll('[data-filter-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.getAttribute('data-filter-cat') || 'all';
      document.querySelectorAll('[data-filter-cat]').forEach((b) => {
        b.classList.toggle('btn-primary', b === btn);
        b.classList.toggle('btn-secondary', b !== btn);
      });
      applyFilter();
    });
  });

  const searchInput = document.querySelector('[data-menu-search]');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      query = e.target.value || '';
      applyFilter();
    });
  }
};