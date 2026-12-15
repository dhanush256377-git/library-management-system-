
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");

const Book = require("../models/Book");
const popularBooks = require("../data/popularBooks");

// Authentication middleware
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

// Import 50 popular books
router.post("/import", protect, async (req, res) => {
  try {
    let addedBooks = 0;
    let existingBooks = 0;

    const userId = req.user.id || req.user._id || req.user.userId;

    if (!userId) {
      return res.status(401).json({
        message: "User ID not found in authentication token",
      });
    }

    for (const book of popularBooks) {
      // Check duplicate only for the logged-in user
      const existing = await Book.findOne({
        title: book.title,
        author: book.author,
        addedBy: userId,
      });

      if (existing) {
        existingBooks++;
        continue;
      }

      // Add book to the logged-in user's collection
      await Book.create({
        title: book.title,
        author: book.author,
        category: book.category,
        status: "Available",
        addedBy: userId,
      });

      addedBooks++;
    }

    return res.status(200).json({
      message: "Popular books imported successfully!",
      totalBooks: popularBooks.length,
      addedBooks,
      existingBooks,
    });
  } catch (error) {
    console.error("Popular Books Import Error:", error);

    return res.status(500).json({
      message: "Failed to import popular books",
      error: error.message,
    });
  }
});

module.exports = router;
