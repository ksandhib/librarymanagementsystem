// ============================================================
// issue.js — Issue & Return Book Logic
// ============================================================

let allIssued = []; // local cache

/** Start listening for issued books */
function initIssuedListener() {
  Store.onIssued(issued => {
    allIssued = issued;
    renderIssuedBooks(issued);
    updateStats();
    renderCharts();
  });
}

/** Render issued books table */
function renderIssuedBooks(issued) {
  const tbody = document.getElementById("issuedTableBody");
  if (!tbody) return;

  if (issued.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="empty-row">
          <span>No books currently issued</span>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = issued.map(rec => {
    // Handle both Firestore Timestamp and plain ISO string
    let issuedDate = "—";
    if (rec.issuedAt) {
      const d = rec.issuedAt.toDate ? rec.issuedAt.toDate() : new Date(rec.issuedAt);
      issuedDate = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    }

    // Due date = 14 days after issue
    let dueDate = "—";
    let overdueClass = "";
    if (rec.issuedAt) {
      const d = rec.issuedAt.toDate ? rec.issuedAt.toDate() : new Date(rec.issuedAt);
      const due = new Date(d.getTime() + 14 * 24 * 60 * 60 * 1000);
      dueDate = due.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
      if (due < new Date()) overdueClass = "style='color:var(--rose);font-weight:600;'";
    }

    return `
      <tr class="issued-row">
        <td><span class="book-name-cell">${escapeHtml(rec.bookName)}</span></td>
        <td><span class="user-badge">${escapeHtml(rec.userName)}</span></td>
        <td><span class="date-cell">${issuedDate}</span></td>
        <td><span class="date-cell" ${overdueClass}>${dueDate}</span></td>
        <td>
          <span class="status-badge ${overdueClass ? 'issued' : 'available'}" style="font-size:0.7rem;">
            ${overdueClass ? '⚠ Overdue' : '📤 Issued'}
          </span>
        </td>
        <td>
          <button class="btn-return" onclick="returnBook('${rec.id}', '${rec.bookId}')">
            Return
          </button>
        </td>
      </tr>`;
  }).join("");
}

/** Issue a book to a user */
async function issueBook() {
  const bookSelect = document.getElementById("issueBookSelect");
  const userInput  = document.getElementById("issueUserName");

  const bookId   = bookSelect?.value;
  const userName = userInput?.value.trim();

  if (!bookId || !userName) {
    showToast("Select a book and enter a username.", "error");
    return;
  }

  const book = allBooks.find(b => b.id === bookId);
  if (!book || !book.available) {
    showToast("That book is not available.", "error");
    return;
  }

  const btn = document.getElementById("issueBtn");
  btn.disabled    = true;
  btn.textContent = "Issuing…";

  try {
    await Store.issueBook(bookId, book.title, userName);
    userInput.value          = "";
    bookSelect.selectedIndex = 0;
    showToast(`"${book.title}" issued to ${userName}.`, "success");
    logActivity(`Issued "${book.title}" to ${userName}`);
  } catch (err) {
    console.error(err);
    showToast("Issue failed. Check console.", "error");
  } finally {
    btn.disabled    = false;
    btn.textContent = "Issue Book";
  }
}

/** Return a book */
async function returnBook(issueId, bookId) {
  const rec = allIssued.find(r => r.id === issueId);
  if (!rec) return;

  if (!confirm(`Return "${rec.bookName}" from ${rec.userName}?`)) return;

  try {
    await Store.returnBook(issueId, bookId);
    showToast(`"${rec.bookName}" returned successfully.`, "success");
    logActivity(`Returned "${rec.bookName}" from ${rec.userName}`);
  } catch (err) {
    console.error(err);
    showToast("Return failed.", "error");
  }
}

/** Populate available-books dropdown for the issue form */
function populateIssueDropdown() {
  const select = document.getElementById("issueBookSelect");
  if (!select) return;

  const available = allBooks.filter(b => b.available);
  select.innerHTML = `<option value="">— Select a Book —</option>` +
    available.map(b => `<option value="${b.id}">${escapeHtml(b.title)} — ${escapeHtml(b.author)}</option>`).join("");
}

// Global exports
window.issueBook  = issueBook;
window.returnBook = returnBook;
