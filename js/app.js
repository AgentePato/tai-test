'use strict';
{
const CLAVE = 'opos-tai';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const TEMA = Object.fromEntries(TEMAS.map((t) => [t.id, t]));
const EXAMEN = { '2023': '2023', '2024': '2024', '2026': '2026', '2026x': '2026 extra' };
const PARTE = { P: 'pregunta', PR: 'reserva', S1: 'supuesto I, pregunta', S1R: 'supuesto I, reserva', S2: 'supuesto II, pregunta', S2R: 'supuesto II, reserva' };
const TIRADAS = ['Organización del Estado y Administración electrónica', 'Tecnología básica', 'Desarrollo de sistemas', 'Sistemas y comunicaciones'];
const NIVEL = { bien: 'Bien', regular: 'Regular', mal: 'Mal' };
const SABE = { si: 'Me la sé', casi: 'A medias', no: 'No me la sé' };

/* ── datos guardados ── */
const VACIO = () => ({ v: 1, web: 'tai', tema: '', t: {}, hechas: {}, cartas: {}, borradas: {}, marca: {}, ver: { filtro: 'todos', abiertas: [1], reales: [], simulados: [], estudio: 'A1', orden: 'veces' } });
const limpio = (d) => {
  const b = VACIO(), o = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  if (!d || typeof d !== 'object') return b;
  for (const [k, x] of Object.entries(o(d.t))) if (TEMA[k]) b.t[k] = { v1: !!o(x).v1, n: NIVEL[o(x).n] ? x.n : '' };
  for (const k in o(d.hechas)) if (d.hechas[k]) b.hechas[k] = 1;
  for (const [k, c] of Object.entries(o(d.cartas))) if (TEMA[o(c).t] && /^[\w-]+$/.test(k)) b.cartas[k] = { t: c.t, a: String(c.a ?? ''), b: String(c.b ?? '') };
  for (const k in o(d.borradas)) b.borradas[k] = 1;
  for (const k in o(d.marca)) if (SABE[d.marca[k]]) b.marca[k] = d.marca[k];
  b.tema = ['claro', 'oscuro'].includes(d.tema) ? d.tema : '';
  const w = o(d.ver), l = (x) => (Array.isArray(x) ? x.filter((i) => TEMA[i]) : []);
  b.ver = { filtro: FILTROS[w.filtro] ? w.filtro : 'todos', abiertas: Array.isArray(w.abiertas) ? w.abiertas : [1], reales: l(w.reales), simulados: l(w.simulados), estudio: TEMA[w.estudio] ? w.estudio : 'A1', orden: w.orden === 'programa' ? 'programa' : 'veces' };
  return b;
};
const FILTROS = { todos: 'Todos', pend: 'Sin primera vuelta', regular: 'Regular', mal: 'Mal' };
let S;
const leer = () => { try { return limpio(JSON.parse(localStorage.getItem(CLAVE))); } catch { return VACIO(); } };
S = leer();
const aviso = (t) => { $('#aviso').textContent = t; };
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch { aviso('Este navegador no deja guardar datos: lo que marques se perderá al cerrar. Descarga una copia de seguridad.'); } };
const est = (id) => S.t[id] ?? { v1: false, n: '' };

/* ── texto: listas con «- » y código entre acentos graves o en líneas sueltas ── */
const CODIGO = /^(<|\[|@|public |private |const |return\b|this\.|throw |if \(|integer |div \{|Authorization:|ss -|Alumno|service\.|assert|\(\) ->|[{}()]+;?$)/;
const linea = (l) => esc(l).replace(/`([^`]+)`/g, '<code>$1</code>');
function texto(src) {
  let h = '', li = false;
  for (const l of src.split(/\n+/)) {
    const m = l.match(/^- (.*)$/), im = l.match(/^\[img:([\w.-]+)\|(.*)\]$/);
    if (m) { h += (li ? '' : '<ul>') + `<li><span>•</span><div>${linea(m[1])}</div></li>`; li = true; continue; }
    if (li) { h += '</ul>'; li = false; }
    h += im ? `<img src="img/${esc(im[1])}" alt="${esc(im[2])}" loading="lazy">` : CODIGO.test(l) && !l.includes('`') ? `<p class="cod">${esc(l)}</p>` : `<p>${linea(l)}</p>`;
  }
  return h + (li ? '</ul>' : '');
}
const pildora = (b) => `<span class="pil ${b}">${BLOQUES[b]}</span>`;
const corto = (t) => `${BLOQUES[t.b]} ${t.n}`;

/* ── 1. Temas ── */
const pasa = (t) => { const e = est(t.id), f = S.ver.filtro; return f === 'todos' || (f === 'pend' ? !e.v1 : e.n === f); };
const filaTema = (t) => {
  const e = est(t.id);
  return `<li class="tema" data-id="${t.id}">
    <details class="nom"><summary><b>${t.n}.</b> ${esc(t.t)}</summary><p>${esc(t.e)}</p></details>
    <div class="meta">${pildora(t.b)}<span class="sem">Semana ${t.s}</span></div>
    <div class="marcas">
      <label class="vuelta"><input type="checkbox" id="v-${t.id}" ${e.v1 ? 'checked' : ''}> Primera vuelta</label>
      <div class="nivel" role="group" aria-label="Cómo llevo ${esc(corto(t))}">${Object.entries(NIVEL).map(([k, v]) => `<button type="button" class="n-${k}" data-nivel="${k}" aria-pressed="${e.n === k}">${v}</button>`).join('')}</div>
    </div></li>`;
};
const cuenta = (l) => { const n = l.filter((t) => est(t.id).v1).length; return `<span class="cuenta">${n} de ${l.length}</span>`; };
const barra = (l) => { const n = (k) => l.filter((t) => (est(t.id).n || 'nada') === k).length; return `<div class="barra" aria-hidden="true">${['bien', 'regular', 'mal'].map((k) => `<i class="n-${k}" style="width:${100 * n(k) / l.length}%"></i>`).join('')}</div>`; };
function vTemas() {
  app.innerHTML = `<h2>Cómo voy</h2>
    <div class="resumen" id="resumen"></div>
    <div class="chips" role="group" aria-label="Qué temas ver">${Object.entries(FILTROS).map(([k, v]) => `<button type="button" data-filtro="${k}" aria-pressed="${S.ver.filtro === k}">${v}</button>`).join('')}</div>
    ${TIRADAS.map((n, i) => {
      const l = TEMAS.filter((t) => t.r === i + 1).sort((a, b) => a.s - b.s), v = l.filter(pasa);
      return `<details class="tirada" data-r="${i + 1}" ${S.ver.filtro !== 'todos' ? (v.length ? 'open' : '') : S.ver.abiertas.includes(i + 1) ? 'open' : ''}>
        <summary><span class="tn">Tirada ${i + 1}</span><span class="tt">${n}</span><span class="tc"></span></summary>
        ${v.length ? `<ul class="lista">${v.map(filaTema).join('')}</ul>` : '<p class="nada">Aquí no hay ningún tema con ese filtro.</p>'}
      </details>`;
    }).join('')}`;
  pintaCuentas();
  $$('.tirada').forEach((d) => d.addEventListener('toggle', () => {
    if (S.ver.filtro !== 'todos') return;
    S.ver.abiertas = $$('.tirada[open]').map((x) => +x.dataset.r); guardar();
  }));
}
function pintaCuentas() {
  const n = (k) => TEMAS.filter((t) => est(t.id).n === k).length;
  $('#resumen').innerHTML = `<div><strong>${TEMAS.filter((t) => est(t.id).v1).length}</strong><span>de ${TEMAS.length} con primera vuelta</span></div>` +
    Object.entries(NIVEL).map(([k, v]) => `<div class="n-${k}"><strong>${n(k)}</strong><span>${v}</span></div>`).join('');
  $$('.tirada').forEach((d) => { const l = TEMAS.filter((t) => t.r === +d.dataset.r); $('.tc', d).innerHTML = cuenta(l) + barra(l); });
}

