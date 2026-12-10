const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

// Loads the user's cart with product details and works out the totals.
// Items whose product has since been deleted are left out.
const buildCartResponse = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    select: "name price imageUrl category stock seller",
  });

  const items = (cart ? cart.items : [])
    .filter((item) => item.product)
    .map((item) => ({
      product: item.product,
      quantity: item.quantity,
      subtotal: item.product.price * item.quantity,
    }));

  return {
    items,
    totalItems: items.reduce((sum, item) => sum + item.quantity, 0), // for the cart icon badge
    totalAmount: items.reduce((sum, item) => sum + item.subtotal, 0),
  };
};

const parseQuantity = (value, fallback) => {
  if (value === undefined) return fallback;
  const quantity = Number(value);
  return Number.isInteger(quantity) && quantity >= 1 ? quantity : null;
};

// GET /api/cart
const getCart = async (req, res) => {
  try {
    res.json(await buildCartResponse(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/cart   body: { productId, quantity }
// Adds a product. If it is already in the cart, the quantity is increased.
const addToCart = async (req, res) => {
  try {
    const { productId } = req.body;
    const quantity = parseQuantity(req.body.quantity, 1);

    if (!productId || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: "A valid productId is required" });
    }
    if (quantity === null) {
      return res
        .status(400)
        .json({ message: "Quantity must be a whole number of 1 or more" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existing = cart.items.find(
      (item) => item.product.toString() === productId
    );
    const newQuantity = (existing ? existing.quantity : 0) + quantity;

    if (newQuantity > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} in stock for "${product.name}"`,
      });
    }

    if (existing) {
      existing.quantity = newQuantity;
    } else {
      cart.items.push({ product: productId, quantity });
    }

    await cart.save();
    res.status(201).json(await buildCartResponse(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// PUT /api/cart/:productId   body: { quantity }
// Sets the quantity to an exact number
const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const quantity = parseQuantity(req.body.quantity, null);

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(404).json({ message: "Product not found" });
    }
    if (quantity === null) {
      return res
        .status(400)
        .json({ message: "Quantity must be a whole number of 1 or more" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    if (quantity > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} in stock for "${product.name}"`,
      });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    const item =
      cart && cart.items.find((i) => i.product.toString() === productId);

    if (!item) {
      return res.status(404).json({ message: "Item is not in your cart" });
    }

    item.quantity = quantity;
    await cart.save();

    res.json(await buildCartResponse(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE /api/cart/:productId
const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(404).json({ message: "Product not found" });
    }

    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { items: { product: productId } } }
    );

    res.json(await buildCartResponse(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE /api/cart
// Empties the cart (also used after a successful payment)
const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    res.json(await buildCartResponse(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  buildCartResponse,
};