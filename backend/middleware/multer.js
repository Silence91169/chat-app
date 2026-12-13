import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(currentDirectory, "../uploads");
const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;
const allowedExtensions = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${allowedExtensions.get(file.mimetype)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_AVATAR_SIZE_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!allowedExtensions.has(file.mimetype)) {
      return cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname));
    }

    return cb(null, true);
  },
});

export default upload;
