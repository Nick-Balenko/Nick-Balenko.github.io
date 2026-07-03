const CONFIG = {
  generalPath: "content/general.md",
  projectIndexPath: "content/projects/_index.md",
  tocChunkSize: 8,
};

const PHOTO_HINT_TEXT = "Click to enlarge.";

let initStarted = false;
let printButtonsBound = false;
let anchorLinksBound = false;
let lightboxBound = false;
let galleryResizeBound = false;
let mediaFallbackBound = false;
let galleryFitRaf = 0;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}

async function init() {
  if (initStarted) return;
  initStarted = true;

  const app = document.getElementById("app");
  if (!app) return;

  try {
    const [generalRaw, projectIndexRaw] = await Promise.all([
      fetchText(CONFIG.generalPath),
      fetchText(CONFIG.projectIndexPath),
    ]);

    const generalDoc = parseMarkdownDocument(generalRaw);
    const projectFiles = parseProjectIndex(projectIndexRaw);

    const projects = await Promise.all(
      projectFiles.map(async (fileName, index) => {
        const raw = await fetchText(`content/projects/${fileName}`);
        const doc = parseMarkdownDocument(raw);
        doc.fileName = fileName;
        doc.metadata.sequence = String(index + 1).padStart(2, "0");
        return doc;
      })
    );

    app.innerHTML = renderPortfolio(generalDoc, projects);

    bindMediaFallbacks();
    bindLightbox();
    bindGalleryResize();
    bindPrintButtons();
    bindAnchorLinks();
    updateAllPageNumbers();
    updatePrintLastPage();
    scheduleFitProjectGalleries();

    requestAnimationFrame(() => {
      scrollToCurrentHash(false);
    });
  } catch (error) {
    console.error(error);
    app.innerHTML = `
      <section class="error-panel">
        <h2>Failed to load portfolio</h2>
        <p>${escapeHtml(error.message || String(error))}</p>
        <p>For local preview, run:</p>
        <pre><code>python -m http.server 8000</code></pre>
        <p>Then open <code>http://localhost:8000</code>.</p>
      </section>
    `;
  }
}

async function fetchText(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load ${path} (${response.status})`);
  }
  return response.text();
}

function parseProjectIndex(raw) {
  return raw
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, "").trim())
    .filter(Boolean);
}

function parseMarkdownDocument(raw) {
  const text = raw.replace(/\r/g, "");
  let metadata = {};
  let body = text;

  const fm = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (fm) {
    metadata = parseFrontMatter(fm[1]);
    body = fm[2];
  }

  const sections = splitMarkdownSections(body);
  return { metadata, sections, body };
}

function parseFrontMatter(raw) {
  const meta = {};
  raw.split("\n").forEach((line) => {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (match) {
      meta[match[1].trim()] = match[2].trim();
    }
  });
  return meta;
}

function splitMarkdownSections(body) {
  const lines = body.split("\n");
  const sections = [];
  let currentSection = null;
  let currentSubsection = null;

  for (const rawLine of lines) {
    if (rawLine.startsWith("## ")) {
      currentSection = {
        title: rawLine.slice(3).trim(),
        lines: [],
        subsections: [],
      };
      sections.push(currentSection);
      currentSubsection = null;
      continue;
    }

    if (rawLine.startsWith("### ")) {
      if (!currentSection) {
        currentSection = {
          title: "Untitled",
          lines: [],
          subsections: [],
        };
        sections.push(currentSection);
      }

      currentSubsection = {
        title: rawLine.slice(4).trim(),
        lines: [],
      };
      currentSection.subsections.push(currentSubsection);
      continue;
    }

    if (!currentSection) continue;

    if (currentSubsection) {
      currentSubsection.lines.push(rawLine);
    } else {
      currentSection.lines.push(rawLine);
    }
  }

  return sections;
}

function normalizeKey(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getSection(doc, title) {
  const needle = normalizeKey(title);
  return doc.sections.find((section) => normalizeKey(section.title) === needle);
}

function getSubsection(section, title) {
  if (!section) return null;
  const needle = normalizeKey(title);
  return section.subsections.find((sub) => normalizeKey(sub.title) === needle);
}

function splitTags(value) {
  return String(value || "")
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}

function blocksFromLines(lines = []) {
  const blocks = [];
  let paragraph = [];
  let list = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({
        type: "paragraph",
        text: paragraph.join(" ").trim(),
      });
      paragraph = [];
    }
  };

  const flushList = () => {
    if (list.length) {
      blocks.push({
        type: "list",
        items: [...list],
      });
      list = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      list.push(line.replace(/^[-*]\s+/, "").trim());
      continue;
    }

    flushList();
    paragraph.push(line);
  }

  flushParagraph();
  flushList();

  return blocks;
}

function renderMarkdownLines(lines = []) {
  return renderBlocks(blocksFromLines(lines));
}

function renderBlocks(blocks = []) {
  return blocks
    .map((block) => {
      if (block.type === "paragraph") {
        return `<p>${renderInlineMarkdown(block.text)}</p>`;
      }

      if (block.type === "list") {
        return `<ul>${block.items
          .map((item) => `<li>${renderInlineMarkdown(item)}</li>`)
          .join("")}</ul>`;
      }

      return "";
    })
    .join("");
}

function renderInlineMarkdown(text) {
  let html = escapeHtml(text);

  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  html = html.replace(
    /(^|\s)(https?:\/\/[^\s<]+)/g,
    '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>'
  );

  return html;
}

function renderKeyValueTableFromLines(lines = []) {
  const rows = lines
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return null;
      return {
        key: line.slice(0, idx).trim(),
        value: line.slice(idx + 1).trim(),
      };
    })
    .filter(Boolean);

  return `
    <table class="kv">
      ${rows
        .map(
          (row) => `
            <tr>
              <td>${escapeHtml(row.key)}</td>
              <td>${renderInlineMarkdown(row.value)}</td>
            </tr>
          `
        )
        .join("")}
    </table>
  `;
}

function renderSectionContentSingleBlock(section) {
  if (!section) return "";

  const parts = [];

  if (section.lines && section.lines.length) {
    parts.push(renderMarkdownLines(section.lines));
  }

  if (section.subsections && section.subsections.length) {
    parts.push(
      section.subsections
        .map(
          (sub) => `
            <h3>${escapeHtml(sub.title)}</h3>
            ${renderMarkdownLines(sub.lines)}
          `
        )
        .join("")
    );
  }

  return parts.join("");
}

function chunk(array, size) {
  const result = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

function renderIcon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="#${name}"></use></svg>`;
}

