
const express = require("express");
const mongoose = require("mongoose");
const Book = require("../models/Book");
const Member = require("../models/Member");
const Loan = require("../models/Loan");
const jwt = require("jsonwebtoken");

const router = express.Router();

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

    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

// GET BOOKS + SEARCH
router.get("/", protect, async (req, res) => {
  try {
    const search = req.query.search || "";

    const books = await Book.find({
      addedBy: req.userId,
      $or: [
        { title: { $regex: search, $options: "i" } },
        { author: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ],
    }).populate("issuedTo", "name memberId email");

    res.json(books);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch books",
    });
  }
});

// ADD BOOK
router.post("/", protect, async (req, res) => {
  try {
    const { title, author, category, status } = req.body;

    if (!title || !author || !category) {
      return res.status(400).json({
        message: "Title, author and category are required",
      });
    }

    const book = await Book.create({
      title,
      author,
      category,
      status,
      addedBy: req.userId,
    });

    res.status(201).json(book);
  } catch (error) {
    res.status(400).json({
      message: "Failed to add book",
    });
  }
});

// UPDATE BOOK
router.put("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid book ID",
      });
    }

    const { title, author, category } = req.body;

    const book = await Book.findOneAndUpdate(
      {
        _id: req.params.id,
        addedBy: req.userId,
      },
      { title, author, category },
      { new: true, runValidators: true }
    );

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    res.json(book);
  } catch (error) {
    res.status(400).json({
      message: "Failed to update book",
    });
  }
});

// ISSUE BOOK TO MEMBER + SAVE HISTORY
router.put("/:id/issue", protect, async (req, res) => {
  try {
    const { memberId } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid book ID",
      });
    }

    if (!memberId || !mongoose.isValidObjectId(memberId)) {
      return res.status(400).json({
        message: "Please select a valid member",
      });
    }

    const book = await Book.findOne({
      _id: req.params.id,
      addedBy: req.userId,
    });

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    if (book.status === "Issued") {
      return res.status(400).json({
        message: "This book is already issued",
      });
    }

    const member = await Member.findOne({
      _id: memberId,
      addedBy: req.userId,
    });

    if (!member) {
      return res.status(404).json({
        message: "Member not found",
      });
    }

    const issueDate = new Date();

    // Create borrowing history record
    const loan = await Loan.create({
      book: book._id,
      member: member._id,
      bookTitle: book.title,
      memberName: member.name,
      memberId: member.memberId,
      issueDate,
      status: "Issued",
      addedBy: req.userId,
    });

    try {
      book.status = "Issued";
      book.issuedTo = member._id;
      book.issueDate = issueDate;
      book.returnDate = null;

      await book.save();
    } catch (error) {
      await Loan.findByIdAndDelete(loan._id);
      throw error;
    }

    await book.populate("issuedTo", "name memberId email");

    res.json({
      message: "Book issued successfully",
      book,
      loan,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to issue book",
    });
  }
});

// RETURN BOOK + UPDATE HISTORY
router.put("/:id/return", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid book ID",
      });
    }

    const book = await Book.findOne({
      _id: req.params.id,
      addedBy: req.userId,
    });

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    if (book.status !== "Issued") {
      return res.status(400).json({
        message: "This book is not currently issued",
      });
    }

    // Find the current active borrowing record
    const loan = await Loan.findOne({
      book: book._id,
      status: "Issued",
      addedBy: req.userId,
    });

    if (!loan) {
      return res.status(404).json({
        message: "Active borrowing history record not found",
      });
    }

    const returnDate = new Date();

    // Update book availability
    book.status = "Available";
    book.returnDate = returnDate;
    book.issuedTo = null;

    await book.save();

    // Close borrowing history record
    loan.status = "Returned";
    loan.returnDate = returnDate;

    await loan.save();

    res.json({
      message: "Book returned successfully",
      book,
      loan,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to return book",
    });
  }
});

// DELETE BOOK
router.delete("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid book ID",
      });
    }

    const book = await Book.findOneAndDelete({
      _id: req.params.id,
      addedBy: req.userId,
    });

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    res.json({
      message: "Book deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete book",
    });
  }
});

module.exports = router;
