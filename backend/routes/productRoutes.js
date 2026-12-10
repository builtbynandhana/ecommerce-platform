const express = require("express");
const {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { uploadSingleImage } = require("../middleware/uploadMiddleware");

const router = express.Router();

// Public routes (no login needed)
router.get("/", getProducts);
router.get("/categories", getCategories); // must come before "/:id"
router.get("/:id", getProductById);

// Protected routes: only admin and sales can create, update or delete.
// Whether a sales person owns the product is checked inside the controller.
router.post(
  "/",
  protect,
  authorize("admin", "sales"),
  uploadSingleImage,
  createProduct
);
router.put(
  "/:id",
  protect,
  authorize("admin", "sales"),
  uploadSingleImage,
  updateProduct
);
router.delete("/:id", protect, authorize("admin", "sales"), deleteProduct);

module.exports = router;