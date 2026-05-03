const DEFAULT_OPTIONS = {
  copyMode: "markdown",
  titleTemplate: "{cleanTitle}",
  textTemplate: "[{title}]({url})",
  htmlTemplate: "<a href=\"{url}\">{title}</a>",
  stripPatterns: [
    "\\s+-\\s+YouTube$",
    "\\s+·\\s+GitHub$",
    "\\s+\\|\\s+GitHub$",
    "\\s+-\\s+GitHub$"
  ]
};

chrome.action.onClicked.addListener(async (tab) => {
  await copyFromTab(tab);
});

async function copyFromTab(tab) {
  if (!tab?.id || !tab.url) {
    return;
  }

  const options = await getOptions();

  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: copyCleanLinkInPage,
      args: [
        {
          rawTitle: tab.title || "",
          url: tab.url,
          options
        }
      ]
    });

    if (result?.result?.ok) {
      flashBadge(tab.id, "OK", "#178a52");
    } else {
      flashBadge(tab.id, "ERR", "#b3261e");
    }
  } catch (error) {
    console.error(error);
    flashBadge(tab.id, "ERR", "#b3261e");
  }
}

async function getOptions() {
  const stored = await chrome.storage.sync.get(DEFAULT_OPTIONS);
  return {
    ...DEFAULT_OPTIONS,
    ...stored,
    stripPatterns: Array.isArray(stored.stripPatterns)
      ? stored.stripPatterns
      : DEFAULT_OPTIONS.stripPatterns
  };
}

function flashBadge(tabId, text, color) {
  chrome.action.setBadgeBackgroundColor({ tabId, color });
  chrome.action.setBadgeText({ tabId, text });
  setTimeout(() => {
    chrome.action.setBadgeText({ tabId, text: "" });
  }, 900);
}

async function copyCleanLinkInPage(payload) {
  const { rawTitle, url, options } = payload;
  const selection = String(window.getSelection?.() || "").trim();
  const domain = getDomain(url);
  const cleanTitle = cleanPageTitle(rawTitle, options.stripPatterns);
  const title = applyTemplate(options.titleTemplate || "{cleanTitle}", {
    rawTitle,
    cleanTitle,
    title: cleanTitle,
    url,
    domain,
    selection
  }).trim() || cleanTitle || url;

  const textVars = { rawTitle, cleanTitle, title, url, domain, selection };
  const htmlVars = {
    rawTitle: escapeHtml(rawTitle),
    cleanTitle: escapeHtml(cleanTitle),
    title: escapeHtml(title),
    url: escapeAttribute(url),
    domain: escapeHtml(domain),
    selection: escapeHtml(selection)
  };

  let text = applyTemplate(options.textTemplate || "[{title}]({url})", textVars);
  let html = "";

  switch (options.copyMode) {
    case "rich":
      html = applyTemplate(options.htmlTemplate || "<a href=\"{url}\">{title}</a>", htmlVars);
      break;
    case "html":
      text = applyTemplate(options.htmlTemplate || "<a href=\"{url}\">{title}</a>", htmlVars);
      break;
    case "plain":
      text = `${title}\n${url}`;
      break;
    case "url":
      text = url;
      break;
    case "markdown":
    default:
      break;
  }

  await writeClipboard(text, html);
  return { ok: true, text, html, title, rawTitle };

  function cleanPageTitle(value, patterns) {
    return (patterns || []).reduce((current, pattern) => {
      try {
        return current.replace(new RegExp(pattern, "g"), "");
      } catch {
        return current;
      }
    }, String(value || "")).trim();
  }

  function applyTemplate(template, values) {
    return String(template || "").replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (match, key) => {
      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match;
    });
  }

  function getDomain(value) {
    try {
      return new URL(value).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeAttribute(value) {
    return escapeHtml(value).replace(/"/g, "&quot;");
  }

  async function writeClipboard(plainText, htmlText) {
    if (htmlText && window.ClipboardItem && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": new Blob([plainText], { type: "text/plain" }),
            "text/html": new Blob([htmlText], { type: "text/html" })
          })
        ]);
        return;
      } catch {
        // Some pages do not allow async clipboard writes from injected scripts.
      }
    }

    if (!htmlText && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(plainText);
        return;
      } catch {
        // Fall through to execCommand.
      }
    }

    const listener = (event) => {
      event.preventDefault();
      event.clipboardData.setData("text/plain", plainText);
      if (htmlText) {
        event.clipboardData.setData("text/html", htmlText);
      }
    };

    const textArea = document.createElement("textarea");
    textArea.value = plainText;
    textArea.setAttribute("readonly", "");
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    textArea.style.top = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    document.addEventListener("copy", listener, true);
    const copied = document.execCommand("copy");
    document.removeEventListener("copy", listener, true);
    textArea.remove();

    if (!copied) {
      throw new Error("Unable to write clipboard");
    }
  }
}
