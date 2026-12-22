/**
 * Mi Lista de la Compra - App principal
 * PWA offline con IndexedDB
 */

/* ===========================
   CONSTANTES Y DATOS BASE
   =========================== */
const APP_VERSION = '1.0.0';
const STORAGE_KEY_SEEDED = 'seeded_v1';
const STORAGE_KEY_CUSTOM_SUPERS = 'customSupermarkets';

const DEFAULT_SUPERMARKETS = [
  { id: 'mercadona',   name: 'Mercadona',                     color: '#1b8f3a', builtin: true },
  { id: 'lidl',        name: 'Lidl',                          color: '#0050aa', builtin: true },
  { id: 'carrefour',   name: 'Carrefour',                     color: '#004e9a', builtin: true },
  { id: 'alcampo',     name: 'Alcampo',                       color: '#e41e26', builtin: true },
  { id: 'dia',         name: 'Dia',                           color: '#d81e2a', builtin: true },
  { id: 'aldi',        name: 'Aldi',                          color: '#001e78', builtin: true },
  { id: 'eroski',      name: 'Eroski',                        color: '#f36f21', builtin: true },
  { id: 'eci',         name: 'El Corte Inglés / Hipercor / Supercor', color: '#008a4b', builtin: true },
  { id: 'consum',      name: 'Consum',                        color: '#f28c00', builtin: true },
  { id: 'ahorramas',   name: 'Ahorramás',                     color: '#f9b000', builtin: true },
  { id: 'bonpreu',     name: 'Bonpreu / Esclat',              color: '#e30613', builtin: true },
  { id: 'gadis',       name: 'Gadis',                         color: '#6a1b5f', builtin: true },
  { id: 'froiz',       name: 'Froiz',                         color: '#e30613', builtin: true },
  { id: 'caprabo',     name: 'Caprabo',                       color: '#003a8f', builtin: true },
  { id: 'bm',          name: 'BM Supermercados',              color: '#00843d', builtin: true },
  { id: 'coviran',     name: 'Covirán',                       color: '#009640', builtin: true },
  { id: 'otros',       name: 'Otros / Genérico',              color: '#6b7280', builtin: true }
];

const CATEGORIES = [
  { id: 'fruta-verdura',        name: 'Fruta y verdura',                 icon: '🥦' },
  { id: 'carniceria',           name: 'Carnicería y pollería',           icon: '🥩' },
  { id: 'pescaderia',           name: 'Pescadería y marisco',            icon: '🐟' },
  { id: 'charcuteria',          name: 'Charcutería y embutidos',         icon: '🥓' },
  { id: 'lacteos',              name: 'Lácteos, huevos y quesos',        icon: '🥛' },
  { id: 'panaderia',            name: 'Panadería y bollería',            icon: '🥖' },
  { id: 'legumbres-arroz-pasta',name: 'Legumbres, arroces y pasta',      icon: '🍚' },
  { id: 'conservas-aceites',    name: 'Conservas, aceites y salsas',     icon: '🫒' },
  { id: 'desayuno-cafe',        name: 'Desayunos, café y cereales',      icon: '☕' },
  { id: 'snacks-dulces',        name: 'Snacks, frutos secos y dulces',   icon: '🍪' },
  { id: 'bebidas',              name: 'Bebidas (agua, refrescos, zumos, alcohol)', icon: '🥤' },
  { id: 'congelados',           name: 'Congelados',                      icon: '🧊' },
  { id: 'platos-preparados',    name: 'Platos preparados',               icon: '🍱' },
  { id: 'limpieza',             name: 'Limpieza del hogar y lavandería', icon: '🧽' },
  { id: 'higiene',              name: 'Higiene personal y farmacia/parafarmacia', icon: '🧴' },
  { id: 'mascotas',             name: 'Mascotas',                        icon: '🐾' },
  { id: 'bebe',                 name: 'Bebé',                            icon: '🍼' },
  { id: 'otros',                name: 'Otros',                           icon: '📦' }
];

/* ===========================
   ESTADO
   =========================== */
const state = {
  products: [],
  customSupermarkets: [],
  activeView: 'list',
  listFilterSupermarket: '__all__',
  listFilterCategory: '__all__',
  listGroupBy: 'category',
  listShowBought: false,
  catalogSearch: '',
  catalogFilterSupermarket: '__all__',
  catalogFilterCategory: '__all__',
  editingProductId: null,
  pendingPhotoDataUrl: null,
  pendingPhotoRemove: false
};

/* ===========================
   UTILIDADES
   =========================== */
function uid() {
  return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
}

function slugify(name) {
  return name
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || ('sup-' + Math.random().toString(36).slice(2, 7));
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function debounce(fn, delay) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

function getAllSupermarkets() {
  return [...DEFAULT_SUPERMARKETS, ...state.customSupermarkets];
}

function getSupermarketById(id) {
  return getAllSupermarkets().find(s => s.id === id) || { id: 'otros', name: 'Otros / Genérico', color: '#6b7280' };
}

function getCategoryById(id) {
  return CATEGORIES.find(c => c.id === id) || { id: 'otros', name: 'Otros', icon: '📦' };
}

function getSupermarketLabel(id) {
  const s = getSupermarketById(id);
  // Shorten long names for badges
  const shortNames = {
    'eci': 'El Corte Inglés',
    'otros': 'Otros',
    'bonpreu': 'Bonpreu',
    'bm': 'BM'
  };
  return shortNames[id] || s.name;
}

function nowIso() {
  return new Date().toISOString();
}

function formatDateForFile(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

/* ===========================
   TOASTS / CONFIRM / MODALES
   =========================== */
// Bloqueo de scroll con contador: soporta modales anidados (confirmación sobre producto/ajustes)
// y garantiza que nunca quede bloqueado si una operación falla.
const modalScroll = {
  count: 0,
  originalOverflow: '',
  lock() {
    if (this.count === 0) {
      this.originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.classList.add('modal-open');
    }
    this.count += 1;
  },
  unlock() {
    this.count = Math.max(0, this.count - 1);
    if (this.count === 0) {
      document.body.style.overflow = this.originalOverflow;
      document.documentElement.classList.remove('modal-open');
    }
  },
  forceUnlock() {
    this.count = 0;
    document.body.style.overflow = this.originalOverflow;
    document.documentElement.classList.remove('modal-open');
  }
};

let lastFocusedBeforeModal = null;

function restoreModalFocus() {
  try {
    const el = lastFocusedBeforeModal;
    lastFocusedBeforeModal = null;
    if (el && el.isConnected && typeof el.focus === 'function') {
      el.focus({ preventScroll: true });
    }
  } catch (_err) {
    // El elemento previo pudo desaparecer al re-renderizar; no bloquear el cierre
  }
}

function showToast(message, type = 'info', duration = 2800) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => { el.remove(); }, duration);
}

