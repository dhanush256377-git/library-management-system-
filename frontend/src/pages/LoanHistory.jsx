import { useEffect, useState } from "react";
import { getLoanHistory } from "../services/api";
import "./LoanHistory.css";

function LoanHistory() {
  const [loans, setLoans] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getLoanHistory(search);
      setLoans(data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load borrowing history"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [search]);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN");
  };

  return (
    <div className="history-page">
      <div className="history-header">
        <div>
          <h1>Borrowing History</h1>
          <p>Track book issues and returns</p>
        </div>

        <div className="history-count">
          Total Records: {loans.length}
        </div>
      </div>

      <div className="history-search">
        <input
          type="text"
          placeholder="Search book, member, ID or status..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="history-table-container">
        {loading ? (
          <p className="history-message">Loading history...</p>
        ) : error ? (
          <p className="history-error">{error}</p>
        ) : loans.length === 0 ? (
          <p className="history-message">No borrowing records found.</p>
        ) : (
          <table className="history-table">
            <thead>
              <tr>
                <th>Book Title</th>
                <th>Member Name</th>
                <th>Member ID</th>
                <th>Issue Date</th>
                <th>Return Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loans.map((loan) => (
                <tr key={loan._id}>
                  <td>{loan.bookTitle}</td>
                  <td>{loan.memberName}</td>
                  <td>{loan.memberId}</td>
                  <td>{formatDate(loan.issueDate)}</td>
                  <td>{formatDate(loan.returnDate)}</td>
                  <td>
                    <span
                      className={`history-status ${
                        loan.status === "Issued"
                          ? "status-issued"
                          : "status-returned"
                      }`}
                    >
                      {loan.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default LoanHistory;