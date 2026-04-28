// ============================================================
// firebase.js — Firebase Configuration & Initialization
// ============================================================

// 🔥 Your Firebase Config (already correct)
const firebaseConfig = {
  apiKey: "AIzaSyDRBN52STS7o0cYSp_295CVqJVfpmTkEvQ",
  authDomain: "smartlibrary-7778a.firebaseapp.com",
  projectId: "smartlibrary-7778a",
  storageBucket: "smartlibrary-7778a.appspot.com", // ✅ fixed
  messagingSenderId: "88035413239",
  appId: "1:88035413239:web:0cdf210044cf75bfbd17f2"
};

// ---- Detect if real Firebase is configured ----------------
function _isMockConfig() {
  return firebaseConfig.apiKey === "YOUR_API_KEY";
}

// ---- Initialize Firebase ----------------------------------
let db = null;
let booksCollection = null;
let issuedCollection = null;

if (!_isMockConfig()) {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  booksCollection = db.collection("books");
  issuedCollection = db.collection("issuedBooks");
}

// ---- Mock in-memory store (demo mode) ---------------------
const _mockBooks  = {};
const _mockIssued = {};
let _mockIdCounter = 1;

function _mockId() {
  return "mock_" + (_mockIdCounter++);
}

// ---- Store API --------------------------------------------
const Store = {

  // ---- BOOKS ----------------------------------------------
  async addBook(data) {
    if (_isMockConfig()) {
      const id = _mockId();
      _mockBooks[id] = { ...data, id };
      _notifyBooks();
      return id;
    }
    const ref = await booksCollection.add(data);
    return ref.id;
  },

  async deleteBook(id) {
    if (_isMockConfig()) {
      delete _mockBooks[id];
      _notifyBooks();
      return;
    }
    await booksCollection.doc(id).delete();
  },

  async updateBook(id, data) {
    if (_isMockConfig()) {
      if (_mockBooks[id]) {
        _mockBooks[id] = { ..._mockBooks[id], ...data };
      }
      _notifyBooks();
      return;
    }
    await booksCollection.doc(id).update(data);
  },

  onBooks(callback) {
    if (_isMockConfig()) {
      _booksCallbacks.push(callback);
      callback(Object.values(_mockBooks));
      return () => {
        const i = _booksCallbacks.indexOf(callback);
        if (i > -1) _booksCallbacks.splice(i, 1);
      };
    }

    return booksCollection
      .orderBy("createdAt", "desc")
      .onSnapshot(snapshot => {
        const books = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));
        callback(books);
      });
  },

  // ---- ISSUE BOOK ------------------------------------------
  async issueBook(bookId, bookName, userName) {
    if (_isMockConfig()) {
      const id = _mockId();
      _mockIssued[id] = {
        id,
        bookId,
        bookName,
        userName,
        issuedAt: new Date().toISOString()
      };

      if (_mockBooks[bookId]) {
        _mockBooks[bookId].available = false;
      }

      _notifyBooks();
      _notifyIssued();
      return id;
    }

    await booksCollection.doc(bookId).update({ available: false });

    const ref = await issuedCollection.add({
      bookId,
      bookName,
      userName,
      issuedAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    return ref.id;
  },

  // ---- RETURN BOOK -----------------------------------------
  async returnBook(issueId, bookId) {
    if (_isMockConfig()) {
      delete _mockIssued[issueId];

      if (_mockBooks[bookId]) {
        _mockBooks[bookId].available = true;
      }

      _notifyBooks();
      _notifyIssued();
      return;
    }

    await issuedCollection.doc(issueId).delete();
    await booksCollection.doc(bookId).update({ available: true });
  },

  onIssued(callback) {
    if (_isMockConfig()) {
      _issuedCallbacks.push(callback);
      callback(Object.values(_mockIssued));
      return () => {
        const i = _issuedCallbacks.indexOf(callback);
        if (i > -1) _issuedCallbacks.splice(i, 1);
      };
    }

    return issuedCollection
      .orderBy("issuedAt", "desc")
      .onSnapshot(snapshot => {
        const issued = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));
        callback(issued);
      });
  }
};

// ---- Mock callbacks ---------------------------------------
const _booksCallbacks = [];
const _issuedCallbacks = [];

function _notifyBooks() {
  _booksCallbacks.forEach(cb => cb(Object.values(_mockBooks)));
}

function _notifyIssued() {
  _issuedCallbacks.forEach(cb => cb(Object.values(_mockIssued)));
}

// ---- Demo seed --------------------------------------------
window.addEventListener("DOMContentLoaded", () => {
  if (!_isMockConfig()) return;

  console.warn("📚 Running in DEMO MODE");

  const seed = [
    { title: "The Great Gatsby", author: "F. Scott Fitzgerald", available: true, createdAt: new Date().toISOString() },
    { title: "1984", author: "George Orwell", available: false, createdAt: new Date().toISOString() }
  ];

  seed.forEach(b => {
    const id = _mockId();
    _mockBooks[id] = { ...b, id };
  });
});