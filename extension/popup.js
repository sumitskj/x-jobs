const $ = (s) => document.querySelector(s);
const csv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

async function jobs() {
  return (await chrome.storage.local.get("jobs")).jobs || [];
}
async function render() {
  const saved = await jobs();
  $("#count").textContent = `${saved.length} saved`;
  $("#jobs").innerHTML =
    saved
      .map(
        (job) => `<article class="job">
    <button class="remove" data-id="${job.id}" title="Remove">×</button>
    <div>${job.hiringSignal ? '<span class="tag">Hiring signal</span>' : '<span class="tag">Review</span>'} ${job.role ? `<strong>${job.role}</strong>` : ""}</div>
    <div class="meta">${job.remote ? "Remote/hybrid · " : ""}${new Date(job.savedAt).toLocaleDateString()}</div>
    <div class="text">${escapeHtml(job.text)}</div>
    <a href="${job.url}" target="_blank">Open post</a>
  </article>`,
      )
      .join("") || '<p id="status">No saved posts yet.</p>';
  document.querySelectorAll(".remove").forEach(
    (button) =>
      (button.onclick = async () => {
        await chrome.runtime.sendMessage({
          type: "delete-job",
          id: button.dataset.id,
        });
        render();
      }),
  );
}
function escapeHtml(text) {
  const box = document.createElement("div");
  box.textContent = text;
  return box.innerHTML;
}
$("#save").onclick = async () => {
  const result = await chrome.runtime.sendMessage({
    type: "capture-active-selection",
  });
  $("#status").textContent = result.reason || "Saved locally.";
  render();
};
async function updateCollector() {
  const state = await chrome.runtime.sendMessage({ type: "collector-status" });
  const running = Boolean(state?.collecting);
  $("#collect").textContent = running
    ? "Stop auto-collector"
    : "Start auto-collector";
  $("#collect").classList.toggle("running", running);
  if (running)
    $("#status").textContent =
      `Scanning visible posts · ${state.reviewed} reviewed · ${state.saved} saved`;
}
$("#collect").onclick = async () => {
  const state = await chrome.runtime.sendMessage({
    type: "toggle-auto-collector",
  });
  $("#status").textContent = state?.collecting
    ? "Collector started. Keep the X tab open."
    : "Collector stopped.";
  updateCollector();
};
$("#export").onclick = async () => {
  const rows = await jobs();
  const header = [
    "saved_at",
    "role",
    "remote",
    "hiring_signal",
    "post_url",
    "application_url",
    "text",
  ];
  const body = rows.map((job) =>
    [
      job.savedAt,
      job.role,
      job.remote,
      job.hiringSignal,
      job.url,
      job.applicationLink,
      job.text,
    ]
      .map(csv)
      .join(","),
  );
  const href = URL.createObjectURL(
    new Blob([[header.join(","), ...body].join("\n")], { type: "text/csv" }),
  );
  chrome.downloads.download({
    url: href,
    filename: "job-inbox.csv",
    saveAs: true,
  });
};
$("#clear").onclick = async () => {
  if (confirm("Remove all locally saved posts?")) {
    await chrome.storage.local.set({ jobs: [] });
    render();
  }
};
render();
updateCollector();
