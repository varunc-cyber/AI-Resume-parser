import { GeminiService } from './geminiService.js';
// PDF.js loads native canvas and its worker indirectly. Keep both visible
// to serverless tracing and initialize only when a PDF is submitted.
let runtime;
async function loadPdfRuntime() {
  const canvas = await import('@napi-rs/canvas');
  globalThis.DOMMatrix ??= canvas.DOMMatrix;
  globalThis.ImageData ??= canvas.ImageData;
  globalThis.Path2D ??= canvas.Path2D;
  const { PDFParse } = await import('pdf-parse');
  const { getData } = await import('pdf-parse/worker');
  PDFParse.setWorker(getData());
  return PDFParse;
}

export const PDF_EXTRACTION_STATUS = {
  SUCCESS: 'SUCCESS',
  SCANNED_PDF: 'SCANNED_PDF',
  EMPTY_PDF: 'EMPTY_PDF',
  CORRUPTED_PDF: 'CORRUPTED_PDF'
};

const LIGATURE_MAP = {
  '\uFB00': 'ff',
  '\uFB01': 'fi',
  '\uFB02': 'fl',
  '\uFB03': 'ffi',
  '\uFB04': 'ffl',
  '\uFB05': 'ft',
  '\uFB06': 'st'
};

/**
 * Normalizes extracted PDF text: replaces ligatures, invisible characters,
 * and collapses irregular horizontal whitespace while preserving line structure.
 */
export function normalizeExtractedText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return '';
  }

  let text = rawText;

  // Replace common typographic ligatures
  text = text.replace(/[\uFB00-\uFB06]/g, (ch) => LIGATURE_MAP[ch] || ch);

  // Replace non-breaking spaces and zero-width characters
  text = text.replace(/[\u00A0\u2007\u202F]/g, ' ');
  text = text.replace(/[\u200B-\u200D\uFEFF]/g, '');

  // Normalize line endings
  text = text.replace(/\r\n?/g, '\n');

  // Collapse multiple spaces/tabs on each line while keeping line breaks intact
  text = text
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n');

  // Collapse 3+ consecutive blank lines into 2
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

/**
 * Counts meaningful alphanumeric characters in text to distinguish
 * genuine resume content from empty/whitespace-only or scanned pages.
 */
function countAlphanumericChars(text) {
  const matches = text.match(/[\p{L}\p{N}]/gu);
  return matches ? matches.length : 0;
}

/**
 * Extracts and validates text from a PDF Buffer.
 * Never scrapes raw PDF object/metadata streams as a substitute for resume text.
 */
export async function extractResumeTextFromPdf(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return {
      status: PDF_EXTRACTION_STATUS.EMPTY_PDF,
      text: '',
      rawText: '',
      pageCount: 0,
      charCount: 0,
      ocrRequired: false,
      errorMessage: 'The uploaded PDF file is empty.'
    };
  }

  const PDFParse = await (runtime ??= loadPdfRuntime()).catch(() => {
    runtime = undefined;
    throw Object.assign(new Error('PDF processing is unavailable. Please retry shortly.'), {status:503});
  });
  let parsed, parser;
  try {
    parser = new PDFParse({ data: new Uint8Array(buffer), verbosity: 0 });
    parsed = await parser.getText({ pageJoiner: '' });
  } catch (err) {
    const isEncrypted = /password|encrypted/i.test(err.message || '');
    return {
      status: PDF_EXTRACTION_STATUS.CORRUPTED_PDF,
      text: '',
      rawText: '',
      pageCount: 0,
      charCount: 0,
      ocrRequired: false,
      errorMessage: isEncrypted
        ? 'This PDF is password-protected or encrypted. Please upload an unlocked PDF.'
        : 'Unable to parse PDF content. The file may be corrupted or use an unsupported PDF structure.'
    };
  } finally {
    await parser?.destroy();
  }

  const pageCount = parsed?.total || 0;
  const rawText = typeof parsed?.text === 'string' ? parsed.text : '';
  const normalizedText = normalizeExtractedText(rawText);
  const alphaCount = countAlphanumericChars(normalizedText);

  // If pages exist but practically no selectable text was extracted, it is likely a scanned/image PDF
  if (alphaCount < 50) {
    const ocrText = pageCount > 0 ? await GeminiService.transcribePdf(buffer) : '';
    if (ocrText && countAlphanumericChars(ocrText) >= 50) {
      const normalizedOcr = normalizeExtractedText(ocrText);
      return {
        status: PDF_EXTRACTION_STATUS.SUCCESS,
        text: normalizedOcr,
        rawText: ocrText,
        pageCount,
        charCount: normalizedOcr.length,
        ocrRequired: true,
        errorMessage: null
      };
    }

    if (pageCount > 0) {
      return {
        status: PDF_EXTRACTION_STATUS.SCANNED_PDF,
        text: normalizedText,
        rawText,
        pageCount,
        charCount: normalizedText.length,
        ocrRequired: true,
        errorMessage:
          'No selectable text could be extracted from this PDF. It appears to be a scanned or image-based PDF. Please upload a text-based PDF resume.'
      };
    }

    return {
      status: PDF_EXTRACTION_STATUS.EMPTY_PDF,
      text: '',
      rawText,
      pageCount,
      charCount: 0,
      ocrRequired: false,
      errorMessage: 'The uploaded PDF contains no readable text.'
    };
  }

  return {
    status: PDF_EXTRACTION_STATUS.SUCCESS,
    text: normalizedText,
    rawText,
    pageCount,
    charCount: normalizedText.length,
    ocrRequired: false,
    errorMessage: null
  };
}