function renderButton({ label, icon, classes = "", attrs = "" }) {
  const className = ["action-btn", classes].filter(Boolean).join(" ");
  const attrsText = attrs ? ` ${attrs}` : "";

  return `
    <button class="${className}"${attrsText}>
      ${icon ? renderIcon(icon) : ""}
      <span>${escapeHtml(label)}</span>
    </button>
  `;
}

function getPhotoValues(meta = {}, baseKey, maxCount) {
  const orderedKeys = [baseKey];

  for (let i = 1; i <= maxCount; i += 1) {
    orderedKeys.push(`${baseKey}_${i}`);
  }

  const seen = new Set();
  const values = [];

  for (const key of orderedKeys) {
    const value = String(meta[key] || "").trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    values.push(value);
  }

  return values.slice(0, maxCount);
}

function renderStaticPhoto({
  src,
  alt = "",
  size = "medium",
  loading = "eager",
  fetchPriority = "high",
}) {
  const cleanSrc = String(src || "").trim();
  if (!cleanSrc) return "";

  return `
    <figure class="media-card ${size}">
      <span class="media-frame">
        <img
          src="${escapeAttr(cleanSrc)}"
          alt="${escapeAttr(alt)}"
          loading="${escapeAttr(loading)}"
          decoding="async"
          ${fetchPriority ? `fetchpriority="${escapeAttr(fetchPriority)}"` : ""}
        />
      </span>
    </figure>
  `;
}

function renderPhoto({
  src,
  alt = "",
  size = "medium",
  showHint = true,
  loading = "lazy",
  fetchPriority = "low",
}) {
  const cleanSrc = String(src || "").trim();
  if (!cleanSrc) return "";

  return `
    <figure class="media-card ${size}">
      <button
        class="media-trigger"
        type="button"
        data-lightbox-src="${escapeAttr(cleanSrc)}"
        data-lightbox-alt="${escapeAttr(alt)}"
      >
        <span class="media-frame">
          <img
            src="${escapeAttr(cleanSrc)}"
            alt="${escapeAttr(alt)}"
            loading="${escapeAttr(loading)}"
            decoding="async"
            ${fetchPriority ? `fetchpriority="${escapeAttr(fetchPriority)}"` : ""}
          />
        </span>
      </button>
      ${
        showHint
          ? `<figcaption class="media-caption">${escapeHtml(PHOTO_HINT_TEXT)}</figcaption>`
          : ""
      }
    </figure>
  `;
}

