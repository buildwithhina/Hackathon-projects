
"use client";

import { jsPDF } from "jspdf";
import QRCode from "qrcode";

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

    const verificationUrl =
      `${window.location.origin}/certificates/${encodeURIComponent(code)}`;

    const qrCode = await QRCode.toDataURL(verificationUrl, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: "H",
    });

    // Background
    pdf.setFillColor(10, 15, 35);
    pdf.rect(0, 0, width, height, "F");

    // Outer border
    pdf.setDrawColor(139, 92, 246);
    pdf.setLineWidth(1.5);
    pdf.rect(9, 9, width - 18, height - 18);

    // Inner border
    pdf.setDrawColor(91, 120, 220);
    pdf.setLineWidth(0.4);
    pdf.rect(14, 14, width - 28, height - 28);

    // Brand
    pdf.setTextColor(167, 139, 250);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(17);
    pdf.text("EVENTHUB", width / 2, 35, {
      align: "center",
    });

    // Heading
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(29);
    pdf.text("CERTIFICATE", width / 2, 62, {
      align: "center",
    });

    pdf.setTextColor(167, 139, 250);
    pdf.setFontSize(12);
    pdf.text("OF PARTICIPATION", width / 2, 72, {
      align: "center",
    });

    // Recipient
    pdf.setTextColor(190, 195, 215);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12);
    pdf.text(
      "This certificate is proudly presented to",
      width / 2,
      94,
      { align: "center" }
    );

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(25);

    const safeName = pdf.splitTextToSize(name, 220);
    pdf.text(safeName, width / 2, 111, {
      align: "center",
    });

    // Event
    pdf.setTextColor(190, 195, 215);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12);
    pdf.text(
      "For successfully participating in",
      width / 2,
      132,
      { align: "center" }
    );

    pdf.setTextColor(167, 139, 250);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(17);

    const safeEvent = pdf.splitTextToSize(event, 180);
    pdf.text(safeEvent, width / 2, 145, {
      align: "center",
    });

    // QR code
    pdf.addImage(qrCode, "PNG", 244, 145, 25, 25);

    pdf.setTextColor(190, 195, 215);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.text("SCAN TO VERIFY", 256.5, 174, {
      align: "center",
    });

    // Footer
    pdf.setDrawColor(91, 120, 220);
    pdf.line(35, 174, 95, 174);
    pdf.line(180, 174, 235, 174);

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(9);
    pdf.text("EVENTHUB", 65, 181, {
      align: "center",
    });

    pdf.text("CERTIFICATE ID", 207, 181, {
      align: "center",
    });

    pdf.setTextColor(190, 195, 215);
    pdf.setFontSize(8);
    pdf.text(code, 207, 187, {
      align: "center",
    });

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
      className="eh-button"
      onClick={downloadCertificate}
    >
      Download Certificate PDF
    </button>
  );
}
