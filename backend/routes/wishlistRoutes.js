const express = require("express");
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require("../controllers/wishlistController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// The permissions table gives the wishlist to the "user" role,
// so every route needs a login AND the user role
router.use(protect, authorize("user"));

router.get("/", getWishlist);
router.post("/:productId", addToWishlist);
router.delete("/:productId", removeFromWishlist);

module.exports = router;