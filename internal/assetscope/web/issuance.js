// Mints and burns view. Everything from the API is written with textContent,
// because references and memos are free text.

const MAX_FILE = 1024 * 1024;

const LABELS = {
  mint_without_deposit: "Minted without a deposit",
  duplicate_mint: "Deposit used more than once",
  deposit_not_minted: "Deposit never minted",
  burn_without_payout: "Burned without a payout",
  duplicate_burn: "Payout used more than once",
  payout_without_burn: "Paid out but never burned",
  amount_mismatch: "Amounts differ",
};

export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** A link to the transaction, only when the hash really is one. */
export function transactionLink(hash, network) {
  if (!/^[0-9a-f]{64}$/.test(hash)) return hash || "None";
  return el(
    "a",
    {
      href: `https://stellar.expert/explorer/${network === "public" ? "public" : "testnet"}/tx/${hash}`,
      target: "_blank",
      rel: "noreferrer",
      title: hash,
    },
    `${hash.slice(0, 8)}…`,
  );
}

function table(headings, rows) {
  const cell = (tag, value, index) =>
    el(tag, headings[index] === "Amount" ? { class: "amount" } : {}, value);
  return el(
    "div",
    { class: "table" },
    el(
      "table",
      {},
      el("thead", {}, el("tr", {}, ...headings.map((h, i) => cell("th", h, i)))),
      el("tbody", {}, ...rows.map((row) => el("tr", {}, ...row.map((v, i) => cell("td", v, i))))),
    ),
  );
}

export function renderReport(report) {
  const { asset, totals, findings, matched } = report;
  const clean = findings.length === 0;
  const parts = [
    el(
      "p",
      { class: `status ${clean ? "ok" : "warn"}` },
      clean
        ? `All ${matched.length} statement lines match`
        : `${findings.length} to review, ${matched.length} matched`,
    ),
    el(
      "dl",
      { class: "totals" },
      ...[
        ["Minted", totals.minted],
        ["Burned", totals.burned],
        ["Net issued", totals.net_issued],
        ["Supply on network", totals.supply_on_network ?? "Not found"],
      ].map(([name, value]) => el("div", {}, el("dt", {}, name), el("dd", {}, value))),
    ),
  ];
  if (!clean) {
    parts.push(
      el("h2", {}, "To review"),
      table(
        ["Problem", "Detail", "Amount", "Transaction"],
        findings.map((f) => [
          LABELS[f.code] ?? f.code,
          f.detail,
          f.amount,
          transactionLink(f.transaction, asset.network),
        ]),
      ),
    );
  }
  if (matched.length > 0) {
    parts.push(
      el("h2", { style: "margin-top:1.4rem" }, "Matched"),
      table(
        ["Reference", "Type", "Amount", "Transaction"],
        matched.map((m) => [
          m.reference,
          m.kind === "mint" ? "Mint" : "Burn",
          m.amount,
          transactionLink(m.transaction, asset.network),
        ]),
      ),
    );
  }
  const file = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  parts.push(
    el("p", { class: "hash" }, `Report SHA-256: ${report.report_sha256}`),
    el(
      "a",
      { href: URL.createObjectURL(file), download: `issuance-${asset.code}.json` },
      "Download the report",
    ),
    ...report.limitations.map((text) => el("p", { class: "hint" }, text)),
  );
  return parts;
}

async function requestReport(values) {
  const file = values.get("bank_csv");
  if (file.size > MAX_FILE) throw new Error("The statement must be 1 MiB or smaller.");
  const payload = { bank_csv: await file.text() };
  for (const key of ["asset_code", "asset_issuer", "network", "contract_id", "salt"]) {
    // A salt is used exactly as typed; a stray space elsewhere is a mistake.
    payload[key] = key === "salt" ? values.get(key) : values.get(key).trim();
  }
  const response = await fetch("/api/assetscope/issuance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `The check failed (${response.status}).`);
  return body;
}

const form = document.querySelector("#issuance-form");
const result = document.querySelector("#result");
form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  button.textContent = "Reading the network…";
  try {
    result.replaceChildren(...renderReport(await requestReport(new FormData(form))));
  } catch (error) {
    result.replaceChildren(
      el("p", { class: "status error" }, "The check could not finish"),
      el("p", {}, error.message),
    );
  } finally {
    result.hidden = false;
    result.focus();
    button.disabled = false;
    button.textContent = "Check mints and burns";
  }
});
