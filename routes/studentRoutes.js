const express = require("express");
const { body, param, validationResult } = require("express-validator");
const Student = require("../models/Student");
const auth = require("../middleware/authMiddleware");

const router = express.Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });
  next();
};

// All student endpoints are protected: send Authorization: Bearer <token>.
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const search = (req.query.search || "").trim();
    const filter = search ? { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
    const sort = req.query.sort === "marks" ? { "marks.score": -1 } : { name: 1 };
    const [data, total] = await Promise.all([
      Student.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Student.countDocuments(filter)
    ]);
    res.json({ success: true, data, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
});

router.get("/:id", param("id").isMongoId().withMessage("Invalid student ID"), validate, async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });
    res.json({ success: true, data: student });
  } catch (e) { next(e); }
});

router.post("/",
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("rollNumber").trim().notEmpty().withMessage("Roll number is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  validate,
  async (req, res, next) => {
    try {
      const student = await Student.create(req.body);
      res.status(201).json({ success: true, id: student._id, data: student });
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ success: false, message: "Roll number or email already exists" });
      next(e);
    }
  }
);

router.put("/:id", param("id").isMongoId(), body("name").trim().notEmpty(), body("rollNumber").trim().notEmpty(), body("email").isEmail(), validate,
  async (req, res, next) => {
    try {
      const updated = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true, overwrite: true });
      if (!updated) return res.status(404).json({ success: false, message: "Student not found" });
      res.json({ success: true, data: updated });
    } catch (e) { next(e); }
  }
);

router.patch("/:id", param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const updated = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ success: false, message: "Student not found" });
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

router.delete("/:id", param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Student not found" });
    res.status(204).send();
  } catch (e) { next(e); }
});

module.exports = router;
