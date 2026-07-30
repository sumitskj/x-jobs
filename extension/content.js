function postUrlFromSelection(selection) {
  let node = selection.anchorNode;
  if (node?.nodeType === Node.TEXT_NODE) node = node.parentElement;
  const article = node?.closest?.('article');
  const link = article?.querySelector('a[href*="/status/"]');
  return link ? new URL(link.getAttribute("href"), location.origin).href : location.href;
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message.type === "capture-selection") {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    respond(text ? { text, url: postUrlFromSelection(selection) } : null);
    return;
  }
  if (message.type === "toggle-auto-collector") {
    collecting ? stopCollector() : startCollector();
    respond({ ok: true, collecting });
    return;
  }
  if (message.type === "collector-status") respond({ collecting, reviewed, saved });
});

let collecting = false;
let timer = null;
let reviewed = 0;
let saved = 0;
const seen = new Set();

function postFromArticle(article) {
  const link = article.querySelector('a[href*="/status/"]');
  const url = link ? new URL(link.getAttribute("href"), location.origin).href : "";
  const textNode = article.querySelector('[data-testid="tweetText"]');
  const text = (textNode?.innerText || article.innerText || "").trim();
  return url && text ? { url, text } : null;
}

async function inspectVisiblePosts() {
  const articles = [...document.querySelectorAll('article')];
  for (const article of articles) {
    const post = postFromArticle(article);
    if (!post || seen.has(post.url)) continue;
    seen.add(post.url);
    reviewed += 1;
    try {
      const result = await chrome.runtime.sendMessage({ type: "auto-capture", post });
      if (result?.saved) saved += 1;
    } catch { /* Stop quietly if the extension is reloaded. */ }
  }
}

async function collectStep() {
  if (!collecting) return;
  await inspectVisiblePosts();
  window.scrollBy({ top: Math.max(500, Math.floor(window.innerHeight * 0.8)), behavior: "smooth" });
  timer = window.setTimeout(collectStep, 2600);
}

function startCollector() {
  if (collecting) return;
  collecting = true;
  collectStep();
}

function stopCollector() {
  collecting = false;
  if (timer) window.clearTimeout(timer);
  timer = null;
}

