const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  try {
    //**CHECK JWT SECRET
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from environment variables.");

      return res.status(500).json({
        message: "Authentication service is unavailable.",
      });
    }

    //**GET AUTHORIZATION HEADER
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please login to continue.",
      });
    }

    //**EXTRACT TOKEN
    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Authentication token is missing.",
      });
    }

    //**VERIFY TOKEN
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    //**VALIDATE TOKEN PAYLOAD
    if (
      !decoded.id ||
      !["admin", "customer"].includes(String(decoded.role).toLowerCase())
    ) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    //**ATTACH USER DETAILS TO REQUEST
    req.user = {
      id: decoded.id,
      role: String(decoded.role).toLowerCase(),
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Your session has expired. Please login again.",
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    console.error("Authentication Error:", error.message);

    return res.status(500).json({
      message: "Authentication failed. Please try again.",
    });
  }
};

module.exports = authMiddleware;