function renderPhotoGallery(photoSources = [], options = {}) {
  const sources = photoSources
    .map((value) => String(value || "").trim())
    .filter(Boolean);

  if (!sources.length) return "";

  const count = Math.min(sources.length, 3);
  const altPrefix = String(options.altPrefix || "").trim();
  const className = [
    "project-gallery",
    `gallery-count-${count}`,
    options.className || "",
  ]
    .filter(Boolean)
    .join(" ");

  return `
    <div class="${className}" data-photo-count="${count}">
      ${sources
        .slice(0, 3)
        .map((src, index) =>
          renderPhoto({
            src,
            alt: altPrefix ? `${altPrefix} ${index + 1}` : `Project image ${index + 1}`,
            size: "gallery",
            showHint: true,
            loading: "lazy",
            fetchPriority: "low",
          })
        )
        .join("")}
    </div>
  `;
}

function renderLightbox() {
  return `
    <div class="lightbox no-print" data-lightbox-root aria-hidden="true">
      <button class="lightbox-backdrop" type="button" data-lightbox-close aria-label="Close image viewer"></button>
      <div class="lightbox-dialog" role="dialog" aria-modal="true" aria-label="Image viewer">
        <button class="lightbox-close" type="button" data-lightbox-close>Close</button>
        <div class="lightbox-image-wrap">
          <img class="lightbox-image" data-lightbox-image alt="" />
        </div>
        <div class="lightbox-caption" data-lightbox-caption></div>
      </div>
    </div>
  `;
}

function bindMediaFallbacks() {
  if (mediaFallbackBound) return;
  mediaFallbackBound = true;

  document.addEventListener(
    "error",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;
      if (!target.closest(".media-card")) return;
      removeBrokenMediaCard(target);
    },
    true
  );

  document.querySelectorAll(".media-card img").forEach((img) => {
    if (img.complete && img.naturalWidth === 0) {
      removeBrokenMediaCard(img);
    }
  });
}

function removeBrokenMediaCard(img) {
  if (!(img instanceof HTMLImageElement) || !img.isConnected) return;

  const card = img.closest(".media-card");
  if (!card) return;

  const gallery = card.closest(".project-gallery");
  const introWrapper = card.closest(".intro-hero-media");

  card.remove();

  if (gallery) {
    refreshGalleryState(gallery);
  }

  if (introWrapper && !introWrapper.querySelector(".media-card")) {
    introWrapper.innerHTML = "";
  }

  scheduleFitProjectGalleries();
}

function refreshGalleryState(gallery) {
  if (!gallery) return;

  const cards = [...gallery.querySelectorAll(":scope > .media-card")];
  const count = cards.length;

  gallery.classList.remove("gallery-count-1", "gallery-count-2", "gallery-count-3");

  if (count <= 0) {
    gallery.remove();
    return;
  }

  const safeCount = Math.min(count, 3);
  gallery.dataset.photoCount = String(safeCount);
  gallery.classList.add(`gallery-count-${safeCount}`);
}

function bindLightbox() {
  if (lightboxBound) return;
  lightboxBound = true;

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest(".media-trigger[data-lightbox-src]");
    if (trigger) {
      event.preventDefault();
      openLightbox(
        trigger.getAttribute("data-lightbox-src") || "",
        trigger.getAttribute("data-lightbox-alt") || ""
      );
      return;
    }

    const closeBtn = event.target.closest("[data-lightbox-close]");
    if (closeBtn) {
      event.preventDefault();
      closeLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeLightbox();
    }
  });
}

function openLightbox(src, alt = "") {
  const root = document.querySelector("[data-lightbox-root]");
  const image = document.querySelector("[data-lightbox-image]");
  const caption = document.querySelector("[data-lightbox-caption]");

  if (!root || !image || !caption || !src) return;

  image.src = src;
  image.alt = alt;
  caption.textContent = alt || "";
  root.classList.add("is-open");
  root.setAttribute("aria-hidden", "false");
  document.body.classList.add("lightbox-open");
}

function closeLightbox() {
  const root = document.querySelector("[data-lightbox-root]");
  const image = document.querySelector("[data-lightbox-image]");
  const caption = document.querySelector("[data-lightbox-caption]");

  if (!root || !image || !caption) return;

  root.classList.remove("is-open");
  root.setAttribute("aria-hidden", "true");
  image.removeAttribute("src");
  image.alt = "";
  caption.textContent = "";
  document.body.classList.remove("lightbox-open");
}

