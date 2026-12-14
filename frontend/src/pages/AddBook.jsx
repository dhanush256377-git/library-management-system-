
import { useState } from "react";
import { addBook } from "../services/api";
import "./AddBook.css";

function AddBook({ onBookAdded, onCancel }) {
  const [book, setBook] = useState({
    title: "",
    author: "",
    category: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setBook({
      ...book,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!book.title.trim() || !book.author.trim() || !book.category.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setLoading(true);

      await addBook({
        title: book.title.trim(),
        author: book.author.trim(),
        category: book.category.trim(),
        status: "Available",
      });

      setSuccess("Book added successfully!");

      setBook({
        title: "",
        author: "",
        category: "",
      });

      if (onBookAdded) {
        await onBookAdded();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to add book.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="addbook-container">
      <div className="addbook-card">
        <h2>Add New Book</h2>
        <p className="addbook-subtitle">
          Add a new book to your library collection.
        </p>

        {error && <div className="addbook-error">{error}</div>}
        {success && <div className="addbook-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <label>Book Title</label>
          <input
            type="text"
            name="title"
            value={book.title}
            onChange={handleChange}
            placeholder="Enter book title"
          />

          <label>Author</label>
          <input
            type="text"
            name="author"
            value={book.author}
            onChange={handleChange}
            placeholder="Enter author name"
          />

          <label>Category</label>
          <select
            name="category"
            value={book.category}
            onChange={handleChange}
          >
            <option value="">Select category</option>
            <option value="Fiction">Fiction</option>
            <option value="Science">Science</option>
            <option value="Technology">Technology</option>
            <option value="History">History</option>
            <option value="Biography">Biography</option>
            <option value="Education">Education</option>
            <option value="Other">Other</option>
          </select>

          <button type="submit" disabled={loading}>
            {loading ? "Adding Book..." : "Add Book"}
          </button>

          <button
            type="button"
            className="addbook-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}

export default AddBook;
