"use client";

import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { Download } from "lucide-react";

type Props = {
  name: string;
  event: string;
  code: string;
  issuedAt: string;
};

export function CertificateDownload({
  name,
  event,
  code,
  issuedAt,
}: Props) {
  async function downloadCertificate() {
    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const width = 297;
    const height = 210;

    const verificationUrl = `${window.location.origin}/certificates/${encodeURIComponent(code)}`;

    const qrCode = await QRCode.toDataURL(verificationUrl, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: "H",
    });

    // Swiss Minimal Archival White Palette
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, width, height, "F");

    // Outer Swiss Black rule
    pdf.setDrawColor(10, 10, 10);
    pdf.setLineWidth(1.5);
    pdf.rect(9, 9, width - 18, height - 18);

    // Inner Swiss Red accent rule
    pdf.setDrawColor(225, 6, 0);
    pdf.setLineWidth(0.6);
    pdf.rect(14, 14, width - 28, height - 28);

    // Brand
    pdf.setTextColor(225, 6, 0);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text("EVENTHUB", width / 2, 35, { align: "center" });

    // Heading
    pdf.setTextColor(10, 10, 10);
    pdf.setFontSize(34);
    pdf.text("CERTIFICATE", width / 2, 62, { align: "center" });

    pdf.setTextColor(92, 92, 88);
    pdf.setFontSize(11);
    pdf.text("OF PARTICIPATION", width / 2, 72, { align: "center" });

    // Recipient
    pdf.setTextColor(92, 92, 88);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12);
    pdf.text("This certificate is proudly presented to", width / 2, 94, {
      align: "center",
    });

    pdf.setTextColor(10, 10, 10);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(28);
    const safeName = pdf.splitTextToSize(name, 220);
    pdf.text(safeName, width / 2, 112, { align: "center" });

    // Event
    pdf.setTextColor(92, 92, 88);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12);
    pdf.text("For successfully participating in", width / 2, 132, {
      align: "center",
    });

    pdf.setTextColor(225, 6, 0);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    const safeEvent = pdf.splitTextToSize(event, 180);
    pdf.text(safeEvent, width / 2, 145, { align: "center" });

    // QR code
    pdf.addImage(qrCode, "PNG", 244, 145, 25, 25);
    pdf.setTextColor(92, 92, 88);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.text("SCAN TO VERIFY", 256.5, 174, { align: "center" });

    // Footer lines
    pdf.setDrawColor(10, 10, 10);
    pdf.line(35, 174, 95, 174);
    pdf.line(180, 174, 235, 174);

    pdf.setTextColor(10, 10, 10);
    pdf.setFontSize(9);
    pdf.text("EVENTHUB", 65, 181, { align: "center" });
    pdf.text("CERTIFICATE ID", 207, 181, { align: "center" });

    pdf.setTextColor(92, 92, 88);
    pdf.setFontSize(8);
    pdf.text(code, 207, 187, { align: "center" });

    pdf.setFontSize(9);
    pdf.text(
      `Issued: ${new Date(issuedAt).toLocaleDateString("en-IN")}`,
      width / 2,
      197,
      { align: "center" }
    );

    pdf.save(`EventHub-Certificate-${code}.pdf`);
  }

  return (
    <button
      type="button"
      onClick={downloadCertificate}
      className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-accent-hover"
    >
      <Download className="h-4 w-4" />
      Download Certificate PDF
    </button>
  );
}
