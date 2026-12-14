
const express = require("express");
const jwt = require("jsonwebtoken");
const Loan = require("../models/Loan");

const router = express.Router();

const LOAN_PERIOD_DAYS = 14;
const FINE_PER_DAY = 5;

// Calculate overdue days and fine
const calculateFine = (issueDate) => {
  const today = new Date();

  const dueDate = new Date(issueDate);
  dueDate.setDate(dueDate.getDate() + LOAN_PERIOD_DAYS);

  const daysOverdue =
    today > dueDate
      ? Math.floor(
          (today - dueDate) / (1000 * 60 * 60 * 24)
        )
      : 0;

  return {
    dueDate,
    daysOverdue,
    fine: daysOverdue * FINE_PER_DAY,
  };
};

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

// GET LOAN DASHBOARD STATISTICS
router.get("/stats", protect, async (req, res) => {
  try {
    const userFilter = {
      addedBy: req.userId,
    };

    const [
      totalLoans,
      issuedLoans,
      returnedLoans,
      activeLoans,
    ] = await Promise.all([
      Loan.countDocuments(userFilter),

      Loan.countDocuments({
        ...userFilter,
        status: "Issued",
      }),

      Loan.countDocuments({
        ...userFilter,
        status: "Returned",
      }),

      Loan.find({
        ...userFilter,
        status: "Issued",
      }),
    ]);

    let overdueLoans = 0;
    let totalFine = 0;
    let unpaidFine = 0;
    let paidFine = 0;

    activeLoans.forEach((loan) => {
      const { daysOverdue, fine } = calculateFine(
        loan.issueDate
      );

      if (daysOverdue > 0) {
        overdueLoans++;
      }

      const currentFine = loan.finePaid
        ? loan.fineAmount
        : fine;

      totalFine += currentFine;

      if (loan.finePaid) {
        paidFine += loan.fineAmount;
      } else {
        unpaidFine += fine;
      }
    });

    res.json({
      totalLoans,
      issuedLoans,
      returnedLoans,
      overdueLoans,
      totalFine,
      paidFine,
      unpaidFine,
      finePerDay: FINE_PER_DAY,
      loanPeriodDays: LOAN_PERIOD_DAYS,
    });
  } catch (error) {
    console.error("Loan statistics error:", error);

    res.status(500).json({
      message: "Failed to fetch loan statistics",
    });
  }
});

// GET OVERDUE BOOKS
router.get("/overdue", protect, async (req, res) => {
  try {
    const loans = await Loan.find({
      addedBy: req.userId,
      status: "Issued",
    })
      .populate("book")
      .sort({ issueDate: 1 });

    const overdueLoans = loans
      .map((loan) => {
        const {
          dueDate,
          daysOverdue,
          fine,
        } = calculateFine(loan.issueDate);

        return {
          _id: loan._id,
          bookId: loan.book?._id,
          bookTitle: loan.bookTitle,
          memberName: loan.memberName,
          memberId: loan.memberId,
          issueDate: loan.issueDate,
          dueDate,
          daysOverdue,
          fine: loan.finePaid ? loan.fineAmount : fine,
          finePaid: loan.finePaid || false,
          finePaidAt: loan.finePaidAt || null,
          status: loan.status,
        };
      })
      .filter((loan) => loan.daysOverdue > 0);

    res.json(overdueLoans);
  } catch (error) {
    console.error("Overdue loans error:", error);

    res.status(500).json({
      message: "Failed to fetch overdue loans",
    });
  }
});

// GET FINE MANAGEMENT RECORDS
router.get("/fines", protect, async (req, res) => {
  try {
    const loans = await Loan.find({
      addedBy: req.userId,
    }).sort({ createdAt: -1 });

    const fineRecords = loans
      .map((loan) => {
        const {
          dueDate,
          daysOverdue,
          fine,
        } = calculateFine(loan.issueDate);

        const finalFine = loan.finePaid
          ? loan.fineAmount
          : fine;

        return {
          _id: loan._id,
          bookTitle: loan.bookTitle,
          memberName: loan.memberName,
          memberId: loan.memberId,
          issueDate: loan.issueDate,
          dueDate,
          daysOverdue,
          fine: finalFine,
          finePaid: loan.finePaid || false,
          finePaidAt: loan.finePaidAt || null,
          status: loan.status,
        };
      })
      .filter(
        (loan) =>
          loan.fine > 0 || loan.finePaid
      );

    res.json(fineRecords);
  } catch (error) {
    console.error("Fine records error:", error);

    res.status(500).json({
      message: "Failed to fetch fine records",
    });
  }
});

// PAY FINE
router.patch("/:id/pay-fine", protect, async (req, res) => {
  try {
    const loan = await Loan.findOne({
      _id: req.params.id,
      addedBy: req.userId,
    });

    if (!loan) {
      return res.status(404).json({
        message: "Loan record not found",
      });
    }

    if (loan.finePaid) {
      return res.status(400).json({
        message: "Fine has already been paid",
      });
    }

    const { daysOverdue, fine } = calculateFine(
      loan.issueDate
    );

    if (daysOverdue <= 0 || fine <= 0) {
      return res.status(400).json({
        message: "No overdue fine is currently due",
      });
    }

    loan.fineAmount = fine;
    loan.finePaid = true;
    loan.finePaidAt = new Date();

    await loan.save();

    res.json({
      message: "Fine payment recorded successfully",
      loanId: loan._id,
      bookTitle: loan.bookTitle,
      memberName: loan.memberName,
      amountPaid: loan.fineAmount,
      finePaid: loan.finePaid,
      finePaidAt: loan.finePaidAt,
    });
  } catch (error) {
    console.error("Fine payment error:", error);

    res.status(500).json({
      message: "Failed to record fine payment",
    });
  }
});

// GET BORROWING HISTORY
router.get("/", protect, async (req, res) => {
  try {
    const search = req.query.search || "";

    const loans = await Loan.find({
      addedBy: req.userId,
      $or: [
        { bookTitle: { $regex: search, $options: "i" } },
        { memberName: { $regex: search, $options: "i" } },
        { memberId: { $regex: search, $options: "i" } },
        { status: { $regex: search, $options: "i" } },
      ],
    }).sort({ createdAt: -1 });

    res.json(loans);
  } catch (error) {
    console.error("Loan history error:", error);

    res.status(500).json({
      message: "Failed to fetch borrowing history",
    });
  }
});

module.exports = router;
