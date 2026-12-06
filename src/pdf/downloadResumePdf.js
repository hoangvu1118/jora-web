import { createElement } from "react";

// Builds the PDF in the browser and saves it as a file.
// The PDF library is big, so it is loaded only when someone presses Download
// (import() here), not when the app starts.
export async function downloadResumePdf(content, fileName) {
  const { pdf } = await import("@react-pdf/renderer");
  const { default: ResumePdf } = await import("./ResumePdf");

  const blob = await pdf(createElement(ResumePdf, { content: content })).toBlob();
  saveBlob(blob, fileName);
}

// The usual browser trick to save a file: a temporary link with `download`, clicked once.
function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the file's address is freed.
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

// "Emily Carter - Stripe.pdf". Characters that some systems don't allow in file names are removed.
export function pdfFileName(personName, companyName) {
  const parts = [];
  if (personName) {
    parts.push(personName);
  }
  if (companyName) {
    parts.push(companyName);
  }
  if (parts.length === 0) {
    parts.push("CV");
  }
  const name = parts.join(" - ");
  return name.replace(/[\\/:*?"<>|]/g, "") + ".pdf";
}
