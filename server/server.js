const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

require("dotenv").config();

const { connectDB } = require("./config/db");
const app = express();
const path = require("path");

//*SERVE UPLOADED PRODUCT IMAGES
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

//* CORS CONFIGURATION
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};

app.use(cors(corsOptions));

//* HTTP SERVER
const server = http.createServer(app);

//* SOCKET.IO CONFIGURATION
const io = new Server(server, {
  cors: corsOptions,
});

//* Make Socket.IO available inside Express routes
app.set("io", io);

//* SOCKET AUTHENTICATION
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication token missing"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.data.user = decoded;

    next();
  } catch (error) {
    console.error("Socket authentication error:", error.message);
    next(new Error("Socket authentication failed"));
  }
});

//* SOCKET CONNECTION
io.on("connection", (socket) => {
  console.log("A client connected:", socket.id);

  const userId = socket.data.user?.id || socket.data.user?.userId;

  if (!userId) {
    console.error("Socket user ID missing:", socket.data.user);
    socket.disconnect(true);
    return;
  }

  const room = `user:${userId}`;

  socket.join(room);

  console.log("SOCKET USER ID:", userId);
  console.log("SOCKET JOINED ROOM:", room);

  socket.on("disconnect", () => {
    console.log("A client disconnected:", socket.id);
  });
});

//* ROUTES
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const authRoutes = require("./routes/authRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const paymentWebhookRoutes = require("./routes/paymentWebhookRoutes");
const newsletterRoutes = require("./routes/newsletterRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const customOrderRoutes = require("./routes/customOrderRoutes");


//*Webhook must come BEFORE express.json()
app.use("/api/payments/webhook", paymentWebhookRoutes);

//*NORMAL REQUEST PARSING
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

//*API ROUTES
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/custom-orders", customOrderRoutes);

//*HOME ROUTE
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to The Cozy Stitch API",
    status: "Backend is running",
    environment: process.env.NODE_ENV || "development",
  });
});

//*404 HANDLER
app.use((req, res) => {
  res.status(404).json({
    message: "API endpoint not found",
  });
});

//*ERROR HANDLER
app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  res.status(500).json({
    message: "Something went wrong on the server",
  });
});

//*START SERVER
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, () => {
      console.log(`The Cozy Stitch API running on port ${PORT}`);
      console.log("Socket.IO is ready");
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

startServer();