function showConfirm({ title, message, okText = 'Confirmar', cancelText = 'Cancelar', danger = true, icon = '⚠️' }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('confirmTitle');
    const msgEl = document.getElementById('confirmMessage');
    const iconEl = document.getElementById('confirmIcon');
    const okBtn = document.getElementById('confirmOk');
    const cancelBtn = document.getElementById('confirmCancel');
    const backdrop = document.getElementById('confirmModalBackdrop');

    titleEl.textContent = title;
    msgEl.textContent = message;
    iconEl.textContent = icon;
    okBtn.textContent = okText;
    cancelBtn.textContent = cancelText;
    okBtn.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');

    let finished = false;
    let locked = false;
    const cleanup = (result) => {
      if (finished) return;
      finished = true;
      try {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        backdrop.removeEventListener('click', onCancel);
        document.removeEventListener('keydown', onKey);
      } finally {
        if (locked) { modalScroll.unlock(); locked = false; }
        resolve(result);
      }
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    backdrop.addEventListener('click', onCancel);
    document.addEventListener('keydown', onKey);

    try {
      modalScroll.lock();
      locked = true;
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      okBtn.focus();
    } catch (err) {
      cleanup(false);
      console.warn('No se pudo abrir el diálogo de confirmación:', err);
    }
  });
}

/* ===========================
   IMÁGENES (compresión)
   =========================== */
function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src, useCors = false) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // crossOrigin permite dibujar en <canvas> si el servidor envía cabeceras CORS
    if (useCors && /^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      const err = new Error('No se pudo cargar la imagen');
      err.code = 'LOAD_FAILED';
      reject(err);
    };
    img.src = src;
  });
}

async function loadRemoteImage(src) {
  // 1) Intentar con CORS para poder comprimir en canvas
  try {
    return await loadImage(src, true);
  } catch (_corsErr) {
    // 2) Reintentar sin CORS para distinguir "sin permiso CORS" de "URL/red caída"
    try {
      await loadImage(src, false);
    } catch (networkErr) {
      const err = new Error('No se pudo descargar la imagen');
      err.code = 'NETWORK';
      err.cause = networkErr;
      throw err;
    }
    const err = new Error('La imagen no permite CORS');
    err.code = 'CORS';
    throw err;
  }
}

async function compressImageSource(src, maxSize = 400, quality = 0.82) {
  // src puede ser data URL (cámara/galería) o URL remota
  const img = /^https?:\/\//i.test(src) ? await loadRemoteImage(src) : await loadImage(src, false);
  let { width, height } = img;
  if (!width || !height) {
    const err = new Error('Imagen inválida');
    err.code = 'INVALID';
    throw err;
  }

  const scale = Math.min(1, maxSize / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);

  try {
    ctx.drawImage(img, 0, 0, targetW, targetH);
    // JPEG comprimido (fondo blanco ya aplicado)
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length > 350000) dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    if (dataUrl.length > 450000) dataUrl = canvas.toDataURL('image/jpeg', 0.62);
    return dataUrl;
  } catch (err) {
    const canvasErr = new Error('La imagen no permite procesamiento en canvas por CORS');
    canvasErr.code = 'CORS';
    canvasErr.cause = err;
    throw canvasErr;
  }
}

async function handlePhotoFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('El archivo seleccionado no es una imagen.', 'error');
    return;
  }
  try {
    showToast('Procesando imagen...', 'info', 1500);
    const dataUrl = await readFileAsDataURL(file);
    const compressed = await compressImageSource(dataUrl, 400, 0.82);
    setPendingPhoto(compressed);
  } catch (err) {
    console.error(err);
    showToast('No se pudo procesar la imagen.', 'error');
  }
}

async function handlePhotoUrl() {
  const urlInput = document.getElementById('photoUrl');
  const loadBtn = document.getElementById('btnLoadPhotoUrl');
  const url = urlInput.value.trim();
  if (!url) {
    showToast('Pega primero una URL de imagen.', 'error');
    return;
  }
  if (!/^https?:\/\//i.test(url)) {
    showToast('La URL debe empezar por http:// o https://', 'error');
    return;
  }

  // Conservar el estado previo ante cualquier fallo (CORS, red, imagen corrupta)
  const snapshot = { dataUrl: state.pendingPhotoDataUrl, remove: state.pendingPhotoRemove };
  loadBtn.disabled = true;
  try {
    showToast('Descargando imagen...', 'info', 1800);
    const compressed = await compressImageSource(url, 400, 0.82);
    setPendingPhoto(compressed);
    urlInput.value = '';
  } catch (err) {
    console.warn('No se pudo cargar la imagen desde URL:', err.message);
    restorePhotoState(snapshot); // mantiene la URL escrita para poder corregirla
    if (err.code === 'CORS') {
      showToast('Esa URL no permite CORS para comprimir la foto. Descárgala y súbela desde la galería.', 'error', 5000);
    } else if (err.code === 'NETWORK') {
      showToast('No se pudo descargar la imagen. Comprueba la URL o tu conexión; también puedes subirla desde la galería.', 'error', 5000);
    } else {
      showToast('No se pudo procesar la imagen de la URL. Prueba a subirla desde la galería.', 'error', 4500);
    }
  } finally {
    loadBtn.disabled = false;
  }
}

function paintPhotoPreview(dataUrl) {
  const img = document.getElementById('photoPreviewImg');
  const placeholder = document.getElementById('photoPlaceholder');
  const removeBtn = document.getElementById('btnRemovePhoto');
  if (dataUrl) {
    img.src = dataUrl;
    img.hidden = false;
    placeholder.hidden = true;
    removeBtn.hidden = false;
  } else {
    img.src = '';
    img.hidden = true;
    placeholder.hidden = false;
    removeBtn.hidden = true;
  }
}

function restorePhotoState(snapshot) {
  state.pendingPhotoDataUrl = snapshot.dataUrl || null;
  state.pendingPhotoRemove = !!snapshot.remove;
  paintPhotoPreview(state.pendingPhotoDataUrl);
}

function setPendingPhoto(dataUrl) {
  state.pendingPhotoDataUrl = dataUrl;
  state.pendingPhotoRemove = false;
  paintPhotoPreview(dataUrl);
}

function clearPendingPhoto() {
  state.pendingPhotoDataUrl = null;
  state.pendingPhotoRemove = true;
  paintPhotoPreview(null);
  document.getElementById('photoUrl').value = '';
  // Reset file inputs so selecting the same file again triggers change
  document.getElementById('photoCamera').value = '';
  document.getElementById('photoGallery').value = '';
}

function showExistingPhoto(dataUrl) {
  state.pendingPhotoDataUrl = null;
  state.pendingPhotoRemove = false;
  paintPhotoPreview(dataUrl || null);
}


/* ===========================
   NAVEGACION Y VISTAS
   =========================== */
function switchView(viewName) {
  state.activeView = viewName;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + viewName));
  document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
    const active = btn.dataset.view === viewName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-current', active ? 'page' : 'false');
  });
  const main = document.querySelector('.main');
  if (main) main.scrollIntoView({ block: 'start', behavior: 'auto' });
  render();
}

