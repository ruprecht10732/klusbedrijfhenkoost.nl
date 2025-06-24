require("dotenv").config();

const express = require("express");
const compression = require("compression");
const path = require("path");
const fs = require("fs");
const winston = require("winston");
const { initEmailTemplates } = require("./services/emailService");
const { registerMiddleware } = require('./config/middleware');
const createHandlebarsEngine = require('./config/handlebars');
const mainRouter = require('./routes');

const app = express();
app.use(compression());
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} [${level}]: ${message}`;
    })
  ),
  transports: [new winston.transports.Console()],
});

// Initialize Email Templates
initEmailTemplates();

// Load manifest for production assets
let manifest = {};
if (isProduction) {
  try {
    const manifestPath = path.resolve(__dirname, "dist", "manifest.json");
    if (fs.existsSync(manifestPath)) {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } else {
      logger.warn("manifest.json not found in dist/. Build might be incomplete.");
    }
  } catch (err) {
    logger.error("Failed to read or parse manifest.json:", err);
  }
}
app.locals.manifest = manifest;

// Setup View Engine
const handlebars = createHandlebarsEngine(app);
app.engine("handlebars", handlebars.engine);
app.set("view engine", "handlebars");
app.set("views", "./views");

// Register all middleware
registerMiddleware(app);

// Register main router
app.use('/', mainRouter);

// Final catch-all error handler
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });

  if (res.headersSent) {
    return next(err);
  }

  if (isProduction) {
    res.status(500).send("Something went wrong!");
  } else {
    res.status(500).send(err.stack);
  }
});

// Start the server
let server;
if (require.main === module) {
  server = app.listen(PORT, () => {
    logger.info(`Server listening on port ${PORT}`);
  });

  // Keep the process alive
  process.stdin.resume();

  // Handle graceful shutdown
  const gracefulShutdown = (signal) => {
    logger.info(`${signal} received. Shutting down gracefully.`);
    server.close(() => {
      logger.info('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

module.exports = { app, server };
