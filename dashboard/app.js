const DATA_URL_CANDIDATES = [
  "../data/processed/jobs_clean.csv",
  "/data/processed/jobs_clean.csv",
  "./../data/processed/jobs_clean.csv"
];

let allData = [];
let filteredData = [];
let charts = {};
let currentPage = 1;
const pageSize = 20;

function showError(message) {
  const box = document.getElementById("error-box");
  if (!box) return;
  box.style.display = "block";
  box.textContent = message;
}

function hideError() {
  const box = document.getElementById("error-box");
  if (!box) return;
  box.style.display = "none";
  box.textContent = "";
}

async function findWorkingCsvUrl() {
  for (const url of DATA_URL_CANDIDATES) {
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (res.ok) return url;
    } catch (e) {
      // ignore and continue
    }
  }
  return null;
}

const SKILL_PATTERNS = [
  ["Python", /\bpython\b/i],
  ["SQL", /\bsql\b/i],
  ["Java", /\bjava\b/i],
  ["JavaScript", /\bjavascript\b|\bjs\b/i],
  ["TypeScript", /\btypescript\b|\bts\b/i],
  ["React", /\breact\b/i],
  ["Node.js", /\bnode\.?js\b/i],
  ["C++", /\bc\+\+\b/i],
  ["C#", /\bc#\b|\.net/i],
  ["Go", /\bgo(lang)?\b/i],
  ["Kubernetes", /\bkubernetes\b|\bk8s\b/i],
  ["Docker", /\bdocker\b/i],
  ["AWS", /\baws\b|amazon web services/i],
  ["Azure", /\bazure\b/i],
  ["GCP", /\bgcp\b|google cloud/i],
  ["Spark", /\bspark\b/i],
  ["Hadoop", /\bhadoop\b/i],
  ["Airflow", /\bairflow\b/i],
  ["Tableau", /\btableau\b/i],
  ["Power BI", /power\s*bi/i],
  ["Machine Learning", /machine learning|\bml\b/i],
  ["NLP", /\bnlp\b|natural language/i],
  ["Computer Vision", /computer vision/i],
  ["DevOps", /\bdevops\b/i],
  ["QA", /\bqa\b|testing|test automation/i]
];

const EUROPE_COUNTRIES = [
  "Albania", "Andorra", "Armenia", "Austria", "Azerbaijan", "Belarus", "Belgium",
  "Bosnia and Herzegovina", "Bulgaria", "Croatia", "Cyprus", "Czech Republic", "Denmark",
  "Estonia", "Finland", "France", "Georgia", "Germany", "Greece", "Hungary", "Iceland",
  "Ireland", "Italy", "Kosovo", "Latvia", "Liechtenstein", "Lithuania", "Luxembourg",
  "Malta", "Moldova", "Monaco", "Montenegro", "Netherlands", "North Macedonia", "Norway",
  "Poland", "Portugal", "Romania", "Russia", "San Marino", "Serbia", "Slovakia", "Slovenia",
  "Spain", "Sweden", "Switzerland", "Turkey", "Ukraine", "United Kingdom", "Vatican City", "Remote"
];

const COUNTRY_ALIASES = {
  uk: "United Kingdom",
  england: "United Kingdom",
  scotland: "United Kingdom",
  wales: "United Kingdom",
  "northern ireland": "United Kingdom",
  "great britain": "United Kingdom",
  "czechia": "Czech Republic",
  "republic of ireland": "Ireland",
  "the netherlands": "Netherlands",
  "macedonia": "North Macedonia"
};

const FX_TO_USD = {
  USD: 1.0,
  EUR: 1.08,
  GBP: 1.27,
  CHF: 1.11,
  PLN: 0.25,
  SEK: 0.095,
  NOK: 0.094,
  DKK: 0.145,
  CZK: 0.043,
  HUF: 0.0028,
  RON: 0.22,
  TRY: 0.031,
  UAH: 0.025,
  RUB: 0.011,
  CAD: 0.74,
  AUD: 0.66
};

const JOB_FAMILY_RULES = [
  ["Data Engineer", /\bdata engineer\b|data platform|etl\b|analytics engineer|big data|datawarehouse/i],
  ["Machine Learning Engineer", /machine learning|mlops|ai engineer|nlp|computer vision/i],
  ["Data Scientist", /\bdata scientist\b/i],
  ["Data Analyst", /\bdata analyst\b|business intelligence|bi analyst|analytics\b|business analyst/i],
  ["DevOps Engineer", /\bdevops\b|\bsre\b|site reliability|infrastructure engineer|platform engineer/i],
  ["Cloud Engineer", /\bcloud engineer\b|\baws\b|\bazure\b|\bgcp\b|kubernetes/i],
  ["Backend Developer", /\bbackend\b|back-end|api developer|java developer|python developer/i],
  ["Frontend Developer", /\bfrontend\b|front-end|react developer|ui developer|web developer/i],
  ["Full Stack Developer", /full[\s-]?stack/i],
  ["QA Engineer", /\bqa\b|quality assurance|test automation|software tester/i],
  ["Software Engineer", /software engineer|software developer|application developer/i]
];

const EUROPE_COUNTRIES_SORTED = [...EUROPE_COUNTRIES].sort((a, b) => b.length - a.length);

function toNumber(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function normalizeEmptyValue(v) {
  const s = String(v ?? "").trim();
  if (!s) return "";
  if (/^(nan|null|none|unknown|n\/a|na)$/i.test(s)) return "";
  return s;
}

function safeText(v, fallback = "Unknown") {
  const s = normalizeEmptyValue(v);
  return s ? s : fallback;
}

function money(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return "n/a";
  return `$${Math.round(v).toLocaleString("en-US")}`;
}

function truncateLabel(s, max = 34) {
  const t = String(s ?? "");
  return t.length > max ? `${t.slice(0, max - 1)}...` : t;
}

function rankColor(index, total) {
  const ratio = total > 1 ? index / (total - 1) : 0;
  const hue = 168 - Math.round(ratio * 132);
  return `hsla(${hue}, 72%, 42%, 0.88)`;
}

function getCanvas(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing chart element: ${id}`);
  return el;
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toBinaryFlag(...values) {
  for (const v of values) {
    if (v === null || v === undefined) continue;
    const s = String(v).trim().toLowerCase();
    if (s === "1" || s === "true" || s === "yes") return 1;
    if (s === "0" || s === "false" || s === "no") return 0;
  }
  return 0;
}

function normalizeCountryName(v) {
  const raw = normalizeEmptyValue(v);
  if (!raw) return "";

  const lower = raw.toLowerCase();
  if (COUNTRY_ALIASES[lower]) return COUNTRY_ALIASES[lower];

  const exact = EUROPE_COUNTRIES.find((country) => country.toLowerCase() === lower);
  if (exact) return exact;

  return raw;
}

function inferCountry(row) {
  const directFields = [row.country_clean, row.country_requested, row.country];
  for (const field of directFields) {
    const normalized = normalizeCountryName(field);
    if (normalized) return normalized;
  }

  const location = normalizeEmptyValue(row.location).toLowerCase();
  if (!location) return "Unknown";
  if (/(remote|work from home|home office|anywhere)/i.test(location)) return "Remote";

  for (const country of EUROPE_COUNTRIES_SORTED) {
    const rx = new RegExp(`\\b${escapeRegExp(country.toLowerCase())}\\b`, "i");
    if (rx.test(location)) return country;
  }

  if (/\b(uk|england|scotland|wales|northern ireland)\b/i.test(location)) return "United Kingdom";
  if (/\b(united states|usa|u\.s\.)\b/i.test(location)) return "United States";

  return "Unknown";
}

function parseAmountToken(token) {
  if (!token) return null;
  const compact = String(token).replace(/\s+/g, "").replace(/,/g, "").toLowerCase();
  const m = compact.match(/^(\d+(?:\.\d+)?)([km])?$/i);
  if (!m) return null;
  const value = Number(m[1]);
  if (!Number.isFinite(value)) return null;
  const suffix = (m[2] || "").toLowerCase();
  if (suffix === "k") return value * 1_000;
  if (suffix === "m") return value * 1_000_000;
  return value;
}

function detectCurrency(salaryText) {
  const s = String(salaryText || "").toLowerCase();
  if (s.includes("€") || /\beur\b/.test(s)) return "EUR";
  if (s.includes("£") || /\bgbp\b/.test(s)) return "GBP";
  if (/\bpln\b/.test(s)) return "PLN";
  if (/\bsek\b/.test(s)) return "SEK";
  if (/\bnok\b/.test(s)) return "NOK";
  if (/\bdkk\b/.test(s)) return "DKK";
  if (/\bchf\b/.test(s)) return "CHF";
  if (/\bczk\b/.test(s)) return "CZK";
  if (/\bhuf\b/.test(s)) return "HUF";
  if (/\bron\b/.test(s)) return "RON";
  if (/\btry\b/.test(s)) return "TRY";
  if (/\buah\b/.test(s)) return "UAH";
  if (/\brub\b/.test(s)) return "RUB";
  if (/\bcad\b/.test(s)) return "CAD";
  if (/\baud\b/.test(s)) return "AUD";
  if (s.includes("$") || /\busd\b/.test(s)) return "USD";
  return "USD";
}

function detectSalaryPeriodFactor(salaryText) {
  const s = String(salaryText || "").toLowerCase();
  if (/\b(hour|hr|hourly)\b/.test(s)) return 160;
  if (/\b(day|daily)\b/.test(s)) return 22;
  if (/\b(week|weekly)\b/.test(s)) return 4.33;
  if (/\b(month|monthly|mo)\b/.test(s)) return 1;
  if (/\b(year|annual|annum|yr|yearly)\b/.test(s)) return 1 / 12;
  return 1 / 12;
}

function parseSalaryToMonthlyUsd(salaryText) {
  const text = normalizeEmptyValue(salaryText);
  if (!text) return null;

  const rawMatches = text.match(/\d+(?:[.,]\d+)?\s*[kKmM]?/g) || [];
  const values = rawMatches.map(parseAmountToken).filter((v) => v !== null);
  if (!values.length) return null;

  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const avgVal = (minVal + maxVal) / 2;

  const currency = detectCurrency(text);
  const fx = FX_TO_USD[currency] || 1.0;
  const monthlyFactor = detectSalaryPeriodFactor(text);

  const monthlyNative = avgVal * monthlyFactor;
  const monthlyUsd = monthlyNative * fx;

  if (!Number.isFinite(monthlyUsd) || monthlyUsd <= 0) return null;
  if (monthlyUsd > 300000) return null;

  return monthlyUsd;
}

function inferCategory(row) {
  const original = normalizeEmptyValue(row.category).toUpperCase();
  if (original === "IT" || original === "DS") return original;
  const text = `${row.title || ""} ${row.query || ""} ${row.snippet || ""}`.toLowerCase();
  if (/data scientist|data analyst|machine learning|mlops|ai engineer|nlp|computer vision/.test(text)) return "DS";
  return "IT";
}

function inferJobFamily(row) {
  const raw = normalizeEmptyValue(row.job_family);
  if (raw) return raw;
  const text = `${row.title || ""} ${row.query || ""} ${row.snippet || ""}`.toLowerCase();
  for (const [label, rx] of JOB_FAMILY_RULES) {
    if (rx.test(text)) return label;
  }
  return "Software Engineer";
}


function topCounts(rows, field, limit = 10) {
  const map = new Map();
  rows.forEach((r) => {
    const key = safeText(r[field], "Unknown");
    map.set(key, (map.get(key) || 0) + 1);
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[m - 1] + sorted[m]) / 2 : sorted[m];
}

function extractSkills(row) {
  const txt = `${row.title} ${row.query} ${row.job_family} ${row.snippet}`.toLowerCase();
  const hits = [];
  SKILL_PATTERNS.forEach(([label, rx]) => {
    if (rx.test(txt)) hits.push(label);
  });
  return hits.slice(0, 5);
}

function normalizeTitle(title) {
  return safeText(title, "")
    .replace(/\b(senior|sr\.?|lead|junior|jr\.?|middle|mid\.?|intern)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function experienceYearsFromSeniority(v) {
  const s = String(v || "").toLowerCase();
  if (s.includes("intern")) return 0.3;
  if (s.includes("junior")) return 1.5;
  if (s.includes("middle")) return 3.0;
  if (s.includes("senior")) return 6.0;
  if (s.includes("lead")) return 8.0;
  return null;
}

function isKnownOutlier(rawRow, salaryMonthly) {
  if (!rawRow || typeof rawRow !== "object") return false;

  const id = String(rawRow.id ?? "").trim();
  if (id === "-3221333042244224193") return true;

  const title = safeText(rawRow.title, "").toLowerCase();
  const company = safeText(rawRow.company, "").toLowerCase();
  const country = safeText(rawRow.country_clean || rawRow.country_requested, "").toLowerCase();

  if (
    title === "systems engineer" &&
    company.includes("scientific research corporation") &&
    country.includes("vatican city")
  ) {
    return true;
  }

  if (
    company.includes("scientific research corporation") &&
    country.includes("vatican city") &&
    salaryMonthly !== null &&
    salaryMonthly >= 200000
  ) {
    return true;
  }

  return false;
}

function preprocess(rows) {
  if (!Array.isArray(rows)) return [];

  return rows
    .filter((r) => r && typeof r === "object")
    .map((r) => {
      const parsedSalary = parseSalaryToMonthlyUsd(r.salary);
      const salaryMonthly = toNumber(r.salary_monthly_usd) ?? parsedSalary;
      const salaryUsable = (toBinaryFlag(r.salary_usable, r.salary_available, r.has_salary) === 1 || salaryMonthly !== null) ? 1 : 0;
      const country = inferCountry(r);
      const category = inferCategory(r);
      const jobFamily = inferJobFamily(r);
      const skills = extractSkills(r);

      return {
        ...r,
        title: safeText(r.title, "Unknown"),
        title_normalized: normalizeTitle(r.title),
        company: safeText(r.company, "Unknown"),
        category,
        country_clean: country,
        job_family: jobFamily,
        seniority: safeText(r.seniority, "Unknown"),
        type: safeText(r.type, "Unknown"),
        link: safeText(r.link, ""),
        salary: safeText(r.salary, ""),
        salary_monthly_usd: salaryMonthly,
        salary_usable: salaryUsable,
        skills,
        experience_years: experienceYearsFromSeniority(r.seniority),
        _raw: r
      };
    })
    .filter((r) => r.title !== "Unknown")
    .filter((r) => !isKnownOutlier(r._raw, r.salary_monthly_usd));
}

function getFilterValues(rows, field) {
  return [...new Set(rows.map((r) => safeText(r[field], "Unknown")))].sort((a, b) => a.localeCompare(b));
}

function fillSelect(id, values, placeholder) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = `<option value="">${placeholder}</option>`;
  values.forEach((v) => {
    const option = document.createElement("option");
    option.value = v;
    option.textContent = v;
    el.appendChild(option);
  });
}

function buildFilters() {
  fillSelect("table-country-filter", getFilterValues(allData, "country_clean"), "All Countries");
  fillSelect("table-company-filter", topCounts(allData, "company", 250).map((x) => x[0]), "All Companies");
  fillSelect("table-type-filter", getFilterValues(allData, "type"), "All Types");

  const skills = [...new Set(allData.flatMap((r) => r.skills))].sort((a, b) => a.localeCompare(b));
  fillSelect("table-skill-filter", skills, "All Skills");
}

function readFilters() {
  return {
    search: document.getElementById("table-search-filter").value.trim().toLowerCase(),
    country: document.getElementById("table-country-filter").value,
    company: document.getElementById("table-company-filter").value,
    type: document.getElementById("table-type-filter").value,
    skill: document.getElementById("table-skill-filter").value,
    salaryOnly: document.getElementById("table-salary-only-filter").checked,
    sortBy: document.getElementById("table-sort-by").value || "salary_monthly_usd",
    sortOrder: document.getElementById("table-sort-order").value || "desc"
  };
}

function applyFilters() {
  const f = readFilters();

  filteredData = allData.filter((r) => {
    if (f.search) {
      const hay = `${r.title} ${r.company}`.toLowerCase();
      if (!hay.includes(f.search)) return false;
    }
    if (f.country && r.country_clean !== f.country) return false;
    if (f.company && r.company !== f.company) return false;
    if (f.type && r.type !== f.type) return false;
    if (f.skill && !r.skills.includes(f.skill)) return false;
    if (f.salaryOnly && r.salary_usable !== 1) return false;
    return true;
  });

  currentPage = 1;
  updateUI();
}

function updateStats() {
  const total = filteredData.length;
  const companies = new Set(filteredData.map((r) => r.company)).size;
  const countries = new Set(filteredData.map((r) => r.country_clean)).size;

  const salaries = filteredData
    .filter((r) => r.salary_usable === 1 && r.salary_monthly_usd !== null)
    .map((r) => r.salary_monthly_usd);
  const medSalary = median(salaries);

  const expVals = filteredData.map((r) => r.experience_years).filter((v) => v !== null);
  const avgExp = expVals.length ? expVals.reduce((a, b) => a + b, 0) / expVals.length : 0;

  document.getElementById("total-jobs").textContent = total.toLocaleString("en-US");
  document.getElementById("total-companies").textContent = companies.toLocaleString("en-US");
  document.getElementById("total-countries").textContent = countries.toLocaleString("en-US");
  document.getElementById("median-salary").textContent = money(medSalary);
  document.getElementById("avg-experience").textContent = `${avgExp.toFixed(1)} years`;
}

function destroyCharts() {
  Object.values(charts).forEach((c) => c?.destroy?.());
  charts = {};
}

function buildSalaryBins(values) {
  if (!values.length) return [];
  const max = Math.max(...values);
  const step = max > 15000 ? 2000 : 1000;
  const bins = [];
  for (let start = 0; start <= max + step; start += step) {
    bins.push({ start, end: start + step, count: 0 });
  }
  values.forEach((v) => {
    const idx = Math.min(Math.floor(v / step), bins.length - 1);
    bins[idx].count += 1;
  });
  return bins;
}

function buildTopSpecialtiesBySalary(rows) {
  const map = new Map();
  rows.forEach((r) => {
    if (r.category !== "IT") return;
    if (r.salary_usable !== 1 || r.salary_monthly_usd === null) return;
    const specialty = safeText(r.job_family, "Unknown");
    if (!specialty || specialty === "Unknown") return;
    if (!map.has(specialty)) map.set(specialty, { count: 0, salaries: [] });
    const entry = map.get(specialty);
    entry.count += 1;
    entry.salaries.push(r.salary_monthly_usd);
  });

  return [...map.entries()]
    .map(([label, v]) => ({
      label,
      medianSalary: median(v.salaries),
      count: v.count
    }))
    .filter((x) => x.count >= 5 && x.medianSalary !== null)
    .sort((a, b) => b.medianSalary - a.medianSalary)
    .slice(0, 12);
}

function buildTopSkillsBySalary(rows) {
  const map = new Map();
  rows.forEach((r) => {
    if (r.salary_usable !== 1 || r.salary_monthly_usd === null) return;
    const uniqueSkills = [...new Set(r.skills)];
    uniqueSkills.forEach((skill) => {
      if (!map.has(skill)) map.set(skill, { count: 0, salaries: [] });
      const entry = map.get(skill);
      entry.count += 1;
      entry.salaries.push(r.salary_monthly_usd);
    });
  });

  return [...map.entries()]
    .map(([label, v]) => ({
      label,
      medianSalary: median(v.salaries),
      count: v.count
    }))
    .filter((x) => x.count >= 8 && x.medianSalary !== null)
    .sort((a, b) => b.medianSalary - a.medianSalary)
    .slice(0, 12);
}

function createCharts() {
  const palette = [
    "rgba(15,118,110,0.85)",
    "rgba(21,94,117,0.85)",
    "rgba(234,88,12,0.85)",
    "rgba(6,182,212,0.85)",
    "rgba(79,70,229,0.85)",
    "rgba(34,197,94,0.85)",
    "rgba(245,158,11,0.85)",
    "rgba(236,72,153,0.85)",
    "rgba(132,204,22,0.85)",
    "rgba(20,184,166,0.85)"
  ];

  const topTitles = topCounts(filteredData, "title_normalized", 10).filter((x) => x[0] !== "");
  charts.titles = new Chart(getCanvas("titles-chart"), {
    type: "bar",
    data: {
      labels: topTitles.map((x) => x[0]),
      datasets: [{
        label: "Jobs",
        data: topTitles.map((x) => x[1]),
        backgroundColor: palette,
        borderColor: palette.map((c) => c.replace("0.85", "1")),
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: "y",
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true },
        y: { ticks: { autoSkip: false, font: { size: 10 } } }
      }
    }
  });

  const topCompanies = topCounts(filteredData, "company", 10);
  charts.companies = new Chart(getCanvas("companies-chart"), {
    type: "doughnut",
    data: {
      labels: topCompanies.map((x) => x[0]),
      datasets: [{ data: topCompanies.map((x) => x[1]), backgroundColor: palette }]
    },
    options: { plugins: { legend: { position: "bottom" } } }
  });

  const topCountries = topCounts(filteredData, "country_clean", 12);
  charts.location = new Chart(getCanvas("location-chart"), {
    type: "bar",
    data: {
      labels: topCountries.map((x) => x[0]),
      datasets: [{ label: "Jobs", data: topCountries.map((x) => x[1]), backgroundColor: "rgba(21,94,117,0.82)" }]
    },
    options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
  });

  const topSpecialtiesSalary = buildTopSpecialtiesBySalary(filteredData);
  const specialtyFill = topSpecialtiesSalary.map((_, i) => rankColor(i, topSpecialtiesSalary.length));
  const specialtyBorder = topSpecialtiesSalary.map((_, i) => rankColor(i, topSpecialtiesSalary.length).replace("0.88", "1"));
  charts.specialtySalaryTop = new Chart(getCanvas("specialty-salary-top-chart"), {
    type: "bar",
    data: {
      labels: topSpecialtiesSalary.map((x) => x.label),
      datasets: [{
        label: "Median salary (monthly USD)",
        data: topSpecialtiesSalary.map((x) => x.medianSalary),
        backgroundColor: specialtyFill,
        borderColor: specialtyBorder,
        borderWidth: 1,
        maxBarThickness: 16,
        borderRadius: 8,
        borderSkipped: false
      }]
    },
    options: {
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `${money(ctx.raw)}`,
            afterLabel: (ctx) => `Vacancies: ${topSpecialtiesSalary[ctx.dataIndex]?.count ?? 0}`
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { callback: (value) => money(value) },
          grid: { color: "rgba(21,94,117,0.12)" }
        },
        y: {
          ticks: { autoSkip: false, font: { size: 10 } },
          grid: { display: false }
        }
      }
    }
  });

  const salaryVals = filteredData
    .filter((r) => r.salary_usable === 1 && r.salary_monthly_usd !== null)
    .map((r) => r.salary_monthly_usd);
  const salaryBins = buildSalaryBins(salaryVals);
  charts.salary = new Chart(getCanvas("salary-chart"), {
    type: "line",
    data: {
      labels: salaryBins.map((b) => `${Math.round(b.start / 1000)}-${Math.round(b.end / 1000)}k`),
      datasets: [{
        label: "Jobs",
        data: salaryBins.map((b) => b.count),
        borderColor: "rgba(15,118,110,1)",
        backgroundColor: "rgba(15,118,110,0.15)",
        borderWidth: 2,
        fill: true,
        tension: 0.35
      }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
  });

  const topSkillsSalary = buildTopSkillsBySalary(filteredData);
  charts.skillSalaryTop = new Chart(getCanvas("skill-salary-top-chart"), {
    type: "bar",
    data: {
      labels: topSkillsSalary.map((x) => x.label),
      datasets: [{
        label: "Median salary (monthly USD)",
        data: topSkillsSalary.map((x) => x.medianSalary),
        backgroundColor: "rgba(21,94,117,0.82)",
        borderColor: "rgba(21,94,117,1)",
        borderWidth: 1,
        maxBarThickness: 16,
        borderRadius: 7,
        borderSkipped: false
      }]
    },
    options: {
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `${money(ctx.raw)}`,
            afterLabel: (ctx) => `Mentions: ${topSkillsSalary[ctx.dataIndex]?.count ?? 0}`
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { callback: (value) => money(value) },
          grid: { color: "rgba(21,94,117,0.1)" }
        },
        y: { ticks: { autoSkip: false, font: { size: 10 } }, grid: { display: false } }
      }
    }
  });
}

function sortRows(rows, sortBy, sortOrder) {
  const direction = sortOrder === "asc" ? 1 : -1;

  return [...rows].sort((a, b) => {
    if (sortBy === "salary_monthly_usd") {
      const av = a.salary_monthly_usd;
      const bv = b.salary_monthly_usd;
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return (av - bv) * direction;
    }

    const av = safeText(a[sortBy], "").toLowerCase();
    const bv = safeText(b[sortBy], "").toLowerCase();
    const cmp = av.localeCompare(bv);
    return cmp * direction;
  });
}

function paginateData(data, page, size) {
  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * size;
  const end = start + size;
  return {
    rows: data.slice(start, end),
    currentPage: safePage,
    totalPages,
    totalItems,
    startIndex: totalItems ? start + 1 : 0,
    endIndex: Math.min(end, totalItems)
  };
}

function renderTable() {
  const tbody = document.getElementById("jobs-table-body");
  tbody.innerHTML = "";

  const f = readFilters();
  const sorted = sortRows(filteredData, f.sortBy, f.sortOrder);
  const page = paginateData(sorted, currentPage, pageSize);
  currentPage = page.currentPage;

  page.rows.forEach((job) => {
    const tr = document.createElement("tr");
    const skillHtml = job.skills.length
      ? job.skills.map((s) => `<span class="skill-badge">${s}</span>`).join("")
      : "<span class=\"skill-badge\">N/A</span>";

    const salaryDisplay = job.salary_monthly_usd !== null
      ? `<span class="salary-chip">${money(job.salary_monthly_usd)}</span>`
      : (job.salary || "Not specified");

    tr.innerHTML = `
      <td><strong>${job.title}</strong></td>
      <td>${job.company}</td>
      <td>${job.country_clean}</td>
      <td>${salaryDisplay}</td>
      <td>${job.type}</td>
      <td>${skillHtml}</td>
      <td>${job.link ? `<a href="${job.link}" target="_blank" rel="noopener noreferrer">Open</a>` : "-"}</td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("showing-start").textContent = page.startIndex;
  document.getElementById("showing-end").textContent = page.endIndex;
  document.getElementById("showing-total").textContent = page.totalItems;
  document.getElementById("page-info").textContent = `Page ${page.currentPage} of ${page.totalPages}`;

  document.getElementById("prev-page").disabled = page.currentPage <= 1;
  document.getElementById("next-page").disabled = page.currentPage >= page.totalPages;
}

function updateUI() {
  updateStats();
  renderTable();
  destroyCharts();
  try {
    createCharts();
  } catch (e) {
    showError(`Chart render error: ${e.message}`);
  }
}

function resetFilters() {
  document.getElementById("table-search-filter").value = "";
  document.getElementById("table-country-filter").value = "";
  document.getElementById("table-company-filter").value = "";
  document.getElementById("table-type-filter").value = "";
  document.getElementById("table-skill-filter").value = "";
  document.getElementById("table-salary-only-filter").checked = false;
  document.getElementById("table-sort-by").value = "salary_monthly_usd";
  document.getElementById("table-sort-order").value = "desc";
  applyFilters();
}

function attachEvents() {
  ["table-search-filter"].forEach((id) => document.getElementById(id).addEventListener("input", applyFilters));
  ["table-country-filter", "table-company-filter", "table-type-filter", "table-skill-filter", "table-salary-only-filter"]
    .forEach((id) => document.getElementById(id).addEventListener("change", applyFilters));

  ["table-sort-by", "table-sort-order"].forEach((id) => {
    document.getElementById(id).addEventListener("change", () => {
      currentPage = 1;
      renderTable();
    });
  });

  document.getElementById("table-reset-filters").addEventListener("click", resetFilters);

  document.getElementById("prev-page").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderTable();
    }
  });

  document.getElementById("next-page").addEventListener("click", () => {
    currentPage += 1;
    renderTable();
  });
}

async function init() {
  if (typeof Papa === "undefined") {
    showError("PapaParse script is not loaded. Check dashboard/vendor/papaparse.min.js");
    return;
  }
  if (typeof Chart === "undefined") {
    showError("Chart.js script is not loaded. Check dashboard/vendor/chart.umd.min.js");
    return;
  }

  const dataUrl = await findWorkingCsvUrl();
  if (!dataUrl) {
    showError("Cannot find data/processed/jobs_clean.csv. Run server from project root folder.");
    return;
  }

  Papa.parse(dataUrl, {
    download: true,
    header: true,
    skipEmptyLines: true,
    complete: (result) => {
      try {
        allData = preprocess(result.data);
        filteredData = [...allData];
        buildFilters();
        attachEvents();
        hideError();
        updateUI();
      } catch (e) {
        showError(`Data processing error: ${e.message}`);
      }
    },
    error: (err) => {
      showError(`Failed to load CSV: ${err.message}`);
    }
  });
}

init();