function updateNavBadge() {
  const badge = document.getElementById('navListBadge');
  const pending = state.products.filter(p => p.inList && !p.bought).length;
  badge.textContent = String(pending);
  badge.hidden = pending === 0;
}

/* ===========================
   RENDER: LISTA DE COMPRA
   =========================== */
function renderListView() {
  const container = document.getElementById('listContainer');
  const emptyEl = document.getElementById('listEmpty');
  const summaryEl = document.getElementById('listSummary');

  let items = state.products.filter(p => p.inList);

  if (state.listFilterSupermarket !== '__all__') {
    items = items.filter(p => p.supermarket === state.listFilterSupermarket);
  }
  if (state.listFilterCategory !== '__all__') {
    items = items.filter(p => p.category === state.listFilterCategory);
  }
  const totalInScope = items.length;
  const boughtInScope = items.filter(p => p.bought).length;
  if (!state.listShowBought) {
    items = items.filter(p => !p.bought);
  }

  const allPending = state.products.filter(p => p.inList && !p.bought).length;
  const allBought = state.products.filter(p => p.inList && p.bought).length;
  if (allPending === 0 && allBought === 0) {
    summaryEl.textContent = 'No hay productos en la lista';
  } else if (allPending === 0) {
    summaryEl.textContent = 'Todo comprado (' + allBought + (allBought === 1 ? ' producto)' : ' productos)');
  } else {
    summaryEl.textContent = allPending + (allPending === 1 ? ' pendiente' : ' pendientes') + (allBought ? ' · ' + allBought + ' en el carrito' : '');
  }

  const clearBtn = document.getElementById('btnClearCart');
  const anyInList = state.products.some(p => p.inList);
  clearBtn.disabled = !anyInList;
  clearBtn.style.opacity = anyInList ? '' : '0.5';

  if (items.length === 0) {
    container.innerHTML = '';
    emptyEl.hidden = false;
    const emptyIcon = emptyEl.querySelector('.empty-icon');
    const emptyTitle = emptyEl.querySelector('h3');
    const emptyText = emptyEl.querySelector('p');
    const goBtn = document.getElementById('btnGoCatalogFromEmpty');
    const hasFilters = state.listFilterSupermarket !== '__all__' || state.listFilterCategory !== '__all__';
    if (totalInScope > 0 && boughtInScope === totalInScope && !state.listShowBought) {
      emptyIcon.textContent = '✅';
      emptyTitle.textContent = '¡Todo comprado!';
      emptyText.textContent = 'Ya has marcado todos los productos de esta vista. Pulsa "Limpiar carrito" para empezar una nueva compra, o activa "Mostrar comprados".';
      goBtn.hidden = true;
    } else if (hasFilters && allPending + allBought > 0) {
      emptyIcon.textContent = '🛒';
      emptyTitle.textContent = 'No hay productos con este filtro';
      emptyText.textContent = 'Prueba a cambiar el supermercado o la categoría.';
      goBtn.hidden = true;
    } else {
      emptyIcon.textContent = '🛒';
      emptyTitle.textContent = 'Tu lista está vacía';
      emptyText.textContent = 'Añade productos desde el catálogo tocando su tarjeta.';
      goBtn.hidden = false;
    }
    return;
  }

  emptyEl.hidden = true;

  items.sort((a, b) => {
    if (a.bought !== b.bought) return a.bought ? 1 : -1;
    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  });

  const groups = groupItems(items, state.listGroupBy);
  container.innerHTML = groups.map(group => renderListGroup(group)).join('');
}

function groupItems(items, mode) {
  if (mode === 'none') {
    return [{ id: 'all', name: 'Productos', color: '#6b7280', items }];
  }
  const map = new Map();
  for (const item of items) {
    let key, name, color, order;
    if (mode === 'supermarket') {
      const s = getSupermarketById(item.supermarket);
      key = s.id; name = s.name; color = s.color;
      const idx = getAllSupermarkets().findIndex(x => x.id === s.id);
      order = idx >= 0 ? idx : 999;
    } else {
      const c = getCategoryById(item.category);
      key = c.id; name = c.name; color = '#4ade80';
      const idx = CATEGORIES.findIndex(x => x.id === c.id);
      order = idx >= 0 ? idx : 999;
    }
    if (!map.has(key)) map.set(key, { id: key, name, color, order, items: [] });
    map.get(key).items.push(item);
  }
  return Array.from(map.values()).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'));
}

function renderListGroup(group) {
  const count = group.items.length;
  const boughtCount = group.items.filter(i => i.bought).length;
  const countLabel = boughtCount > 0 ? (count - boughtCount) + '/' + count : String(count);
  const showHeader = state.listGroupBy !== 'none';
  return '<div class="list-group">' +
    (showHeader ? '<div class="list-group-header">' +
      '<span class="list-group-dot" style="--dot: ' + escapeHtml(group.color) + '"></span>' +
      '<span class="list-group-title">' + escapeHtml(group.name) + '</span>' +
      '<span class="list-group-count">' + countLabel + '</span>' +
    '</div>' : '') +
    '<div class="list-group-items">' + group.items.map(renderListItem).join('') + '</div>' +
  '</div>';
}

function renderListItem(p) {
  const superM = getSupermarketById(p.supermarket);
  const cat = getCategoryById(p.category);
  const photo = p.imageData
    ? '<img src="' + p.imageData + '" alt="' + escapeHtml(p.name) + '" loading="lazy">'
    : '<span class="photo-fallback" aria-hidden="true">' + escapeHtml(cat.icon || '📦') + '</span>';
  const safeName = escapeHtml(p.name);
  const safeQty = p.quantity ? escapeHtml(p.quantity) : '';
  return '<div class="list-item ' + (p.bought ? 'bought' : '') + '" data-id="' + escapeHtml(p.id) + '">' +
    '<button class="list-item-check" data-action="toggle-bought" data-id="' + escapeHtml(p.id) + '" aria-label="' + (p.bought ? 'Marcar como pendiente' : 'Marcar como comprado') + '" aria-pressed="' + (p.bought ? 'true' : 'false') + '">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
    '</button>' +
    '<div class="list-item-photo" data-action="edit" data-id="' + escapeHtml(p.id) + '" role="button" tabindex="0" aria-label="Editar ' + safeName + '">' + photo + '</div>' +
    '<div class="list-item-info" data-action="toggle-bought" data-id="' + escapeHtml(p.id) + '" role="button" tabindex="0">' +
      '<div class="list-item-name">' + safeName + '</div>' +
      '<div class="list-item-meta">' +
        '<span class="meta-super"><span class="meta-super-dot" style="--dot: ' + escapeHtml(superM.color) + '"></span>' + escapeHtml(getSupermarketLabel(superM.id)) + '</span>' +
        '<span class="meta-dot" aria-hidden="true">·</span>' +
        '<span>' + escapeHtml(cat.name) + '</span>' +
      '</div>' +
    '</div>' +
    (safeQty ? '<div class="list-item-qty" title="' + safeQty + '">' + safeQty + '</div>' : '') +
  '</div>';
}

