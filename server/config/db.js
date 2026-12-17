const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

async function connectDB() {
  let connection;

  try {
    connection = await db.getConnection();

    await connection.ping();
    console.log("The Cozy Stitch MySQL database connected successfully.");

    return true;
  } catch (error) {
    console.error("MySQL connection failed:", {
      message: error.message,
      code: error.code,
      address: error.address,
      port: error.port,
    });
    throw error;
  } finally {
    if (connection) {
      connection.release();
    } 
  }
}

module.exports = {
  db,
  connectDB,
};
