const express = require("express");
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require("../controllers/cartController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Same rule as the wishlist: the cart belongs to the "user" role
router.use(protect, authorize("user"));

router.get("/", getCart);
router.post("/", addToCart);
router.put("/:productId", updateCartItem);
router.delete("/:productId", removeFromCart);
router.delete("/", clearCart);

module.exports = router;