/* ===========================
   RENDER: CATALOGO
   =========================== */
function renderCatalogView() {
  const grid = document.getElementById('catalogGrid');
  const emptyEl = document.getElementById('catalogEmpty');
  const summaryEl = document.getElementById('catalogSummary');

  let items = [...state.products];
  const q = state.catalogSearch.trim().toLowerCase();
  if (q) items = items.filter(p => p.name.toLowerCase().includes(q));
  if (state.catalogFilterSupermarket !== '__all__') items = items.filter(p => p.supermarket === state.catalogFilterSupermarket);
  if (state.catalogFilterCategory !== '__all__') items = items.filter(p => p.category === state.catalogFilterCategory);

  items.sort((a, b) => {
    if (a.inList !== b.inList) return a.inList ? -1 : 1;
    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  });

  const total = state.products.length;
  const inList = state.products.filter(p => p.inList).length;
  summaryEl.textContent = total + (total === 1 ? ' producto guardado' : ' productos guardados') + (inList ? ' · ' + inList + ' en lista' : '');

  if (items.length === 0) {
    grid.innerHTML = '';
    emptyEl.hidden = false;
    const hasFilters = q || state.catalogFilterSupermarket !== '__all__' || state.catalogFilterCategory !== '__all__';
    emptyEl.querySelector('h3').textContent = hasFilters ? 'Sin resultados' : 'No hay productos';
    emptyEl.querySelector('p').textContent = hasFilters
      ? 'Prueba a cambiar la búsqueda o los filtros.'
      : 'Crea tu primer producto con foto para tenerlo siempre a mano.';
    document.getElementById('btnAddProductFromEmpty').hidden = hasFilters;
    return;
  }

  emptyEl.hidden = true;
  grid.innerHTML = items.map(renderProductCard).join('');
}

function renderProductCard(p) {
  const superM = getSupermarketById(p.supermarket);
  const cat = getCategoryById(p.category);
  const safeName = escapeHtml(p.name);
  const inList = !!p.inList;
  const bought = !!p.bought;
  const media = p.imageData
    ? '<img src="' + p.imageData + '" alt="' + safeName + '" loading="lazy">'
    : '<div class="product-card-placeholder">' +
        '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
        '<span>' + escapeHtml(cat.icon || '📦') + ' Sin foto</span>' +
      '</div>';

  return '<article class="product-card ' + (inList ? 'in-list' : '') + '" data-id="' + escapeHtml(p.id) + '">' +
    '<button class="product-card-tap" data-action="toggle-list" data-id="' + escapeHtml(p.id) + '" aria-label="' + (inList ? 'Quitar ' + safeName + ' de la lista' : 'Añadir ' + safeName + ' a la lista') + '" aria-pressed="' + (inList ? 'true' : 'false') + '"></button>' +
    '<div class="product-card-media">' +
      media +
      '<span class="product-card-badge" style="background:' + escapeHtml(superM.color) + '">' + escapeHtml(getSupermarketLabel(superM.id)) + '</span>' +
      '<span class="product-card-check" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>' +
    '</div>' +
    '<div class="product-card-body">' +
      '<div class="product-card-name" title="' + safeName + '">' + safeName + '</div>' +
      '<div class="product-card-meta" title="' + escapeHtml(cat.name) + '">' + escapeHtml(cat.name) + '</div>' +
      (p.quantity ? '<span class="product-card-qty" title="' + escapeHtml(p.quantity) + '">' + escapeHtml(p.quantity) + '</span>' : '') +
    '</div>' +
    '<div class="product-card-actions">' +
      '<button class="card-edit-btn" data-action="edit" data-id="' + escapeHtml(p.id) + '" aria-label="Editar ' + safeName + '">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>' +
        '<span>Editar</span>' +
      '</button>' +
      '<span class="card-in-list-label ' + (inList ? '' : 'muted') + '">' + (inList ? (bought ? 'Comprado' : 'En lista') : '') + '</span>' +
    '</div>' +
  '</article>';
}


/* ===========================
   RENDER: CONTROLES DE FILTRO
   =========================== */
function renderSupermarketChips() {
  const container = document.getElementById('listSupermarketChips');
  const supers = getAllSupermarkets();
  const inListSuperIds = new Set(state.products.filter(p => p.inList).map(p => p.supermarket));
  if (state.listFilterSupermarket !== '__all__' && !inListSuperIds.has(state.listFilterSupermarket)) {
    state.listFilterSupermarket = '__all__';
  }

  const allActive = state.listFilterSupermarket === '__all__';
  let html = '<button class="chip ' + (allActive ? 'active' : '') + '" data-super-filter="__all__">Todos</button>';
  for (const s of supers) {
    const active = state.listFilterSupermarket === s.id;
    const count = state.products.filter(p => p.inList && !p.bought && p.supermarket === s.id).length;
    if (count === 0 && !active && !inListSuperIds.has(s.id)) continue;
    html += '<button class="chip ' + (active ? 'active' : '') + '" data-super-filter="' + escapeHtml(s.id) + '" title="' + escapeHtml(s.name) + '">' +
      '<span class="chip-dot" style="--dot: ' + escapeHtml(s.color) + '"></span>' +
      '<span>' + escapeHtml(getSupermarketLabel(s.id)) + '</span>' +
      (count > 0 ? '<span style="opacity:.75;font-size:0.72rem;">' + count + '</span>' : '') +
    '</button>';
  }
  container.innerHTML = html;
}

function populateSupermarketSelect(selectEl, opts) {
  const options = opts || {};
  const includeAll = !!options.includeAll;
  const allLabel = options.allLabel || 'Todos';
  const selected = options.selected || '__all__';
  const supers = getAllSupermarkets();
  let html = includeAll ? '<option value="__all__">' + escapeHtml(allLabel) + '</option>' : '';
  for (const s of supers) {
    html += '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>';
  }
  selectEl.innerHTML = html;
  if (selected && Array.from(selectEl.options).some(o => o.value === selected)) {
    selectEl.value = selected;
  }
}

function populateCategorySelect(selectEl, opts) {
  const options = opts || {};
  const includeAll = !!options.includeAll;
  const allLabel = options.allLabel || 'Todas las categorías';
  const selected = options.selected || '__all__';
  let html = includeAll ? '<option value="__all__">' + escapeHtml(allLabel) + '</option>' : '';
  for (const c of CATEGORIES) {
    html += '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>';
  }
  selectEl.innerHTML = html;
  if (selected && Array.from(selectEl.options).some(o => o.value === selected)) {
    selectEl.value = selected;
  }
}

