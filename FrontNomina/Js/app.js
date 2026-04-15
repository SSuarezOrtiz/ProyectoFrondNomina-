/*
 * Talento Humano - Almacenamiento en localStorage y renderizado de tablas.
 * Todas las funciones están separadas para facilitar lectura y mantenimiento.
 */

const storageKeys = {
  empleados: 'nomina_empleados',
  cargos: 'nomina_cargos',
  nominas: 'nomina_nominas',
  pagos: 'nomina_pagos',
  conceptos: 'nomina_conceptos',
  deducciones: 'nomina_deducciones',
  bonificaciones: 'nomina_bonificaciones',
};

const defaultCargos = [
  { id: 'cargo-fijo-1', nombre: 'Auxiliar', salarioBase: 1500000 },
  { id: 'cargo-fijo-2', nombre: 'Analista', salarioBase: 2500000 },
  { id: 'cargo-fijo-3', nombre: 'Gerente', salarioBase: 4500000 },
];

function getStored(key) {
  const raw = localStorage.getItem(storageKeys[key]);
  return raw ? JSON.parse(raw) : [];
}

function setStored(key, value) {
  localStorage.setItem(storageKeys[key], JSON.stringify(value));
}

function ensureDefaultCargos() {
  const cargos = getStored('cargos');
  const existingIds = new Set(cargos.map(c => c.id));
  const merged = [...cargos];
  defaultCargos.forEach(dc => {
    if (!existingIds.has(dc.id)) {
      merged.push(dc);
    }
  });
  if (merged.length !== cargos.length) {
    setStored('cargos', merged);
  }
}


function setStored(key, value) {
  localStorage.setItem(storageKeys[key], JSON.stringify(value));
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function init() {
  ensureDefaultCargos();
  setupNav();
  bindEventos();
  renderAll();
}

function setupNav() {
  document.querySelectorAll('nav button[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      showView(btn.dataset.view);
    });
  });
}

function showView(viewId) {
  document.querySelectorAll('.vista').forEach(v => v.classList.remove('activa'));
  const target = document.getElementById(viewId);
  if (target) {
    target.classList.add('activa');
  }
}

function bindEventos() {
  document.getElementById('guardarEmpleado').addEventListener('click', guardarEmpleado);
  document.getElementById('guardarCargo').addEventListener('click', guardarCargo);
  document.getElementById('guardarNomina').addEventListener('click', guardarNomina);
  document.getElementById('guardarPago').addEventListener('click', guardarPago);
  document.getElementById('guardarConcepto').addEventListener('click', guardarConcepto);
  document.getElementById('guardarDeduccion').addEventListener('click', guardarDeduccion);
  document.getElementById('guardarBonificacion').addEventListener('click', guardarBonificacion);
}

function renderAll() {
  renderEmpleados();
  renderCargos();
  renderNominas();
  renderPagos();
  renderConceptos();
  renderDeducciones();
  renderBonificaciones();
  updateTotales();
  fillSelects();
}

/* ----------------------------- Helpers ----------------------------- */
function fillSelect(selectId, items, placeholder, getText) {
  const select = document.getElementById(selectId);
  if (!select) return;
  select.innerHTML = '';
  const emptyOption = document.createElement('option');
  emptyOption.value = '';
  emptyOption.textContent = placeholder;
  select.appendChild(emptyOption);
  items.forEach(item => {
    const opt = document.createElement('option');
    opt.value = item.id;
    opt.textContent = getText(item);
    select.appendChild(opt);
  });
}

function findById(list, id) {
  return list.find(item => item.id === id) || null;
}

function isFixedCargo(id) {
  return defaultCargos.some(c => c.id === id);
}

function formatCurrency(value) {
  const num = parseFloat(value);
  if (Number.isNaN(num)) return value;
  return num.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
}

function updateTotales() {
  document.getElementById('countEmpleados').textContent = getStored('empleados').length;
  document.getElementById('countNominas').textContent = getStored('nominas').length;
  document.getElementById('countPagos').textContent = getStored('pagos').length;
}

