/** SVG placeholders as data URLs — work in <img> and PDF (via canvas → JPEG). */
export function createPlaceholderImageDataUrl(label, bg = '#1a6b8a') {
  const safe = String(label).replace(/[<>&]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
    <rect fill="${bg}" width="480" height="320"/>
    <text x="240" y="155" text-anchor="middle" fill="white" font-family="system-ui,sans-serif" font-size="20" font-weight="600">${safe}</text>
    <text x="240" y="190" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-family="system-ui,sans-serif" font-size="12">Medoho report attachment</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Default gallery when a report has no images (legacy data). */
export function getDefaultReportImages(reportId) {
  return [
    createPlaceholderImageDataUrl(`Scan A · ${reportId}`, '#1a6b8a'),
    createPlaceholderImageDataUrl(`Scan B · ${reportId}`, '#2ab5b5'),
  ];
}

export function normalizeReportImages(report) {
  if (report?.images && Array.isArray(report.images) && report.images.length > 0) {
    const normalized = report.images
      .map((item) => {
        if (!item) return '';
        if (typeof item === 'string') return item.trim();
        if (typeof item === 'object') {
          return String(
            item.preview ||
            item.src ||
            item.url ||
            item.dataUrl ||
            item.fileUrl ||
            ''
          ).trim();
        }
        return '';
      })
      .filter(Boolean);

    if (normalized.length > 0) {
      return normalized;
    }
  }

  const singlePreview = String(
    report?.preview ||
    report?.previewUrl ||
    report?.fileUrl ||
    report?.url ||
    ''
  ).trim();
  if (singlePreview) {
    return [singlePreview];
  }

  return getDefaultReportImages(report?.id || 'UNKNOWN');
}

/**
 * Convert any image URL/data URL to JPEG data URL for jsPDF.
 */
export function imageSrcToJpegDataUrl(src, maxWidth = 1600) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const ratio = img.naturalWidth / img.naturalHeight;
        let w = Math.min(maxWidth, img.naturalWidth);
        let h = Math.round(w / ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const data = canvas.toDataURL('image/jpeg', 0.88);
        resolve(data);
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}