/* ── 2 y 3. Ejercicios (reales y simulados usan la misma pantalla) ── */
const BANCO = { reales: REALES, simulados: SIMULADOS };
function vEjercicios(cual) {
  const banco = BANCO[cual];
  if (!banco.length) {
    app.innerHTML = `<h2>Ejercicios simulados</h2><div class="vacio"><p><strong>Todavía no hay ejercicios.</strong></p><p>Los iremos metiendo por temas. Cuando los haya, los elegirás igual que en los reales.</p></div>`;
    return;
  }
  app.innerHTML = `<h2>${cual === 'reales' ? 'Ejercicios reales' : 'Ejercicios simulados'}</h2>
    <p class="sub">${cual === 'reales' ? 'Exámenes oficiales de ingreso libre, de 2023 a 2026, con la plantilla definitiva y sin las preguntas anuladas. ' : 'Preguntas para practicar. Las que ponen «sin contrastar» aún no se han comprobado con una fuente oficial. '}Elige los temas que quieras. El número es la cantidad de preguntas.</p>
    <div class="selector">${Object.entries(BLOQUES).map(([b, n]) => `<fieldset><legend>${n}</legend><button type="button" class="todo" data-bloque="${b}">Todo el bloque</button>
      ${TEMAS.filter((t) => t.b === b).map((t) => { const c = banco.filter((q) => q.t.includes(t.id)).length; return `<button type="button" class="chip ${b}" data-tema="${t.id}" aria-pressed="false" ${c ? '' : 'disabled'}><span>${t.n}. ${esc(t.t)}</span><em>${c}</em></button>`; }).join('')}</fieldset>`).join('')}</div>
    <div class="res-cab"><h3 id="res-n" aria-live="polite"></h3><label><input type="checkbox" id="solo"> Ocultar las hechas</label><button type="button" id="quitar">Quitar selección</button></div>
    <div id="res"></div>`;
  $('#solo').onchange = () => resultados(cual);
  $('#quitar').onclick = () => { S.ver[cual] = []; guardar(); resultados(cual); };
  resultados(cual);
}
function resultados(cual) {
  const sel = new Set(S.ver[cual]), banco = BANCO[cual];
  $$('[data-tema]').forEach((b) => b.setAttribute('aria-pressed', sel.has(b.dataset.tema)));
  $$('[data-bloque]').forEach((b) => { const l = $$('[data-tema]:not(:disabled)', b.parentNode); b.textContent = l.length && l.every((x) => sel.has(x.dataset.tema)) ? 'Quitar el bloque' : 'Todo el bloque'; });
  const todas = banco.filter((q) => q.t.some((t) => sel.has(t))), l = $('#solo').checked ? todas.filter((q) => !S.hechas[q.id]) : todas;
  const oc = todas.length - l.length;
  $('#quitar').hidden = !sel.size;
  $('#res-n').textContent = sel.size ? pl(l.length, 'ejercicio', 'ejercicios') + (oc ? ` (${pl(oc, 'hecho oculto', 'hechos ocultos')})` : '') : 'Elige algún tema para ver sus ejercicios';
  $('#res').innerHTML = l.map((q) => `<article class="ej ${S.hechas[q.id] ? 'hecha' : ''}" data-q="${esc(q.id)}">
    <div class="ej-cab">${q.x ? `<strong>${EXAMEN[q.x]}, ${PARTE[q.p]} ${q.n}</strong>` : ''}${q.t.map((t, i) => `<span class="pil ${TEMA[t].b}">${i ? 'También: ' : ''}${esc(corto(TEMA[t]))}. ${esc(TEMA[t].t)}</span>`).join('')}${q.r ? '<span class="sem">Sin contrastar</span>' : ''}</div>
    ${q.u ? `<details class="sup"><summary>Ver el enunciado del supuesto${q.x ? '' : ': ' + esc(SUPUESTOS[q.u].n)}</summary><div class="enun">${texto(SUPUESTOS[q.u].e)}</div></details>` : ''}
    <div class="enun">${texto(q.e)}</div>
    <div class="ops">${q.o.map((o, i) => `<button type="button" data-op="${i}"><span>${'abcd'[i]})</span><div>${texto(o)}</div></button>`).join('')}</div>
    <div class="sol" role="status"></div>
    <label class="hecho"><input type="checkbox" data-hecha="${esc(q.id)}" ${S.hechas[q.id] ? 'checked' : ''}> Hecho</label></article>`).join('');
}

