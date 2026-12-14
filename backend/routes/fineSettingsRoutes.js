const express = require("express");
const FineSettings = require("../models/FineSettings");
const jwt = require("jsonwebtoken");

const router = express.Router();

// Authentication
const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Please login first" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

// Get settings
router.get("/", protect, async (req, res) => {
  try {
    let settings = await FineSettings.findOne();

    if (!settings) {
      settings = await FineSettings.create({
        loanPeriodDays: 14,
        finePerDay: 5,
      });
    }

    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update settings
router.put("/", protect, async (req, res) => {
  try {
    const { loanPeriodDays, finePerDay } = req.body;

    if (
      !Number.isInteger(loanPeriodDays) ||
      loanPeriodDays < 1 ||
      !Number.isFinite(finePerDay) ||
      finePerDay < 0
    ) {
      return res.status(400).json({
        message: "Enter a valid loan period and fine amount",
      });
    }

    let settings = await FineSettings.findOne();

    if (!settings) {
      settings = new FineSettings();
    }

    settings.loanPeriodDays = loanPeriodDays;
    settings.finePerDay = finePerDay;
    settings.updatedBy = req.userId;

    await settings.save();

    res.json({
      message: "Fine settings updated successfully",
      settings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;