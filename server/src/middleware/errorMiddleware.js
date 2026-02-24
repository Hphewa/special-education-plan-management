// src/middleware/errorMiddleware.js
// Centralized error handling middleware for Express

/**
 * 404 Handler
 * Runs when no route matches the request.
 * Example: GET /api/unknown-route
 */
export const notFound = (req, res, next) => {
  res.status(404);

  // FIX: Must use template literal with backticks
  // This creates a readable error message and forwards it to errorHandler
  const error = new Error(`Not Found - ${req.originalUrl}`);
  next(error);
};

/**
 * Global Error Handler
 * Catches errors thrown in routes/controllers/middlewares
 * and returns a consistent JSON response.
 */
export const errorHandler = (err, req, res, next) => {
  /**
   *  CHANGE (important):
   * If statusCode is still 200, it means error happened but status wasn't set,
   * so we safely change it to 500.
   */
  const statusCode =
    res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  res.status(statusCode).json({
    // CHANGE you requested: add success flag for frontend consistency
    success: false,

    message: err.message || "Server error",

    /**
     * In production we hide stack trace for security
     * In development we show it for debugging
     */
    stack: process.env.NODE_ENV === "production" ? "🥷" : err.stack,
  });
};
