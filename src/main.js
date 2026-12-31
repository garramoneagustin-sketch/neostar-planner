import './fonts.css';
import './styles.css';
import { supabase } from './supabase.js';

/* ------------------------------------------------------------------ */
/* Constantes                                                          */
/* ------------------------------------------------------------------ */
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const MES3 = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const BRANDS = [['neostarok','@neostarok'],['bydneostar','@bydneostar'],['jeepneostar','@jeepneostar'],['nissanenostar','@nissanenostar'],['neostar_honda','@neostar_honda'],['neostarusados','@neostarusados']];
const STAGES = ['Borrador','Revisión','Producción','Check final','Programado','Publicado'];
const STAGE_MSG = [
  'La pieza está en borrador. Todavía falta armarla.',
  'Lista para que el equipo la revise: aprobala o pedí cambios.',
  'Diseño y producción en marcha.',
  'Última revisión de textos, marca y datos antes de programar.',
  'Cargada y programada en la red.',
  'Ya está publicada.'
];
const FORMATS = { feed: ['Placa','Reel','Carrusel'], story: ['Story'] };
const CATS = ['Marca','Producto','Oferta','Plan de ahorro','Usados','Postventa','Comunidad','Institucional'];
const STATUS = { pendiente: 'Pendiente', aprobada: 'Aprobada', cambios: 'Cambios pedidos' };
const PH = ['#bef24f','#ffd02b','#ffb066','#ff8f6b','#8fd8cc','#bba9ff'];
const BUCKET = 'planner-media';
const colorOf = p => p.color || PH[hashN(p.id) % PH.length];
const IC = {
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 12"/>',
  out: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'
};

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */
const root = document.getElementById('root');
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(c));
  }
  return e;
}
function icon(n, s) {
  const e = document.createElement('span');
  e.className = 'ic';
  if (s) e.style.cssText = 'width:' + s + 'px;height:' + s + 'px';
  e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>';
  return e;
}
const now = new Date();
const ym = (y, m) => y + '-' + pad(m);
const lblDate = d => { if (!d) return ''; const [, m, dd] = d.split('-'); return dd + '-' + MES3[+m - 1]; };
const DOW3 = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const lblDateLong = d => { if (!d) return 'Sin fecha'; const [y, m, dd] = d.split('-').map(Number); return DOW3[new Date(y, m - 1, dd).getDay()] + ' ' + pad(dd) + '-' + MES3[m - 1]; };
const lblTime = t => new Date(t).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const brandName = k => (BRANDS.find(b => b[0] === k) || [, k])[1];
const hashN = s => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const imgUrl = path => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
function toast(msg) {
  const t = h('div', { role: 'status', style: 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#2b2b30;border:1px solid var(--line);padding:10px 16px;border-radius:10px;z-index:99;max-width:90vw' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 4500);
}
function friendlyError(msg) {
  if (/failed to fetch|network/i.test(msg || '')) return 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.';
  return msg || 'Ocurrió un error. Probá de nuevo.';
}
function fail(e, what) {
  console.error(e);
  const m = e && e.message ? e.message : '';
  toast((what || 'No se pudo guardar') + (/row-level security|permission/i.test(m) ? ': tu usuario no tiene permiso para esto.' : '. Probá de nuevo en unos segundos.'));
}
function debounce(fn, ms) { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; }

/* ------------------------------------------------------------------ */
/* Estado                                                              */
/* ------------------------------------------------------------------ */
const S = { brand: 'neostarok', y: now.getFullYear(), m: now.getMonth() + 1, view: 'feed', open: null };
try { Object.assign(S, JSON.parse(localStorage.getItem('planner.nav') || '{}'), { open: null }); } catch { /* sin almacenamiento */ }
const saveNav = () => { try { localStorage.setItem('planner.nav', JSON.stringify({ ...S, open: null })); } catch { /* sin almacenamiento */ } };

let session = null, profile = null, me = null, canWrite = false;
let fresh = false, loadErr = false;
let pieces = new Map(), notes = [], comments = [];
let names = {};
let channel = null;
let currentUser = undefined;

const curPieces = () => monthPieces(S.brand, S.y, S.m);
function monthPieces(brand, y, m) {
  const k = ym(y, m);
  return [...pieces.values()]
    .filter(p => !p.deleted_at && p.brand === brand && (p.date || '').startsWith(k))
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.created_at || '').localeCompare(b.created_at || ''));
}
const nameOf = id => names[id] || 'Alguien';
const firstName = n => (n || '').trim().split(/\s+/)[0];
const memberList = () => Object.entries(names).map(([id, n]) => ({ id, n: n && n.includes('@') ? n.split('@')[0] : n })).filter(m => m.n);
const escRe = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function mentionRe() {
  const ns = memberList().map(m => m.n).sort((a, b) => b.length - a.length).map(escRe);
  return ns.length ? new RegExp('@(' + ns.join('|') + ')(?![\\p{L}\\p{N}])', 'giu') : null;
}
function mentionIds(text) {
  const re = mentionRe(); if (!re) return [];
  const ms = memberList(), out = new Set();
  for (const m of text.matchAll(re)) { const f = ms.find(x => x.n.toLowerCase() === m[1].toLowerCase()); if (f && f.id !== me) out.add(f.id); }
  return [...out];
}
function richText(text) {
  const re = mentionRe(); if (!re) return [text];
  const out = []; let last = 0;
  for (const m of text.matchAll(re)) { out.push(text.slice(last, m.index), h('span', { class: 'mention', text: m[0] })); last = m.index + m[0].length; }
  out.push(text.slice(last)); return out;
}
function attachMentions(ta) {
  const pop = h('div', { class: 'mpop', hidden: true });
  ta.after(pop);
  const close = () => { pop.hidden = true; };
  ta.addEventListener('input', () => {
    const before = ta.value.slice(0, ta.selectionStart), m = before.match(/(^|\s)@([\p{L}\p{N}]*)$/u);
    if (!m) { close(); return; }
    const q = m[2].toLowerCase(), opts = memberList().filter(x => x.id !== me && x.n.toLowerCase().startsWith(q));
    if (!opts.length) { close(); return; }
    pop.replaceChildren(...opts.map(o => h('button', { type: 'button', class: 'mopt', text: '@' + o.n, onmousedown: e => {
      e.preventDefault();
      const start = ta.selectionStart - m[2].length - 1;
      ta.value = ta.value.slice(0, start) + '@' + o.n + ' ' + ta.value.slice(ta.selectionStart);
      ta.selectionStart = ta.selectionEnd = start + o.n.length + 2; close(); ta.focus();
    } })));
    pop.hidden = false;
  });
  ta.addEventListener('blur', () => setTimeout(close, 120));
  ta.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}
const initial = id => (nameOf(id) || '?').trim().charAt(0).toUpperCase() || '?';

/* ------------------------------------------------------------------ */
/* Pantallas de acceso                                                 */
/* ------------------------------------------------------------------ */
function brandBlock() {
  return h('div', { class: 'brand' }, h('img', { class: 'brand-logo', src: '/logo-neostar-blanco.png', alt: 'Neostar' }), h('small', { text: 'Planner de contenido' }));
}
function mountLogin(info) {
  unmountApp();
  const err = h('p', { class: 'msg-err', role: 'alert', hidden: true });
  const ok = h('p', { class: 'msg-ok', role: 'status', hidden: true });
  const email = h('input', { class: 'f', type: 'email', name: 'email', placeholder: 'Email', autocomplete: 'username', required: true });
  const pass = h('input', { class: 'f', type: 'password', name: 'password', placeholder: 'Contraseña', autocomplete: 'current-password', required: true });
  const show = (el, t) => { el.textContent = t || ''; el.hidden = !t; };
  if (info) show(ok, info);
  const form = h('form', { class: 'login-card', onsubmit: async e => {
    e.preventDefault(); show(err, ''); show(ok, '');
    const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
    if (error) show(err, /invalid login/i.test(error.message) ? 'Email o contraseña incorrectos.' : friendlyError(error.message));
  } },
    brandBlock(),
    h('h2', { text: 'Ingresar' }),
    email, pass,
    h('button', { class: 'btn pri', type: 'submit', text: 'Ingresar' }),
    h('button', { class: 'link-btn', type: 'button', text: 'Olvidé mi contraseña', onclick: async () => {
      show(err, ''); show(ok, '');
      if (!email.value.trim()) { show(err, 'Escribí tu email arriba y volvé a tocar «Olvidé mi contraseña».'); return; }
      const { error } = await supabase.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: window.location.origin + '/' });
      if (error) show(err, friendlyError(error.message));
      else show(ok, 'Si ese email tiene una cuenta, te mandamos un enlace para elegir una contraseña nueva. Revisá también el spam.');
    } }),
    ok, err);
  root.replaceChildren(h('div', { class: 'login-screen' }, form));
}
function mountSetPassword() {
  unmountApp();
  const err = h('p', { class: 'msg-err', role: 'alert', hidden: true });
  const form = h('form', { class: 'login-card', onsubmit: async e => {
    e.preventDefault();
    const p1 = form.password.value, p2 = form.password2.value;
    err.hidden = true;
    if (p1.length < 10) { err.textContent = 'La contraseña tiene que tener al menos 10 caracteres.'; err.hidden = false; return; }
    if (p1 !== p2) { err.textContent = 'Las dos contraseñas no coinciden.'; err.hidden = false; return; }
    const { error } = await supabase.auth.updateUser({ password: p1 });
    if (error) { err.textContent = friendlyError(error.message); err.hidden = false; return; }
    recovery = false;
    await handleSession((await supabase.auth.getSession()).data.session, true);
  } },
    brandBlock(),
    h('h2', { text: 'Elegí tu contraseña nueva' }),
    h('p', { class: 'muted', text: 'Usá al menos 10 caracteres. Mejor si mezclás letras, números y símbolos.' }),
    h('input', { class: 'f', type: 'password', name: 'password', placeholder: 'Contraseña nueva', autocomplete: 'new-password', minlength: '10', required: true }),
    h('input', { class: 'f', type: 'password', name: 'password2', placeholder: 'Repetí la contraseña', autocomplete: 'new-password', minlength: '10', required: true }),
    h('button', { class: 'btn pri', type: 'submit', text: 'Guardar contraseña' }), err);
  root.replaceChildren(h('div', { class: 'login-screen' }, form));
}
function mountNoAccess(msg) {
  unmountApp();
  root.replaceChildren(h('div', { class: 'login-screen' }, h('div', { class: 'login-card' },
    brandBlock(), h('h2', { text: 'Sin acceso al planner' }),
    h('p', { class: 'muted', text: msg }),
    h('button', { class: 'btn', type: 'button', onclick: () => supabase.auth.signOut(), text: 'Cerrar sesión' }))));
}