/* ── 4. Estudio: tarjetas ── */
const cartas = () => [...TARJETAS.filter((c) => !S.cartas[c.id]), ...Object.entries(S.cartas).map(([id, c]) => ({ id, ...c }))].filter((c) => !S.borradas[c.id]);
const deTema = (id) => cartas().filter((c) => c.t === id);
let repaso = null, editando = null;
function vEstudio() {
  if (repaso) return vRepaso();
  const id = S.ver.estudio, t = TEMA[id], l = deTema(id), todas = cartas(), flojas = l.filter((c) => S.marca[c.id] !== 'si');
  const ed = editando && l.find((c) => c.id === editando);
  app.innerHTML = `<h2>Estudio</h2><p class="sub">Tarjetas de cada tema. Crea las tuyas y repásalas marcando cuáles te sabes.</p>
    <label class="campo" for="s-tema">Tema</label>
    <select id="s-tema">${Object.entries(BLOQUES).map(([b, n]) => `<optgroup label="${n}">${TEMAS.filter((x) => x.b === b).map((x) => { const c = todas.filter((k) => k.t === x.id).length; return `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${x.n}. ${esc(x.t)}${c ? ` (${c})` : ''}</option>`; }).join('')}</optgroup>`).join('')}</select>
    <div class="est-cab">${Object.entries(SABE).map(([k, v]) => `<span class="m-${k}">${v}: <b>${l.filter((c) => S.marca[c.id] === k).length}</b></span>`).join('')}<span>Sin ver: <b>${l.filter((c) => !S.marca[c.id]).length}</b></span></div>
    <div class="fila"><button type="button" class="fuerte" id="r-todas" ${l.length ? '' : 'disabled'}>Repasar todas (${l.length})</button><button type="button" id="r-flojas" ${flojas.length ? '' : 'disabled'}>Repasar las que no me sé (${flojas.length})</button></div>
    <form id="f-carta"><h3>${ed ? 'Editar tarjeta' : 'Nueva tarjeta'}</h3>
      <label class="campo" for="c-a">Pregunta</label><textarea id="c-a" rows="2" required>${ed ? esc(ed.a) : ''}</textarea>
      <label class="campo" for="c-b">Respuesta</label><textarea id="c-b" rows="3" required>${ed ? esc(ed.b) : ''}</textarea>
      <div class="fila"><button class="fuerte">${ed ? 'Guardar cambios' : 'Añadir tarjeta'}</button>${ed ? '<button type="button" id="c-cancela">Cancelar</button>' : ''}</div></form>
    <h3>Tarjetas de ${esc(corto(t))}. ${esc(t.t)}</h3>
    ${l.length ? `<ul class="cartas">${l.map((c) => `<li data-c="${esc(c.id)}"><div class="ca">${texto(c.a)}</div><div class="cb">${texto(c.b)}</div><div class="fila"><span class="m-${S.marca[c.id] || 'nada'}">${SABE[S.marca[c.id]] || 'Sin ver'}</span><button type="button" data-editar>Editar</button><button type="button" data-borrar>Borrar</button></div></li>`).join('')}</ul>` : '<div class="vacio"><p>Este tema aún no tiene tarjetas. Crea la primera arriba.</p></div>'}`;
  $('#s-tema').onchange = (e) => { S.ver.estudio = e.target.value; editando = null; guardar(); vEstudio(); $('#s-tema').focus(); };
  const empieza = (x) => { repaso = { l: x.map((c) => c.id).sort(() => Math.random() - 0.5), i: 0, vuelta: false }; vRepaso(); scrollTo(0, 0); };
  $('#r-todas').onclick = () => empieza(l); $('#r-flojas').onclick = () => empieza(flojas);
  if (ed) $('#c-cancela').onclick = () => { editando = null; vEstudio(); };
  $('#f-carta').onsubmit = (e) => {
    e.preventDefault();
    const a = $('#c-a').value.trim(), b = $('#c-b').value.trim();
    if (!a || !b) return aviso('Escribe la pregunta y la respuesta.');
    S.cartas[ed ? ed.id : 'm' + Date.now().toString(36)] = { t: id, a, b };
    editando = null; guardar(); vEstudio(); aviso(ed ? 'Tarjeta guardada.' : 'Tarjeta añadida.'); $('#c-a').focus({ preventScroll: true });
  };
}
function vRepaso() {
  aviso('');
  const r = repaso, todas = cartas();
  const c = todas.find((x) => x.id === r.l[r.i]);
  if (!c) {
    const n = (k) => r.l.filter((id) => S.marca[id] === k).length;
    app.innerHTML = `<h2>Repaso terminado</h2><div class="resumen">${[['si', 'bien'], ['casi', 'regular'], ['no', 'mal']].map(([k, cl]) => `<div class="n-${cl}"><strong>${n(k)}</strong><span>${SABE[k]}</span></div>`).join('')}</div><button type="button" class="fuerte" id="r-fin">Volver a las tarjetas</button>`;
    $('#r-fin').onclick = () => { repaso = null; vEstudio(); }; $('#r-fin').focus();
    return;
  }
  app.innerHTML = `<div class="res-cab"><h2>${esc(corto(TEMA[c.t]))}</h2><span>Tarjeta ${r.i + 1} de ${r.l.length}</span><button type="button" id="r-salir">Salir</button></div>
    <div class="carta ${r.vuelta ? 'vuelta' : ''}"><div class="grande">${texto(c.a)}</div>${r.vuelta ? `<div class="resp">${texto(c.b)}</div>` : ''}</div>
    <div class="fila centro">${r.vuelta ? `<button type="button" class="n-mal" data-sabe="no">${SABE.no}</button><button type="button" class="n-regular" data-sabe="casi">${SABE.casi}</button><button type="button" class="n-bien" data-sabe="si">${SABE.si}</button>` : '<button type="button" class="fuerte" id="r-ver">Ver respuesta</button>'}</div>`;
  $('#r-salir').onclick = () => { repaso = null; vEstudio(); };
  if (r.vuelta) $$('[data-sabe]').forEach((b) => b.onclick = () => { S.marca[c.id] = b.dataset.sabe; guardar(); r.i++; r.vuelta = false; vRepaso(); });
  else { $('#r-ver').onclick = () => { r.vuelta = true; vRepaso(); $('[data-sabe]').focus(); }; $('#r-ver').focus(); }
}

