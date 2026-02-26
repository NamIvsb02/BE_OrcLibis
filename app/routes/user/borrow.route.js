const express = require("express");
const router = express.Router({ mergeParams: true });
const BorrowController = require("../../controllers/borrow.controller");

router.route("/").get(BorrowController.findByUser);

router.route("/:borrowId").get(BorrowController.findOne);

module.exports = router;
