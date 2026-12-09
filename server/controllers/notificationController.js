const { db } = require("../config/db");

//*==========================================
//*CREATE NOTIFICATION
//*==========================================

const createNotification = async ({
  userId,
  type,
  title,
  message,
  link = null,
  io = null,
}) => {
  try {
    const [result] = await db.execute(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, type, title, message, link],
    );

    //*Fetch the saved notification
    const [rows] = await db.execute(
      `SELECT * FROM notifications WHERE id = ?`,
      [result.insertId],
    );

    const notification = rows[0];

    //*Debug information
    console.log("NOTIFICATION DEBUG:", {
      userId,
      hasIO: !!io,
      notificationId: notification?.id,
    });

    //*Send real-time notification to the recipient
    if (io && notification) {
      const room = `user:${userId}`;

      console.log("EMITTING NOTIFICATION TO ROOM:", room);

      io.to(room).emit("new_notification", notification);
    } else {
      console.log(
        "REAL-TIME NOTIFICATION NOT SENT:",
        !io ? "Socket.IO instance missing" : "Notification missing",
      );
    }

    return notification;
  } catch (error) {
    console.error("Create Notification Error:", error.message);
    throw error;
  }
};

//*==========================================
//*NOTIFY ALL ADMINS
//*==========================================

const notifyAdmins = async ({
  type,
  title,
  message,
  link = "/admin",
  io = null,
}) => {
  try {
    const [admins] = await db.execute(
      "SELECT id FROM users WHERE role = 'admin'",
    );

    console.log("ADMIN USERS FOUND:", admins);
    console.log("ADMIN NOTIFICATION IO AVAILABLE:", !!io);

    if (admins.length === 0) {
      console.log("No admin users found for notification.");
      return;
    }

    for (const admin of admins) {
      console.log("SENDING NOTIFICATION TO ADMIN:", admin.id);

      await createNotification({
        userId: admin.id,
        type,
        title,
        message,
        link,
        io,
      });
    }
  } catch (error) {
    console.error("Notify Admins Error:", error.message);
    throw error;
  }
};

//*==========================================
//*GET NOTIFICATIONS
//*==========================================

const getNotifications = async (req, res) => {
  try {
    const [notifications] = await db.execute(
      `SELECT * FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.id],
    );

    return res.status(200).json(notifications);
  } catch (error) {
    console.error("Get Notifications Error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch notifications.",
    });
  }
};

//*==========================================
//*MARK NOTIFICATION AS READ
//*==========================================

const markNotificationRead = async (req, res) => {
  try {
    const [result] = await db.execute(
      `UPDATE notifications SET is_read = 1
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Mark Notification Read Error:", error.message);

    return res.status(500).json({
      message: "Unable to update notification.",
    });
  }
};

//*==========================================
//*MARK ALL NOTIFICATIONS AS READ
//*==========================================

const markAllNotificationsRead = async (req, res) => {
  try {
    await db.execute(
      `UPDATE notifications SET is_read = 1
       WHERE user_id = ? AND is_read = 0`,
      [req.user.id],
    );

    return res.status(200).json({
      message: "All notifications marked as read.",
    });
  } catch (error) {
    console.error("Mark All Notifications Read Error:", error.message);

    return res.status(500).json({
      message: "Unable to update notifications.",
    });
  }
};

//*==========================================
//*EXPORTS
//*==========================================
 
module.exports = {
  createNotification,
  notifyAdmins,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
