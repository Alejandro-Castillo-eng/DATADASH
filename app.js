const state = {
  rows: [],
  filtered: [],
  filters: {
    program: "",
    studyMode: "",
    gender: "",
    faculty: "",
    campus: "",
    department: "",
    ageRange: "",
  },
};

const colors = ["#176b5d", "#d1533f", "#2d5f9a", "#c3912f", "#6b5b95", "#4f7f52"];

const els = {
  programSearch: document.querySelector("#programSearch"),
  studyModeFilter: document.querySelector("#studyModeFilter"),
  genderFilter: document.querySelector("#genderFilter"),
  facultyFilter: document.querySelector("#facultyFilter"),
  campusFilter: document.querySelector("#campusFilter"),
  departmentFilter: document.querySelector("#departmentFilter"),
  ageFilter: document.querySelector("#ageFilter"),
  resetFilters: document.querySelector("#resetFilters"),
  activeFilterCount: document.querySelector("#activeFilterCount"),
  totalStudents: document.querySelector("#totalStudents"),
  studentShare: document.querySelector("#studentShare"),
  paymentRate: document.querySelector("#paymentRate"),
  paymentCount: document.querySelector("#paymentCount"),
  riskRate: document.querySelector("#riskRate"),
  riskCount: document.querySelector("#riskCount"),
  avgCourses: document.querySelector("#avgCourses"),
  programChart: document.querySelector("#programChart"),
  modeDonut: document.querySelector("#modeDonut"),
  modeLegend: document.querySelector("#modeLegend"),
  genderChart: document.querySelector("#genderChart"),
  ageChart: document.querySelector("#ageChart"),
  facultyChart: document.querySelector("#facultyChart"),
  detailRows: document.querySelector("#detailRows"),
};

function formatNumber(value) {
  return new Intl.NumberFormat("es-PE").format(value);
}

function formatPercent(value) {
  if (!Number.isFinite(value)) return "0.0%";
  return `${value.toFixed(1)}%`;
}

function countBy(rows, key) {
  const counts = new Map();
  rows.forEach((row) => {
    const value = row[key] || "Sin dato";
    counts.set(value, (counts.get(value) || 0) + 1);
  });
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

function fillSelect(select, rows, key, label = "Todos") {
  const values = countBy(rows, key)
    .map(([value]) => value)
    .filter((value) => value !== "Sin dato")
    .sort((a, b) => a.localeCompare(b, "es"));

  select.innerHTML = `<option value="">${label}</option>${values
    .map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`)
    .join("")}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function applyFilters() {
  const query = state.filters.program.trim().toLowerCase();
  state.filtered = state.rows.filter((row) => {
    if (query && !row.program.toLowerCase().includes(query)) return false;
    if (state.filters.studyMode && row.studyMode !== state.filters.studyMode) return false;
    if (state.filters.gender && row.gender !== state.filters.gender) return false;
    if (state.filters.faculty && row.faculty !== state.filters.faculty) return false;
    if (state.filters.campus && row.campus !== state.filters.campus) return false;
    if (state.filters.department && row.department !== state.filters.department) return false;
    if (state.filters.ageRange && row.ageRange !== state.filters.ageRange) return false;
    return true;
  });
  render();
}

function render() {
  renderMetrics();
  renderBarChart(els.programChart, countBy(state.filtered, "program").slice(0, 10));
  renderDonut(countBy(state.filtered, "studyMode"));
  renderCompactBars(els.genderChart, countBy(state.filtered, "gender"));
  renderCompactBars(els.ageChart, countBy(state.filtered, "ageRange").sort(sortAgeRanges));
  renderBarChart(els.facultyChart, countBy(state.filtered, "faculty"));
  renderTable();
  renderActiveFilters();
}

function renderMetrics() {
  const total = state.filtered.length;
  const paid2023 = state.filtered.filter((row) => row.tuition2023 === 1).length;
  const atRisk = state.filtered.filter((row) => row.atRiskCourses > 0).length;
  const avgCourses = total
    ? state.filtered.reduce((sum, row) => sum + row.enrolledCourses, 0) / total
    : 0;

  els.totalStudents.textContent = formatNumber(total);
  els.studentShare.textContent = `${formatPercent((total / state.rows.length) * 100)} del dataset`;
  els.paymentRate.textContent = formatPercent((paid2023 / total) * 100);
  els.paymentCount.textContent = `${formatNumber(paid2023)} con pago registrado`;
  els.riskRate.textContent = formatPercent((atRisk / total) * 100);
  els.riskCount.textContent = `${formatNumber(atRisk)} con al menos un curso`;
  els.avgCourses.textContent = avgCourses.toFixed(2);
}

function renderBarChart(container, entries) {
  if (!entries.length) {
    container.innerHTML = `<div class="empty-state">No hay datos para mostrar.</div>`;
    return;
  }

  const max = Math.max(...entries.map((entry) => entry[1]));
  container.innerHTML = entries
    .map(([label, value], index) => {
      const width = max ? (value / max) * 100 : 0;
      const color = colors[index % colors.length];
      return `
        <div class="bar-row" title="${escapeHtml(label)}">
          <div class="bar-label">${escapeHtml(label)}</div>
          <div class="track"><div class="fill" style="width:${width}%; background:${color}"></div></div>
          <div class="bar-value">${formatNumber(value)}</div>
        </div>
      `;
    })
    .join("");
}

