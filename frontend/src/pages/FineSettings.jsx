
import { useEffect, useState } from "react";
import API from "../services/api";
import "./FineSettings.css";

function FineSettings() {
  const [loanPeriodDays, setLoanPeriodDays] = useState(14);
  const [finePerDay, setFinePerDay] = useState(5);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await API.get("/fine-settings");

      setLoanPeriodDays(response.data.loanPeriodDays);
      setFinePerDay(response.data.finePerDay);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await API.put("/fine-settings", {
        loanPeriodDays: Number(loanPeriodDays),
        finePerDay: Number(finePerDay),
      });

      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading fine settings...</p>;

  return (
    <div className="fine-settings-page">
      <h2>Fine Settings</h2>
      <p>Configure the library borrowing period and overdue fine.</p>

      <form className="fine-settings-card" onSubmit={saveSettings}>
        <label>Loan Period (Days)</label>
        <input
          type="number"
          min="1"
          required
          value={loanPeriodDays}
          onChange={(e) => setLoanPeriodDays(e.target.value)}
        />

        <label>Fine Per Overdue Day (₹)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          required
          value={finePerDay}
          onChange={(e) => setFinePerDay(e.target.value)}
        />

        <div className="fine-settings-preview">
          <h3>Fine Preview</h3>
          <p>Loan period: {loanPeriodDays} days</p>
          <p>Fine per overdue day: ₹{finePerDay}</p>
          <p>
            Fine for 5 overdue days: ₹
            {(Number(finePerDay) * 5).toFixed(2)}
          </p>
        </div>

        {message && <p className="fine-success">{message}</p>}
        {error && <p className="fine-error">{error}</p>}

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Fine Settings"}
        </button>
      </form>
    </div>
  );
}

export default FineSettings;
