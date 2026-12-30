const express = require("express");
const { registerUser, authUser, getMe } = require("../config/controllers/userControllers");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.route("/").post(registerUser);
router.route("/login").post(authUser);
router.route("/me").get(protect, getMe);

module.exports = router;
