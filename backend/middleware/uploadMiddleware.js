import multer from 'multer';

const ALLOWED_PDF_MIMES = new Set([
  'application/pdf',
  'application/x-pdf',
  'application/acrobat',
  'applications/vnd.pdf',
  'text/pdf',
  'text/x-pdf'
]);

// Memory storage keeps file buffer in RAM for direct parsing
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const hasPdfExtension = Boolean(
    file.originalname && file.originalname.toLowerCase().trim().endsWith('.pdf')
  );
  const hasPdfMime = Boolean(
    file.mimetype && ALLOWED_PDF_MIMES.has(file.mimetype.toLowerCase())
  );

  if (hasPdfExtension && hasPdfMime) {
    return cb(null, true);
  }

  const err = new Error('Invalid file type. Only valid PDF documents (.pdf) are supported.');
  err.status = 400;
  return cb(err, false);
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max
    files: 1
  },
  fileFilter
});

/**
 * Validates that the uploaded file buffer actually contains a %PDF- magic header.
 */
export function validatePdfMagicBytes(req, res, next) {
  if (!req.file) {
    return next();
  }

  const buffer = req.file.buffer;
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return res.status(400).json({
      success: false,
      error: 'Uploaded PDF file is empty or unreadable.'
    });
  }

  // Standard PDFs start with %PDF-, allow up to 1024 bytes offset for leading whitespace/BOM
  const headerSlice = buffer.subarray(0, 1024);
  const hasPdfHeader = headerSlice.includes(Buffer.from('%PDF-'));

  if (!hasPdfHeader) {
    return res.status(400).json({
      success: false,
      error: 'Invalid PDF file signature. The uploaded file does not appear to be a genuine PDF document.'
    });
  }

  return next();
}
