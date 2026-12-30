export const MAX_URL_LENGTH = 8192;
export const SOURCE_LIMIT = 500;

const trackingKeys = new Set(["fbclid", "gclid", "dclid", "msclkid", "igshid"]);

const titleLimit = 300;

export function normalizeTitle(value) {
  const text = typeof value === "string" ? value.replace(/\s+/gu, " ").trim() : "";
  return Array.from(text).slice(0, titleLimit).join("").trimEnd();
}

export function normalizeSource(rawUrl, rawTitle, maxLength = MAX_URL_LENGTH) {
  if (typeof rawUrl !== "string") throw new Error("Use an HTTP or HTTPS URL.");
  if (rawUrl.length > maxLength) throw new Error("The URL exceeds 8192 characters.");
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Use an HTTP or HTTPS URL.");
  }
  if (!["https:", "http:"].includes(url.protocol)) throw new Error("Use an HTTP or HTTPS URL.");
  if (url.username || url.password) throw new Error("Remove credentials from the URL.");
  const parts = url.search.slice(1).split("&").filter(Boolean);
  const remaining = parts.filter((part) => {
    const key = [...new URLSearchParams(part).keys()][0]?.toLowerCase() ?? "";
    return !key.startsWith("utm_") && !trackingKeys.has(key);
  });
  if (remaining.length !== parts.length) {
    url.search = remaining.join("&");
  }
  if (url.href.length > maxLength) {
    throw new Error("The normalized URL exceeds 8192 characters.");
  }
  const title = normalizeTitle(rawTitle);
  return { url: url.href, title: title || url.hostname };
}

export function formatSources(sources, format) {
  if (format === "tsv") {
    return [["Title", "URL", "Tags", "Note", "Saved at", "Stage", "Pinned"], ...sources.map((source) => [
      source.title, source.url, (source.tags ?? []).join("; "), source.note ?? "", source.savedAt ?? "",
      source.stage ?? "saved", source.pinned ? "yes" : "",
    ])].map((row) => row.map((value) => spreadsheetLiteral(value.replace(/[\t\r\n]+/gu, " "))).join("\t")).join("\n");
  }
  if (format === "urls") return sources.map((source) => source.url).join("\n");
  if (format === "csv") {
    const rows = sources.map((source) => [
      source.title, source.url, (source.tags ?? []).join("; "), source.note ?? "", source.savedAt ?? "",
    ]);
    return [["Title", "URL", "Tags", "Note", "Saved at"], ...rows]
      .map((row) => row.map(csvCell).join(",")).join("\r\n");
  }
  if (format !== "markdown") throw new Error("Unknown export format.");
  return sources.map((source) => {
    const title = source.title.replace(/[\\[\]*_`<>~&]/gu, "\\$&");
    return "- [" + title + "](<" + source.url + ">)";
  }).join("\n");
}

function spreadsheetLiteral(value) {
  // eslint-disable-next-line no-control-regex -- C0 control bytes can precede a spreadsheet formula.
  return /^[\s\u0000-\u001f]*[=+@-]/u.test(value) ? "'" + value : value;
}

function csvCell(value) {
  return '"' + spreadsheetLiteral(value).replaceAll('"', '""') + '"';
}
