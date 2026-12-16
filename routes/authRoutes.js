const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");

const router = express.Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });
  next();
};
const makeAccessToken = user => jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register",
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  validate,
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      if (await User.findOne({ email })) return res.status(409).json({ success: false, message: "Email already registered" });
      const hashed = await bcrypt.hash(password, 12);
      const user = await User.create({ name, email, password: hashed });
      const refreshToken = jwt.sign({ id: user._id, type: "refresh" }, process.env.JWT_REFRESH_SECRET, { expiresIn: "30d" });
      res.status(201).json({ success: true, token: makeAccessToken(user), refreshToken });
    } catch (e) { next(e); }
  }
);

router.post("/login",
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
  validate,
  async (req, res, next) => {
    try {
      const user = await User.findOne({ email: req.body.email });
      if (!user || !(await bcrypt.compare(req.body.password, user.password)))
        return res.status(401).json({ success: false, message: "Invalid email or password" });
      const refreshToken = jwt.sign({ id: user._id, type: "refresh" }, process.env.JWT_REFRESH_SECRET, { expiresIn: "30d" });
      res.json({ success: true, token: makeAccessToken(user), refreshToken });
    } catch (e) { next(e); }
  }
);

router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ success: false, message: "Refresh token required" });
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (payload.type !== "refresh") throw new Error("Wrong token type");
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ success: false, message: "User not found" });
    res.json({ success: true, token: makeAccessToken(user) });
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired refresh token" });
  }
});
module.exports = router;