function syncFilterControls() {
  const listCat = document.getElementById('listCategoryFilter');
  const listGroup = document.getElementById('listGroupBy');
  const listShowBought = document.getElementById('listShowBought');
  if (listCat && listCat.value !== state.listFilterCategory) listCat.value = state.listFilterCategory;
  if (listGroup && listGroup.value !== state.listGroupBy) listGroup.value = state.listGroupBy;
  if (listShowBought) listShowBought.checked = state.listShowBought;

  const catSuper = document.getElementById('catalogSupermarketFilter');
  const catCat = document.getElementById('catalogCategoryFilter');
  if (catSuper && catSuper.value !== state.catalogFilterSupermarket) catSuper.value = state.catalogFilterSupermarket;
  if (catCat && catCat.value !== state.catalogFilterCategory) catCat.value = state.catalogFilterCategory;

  const search = document.getElementById('catalogSearch');
  const clear = document.getElementById('catalogSearchClear');
  if (search && search.value !== state.catalogSearch) search.value = state.catalogSearch;
  if (clear) clear.hidden = !state.catalogSearch;
}

function refreshAllSelects() {
  populateSupermarketSelect(document.getElementById('catalogSupermarketFilter'), { includeAll: true, allLabel: 'Todos', selected: state.catalogFilterSupermarket });
  populateCategorySelect(document.getElementById('listCategoryFilter'), { includeAll: true, allLabel: 'Todas las categorías', selected: state.listFilterCategory });
  populateCategorySelect(document.getElementById('catalogCategoryFilter'), { includeAll: true, allLabel: 'Todas', selected: state.catalogFilterCategory });

  const ps = document.getElementById('productSupermarket');
  const pc = document.getElementById('productCategory');
  const prevSuper = ps.value || 'mercadona';
  const prevCat = pc.value || 'fruta-verdura';
  populateSupermarketSelect(ps, { includeAll: false, selected: prevSuper });
  populateCategorySelect(pc, { includeAll: false, selected: prevCat });
}

function render() {
  renderSupermarketChips();
  syncFilterControls();
  renderListView();
  renderCatalogView();
  updateNavBadge();
}

/* ===========================
   CRUD PRODUCTOS
   =========================== */
function openProductModal(productId) {
  const modal = document.getElementById('productModal');
  const title = document.getElementById('productModalTitle');
  const form = document.getElementById('productForm');
  const deleteBtn = document.getElementById('btnDeleteProduct');
  const errorEl = document.getElementById('productFormError');
  errorEl.textContent = '';

  if (productId && !state.products.some(x => x.id === productId)) {
    showToast('Producto no encontrado.', 'error');
    return;
  }

  try {
    lastFocusedBeforeModal = document.activeElement;
    refreshAllSelects();

    if (productId) {
      const p = state.products.find(x => x.id === productId);
      state.editingProductId = p.id;
      title.textContent = 'Editar producto';
      document.getElementById('productId').value = p.id;
      document.getElementById('productName').value = p.name;
      document.getElementById('productSupermarket').value = p.supermarket;
      document.getElementById('productCategory').value = p.category;
      document.getElementById('productQuantity').value = p.quantity || '';
      showExistingPhoto(p.imageData || null);
      deleteBtn.hidden = false;
    } else {
      state.editingProductId = null;
      title.textContent = 'Nuevo producto';
      form.reset();
      document.getElementById('productId').value = '';
      // Defaults
      const superSel = document.getElementById('productSupermarket');
      const catSel = document.getElementById('productCategory');
      if (state.catalogFilterSupermarket !== '__all__') superSel.value = state.catalogFilterSupermarket;
      else superSel.value = 'mercadona';
      if (state.catalogFilterCategory !== '__all__') catSel.value = state.catalogFilterCategory;
      else catSel.value = 'fruta-verdura';
      clearPendingPhoto();
      state.pendingPhotoRemove = false; // clean slate
      deleteBtn.hidden = true;
    }

    modalScroll.lock();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      if (modal.classList.contains('open')) document.getElementById('productName').focus();
    }, 50);
  } catch (err) {
    console.warn('Error al abrir el formulario de producto:', err);
    closeProductModal();
    showToast('No se pudo abrir el formulario.', 'error');
  }
}

function closeProductModal() {
  const modal = document.getElementById('productModal');
  const wasOpen = modal.classList.contains('open');
  try {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    state.editingProductId = null;
    state.pendingPhotoDataUrl = null;
    state.pendingPhotoRemove = false;
    document.getElementById('productForm').reset();
    document.getElementById('productFormError').textContent = '';
    showExistingPhoto(null);
    document.getElementById('photoCamera').value = '';
    document.getElementById('photoGallery').value = '';
    document.getElementById('photoUrl').value = '';
  } catch (err) {
    console.warn('Error al limpiar el formulario de producto:', err);
  } finally {
    // Siempre liberar scroll/foco aunque falle el reseteo del formulario
    if (wasOpen) {
      try { modalScroll.unlock(); } catch (_e) { modalScroll.forceUnlock(); }
      restoreModalFocus();
    }
  }
}

async function saveProductFromForm(e) {
  e.preventDefault();
  const errorEl = document.getElementById('productFormError');
  errorEl.textContent = '';

  const name = document.getElementById('productName').value.trim();
  const supermarket = document.getElementById('productSupermarket').value;
  const category = document.getElementById('productCategory').value;
  const quantity = document.getElementById('productQuantity').value.trim();

  if (!name) { errorEl.textContent = 'El nombre es obligatorio.'; return; }
  if (!supermarket) { errorEl.textContent = 'Selecciona un supermercado.'; return; }
  if (!category) { errorEl.textContent = 'Selecciona una categoría.'; return; }

  const existing = state.editingProductId ? state.products.find(p => p.id === state.editingProductId) : null;

  let imageData = existing ? (existing.imageData || null) : null;
  if (state.pendingPhotoRemove) imageData = null;
  if (state.pendingPhotoDataUrl) imageData = state.pendingPhotoDataUrl;

  const product = {
    id: existing ? existing.id : uid(),
    name,
    supermarket,
    category,
    quantity,
    imageData,
    inList: existing ? !!existing.inList : false,
    bought: existing ? !!existing.bought : false,
    createdAt: existing ? existing.createdAt : nowIso(),
    updatedAt: nowIso()
  };

  try {
    await DB.putProduct(product);
    if (existing) {
      const idx = state.products.findIndex(p => p.id === product.id);
      if (idx >= 0) state.products[idx] = product;
      showToast('Producto actualizado.', 'success');
    } else {
      state.products.push(product);
      showToast('Producto creado.', 'success');
    }
    closeProductModal();
    render();
  } catch (err) {
    console.error(err);
    errorEl.textContent = 'No se pudo guardar. Revisa el espacio disponible del navegador.';
  }
}

async function deleteCurrentProduct() {
  const id = state.editingProductId;
  if (!id) return;
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  const ok = await showConfirm({
    title: 'Eliminar producto',
    message: '¿Seguro que quieres eliminar "' + p.name + '"? Esta acción no se puede deshacer.',
    okText: 'Eliminar',
    cancelText: 'Cancelar',
    danger: true,
    icon: '🗑️'
  });
  if (!ok) return;
  try {
    await DB.deleteProduct(id);
    state.products = state.products.filter(x => x.id !== id);
    closeProductModal();
    render();
    showToast('Producto eliminado.', 'success');
  } catch (err) {
    console.error(err);
    showToast('No se pudo eliminar el producto.', 'error');
  }
}

