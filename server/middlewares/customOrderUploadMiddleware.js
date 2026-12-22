const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

//*CREATE CUSTOM ORDER UPLOAD DIRECTORY
const uploadDirectory = path.join(__dirname, "..", "uploads", "custom-orders");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

//*FILE STORAGE CONFIGURATION
const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const uniqueName = `${Date.now()}-${crypto
      .randomBytes(8)
      .toString("hex")}${extension}`;

    callback(null, uniqueName);
  },
});

//*ALLOWED IMAGE TYPES
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const fileFilter = (req, file, callback) => {
  if (allowedTypes.includes(file.mimetype)) {
    return callback(null, true);
  }

  callback(new Error("Only JPG, JPEG, PNG and WEBP images are allowed."));
};

//*MULTER CONFIGURATION
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

//*UPLOAD ERROR HANDLING
const uploadCustomOrderImage = (req, res, next) => {
  upload.single("reference_image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      return res.status(400).json({
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Reference image must not exceed 5 MB."
            : error.message,
      });
    }

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    next();
  });
};

module.exports = uploadCustomOrderImage;
