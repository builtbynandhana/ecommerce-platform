const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: 0,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    imageUrl: {
      type: String, // only the Cloudinary URL is stored, never the file itself
      default: "",
    },
    imagePublicId: {
      type: String, // Cloudinary's ID for the image, so we can delete it later
      default: "",
    },
    stock: {
      type: Number,
      default: 0,
      min: 0,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // the owner of the product (Admin or Sales Person)
    },
  },
  { timestamps: true }
);

// Text index so keyword search works on name and description
productSchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);