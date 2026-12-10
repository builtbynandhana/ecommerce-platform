const multer = require("multer");

// Keep the file in memory only. It goes to Cloudinary, never to our disk.
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// Wrapper so upload errors return a clean 400 instead of crashing.
// The form field name for the image must be "image".
const uploadSingleImage = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({ message: error.message });
    }
    next();
  });
};

module.exports = { uploadSingleImage };