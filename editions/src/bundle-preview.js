// Serve the same assets as the standalone private pilot. No database or billing bindings.
import page from "../bundle/index.html" with { type: "text" };
import css from "../bundle/bundle.css";
import reader from "../bundle/reader.js" with { type: "text" };
import catalog from "../bundle/catalog.js" with { type: "text" };
import ledger from "../bundle/ledger.js" with { type: "text" };
import session from "../bundle/session.js" with { type: "text" };

export const bundlePath = "/f/independent-film-desk/bundle";
export const bundleAssets = new Map([
  [bundlePath + "/", [page, "text/html; charset=utf-8"]],
  [bundlePath + "/bundle.css", [css, "text/css; charset=utf-8"]],
  ...Object.entries({ reader, catalog, ledger, session }).map(
    ([name, body]) => [
      bundlePath + "/" + name + ".js",
      [body, "application/javascript; charset=utf-8"],
    ],
  ),
]);
