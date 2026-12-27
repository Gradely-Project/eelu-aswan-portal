"use client";

import QRCode from "qrcode";

let cachedEmbeddedFontCss: string | null = null;
let cachedLogoDataUrl: string | null = null;

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read blob"));
    reader.readAsDataURL(blob);
  });
}

/**
 * Loads /logo_icon.png once as a base64 data URL so standalone serialized SVGs
 * never lose the official EELU Aswan logo during 300-DPI canvas/PDF export.
 */
export async function getEmbeddedLogoDataUrl(): Promise<string> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  try {
    const res = await fetch("/logo_icon.png", { cache: "force-cache" });
    if (!res.ok) return "/logo_icon.png";
    const blob = await res.blob();
    cachedLogoDataUrl = await blobToDataUrl(blob);
    return cachedLogoDataUrl;
  } catch {
    return "/logo_icon.png";
  }
}

/**
 * Fetches Playfair Display & Outfit Google Font CSS and inlines their woff2 blobs
 * so standalone SVG -> 300-DPI Canvas -> PDF rendering uses the exact same fonts
 * as the live browser preview.
 */
async function getEmbeddedCertificateFontCss(): Promise<string> {
  if (cachedEmbeddedFontCss !== null) return cachedEmbeddedFontCss;
  try {
    const cssUrl =
      "https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,400;1,500;1,600&display=swap";
    const cssRes = await fetch(cssUrl);
    if (!cssRes.ok) {
      cachedEmbeddedFontCss = "";
      return "";
    }
    let cssText = await cssRes.text();
    const urlMatches = Array.from(
      cssText.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)
    );
    const uniqueUrls = Array.from(new Set(urlMatches.map((m) => m[1])));

    await Promise.all(
      uniqueUrls.map(async (fontUrl) => {
        try {
          const fRes = await fetch(fontUrl);
          if (!fRes.ok) return;
          const fBlob = await fRes.blob();
          const dataUrl = await blobToDataUrl(fBlob);
          cssText = cssText.split(fontUrl).join(dataUrl);
        } catch {
          // Non-fatal fallback
        }
      })
    );

    cachedEmbeddedFontCss = cssText;
    return cssText;
  } catch {
    cachedEmbeddedFontCss = "";
    return "";
  }
}

/**
 * Generates a crisp navy-on-white QR code pointing to /verify?code=<certificateNo>.
 */
export async function generateCertificateQrDataUrl(
  certificateNo: string
): Promise<string | null> {
  if (!certificateNo) return null;
  try {
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://eelu-aswan-portal-alpha.vercel.app";
    const verifyUrl = `${origin}/verify?code=${encodeURIComponent(certificateNo)}`;
    return await QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#091D38",
        light: "#FFFFFF",
      },
    });
  } catch {
    return null;
  }
}

/**
 * Renders a MasterCertificateSvg DOM node onto a 300-DPI A4 Landscape canvas
 * (3508 x 2480 px = 297 x 210 mm @ 300 DPI) with embedded fonts and images.
 */
export async function renderCertificateSvgToCanvas(
  svgEl: SVGSVGElement,
  dpiWidth = 3508,
  dpiHeight = 2480
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const [fontCss, logoDataUrl] = await Promise.all([
    getEmbeddedCertificateFontCss(),
    getEmbeddedLogoDataUrl(),
  ]);

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width", String(dpiWidth));
  clone.setAttribute("height", String(dpiHeight));

  // Inline /logo_icon.png references inside cloned SVG
  clone.querySelectorAll("image").forEach((imgNode) => {
    const href = imgNode.getAttribute("href") || imgNode.getAttribute("xlink:href") || "";
    if (href.includes("logo_icon.png") && logoDataUrl.startsWith("data:")) {
      imgNode.setAttribute("href", logoDataUrl);
    }
  });

  if (fontCss) {
    const styleEl = document.createElementNS("http://www.w3.org/2000/svg", "style");
    styleEl.textContent = fontCss;
    clone.insertBefore(styleEl, clone.firstChild);
  }

  const serialized = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([serialized], {
    type: "image/svg+xml;charset=utf-8",
  });
  const blobUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to rasterize certificate SVG"));
      image.src = blobUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = dpiWidth;
    canvas.height = dpiHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, dpiWidth, dpiHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, dpiWidth, dpiHeight);

    return canvas;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

/**
 * Downloads an exact A4 Landscape (297 x 210 mm), 300-DPI, print-ready PDF
 * with zero browser headers, footers, or unwanted margins.
 */
export async function downloadCertificatePdf(
  svgEl: SVGSVGElement,
  filenameBase: string
): Promise<void> {
  const [{ jsPDF }, canvas] = await Promise.all([
    import("jspdf"),
    renderCertificateSvgToCanvas(svgEl, 3508, 2480),
  ]);

  const imgData = canvas.toDataURL("image/jpeg", 0.96);
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // Exact A4 landscape dimensions: 297 x 210 mm edge-to-edge
  pdf.addImage(imgData, "JPEG", 0, 0, 297, 210, undefined, "FAST");
  const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  pdf.save(`${safeName || "EELU_Certificate"}.pdf`);
}

/**
 * Downloads a 300-DPI high-resolution PNG of the certificate.
 */
export async function downloadCertificatePng(
  svgEl: SVGSVGElement,
  filenameBase: string
): Promise<void> {
  const canvas = await renderCertificateSvgToCanvas(svgEl, 3508, 2480);
  const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  const link = document.createElement("a");
  link.download = `${safeName || "EELU_Certificate"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