/* ------------------------------------------------------------------ */
/* Sesión                                                              */
/* ------------------------------------------------------------------ */
let recovery = false;
async function handleSession(s, force) {
  session = s;
  const uid = s ? s.user.id : null;
  if (!force && uid === currentUser) return;
  currentUser = uid;
  if (!s) { mountLogin(); return; }
  if (recovery) { mountSetPassword(); return; }
  const { data, error } = await supabase.from('planner_members').select('*').eq('id', uid).maybeSingle();
  if (error) { mountNoAccess('No se pudo leer tu perfil: ' + friendlyError(error.message)); return; }
  profile = data;
  const role = data && data.role;
  if (!role || !['admin', 'editor', 'viewer'].includes(role)) {
    mountNoAccess('Tu usuario todavía no tiene permiso para el planner. Pedile a un administrador que te habilite.');
    return;
  }
  me = uid;
  canWrite = role === 'admin' || role === 'editor';
  startApp();
}
async function initAuth() {
  let linkMsg = '';
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const code = hash.get('error_code');
    if (code) {
      linkMsg = code === 'otp_expired'
        ? 'El enlace venció o ya se usó. Pedí uno nuevo con «Olvidé mi contraseña».'
        : (hash.get('error_description') || 'No se pudo validar el enlace.').replace(/\+/g, ' ');
      window.history.replaceState(null, '', window.location.pathname);
    }
  } catch { /* sin acceso a la dirección */ }
  supabase.auth.onAuthStateChange((event, s) => {
    if (event === 'PASSWORD_RECOVERY') { recovery = true; handleSession(s, true); return; }
    handleSession(s);
  });
  const { data } = await supabase.auth.getSession();
  if (!data.session && linkMsg) { currentUser = null; mountLogin(linkMsg); return; }
  handleSession(data.session);
}

/* ------------------------------------------------------------------ */
/* Armado de la app                                                    */
/* ------------------------------------------------------------------ */
const APP_HTML = `
<header class="top">
  <div class="top-row">
    <div class="brandbox">
      <img class="brand-logo" src="/logo-neostar-blanco.png" alt="Neostar"/>
      <span class="sep"></span>
      <span class="app-name">Planner de contenido</span>
    </div>
    <div class="who-box"><span id="whoName"></span><button id="themeBtn" type="button"></button><button id="outBtn" type="button" aria-label="Cerrar sesión" title="Cerrar sesión"></button></div>
  </div>
  <div class="sub-row">
    <div class="accts" id="accts" role="tablist" aria-label="Cuenta"></div>
    <div class="nav">
      <a class="ib" id="prevM" role="button" tabindex="0" aria-label="Mes anterior"></a>
      <select id="monthSel" aria-label="Mes"></select>
      <select id="yearSel" aria-label="Año"></select>
      <a class="ib" id="nextM" role="button" tabindex="0" aria-label="Mes siguiente"></a>
      <button id="todayBtn" type="button"></button>
    </div>
  </div>
</header>
<main class="wrap" id="main">
  <div id="banner"></div>
  <section class="kpis" id="kpis" aria-label="Resumen del mes"></section>
  <div class="tools">
    <div class="seg" role="group" aria-label="Vista" id="seg"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="newsBtn" type="button" title="Cargas de archivos, cambios de estado, aprobaciones"></button><button class="btn ghost" id="trashBtn" type="button" title="Piezas eliminadas: se pueden restaurar"></button><button class="btn pri" id="newBtn" type="button"></button></div>
  </div>
  <div id="viewBox"></div>
  <section class="notes" aria-labelledby="notesH">
    <h2 id="notesH">Comentarios generales de la grilla</h2>
    <p class="hint">Para lo que es del mes entero y no de una pieza puntual. Lo de una pieza, mejor comentarlo adentro de la pieza.</p>
    <div id="notesList"></div>
    <textarea class="f" id="noteTxt" placeholder="Escribir un comentario sobre el mes…" aria-label="Comentario general"></textarea>
    <div class="row-end"><button class="btn pri" id="noteBtn" type="button">Comentar</button></div>
  </section>
</main>
<main class="wrap" id="detail" hidden></main>`;

function unmountApp() {
  if (channel) { supabase.removeChannel(channel); channel = null; }
  fresh = false; loadErr = false;
  pieces = new Map(); notes = []; comments = []; S.open = null;
}
function startApp() {
  unmountApp();
  root.innerHTML = APP_HTML;
  buildHeader();
  syncHeader();
  renderData();
  loadNames();
  loadPieces();
  loadNotes();
  loadNames(); loadCCounts(); loadNews();
  const sPieces = debounce(loadPieces, 250), sNotes = debounce(loadNotes, 250);
  const sComments = debounce(() => { loadCCounts(); loadNews(); if (S.open) loadComments(S.open); }, 250);
  channel = supabase.channel('planner-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'planner_pieces' }, sPieces)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'planner_comments' }, sComments)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'planner_notes' }, sNotes)
    .subscribe();
}

function buildHeader() {
  $('#accts').replaceChildren(...BRANDS.map(([k, n]) => h('button', { type: 'button', role: 'tab', 'data-k': k, text: n, onclick: () => { S.brand = k; go(); } })));
  const ms = $('#monthSel');
  ms.replaceChildren(...MESES.map((n, i) => h('option', { value: i + 1, text: n })));
  const ys = $('#yearSel');
  const y0 = now.getFullYear();
  ys.replaceChildren(...[...Array(7)].map((_, i) => h('option', { value: y0 - 2 + i, text: y0 - 2 + i })));
  $('#prevM').append(icon('left'));
  $('#nextM').append(icon('right'));
  $('#todayBtn').append(icon('cal'), ' Hoy');
  $('#newBtn').append(icon('plus'), ' Nueva pieza');
  $('#trashBtn').onclick = openTrash; syncTrash(); $('#newsBtn').onclick = openNews;
  const themeBtn = $('#themeBtn');
  const paintTheme = () => { const l = document.documentElement.dataset.theme === 'light'; themeBtn.replaceChildren(icon(l ? 'moon' : 'sun')); themeBtn.title = themeBtn.ariaLabel = l ? 'Pasar a modo oscuro' : 'Pasar a modo claro'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = l ? '#ffffff' : '#141416'; };
  themeBtn.style.cssText = 'width:40px;padding:0;justify-content:center';
  themeBtn.onclick = () => { const l = document.documentElement.dataset.theme !== 'light'; document.documentElement.dataset.theme = l ? 'light' : 'dark'; try { localStorage.setItem('planner_theme', l ? 'light' : 'dark'); } catch (e) {} paintTheme(); };
  paintTheme();
  $('#outBtn').append(icon('out'));
  $('#outBtn').style.cssText = 'width:40px;padding:0;justify-content:center';
  $('#whoName').textContent = (profile && (profile.full_name || profile.email)) || '';
  $('#seg').replaceChildren(...[['feed', 'Feed', 'grid'], ['stories', 'Grilla de stories', 'phone'], ['cal', 'Calendario', 'cal']]
    .map(([k, t, i]) => h('button', { type: 'button', 'data-v': k, onclick: () => { S.view = k; saveNav(); renderView(); syncHeader(); } }, icon(i), t)));
  ms.onchange = () => { S.m = +ms.value; go(); };
  ys.onchange = () => { S.y = +ys.value; go(); };
  const shift = d => { let m = S.m + d, y = S.y; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } S.m = m; S.y = y; go(); };
  const key = (el, f) => { el.onclick = f; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; };
  key($('#prevM'), () => shift(-1));
  key($('#nextM'), () => shift(1));
  $('#todayBtn').onclick = () => { S.y = now.getFullYear(); S.m = now.getMonth() + 1; go(); };
  $('#newBtn').onclick = () => openNew({});
  $('#noteBtn').onclick = postNote;
  $('#outBtn').onclick = () => supabase.auth.signOut();
}
function go() { saveNav(); syncHeader(); renderData(); }
function syncHeader() {
  document.querySelectorAll('#accts button').forEach(b => b.setAttribute('aria-selected', b.dataset.k === S.brand));
  $('#monthSel').value = S.m;
  $('#yearSel').value = S.y;
  document.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.view));
  $('#newBtn').hidden = !canWrite;
  $('#noteBtn').disabled = !canWrite;
  $('#noteTxt').disabled = !canWrite;
  $('#noteTxt').placeholder = canWrite ? 'Escribir un comentario sobre el mes…' : 'Tu usuario es de solo lectura.';
}
function banner(t) {
  const b = $('#banner');
  if (b) b.replaceChildren(...(t ? [h('div', { class: 'banner', role: 'status', text: t })] : []));
}

