const express = require("express");
const router = express.Router();
const { isAdmin } = require("../middleware");
const wrapAsync = require("../utils/wrapAsync");
const aiAdminController = require("../controllers/aiAdmin");

router.use(isAdmin);

router.get("/review", wrapAsync(aiAdminController.renderReviewQueue));
router.post("/review/scan", wrapAsync(aiAdminController.scanReviews));
router.post("/reviews/:reviewId/action", wrapAsync(aiAdminController.updateReview));
router.get("/evaluation", wrapAsync(aiAdminController.renderReviewQueue));

module.exports = router;