function fillSelects() {
  const empleados = getStored('empleados');
  fillSelect('empleadoCargo', getStored('cargos'), 'Selecciona un cargo', c => `${c.nombre} (${formatCurrency(c.salarioBase)})`);
  fillSelect('nominaEmpleado', empleados, 'Selecciona empleado', e => `${e.nombre} (${e.documento})`);
  fillSelect('pagoNomina', getStored('nominas'), 'Selecciona nómina', n => {
    const emp = findById(empleados, n.empleadoId);
    return emp ? `${emp.nombre} - ${n.periodo}` : n.periodo;
  });
  fillSelect('conceptoEmpleado', empleados, 'Selecciona empleado', e => `${e.nombre}`);
  fillSelect('deduccionEmpleado', empleados, 'Selecciona empleado', e => `${e.nombre}`);
  fillSelect('bonificacionEmpleado', empleados, 'Selecciona empleado', e => `${e.nombre}`);
}

/* --------------------------- Empleados --------------------------- */
function guardarEmpleado() {
  const nombre = document.getElementById('empleadoNombre').value.trim();
  const documento = document.getElementById('empleadoDocumento').value.trim();
  const salario = document.getElementById('empleadoSalario').value.trim();
  const cargoId = document.getElementById('empleadoCargo').value;

  const mensaje = document.getElementById('mensajeEmpleado');
  mensaje.textContent = '';

  if (!nombre || !documento || !salario) {
    mensaje.textContent = 'Por favor, completa todos los campos.';
    return;
  }

  const guardarBtn = document.getElementById('guardarEmpleado');
  const editingId = guardarBtn.dataset.editing;

  const empleados = getStored('empleados');
  const empleadoData = {
    nombre,
    documento,
    salario: parseFloat(salario) || 0,
    cargoId: cargoId || null,
  };

  if (editingId) {
    const index = empleados.findIndex(e => e.id === editingId);
    if (index !== -1) {
      empleados[index] = { ...empleados[index], ...empleadoData };
      mensaje.textContent = 'Empleado actualizado correctamente.';
    }
  } else {
    empleados.push({ id: generateId(), ...empleadoData });
    mensaje.textContent = 'Empleado guardado correctamente.';
  }

  setStored('empleados', empleados);
  clearEmpleadoForm();
  renderEmpleados();
  fillSelects();
  updateTotales();
}

function renderEmpleados() {
  const tbody = document.querySelector('#tablaEmpleados tbody');
  if (!tbody) return;
  const empleados = getStored('empleados');
  const cargos = getStored('cargos');
  tbody.innerHTML = '';

  empleados.forEach(emp => {
    const tr = document.createElement('tr');
    const cargo = findById(cargos, emp.cargoId);

    tr.innerHTML = `
      <td>${emp.nombre}</td>
      <td>${emp.documento}</td>
      <td>${formatCurrency(emp.salario)}</td>
      <td>${cargo ? cargo.nombre : '-'}${cargo ? ` (${formatCurrency(cargo.salarioBase)})` : ''}</td>
      <td>
        <button class="small" data-action="editar" data-id="${emp.id}">Editar</button>
        <button class="small" data-action="eliminar" data-id="${emp.id}">Eliminar</button>
      </td>
    `;

    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button').forEach(btn => {
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'editar') btn.addEventListener('click', () => editarEmpleado(id));
    if (action === 'eliminar') btn.addEventListener('click', () => eliminarEmpleado(id));
  });
}

function editarEmpleado(id) {
  const empleados = getStored('empleados');
  const emp = findById(empleados, id);
  if (!emp) return;

  document.getElementById('empleadoNombre').value = emp.nombre;
  document.getElementById('empleadoDocumento').value = emp.documento;
  document.getElementById('empleadoSalario').value = emp.salario;
  document.getElementById('empleadoCargo').value = emp.cargoId || '';

  const guardarBtn = document.getElementById('guardarEmpleado');
  guardarBtn.textContent = 'Actualizar empleado';
  guardarBtn.dataset.editing = id;
}

function eliminarEmpleado(id) {
  if (!confirm('¿Eliminar este empleado?')) return;
  const empleados = getStored('empleados').filter(e => e.id !== id);
  setStored('empleados', empleados);
  renderEmpleados();
  fillSelects();
  updateTotales();
}

function clearEmpleadoForm() {
  document.getElementById('empleadoNombre').value = '';
  document.getElementById('empleadoDocumento').value = '';
  document.getElementById('empleadoSalario').value = '';
  document.getElementById('empleadoCargo').value = '';

  const mensaje = document.getElementById('mensajeEmpleado');
  if (mensaje) mensaje.textContent = '';

  const guardarBtn = document.getElementById('guardarEmpleado');
  guardarBtn.textContent = 'Guardar empleado';
  delete guardarBtn.dataset.editing;
}