function renderCompactBars(container, entries) {
  if (!entries.length) {
    container.innerHTML = `<div class="empty-state">No hay datos para mostrar.</div>`;
    return;
  }

  const max = Math.max(...entries.map((entry) => entry[1]));
  container.innerHTML = entries
    .map(([label, value], index) => {
      const width = max ? (value / max) * 100 : 0;
      return `
        <div class="compact-row">
          <div class="bar-label">${escapeHtml(label)}</div>
          <div class="track"><div class="fill" style="width:${width}%; background:${colors[index % colors.length]}"></div></div>
          <div class="bar-value">${formatNumber(value)}</div>
        </div>
      `;
    })
    .join("");
}

function renderDonut(entries) {
  const total = entries.reduce((sum, entry) => sum + entry[1], 0);
  if (!total) {
    els.modeDonut.style.background = "#edf1ee";
    els.modeLegend.innerHTML = `<div class="empty-state">No hay datos para mostrar.</div>`;
    return;
  }

  let start = 0;
  const segments = entries.map(([label, value], index) => {
    const degrees = (value / total) * 360;
    const end = start + degrees;
    const segment = `${colors[index % colors.length]} ${start}deg ${end}deg`;
    start = end;
    return { label, value, segment, color: colors[index % colors.length] };
  });

  els.modeDonut.style.background = `conic-gradient(${segments.map((item) => item.segment).join(", ")})`;
  els.modeLegend.innerHTML = segments
    .map(
      (item) => `
        <div class="legend-item">
          <span class="legend-left"><span class="dot" style="background:${item.color}"></span>${escapeHtml(item.label)}</span>
          <strong>${formatNumber(item.value)}</strong>
        </div>
      `,
    )
    .join("");
}

function renderTable() {
  const rows = state.filtered.slice(0, 50);
  if (!rows.length) {
    els.detailRows.innerHTML = `<tr><td colspan="7" class="empty-state">No hay registros para los filtros seleccionados.</td></tr>`;
    return;
  }

  els.detailRows.innerHTML = rows
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.program)}</td>
          <td>${escapeHtml(row.faculty)}</td>
          <td>${escapeHtml(row.studyMode)}</td>
          <td>${escapeHtml(row.gender)}</td>
          <td>${escapeHtml(row.ageRange || "Sin dato")}</td>
          <td>${escapeHtml(row.campus)}</td>
          <td>${formatNumber(row.atRiskCourses)}</td>
        </tr>
      `,
    )
    .join("");
}

function renderActiveFilters() {
  const active = Object.values(state.filters).filter(Boolean).length;
  els.activeFilterCount.textContent = active ? `${active} filtro${active === 1 ? "" : "s"} activo${active === 1 ? "" : "s"}` : "Sin filtros activos";
}

function sortAgeRanges(a, b) {
  const order = ["<=18", "19-20", "21-23", "24-29", ">=30", "Sin dato"];
  return order.indexOf(a[0]) - order.indexOf(b[0]);
}

function bindEvents() {
  els.programSearch.addEventListener("input", (event) => {
    state.filters.program = event.target.value;
    applyFilters();
  });

  [
    ["studyMode", els.studyModeFilter],
    ["gender", els.genderFilter],
    ["faculty", els.facultyFilter],
    ["campus", els.campusFilter],
    ["department", els.departmentFilter],
    ["ageRange", els.ageFilter],
  ].forEach(([key, element]) => {
    element.addEventListener("change", (event) => {
      state.filters[key] = event.target.value;
      applyFilters();
    });
  });

  els.resetFilters.addEventListener("click", () => {
    state.filters = {
      program: "",
      studyMode: "",
      gender: "",
      faculty: "",
      campus: "",
      department: "",
      ageRange: "",
    };
    els.programSearch.value = "";
    els.studyModeFilter.value = "";
    els.genderFilter.value = "";
    els.facultyFilter.value = "";
    els.campusFilter.value = "";
    els.departmentFilter.value = "";
    els.ageFilter.value = "";
    applyFilters();
  });
}

async function init() {
  const response = await fetch("./data/enrollment.json");
  state.rows = await response.json();
  state.filtered = state.rows;

  fillSelect(els.studyModeFilter, state.rows, "studyMode", "Todas");
  fillSelect(els.genderFilter, state.rows, "gender", "Todos");
  fillSelect(els.facultyFilter, state.rows, "faculty", "Todas");
  fillSelect(els.campusFilter, state.rows, "campus", "Todos");
  fillSelect(els.departmentFilter, state.rows, "department", "Todos");
  fillSelect(els.ageFilter, state.rows, "ageRange", "Todos");

  bindEvents();
  render();
}

init().catch((error) => {
  document.body.innerHTML = `<main class="empty-state">No se pudo cargar el dashboard: ${escapeHtml(error.message)}</main>`;
});
