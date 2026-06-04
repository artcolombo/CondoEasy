export type ParsedLancamento = {
  data: string;
  historico: string;
  valor: number;
  tipo: "credito" | "debito";
};

// ─── OFX / SGML parser ────────────────────────────────────────────────────────
// Handles both old-style SGML OFX and newer XML OFX exported by Brazilian banks.

function ofxDate(raw: string): string {
  // YYYYMMDD or YYYYMMDDHHmmss
  const s = raw.trim().replace(/\[.*$/, "").trim();
  const y = s.slice(0, 4);
  const m = s.slice(4, 6);
  const d = s.slice(6, 8);
  return `${y}-${m}-${d}T00:00:00Z`;
}

export function parseOFX(content: string): ParsedLancamento[] {
  const results: ParsedLancamento[] = [];

  // Normalize: remove CRLF, collapse whitespace between tags
  const text = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Find all transaction blocks — works for both SGML and XML OFX
  const blockRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>|<STMTTRN>([\s\S]*?)(?=<STMTTRN>|<\/BANKTRANLIST>)/gi;
  let match: RegExpExecArray | null;

  function extract(block: string, tag: string): string {
    const m = block.match(new RegExp(`<${tag}>([^<\n]+)`, "i"));
    return m ? m[1].trim() : "";
  }

  while ((match = blockRegex.exec(text)) !== null) {
    const block = match[1] ?? match[2] ?? "";
    const trnType = extract(block, "TRNTYPE").toUpperCase();
    const dtPosted = extract(block, "DTPOSTED");
    const trnAmt = extract(block, "TRNAMT");
    const memo = extract(block, "MEMO") || extract(block, "NAME") || extract(block, "FITID");

    if (!dtPosted || !trnAmt) continue;

    const valor = Math.abs(parseFloat(trnAmt.replace(",", ".")));
    if (isNaN(valor) || valor === 0) continue;

    // Determine tipo: OFX CREDIT = credito, DEBIT = debito
    // Also use sign of amount as fallback
    let tipo: "credito" | "debito";
    if (trnType === "CREDIT" || trnType === "DEP" || trnType === "INT") {
      tipo = "credito";
    } else if (trnType === "DEBIT" || trnType === "CHECK" || trnType === "PAYMENT" || trnType === "ATM") {
      tipo = "debito";
    } else {
      tipo = parseFloat(trnAmt) >= 0 ? "credito" : "debito";
    }

    results.push({ data: ofxDate(dtPosted), historico: memo, valor, tipo });
  }

  return results;
}

// ─── CSV parser ───────────────────────────────────────────────────────────────
// Handles common Brazilian bank CSV exports.
// Auto-detects delimiter (comma vs semicolon) and column layout.

export function parseCSV(content: string): ParsedLancamento[] {
  const lines = content
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  // Detect delimiter
  const firstLine = lines[0];
  const delimiter = firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";

  const header = firstLine.split(delimiter).map(h => h.replace(/^["']+|["']+$/g, "").trim().toLowerCase());

  // Map column names (handles PT-BR variations from different banks)
  const col = (aliases: string[]) => {
    for (const alias of aliases) {
      const idx = header.findIndex(h => h.includes(alias));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const dateCol = col(["data", "date", "lançamento", "lancamento", "dt"]);
  const descCol = col(["historico", "histórico", "descrição", "descricao", "memo", "detalhe", "desc"]);
  const valorCol = col(["valor", "value", "montante", "quantia"]);
  const tipoCol = col(["tipo", "type", "operação", "operacao", "natureza"]);
  const debitoCol = col(["debito", "débito", "saída", "saida", "despesa"]);
  const creditoCol = col(["credito", "crédito", "entrada", "receita"]);

  if (dateCol === -1 && valorCol === -1) return [];

  const results: ParsedLancamento[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;

    const cols = splitCSVLine(line, delimiter);

    const rawDate = dateCol !== -1 ? (cols[dateCol] ?? "") : "";
    const rawDesc = descCol !== -1 ? (cols[descCol] ?? "") : `Lançamento ${i}`;
    const rawValor = valorCol !== -1 ? (cols[valorCol] ?? "") : "";
    const rawTipo = tipoCol !== -1 ? (cols[tipoCol] ?? "") : "";
    const rawDebito = debitoCol !== -1 ? (cols[debitoCol] ?? "") : "";
    const rawCredito = creditoCol !== -1 ? (cols[creditoCol] ?? "") : "";

    // Parse date: try DD/MM/YYYY, YYYY-MM-DD
    const data = parseBRDate(rawDate);
    if (!data) continue;

    const historico = rawDesc.replace(/^["']+|["']+$/g, "").trim();
    if (!historico) continue;

    let valor = 0;
    let tipo: "credito" | "debito" | null = null;

    // Separate debit/credit columns (common in Bradesco/Itaú exports)
    if (debitoCol !== -1 || creditoCol !== -1) {
      const debitoVal = cleanNumber(rawDebito);
      const creditoVal = cleanNumber(rawCredito);
      if (debitoVal > 0) { valor = debitoVal; tipo = "debito"; }
      else if (creditoVal > 0) { valor = creditoVal; tipo = "credito"; }
    } else if (rawValor) {
      valor = Math.abs(cleanNumber(rawValor));
      const tipoLower = rawTipo.toLowerCase();
      if (tipoLower.includes("debito") || tipoLower.includes("débito") || tipoLower.includes("saída") || tipoLower.includes("saida") || tipoLower === "d") {
        tipo = "debito";
      } else if (tipoLower.includes("credito") || tipoLower.includes("crédito") || tipoLower.includes("entrada") || tipoLower === "c") {
        tipo = "credito";
      } else {
        // Use sign of raw value
        tipo = cleanNumber(rawValor) < 0 ? "debito" : "credito";
      }
    }

    if (valor === 0 || !tipo) continue;

    results.push({ data, historico, valor, tipo });
  }

  return results;
}

function splitCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (const char of line) {
    if (char === '"') { inQuotes = !inQuotes; continue; }
    if (char === delimiter && !inQuotes) { result.push(current); current = ""; continue; }
    current += char;
  }
  result.push(current);
  return result;
}

function cleanNumber(raw: string): number {
  if (!raw) return 0;
  // Remove currency symbols and spaces
  const cleaned = raw.replace(/[R$\s]/g, "").trim();
  if (!cleaned) return 0;
  // Handle Brazilian format: 1.234,56 → 1234.56
  const hasBRFormat = /^\d{1,3}(\.\d{3})+,\d{2}$/.test(cleaned) || (cleaned.includes(",") && !cleaned.includes("."));
  if (hasBRFormat) return parseFloat(cleaned.replace(/\./g, "").replace(",", "."));
  return parseFloat(cleaned.replace(",", "."));
}

function parseBRDate(raw: string): string | null {
  if (!raw) return null;
  const s = raw.replace(/^["']+|["']+$/g, "").trim();

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}T00:00:00Z`;

  // YYYY-MM-DD
  const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) return `${ymd[1]}-${ymd[2]}-${ymd[3]}T00:00:00Z`;

  return null;
}
