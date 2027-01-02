document.getElementById("orgLbl").textContent = localStorage.getItem("orgCode");
document.getElementById("backupBtn").onclick = async () => {
  const r = await callBackend({ action: "exportData" });
  if (!r.success) return alert(r.message);
  const esc = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const body = Object.entries(r.tabs).map(([n, rows]) => "<h2>" + n + "</h2><table border=1>" +
    rows.map(x => "<tr>" + x.map(c => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("") + "</table>").join("");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(['<meta charset="UTF-8">' + body], { type: "text/html" }));
  a.download = "hajeri-backup-" + new Date().toISOString().slice(0, 10) + ".html";
  a.click();
};
