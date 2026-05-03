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

const fields = {
  copyMode: document.querySelector("#copyMode"),
  titleTemplate: document.querySelector("#titleTemplate"),
  textTemplate: document.querySelector("#textTemplate"),
  htmlTemplate: document.querySelector("#htmlTemplate"),
  stripPatterns: document.querySelector("#stripPatterns"),
  previewTitle: document.querySelector("#previewTitle"),
  previewUrl: document.querySelector("#previewUrl"),
  previewOutput: document.querySelector("#previewOutput"),
  status: document.querySelector("#status")
};

document.querySelector("#save").addEventListener("click", saveOptions);
document.querySelector("#reset").addEventListener("click", resetOptions);

for (const field of [
  fields.copyMode,
  fields.titleTemplate,
  fields.textTemplate,
  fields.htmlTemplate,
  fields.stripPatterns,
  fields.previewTitle,
  fields.previewUrl
]) {
  field.addEventListener("input", renderPreview);
}

loadOptions();

async function loadOptions() {
  const options = await chrome.storage.sync.get(DEFAULT_OPTIONS);
  setForm({
    ...DEFAULT_OPTIONS,
    ...options,
    stripPatterns: Array.isArray(options.stripPatterns)
      ? options.stripPatterns
      : DEFAULT_OPTIONS.stripPatterns
  });

  fields.previewTitle.value = "Lecture 101: Learning CUTLASS the hard way - YouTube";
  fields.previewUrl.value = "https://www.youtube.com/watch?v=jGouxuAHIfQ&t=211s";
  renderPreview();
}

async function saveOptions() {
  await chrome.storage.sync.set(readForm());
  showStatus("Saved");
}

async function resetOptions() {
  setForm(DEFAULT_OPTIONS);
  await chrome.storage.sync.set(DEFAULT_OPTIONS);
  renderPreview();
  showStatus("Defaults restored");
}

function setForm(options) {
  fields.copyMode.value = options.copyMode;
  fields.titleTemplate.value = options.titleTemplate;
  fields.textTemplate.value = options.textTemplate;
  fields.htmlTemplate.value = options.htmlTemplate;
  fields.stripPatterns.value = options.stripPatterns.join("\n");
}

function readForm() {
  return {
    copyMode: fields.copyMode.value,
    titleTemplate: fields.titleTemplate.value,
    textTemplate: fields.textTemplate.value,
    htmlTemplate: fields.htmlTemplate.value,
    stripPatterns: fields.stripPatterns.value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
  };
}

function renderPreview() {
  const options = readForm();
  const rawTitle = fields.previewTitle.value;
  const url = fields.previewUrl.value;
  const domain = getDomain(url);
  const selection = "";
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

  fields.previewOutput.textContent = html
    ? `text/plain:\n${text}\n\ntext/html:\n${html}`
    : text;
}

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

function showStatus(message) {
  fields.status.textContent = message;
  setTimeout(() => {
    fields.status.textContent = "";
  }, 1400);
}