/* ------------------------------------------------------------------ */
/* Datos                                                               */
/* ------------------------------------------------------------------ */
async function loadNames() {
  const { data } = await supabase.from('planner_members').select('id,full_name,email');
  if (data) { for (const r of data) names[r.id] = r.full_name || r.email || ''; if (S.open) renderComments(); renderNotes(); }
}
async function needNames(ids) {
  if (ids.some(i => i && !(i in names))) await loadNames();
}
async function loadPieces() {
  const { data, error } = await supabase.from('planner_pieces').select('*').order('date', { ascending: true }).range(0, 4999);
  if (error) { loadErr = true; fresh = true; banner('No se pudieron cargar las piezas: ' + friendlyError(error.message)); }
  else { loadErr = false; fresh = true; banner(canWrite ? '' : 'Tu usuario es de solo lectura: podés mirar pero no cargar ni aprobar.'); pieces = new Map(data.map(p => [p.id, p])); needNames(data.map(p => p.created_by)); }
  if ($('#viewBox')) renderData();
}
let ccount = new Map();
async function loadCCounts() {
  const { data, error } = await supabase.from('planner_comments').select('piece_id,kind').in('kind', ['comment', 'change']).range(0, 9999);
  if (error) return;
  ccount = new Map(); data.forEach(c => ccount.set(c.piece_id, (ccount.get(c.piece_id) || 0) + 1));
  if ($('#viewBox')) renderData();
}
async function loadNotes() {
  const { data, error } = await supabase.from('planner_notes').select('*').order('created_at', { ascending: true });
  if (!error) { notes = data; needNames(notes.map(n => n.author_id)); if ($('#notesList')) renderNotes(); }
}
async function loadComments(id) {
  const { data, error } = await supabase.from('planner_comments').select('*').eq('piece_id', id).order('created_at', { ascending: true });
  if (error || S.open !== id) return;
  comments = data;
  renderComments();
  needNames(comments.map(c => c.author_id));
}
function renderData() {
  if (!$('#viewBox')) return;
  renderKpis(); renderView(); renderNotes(); syncHeader(); syncTrash(); syncNews();
  if (S.open) refreshDetail();
}

/* ------------------------------------------------------------------ */
/* Resumen y vistas                                                    */
/* ------------------------------------------------------------------ */
function renderKpis() {
  const l = curPieces();
  const a = l.filter(p => p.status === 'aprobada').length, c = l.filter(p => p.status === 'cambios').length, p = l.length - a - c;
  const pct = l.length ? Math.round(a / l.length * 100) : 0;
  const k = (t, v, cls, extra, kind) => h(kind ? 'button' : 'div', { class: 'kpi' + (kind ? ' kpi-b' : ''), type: kind ? 'button' : null, title: kind ? 'Ver la lista' : null, onclick: kind ? () => openList(kind) : null }, h('small', { text: t }), h('b', { class: cls, text: v }), extra);
  $('#kpis').replaceChildren(
    k('Aprobación del mes', pct + '%', 'c-acc', h('div', { class: 'bar' }, h('i', { style: 'width:' + pct + '%' }))),
    k('Aprobadas', a, 'c-ok', null, 'aprobada'), k('Pendientes', p, '', null, 'pendiente'), k('Cambios pedidos', c, 'c-warn', null, 'cambios'), k('Con comentarios', l.filter(x => ccount.get(x.id)).length, 'c-warn', null, 'comentarios'));
}
const NEWS_KEY = 'planner_news_seen';
let news = [];
const newsKind = c => c.kind === 'approve' ? 'aprobada' : c.kind === 'change' ? 'cambios'
  : (c.images && c.images.length) || /^(subió|creó la pieza)/.test(c.text || '') ? 'archivos'
  : c.kind === 'stage' && /^movió la pieza|^volvió la pieza/.test(c.text || '') ? 'estados' : c.kind === 'comment' ? 'comentarios' : 'otros';
async function loadNews() {
  const { data, error } = await supabase.from('planner_comments').select('id,piece_id,kind,text,images,author_id,created_at,mentions,edited_at').order('created_at', { ascending: false }).limit(150);
  if (error) return;
  const old = new Set(news.map(c => c.id)), first = !news.length;
  news = data;
  if (!first) data.filter(c => !old.has(c.id) && (c.mentions || []).includes(me)).forEach(c => browserNotify(c)); await needNames(data.map(c => c.author_id)); syncNews();
}
const newsUnread = () => { let seen = ''; try { seen = localStorage.getItem(NEWS_KEY) || ''; } catch (e) {} return news.filter(c => c.created_at > seen && c.author_id !== me && pieces.get(c.piece_id) && !pieces.get(c.piece_id).deleted_at).length; };
function syncNews() {
  const b = $('#newsBtn'); if (!b) return;
  const n = newsUnread();
  b.replaceChildren(icon('chat'), ' Novedades', n ? h('span', { class: 'nbadge', text: n > 99 ? '99+' : n }) : '');
  const mn = news.filter(c => (c.mentions || []).includes(me) && c.created_at > (localStorage.getItem(NEWS_KEY) || '')).length;
  document.title = (mn ? '(' + mn + ') ' : '') + document.title.replace(/^\(\d+\)\s*/, '');
}
function browserNotify(c) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const pc = pieces.get(c.piece_id);
    new Notification(nameOf(c.author_id) + ' te mencionó', { body: (pc && pc.title ? pc.title + ': ' : '') + (c.text || '').slice(0, 140), icon: '/icon-192.png', tag: c.id });
  } catch (e) {}
}
const NEWS_F = [['todo', 'Todo'], ['menciones', 'Menciones'], ['archivos', 'Archivos'], ['estados', 'Estados'], ['aprobada', 'Aprobadas'], ['cambios', 'Cambios pedidos'], ['comentarios', 'Comentarios']];
const NEWS_LBL = { archivos: 'Archivos', estados: 'Estado', aprobada: 'Aprobada', cambios: 'Cambios pedidos', comentarios: 'Comentario', otros: 'Edición' };
function openNews() {
  let seen = ''; try { seen = localStorage.getItem(NEWS_KEY) || ''; } catch (e) {}
  let f = 'todo';
  const box = h('div'), bar = h('div', { class: 'nfilters' }), list = h('div', { class: 'plist' });
  let close;
  const draw = () => {
    bar.replaceChildren(...NEWS_F.map(([k, t]) => h('button', { type: 'button', class: 'nf' + (f === k ? ' on' : ''), text: t, onclick: () => { f = k; draw(); } })));
    const rows = news.filter(c => { const p = pieces.get(c.piece_id); return p && !p.deleted_at && (f === 'todo' || (f === 'menciones' ? (c.mentions || []).includes(me) : newsKind(c) === f)); }).slice(0, 60);
    list.replaceChildren(...(rows.length ? rows.map(c => {
      const p = pieces.get(c.piece_id), k = newsKind(c), fresh = c.created_at > seen && c.author_id !== me;
      return h('button', { class: 'prow' + (fresh ? ' fresh' : ''), type: 'button', onclick: () => { close(); S.brand = p.brand; if (p.date) { const [y, m] = p.date.split('-').map(Number); S.y = y; S.m = m; } go(); openPiece(p.id); } },
        h('div', { style: 'min-width:0;flex:1;text-align:left' },
          h('div', {}, (c.mentions || []).includes(me) ? h('span', { class: 'ntag n-mencion', text: 'Te mencionó' }) : h('span', { class: 'ntag n-' + k, text: NEWS_LBL[k] }), h('b', { text: ' ' + nameOf(c.author_id) }), ' ' + (c.text || (c.images && c.images.length ? 'adjuntó ' + c.images.length + ' imagen(es)' : ''))),
          h('div', { class: 'psub', text: (p.title || 'Pieza') + ' · ' + brandName(p.brand) + ' · ' + lblTime(c.created_at) })));
    }) : [h('p', { style: 'color:var(--muted);margin:0', text: 'No hay novedades en esta categoría.' })]));
  };
  const perm = ('Notification' in window && Notification.permission === 'default') ? h('button', { class: 'btn', type: 'button', style: 'margin-bottom:12px', text: 'Activar avisos del navegador cuando me mencionen', onclick: async () => { try { await Notification.requestPermission(); } catch (e) {} perm.remove(); } }) : null;
  box.append(...(perm ? [perm] : []), bar, list); draw();
  close = modal('Novedades', box, cl => [h('button', { class: 'btn ghost', type: 'button', text: 'Cerrar', onclick: cl })]);
  try { localStorage.setItem(NEWS_KEY, new Date().toISOString()); } catch (e) {}
  syncNews();
}
const LISTT = { aprobada: 'Aprobadas', pendiente: 'Pendientes', cambios: 'Cambios pedidos', comentarios: 'Con comentarios' };
async function openList(kind) {
  const l = curPieces().filter(x => kind === 'comentarios' ? ccount.get(x.id) : (x.status || 'pendiente') === kind);
  const box = h('div');
  const needC = kind === 'cambios' || kind === 'comentarios';
  let cm = {};
  if (needC && l.length) {
    const { data } = await supabase.from('planner_comments').select('*').in('piece_id', l.map(x => x.id)).in('kind', ['comment', 'change']).order('created_at', { ascending: true }).range(0, 9999);
    (data || []).forEach(c => (cm[c.piece_id] = cm[c.piece_id] || []).push(c));
    await needNames((data || []).map(c => c.author_id));
  }
  const brandName = b => (BRANDS.find(x => x[0] === b) || [, b])[1];
  const thumb = p => { const t = h('div', { class: 'lthumb', style: 'background:' + colorOf(p) }); if (p.images && p.images[0]) t.append(h('img', { src: imgUrl(p.images[0]), alt: '', loading: 'lazy' })); return t; };
  const showList = () => box.replaceChildren(l.length ? h('div', { class: 'plist' }, l.map(p => {
    const last = (cm[p.id] || []).slice(-1)[0];
    return h('button', { class: 'prow', type: 'button', onclick: () => showOne(p) }, thumb(p),
      h('div', { style: 'min-width:0;flex:1;text-align:left' }, h('b', { text: p.title || 'Pieza' }),
        h('div', { class: 'psub', text: brandName(p.brand) + ' · ' + lblDateLong(p.date) + ' · ' + (p.type === 'story' ? 'Story' : 'Feed') }),
        last ? h('div', { class: 'plast', text: nameOf(last.author_id) + ': ' + (last.text || '(imagen)') }) : null),
      cm[p.id] ? h('span', { class: 'cmt-b' }, icon('chat', 12), ' ' + cm[p.id].length) : null);
  })) : h('p', { style: 'color:var(--muted);margin:0', text: 'No hay piezas en esta lista este mes.' }));
  const showOne = p => {
    box.replaceChildren(
      h('button', { class: 'btn ghost', type: 'button', style: 'margin-bottom:12px', onclick: showList }, icon('left'), 'Volver a la lista'),
      h('div', { class: 'pone', 'data-id': p.id }, thumb(p),
        h('div', { style: 'min-width:0' }, h('h3', { style: 'margin:0 0 4px', text: p.title || 'Pieza' }),
          h('div', { class: 'psub', text: brandName(p.brand) + ' · ' + lblDateLong(p.date) + ' · ' + STAGES[p.stage || 0] }),
          h('span', { class: 'pill ' + (p.status || 'pendiente'), text: STATUS[p.status || 'pendiente'] }))),
      (p.images || []).length > 1 ? h('div', { class: 'imgs' }, p.images.slice(1).map(i => h('img', { src: imgUrl(i), alt: '' }))) : null,
      p.caption ? h('p', { class: 'txt', style: 'white-space:pre-wrap', text: p.caption }) : (p.idea ? h('p', { class: 'txt', style: 'white-space:pre-wrap;color:var(--muted)', text: p.idea }) : null),
      h('h4', { style: 'margin:14px 0 8px', text: 'Cambios pedidos y comentarios' }),
      ...((cm[p.id] || []).length ? cm[p.id].map(c => comment(c)) : [h('p', { style: 'color:var(--muted);margin:0', text: 'Sin comentarios.' })]));
  };
  showList();
  modal(LISTT[kind] + ' (' + l.length + ')', box, close => [
    h('button', { class: 'btn ghost', type: 'button', text: 'Cerrar', onclick: close }),
    h('button', { class: 'btn pri', type: 'button', text: 'Abrir pieza', onclick: () => { const cur = box.querySelector('.pone'); const id = cur && cur.dataset.id; if (id) { close(); openPiece(id); } else toast('Elegí una pieza de la lista.'); } })]);
}
function tile(p, i) {
  const t = h('div', { class: 'tile', style: 'background:' + colorOf(p) });
  if (p.images && p.images[0]) t.append(h('img', { src: imgUrl(p.images[0]), alt: p.title || 'Pieza', loading: 'lazy' }));
  else t.append(p.title || 'Pieza ' + (i + 1));
  return t;
}
function card(p, i) {
  return h('button', { class: 'card', type: 'button', 'data-id': p.id, onclick: () => openPiece(p.id), 'aria-label': 'Abrir ' + (p.title || 'pieza') },
    tile(p, i),
    h('p', { class: 'ctitle', text: p.title || 'Sin título' }),
    h('div', { class: 'meta' }, h('span', { class: 'tag', text: p.format || '' }), p.category ? h('span', { class: 'tag cat', text: p.category }) : null),
    h('div', { class: 'cmeta' }, h('span', { class: 'pubdate', title: 'Fecha de publicación' }, icon('cal', 13), ' ', lblDateLong(p.date)), h('span', { class: 'pill ' + (p.status || 'pendiente'), text: STATUS[p.status || 'pendiente'] })),
    h('div', { class: 'cmeta' }, h('span', { class: 'stg', text: STAGES[p.stage || 0] }), ccount.get(p.id) ? h('span', { class: 'cmt-b', title: 'Comentarios del equipo' }, icon('chat', 12), ' ' + ccount.get(p.id)) : null, p.copy_ok ? h('span', { class: 'copyok-b', title: 'Copy aprobado' }, icon('check', 12), ' Copy OK') : null));
}
const emptyBox = msg => h('div', { class: 'empty' }, h('p', { text: msg }),
  canWrite ? h('button', { class: 'btn pri', type: 'button', onclick: () => openNew({}) }, icon('plus'), 'Cargar una pieza') : null);
