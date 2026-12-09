const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");

const {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require("../controllers/notificationController");

//**Get logged-in user's notifications
router.get("/", authMiddleware, getNotifications);

//**Mark all notifications as read
router.patch("/read-all", authMiddleware, markAllNotificationsRead);

//**Mark one notification as read
router.patch("/:id/read", authMiddleware, markNotificationRead);

module.exports = router;