/* ----------------------------- Cargos ----------------------------- */
function guardarCargo() {
  const nombre = document.getElementById('cargoNombre').value.trim();
  const salarioBase = document.getElementById('cargoSalario').value.trim();
  const mensaje = document.getElementById('mensajeCargo');
  mensaje.textContent = '';

  if (!nombre || !salarioBase) {
    mensaje.textContent = 'Por favor, completa todos los campos.';
    return;
  }

  const guardarBtn = document.getElementById('guardarCargo');
  const editingId = guardarBtn.dataset.editing;
  const cargos = getStored('cargos');
  const cargoData = {
    nombre,
    salarioBase: parseFloat(salarioBase) || 0,
  };

  if (editingId) {
    const idx = cargos.findIndex(c => c.id === editingId);
    if (idx !== -1) {
      cargos[idx] = { ...cargos[idx], ...cargoData };
      mensaje.textContent = 'Cargo actualizado correctamente.';
    }
  } else {
    cargos.push({ id: generateId(), ...cargoData });
    mensaje.textContent = 'Cargo guardado correctamente.';
  }

  setStored('cargos', cargos);
  clearCargoForm();
  renderCargos();
  fillSelects();
}

function editarCargo(id) {
  const cargos = getStored('cargos');
  const cargo = findById(cargos, id);
  if (!cargo) return;

  document.getElementById('cargoNombre').value = cargo.nombre;
  document.getElementById('cargoSalario').value = cargo.salarioBase;

  const guardarBtn = document.getElementById('guardarCargo');
  guardarBtn.textContent = 'Actualizar cargo';
  guardarBtn.dataset.editing = id;
}

function eliminarCargo(id) {
  if (isFixedCargo(id)) {
    alert('Este cargo es fijo y no puede eliminarse.');
    return;
  }

  if (!confirm('¿Eliminar este cargo?')) return;

  const cargos = getStored('cargos').filter(c => c.id !== id);
  setStored('cargos', cargos);
  renderCargos();
  fillSelects();
}

function clearCargoForm() {
  document.getElementById('cargoNombre').value = '';
  document.getElementById('cargoSalario').value = '';

  const mensaje = document.getElementById('mensajeCargo');
  if (mensaje) mensaje.textContent = '';

  const guardarBtn = document.getElementById('guardarCargo');
  guardarBtn.textContent = 'Guardar cargo';
  delete guardarBtn.dataset.editing;
}


function renderCargos() {
  const tbody = document.querySelector('#tablaCargos tbody');
  if (!tbody) return;
  const cargos = getStored('cargos');
  tbody.innerHTML = '';

  cargos.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.nombre}</td>
      <td>${formatCurrency(c.salarioBase)}</td>
      <td>
        <button class="small" data-action="editar" data-id="${c.id}">Editar</button>
        ${isFixedCargo(c.id) ? '' : `<button class="small" data-action="eliminar" data-id="${c.id}">Eliminar</button>`}
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button').forEach(btn => {
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'editar') btn.addEventListener('click', () => editarCargo(id));
    if (action === 'eliminar') btn.addEventListener('click', () => eliminarCargo(id));
  });
}

function clearCargoForm() {
  document.getElementById('cargoNombre').value = '';
  document.getElementById('cargoSalario').value = '';
}

/* ----------------------------- Nóminas ----------------------------- */
function guardarNomina() {
  const empleadoId = document.getElementById('nominaEmpleado').value;
  const periodo = document.getElementById('nominaPeriodo').value.trim();
  const mensaje = document.getElementById('mensajeNomina');
  mensaje.textContent = '';

  if (!empleadoId || !periodo) {
    mensaje.textContent = 'Selecciona un empleado y un periodo.';
    return;
  }

  const empleados = getStored('empleados');
  const empleado = findById(empleados, empleadoId);
  if (!empleado) {
    mensaje.textContent = 'Empleado no encontrado.';
    return;
  }

  const nominas = getStored('nominas');
  nominas.push({
    id: generateId(),
    empleadoId,
    periodo,
    salarioBase: empleado.salario,
    creadoEn: new Date().toISOString(),
  });

  setStored('nominas', nominas);
  mensaje.textContent = 'Nómina generada correctamente.';
  clearNominaForm();
  renderNominas();
  fillSelects();
  updateTotales();
}