async function toggleProductInList(id) {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  p.inList = !p.inList;
  if (p.inList) {
    p.bought = false; // when adding back to list, start as pending
    p.addedToListAt = nowIso();
  } else {
    p.bought = false;
  }
  p.updatedAt = nowIso();
  try {
    await DB.putProduct(p);
  } catch (err) {
    console.error(err);
    showToast('No se pudo actualizar el producto.', 'error');
  }
  render();
}

async function toggleBought(id) {
  const p = state.products.find(x => x.id === id);
  if (!p || !p.inList) return;
  p.bought = !p.bought;
  p.updatedAt = nowIso();
  try {
    await DB.putProduct(p);
  } catch (err) {
    console.error(err);
    showToast('No se pudo actualizar.', 'error');
  }
  render();
}

async function clearCart() {
  const inList = state.products.filter(p => p.inList);
  if (inList.length === 0) {
    showToast('La lista ya está vacía.', 'info');
    return;
  }
  const boughtCount = inList.filter(p => p.bought).length;
  const pendingCount = inList.length - boughtCount;
  const ok = await showConfirm({
    title: 'Limpiar carrito',
    message: 'Se quitarán ' + inList.length + ' producto(s) de la lista de la compra (los productos seguirán en tu catálogo).\n\nPendientes: ' + pendingCount + ' · Comprados: ' + boughtCount,
    okText: 'Limpiar lista',
    cancelText: 'Cancelar',
    danger: false,
    icon: '🧹'
  });
  if (!ok) return;
  const now = nowIso();
  for (const p of inList) {
    p.inList = false;
    p.bought = false;
    p.updatedAt = now;
  }
  try {
    await DB.bulkPutProducts(inList);
    showToast('Lista vaciada. Tus productos siguen en el catálogo.', 'success', 3200);
  } catch (err) {
    console.error(err);
    showToast('No se pudo limpiar la lista.', 'error');
  }
  render();
}


/* ===========================
   AJUSTES: SUPERMERCADOS PERSONALIZADOS
   =========================== */
function renderCustomSupermarkets() {
  const container = document.getElementById('customSuperList');
  if (!state.customSupermarkets.length) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = state.customSupermarkets.map(s => {
    return '<div class="custom-super-item">' +
      '<span class="custom-super-dot" style="--dot: ' + escapeHtml(s.color) + '"></span>' +
      '<span class="custom-super-name" title="' + escapeHtml(s.name) + '">' + escapeHtml(s.name) + '</span>' +
      '<span class="custom-super-badge">Personalizado</span>' +
      '<button class="super-delete-btn" data-action="delete-super" data-id="' + escapeHtml(s.id) + '" aria-label="Eliminar ' + escapeHtml(s.name) + '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>' +
      '</button>' +
    '</div>';
  }).join('');
}

async function addCustomSupermarket() {
  const nameInput = document.getElementById('newSupermarketName');
  const colorInput = document.getElementById('newSupermarketColor');
  const name = nameInput.value.trim();
  const color = colorInput.value || '#6b7280';
  if (!name) {
    showToast('Escribe un nombre para el supermercado.', 'error');
    nameInput.focus();
    return;
  }
  const exists = getAllSupermarkets().some(s => s.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    showToast('Ya existe un supermercado con ese nombre.', 'error');
    return;
  }
  let id = 'custom-' + slugify(name);
  // ensure unique id
  const existingIds = new Set(getAllSupermarkets().map(s => s.id));
  let base = id;
  let n = 2;
  while (existingIds.has(id)) { id = base + '-' + n; n++; }

  state.customSupermarkets.push({ id, name, color, builtin: false });
  await DB.setSetting(STORAGE_KEY_CUSTOM_SUPERS, state.customSupermarkets);
  nameInput.value = '';
  colorInput.value = '#6b7280';
  renderCustomSupermarkets();
  refreshAllSelects();
  render();
  showToast('Supermercado añadido.', 'success');
}

async function deleteCustomSupermarket(id) {
  const superM = state.customSupermarkets.find(s => s.id === id);
  if (!superM) return;
  const affected = state.products.filter(p => p.supermarket === id).length;
  const msg = affected > 0
    ? 'Se eliminará "' + superM.name + '". Los ' + affected + ' producto(s) que lo usan pasarán a "Otros / Genérico".'
    : 'Se eliminará "' + superM.name + '".';
  const ok = await showConfirm({
    title: 'Eliminar supermercado',
    message: msg,
    okText: 'Eliminar',
    cancelText: 'Cancelar',
    danger: true,
    icon: '🗑️'
  });
  if (!ok) return;

  state.customSupermarkets = state.customSupermarkets.filter(s => s.id !== id);
  await DB.setSetting(STORAGE_KEY_CUSTOM_SUPERS, state.customSupermarkets);

  if (affected > 0) {
    const now = nowIso();
    const changed = [];
    for (const p of state.products) {
      if (p.supermarket === id) {
        p.supermarket = 'otros';
        p.updatedAt = now;
        changed.push(p);
      }
    }
    if (changed.length) await DB.bulkPutProducts(changed);
  }

  if (state.listFilterSupermarket === id) state.listFilterSupermarket = '__all__';
  if (state.catalogFilterSupermarket === id) state.catalogFilterSupermarket = '__all__';

  renderCustomSupermarkets();
  refreshAllSelects();
  render();
  showToast('Supermercado eliminado.', 'success');
}

/* ===========================
   EXPORTAR / IMPORTAR
   =========================== */
async function exportData() {
  try {
    const products = await DB.getAllProducts();
    const settings = await DB.getAllSettings();
    const payload = {
      format: 'mi-lista-compra',
      version: 1,
      appVersion: APP_VERSION,
      exportedAt: nowIso(),
      data: {
        products,
        settings
      }
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mi-lista-compra-backup-' + formatDateForFile() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad exportada (' + products.length + ' productos).', 'success', 3500);
  } catch (err) {
    console.error(err);
    showToast('No se pudo exportar la copia de seguridad.', 'error');
  }
}

// Acepta settings como objeto clave-valor (DB.getAllSettings: { customSupermarkets: [...] })
// o como array directo ([...]), conservando ids y colores válidos y evitando duplicados.
function normalizeImportedCustomSupermarkets(settings) {
  let rawList = null;
  if (Array.isArray(settings)) {
    rawList = settings;
  } else if (settings && typeof settings === 'object') {
    if (Array.isArray(settings[STORAGE_KEY_CUSTOM_SUPERS])) {
      rawList = settings[STORAGE_KEY_CUSTOM_SUPERS];
    } else if (settings.data && typeof settings.data === 'object') {
      return normalizeImportedCustomSupermarkets(settings.data);
    } else if (settings.settings && typeof settings.settings === 'object') {
      return normalizeImportedCustomSupermarkets(settings.settings);
    } else {
      rawList = Object.values(settings).find(
        (value) => Array.isArray(value) && value.some((item) => item && typeof item === 'object' && item.name)
      ) || null;
    }
  }
  if (!rawList) return [];

  const usedIds = new Set(DEFAULT_SUPERMARKETS.map((s) => s.id));
  const usedNames = new Set(DEFAULT_SUPERMARKETS.map((s) => s.name.toLowerCase()));
  const result = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || '').trim().slice(0, 40);
    if (!name) continue;
    const lowerName = name.toLowerCase();
    if (usedNames.has(lowerName)) continue;

    let color = typeof item.color === 'string' ? item.color.trim() : '';
    if (/^#[0-9a-fA-F]{3}$/.test(color)) {
      color = '#' + color.slice(1).split('').map((c) => c + c).join('');
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) color = '#6b7280';

    let id = String(item.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id) || usedIds.has(id)) {
      id = 'custom-' + slugify(name);
    }
    const baseId = id;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = baseId + '-' + suffix;
      suffix += 1;
    }
    usedIds.add(id);
    usedNames.add(lowerName);
    result.push({ id, name, color, builtin: false });
  }
  return result;
}

