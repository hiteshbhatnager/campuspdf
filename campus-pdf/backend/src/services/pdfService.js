const { PDFDocument, rgb, degrees, StandardFonts } = require('pdf-lib');

/**
 * Inspects a PDF buffer to verify structural integrity and extract page count,
 * and generates a watermarked single-page preview PDF that never exposes the full file.
 */
const inspectAndCreatePreview = async (pdfBuffer) => {
  const sourceDoc = await PDFDocument.load(pdfBuffer, {
    ignoreEncryption: false,
  });

  const pageCount = sourceDoc.getPageCount();
  if (pageCount < 1) {
    throw Object.assign(new Error('PDF must contain at least 1 page'), { statusCode: 400 });
  }

  const previewDoc = await PDFDocument.create();
  const [firstPage] = await previewDoc.copyPages(sourceDoc, [0]);
  previewDoc.addPage(firstPage);

  const font = await previewDoc.embedFont(StandardFonts.HelveticaBold);
  const page = previewDoc.getPage(0);
  const { width, height } = page.getSize();

  page.drawText('CAMPUSPDF PREVIEW - PURCHASE FOR FULL ACCESS', {
    x: Math.max(24, width * 0.1),
    y: height * 0.45,
    size: Math.min(26, Math.max(14, width / 26)),
    font,
    color: rgb(0.25, 0.25, 0.7),
    opacity: 0.28,
    rotate: degrees(32),
  });

  const previewBytes = await previewDoc.save();
  return {
    pageCount,
    previewBuffer: Buffer.from(previewBytes),
  };
};

module.exports = { inspectAndCreatePreview };