function renderNominas() {
  const tbody = document.querySelector('#tablaNominas tbody');
  if (!tbody) return;
  const nominas = getStored('nominas');
  const empleados = getStored('empleados');
  tbody.innerHTML = '';

  nominas.forEach(n => {
    const empleado = findById(empleados, n.empleadoId);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${empleado ? empleado.nombre : '—'}</td>
      <td>${empleado ? empleado.documento : '—'}</td>
      <td>${n.periodo}</td>
      <td>${formatCurrency(n.salarioBase)}</td>
      <td>
        <button class="small" data-action="eliminar" data-id="${n.id}">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button').forEach(btn => {
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'eliminar') btn.addEventListener('click', () => eliminarNomina(id));
  });
}

function eliminarNomina(id) {
  if (!confirm('¿Eliminar esta nómina?')) return;
  const nominas = getStored('nominas').filter(n => n.id !== id);
  setStored('nominas', nominas);
  renderNominas();
  fillSelects();
  updateTotales();
}

function clearNominaForm() {
  document.getElementById('nominaEmpleado').value = '';
  document.getElementById('nominaPeriodo').value = '';
}

/* ----------------------------- Pagos ----------------------------- */
function guardarPago() {
  const nominaId = document.getElementById('pagoNomina').value;
  const monto = document.getElementById('pagoMonto').value.trim();
  const fecha = document.getElementById('pagoFecha').value;
  const mensaje = document.getElementById('mensajePago');
  mensaje.textContent = '';

  if (!nominaId || !monto || !fecha) {
    mensaje.textContent = 'Completa todos los campos.';
    return;
  }

  const pagos = getStored('pagos');
  pagos.push({
    id: generateId(),
    nominaId,
    monto: parseFloat(monto) || 0,
    fecha,
  });

  setStored('pagos', pagos);
  mensaje.textContent = 'Pago registrado correctamente.';
  clearPagoForm();
  renderPagos();
  updateTotales();
}