function bindGalleryResize() {
  if (galleryResizeBound) return;
  galleryResizeBound = true;

  window.addEventListener("resize", scheduleFitProjectGalleries, { passive: true });

  document.addEventListener(
    "load",
    (event) => {
      const target = event.target;
      if (
        target instanceof HTMLImageElement &&
        target.closest(".project-gallery")
      ) {
        scheduleFitProjectGalleries();
      }
    },
    true
  );
}

function scheduleFitProjectGalleries() {
  cancelAnimationFrame(galleryFitRaf);
  galleryFitRaf = requestAnimationFrame(() => {
    fitProjectGalleries();
  });
}

function mmToPx(mm) {
  return (mm * 96) / 25.4;
}

function getDefaultPreviewHeightPx(count) {
  if (count === 1) return mmToPx(46);
  if (count === 2) return mmToPx(40);
  return mmToPx(34);
}

function fitProjectGalleries() {
  document.querySelectorAll(".project-page-layout").forEach((layout) => {
    const gallery = layout.querySelector(".project-gallery");
    const textStack = layout.querySelector(".project-text-stack");
    const page = layout.closest(".page");
    const pageContent = page ? page.querySelector(".page-content") : null;

    if (!gallery || !textStack || !page || !pageContent) return;
    if (page.classList.contains("print-hidden")) return;

    const images = [...gallery.querySelectorAll(":scope img")];
    const count = images.length;
    if (!count) return;

    const galleryStyle = window.getComputedStyle(gallery);
    const gap =
      parseFloat(galleryStyle.columnGap) ||
      parseFloat(galleryStyle.gap) ||
      0;
    const totalGap = gap * Math.max(0, count - 1);

    const ratios = images.map((img) => {
      const w = img.naturalWidth || img.width || 4;
      const h = img.naturalHeight || img.height || 3;
      return w > 0 && h > 0 ? w / h : 4 / 3;
    });

    const marginTop = parseFloat(galleryStyle.marginTop) || 0;

    const captions = [...gallery.querySelectorAll(".media-caption")];
    const captionHeight = captions.reduce(
      (max, node) => Math.max(max, node.offsetHeight || 0),
      0
    );

    const availableHeight =
      pageContent.clientHeight - textStack.offsetHeight - marginTop - captionHeight - 8;

    const defaultHeight = getDefaultPreviewHeightPx(Math.min(count, 3));
    const availableWidth = gallery.clientWidth || pageContent.clientWidth || 0;

    const totalRatio = ratios.reduce((sum, ratio) => sum + ratio, 0);
    if (!availableWidth || !totalRatio) return;

    const heightByWidth = Math.floor((availableWidth - totalGap) / totalRatio);

    const fittedHeight = Math.max(
      1,
      Math.min(defaultHeight, availableHeight, heightByWidth)
    );

    gallery.style.setProperty("--preview-height", `${fittedHeight}px`);
  });
}

function renderFooter(label, options = {}) {
  const {
    leftHtml = "",
    centerAction = "",
    rightAction = "",
    rightHtml = "",
  } = options;

  const leftContent = leftHtml || escapeHtml(label);
  const centreContent = [
    centerAction,
    '<span class="footer-page-number" data-page-number></span>',
  ]
    .filter(Boolean)
    .join("");
  const rightContent = rightHtml || rightAction;

  return `
    <footer class="footer">
      <div class="footer-left">${leftContent}</div>
      <div class="footer-centre">${centreContent}</div>
      <div class="footer-right">${rightContent}</div>
    </footer>
  `;
}

function renderBackToContentsButton() {
  return `
    <button
      class="action-btn small back-to-contents-btn no-print"
      type="button"
      data-back-to-contents
    >
      Back to contents
    </button>
  `;
}

function renderPrintIntroButton() {
  return renderButton({
    label: "Print intro",
    icon: "icon-print",
    classes: "small primary no-print",
    attrs: 'type="button" data-print-scope="intro"',
  });
}

function toSafeKey(value) {
  const raw = String(value || "")
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");

  return raw.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "project";
}

function getProjectKey(meta = {}) {
  return toSafeKey(meta.id || meta.sequence || meta.title || "project");
}

function getProjectAnchorId(project) {
  const rawValue =
    typeof project === "object" && project !== null
      ? project.id || project.sequence || project.title || "project"
      : project;

  return `project-${toSafeKey(rawValue)}-start`;
}

