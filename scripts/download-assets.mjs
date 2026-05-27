import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const TARGET_URL = "https://www.barenagolf.com/";
const OUTPUT_ROOT = path.join(ROOT, "public", "mirror", "barenagolf.com");
const DATA_OUTPUT = path.join(ROOT, "src", "generated", "barenagolf-clone.json");

const HEAD_SCRIPT_ALLOWLIST = [
  "!function(o,c){var n=c.documentElement",
  "const version = '2.0';",
];

function escapeForJson(value) {
  return JSON.stringify(value, null, 2);
}

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

function toLocalPath(urlString) {
  const url = new URL(urlString);
  const pathname = decodeURIComponent(url.pathname);
  const safePath = pathname.replace(/\/+/g, "/");
  const localPath = path.join(OUTPUT_ROOT, url.hostname, safePath);
  const publicPath = `/mirror/barenagolf.com/${url.hostname}${safePath}`;

  return { localPath, publicPath };
}

async function downloadToLocal(urlString) {
  const { localPath, publicPath } = toLocalPath(urlString);

  try {
    await readFile(localPath);
    return publicPath;
  } catch {}

  const response = await fetch(urlString);
  if (!response.ok) {
    throw new Error(`Failed to download ${urlString}: ${response.status}`);
  }

  await ensureDir(path.dirname(localPath));
  const arrayBuffer = await response.arrayBuffer();
  await writeFile(localPath, Buffer.from(arrayBuffer));

  return publicPath;
}

function collectMatches(text, regex) {
  const matches = [];
  for (const match of text.matchAll(regex)) {
    const value = match[1] || match[2] || match[0];
    if (value) matches.push(value);
  }
  return matches;
}

function extractTagAttributes(openTag) {
  const attrs = {};
  for (const match of openTag.matchAll(/([a-zA-Z0-9:-]+)="([^"]*)"/g)) {
    attrs[match[1]] = match[2];
  }
  return attrs;
}

function unique(values) {
  return [...new Set(values)];
}

function extractLinkTags(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
}

function getAttribute(tag, name) {
  const match = tag.match(new RegExp(`${name}="([^"]*)"`, "i"));
  return match?.[1] ?? "";
}

async function localizeTextUrls(text, allowedUrls) {
  let output = text;
  for (const url of allowedUrls) {
    const publicPath = await downloadToLocal(url);
    output = output.split(url).join(publicPath);
  }
  return output;
}

