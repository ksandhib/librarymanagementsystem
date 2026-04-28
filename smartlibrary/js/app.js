// ============================================================
// app.js — Main Application Logic
// ============================================================

// ---- Activity log (in-memory) --------------------------------
const activityLog = [];

function logActivity(msg) {
  activityLog.unshift({ msg, time: new Date() });
  if (activityLog.length > 20) activityLog.pop();
  renderActivity();
}

function renderRecentBooksCarousel() {
  const slidesEl = document.getElementById("recentSlides");
  if (!slidesEl) return;

  if (allBooks.length === 0) {
    slidesEl.innerHTML = `<div class="carousel-slide"><div style="padding:2rem;text-align:center;color:var(--text-muted);">No books yet</div></div>`;
    return;
  }

  const recent = [...allBooks]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  slidesEl.innerHTML = recent.map((book, i) => `
    <div class="carousel-slide ${i === 0 ? 'active' : ''}">
      <div style="padding: 1.5rem; text-align: center;">
        <div style="font-size: 3rem; margin-bottom: 0.75rem;">📖</div>
        <h4 style="font-size: 1rem; margin-bottom: 0.25rem; color: var(--text-primary);">${escapeHtml(book.title)}</h4>
        <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 0.75rem;">${escapeHtml(book.author)}</p>
        <span class="status-badge ${book.available ? 'available' : 'issued'}" style="font-size: 0.7rem; padding: 0.25rem 0.75rem;">
          ${book.available ? '✓ Available' : '⊘ Issued'}
        </span>
      </div>
    </div>
  `).join('');
}

function renderActivity() {
  const el = document.getElementById("activityFeed");
  if (!el) return;

  if (activityLog.length === 0) {
    el.innerHTML = `<div class="activity-empty">No recent activity</div>`;
    return;
  }

  el.innerHTML = activityLog.slice(0, 8).map(a => {
    const timeStr = a.time.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    return `
      <div class="activity-item">
        <div class="activity-dot"></div>
        <div class="activity-content">
          <span class="activity-msg">${a.msg}</span>
          <span class="activity-time">${timeStr}</span>
        </div>
      </div>`;
  }).join("");
}

// ---- Stats cards ---------------------------------------------
function updateStats() {
  const total     = allBooks.length;
  const issued    = allIssued.length;
  const available = total - issued;

  animateCounter("statTotal",     total);
  animateCounter("statIssued",    issued);
  animateCounter("statAvailable", available < 0 ? 0 : available);
}

function animateCounter(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const prev = parseInt(el.textContent) || 0;
  if (prev === target) return;

  const dur   = 600;
  const start = performance.now();
  const step  = ts => {
    const p = Math.min((ts - start) / dur, 1);
    const ease = 1 - (1 - p) * (1 - p);
    el.textContent = Math.round(prev + (target - prev) * ease);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---- Charts -----------------------------------------
let barChart = null;
let pieChart = null;

function renderCharts() {
  renderBarChart();
  renderPieChart();
}

function renderBarChart() {
  const ctx = document.getElementById("barChart");
  if (!ctx || typeof Chart === 'undefined') return;

  const authorCount = {};
  allBooks.forEach(b => authorCount[b.author] = (authorCount[b.author] || 0) + 1);
  const sorted = Object.entries(authorCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const labels = sorted.map(([a]) => a.length > 14 ? a.slice(0, 12) + "…" : a);
  const data   = sorted.map(([, c]) => c);

  if (barChart) barChart.destroy();
  barChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Books",
        data,
        backgroundColor: "rgba(99,102,241,0.75)",
        borderColor: "rgba(139,92,246,1)",
        borderWidth: 2,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#94a3b8" } },
        y: { ticks: { color: "#94a3b8", stepSize: 1 }, beginAtZero: true }
      }
    }
  });
}

function renderPieChart() {
  const ctx = document.getElementById("pieChart");
  if (!ctx || typeof Chart === 'undefined') return;

  const total     = allBooks.length;
  const issued    = allIssued.length;
  const available = Math.max(0, total - issued);

  if (pieChart) pieChart.destroy();
  pieChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Available", "Issued"],
      datasets: [{
        data: [available, issued],
        backgroundColor: ["rgba(16,185,129,0.8)", "rgba(239,68,68,0.8)"],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      cutout: "70%",
      plugins: { legend: { position: "bottom", labels: { color: "#94a3b8" } } }
    }
  });
}

// ---- Navigation ----------------------------------------------
let currentSection = "overview";

function navigate(section) {
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  const target = document.getElementById("section-" + section);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-link[data-section]").forEach(l => l.classList.remove("active"));
  document.querySelector(`[data-section="${section}"]`)?.classList.add("active");

  const titles = { overview: "Overview", books: "Book Management", issue: "Issue & Return" };
  const titleEl = document.getElementById("topbarTitle");
  if (titleEl) titleEl.textContent = titles[section] || section;

  if (section === "overview") setTimeout(renderCharts, 50);

  currentSection = section;
  if (window.innerWidth < 768) document.getElementById("sidebar")?.classList.remove("open");
}

// ---- Toast / Sidebar ----------------------------------------
let toastTimer = null;

function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.className = `toast toast-${type} show`;
  toast.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}

function toggleSidebar() {
  document.getElementById("sidebar")?.classList.toggle("open");
}

// ---- Init ----------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  // Auth guard
  if (typeof requireAuth === 'function') requireAuth();

  // Button events
  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    if (typeof logout === 'function') logout();
    else location.href = "index.html";
  });

  document.getElementById("menuToggle")?.addEventListener("click", toggleSidebar);

  // Nav links
  document.querySelectorAll(".nav-link[data-section]").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      navigate(link.dataset.section);
    });
  });

  // Book form
  document.getElementById("addBookBtn")?.addEventListener("click", () => {
    if (typeof addBook === 'function') addBook();
  });

  document.getElementById("searchInput")?.addEventListener("input", () => {
    if (typeof filterBooks === 'function') filterBooks();
  });

  document.getElementById("filterAuthor")?.addEventListener("change", () => {
    if (typeof filterBooks === 'function') filterBooks();
  });

  // Issue form
  document.getElementById("issueBtn")?.addEventListener("click", () => {
    if (typeof issueBook === 'function') issueBook();
  });

  // Enter key on book form inputs
  ["newBookTitle", "newBookAuthor"].forEach(id => {
    document.getElementById(id)?.addEventListener("keydown", e => {
      if (e.key === "Enter" && typeof addBook === 'function') addBook();
    });
  });

  // Start real-time listeners
  if (typeof initBooksListener  === 'function') initBooksListener();
  if (typeof initIssuedListener === 'function') initIssuedListener();

  // Initial render
  navigate("overview");
  renderActivity();

  setTimeout(() => logActivity("Dashboard loaded"), 500);
});

// Globals
window.logActivity             = logActivity;
window.renderRecentBooksCarousel = renderRecentBooksCarousel;
window.showToast               = showToast;
window.navigate                = navigate;
window.updateStats             = updateStats;
window.renderCharts            = renderCharts;