function getProjectDisplayLabel(meta = {}) {
  const explicitLabel = String(meta.label || "").trim();
  if (explicitLabel) return explicitLabel;

  const sequence = String(meta.sequence || "").trim();
  if (sequence) return `Project ${sequence}`;

  return "Project";
}

function getProjectFooterLabel(generalMeta = {}, projectMeta = {}) {
  const authorName = String(generalMeta.name || "").trim();
  const projectLabel = getProjectDisplayLabel(projectMeta);
  return authorName ? `${authorName} - ${projectLabel}` : projectLabel;
}

function renderPage({ group, classes = "", inner, footer = "", anchorId = "" }) {
  const pageClassName = ["page", classes, "print-group"].filter(Boolean).join(" ");
  const anchor = anchorId
    ? `<span class="page-anchor" id="${escapeAttr(anchorId)}" aria-hidden="true"></span>`
    : "";

  return `
    <section class="${pageClassName}" data-group="${escapeAttr(group)}">
      <div class="page-shell">
        ${anchor}
        <div class="top-rule"></div>
        <div class="page-content">${inner}</div>
        ${footer}
      </div>
    </section>
  `;
}

function renderPortfolio(general, projects) {
  const tocChunks = chunk(projects, CONFIG.tocChunkSize);

  const introPages = [
    renderIntroOverviewPage(general),
    renderProfilePage(general),
    ...tocChunks.map((items, index) => renderTocPage(items, index + 1)),
  ].join("");

  const projectPages = projects.map((project) => renderProject(project, general)).join("");

  return `${introPages}${projectPages}${renderLightbox()}`;
}

function renderIntroOverviewPage(general) {
  const meta = general.metadata;
  const tags = splitTags(meta.tags);
  const confidentiality = getSection(general, "Confidentiality Notice");
  const about = getSection(general, "About");
  const interests = getSubsection(about, "Areas of Interest");

  return renderPage({
    group: "intro",
    classes: "small intro-merged",
    inner: `
      <div class="hero-grid intro-hero-grid">
        <div class="hero-card intro-hero-card">
          <div class="hero-box">
            <div class="eyebrow">Portfolio</div>
            <h1>${escapeHtml(meta.name || "")}</h1>
            <div class="spacer-2"></div>
            <p class="lead">${escapeHtml(meta.role_title || "")}</p>
            <div class="spacer-2"></div>
            <p class="sublead">${escapeHtml(meta.cover_summary || "")}</p>
            <div class="tag-wrap">
              ${tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
            </div>
          </div>
        </div>

        <div class="intro-hero-media">
          ${renderStaticPhoto({
            src: meta.hero_photo,
            alt: "Portfolio cover image",
            size: "medium",
            loading: "eager",
            fetchPriority: "high",
          })}
        </div>
      </div>

      <div class="spacer-3"></div>

      <div class="notice-card section intro-notice intro-notice-full">
        <div class="eyebrow">Confidentiality</div>
        ${renderMarkdownLines(confidentiality ? confidentiality.lines : [])}
      </div>

      <div class="spacer-3"></div>

      <div class="grid-60-40 intro-bottom-grid">
        <div>
          <div class="section">
            <div class="eyebrow">About</div>
            ${renderMarkdownLines(about ? about.lines : [])}
          </div>
        </div>

        <div>
          <div class="card soft section">
            <div class="eyebrow">Areas of Interest</div>
            ${renderMarkdownLines(interests ? interests.lines : [])}
          </div>
        </div>
      </div>
    `,
    footer: renderFooter(meta.name || "Portfolio", {
      rightAction: renderPrintIntroButton(),
    }),
  });
}

function renderProfilePage(general) {
  const meta = general.metadata;
  const competencies = getSection(general, "Core Technical Competencies");
  const tools = getSection(general, "Technical Tools");
  const standards = getSection(general, "Engineering Environment / Standards");

  return renderPage({
    group: "intro",
    classes: "small",
    inner: `
      <div class="eyebrow">Professional Profile</div>

      <div class="grid-60-40">
        <div>
          <div class="card compact section">
            <h3>Contact</h3>
            ${renderContactTable(meta)}
          </div>

          <div class="card compact section">
            <h3>Core Technical Competencies</h3>
            ${renderMarkdownLines(competencies ? competencies.lines : [])}
          </div>
        </div>

        <div>
          <div class="card compact section">
            <h3>Technical Tools</h3>
            ${renderKeyValueTableFromLines(tools ? tools.lines : [])}
          </div>

          <div class="card compact soft">
            <h3>Engineering Environment / Standards</h3>
            ${renderMarkdownLines(standards ? standards.lines : [])}
          </div>
        </div>
      </div>
    `,
    footer: renderFooter(meta.name || "Portfolio"),
  });
}