async function importDataFromFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch (e) {
      showToast('El archivo no es un JSON válido.', 'error');
      return;
    }

    // Accept our format or a raw array of products
    let products = null;
    let settings = null;

    if (payload && payload.format === 'mi-lista-compra' && payload.data) {
      products = Array.isArray(payload.data.products) ? payload.data.products : [];
      settings = payload.data.settings && typeof payload.data.settings === 'object' ? payload.data.settings : {};
    } else if (Array.isArray(payload)) {
      // Maybe a raw products array
      products = payload;
      settings = {};
    } else if (payload && Array.isArray(payload.products)) {
      products = payload.products;
      settings = payload.settings || {};
    } else {
      showToast('El archivo no tiene un formato compatible.', 'error');
      return;
    }

    // Basic validation/sanitization
    const cleanProducts = [];
    const seenIds = new Set();
    for (const raw of products) {
      if (!raw || typeof raw !== 'object') continue;
      const name = String(raw.name || '').trim();
      if (!name) continue;
      let id = String(raw.id || uid());
      if (seenIds.has(id)) id = uid();
      seenIds.add(id);
      cleanProducts.push({
        id,
        name: name.slice(0, 120),
        supermarket: String(raw.supermarket || 'otros'),
        category: String(raw.category || 'otros'),
        quantity: String(raw.quantity || '').slice(0, 60),
        imageData: typeof raw.imageData === 'string' && raw.imageData.startsWith('data:image') ? raw.imageData : null,
        inList: !!raw.inList,
        bought: !!raw.bought,
        createdAt: raw.createdAt || nowIso(),
        updatedAt: raw.updatedAt || nowIso()
      });
    }

    const ok = await showConfirm({
      title: 'Importar copia de seguridad',
      message: 'Se importarán ' + cleanProducts.length + ' producto(s). Esto reemplazará los datos actuales de este dispositivo.\n\n¿Quieres continuar?',
      okText: 'Importar',
      cancelText: 'Cancelar',
      danger: true,
      icon: '📥'
    });
    if (!ok) return;

    // Apply
    await DB.clearProducts();
    await DB.bulkPutProducts(cleanProducts);

    // Settings: solo supermercados personalizados (compatible con objeto clave-valor y array directo)
    const customSupers = normalizeImportedCustomSupermarkets(settings);
    await DB.setSetting(STORAGE_KEY_CUSTOM_SUPERS, customSupers);
    await DB.setSetting(STORAGE_KEY_SEEDED, true);

    state.customSupermarkets = customSupers;
    state.products = cleanProducts;
    state.listFilterSupermarket = '__all__';
    state.catalogFilterSupermarket = '__all__';
    state.catalogFilterCategory = '__all__';
    state.listFilterCategory = '__all__';

    refreshAllSelects();
    renderCustomSupermarkets();
    render();
    showToast('Importación completada: ' + cleanProducts.length + ' productos.', 'success', 3500);
  } catch (err) {
    console.error(err);
    showToast('No se pudo importar el archivo.', 'error');
  } finally {
    const input = document.getElementById('importFile');
    if (input) input.value = '';
  }
}


/* ===========================
   MODALES: AJUSTES
   =========================== */
function openSettingsModal() {
  const modal = document.getElementById('settingsModal');
  try {
    lastFocusedBeforeModal = document.activeElement;
    renderCustomSupermarkets();
    modalScroll.lock();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  } catch (err) {
    console.warn('Error al abrir ajustes:', err);
    closeSettingsModal();
    showToast('No se pudo abrir ajustes.', 'error');
  }
}

function closeSettingsModal() {
  const modal = document.getElementById('settingsModal');
  const wasOpen = modal.classList.contains('open');
  try {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.getElementById('importFile').value = '';
    document.getElementById('newSupermarketName').value = '';
  } finally {
    // El contador respeta si hay otros modales abiertos (p. ej. confirmación)
    if (wasOpen) {
      try { modalScroll.unlock(); } catch (_e) { modalScroll.forceUnlock(); }
      restoreModalFocus();
    }
  }
}

/* ===========================
   SEED (datos de ejemplo)
   =========================== */
async function seedIfNeeded() {
  const seeded = await DB.getSetting(STORAGE_KEY_SEEDED);
  if (seeded) return;

  const existing = await DB.getAllProducts();
  if (existing.length > 0) {
    await DB.setSetting(STORAGE_KEY_SEEDED, true);
    return;
  }

  const now = nowIso();
  const samples = [
    {
      id: uid(),
      name: 'Leche entera',
      supermarket: 'mercadona',
      category: 'lacteos',
      quantity: '6 bricks (1 L)',
      imageData: null,
      inList: true,
      bought: false,
      createdAt: now,
      updatedAt: now
    },
    {
      id: uid(),
      name: 'Tomate frito',
      supermarket: 'mercadona',
      category: 'conservas-aceites',
      quantity: '3 briks',
      imageData: null,
      inList: true,
      bought: false,
      createdAt: now,
      updatedAt: now
    },
    {
      id: uid(),
      name: 'Pechuga de pollo',
      supermarket: 'lidl',
      category: 'carniceria',
      quantity: '500 g',
      imageData: null,
      inList: false,
      bought: false,
      createdAt: now,
      updatedAt: now
    },
    {
      id: uid(),
      name: 'Manzanas Golden',
      supermarket: 'carrefour',
      category: 'fruta-verdura',
      quantity: '1 kg',
      imageData: null,
      inList: true,
      bought: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: uid(),
      name: 'Detergente lavadora',
      supermarket: 'alcampo',
      category: 'limpieza',
      quantity: '40 lavados',
      imageData: null,
      inList: false,
      bought: false,
      createdAt: now,
      updatedAt: now
    }
  ];

  await DB.bulkPutProducts(samples);
  await DB.setSetting(STORAGE_KEY_SEEDED, true);
}

/* ===========================
   CARGA INICIAL
   =========================== */
