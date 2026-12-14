
import { useEffect, useState, useCallback } from "react";
import API from "../services/api";
import "./OverdueBooks.css";

function OverdueBooks() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchOverdueBooks = useCallback(async (refresh = false) => {
    try {
      setError("");

      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await API.get("/loans/overdue");

      setBooks(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Overdue books error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load overdue books. Please check your connection."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverdueBooks();
  }, [fetchOverdueBooks]);

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const filteredBooks = books.filter((book) => {
    const searchText = search.toLowerCase();

    return (
      book.bookTitle?.toLowerCase().includes(searchText) ||
      book.memberName?.toLowerCase().includes(searchText) ||
      String(book.memberId || "").toLowerCase().includes(searchText)
    );
  });

  const totalFine = books.reduce(
    (total, book) => total + Number(book.fine || 0),
    0
  );

  const averageOverdue =
    books.length > 0
      ? Math.round(
          books.reduce(
            (total, book) => total + Number(book.daysOverdue || 0),
            0
          ) / books.length
        )
      : 0;

  if (loading) {
    return (
      <div className="overdue-page">
        <div className="overdue-loading">
          <div className="overdue-spinner"></div>
          <h3>Loading overdue books...</h3>
          <p>Getting the latest borrowing records</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overdue-page">
      <div className="overdue-header">
        <div>
          <span className="overdue-eyebrow">LIBRARY MANAGEMENT</span>
          <h1>Overdue Books</h1>
          <p>Track late returns and pending fines.</p>
        </div>

        <button
          className="overdue-refresh-btn"
          onClick={() => fetchOverdueBooks(true)}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {error && (
        <div className="overdue-error">
          <span>⚠</span>
          <div>
            <strong>Unable to load records</strong>
            <p>{error}</p>
          </div>

          <button onClick={() => fetchOverdueBooks()}>
            Retry
          </button>
        </div>
      )}

      <div className="overdue-stats">
        <div className="overdue-stat-card">
          <div className="overdue-stat-icon red">!</div>
          <div>
            <span>Total Overdue Books</span>
            <h2>{books.length}</h2>
            <p>Currently awaiting return</p>
          </div>
        </div>

        <div className="overdue-stat-card">
          <div className="overdue-stat-icon orange">₹</div>
          <div>
            <span>Total Pending Fines</span>
            <h2>₹{totalFine.toLocaleString("en-IN")}</h2>
            <p>Calculated at ₹5 per overdue day</p>
          </div>
        </div>

        <div className="overdue-stat-card">
          <div className="overdue-stat-icon purple">◷</div>
          <div>
            <span>Average Delay</span>
            <h2>{averageOverdue} Days</h2>
            <p>Average overdue duration</p>
          </div>
        </div>
      </div>

      <div className="overdue-table-card">
        <div className="overdue-table-header">
          <div>
            <h2>Overdue Records</h2>
            <p>
              Showing {filteredBooks.length} of {books.length} records
            </p>
          </div>

          <div className="overdue-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search book or member..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button onClick={() => setSearch("")}>
                ×
              </button>
            )}
          </div>
        </div>

        <div className="overdue-table-wrapper">
          <table className="overdue-table">
            <thead>
              <tr>
                <th>BOOK</th>
                <th>MEMBER</th>
                <th>MEMBER ID</th>
                <th>ISSUE DATE</th>
                <th>DUE DATE</th>
                <th>DELAY</th>
                <th>FINE</th>
                <th>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {filteredBooks.map((book) => (
                <tr key={book._id}>
                  <td>
                    <div className="overdue-book-cell">
                      <div className="overdue-book-icon">📚</div>
                      <strong>{book.bookTitle || "Unknown Book"}</strong>
                    </div>
                  </td>

                  <td>{book.memberName || "Unknown Member"}</td>

                  <td>
                    <span className="overdue-member-id">
                      {book.memberId || "N/A"}
                    </span>
                  </td>

                  <td>{formatDate(book.issueDate)}</td>

                  <td>{formatDate(book.dueDate)}</td>

                  <td>
                    <span className="overdue-days-badge">
                      {book.daysOverdue} days
                    </span>
                  </td>

                  <td>
                    <strong className="overdue-fine">
                      ₹{Number(book.fine || 0).toLocaleString("en-IN")}
                    </strong>
                  </td>

                  <td>
                    <span className="overdue-status">
                      Overdue
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredBooks.length === 0 && !error && (
            <div className="overdue-empty">
              <div className="overdue-empty-icon">
                {search ? "⌕" : "✓"}
              </div>

              <h3>
                {search
                  ? "No matching records found"
                  : "No overdue books"}
              </h3>

              <p>
                {search
                  ? "Try searching with a different book or member name."
                  : "All books are currently within their borrowing period."}
              </p>

              {search && (
                <button onClick={() => setSearch("")}>
                  Clear Search
                </button>
              )}
            </div>
          )}
        </div>

        <div className="overdue-table-footer">
          <span>Loan period: 14 days</span>
          <span>Fine rate: ₹5 per overdue day</span>
        </div>
      </div>
    </div>
  );
}

export default OverdueBooks;
