// ============================================================
// books.js — Book Management (Add / Delete / Search / Filter)
// ============================================================

let allBooks = []; // local cache updated by real-time listener

/** Start listening for books from Firestore (or mock store) */
function initBooksListener() {
  Store.onBooks(books => {
    allBooks = books;
    renderBooks(books);
    updateStats();
    renderCharts();
    renderRecentBooksCarousel();
    populateAuthorFilter();
    populateIssueDropdown();
  });
}

/** Render book cards into #bookGrid */
function renderBooks(books) {
  const grid = document.getElementById("bookGrid");
  if (!grid) return;

  if (books.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📚</div>
        <h3>No books found</h3>
        <p>Add your first book using the form above</p>
      </div>`;
    return;
  }

  grid.innerHTML = books.map(book => `
    <div class="book-card" data-id="${book.id}">
      <div class="book-card-inner">
        <div class="book-card-header">
          <div class="book-spine"></div>
          <div class="book-info">
            <h3 class="book-title">${escapeHtml(book.title)}</h3>
            <p class="book-author">by ${escapeHtml(book.author)}</p>
          </div>
        </div>
        <div class="book-card-footer">
          <span class="status-badge ${book.available ? 'available' : 'issued'}">
            ${book.available ? '✓ Available' : '⊘ Issued'}
          </span>
          <button class="btn-edit" onclick="editBook('${book.id}')" title="Edit">✏️</button>
          <button class="btn-delete" onclick="deleteBook('${book.id}')" title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `).join("");
}

/** Add a new book */
async function addBook() {
  const titleEl  = document.getElementById("newBookTitle");
  const authorEl = document.getElementById("newBookAuthor");

  const title  = titleEl.value.trim();
  const author = authorEl.value.trim();

  if (!title || !author) {
    showToast("Please enter both title and author.", "error");
    return;
  }

  const btn = document.getElementById("addBookBtn");
  btn.disabled    = true;
  btn.textContent = "Adding…";

  try {
    await Store.addBook({
      title, author,
      available: true,
      createdAt: new Date().toISOString()
    });
    titleEl.value  = "";
    authorEl.value = "";
    showToast(`"${title}" added successfully!`, "success");
    logActivity(`Added book: "${title}" by ${author}`);
  } catch (err) {
    console.error(err);
    showToast("Failed to add book. Check console.", "error");
  } finally {
    btn.disabled    = false;
    btn.textContent = "Add Book";
  }
}

/** Edit book inline modal */
async function editBook(id) {
  const book = allBooks.find(b => b.id === id);
  if (!book) return;

  const modalId = "editModal_" + id;

  // Remove existing if present
  document.getElementById(modalId)?.remove();

  const html = `
    <div id="${modalId}" class="modal-backdrop" style="display:flex;">
      <div class="modal-container">
        <div class="modal-header">
          <h3 class="modal-title">Edit Book</h3>
          <button class="modal-close" onclick="document.getElementById('${modalId}').remove()">✕</button>
        </div>
        <div class="modal-body">
          <div class="input-group">
            <label class="input-label">Title</label>
            <input class="app-input" id="editTitle_${id}" value="${escapeHtml(book.title)}">
          </div>
          <div class="input-group" style="margin-top:1rem;">
            <label class="input-label">Author</label>
            <input class="app-input" id="editAuthor_${id}" value="${escapeHtml(book.author)}">
          </div>
          <div class="input-group" style="margin-top:1rem;">
            <label class="input-label">Status</label>
            <select class="app-input" id="editAvailable_${id}">
              <option value="true"  ${book.available ? 'selected' : ''}>Available</option>
              <option value="false" ${!book.available ? 'selected' : ''}>Issued</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" onclick="document.getElementById('${modalId}').remove()">Cancel</button>
          <button class="btn-primary" onclick="saveEditBook('${id}','${modalId}')">Update Book</button>
        </div>
      </div>
    </div>`;

  document.body.insertAdjacentHTML("beforeend", html);
  setTimeout(() => document.getElementById(modalId)?.classList.add("show"), 10);
}

async function saveEditBook(id, modalId) {
  const title     = document.getElementById("editTitle_" + id)?.value.trim();
  const author    = document.getElementById("editAuthor_" + id)?.value.trim();
  const available = document.getElementById("editAvailable_" + id)?.value === "true";

  if (!title || !author) { showToast("Please fill title and author.", "error"); return; }

  try {
    await Store.updateBook(id, { title, author, available });
    document.getElementById(modalId)?.remove();
    showToast(`"${title}" updated!`, "success");
    logActivity(`Updated "${title}"`);
  } catch (err) {
    console.error(err);
    showToast("Update failed.", "error");
  }
}

/** Delete a single book */
async function deleteBook(id) {
  const book = allBooks.find(b => b.id === id);
  if (!book) return;

  if (!book.available) {
    showToast("Cannot delete issued books. Return first.", "error");
    return;
  }

  if (!confirm(`Delete "${book.title}"?`)) return;

  try {
    await Store.deleteBook(id);
    showToast(`"${book.title}" deleted.`, "success");
    logActivity(`Deleted "${book.title}"`);
  } catch (err) {
    console.error(err);
    showToast("Delete failed.", "error");
  }
}

/** Real-time search + filter */
function filterBooks() {
  const query  = (document.getElementById("searchInput")?.value  || "").toLowerCase();
  const author = (document.getElementById("filterAuthor")?.value || "").toLowerCase();

  const filtered = allBooks.filter(b => {
    const matchTitle  = b.title.toLowerCase().includes(query);
    const matchAuthor = !author || b.author.toLowerCase() === author;
    return matchTitle && matchAuthor;
  });

  renderBooks(filtered);
}

/** Populate author filter dropdown */
function populateAuthorFilter() {
  const select = document.getElementById("filterAuthor");
  if (!select) return;
  const authors = [...new Set(allBooks.map(b => b.author))].sort();
  select.innerHTML = `<option value="">All Authors</option>` +
    authors.map(a => `<option value="${a.toLowerCase()}">${escapeHtml(a)}</option>`).join("");
}

/** Simple HTML escaping */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Global exports for onclick handlers
window.editBook      = editBook;
window.saveEditBook  = saveEditBook;
window.deleteBook    = deleteBook;
window.filterBooks   = filterBooks;
