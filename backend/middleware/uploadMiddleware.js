import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = path.resolve("uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const imageFilter = (_req, file, cb) => {
  if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) return cb(null, true);
  cb(Object.assign(new Error("Only JPG, PNG and WEBP images are allowed."), { statusCode: 400 }));
};

const docTypes = [
  "application/pdf", "image/jpeg", "image/png", "image/webp",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain"
];
const docFilter = (_req, file, cb) => {
  if (docTypes.includes(file.mimetype)) return cb(null, true);
  cb(Object.assign(new Error("Allowed files: PDF, Word, PowerPoint, text and images."), { statusCode: 400 }));
};

// Profile photo: field name "photo", max 2MB
export const uploadPhoto = multer({ storage, fileFilter: imageFilter, limits: { fileSize: 2 * 1024 * 1024 } }).single("photo");
// Homework / notes / submissions: field name "file", max 10MB
export const uploadDocument = multer({ storage, fileFilter: docFilter, limits: { fileSize: 10 * 1024 * 1024 } }).single("file");
