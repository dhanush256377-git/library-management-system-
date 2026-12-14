
import { useState, useEffect } from "react";
import { getMembers, addMember, deleteMember } from "../services/api";
import "./Members.css";

function Members() {
  const [members, setMembers] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const data = await getMembers(search);
      setMembers(data);
    } catch (error) {
      setMessage("Failed to load members.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [search]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      await addMember({ name, email, phone });

      setName("");
      setEmail("");
      setPhone("");

      setMessage("Member added successfully!");
      await loadMembers();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to add member."
      );
    }
  };

  const handleDeleteMember = async (id) => {
    if (!window.confirm("Are you sure you want to delete this member?")) {
      return;
    }

    try {
      await deleteMember(id);
      setMessage("Member deleted successfully!");
      await loadMembers();
    } catch (error) {
      setMessage("Failed to delete member.");
    }
  };

  return (
    <div className="members-page">
      <div className="members-header">
        <div>
          <h2>Member Management</h2>
          <p>Register, search and manage your library members.</p>
        </div>
      </div>

      {message && (
        <div className="member-message">
          {message}
        </div>
      )}

      <form className="member-form" onSubmit={handleAddMember}>
        <h3>Register New Member</h3>

        <div className="member-form-grid">
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="tel"
            placeholder="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>

        <button className="member-submit" type="submit">
          + Register Member
        </button>
      </form>

      <div className="members-toolbar">
        <h3>Library Members ({members.length})</h3>

        <input
          className="members-search"
          type="text"
          placeholder="Search by name, email or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="members-table-container">
        <table className="members-table">
          <thead>
            <tr>
              <th>Member ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="member-empty">
                  Loading members...
                </td>
              </tr>
            ) : members.length === 0 ? (
              <tr>
                <td colSpan="5" className="member-empty">
                  No members found. Register your first member!
                </td>
              </tr>
            ) : (
              members.map((member) => (
                <tr key={member._id}>
                  <td className="member-id">
                    {member.memberId}
                  </td>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                  <td>{member.phone}</td>
                  <td>
                    <button
                      className="member-delete"
                      onClick={() => handleDeleteMember(member._id)}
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
    </div>
  );
}

export default Members;
