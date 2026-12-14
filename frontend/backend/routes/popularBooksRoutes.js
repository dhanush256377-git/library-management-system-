
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");

const Book = require("../models/Book");
const popularBooks = require("../data/popularBooks");

const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please login first",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

router.post("/import", protect, async (req, res) => {
  try {
    let addedBooks = 0;
    let existingBooks = 0;

    for (const book of popularBooks) {
      const existing = await Book.findOne({
        title: book.title,
        author: book.author,
      });

      if (existing) {
        existingBooks++;
        continue;
      }

      await Book.create({
        title: book.title,
        author: book.author,
        category: book.category,
        status: "Available",
      });

      addedBooks++;
    }

    res.json({
      message: "Popular books imported successfully!",
      totalBooks: popularBooks.length,
      addedBooks,
      existingBooks,
    });
  } catch (error) {
    console.error("Popular books import failed:", error);

    res.status(500).json({
      message: "Import failed",
      error: error.message,
    });
  }
});

module.exports = router;
