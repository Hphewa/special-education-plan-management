import api from "../../lib/api.js";

export async function fetchIEPProgressSummary(iepId) {
  const response = await api.get(`/iep-progress/${iepId}/summary`);
  return response.data.data;
}

export async function downloadIEPProgressReport(iepId) {
  const response = await api.get(`/iep-progress/${iepId}/report.pdf`, {
    responseType: "blob",
  });

  const blob = new Blob([response.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `iep-progress-${iepId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
