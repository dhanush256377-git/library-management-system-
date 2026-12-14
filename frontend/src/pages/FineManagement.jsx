
import { useEffect, useState } from "react";
import API from "../services/api";
import "./FineManagement.css";

function FineManagement() {
  const [fines, setFines] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  const [error, setError] = useState("");

  const loadFines = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/loans/fines");
      setFines(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load fine records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFines();
  }, []);

  const handlePayFine = async (fine) => {
    const confirmed = window.confirm(
      `Record payment of ₹${fine.fine} for ${fine.memberName}?\nBook: ${fine.bookTitle}`
    );

    if (!confirmed) return;

    try {
      setPayingId(fine._id);

      const response = await API.patch(
        `/loans/${fine._id}/pay-fine`
      );

      alert(
        `${response.data.message}\nAmount: ₹${response.data.amountPaid}`
      );

      await loadFines();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Payment failed."
      );
    } finally {
      setPayingId(null);
    }
  };

  const filteredFines = fines.filter((fine) => {
    const matchesSearch =
      fine.bookTitle?.toLowerCase().includes(search.toLowerCase()) ||
      fine.memberName?.toLowerCase().includes(search.toLowerCase()) ||
      fine.memberId?.toLowerCase().includes(search.toLowerCase());

    const status = fine.finePaid ? "Paid" : "Unpaid";

    const matchesFilter =
      filter === "All" || status === filter;

    return matchesSearch && matchesFilter;
  });

  const totalFine = fines.reduce(
    (total, fine) => total + Number(fine.fine || 0),
    0
  );

  const paidFine = fines
    .filter((fine) => fine.finePaid)
    .reduce(
      (total, fine) => total + Number(fine.fine || 0),
      0
    );

  const unpaidFine = fines
    .filter((fine) => !fine.finePaid)
    .reduce(
      (total, fine) => total + Number(fine.fine || 0),
      0
    );

  const paidCount = fines.filter(
    (fine) => fine.finePaid
  ).length;

  const unpaidCount = fines.filter(
    (fine) => !fine.finePaid
  ).length;

  return (
    <div className="fine-page">
      <div className="fine-header">
        <div>
          <h1>Fine Management</h1>
          <p>
            Track overdue fines, record payments, and manage
            library penalties.
          </p>
        </div>

        <button
          className="fine-refresh"
          onClick={loadFines}
          disabled={loading}
        >
          ↻ {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="fine-stats">
        <div className="fine-stat">
          <span>Total Fines</span>
          <h2>₹{totalFine.toLocaleString("en-IN")}</h2>
          <small>{fines.length} fine records</small>
        </div>

        <div className="fine-stat paid">
          <span>Paid Fines</span>
          <h2>₹{paidFine.toLocaleString("en-IN")}</h2>
          <small>{paidCount} payments recorded</small>
        </div>

        <div className="fine-stat unpaid">
          <span>Unpaid Fines</span>
          <h2>₹{unpaidFine.toLocaleString("en-IN")}</h2>
          <small>{unpaidCount} pending payments</small>
        </div>

        <div className="fine-stat">
          <span>Overdue Books</span>
          <h2>{fines.filter((fine) => fine.daysOverdue > 0).length}</h2>
          <small>Currently overdue</small>
        </div>
      </div>

      <div className="fine-toolbar">
        <input
          type="text"
          placeholder="Search book, member or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All Payments</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
        </select>
      </div>

      {loading ? (
        <div className="fine-message">
          Loading fine records...
        </div>
      ) : error ? (
        <div className="fine-error">
          {error}
          <button onClick={loadFines}>Try Again</button>
        </div>
      ) : (
        <div className="fine-table-wrapper">
          <table className="fine-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Member</th>
                <th>Member ID</th>
                <th>Due Date</th>
                <th>Days Overdue</th>
                <th>Fine</th>
                <th>Payment Status</th>
                <th>Payment Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredFines.length > 0 ? (
                filteredFines.map((fine) => (
                  <tr key={fine._id}>
                    <td>{fine.bookTitle}</td>
                    <td>{fine.memberName}</td>
                    <td>{fine.memberId}</td>

                    <td>
                      {fine.dueDate
                        ? new Date(fine.dueDate).toLocaleDateString("en-IN")
                        : "-"}
                    </td>

                    <td>{fine.daysOverdue} days</td>

                    <td className="fine-amount">
                      ₹{Number(fine.fine || 0).toLocaleString("en-IN")}
                    </td>

                    <td>
                      <span
                        className={`fine-status ${
                          fine.finePaid
                            ? "status-paid"
                            : "status-unpaid"
                        }`}
                      >
                        {fine.finePaid ? "Paid" : "Unpaid"}
                      </span>
                    </td>

                    <td>
                      {fine.finePaidAt
                        ? new Date(fine.finePaidAt).toLocaleDateString("en-IN")
                        : "-"}
                    </td>

                    <td>
                      {!fine.finePaid ? (
                        <button
                          className="pay-fine-btn"
                          disabled={payingId === fine._id}
                          onClick={() => handlePayFine(fine)}
                        >
                          {payingId === fine._id
                            ? "Processing..."
                            : "Pay Fine"}
                        </button>
                      ) : (
                        <span className="payment-complete">
                          ✓ Completed
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="fine-empty">
                    No fine records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default FineManagement;