async function loadState() {
  const [products, customSupers] = await Promise.all([
    DB.getAllProducts(),
    DB.getSetting(STORAGE_KEY_CUSTOM_SUPERS)
  ]);
  state.products = Array.isArray(products) ? products : [];
  state.customSupermarkets = Array.isArray(customSupers) ? customSupers : [];

  // Sanity: ensure flags are booleans
  for (const p of state.products) {
    p.inList = !!p.inList;
    p.bought = !!p.bought;
    if (!p.inList) p.bought = false;
  }
}

/* ===========================
   EVENTOS
   =========================== */
function bindEvents() {
  // Bottom nav
  document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // Go to catalog from empty list
  document.getElementById('btnGoCatalogFromEmpty').addEventListener('click', () => switchView('catalog'));

  // Add product buttons
  document.getElementById('btnAddProduct').addEventListener('click', () => openProductModal(null));
  document.getElementById('btnAddProductFromEmpty').addEventListener('click', () => openProductModal(null));

  // Product modal
  document.getElementById('btnCloseProductModal').addEventListener('click', closeProductModal);
  document.getElementById('btnCancelProduct').addEventListener('click', closeProductModal);
  document.getElementById('productModalBackdrop').addEventListener('click', closeProductModal);
  document.getElementById('productForm').addEventListener('submit', saveProductFromForm);
  document.getElementById('btnDeleteProduct').addEventListener('click', deleteCurrentProduct);

  // Photo inputs
  document.getElementById('photoCamera').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    handlePhotoFile(file);
  });
  document.getElementById('photoGallery').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    handlePhotoFile(file);
  });
  document.getElementById('btnLoadPhotoUrl').addEventListener('click', handlePhotoUrl);
  document.getElementById('photoUrl').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handlePhotoUrl(); }
  });
  document.getElementById('btnRemovePhoto').addEventListener('click', clearPendingPhoto);

  // Settings modal
  document.getElementById('btnOpenSettings').addEventListener('click', openSettingsModal);
  document.getElementById('btnCloseSettings').addEventListener('click', closeSettingsModal);
  document.getElementById('settingsModalBackdrop').addEventListener('click', closeSettingsModal);

  // Settings actions
  document.getElementById('btnExport').addEventListener('click', exportData);
  document.getElementById('importFile').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    importDataFromFile(file);
  });
  document.getElementById('btnAddSupermarket').addEventListener('click', addCustomSupermarket);
  document.getElementById('newSupermarketName').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addCustomSupermarket(); }
  });

  // Custom supermarket delete (delegation)
  document.getElementById('customSuperList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="delete-super"]');
    if (btn) deleteCustomSupermarket(btn.dataset.id);
  });

  // List filters
  document.getElementById('listSupermarketChips').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-super-filter]');
    if (!chip) return;
    state.listFilterSupermarket = chip.dataset.superFilter;
    render();
  });
  document.getElementById('listCategoryFilter').addEventListener('change', (e) => {
    state.listFilterCategory = e.target.value;
    render();
  });
  document.getElementById('listGroupBy').addEventListener('change', (e) => {
    state.listGroupBy = e.target.value;
    render();
  });
  document.getElementById('listShowBought').addEventListener('change', (e) => {
    state.listShowBought = e.target.checked;
    render();
  });
  document.getElementById('btnClearCart').addEventListener('click', clearCart);

  // Catalog filters
  document.getElementById('catalogSearch').addEventListener('input', debounce((e) => {
    state.catalogSearch = e.target.value;
    render();
  }, 180));
  document.getElementById('catalogSearchClear').addEventListener('click', () => {
    state.catalogSearch = '';
    document.getElementById('catalogSearch').value = '';
    render();
  });
  document.getElementById('catalogSupermarketFilter').addEventListener('change', (e) => {
    state.catalogFilterSupermarket = e.target.value;
    render();
  });
  document.getElementById('catalogCategoryFilter').addEventListener('change', (e) => {
    state.catalogFilterCategory = e.target.value;
    render();
  });

  // Delegation: list container
  document.getElementById('listContainer').addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const id = actionEl.dataset.id;
    const action = actionEl.dataset.action;
    if (action === 'toggle-bought') toggleBought(id);
    else if (action === 'edit') openProductModal(id);
  });
  // Keyboard support for list item info/photo (Enter/Space)
  document.getElementById('listContainer').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    e.preventDefault();
    const id = actionEl.dataset.id;
    const action = actionEl.dataset.action;
    if (action === 'toggle-bought') toggleBought(id);
    else if (action === 'edit') openProductModal(id);
  });

  // Delegation: catalog grid
  document.getElementById('catalogGrid').addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-action="edit"]');
    if (editBtn) {
      e.preventDefault();
      e.stopPropagation();
      openProductModal(editBtn.dataset.id);
      return;
    }
    const toggleBtn = e.target.closest('[data-action="toggle-list"]');
    if (toggleBtn) {
      toggleProductInList(toggleBtn.dataset.id);
      return;
    }
  });

  // Global escape to close modals
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const confirmOpen = document.getElementById('confirmModal').classList.contains('open');
    if (confirmOpen) return; // confirm handles its own escape
    const productOpen = document.getElementById('productModal').classList.contains('open');
    const settingsOpen = document.getElementById('settingsModal').classList.contains('open');
    if (productOpen) closeProductModal();
    else if (settingsOpen) closeSettingsModal();
  });
}

/* ===========================
   SERVICE WORKER
   =========================== */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  const hadController = !!navigator.serviceWorker.controller;
  let reloadScheduled = false;
  let skipRequested = false;

  // Recarga controlada una sola vez cuando un SW nuevo toma el control
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadScheduled) return;
    if (!hadController && !skipRequested) return; // primera instalación: sin recarga innecesaria
    reloadScheduled = true;
    window.location.reload();
  });

  const requestSkipWaiting = (reg) => {
    if (!reg || !reg.waiting || skipRequested) return;
    skipRequested = true;
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
  };

  const register = async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      requestSkipWaiting(reg);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            requestSkipWaiting(reg);
          }
        });
      });
      if (navigator.onLine) reg.update().catch(() => {});
    } catch (err) {
      // Sin conexión al arrancar: no ensuciar la consola, se reintenta al volver la red
      if (navigator.onLine) console.warn('SW registration failed:', err);
    }
  };

  // Ruta relativa para que funcione también en subcarpetas
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);

  window.addEventListener('online', () => {
    navigator.serviceWorker.getRegistration()
      .then((reg) => {
        if (reg) {
          requestSkipWaiting(reg);
          reg.update().catch(() => {});
        } else {
          register();
        }
      })
      .catch(() => register());
  });
}

/* ===========================
   INIT
   =========================== */
async function init() {
  document.getElementById('appVersion').textContent = 'Versión ' + APP_VERSION;
  try {
    await DB.open();
    await seedIfNeeded();
    await loadState();
  } catch (err) {
    console.error('Error inicializando DB', err);
    showToast('Error al abrir la base de datos local. Prueba en otro navegador.', 'error', 5000);
  }

  refreshAllSelects();
  bindEvents();
  render();
  registerServiceWorker();
}

// Start
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