function renderView() {
  const box = $('#viewBox');
  if (!fresh && !pieces.size && !loadErr) { box.replaceChildren(h('div', { class: 'empty', text: 'Cargando piezas…' })); return; }
  const all = curPieces();
  if (S.view === 'cal') { box.replaceChildren(calendar(all)); return; }
  const type = S.view === 'stories' ? 'story' : 'feed';
  const l = all.filter(p => (p.type || 'feed') === type);
  if (!l.length) { box.replaceChildren(emptyBox(type === 'story' ? 'Todavía no hay stories este mes.' : 'Todavía no hay piezas de feed este mes.')); return; }
  const g = h('div', { class: 'grid' + (type === 'story' ? ' st' : '') }, l.map((p, i) => card(p, i)));
  if (canWrite) enableGridDnD(g, l);
  box.replaceChildren(g);
}

/* Arrastrar y soltar (puntero: mouse y dedo). La grilla se reordena y las fechas de salida se reacomodan solas */
function dnd(root, { itemSel, targetSel, onDrop }) {
  root.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const item = e.target.closest(itemSel); if (!item) return;
    const touch = e.pointerType !== 'mouse';
    const sx = e.clientX, sy = e.clientY, r = item.getBoundingClientRect(), ox = sx - r.left, oy = sy - r.top;
    let dragging = false, ghost = null, hover = null, timer = null, x = sx, y = sy;
    const setHover = t => { if (hover === t) return; if (hover) hover.classList.remove('over'); hover = t; if (hover) hover.classList.add('over'); };
    const place = () => { if (ghost) ghost.style.transform = 'translate(' + (x - ox) + 'px,' + (y - oy) + 'px) rotate(2deg)'; };
    const begin = () => {
      dragging = true; item.classList.add('dragging'); document.body.classList.add('dnd');
      ghost = item.cloneNode(true); ghost.classList.add('dndghost'); ghost.removeAttribute('data-id');
      ghost.style.width = r.width + 'px'; document.body.append(ghost); place();
    };
    const onMove = ev => {
      x = ev.clientX; y = ev.clientY;
      if (!dragging) {
        if (Math.hypot(x - sx, y - sy) > (touch ? 8 : 5)) { if (touch) end(true); else begin(); }
        return;
      }
      ev.preventDefault(); place();
      const el = document.elementFromPoint(x, y);
      const t = el && el.closest(targetSel);
      setHover(t && t !== item ? t : null);
    };
    const block = ev => { if (dragging) ev.preventDefault(); };
    const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
    function end(cancel) {
      clearTimeout(timer);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      document.removeEventListener('touchmove', block);
      const target = hover, was = dragging;
      setHover(null); dragging = false;
      if (ghost) ghost.remove();
      item.classList.remove('dragging'); document.body.classList.remove('dnd');
      if (was) { item.addEventListener('click', swallow, { capture: true, once: true }); setTimeout(() => item.removeEventListener('click', swallow, true), 0); }
      return !cancel && was ? target : null;
    }
    const onUp = () => { const t = end(false); if (t) onDrop(item, t); };
    const onCancel = () => end(true);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    document.addEventListener('touchmove', block, { passive: false });
    if (touch) timer = setTimeout(begin, 350);   // en el celular: mantener apretado para arrastrar
  });
}
function enableGridDnD(g, list) {
  dnd(g, {
    itemSel: '.card', targetSel: '.card',
    onDrop: (item, target) => {
      const from = list.findIndex(p => p.id === item.dataset.id), to = list.findIndex(p => p.id === target.dataset.id);
      if (from < 0 || to < 0 || from === to) return;
      const dates = list.map(p => p.date);                     // los "casilleros" de fecha quedan fijos
      const order = list.slice(); order.splice(to, 0, order.splice(from, 1)[0]);
      const changes = [];
      order.forEach((p, k) => { if (p.date !== dates[k]) changes.push([p, dates[k]]); });
      if (changes.length) moveDates(changes);
      else toast('Esas piezas tienen la misma fecha: cambiá el día desde la pieza o desde el calendario.');
    }
  });
}
async function moveDates(changes) {
  for (const [p, d] of changes) pieces.set(p.id, { ...pieces.get(p.id), date: d });
  renderData();
  const res = await Promise.all(changes.map(([p, d]) => supabase.from('planner_pieces').update({ date: d }).eq('id', p.id)));
  const bad = res.find(r => r.error);
  if (bad) { fail(bad.error, 'No se pudo mover la pieza'); loadPieces(); return; }
  await supabase.from('planner_comments').insert(changes.map(([p, d]) => ({ piece_id: p.id, kind: 'stage', text: 'cambió la fecha de publicación a ' + lblDateLong(d), author_id: me })));
  toast(changes.length > 1 ? 'Fechas reacomodadas' : 'Fecha actualizada');
}
function calendar(all) {
  const first = new Date(S.y, S.m - 1, 1), lead = (first.getDay() + 6) % 7, days = new Date(S.y, S.m, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const byDay = {};
  all.forEach(p => { const d = +(p.date || '').slice(8, 10); (byDay[d] = byDay[d] || []).push(p); });
  const isToday = d => d && S.y === now.getFullYear() && S.m === now.getMonth() + 1 && d === now.getDate();
  const g = h('div', { class: 'cg' }, ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(n => h('div', { class: 'dow', text: n })));
  for (const d of cells) {
    if (!d) { g.append(h('div', { class: 'day off' })); continue; }
    const date = ym(S.y, S.m) + '-' + pad(d);
    const cell = h('div', { class: 'day' + (isToday(d) ? ' today' : ''), 'data-date': date },
      h('div', { class: 'n' }, h('span', { text: d }), canWrite ? h('button', { class: 'add', type: 'button', 'aria-label': 'Nueva pieza el ' + d, onclick: () => openNew({ date }) }, icon('plus', 12)) : null),
      (byDay[d] || []).map(p => h('button', { class: 'chip ' + (p.status || 'pendiente') + (p.copy_ok ? ' cok' : '') + (ccount.get(p.id) ? ' hascm' : ''), type: 'button', title: (p.copy_ok ? '✓ Copy OK · ' : '') + p.title, 'data-id': p.id, onclick: () => openPiece(p.id) },
        icon(p.type === 'story' ? 'phone' : 'image'), h('span', { class: 't', text: p.title || p.format }))));
    g.append(cell);
  }
  if (canWrite) dnd(g, {
    itemSel: '.chip', targetSel: '.day[data-date]',
    onDrop: (item, day) => { const pc = pieces.get(item.dataset.id); if (pc && pc.date !== day.dataset.date) moveDates([[pc, day.dataset.date]]); }
  });
  return h('section', { class: 'cal' }, h('h2', { text: MESES[S.m - 1] + ' ' + S.y }), h('div', { class: 'calscroll' }, g));
}

/* ------------------------------------------------------------------ */
/* Comentarios generales del mes                                       */
/* ------------------------------------------------------------------ */
function renderNotes() {
  const list = $('#notesList');
  if (!list) return;
  const k = ym(S.y, S.m);
  const l = notes.filter(n => n.brand === S.brand && n.ym === k);
  list.replaceChildren(...(l.length ? l.map(n => comment({ kind: 'comment', text: n.text, author_id: n.author_id, created_at: n.created_at, images: [] }))
    : [h('p', { style: 'color:var(--muted);margin:0 0 12px', text: 'Todavía no hay comentarios.' })]));
}
async function postNote() {
  const ta = $('#noteTxt'), text = ta.value.trim();
  if (!text || !canWrite) return;
  const b = $('#noteBtn'); b.disabled = true;
  const { error } = await supabase.from('planner_notes').insert({ brand: S.brand, ym: ym(S.y, S.m), text, author_id: me });
  if (error) fail(error); else { ta.value = ''; loadNotes(); }
  b.disabled = !canWrite;
}
function comment(c, act) {
  const ev = c.kind && c.kind !== 'comment' && c.kind !== 'change';
  const txt = h('div', { style: 'min-width:0' });
  const isMine = c.author_id === me && !ev, isAdmin = profile && profile.role === 'admin';
  const canDel = act && canWrite && !ev && (isMine || isAdmin), canEdit = act && canWrite && isMine;
  const body = () => txt.replaceChildren(
    c.text ? h('p', { class: 'txt' }, ...richText(c.text)) : null,
    c.edited_at ? h('span', { class: 'when', text: '(editado)' }) : null,
    c.images && c.images.length ? h('div', { class: 'imgs' }, c.images.map(i => h('img', { src: imgUrl(i), alt: 'Imagen adjunta' }))) : null);
  const edit = () => {
    const ta = h('textarea', { class: 'f', style: 'min-height:64px;width:100%', maxlength: '4000' }); ta.value = c.text || '';
    const save = h('button', { class: 'btn pri', type: 'button', text: 'Guardar', onclick: async () => {
      const v = ta.value.trim(); if (!v && !(c.images && c.images.length)) { toast('El comentario no puede quedar vacío.'); return; }
      save.disabled = true;
      const { error } = await supabase.from('planner_comments').update({ text: v, mentions: mentionIds(v) }).eq('id', c.id);
      if (error) { fail(error, 'No se pudo editar el comentario'); save.disabled = false; return; }
      toast('Comentario editado.'); if (S.open) loadComments(S.open); loadNews();
    } });
    txt.replaceChildren(ta, h('div', { style: 'display:flex;gap:8px;margin-top:6px' }, save, h('button', { class: 'btn ghost', type: 'button', text: 'Cancelar', onclick: body })));
    attachMentions(ta); ta.focus();
  };
  const del = () => confirmBox('Eliminar comentario', 'Se borra este comentario. No se puede deshacer.', 'Eliminar', async () => {
    const { error } = await supabase.from('planner_comments').delete().eq('id', c.id);
    if (error) { fail(error, 'No se pudo eliminar el comentario'); return; }
    toast('Comentario eliminado.'); if (S.open) loadComments(S.open); loadCCounts(); loadNews();
  });
  const tools = (canEdit || canDel) ? h('span', { class: 'cm-act' },
    canEdit ? h('button', { type: 'button', class: 'cm-b', title: 'Editar comentario', onclick: edit, text: 'Editar' }) : null,
    canDel ? h('button', { type: 'button', class: 'cm-b', title: 'Eliminar comentario', onclick: del, text: 'Eliminar' }) : null) : null;
  body();
  return h('div', { class: 'cm' + (ev ? ' ev' : '') }, h('div', { class: 'av', text: initial(c.author_id) }),
    h('div', { style: 'min-width:0;flex:1' },
      h('div', {}, h('span', { class: 'who', text: nameOf(c.author_id) }), h('span', { class: 'when', text: lblTime(c.created_at) }),
        c.kind === 'change' ? h('span', { class: 'pill cambios', style: 'margin-left:8px', text: 'Pidió cambios' }) : null, tools),
      txt));
}

/* ------------------------------------------------------------------ */
/* Imágenes                                                            */
/* ------------------------------------------------------------------ */
async function shrink(f) {
  try {
    const bmp = await createImageBitmap(f), sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (sc === 1 && f.size < 1.5e6) return f;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || f), 'image/jpeg', .86));
  } catch { return f; }
}
async function uploadImages(files, brand) {
  const out = [];
  if (!canWrite) { toast('Tu usuario no puede subir imágenes.'); return out; }
  for (const f of files) {
    if (!f.type.startsWith('image/')) continue;
    const blob = await shrink(f);
    const type = blob.type || f.type;
    const ext = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : type === 'image/gif' ? 'gif' : 'jpg';
    const path = (brand || S.brand) + '/' + crypto.randomUUID() + '.' + ext;
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type, cacheControl: '31536000' });
    if (error) toast('No se pudo subir ' + f.name + ': ' + friendlyError(error.message)); else out.push(path);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Modales                                                             */
/* ------------------------------------------------------------------ */
function modal(title, body, actions) {
  const ov = h('div', { style: 'position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:50;display:grid;place-items:center;padding:16px;overflow:auto', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  const close = () => { ov.remove(); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  ov.append(h('div', { style: 'background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:22px;width:min(560px,100%);max-height:calc(100% - 8px);overflow:auto' },
    h('h2', { style: 'margin:0 0 16px;font-size:18px', text: title }), body, h('div', { class: 'row-end', style: 'margin-top:18px' }, actions(close))));
  document.body.append(ov);
  return close;
}
const field = (label, el) => h('label', { style: 'display:block;margin-bottom:12px;font-size:13px;color:var(--muted);font-weight:600' }, label, h('div', { style: 'margin-top:4px;color:var(--text);font-weight:400' }, el));
function openNew(pre) {
  if (!canWrite) return;
  const date = pre.date || (S.y === now.getFullYear() && S.m === now.getMonth() + 1 ? now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) : ym(S.y, S.m) + '-01');
  const brand = h('select', { class: 'f', id: 'n-brand' }, BRANDS.map(([k, n]) => h('option', { value: k, text: n, selected: k === S.brand })));
  const type = h('select', { class: 'f', id: 'n-type' }, h('option', { value: 'feed', text: 'Feed' }), h('option', { value: 'story', text: 'Story' }));
  const fmt = h('select', { class: 'f', id: 'n-fmt' });
  const fillFmt = () => fmt.replaceChildren(...FORMATS[type.value].map(f => h('option', { value: f, text: f })));
  fillFmt(); type.onchange = fillFmt;
  const cat = h('select', { class: 'f', id: 'n-cat' }, h('option', { value: '', text: 'Sin categoría' }), CATS.map(c => h('option', { value: c, text: c })));
  const dt = h('input', { class: 'f', id: 'n-date', type: 'date', value: date });
  const ttl = h('input', { class: 'f', id: 'n-title', type: 'text', placeholder: 'Ej: Nueva Kicks, test drive de la semana', maxlength: '120' });
  const cap = h('textarea', { class: 'f', id: 'n-cap', placeholder: 'Texto de la publicación, hashtags, CTA…' });
  const files = h('input', { class: 'f', id: 'n-files', type: 'file', accept: 'image/*', multiple: true });
  const err = h('p', { style: 'color:#f08a7a;margin:0;font-size:13px;min-height:18px' });
  const body = h('div', {},
    h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:12px' }, field('Cuenta', brand), field('Fecha de publicación', dt)),
    h('div', { style: 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px' }, field('Tipo', type), field('Formato', fmt), field('Categoría', cat)),
    field('Título interno', ttl), field('Copy', cap), field('Imagen (opcional)', files), err);
  setTimeout(() => ttl.focus(), 30);
  modal('Nueva pieza', body, close => {
    const save = h('button', { class: 'btn pri', type: 'button', text: 'Crear pieza' });
    save.onclick = async () => {
      if (!ttl.value.trim()) { err.textContent = 'Poné un título para ubicar la pieza.'; ttl.focus(); return; }
      if (!dt.value) { err.textContent = 'Elegí la fecha de publicación.'; return; }
      save.disabled = true; save.textContent = 'Guardando…';
      const imgs = files.files && files.files.length ? await uploadImages([...files.files], brand.value) : [];
      const { data: made, error } = await supabase.from('planner_pieces').insert({
        brand: brand.value, type: type.value, format: fmt.value, category: cat.value,
        title: ttl.value.trim(), caption: cap.value.trim(), date: dt.value, images: imgs, created_by: me
      }).select('id').single();
      if (!error && made) await supabase.from('planner_comments').insert({ piece_id: made.id, kind: 'stage', text: 'creó la pieza' + (imgs.length ? ' con ' + imgs.length + ' imagen' + (imgs.length > 1 ? 'es' : '') : ''), author_id: me });
      if (error) { fail(error, 'No se pudo crear la pieza'); save.disabled = false; save.textContent = 'Crear pieza'; return; }
      const [y, m] = dt.value.split('-').map(Number);
      S.brand = brand.value; S.y = y; S.m = m;
      if (type.value === 'story' && S.view === 'feed') S.view = 'stories';
      if (type.value === 'feed' && S.view === 'stories') S.view = 'feed';
      close(); go(); loadPieces();
    };
    return [h('button', { class: 'btn ghost', type: 'button', text: 'Cancelar', onclick: close }), save];
  });
}
function confirmBox(title, msg, okText, fn) {
  modal(title, h('p', { style: 'margin:0;color:var(--muted)', text: msg }), close => [
    h('button', { class: 'btn ghost', type: 'button', text: 'Cancelar', onclick: close }),
    h('button', { class: 'btn pri', type: 'button', text: okText, onclick: async () => { close(); await fn(); } })]);
}

/* ------------------------------------------------------------------ */
/* Detalle de pieza                                                    */
/* ------------------------------------------------------------------ */
const D = {};
function openPiece(id) {
  if (!S.open) { try { history.pushState({ piece: id }, '', location.pathname + location.search); } catch (e) {} }
  S.open = id; $('#main').hidden = true; $('#detail').hidden = false; window.scrollTo(0, 0);
  buildDetail(id); comments = []; loadComments(id);
}
function closeDetail(fromPop) {
  const was = S.open;
  S.open = null; comments = [];
  const d = $('#detail'), m = $('#main');
  if (d) { d.hidden = true; d.replaceChildren(); }
  if (m) m.hidden = false;
  if (was && fromPop !== true && history.state && history.state.piece) { try { history.back(); } catch (e) {} }
  try { renderData(); } catch (e) { console.error(e); }
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', () => { if (S.open) closeDetail(true); });
function buildDetail(id) {
  const p = pieces.get(id);
  if (!p) { closeDetail(); return; }
  const list = curPieces(), i = list.findIndex(x => x.id === id);
  const nav = d => { const t = list[i + d]; if (t) { S.open = t.id; buildDetail(t.id); comments = []; loadComments(t.id); window.scrollTo(0, 0); } };
  D.media = h('div', { style: 'min-width:0' });
  D.tags = h('div', { class: 'meta', style: 'margin:0;align-items:center' });
  const sel = (label, onch) => h('select', { class: 'f', 'aria-label': label, title: label, style: 'width:auto;padding:4px 8px', onchange: onch });
  D.selType = sel('Tipo de contenido', () => { const q = pieces.get(S.open); if (!q) return; const t = D.selType.value; if (t === (q.type || 'feed')) return; const f = FORMATS[t][0]; upd({ type: t, format: f }); event('stage', 'cambió el tipo de contenido a ' + (t === 'story' ? 'Story' : 'Feed') + ' · ' + f); });
  D.selFmt = sel('Formato', () => { const q = pieces.get(S.open); if (!q || D.selFmt.value === q.format) return; const f = D.selFmt.value; upd({ format: f }); event('stage', 'cambió el formato a ' + f); });
  D.selCat = sel('Categoría', () => { const q = pieces.get(S.open); if (!q || D.selCat.value === (q.category || '')) return; const c = D.selCat.value; upd({ category: c }); event('stage', 'cambió la categoría a ' + (c || 'sin categoría')); });
  D.pill = h('span', { class: 'pill' });
  D.date = h('input', { class: 'f', type: 'date', id: 'd-date', style: 'width:auto;padding:6px 10px', onchange: () => D.date.value && upd({ date: D.date.value }) });
  D.title = h('input', { class: 'f', type: 'text', id: 'd-title', maxlength: '120', 'aria-label': 'Título', style: 'font-weight:700;font-size:17px', onchange: () => D.title.value.trim() && upd({ title: D.title.value.trim() }) });
  D.idea = h('textarea', { class: 'f', id: 'd-idea', 'aria-label': 'Bajada de la idea', style: 'min-height:200px', placeholder: 'Bajada o desarrollo de la idea: gancho, qué se ve, cómo se ejecuta…', onchange: () => upd({ idea: D.idea.value.trim() }) });
  D.refs = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
  D.ideaDet = h('details', { class: 'ideadet', style: 'border:1px solid var(--line);border-radius:12px;padding:10px 12px' },
    D.sum = h('summary', { style: 'cursor:pointer;font-weight:700', text: 'Idea · bajada, referencias y documentos' }),
    h('div', { style: 'margin-top:10px;display:flex;flex-direction:column;gap:10px' },
      h('label', { for: 'd-idea', style: 'font-weight:700;font-size:14px', text: 'Bajada y desarrollo de la idea' }), D.idea,
      h('label', { style: 'font-weight:700;font-size:14px;margin-top:4px', text: 'Referencias y documentos (enlace y página)' }), D.refs));
  D.cap = h('textarea', { class: 'f', id: 'd-cap', 'aria-label': 'Copy', style: 'min-height:160px', placeholder: 'Escribí acá el copy final de la publicación…', onchange: () => saveCopy() });
  D.copyOk = h('button', { type: 'button', class: 'btn copyok', onclick: toggleCopyOk });
  D.copyInfo = h('span', { style: 'font-size:12px;color:var(--muted)' });
  D.copyBox = h('div', { style: 'display:flex;flex-direction:column;gap:10px' },
    h('label', { for: 'd-cap', style: 'font-weight:700;font-size:14px', text: 'Copy de la publicación' }), D.cap,
    h('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' }, D.copyOk, D.copyInfo));
  D.stages = h('div', { class: 'stg-track', role: 'list', 'aria-label': 'Estado de producción' },
    STAGES.map((st, n) => h('span', { class: 'stg-dot', 'data-n': n, role: 'listitem', text: st })));
  D.advance = h('button', { class: 'btn pri', type: 'button', onclick: () => { const q = pieces.get(S.open); if (q) setStage((q.stage || 0) + 1); } });
  D.retreat = h('button', { class: 'btn ghost', type: 'button', onclick: () => { const q = pieces.get(S.open); if (q) setStage((q.stage || 0) - 1); } });
  D.hist = h('details', { class: 'hist' }, h('summary', {}), h('div', { class: 'histl' }));
  D.msg = h('p', { style: 'margin:10px 0 0;font-style:italic;color:var(--muted)' });
  D.ok = h('button', { class: 'btn pri', type: 'button', style: 'flex:1', onclick: approve }, icon('check'), 'Aprobar');
  D.chg = h('button', { class: 'btn', type: 'button', style: 'flex:1', onclick: askChanges }, icon('chat'), 'Pedir cambios');
  D.undo = h('button', { class: 'btn ghost', type: 'button', onclick: backToPending }, icon('undo'), 'Volver a pendiente');
  D.list = h('div');
  D.txt = h('textarea', { class: 'f', id: 'd-comment', placeholder: 'Escribir un comentario… (con @ mencionás a alguien y le llega el aviso)', style: 'min-height:70px' });
  setTimeout(() => attachMentions(D.txt), 0);
  D.pics = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px' });
  D.pending = [];
  D.file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async () => { const ids = await uploadImages([...D.file.files], p.brand); D.file.value = ''; D.pending.push(...ids); drawPics(); } });
  D.send = h('button', { class: 'btn pri', type: 'button', onclick: sendComment }, 'Comentar');
  D.attach = h('button', { class: 'btn', type: 'button', onclick: () => D.file.click() }, icon('image'), 'Adjuntar imágenes');
  const mk = (n, f) => h('button', { class: 'btn', type: 'button', disabled: !list[i + n], onclick: () => nav(n), 'aria-label': n < 0 ? 'Pieza anterior' : 'Pieza siguiente', style: 'width:40px;padding:0' }, icon(f));
  D.del = h('button', { class: 'btn ghost', type: 'button', onclick: askDelete, id: 'd-del' }, icon('trash'), 'Mandar a la papelera');
  D.next = h('button', { class: 'btn', type: 'button', id: 'd-next', title: 'Pasa la pieza al primer hueco libre del mes siguiente en esta cuenta', onclick: nextMonth }, icon('right'), 'PASAR AL PRÓXIMO MES');
  $('#detail').replaceChildren(
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:12px' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => closeDetail(), style: 'padding:0 8px' }, icon('left'), 'Volver al calendario'),
      h('div', { style: 'display:flex;align-items:center;gap:8px;color:var(--muted);font-size:13px' }, (i + 1) + ' de ' + list.length, mk(-1, 'left'), mk(1, 'right'))),
    h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:24px;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:20px' },
      D.media,
      h('div', { style: 'min-width:0;display:flex;flex-direction:column;gap:14px' },
        h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap' }, D.tags, D.pill),
        h('div', { style: 'display:flex;align-items:center;gap:10px;color:var(--muted);flex-wrap:wrap' }, icon('cal'), 'Se publica el', D.date, D.next),
        D.title, D.ideaDet, D.copyBox,
        h('div', {}, h('h3', { style: 'margin:0 0 8px;font-size:15px', text: 'Estado de producción' }), D.stages, D.msg, h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' }, D.advance, D.retreat)),
        h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, D.ok, D.chg), D.undo,
        h('div', { style: 'border-top:1px solid var(--line);padding-top:14px' },
          h('h3', { style: 'margin:0 0 6px;font-size:15px', text: 'Comentarios' }), D.list, D.txt, D.pics,
          h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px' }, D.attach, D.file, D.send)),
        D.hist,
        h('div', { style: 'display:flex;justify-content:flex-end' }, D.del))));
  D.mediaKey = null;
  refreshDetail(); renderComments();
}
function drawPics() {
  D.pics.replaceChildren(...D.pending.map(path => h('div', { style: 'position:relative' },
    h('img', { src: imgUrl(path), alt: 'Adjunto', style: 'width:84px;height:84px;object-fit:cover;border-radius:10px;border:1px solid var(--line)' }),
    h('button', { type: 'button', 'aria-label': 'Quitar imagen', style: 'position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;border:1px solid var(--line);background:var(--panel2);display:grid;place-items:center;padding:0', onclick: () => { D.pending = D.pending.filter(x => x !== path); drawPics(); } }, icon('x', 12)))));
}
function refreshDetail() {
  const p = pieces.get(S.open);
  if (!p) { if (S.open) closeDetail(); return; }
  const w = canWrite, st = p.status || 'pendiente', sg = p.stage || 0;
  if (w) {
    const t = p.type || 'feed';
    D.selType.replaceChildren(h('option', { value: 'feed', text: 'Feed', selected: t === 'feed' }), h('option', { value: 'story', text: 'Story', selected: t === 'story' }));
    D.selFmt.replaceChildren(...[...new Set([...FORMATS[t], p.format].filter(Boolean))].map(f => h('option', { value: f, text: f, selected: f === p.format })));
    D.selCat.replaceChildren(h('option', { value: '', text: 'Sin categoría', selected: !p.category }), ...CATS.map(c => h('option', { value: c, text: c, selected: c === p.category })));
    if (!D.tags.contains(document.activeElement)) D.tags.replaceChildren(D.selType, D.selFmt, D.selCat, h('span', { class: 'tag', text: brandName(p.brand) }));
  } else D.tags.replaceChildren(h('span', { class: 'tag', text: p.format || '' }), h('span', { class: 'tag', text: brandName(p.brand) }), p.category ? h('span', { class: 'tag cat', text: p.category }) : null);
  D.pill.className = 'pill ' + st; D.pill.textContent = STATUS[st];
  const set = (el, v) => { if (document.activeElement !== el && el.value !== v) el.value = v; };
  set(D.date, p.date || ''); set(D.title, p.title || ''); set(D.cap, p.caption || ''); set(D.idea, p.idea || '');
  [D.date, D.title, D.cap, D.idea].forEach(e => { e.disabled = !w; });
  const draft = sg === 0;
  if (D.ideaStage !== draft) { D.ideaStage = draft; D.ideaDet.open = draft; }
  D.copyBox.hidden = draft; D.sum.style.display = draft ? 'none' : '';
  drawRefs(p, w);
  const ok = !!p.copy_ok, hasCopy = !!(p.caption || '').trim();
  D.copyOk.className = 'btn copyok' + (ok ? ' on' : '');
  D.copyOk.replaceChildren(ok ? icon('check') : '', ok ? 'COPY OK' : 'COPY OK');
  D.copyOk.disabled = !w || (!ok && !hasCopy); D.copyOk.setAttribute('aria-pressed', ok);
  D.copyInfo.textContent = ok ? 'Copy aprobado' + (p.copy_ok_at ? ' el ' + new Date(p.copy_ok_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) : '') + ': listo para programar.' : (hasCopy ? 'Cuando el copy esté bien, marcalo para que Mailen lo programe.' : 'Escribí el copy para poder marcarlo.');
  D.stages.querySelectorAll('.stg-dot').forEach(b => {
    const n = +b.dataset.n;
    b.className = 'stg-dot' + (n < sg ? ' done' : n === sg ? ' on' : '');
  });
  const last = STAGES.length - 1;
  D.advance.hidden = !w || sg >= last; D.advance.replaceChildren(icon('right'), 'Pasar a ' + (STAGES[sg + 1] || '').toLowerCase());
  D.retreat.hidden = !w || sg <= 0; D.retreat.replaceChildren(icon('left'), 'Volver a ' + (STAGES[sg - 1] || '').toLowerCase());
  D.msg.textContent = STAGE_MSG[sg];
  D.ok.disabled = !w || st === 'aprobada'; D.chg.disabled = !w; D.undo.hidden = !w || st === 'pendiente';
  D.next.hidden = !w; D.txt.disabled = !w; D.send.disabled = !w; D.attach.hidden = !w; D.del.hidden = !w;
  const key = JSON.stringify([p.images || [], p.id, p.title, p.type, w, p.color]);
  if (key !== D.mediaKey) { D.mediaKey = key; drawMedia(p); }
}
function drawMedia(p) {
  const imgs = p.images || [];
  const main = h('div', { class: 'tile', style: 'aspect-ratio:' + (p.type === 'story' ? '9/16' : '1/1') + ';background:' + colorOf(p) + ';font-size:20px;max-height:640px;margin:0 auto;width:100%' },
    imgs[0] ? h('img', { src: imgUrl(imgs[0]), alt: p.title || 'Pieza' }) : (canWrite
      ? h('div', { contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': 'Título de la pieza (editable)', title: 'Tocá para editar el título', style: 'outline:none;width:100%;cursor:text;border-radius:8px;padding:4px', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, onblur: e => { const v = e.target.textContent.trim().slice(0, 120); const q = pieces.get(p.id); if (v && q && v !== q.title) upd({ title: v }); else e.target.textContent = (q && q.title) || 'Pieza'; }, text: p.title || 'Pieza' })
      : (p.title || 'Pieza')));
  D.media.replaceChildren(main,
    imgs.length > 1 ? h('div', { style: 'display:flex;gap:8px;margin-top:10px;flex-wrap:wrap' }, imgs.slice(1).map(path => h('img', { src: imgUrl(path), alt: 'Imagen adicional', style: 'width:72px;height:72px;object-fit:cover;border-radius:10px;border:1px solid var(--line)' }))) : null,
    canWrite && !imgs[0] ? h('div', { class: 'swatches', role: 'group', 'aria-label': 'Color del cuadro' }, PH.map(c => h('button', { type: 'button', class: 'sw' + (colorOf(p) === c ? ' on' : ''), style: 'background:' + c, title: 'Cambiar color', 'aria-label': 'Color ' + c, onclick: () => upd({ color: c }) }))) : null,
    canWrite ? h('div', { style: 'display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;justify-content:center' },
      h('button', { class: 'btn', type: 'button', onclick: () => {
        const f = h('input', { type: 'file', accept: 'image/*', multiple: true });
        f.onchange = async () => { const ids = await uploadImages([...f.files], p.brand); if (ids.length) { await upd({ images: [...(pieces.get(p.id)?.images || []), ...ids] }); event('stage', 'subió ' + ids.length + ' imagen' + (ids.length > 1 ? 'es' : '')); } };
        f.click();
      } }, icon('image'), imgs.length ? 'Agregar imagen' : 'Subir imagen'),
      imgs.length ? h('button', { class: 'btn ghost', type: 'button', onclick: () => upd({ images: imgs.slice(0, -1) }) }, icon('x'), 'Quitar la última') : null) : null);
}
function renderComments() {
  if (!D.list || !S.open) return;
  const cm = comments.filter(c => c.kind === 'comment' || c.kind === 'change'), ev = comments.filter(c => !(c.kind === 'comment' || c.kind === 'change'));
  D.list.replaceChildren(...(cm.length ? cm.map(c => comment(c, true)) : [h('p', { style: 'color:var(--muted);margin:0 0 10px', text: 'Todavía no hay comentarios.' })]));
  D.hist.hidden = !ev.length;
  D.hist.querySelector('summary').textContent = 'Historial de movimientos (' + ev.length + ')';
  D.hist.querySelector('.histl').replaceChildren(...ev.slice().reverse().map(c => comment(c)));
}

/* ---- acciones sobre una pieza ---- */
async function upd(patch) {
  const id = S.open;
  if (!id || !canWrite) return;
  const p = pieces.get(id);
  if (p) { pieces.set(id, { ...p, ...patch }); renderData(); }
  const { error } = await supabase.from('planner_pieces').update(patch).eq('id', id);
  if (error) { fail(error); loadPieces(); }
}
function drawRefs(p, w) {
  const key = JSON.stringify([p.links || [], w, p.id]);
  if (D.refsKey === key && document.activeElement && D.refs.contains(document.activeElement)) return;
  D.refsKey = key;
  const links = Array.isArray(p.links) ? p.links : [];
  const save = arr => upd({ links: arr });
  const rows = links.map((l, n) => {
    const kind = h('select', { class: 'f', style: 'width:auto', disabled: !w, 'aria-label': 'Tipo', onchange: () => save(links.map((x, k) => k === n ? { ...x, type: kind.value } : x)) },
      h('option', { value: 'ref', text: 'Referencia externa' }), h('option', { value: 'drive', text: 'Documento de Drive' }));
    kind.value = l.type === 'drive' ? 'drive' : 'ref';
    const url = h('input', { class: 'f', type: 'url', placeholder: 'https://…', value: l.url || '', disabled: !w, 'aria-label': 'Enlace', onchange: () => save(links.map((x, k) => k === n ? { ...x, url: url.value.trim() } : x)) });
    const page = h('input', { class: 'f', type: 'text', placeholder: 'Página o sección (ej. pág. 4)', value: l.page || '', disabled: !w, 'aria-label': 'Página', style: 'max-width:240px', onchange: () => save(links.map((x, k) => k === n ? { ...x, page: page.value.trim() } : x)) });
    const note = h('textarea', { class: 'f', style: 'min-height:60px', placeholder: l.type === 'drive' ? 'De qué trata el documento' : 'Cómo lo ajustamos a Neostar', disabled: !w, 'aria-label': 'Cómo ajustarlo a Neostar', onchange: () => save(links.map((x, k) => k === n ? { ...x, note: note.value.trim() } : x)) });
    note.value = l.note || '';
    const safe = /^https?:\/\//i.test(l.url || '');
    return h('div', { style: 'border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px' },
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, kind,
        safe ? h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', style: 'color:var(--accent);font-weight:700', text: 'Abrir enlace ↗' + (l.page ? ' · ' + l.page : '') }) : null,
        w ? h('button', { class: 'btn ghost', type: 'button', style: 'margin-left:auto', onclick: () => save(links.filter((_, k) => k !== n)) }, icon('trash'), 'Quitar') : null),
      url, page, note);
  });
  D.refs.replaceChildren(...rows, w ? h('button', { class: 'btn', type: 'button', onclick: () => save([...links, { type: 'ref', url: '', note: '' }]) }, icon('plus'), 'Agregar referencia o documento') : (rows.length ? '' : h('p', { style: 'color:var(--muted);margin:0', text: 'Sin referencias.' })));
}
function freeSlot(p) {
  const [y, m, d] = p.date.split('-').map(Number);
  const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
  const last = new Date(ny, nm, 0).getDate();
  const iso = dt => dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  const mates = [...pieces.values()].filter(x => !x.deleted_at && x.id !== p.id && x.brand === p.brand && (x.type || 'feed') === (p.type || 'feed') && x.date);
  const taken = new Set(mates.map(x => x.date));
  const days = [];
  for (let k = 1; k <= last; k++) { const dt = new Date(ny, nm - 1, k); if (dt.getDay() !== 0 && dt.getDay() !== 6) days.push(dt); }
  const monday = dt => { const c = new Date(dt); c.setDate(c.getDate() - ((c.getDay() + 6) % 7)); return iso(c); };
  const perWeek = {};
  mates.forEach(x => { const [yy, mm, dd] = x.date.split('-').map(Number); const w = monday(new Date(yy, mm - 1, dd)); perWeek[w] = (perWeek[w] || 0) + 1; });
  const cap = (p.type || 'feed') === 'story' ? 99 : 2;
  const want = new Date(y, m - 1, d).getDay();
  const weeks = [...new Set(days.map(monday))];
  for (const w of weeks) {
    if ((perWeek[w] || 0) >= cap) continue;
    const free = days.filter(dt => monday(dt) === w && !taken.has(iso(dt)));
    if (!free.length) continue;
    return { date: iso(free.find(dt => dt.getDay() === want) || free[0]), free: true };
  }
  const dt = new Date(ny, nm - 1, Math.min(d, last));
  while (dt.getDay() === 0 || dt.getDay() === 6) dt.setDate(dt.getDate() + 1);
  return { date: iso(dt), free: false };
}
async function nextMonth() {
  const p = pieces.get(S.open); if (!p || !canWrite || !p.date) return;
  const { date: nd, free } = freeSlot(p);
  const old = p.date;
  await event('stage', 'pasó la pieza al próximo mes: ' + lblDateLong(old) + ' → ' + lblDateLong(nd));
  await upd({ date: nd });
  toast('Pieza pasada a ' + lblDateLong(nd) + (free ? '.' : ' (el mes no tenía lugar libre: quedó en el mismo día, revisá que no se pise).') + ' Para verla, andá a ese mes.');
  closeDetail();
}
async function saveCopy() {
  const p = pieces.get(S.open); if (!p) return;
  const caption = D.cap.value.trim();
  if (caption === (p.caption || '')) return;
  const patch = { caption };
  if (p.copy_ok) { patch.copy_ok = false; patch.copy_ok_by = null; patch.copy_ok_at = null; }
  await upd(patch);
  if (p.copy_ok) { await event('stage', 'cambió el copy: vuelve a necesitar COPY OK'); toast('El copy cambió: hay que volver a marcar COPY OK.'); }
}
async function toggleCopyOk() {
  const p = pieces.get(S.open); if (!p || !canWrite) return;
  if (p.copy_ok) { await upd({ copy_ok: false, copy_ok_by: null, copy_ok_at: null }); await event('stage', 'quitó el COPY OK'); return; }
  if (!(p.caption || '').trim()) return;
  await upd({ copy_ok: true, copy_ok_by: me, copy_ok_at: new Date().toISOString() });
  await event('stage', 'marcó COPY OK: el copy está listo para programar');
}
async function event(kind, text, images, mentions) {
  const { error } = await supabase.from('planner_comments').insert({ piece_id: S.open, kind, text: text || '', images: images || [], author_id: me, mentions: mentions || [] });
  if (error) fail(error); else loadComments(S.open);
}
async function setStage(n) {
  const p = pieces.get(S.open);
  if (!p || (p.stage || 0) === n) return;
  await upd({ stage: n });
  await event('stage', 'movió la pieza a «' + STAGES[n] + '»');
}
async function approve() {
  await upd({ status: 'aprobada', decided_by: me, decided_at: new Date().toISOString() });
  await event('approve', 'aprobó la pieza');
}
async function backToPending() {
  await upd({ status: 'pendiente' });
  await event('stage', 'volvió la pieza a pendiente');
}
async function askChanges() {
  const text = D.txt.value.trim();
  if (!text) { D.txt.focus(); toast('Escribí qué hay que cambiar en el cuadro de comentarios y tocá «Pedir cambios» de nuevo.'); return; }
  const imgs = D.pending.slice();
  D.txt.value = ''; D.pending = []; drawPics();
  await upd({ status: 'cambios' });
  await event('change', text, imgs);
}
async function sendComment() {
  const text = D.txt.value.trim();
  if (!text && !D.pending.length) return;
  D.send.disabled = true;
  const imgs = D.pending.slice();
  await event('comment', text, imgs, mentionIds(text));
  D.txt.value = ''; D.pending = []; drawPics();
  D.send.disabled = !canWrite;
}
function askDelete() {
  const p = pieces.get(S.open);
  if (!p) return;
  confirmBox('Mandar a la papelera', '«' + (p.title || 'Esta pieza') + '» sale del calendario y de la grilla. Los comentarios se conservan y la podés restaurar desde la Papelera.', 'Mandar a la papelera', async () => {
    const id = S.open, at = new Date().toISOString();
    const { error } = await supabase.from('planner_pieces').update({ deleted_at: at, deleted_by: me }).eq('id', id);
    if (error) { fail(error, 'No se pudo mandar a la papelera'); return; }
    pieces.set(id, { ...p, deleted_at: at, deleted_by: me });
    toast('Pieza enviada a la papelera.'); closeDetail();
  });
}
function openTrash() {
  const box = h('div');
  const brandName = b => (BRANDS.find(x => x[0] === b) || [, b])[1];
  const draw = () => {
    const l = [...pieces.values()].filter(p => p.deleted_at).sort((a, b) => b.deleted_at.localeCompare(a.deleted_at));
    box.replaceChildren(l.length ? h('div', { class: 'plist' }, l.map(p => {
      const t = h('div', { class: 'lthumb', style: 'background:' + colorOf(p) }); if (p.images && p.images[0]) t.append(h('img', { src: imgUrl(p.images[0]), alt: '', loading: 'lazy' }));
      return h('div', { class: 'prow', style: 'cursor:default' }, t,
        h('div', { style: 'min-width:0;flex:1' }, h('b', { text: p.title || 'Pieza' }),
          h('div', { class: 'psub', text: brandName(p.brand) + ' · ' + lblDateLong(p.date) + ' · eliminada por ' + nameOf(p.deleted_by) + ' el ' + new Date(p.deleted_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) })),
        canWrite ? h('button', { class: 'btn pri', type: 'button', text: 'Restaurar', onclick: async () => {
          const { error } = await supabase.from('planner_pieces').update({ deleted_at: null, deleted_by: null }).eq('id', p.id);
          if (error) { fail(error, 'No se pudo restaurar'); return; }
          pieces.set(p.id, { ...p, deleted_at: null, deleted_by: null }); toast('Pieza restaurada.'); draw(); renderData(); syncTrash();
        } }) : null,
        canWrite ? h('button', { class: 'btn ghost', type: 'button', title: 'Eliminar para siempre', onclick: () => confirmBox('Eliminar para siempre', '«' + (p.title || 'Pieza') + '» se borra con todos sus comentarios. No se puede deshacer.', 'Eliminar para siempre', async () => {
          const { error } = await supabase.from('planner_pieces').delete().eq('id', p.id);
          if (error) { fail(error, 'No se pudo eliminar'); return; }
          if ((p.images || []).length) supabase.storage.from(BUCKET).remove(p.images);
          pieces.delete(p.id); draw(); syncTrash();
        }) }, icon('trash')) : null);
    })) : h('p', { style: 'color:var(--muted);margin:0', text: 'La papelera está vacía.' }));
  };
  draw();
  modal('Papelera', box, close => [h('button', { class: 'btn ghost', type: 'button', text: 'Cerrar', onclick: close })]);
}
function syncTrash() {
  const b = $('#trashBtn'); if (!b) return;
  const n = [...pieces.values()].filter(p => p.deleted_at).length;
  b.replaceChildren(icon('trash'), ' Papelera' + (n ? ' (' + n + ')' : ''));
}

initAuth();