function renderPagos() {
  const tbody = document.querySelector('#tablaPagos tbody');
  if (!tbody) return;
  const pagos = getStored('pagos');
  const nominas = getStored('nominas');
  const empleados = getStored('empleados');
  tbody.innerHTML = '';

  pagos.forEach(p => {
    const nomina = findById(nominas, p.nominaId);
    const empleado = nomina ? findById(empleados, nomina.empleadoId) : null;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${empleado ? empleado.nombre : '—'}</td>
      <td>${nomina ? nomina.periodo : '—'}</td>
      <td>${formatCurrency(p.monto)}</td>
      <td>${p.fecha}</td>
      <td>
        <button class="small" data-action="eliminar" data-id="${p.id}">Eliminar</button>
      </td>
    `;

    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button').forEach(btn => {
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'eliminar') btn.addEventListener('click', () => eliminarPago(id));
  });
}

function eliminarPago(id) {
  if (!confirm('¿Eliminar este pago?')) return;
  const pagos = getStored('pagos').filter(p => p.id !== id);
  setStored('pagos', pagos);
  renderPagos();
  updateTotales();
}

function clearPagoForm() {
  document.getElementById('pagoNomina').value = '';
  document.getElementById('pagoMonto').value = '';
  document.getElementById('pagoFecha').value = '';
}

/* --------------------------- Conceptos --------------------------- */
function guardarConcepto() {
  const empleadoId = document.getElementById('conceptoEmpleado').value;
  const nombre = document.getElementById('conceptoNombre').value.trim();
  const valor = document.getElementById('conceptoValor').value.trim();
  const mensaje = document.getElementById('mensajeConcepto');
  mensaje.textContent = '';

  if (!empleadoId || !nombre || !valor) {
    mensaje.textContent = 'Completa todos los campos.';
    return;
  }

  const conceptos = getStored('conceptos');
  conceptos.push({
    id: generateId(),
    empleadoId,
    nombre,
    valor: parseFloat(valor) || 0,
  });

  setStored('conceptos', conceptos);
  mensaje.textContent = 'Concepto guardado correctamente.';
  clearConceptoForm();
  renderConceptos();
}

function renderConceptos() {
  const tbody = document.querySelector('#tablaConceptos tbody');
  if (!tbody) return;
  const conceptos = getStored('conceptos');
  const empleados = getStored('empleados');
  tbody.innerHTML = '';

  conceptos.forEach(c => {
    const empleado = findById(empleados, c.empleadoId);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${empleado ? empleado.nombre : '—'}</td>
      <td>${c.nombre}</td>
      <td>${formatCurrency(c.valor)}</td>
      <td>
        <button class="small" data-action="eliminar" data-id="${c.id}">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button').forEach(btn => {
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'eliminar') btn.addEventListener('click', () => eliminarConcepto(id));
  });
}

function eliminarConcepto(id) {
  if (!confirm('¿Eliminar este concepto?')) return;
  const conceptos = getStored('conceptos').filter(c => c.id !== id);
  setStored('conceptos', conceptos);
  renderConceptos();
}

function clearConceptoForm() {
  document.getElementById('conceptoEmpleado').value = '';
  document.getElementById('conceptoNombre').value = '';
  document.getElementById('conceptoValor').value = '';
}

/* --------------------------- Deducciones --------------------------- */
function guardarDeduccion() {
  const empleadoId = document.getElementById('deduccionEmpleado').value;
  const nombre = document.getElementById('deduccionNombre').value.trim();
  const valor = document.getElementById('deduccionValor').value.trim();
  const mensaje = document.getElementById('mensajeDeduccion');
  mensaje.textContent = '';

  if (!empleadoId || !nombre || !valor) {
    mensaje.textContent = 'Completa todos los campos.';
    return;
  }

  const deducciones = getStored('deducciones');
  deducciones.push({
    id: generateId(),
    empleadoId,
    nombre,
    valor: parseFloat(valor) || 0,
  });

  setStored('deducciones', deducciones);
  mensaje.textContent = 'Deducción guardada correctamente.';
  clearDeduccionForm();
  renderDeducciones();
}

function renderDeducciones() {
  const tbody = document.querySelector('#tablaDeducciones tbody');
  if (!tbody) return;
  const deducciones = getStored('deducciones');
  const empleados = getStored('empleados');
  tbody.innerHTML = '';

  deducciones.forEach(d => {
    const empleado = findById(empleados, d.empleadoId);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${empleado ? empleado.nombre : '—'}</td>
      <td>${d.nombre}</td>
      <td>${formatCurrency(d.valor)}</td>
      <td>
        <button class="small" data-action="eliminar" data-id="${d.id}">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button').forEach(btn => {
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'eliminar') btn.addEventListener('click', () => eliminarDeduccion(id));
  });
}

function eliminarDeduccion(id) {
  if (!confirm('¿Eliminar esta deducción?')) return;
  const deducciones = getStored('deducciones').filter(d => d.id !== id);
  setStored('deducciones', deducciones);
  renderDeducciones();
}

function clearDeduccionForm() {
  document.getElementById('deduccionEmpleado').value = '';
  document.getElementById('deduccionNombre').value = '';
  document.getElementById('deduccionValor').value = '';
}

/* ------------------------- Bonificaciones ------------------------- */
function guardarBonificacion() {
  const empleadoId = document.getElementById('bonificacionEmpleado').value;
  const nombre = document.getElementById('bonificacionNombre').value.trim();
  const valor = document.getElementById('bonificacionValor').value.trim();
  const mensaje = document.getElementById('mensajeBonificacion');
  mensaje.textContent = '';

  if (!empleadoId || !nombre || !valor) {
    mensaje.textContent = 'Completa todos los campos.';
    return;
  }

  const bonificaciones = getStored('bonificaciones');
  bonificaciones.push({
    id: generateId(),
    empleadoId,
    nombre,
    valor: parseFloat(valor) || 0,
  });

  setStored('bonificaciones', bonificaciones);
  mensaje.textContent = 'Bonificación guardada correctamente.';
  clearBonificacionForm();
  renderBonificaciones();
}

function renderBonificaciones() {
  const tbody = document.querySelector('#tablaBonificaciones tbody');
  if (!tbody) return;
  const bonificaciones = getStored('bonificaciones');
  const empleados = getStored('empleados');
  tbody.innerHTML = '';

  bonificaciones.forEach(b => {
    const empleado = findById(empleados, b.empleadoId);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${empleado ? empleado.nombre : '—'}</td>
      <td>${b.nombre}</td>
      <td>${formatCurrency(b.valor)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function clearBonificacionForm() {
  document.getElementById('bonificacionEmpleado').value = '';
  document.getElementById('bonificacionNombre').value = '';
  document.getElementById('bonificacionValor').value = '';
}

/* ------------------------ Inicializar Página ------------------------ */
document.addEventListener('DOMContentLoaded', init);
