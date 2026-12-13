import { CONFIG, deriveItemTileData, Utils, WEAPONS } from "../../core.js";

const esc = Utils.esc;

export const renderReferenceCell = (kind, id, buildAnalysis, renderCell) => {
  const tile = deriveItemTileData(kind, id, buildAnalysis);
  if (!tile) return "";
  return renderCell(
    {
      ...tile,
      selected: "no",
      hinted: false,
      surpassed: false,
      isSealed:
        tile.selected === "no" &&
        (kind === "passive" || WEAPONS[id]?.type === "base"),
    },
    kind,
  );
};

export const renderReferenceGrid = (
  kind,
  ids,
  buildAnalysis,
  renderCell,
  emptyMessage,
) =>
  ids.length
    ? `<div class="grid">${ids
        .map((id) => renderReferenceCell(kind, id, buildAnalysis, renderCell))
        .join("")}</div>`
    : `<div class="grid-empty">${emptyMessage}</div>`;

export const renderShareDialog = ({
  publicSiteUrl,
  shareHash,
  copied,
  isGoogleSites,
  importText,
  importError,
  svg,
}) => {
  const cleanBase = (publicSiteUrl || CONFIG.URLS.DEFAULT_SITES)
    .split("#")[0]
    .trim();
  const fullUrl = shareHash ? `${cleanBase}#${shareHash}` : cleanBase;

  return (
    `<div class="modal">` +
    `<div class="panel-head"><h3 class="heading">${svg("share", 16)}<span>Share or Load Run Build</span></h3><button type="button" data-action="close-share" class="modal-close-btn">${svg("x", 16)}</button></div>` +
    (isGoogleSites
      ? `<div class="callout" data-tone="char google-sites-callout">Google Sites embed detected: links automatically target your public Google Sites page URL instead of the internal iframe host.</div>`
      : "") +
    `<div><label class="label label-sm" for="site-url">Hosted Page URL</label><input id="site-url" type="text" class="input mono input-site-url" value="${esc(publicSiteUrl)}" /></div>` +
    `<div><label class="label label-sm" for="share-url">Shareable Build Link</label><div class="row"><input id="share-url" type="text" readonly class="input mono input-share-url" value="${esc(fullUrl)}" /><button type="button" class="btn" data-variant="primary" data-action="copy-share">${svg("copy", 14)}<span>${copied ? "Copied!" : "Copy"}</span></button></div></div>` +
    `<div class="divider-top stack-sm"><label class="label label-sm m-0" for="import-input">Load Shared Build (Paste URL or #build=... Hash)</label><div class="row"><input id="import-input" type="text" class="input mono" placeholder="https://sites.google.com/...#build=..." value="${esc(importText)}" /><button type="button" class="btn" data-variant="amber" data-action="load-share">${svg("upload", 14)}<span>Load</span></button></div>${importError ? `<p class="import-error">${esc(importError)}</p>` : ""}</div>` +
    `</div>`
  );
};

export const copyShareUrl = async (url) => {
  try {
    if (!navigator.clipboard || !window.isSecureContext) return false;
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
};