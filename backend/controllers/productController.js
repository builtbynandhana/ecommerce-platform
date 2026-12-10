const mongoose = require("mongoose");
const Product = require("../models/Product");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../config/cloudinary");

// Escapes special characters so a search like "a+b" can't break the regex
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Admin can manage any product. Sales can manage only their own.
const canManage = (user, product) => {
  if (user.role === "admin") return true;
  return product.seller.toString() === user._id.toString();
};

// GET /api/products (public)
// Query params: keyword, category, minPrice, maxPrice, seller, page, limit
const getProducts = async (req, res) => {
  try {
    const { keyword, category, minPrice, maxPrice, seller } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);

    const filter = {};

    if (keyword) {
      const regex = new RegExp(escapeRegex(keyword.trim()), "i");
      filter.$or = [{ name: regex }, { description: regex }];
    }

    if (category) {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (seller && mongoose.isValidObjectId(seller)) {
      filter.seller = seller;
    }

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate("seller", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      products,
      page,
      pages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// GET /api/products/categories (public)
// List of distinct categories, for the filter dropdown on the frontend
const getCategories = async (req, res) => {
  try {
    const categories = await Product.distinct("category");
    res.json(categories.sort());
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// GET /api/products/:id (public)
const getProductById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = await Product.findById(req.params.id).populate(
      "seller",
      "name"
    );
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/products (admin, sales)
// Sent as multipart/form-data. The image goes in the "image" field.
const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;

    if (!name || price === undefined || !category) {
      return res
        .status(400)
        .json({ message: "Name, price and category are required" });
    }

    if (isNaN(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ message: "Price must be a valid number" });
    }

    let imageUrl = "";
    let imagePublicId = "";

    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer);
      imageUrl = result.secure_url;
      imagePublicId = result.public_id;
    }

    const product = await Product.create({
      name,
      description,
      price: Number(price),
      category,
      stock: stock !== undefined ? Number(stock) : 0,
      imageUrl,
      imagePublicId,
      seller: req.user._id, // always the logged-in user, never taken from the request body
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// PUT /api/products/:id (admin: any product, sales: own products only)
const updateProduct = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (!canManage(req.user, product)) {
      return res
        .status(403)
        .json({ message: "You can only edit your own products" });
    }

    const { name, description, price, category, stock } = req.body;

    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (category !== undefined) product.category = category;

    if (price !== undefined) {
      if (isNaN(Number(price)) || Number(price) < 0) {
        return res
          .status(400)
          .json({ message: "Price must be a valid number" });
      }
      product.price = Number(price);
    }

    if (stock !== undefined) {
      if (isNaN(Number(stock)) || Number(stock) < 0) {
        return res
          .status(400)
          .json({ message: "Stock must be a valid number" });
      }
      product.stock = Number(stock);
    }

    // New image uploaded: store the new one, then remove the old one
    if (req.file) {
      const oldPublicId = product.imagePublicId;
      const result = await uploadToCloudinary(req.file.buffer);
      product.imageUrl = result.secure_url;
      product.imagePublicId = result.public_id;
      await deleteFromCloudinary(oldPublicId);
    }

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE /api/products/:id (admin: any product, sales: own products only)
const deleteProduct = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (!canManage(req.user, product)) {
      return res
        .status(403)
        .json({ message: "You can only delete your own products" });
    }

    await deleteFromCloudinary(product.imagePublicId);
    await product.deleteOne();

    res.json({ message: "Product deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};