/* ── 5. Estadísticas ── */
function vEstadisticas() {
  const ex = Object.keys(EXAMEN), por = {};
  for (const t of TEMAS) por[t.id] = Object.fromEntries(ex.map((x) => [x, 0]));
  for (const q of REALES) por[q.t[0]][q.x]++;
  const tot = (id) => ex.reduce((a, x) => a + por[id][x], 0), max = Math.max(...TEMAS.map((t) => tot(t.id)));
  const bl = Object.entries(BLOQUES).map(([b, n]) => [b, n, TEMAS.filter((t) => t.b === b).reduce((a, t) => a + tot(t.id), 0)]).sort((a, b) => b[2] - a[2]);
  const l = [...TEMAS]; if (S.ver.orden === 'veces') l.sort((a, b) => tot(b.id) - tot(a.id));
  app.innerHTML = `<h2>Qué ha caído</h2><p class="sub">Las ${REALES.length} preguntas válidas de los ${ex.length} exámenes de 2023 a 2026, con los supuestos y las de reserva. Cada una cuenta solo en su tema principal; la clasificación por temas es aproximada, no oficial.</p>
    <div class="bloques">${bl.map(([b, n, c]) => `<div class="bq"><span>${n}</span><div class="pista-b"><i class="${b}" style="width:${100 * c / bl[0][2]}%"></i></div><b>${c}</b><em>${Math.round(100 * c / REALES.length)} %</em></div>`).join('')}</div>
    <h3>Por temas</h3>
    <div class="chips" role="group" aria-label="Orden"><button type="button" data-orden="veces" aria-pressed="${S.ver.orden === 'veces'}">Los que más caen primero</button><button type="button" data-orden="programa" aria-pressed="${S.ver.orden === 'programa'}">En orden de programa</button></div>
    <div class="tabla est"><table><thead><tr><th>Tema</th>${ex.map((x) => `<th>${x === '2026x' ? '26 extra' : x}</th>`).join('')}<th>Total</th><th>Cómo lo llevo</th></tr></thead>
    <tbody>${l.map((t) => { const e = est(t.id), n = tot(t.id); return `<tr><th scope="row"><span class="pil ${t.b}">${esc(corto(t))}</span> ${esc(t.t)}<div class="pista-b"><i class="${t.b}" style="width:${100 * n / max}%"></i></div></th>${ex.map((x) => `<td class="${por[t.id][x] ? 'si' : 'no'}">${por[t.id][x] || '·'}</td>`).join('')}<td><b>${n}</b></td><td>${e.n ? `<span class="pil n-${e.n}">${NIVEL[e.n]}</span>` : e.v1 ? 'Visto' : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
}

/* ── clics generales ── */
app.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, sec = seccion();
  if (d.op) {
    // Al responder se ve la correcta; se puede volver a pulsar para quitarlo y repetir.
    const ej = b.closest('.ej'), q = BANCO[sec].find((x) => x.id === ej.dataset.q), ops = $$('[data-op]', ej), ya = ej.dataset.resp === d.op;
    ops.forEach((o, i) => { o.classList.toggle('n-bien', !ya && i === q.c); o.classList.toggle('n-mal', !ya && o === b && i !== q.c); });
    if (ya) { delete ej.dataset.resp; $('.sol', ej).innerHTML = ''; return; }
    ej.dataset.resp = d.op;
    $('.sol', ej).innerHTML = `<p><strong>${+d.op === q.c ? 'Correcta.' : `No. Es la ${'abcd'[q.c]}).`}</strong></p>${q.s ? texto(q.s) : ''}`;
    const h = $('[data-hecha]', ej); if (!h.checked) { h.checked = true; h.dispatchEvent(new Event('change', { bubbles: true })); }
  } else if (d.nivel) {
    const id = b.closest('.tema').dataset.id, x = est(id); S.t[id] = { ...x, n: x.n === d.nivel ? '' : d.nivel }; guardar();
    $$('[data-nivel]', b.parentNode).forEach((o) => o.setAttribute('aria-pressed', o.dataset.nivel === S.t[id].n)); pintaCuentas();
  } else if (d.filtro) { S.ver.filtro = d.filtro; guardar(); vTemas(); $(`[data-filtro=${d.filtro}]`).focus(); }
  else if (d.tema) { const l = S.ver[sec]; S.ver[sec] = l.includes(d.tema) ? l.filter((x) => x !== d.tema) : [...l, d.tema]; guardar(); resultados(sec); }
  else if (d.bloque) {
    const ids = $$('[data-tema]:not(:disabled)', b.parentNode).map((x) => x.dataset.tema), l = S.ver[sec], todos = ids.every((i) => l.includes(i));
    S.ver[sec] = todos ? l.filter((i) => !ids.includes(i)) : [...new Set([...l, ...ids])]; guardar(); resultados(sec);
  } else if (d.orden) { S.ver.orden = d.orden; guardar(); vEstadisticas(); $(`[data-orden=${d.orden}]`).focus(); }
  else if ('editar' in d) { editando = b.closest('[data-c]').dataset.c; vEstudio(); $('#f-carta').scrollIntoView(); $('#c-a').focus({ preventScroll: true }); }
  else if ('borrar' in d) {
    if (!confirm('¿Borrar esta tarjeta?')) return;
    const id = b.closest('[data-c]').dataset.c; delete S.cartas[id]; delete S.marca[id];
    if (TARJETAS.some((c) => c.id === id)) S.borradas[id] = 1;
    if (editando === id) editando = null; guardar(); vEstudio(); aviso('Tarjeta borrada.');
  }
});
app.addEventListener('change', (e) => {
  const c = e.target;
  if (c.id.startsWith('v-')) { const id = c.id.slice(2); S.t[id] = { ...est(id), v1: c.checked }; guardar(); pintaCuentas(); }
  else if (c.dataset.hecha) { if (c.checked) S.hechas[c.dataset.hecha] = 1; else delete S.hechas[c.dataset.hecha]; guardar(); c.closest('.ej').classList.toggle('hecha', c.checked); }
});

