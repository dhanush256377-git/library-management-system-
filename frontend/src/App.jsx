
import { useState, useEffect } from "react";
import "./App.css";

import Login from "./pages/Login";
import AddBook from "./pages/AddBook";
import Members from "./pages/Members";
import LoanHistory from "./pages/LoanHistory";
import OverdueBooks from "./pages/OverdueBooks";
import FineManagement from "./pages/FineManagement";
import FineSettings from "./pages/FineSettings";
import API from "./services/api";

import {
  getBooks,
  deleteBook,
  getMembers,
  issueBook,
  returnBook,
  getLoanStats,
} from "./services/api";

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [activePage, setActivePage] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [memberCount, setMemberCount] = useState(0);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [bookError, setBookError] = useState("");

  const [loanStats, setLoanStats] = useState({
    totalLoans: 0,
    issuedLoans: 0,
    returnedLoans: 0,
    overdueLoans: 0,
    loanPeriodDays: 14,
  });

  const [loadingStats, setLoadingStats] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedMember, setSelectedMember] = useState("");
  const [issuing, setIssuing] = useState(false);

  // Load books
  const loadBooks = async () => {
    try {
      setLoadingBooks(true);
      setBookError("");

      const data = await getBooks(search);
      setBooks(data);
    } catch (error) {
      setBookError(
        error.response?.data?.message || "Unable to load books."
      );
    } finally {
      setLoadingBooks(false);
    }
  };

  // Load members
  const loadMemberCount = async () => {
    try {
      const data = await getMembers();
      setMembers(data);
      setMemberCount(data.length);
    } catch (error) {
      console.error("Failed to load members:", error);
    }
  };

  // Load loan statistics
  const loadLoanStats = async () => {
    try {
      setLoadingStats(true);

      const data = await getLoanStats();
      setLoanStats(data);
    } catch (error) {
      console.error(
        error.response?.data?.message ||
          "Unable to load loan statistics."
      );
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadBooks();
      loadMemberCount();
      loadLoanStats();
    }
  }, [user, search]);

  // Login
  const handleLogin = (loggedInUser) => {
    localStorage.setItem("user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setActivePage("dashboard");
  };

  // Open issue book modal
  const openIssueModal = async (book) => {
    try {
      const data = await getMembers();

      setMembers(data);
      setSelectedBook(book);
      setSelectedMember("");
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to load members."
      );
    }
  };

  // Issue book
  const handleIssueBook = async () => {
    if (!selectedBook || !selectedMember) {
      alert("Please select a member.");
      return;
    }

    try {
      setIssuing(true);

      await issueBook(selectedBook._id, selectedMember);

      alert("Book issued successfully!");

      setSelectedBook(null);
      setSelectedMember("");

      await Promise.all([loadBooks(), loadLoanStats()]);
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to issue book."
      );
    } finally {
      setIssuing(false);
    }
  };

  // Return book
  const handleReturnBook = async (book) => {
    if (!window.confirm(`Return "${book.title}"?`)) {
      return;
    }

    try {
      await returnBook(book._id);

      alert("Book returned successfully!");

      await Promise.all([loadBooks(), loadLoanStats()]);
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to return book."
      );
    }
  };

  // Delete book
  const handleDeleteBook = async (book) => {
    if (!window.confirm(`Delete "${book.title}"?`)) {
      return;
    }

    try {
      await deleteBook(book._id);
      await loadBooks();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to delete book."
      );
    }
  };

  // Import 50 popular books
  const importPopularBooks = async () => {
    if (
      !window.confirm(
        "Import 50 popular books into your library? Existing matching books will be skipped."
      )
    ) {
      return;
    }

    try {
      const response = await API.post("/popular-books/import");

      alert(
        `${response.data.message}\n` +
          `Total: ${response.data.totalBooks}\n` +
          `Added: ${response.data.addedBooks}\n` +
          `Already existed: ${response.data.existingBooks}`
      );

      await loadBooks();
    } catch (error) {
      console.error("POPULAR BOOK IMPORT ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      alert(
        "Import failed!\n" +
          "Status: " +
          (error.response?.status || "No response") +
          "\nDetails: " +
          (error.response?.data?.error ||
            error.response?.data?.message ||
            error.message)
      );
    }
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const availableBooks = books.filter(
    (book) => book.status === "Available"
  ).length;

  const issuedBooks = books.filter(
    (book) => book.status === "Issued"
  ).length;

  return (
    <div className="app-container">

      {/* Sidebar and Main Content */}
      <div className="app-layout">

        <aside className="sidebar">
          <h2 className="logo">
            Book<span>Library</span>
          </h2>

          <nav>
            <button
              className={activePage === "dashboard" ? "nav-active" : ""}
              onClick={() => setActivePage("dashboard")}
            >
              Dashboard
            </button>

            <button
              className={activePage === "books" ? "nav-active" : ""}
              onClick={() => setActivePage("books")}
            >
              Book Collection
            </button>

            <button
              className={activePage === "addbook" ? "nav-active" : ""}
              onClick={() => setActivePage("addbook")}
            >
              + Add Book
            </button>

            <button
              className={activePage === "members" ? "nav-active" : ""}
              onClick={() => setActivePage("members")}
            >
              Members
            </button>

            <button
              className={activePage === "history" ? "nav-active" : ""}
              onClick={() => setActivePage("history")}
            >
              Borrowing History
            </button>

            <button
              className={activePage === "overdue" ? "nav-active" : ""}
              onClick={() => setActivePage("overdue")}
            >
              Overdue Books
            </button>

            <button
              className={activePage === "fines" ? "nav-active" : ""}
              onClick={() => setActivePage("fines")}
            >
              Fine Management
            </button>

            <button
              className={
                activePage === "fine-settings" ? "nav-active" : ""
              }
              onClick={() => setActivePage("fine-settings")}
            >
              Fine Settings
            </button>
          </nav>

          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </aside>

        <main className="main-content">
          <header className="topbar">
            <div>
              <h1>
                {activePage === "addbook"
                  ? "Add New Book"
                  : activePage === "books"
                  ? "Book Collection"
                  : activePage === "members"
                  ? "Member Management"
                  : activePage === "history"
                  ? "Borrowing History"
                  : activePage === "overdue"
                  ? "Overdue Books"
                  : activePage === "fines"
                  ? "Fine Management"
                  : activePage === "fine-settings"
                  ? "Fine Settings"
                  : "Library Dashboard"}
              </h1>

              <p>Welcome, {user.name}</p>
            </div>

            <div className="profile">
              <div className="avatar">
                {user.name?.charAt(0).toUpperCase()}
              </div>

              <span>{user.name}</span>
            </div>
          </header>

          {activePage === "addbook" ? (
            <AddBook
              onBookAdded={loadBooks}
              onCancel={() => setActivePage("books")}
            />
          ) : activePage === "members" ? (
            <Members />
          ) : activePage === "history" ? (
            <LoanHistory />
          ) : activePage === "overdue" ? (
            <OverdueBooks />
          ) : activePage === "fines" ? (
            <FineManagement />
          ) : activePage === "fine-settings" ? (
            <FineSettings />
          ) : (
            <>
              {activePage === "dashboard" && (
                <>
                  <section className="stats-grid">
                    <div className="stat-card">
                      <h3>Total Books</h3>
                      <h2>{books.length}</h2>
                    </div>

                    <div className="stat-card">
                      <h3>Available Books</h3>
                      <h2>{availableBooks}</h2>
                    </div>

                    <div className="stat-card">
                      <h3>Issued Books</h3>
                      <h2>{issuedBooks}</h2>
                    </div>

                    <div className="stat-card">
                      <h3>Total Members</h3>
                      <h2>{memberCount}</h2>
                    </div>
                  </section>

                  <section className="stats-grid loan-stats-grid">
                    <div className="stat-card">
                      <h3>Total Borrowings</h3>
                      <h2>
                        {loadingStats ? "..." : loanStats.totalLoans}
                      </h2>
                    </div>

                    <div className="stat-card">
                      <h3>Active Loans</h3>
                      <h2>
                        {loadingStats ? "..." : loanStats.issuedLoans}
                      </h2>
                    </div>

                    <div className="stat-card">
                      <h3>Returned Books</h3>
                      <h2>
                        {loadingStats ? "..." : loanStats.returnedLoans}
                      </h2>
                    </div>

                    <div className="stat-card">
                      <h3>Overdue Books</h3>
                      <h2>
                        {loadingStats ? "..." : loanStats.overdueLoans}
                      </h2>

                      <p>
                        Loan period: {loanStats.loanPeriodDays} days
                      </p>

                      <button
                        className="action-button"
                        onClick={() => setActivePage("overdue")}
                      >
                        View Overdue
                      </button>
                    </div>
                  </section>
                </>
              )}

              <section className="books-section">
                <div className="section-header">
                  <h2>
                    {activePage === "books" ? "All Books" : "Recent Books"}
                  </h2>

                  <div className="book-header-actions">
                    <button
                      type="button"
                      onClick={importPopularBooks}
                      style={{
                        background: "#7c3aed",
                        color: "#fff",
                        marginRight: "10px",
                      }}
                    >
                      Import 50 Popular Books
                    </button>

                    <button onClick={() => setActivePage("addbook")}>
                      + Add Book
                    </button>
                  </div>
                </div>

                <input
                  className="search-input"
                  type="text"
                  placeholder="Search books by title, author, or category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {loadingBooks && <p>Loading books...</p>}

                {bookError && (
                  <p className="error-message">{bookError}</p>
                )}

                {!loadingBooks && !bookError && (
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Author</th>
                          <th>Category</th>
                          <th>Status</th>
                          <th>Issued To</th>
                          <th>Issue Date</th>
                          <th>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {books.length === 0 ? (
                          <tr>
                            <td colSpan="7">
                              No books found. Add your first book!
                            </td>
                          </tr>
                        ) : (
                          books.map((book) => (
                            <tr key={book._id}>
                              <td>{book.title}</td>
                              <td>{book.author}</td>
                              <td>{book.category}</td>

                              <td>
                                <span
                                  className={
                                    book.status === "Available"
                                      ? "status available"
                                      : "status issued"
                                  }
                                >
                                  {book.status}
                                </span>
                              </td>

                              <td>{book.issuedTo?.name || "-"}</td>

                              <td>
                                {book.issueDate
                                  ? new Date(
                                      book.issueDate
                                    ).toLocaleDateString()
                                  : "-"}
                              </td>

                              <td>
                                {book.status === "Available" ? (
                                  <button
                                    className="action-button"
                                    onClick={() => openIssueModal(book)}
                                  >
                                    Issue
                                  </button>
                                ) : (
                                  <button
                                    className="action-button"
                                    onClick={() => handleReturnBook(book)}
                                  >
                                    Return
                                  </button>
                                )}

                                <button
                                  className="delete-button"
                                  onClick={() => handleDeleteBook(book)}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {selectedBook && (
            <div className="issue-modal-overlay">
              <div className="issue-modal">
                <h2>Issue Book</h2>

                <p>
                  Book: <strong>{selectedBook.title}</strong>
                </p>

                <label htmlFor="member-select">
                  Select Registered Member
                </label>

                <select
                  id="member-select"
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                >
                  <option value="">-- Select Member --</option>

                  {members.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name} ({member.memberId})
                    </option>
                  ))}
                </select>

                {members.length === 0 && (
                  <p className="error-message">
                    No registered members found.
                    Please add a member first.
                  </p>
                )}

                <div className="issue-modal-actions">
                  <button
                    className="action-button"
                    onClick={handleIssueBook}
                    disabled={issuing || members.length === 0}
                  >
                    {issuing ? "Issuing..." : "Confirm Issue"}
                  </button>

                  <button
                    className="delete-button"
                    onClick={() => setSelectedBook(null)}
                    disabled={issuing}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Copyright Footer at the Bottom */}
      <footer className="copyright-footer">
        <p>
          © {new Date().getFullYear()} Dhanush T. All Rights Reserved.
        </p>
        <p>
          Library Management System | Designed & Developed by Dhanush T.
        </p>
      </footer>
    </div>
  );
}

export default App;
