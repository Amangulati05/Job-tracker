const express = require("express");
const { registerUser, authUser } = require("../config/controllers/userControllers");

const router = express.Router();

router.route("/").post(registerUser);
router.route("/login").post(authUser);

module.exports = router;