function renderContactTable(meta) {
  const linkedinUrl = meta.linkedin_url || "";
  const linkedinLabel = meta.linkedin_label || linkedinUrl || "";

  return `
    <table class="kv">
      <tr>
        <td>Location</td>
        <td><span class="contact-link">${renderIcon("icon-location")}${escapeHtml(
          meta.location || ""
        )}</span></td>
      </tr>
      <tr>
        <td>Work Rights</td>
        <td>${escapeHtml(meta.work_rights || "")}</td>
      </tr>
      <tr>
        <td>Phone</td>
        <td><a class="contact-link" href="tel:${escapeAttr(
          (meta.phone || "").replace(/\s+/g, "")
        )}">${renderIcon("icon-phone")}${escapeHtml(meta.phone || "")}</a></td>
      </tr>
      <tr>
        <td>Email</td>
        <td><a class="contact-link" href="mailto:${escapeAttr(
          meta.email || ""
        )}">${renderIcon("icon-mail")}${escapeHtml(meta.email || "")}</a></td>
      </tr>
      <tr>
        <td>LinkedIn</td>
        <td>${
          linkedinUrl
            ? `<a class="contact-link" href="${escapeAttr(
                linkedinUrl
              )}" target="_blank" rel="noopener noreferrer">${renderIcon(
                "icon-linkedin"
              )}${escapeHtml(linkedinLabel)} ${renderIcon("icon-external")}</a>`
            : ""
        }</td>
      </tr>
    </table>
  `;
}

