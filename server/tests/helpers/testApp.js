// tests/helpers/testApp.js
import express from "express";
import studentRoutes from "../../src/routes/studentRoutes.js";
import paymentRoutes from "../../src/routes/paymentRoutes.js";

export const createTestApp = () => {
  const app = express();

  app.use(express.json());

  app.use("/api/students", studentRoutes);
  app.use("/api/payments", paymentRoutes);

  // simple test error handler
  app.use((err, req, res, next) => {
    const statusCode =
      res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

    res.status(statusCode).json({
      message: err.message,
    });
  });

  return app;
};