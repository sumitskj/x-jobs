const JOB_WORDS =
  /\b(hiring|we(?:'| a)re hiring|job opening|open role|vacanc(?:y|ies)|apply now|recruiting|join (?:our|my) team|looking for (?:a|an)|referral)\b/i;
const ROLE_WORDS =
  /\b(software engineer|frontend|backend|full[ -]?stack|product manager|designer|data scientist|data engineer|devops|sre|intern(?:ship)?|researcher|analyst|developer)\b/i;

function classify(text) {
  const hiringSignal = JOB_WORDS.test(text);
  const role = text.match(ROLE_WORDS)?.[0] || "";
  const remote = /\b(remote|work from home|wfh|hybrid)\b/i.test(text);
  const links = [...text.matchAll(/https?:\/\/[^\s)]+/g)].map((m) => m[0]);
  return {
    hiringSignal,
    role,
    remote,
    applicationLink:
      links.find((link) => !/x\.com|twitter\.com/.test(link)) || "",
  };
}

async function savePost(post) {
  const { jobs = [] } = await chrome.storage.local.get("jobs");
  const duplicate = jobs.some(
    (job) => job.url === post.url && job.text === post.text,
  );
  if (duplicate) return { saved: false, reason: "Already saved" };
  const job = {
    id: crypto.randomUUID(),
    savedAt: new Date().toISOString(),
    ...post,
    ...classify(post.text),
  };
  await chrome.storage.local.set({ jobs: [job, ...jobs] });
  return { saved: true, job };
}

async function captureActiveSelection() {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  if (!tab?.id) return { saved: false, reason: "No active tab" };
  try {
    const post = await chrome.tabs.sendMessage(tab.id, {
      type: "capture-selection",
    });
    if (!post?.text)
      return { saved: false, reason: "Select a post's text first" };
    return savePost(post);
  } catch {
    return { saved: false, reason: "Open X and select a post's text first" };
  }
}

async function sendToActiveTab(message) {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  if (!tab?.id) return { ok: false, reason: "No active tab" };
  try {
    return await chrome.tabs.sendMessage(tab.id, message);
  } catch {
    return { ok: false, reason: "Open your X feed first" };
  }
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "save-selection") await captureActiveSelection();
  if (command === "toggle-auto-collector")
    await sendToActiveTab({ type: "toggle-auto-collector" });
});

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message.type === "capture-active-selection") {
    captureActiveSelection().then(respond);
    return true;
  }
  if (message.type === "delete-job") {
    chrome.storage.local
      .get("jobs")
      .then(({ jobs = [] }) =>
        chrome.storage.local
          .set({ jobs: jobs.filter((job) => job.id !== message.id) })
          .then(() => respond({ ok: true })),
      );
    return true;
  }
  if (
    message.type === "toggle-auto-collector" ||
    message.type === "collector-status"
  ) {
    sendToActiveTab({ type: message.type }).then(respond);
    return true;
  }
  if (message.type === "auto-capture") {
    const classification = classify(message.post?.text || "");
    if (!classification.hiringSignal) {
      respond({ saved: false, reason: "Not a hiring post" });
      return;
    }
    savePost(message.post).then(respond);
    return true;
  }
});
