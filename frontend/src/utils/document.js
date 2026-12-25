import { Unzip, UnzipInflate } from 'fflate';

function wordText(bytes) {
  const chunks = [];
  let length = 0, complete = false;
  const zip = new Unzip(entry => {
    if (entry.name !== 'word/document.xml') return;
    entry.ondata = (error, chunk, final) => {
      if (error) throw error;
      length += chunk.length;
      if (length > 4 * 1024 * 1024) throw new Error('Document body too large');
      chunks.push(chunk);
      complete = final;
    };
    entry.start();
  });
  zip.register(UnzipInflate);
  for (let i = 0; i < bytes.length && !complete; i += 4096) {
    zip.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
  }
  if (!complete) throw new Error('Missing document');
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  const xml = new TextDecoder('utf-8', { fatal: true }).decode(body);
  if (/<!DOCTYPE/i.test(xml)) throw new Error('Unsupported document');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.documentElement.localName !== 'document') throw new Error('Invalid document');
  const ns = doc.documentElement.namespaceURI;
  return Array.from(doc.getElementsByTagNameNS(ns, 'p'), p =>
    Array.from(p.getElementsByTagNameNS(ns, 't'), t => t.textContent).join('')
  ).join('\n');
}

export async function readDocument(file) {
  let text;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    text = (/\.txt$/i.test(file.name)
      ? new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      : wordText(bytes)).trim();
  } catch {
    throw new Error('Cannot read this file. Try an unlocked DOCX or a UTF-8 text file.');
  }
  if (!text || text.includes('\0') || text.length > 80000)
    throw new Error('Choose a readable resume with up to 80,000 characters.');
  return text;
}