/* ── cabecera ── */
const oscuro = () => S.tema !== 'claro';
const pintaModo = () => { if (S.tema) document.documentElement.dataset.tema = S.tema; else delete document.documentElement.dataset.tema; $('#b-tema').textContent = oscuro() ? 'Modo claro' : 'Modo oscuro'; };
$('#b-tema').onclick = () => { S.tema = oscuro() ? 'claro' : 'oscuro'; guardar(); pintaModo(); };
$('#b-copia').onclick = (e) => { const c = $('#copia'); c.hidden = !c.hidden; e.target.setAttribute('aria-expanded', !c.hidden); };
$('#b-bajar').onclick = () => {
  const h = new Date(), f = [h.getFullYear(), h.getMonth() + 1, h.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
  a.download = `opos-tai-copia-${f}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('#f-subir').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch { d = null; }
  if (!d || d.v !== 1 || !d.t || d.web !== 'tai') return aviso('Ese archivo no es una copia de esta web. No se ha cambiado nada.');
  if (!confirm('Se sustituirá lo que tienes ahora en este navegador por lo de la copia. ¿Seguimos?')) return;
  S = limpio(d); guardar(); pintaModo(); repaso = editando = null; pinta(); aviso('Copia recuperada.');
};

/* ── navegación ── */
const VISTAS = { temas: vTemas, reales: () => vEjercicios('reales'), simulados: () => vEjercicios('simulados'), estudio: vEstudio, estadisticas: vEstadisticas };
const seccion = () => VISTAS[location.hash.slice(1)] ? location.hash.slice(1) : 'temas';
function pinta() {
  const s = seccion(); aviso('');
  $$('nav a').forEach((a) => { if (a.hash === '#' + s) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current'); });
  VISTAS[s]();
}
addEventListener('hashchange', () => { repaso = editando = null; pinta(); scrollTo(0, 0); });
// Si la web está abierta en otra pestaña, recoge sus cambios en vez de pisarlos.
addEventListener('storage', (e) => { if (e.key === CLAVE) { S = leer(); pintaModo(); if (!repaso && document.activeElement?.tagName !== 'TEXTAREA') pinta(); } });
pintaModo(); pinta();
}
