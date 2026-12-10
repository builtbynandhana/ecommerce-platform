const mongoose = require("mongoose");
const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");

// GET /api/wishlist
// Returns the logged-in user's wishlist with full product details
const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: "products",
      populate: { path: "seller", select: "name" },
    });

    res.json({ products: wishlist ? wishlist.products : [] });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/wishlist/:productId
// Adds a product to the wishlist (adding the same product twice does nothing)
const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // $addToSet skips the product if it is already in the list.
    // upsert creates the wishlist document the first time.
    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: productId } },
      { upsert: true, new: true }
    );

    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: "products",
      populate: { path: "seller", select: "name" },
    });

    res.status(201).json({ products: wishlist.products });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE /api/wishlist/:productId
// Removes a product from the wishlist
const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(404).json({ message: "Product not found" });
    }

    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { products: productId } }
    );

    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: "products",
      populate: { path: "seller", select: "name" },
    });

    res.json({ products: wishlist ? wishlist.products : [] });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };