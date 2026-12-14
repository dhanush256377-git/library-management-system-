
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const Member = require("../models/Member");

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

// ADD MEMBER
router.post("/", protect, async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({
        message: "Name, email and phone are required",
      });
    }

    const existingMember = await Member.findOne({
      email: email.toLowerCase(),
      addedBy: req.userId,
    });

    if (existingMember) {
      return res.status(400).json({
        message: "Member with this email already exists",
      });
    }

    const member = await Member.create({
      memberId: "MEM-" + Date.now(),
      name,
      email,
      phone,
      addedBy: req.userId,
    });

    res.status(201).json({
      message: "Member added successfully",
      member,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to add member",
      error: error.message,
    });
  }
});

// GET AND SEARCH MEMBERS
router.get("/", protect, async (req, res) => {
  try {
    const search = req.query.search || "";

    const members = await Member.find({
      addedBy: req.userId,
      $or: [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { memberId: { $regex: search, $options: "i" } },
      ],
    }).sort({ createdAt: -1 });

    res.json(members);
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch members",
    });
  }
});

// DELETE MEMBER
router.delete("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid member ID",
      });
    }

    const member = await Member.findOneAndDelete({
      _id: req.params.id,
      addedBy: req.userId,
    });

    if (!member) {
      return res.status(404).json({
        message: "Member not found",
      });
    }

    res.json({
      message: "Member deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete member",
    });
  }
});

module.exports = router;