function renderTocPage(chunkItems, chunkIndex) {
  return renderPage({
    group: "Contents",
    classes: "small",
    anchorId: chunkIndex === 1 ? "toc" : "",
    inner: `
      <div class="eyebrow">Portfolio Navigation</div>

      <div class="spacer-3"></div>

      <div class="toc-list">
        ${chunkItems
          .map((project) => {
            const m = project.metadata;
            const projectKey = getProjectKey(m);
            const anchorId = getProjectAnchorId(m);

            return `
              <article class="toc-entry">
                <div class="toc-main">
                  <div class="toc-title-row">
                    <a class="toc-title toc-link" href="#${escapeAttr(anchorId)}">
                      ${escapeHtml(m.label || "")} — ${escapeHtml(m.title || "")}
                    </a>
                  </div>
                  <div class="toc-meta">
                    Role: ${escapeHtml(m.role || "")}<br>
                    Industry: ${escapeHtml(m.industry || "")}<br>
                    Project Stage: ${escapeHtml(m.project_stage || "")}
                  </div>
                </div>
                <div class="toc-actions">
                  <button class="action-btn small gold" type="button" data-print-project="${escapeAttr(projectKey)}">
                    ${renderIcon("icon-print")}
                    <span>Print</span>
                  </button>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `,
    footer: renderFooter("Contents"),
  });
}

function renderProject(project, general) {
  const meta = project.metadata;
  const generalMeta = general?.metadata || {};
  const projectKey = getProjectKey(meta);
  const product = getSection(project, "Product");
  const contribution = getSection(project, "Specific technical contribution");
  const engineering = getSection(project, "Engineering decisions");
  const testing = getSection(project, "Testing and validation");
  const outcomes = getSection(project, "Outcomes");
  const projectAnchorId = getProjectAnchorId(meta);
  const projectFooterLabel = getProjectFooterLabel(generalMeta, meta);

  const coverPhotos = getPhotoValues(meta, "cover_photo", 3);
  const detailPhotos = getPhotoValues(meta, "detail_photo", 3);
  const testingPhotos = getPhotoValues(meta, "testing_photo", 1);

  const projectFooter = renderFooter(projectFooterLabel, {
    rightAction: renderBackToContentsButton(),
  });

  let contributionIntroHtml = "";
  let contributionMainHtml = "";

  if (contribution) {
    if (contribution.subsections && contribution.subsections.length) {
      if (contribution.lines && contribution.lines.length) {
        contributionIntroHtml = `
          <div class="section">
            ${renderMarkdownLines(contribution.lines)}
          </div>
        `;
      }

      contributionMainHtml = `
        <div class="grid-2">
          ${contribution.subsections
            .map(
              (sub) => `
                <div class="card compact section">
                  <h3>${escapeHtml(sub.title)}</h3>
                  ${renderMarkdownLines(sub.lines)}
                </div>
              `
            )
            .join("")}
        </div>
      `;
    } else {
      contributionMainHtml = `
        <div class="card compact section">
          ${renderMarkdownLines(contribution.lines || [])}
        </div>
      `;
    }
  }

  const standardTitles = new Set([
    normalizeKey("Product"),
    normalizeKey("Specific technical contribution"),
    normalizeKey("Engineering decisions"),
    normalizeKey("Testing and validation"),
    normalizeKey("Outcomes"),
  ]);

  const extraSections = project.sections.filter(
    (section) => !standardTitles.has(normalizeKey(section.title))
  );

  const pages = [
    renderPage({
      group: projectKey,
      classes: "dense",
      anchorId: projectAnchorId,
      inner: `
        <div class="project-page-layout">
          <div class="project-text-stack">
            <div class="project-band">
              <div class="project-band-row">
                <div>
                  <div class="project-label">${escapeHtml(meta.label || "")}</div>
                  <div class="project-title">${escapeHtml(meta.title || "")}</div>
                </div>
              </div>
            </div>

            <div class="grid-65-35">
              <div>
                <div class="section">
                  <h2>Product</h2>
                  ${renderMarkdownLines(product ? product.lines : [])}
                </div>
              </div>

              <div>
                <div class="card compact">
                  <dl class="fact-list">
                    <div><dt>Role</dt><dd>${escapeHtml(meta.role || "")}</dd></div>
                    <div><dt>Industry</dt><dd>${escapeHtml(meta.industry || "")}</dd></div>
                    <div><dt>Project Stage</dt><dd>${escapeHtml(meta.project_stage || "")}</dd></div>
                    <div><dt>Key Scope</dt><dd>${escapeHtml(meta.key_scope || "")}</dd></div>
                    <div><dt>Key Technologies</dt><dd>${escapeHtml(meta.key_technologies || "")}</dd></div>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          ${renderPhotoGallery(coverPhotos, {
            className: "project-gallery--cover",
            altPrefix: `${meta.label || "Project"} cover photo`,
          })}
        </div>
      `,
      footer: projectFooter,
    }),

    renderPage({
      group: projectKey,
      classes: "dense",
      inner: `
        <div class="project-page-layout">
          <div class="project-text-stack">
            <div class="project-band">
              <div class="project-label">${escapeHtml(
                meta.label || ""
              )} — Technical Contribution</div>
            </div>

            ${contributionIntroHtml}
            ${contributionMainHtml}
          </div>

          ${renderPhotoGallery(detailPhotos, {
            className: "project-gallery--detail",
            altPrefix: `${meta.label || "Project"} detail photo`,
          })}
        </div>
      `,
      footer: projectFooter,
    }),

    renderPage({
      group: projectKey,
      classes: "dense",
      inner: `
        <div class="project-page-layout">
          <div class="project-text-stack">
            <div class="project-band">
              <div class="project-label">${escapeHtml(
                meta.label || ""
              )} — Engineering Decisions</div>
            </div>

            <div class="card compact section">
              ${renderSectionContentSingleBlock(engineering)}
            </div>
          </div>
        </div>
      `,
      footer: projectFooter,
    }),

    renderPage({
      group: projectKey,
      classes: "dense",
      inner: `
        <div class="project-page-layout">
          <div class="project-text-stack">
            <div class="project-band">
              <div class="project-label">${escapeHtml(
                meta.label || ""
              )} — Validation & Outcomes</div>
            </div>

            <div class="grid-2">
              <div class="card compact">
                <h3>Testing and Validation</h3>
                ${renderMarkdownLines(testing ? testing.lines : [])}
              </div>

              <div class="card compact gold">
                <h3>Outcomes</h3>
                ${renderMarkdownLines(outcomes ? outcomes.lines : [])}
              </div>
            </div>
          </div>

          ${renderPhotoGallery(testingPhotos, {
            className: "project-gallery--testing",
            altPrefix: `${meta.label || "Project"} testing photo`,
          })}
        </div>
      `,
      footer: projectFooter,
    }),
  ];

  extraSections.forEach((section) => {
    pages.push(
      renderPage({
        group: projectKey,
        classes: "dense",
        inner: `
          <div class="project-band">
            <div class="project-label">${escapeHtml(
              meta.label || ""
            )} — Additional Section</div>
            <div class="project-title">${escapeHtml(section.title)}</div>
          </div>

          ${
            section.subsections.length
              ? section.subsections
                  .map(
                    (sub) => `
                      <div class="card compact section">
                        <h3>${escapeHtml(sub.title)}</h3>
                        ${renderMarkdownLines(sub.lines)}
                      </div>
                    `
                  )
                  .join("")
              : `<div class="card compact">${renderMarkdownLines(section.lines)}</div>`
          }
        `,
        footer: projectFooter,
      })
    );
  });

  return pages.join("");
}

function bindPrintButtons() {
  if (printButtonsBound) return;
  printButtonsBound = true;

  document.addEventListener("click", (event) => {
    const scopeBtn = event.target.closest("[data-print-scope]");
    if (scopeBtn) {
      const scope = scopeBtn.getAttribute("data-print-scope");

      if (scope === "all") {
        clearPrintScope();
        updateAllPageNumbers();
        updatePrintLastPage();
        scheduleFitProjectGalleries();

        setTimeout(() => {
          window.print();
        }, 60);
      } else if (scope === "intro") {
        printGroups(["intro"]);
      }

      return;
    }

    const projectBtn = event.target.closest("[data-print-project]");
    if (projectBtn) {
      const projectId = projectBtn.getAttribute("data-print-project");
      if (projectId) {
        printGroups([projectId]);
      }
    }
  });

  window.addEventListener("afterprint", () => {
    clearPrintScope();
    updateAllPageNumbers();
    scheduleFitProjectGalleries();
  });
}

function printGroups(groups) {
  document.querySelectorAll(".print-group").forEach((page) => {
    const group = page.getAttribute("data-group");
    page.classList.toggle("print-hidden", !groups.includes(group));
  });

  updateVisiblePageNumbers();
  updatePrintLastPage();
  scheduleFitProjectGalleries();

  setTimeout(() => {
    window.print();
  }, 60);
}

function clearPrintScope() {
  document.querySelectorAll(".print-group.print-hidden").forEach((page) => {
    page.classList.remove("print-hidden");
  });

  updatePrintLastPage();
}

function updateAllPageNumbers() {
  const pages = [...document.querySelectorAll(".page")];
  pages.forEach((page, index) => {
    const slot = page.querySelector("[data-page-number]");
    if (slot) slot.textContent = `Page ${index + 1}`;
  });
}

function updateVisiblePageNumbers() {
  const pages = [...document.querySelectorAll(".page:not(.print-hidden)")];
  pages.forEach((page, index) => {
    const slot = page.querySelector("[data-page-number]");
    if (slot) slot.textContent = `Page ${index + 1}`;
  });
}

function updatePrintLastPage() {
  const pages = [...document.querySelectorAll(".page")];

  pages.forEach((page) => {
    page.classList.remove("print-last");
  });

  const visiblePages = pages.filter(
    (page) => !page.classList.contains("print-hidden")
  );

  const lastVisiblePage = visiblePages[visiblePages.length - 1];
  if (lastVisiblePage) {
    lastVisiblePage.classList.add("print-last");
  }
}

function bindAnchorLinks() {
  if (anchorLinksBound) return;
  anchorLinksBound = true;

  document.addEventListener("click", (event) => {
    const backButton = event.target.closest("[data-back-to-contents]");
    if (backButton) {
      event.preventDefault();
      const target = document.getElementById("toc");
      if (!target) return;

      if (window.location.hash !== "#toc") {
        history.pushState(null, "", "#toc");
      }

      scrollToElement(target, true);
      return;
    }

    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const href = link.getAttribute("href") || "";
    if (!href || href === "#") return;

    const targetId = decodeURIComponent(href.slice(1));
    const target = document.getElementById(targetId);
    if (!target) return;

    event.preventDefault();

    if (window.location.hash !== href) {
      history.pushState(null, "", href);
    }

    scrollToElement(target, true);
  });

  window.addEventListener("hashchange", () => {
    scrollToCurrentHash(true);
  });
}

function scrollToCurrentHash(smooth = false) {
  const hash = window.location.hash || "";
  if (!hash || hash === "#") return;

  const targetId = decodeURIComponent(hash.slice(1));
  const target = document.getElementById(targetId);
  if (!target) return;

  scrollToElement(target, smooth);
}

function scrollToElement(element, smooth = false) {
  element.scrollIntoView({
    behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto",
    block: "start",
  });
}

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, "&#39;");
}