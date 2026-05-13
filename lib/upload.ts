import multer from "multer";
import path from "path";
import crypto from "crypto";
import { MEDIA_DIR } from "./config";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, MEDIA_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`);
  },
});

export default multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });
