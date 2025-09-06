require("dotenv").config();
const express = require("express");
const http = require("http");
const path = require("path");
const cookieParser = require("cookie-parser");
const logger = require("morgan");
const cors = require("cors");
const compression = require("compression");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const createError = require("http-errors");
const { db } = require("./db/connect");
const fileDelete = require("./middleware/utils/fileDelate");
const indexRouter = require("./routes/index");

const app = express();

/** ================= EXPRESS MIDDLEWARE ================= */
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.removeHeader("Server");
  next();
});

app.use(helmet());
app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOK_KEY));
app.use(express.static(path.join(__dirname, "public")));
app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    credentials: true,
  })
);
app.use(
  compression({
    threshold: 600,
    level: 5,
  })
);
// app.use(
//   rateLimit({
//     windowMs: 60 * 1000,
//     limit: 50,
//     message: "your limit end, please try again 1 minute",
//   })
// );

app.use(
  "/productimg",
  express.static(path.join(__dirname, "media", "product", "images"), {
    setHeaders: (res) => {
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);
app.use("/images", express.static(path.join(__dirname, "media", "home", "images"), {
  setHeaders: (res) => {
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
  },
}));
app.use("/videos", express.static(path.join(__dirname, "media", "home", "videos"), {
  setHeaders: (res) => {
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
  },
}));
app.use("/productvideo", express.static(path.join(__dirname, "media", "product", "videos"), {
  setHeaders: (res) => {
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
  },
}));
app.use("/", indexRouter);

/** ================= ERROR HANDLER ================= */
app.use(function (req, res, next) {
  next(createError(404));
});

app.use(function (err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (req.originalUrl.includes("product")) {
      if (Array.isArray(req.body?.files) && req.body.files.length > 0) {
        fileDelete(req.body.files);
      }

      if (req.body.variant.length) {
        const variantFiles = req.body.variant.map(item => item.file);
        if (variantFiles.length > 0) fileDelete(variantFiles);
      }
    }
  }

  res.locals.message = err.message;
  res.locals.error = req.app.get("env") === "development" ? err : {};
  res.status(err.status || 500);
  return res.json({ error: err?.message ?? err });
});

/** ================= HTTP SERVER ================= */
const port = normalizePort(process.env.PORT || "4000");
app.set("port", port);

const server = http.createServer(app);

server.listen(port, () => console.log(`Server running on port ${port}`));
server.on("error", onError);

function normalizePort(val) {
  const port = parseInt(val, 10);
  if (isNaN(port)) return val;
  if (port >= 0) return port;
  return false;
}

function onError(error) {
  if (error.syscall !== "listen") throw error;
  const bind = typeof port === "string" ? "Pipe " + port : "Port " + port;
  switch (error.code) {
    case "EACCES":
      console.error(bind + " requires elevated privileges");
      process.exit(1);
      break;
    case "EADDRINUSE":
      console.error(bind + " is already in use");
      process.exit(1);
      break;
    default:
      throw error;
  }
}

module.exports = app;