async function main() {
  await ensureDir(OUTPUT_ROOT);
  await ensureDir(path.dirname(DATA_OUTPUT));

  const html = await fetch(TARGET_URL).then((res) => {
    if (!res.ok) throw new Error(`Failed to fetch HTML: ${res.status}`);
    return res.text();
  });

  const htmlOpenTag = html.match(/<html([^>]*)>/i)?.[0];
  const bodyOpenTag = html.match(/<body([^>]*)>/i)?.[0];
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
  const description =
    html.match(/<meta content="([^"]*)" name="description"\/?>/i)?.[1] ?? "";
  const ogImage =
    html.match(/<meta content="([^"]*)" property="og:image"\/?>/i)?.[1] ?? "";
  const twitterImage =
    html.match(/<meta content="([^"]*)" property="twitter:image"\/?>/i)?.[1] ??
    "";
  const canonical =
    html.match(/<link href="([^"]*)" rel="canonical"\/?>/i)?.[1] ?? TARGET_URL;

  const htmlAttrs = htmlOpenTag ? extractTagAttributes(htmlOpenTag) : {};
  const bodyAttrs = bodyOpenTag ? extractTagAttributes(bodyOpenTag) : {};

  const bodyHtml = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? "";
  const bodyWithoutTrailingScripts = bodyHtml.replace(
    /<script[\s\S]*?<\/script>\s*$/gi,
    ""
  );

  const linkTags = extractLinkTags(html);
  const stylesheetUrls = unique(
    linkTags
      .filter((tag) => getAttribute(tag, "rel") === "stylesheet")
      .map((tag) => getAttribute(tag, "href"))
      .filter(Boolean)
  );

  const faviconUrls = unique(
    linkTags
      .filter((tag) =>
        ["shortcut icon", "apple-touch-icon"].includes(getAttribute(tag, "rel"))
      )
      .map((tag) => getAttribute(tag, "href"))
      .filter(Boolean)
  );

  const externalScriptUrls = unique(
    collectMatches(
      html,
      /<script[^>]+src="([^"]+)"[^>]*><\/script>/gi
    )
  ).filter(
    (url) =>
      !url.includes("googletagmanager.com") &&
      !url.includes("cookie-script.com") &&
      !url.includes("iabtcf")
  );

  const inlineHeadScripts = unique(
    collectMatches(
      html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? "",
      /<script(?:[^>]*)>([\s\S]*?)<\/script>/gi
    )
      .map((script) => script.trim())
      .filter((script) =>
        HEAD_SCRIPT_ALLOWLIST.some((prefix) => script.startsWith(prefix))
      )
  );

  const inlineBodyScripts = unique(
    bodyHtml
      .match(/<script(?:[^>]*)>([\s\S]*?)<\/script>/gi)
      ?.map((block) => block.replace(/^<script(?:[^>]*)>|<\/script>$/gi, "").trim())
      .filter(Boolean) ?? []
  ).filter((script) => script.includes("gsap.registerPlugin"));

  const downloadedStylesheets = [];
  for (const url of stylesheetUrls) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch stylesheet ${url}: ${response.status}`);
    }
    let css = await response.text();

    const cssUrls = unique(
      collectMatches(css, /url\((?:'|")?(https?:\/\/[^'")]+)(?:'|")?\)/gi)
    );
    for (const assetUrl of cssUrls) {
      const publicPath = await downloadToLocal(assetUrl);
      css = css.split(assetUrl).join(publicPath);
    }

    const { localPath, publicPath } = toLocalPath(url);
    await ensureDir(path.dirname(localPath));
    await writeFile(localPath, css);
    downloadedStylesheets.push(publicPath);
  }

  const localScriptUrls = [];
  for (const url of externalScriptUrls) {
    const publicPath = await downloadToLocal(url);
    localScriptUrls.push(publicPath);
  }

  const localFaviconUrls = [];
  for (const url of faviconUrls) {
    const publicPath = await downloadToLocal(url);
    localFaviconUrls.push(publicPath);
  }

  const contentUrls = unique(
    [
      ...collectMatches(bodyWithoutTrailingScripts, /(https?:\/\/[^"' )]+)/gi),
      ogImage,
      twitterImage,
    ].filter(Boolean)
  ).filter(
    (url) =>
      url.startsWith("https://cdn.prod.website-files.com/") ||
      url.startsWith("https://d3e54v103j8qbb.cloudfront.net/") ||
      url.startsWith("https://cdn.pimster.app/")
  );

  const localizedBodyHtml = await localizeTextUrls(
    bodyWithoutTrailingScripts,
    contentUrls
  );
  const localizedInlineHeadScripts = [];
  for (const script of inlineHeadScripts) {
    localizedInlineHeadScripts.push(await localizeTextUrls(script, contentUrls));
  }

  const cloneData = {
    title,
    description,
    canonical,
    htmlAttrs,
    bodyAttrs,
    bodyHtml: localizedBodyHtml,
    stylesheets: downloadedStylesheets,
    externalScripts: localScriptUrls,
    inlineHeadScripts: localizedInlineHeadScripts,
    inlineBodyScripts,
    ogImage: ogImage ? await downloadToLocal(ogImage) : "",
    twitterImage: twitterImage ? await downloadToLocal(twitterImage) : "",
    shortcutIcon: localFaviconUrls[0] ?? "",
    appleTouchIcon: localFaviconUrls[1] ?? "",
  };

  await writeFile(DATA_OUTPUT, `${escapeForJson(cloneData)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
