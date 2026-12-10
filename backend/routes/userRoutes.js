const express = require("express");
const {
  getUsers,
  updateUserRole,
  deleteUser,
} = require("../controllers/userController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Every route in this file requires a login AND the admin role
router.use(protect, authorize("admin"));

router.get("/", getUsers);
router.put("/:id/role", updateUserRole);
router.delete("/:id", deleteUser);

module.exports = router;