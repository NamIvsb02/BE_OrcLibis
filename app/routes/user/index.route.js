const express = require("express");
const router = express.Router();
const bookRouter = require("./book.route");
const BorrowRouter = require("./borrow.route");
const publisherRouter = require("./publisher.route");

router.use("/book", bookRouter);
router.use("/publisher", publisherRouter);
router.use("/:id/borrow", BorrowRouter);

router.get("/", (req, res) => {
  res.json({ message: "Welcome back, Endministrator" });
});

module.exports = router;
