import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, Clipboard, Loader2, Copy, Check, Trash2, FileText, Save, X, RotateCcw } from 'lucide-react';

interface ExtractedClaim {
  id: string;
  createdAt: string;
  policyNumber: string;
  claimNumber: string;
  dateOfLoss: string;
  dateReported: string;
  lossFacts: string;
  vehicleInvolved: string;
  driverInvolved: string;
  adjusterName: string;
  adjusterEmail: string;
  adjusterPhone: string;
  rawText: string;
}

const STORAGE_KEY = 'taskflow-claims';

const FIELD_KEYS = [
  'policyNumber',
  'claimNumber',
  'dateOfLoss',
  'dateReported',
  'lossFacts',
  'vehicleInvolved',
  'driverInvolved',
  'adjusterName',
  'adjusterEmail',
  'adjusterPhone',
] as const;

const FIELD_LABELS: Record<string, string> = {
  policyNumber: 'Policy number',
  claimNumber: 'Claim number',
  dateOfLoss: 'Date of loss',
  dateReported: 'Date reported',
  lossFacts: 'Loss facts',
  vehicleInvolved: 'Vehicle involved',
  driverInvolved: 'Driver involved',
  adjusterName: 'Adjuster name',
  adjusterEmail: 'Adjuster email',
  adjusterPhone: 'Adjuster phone',
};

type FieldKey = (typeof FIELD_KEYS)[number];

type DraftFields = Record<FieldKey, string>;

function emptyDraft(): DraftFields {
  return {
    policyNumber: '',
    claimNumber: '',
    dateOfLoss: '',
    dateReported: '',
    lossFacts: '',
    vehicleInvolved: '',
    driverInvolved: '',
    adjusterName: '',
    adjusterEmail: '',
    adjusterPhone: '',
  };
}

function loadClaims(): ExtractedClaim[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ExtractedClaim[]) : [];
  } catch {
    return [];
  }
}

// ----- Layout-aware extraction (labels on one row, values beneath) -----

interface BoxedWord {
  text: string;
  clean: string; // text with punctuation stripped, for label matching
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
interface BoxedLine {
  words: BoxedWord[];
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Label patterns used for layout matching. Matched against the clean phrase (punctuation-stripped).
 *  Patterns are intentionally specific to avoid false matches inside value rows
 *  (e.g. "Auto" appearing as a Product value, or "Claim" inside "Claims representative"). */
const FIELD_LABEL_REGEX: Record<FieldKey, RegExp[]> = {
  policyNumber: [/^policy (?:no|number|#|num)$/, /^pol (?:no|#)$/, /^p no$/, /^policy #$/],
  claimNumber: [/^claim #$/, /^claim (?:no|number|num)$/, /^claim no$/],
  dateOfLoss: [/^date of loss$/, /^dol$/, /^loss date$/],
  dateReported: [/^date reported$/, /^report date$/, /^reported$/],
  lossFacts: [/^loss facts$/, /^facts of loss$/, /^description of loss$/, /^loss description$/, /^loss details$/, /^loss summary$/],
  vehicleInvolved: [/^vehicle involved$/, /^vehicle (?:info|description)$/, /^vehicle$/],
  driverInvolved: [/^driver involved$/, /^driver (?:name|info)$/, /^driver$/, /^operator$/],
  adjusterName: [/^adjuster name$/, /^adjuster$/, /^claims representative$/, /^claim rep$/, /^rep name$/],
  adjusterEmail: [/^adjuster email$/, /^email$/, /^e mail$/, /^rep email$/],
  adjusterPhone: [/^adjuster phone$/, /^adjuster (?:tel|telephone)$/, /^phone$/, /^tel$/, /^telephone$/, /^rep phone$/],
};

/** Header words we recognize as columns but don't store, so they form proper column
 *  boundaries instead of letting their values bleed into a neighbouring field. */
const IGNORED_COLUMN_REGEX: RegExp[] = [
  /^insured$/,
  /^product$/,
  /^listed$/,
  /^coverage$/,
  /^status$/,
  /^amount$/,
  /^amount paid$/,
  /^person$/,
  /^person \[$/, // OCR artefact for "Person ["
  /^person$/,
];

function isIgnoredColumnPhrase(phrase: string): boolean {
  return IGNORED_COLUMN_REGEX.some((re) => re.test(phrase));
}

function cleanWord(s: string): string {
  return s.replace(/[^A-Za-z0-9#]/g, '').toLowerCase();
}

function collectLines(page: any): BoxedLine[] {
  const out: BoxedLine[] = [];
  if (!page || !page.blocks) return out;
  for (const block of page.blocks) {
    if (!block || !block.paragraphs) continue;
    for (const para of block.paragraphs) {
      if (!para || !para.lines) continue;
      for (const line of para.lines) {
        if (!line || !line.words || line.words.length === 0) continue;
        const words: BoxedWord[] = line.words.map((w: any) => ({
          text: w.text,
          clean: cleanWord(w.text),
          x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1,
        })).filter((w: BoxedWord) => w.clean.length > 0 || /[A-Za-z0-9]/.test(w.text));
        if (words.length === 0) continue;
        out.push({
          words,
          text: line.text,
          x0: line.bbox.x0, y0: line.bbox.y0, x1: line.bbox.x1, y1: line.bbox.y1,
        });
      }
    }
  }
  out.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  return out;
}

/** Phrase from a slice of words, cleaned and joined. */
function cleanPhrase(words: BoxedWord[], start: number, len: number): string {
  return words.slice(start, start + len).map((w) => w.clean).join(' ').replace(/\s+/g, ' ').trim();
}

/** Find the index range of consecutive words in a line that match one of the label patterns. */
function findLabelRange(line: BoxedLine, patterns: RegExp[]): { start: number; end: number } | null {
  const n = line.words.length;
  for (let i = 0; i < n; i++) {
    for (let len = Math.min(4, n - i); len >= 1; len--) {
      const phrase = cleanPhrase(line.words, i, len);
      if (!phrase) continue;
      if (patterns.some((re) => re.test(phrase))) {
        return { start: i, end: i + len - 1 };
      }
    }
  }
  return null;
}

/** Group lines that share roughly the same vertical baseline into a single virtual row. */
function groupRows(lines: BoxedLine[], avgH: number): BoxedLine[][] {
  const rows: BoxedLine[][] = [];
  const tol = Math.max(avgH * 0.5, 6);
  for (const line of lines) {
    const cy = (line.y0 + line.y1) / 2;
    let placed = false;
    for (const row of rows) {
      const rcy = (row[0].y0 + row[0].y1) / 2;
      if (Math.abs(cy - rcy) <= tol) {
        row.push(line);
        placed = true;
        break;
      }
    }
    if (!placed) rows.push([line]);
  }
  // sort each row's lines left-to-right
  for (const row of rows) row.sort((a, b) => a.x0 - b.x0);
  // sort rows top-to-bottom by first line's y0
  rows.sort((a, b) => a[0].y0 - b[0].y0);
  return rows;
}

/** Merge the lines of a row into one flat word list (left-to-right) and a combined bbox. */
function rowWords(row: BoxedLine[]): { words: BoxedWord[]; x0: number; x1: number; y0: number; y1: number } {
  const words: BoxedWord[] = [];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const line of row) {
    words.push(...line.words);
    x0 = Math.min(x0, line.x0);
    x1 = Math.max(x1, line.x1);
    y0 = Math.min(y0, line.y0);
    y1 = Math.max(y1, line.y1);
  }
  return { words, x0, x1, y0, y1 };
}

/** A column detected on a header row: either a field to fill or an ignored column
 *  that still acts as a boundary between neighbouring columns. */
interface DetectedColumn {
  field: FieldKey | null; // null = ignored column (boundary only)
  start: number;
  end: number;
}

/** All columns (field labels + ignored labels) found within a flat word list,
 *  sorted left-to-right with overlaps resolved. */
function allColumnsInWords(words: BoxedWord[]): DetectedColumn[] {
  const found: DetectedColumn[] = [];
  const makeLine = (w: BoxedWord[]) => ({ words: w, text: '', x0: 0, y0: 0, x1: 0, y1: 0 });
  for (const field of FIELD_KEYS) {
    const range = findLabelRange(makeLine(words), FIELD_LABEL_REGEX[field]);
    if (range) found.push({ field, start: range.start, end: range.end });
  }
  // Ignored columns: scan for their phrases too.
  for (let i = 0; i < words.length; i++) {
    for (let len = Math.min(3, words.length - i); len >= 1; len--) {
      const phrase = cleanPhrase(words, i, len);
      if (!phrase) continue;
      if (isIgnoredColumnPhrase(phrase)) {
        found.push({ field: null, start: i, end: i + len - 1 });
        break;
      }
    }
  }
  found.sort((a, b) => a.start - b.start);
  const claimed: boolean[] = new Array(words.length).fill(false);
  const result: DetectedColumn[] = [];
  for (const f of found) {
    let overlap = false;
    for (let i = f.start; i <= f.end; i++) if (claimed[i]) { overlap = true; break; }
    if (overlap) continue;
    for (let i = f.start; i <= f.end; i++) claimed[i] = true;
    result.push(f);
  }
  return result.sort((a, b) => a.start - b.start);
}

/** Extract fields using word positions — handles labels-on-top, values-beneath layouts. */
function extractFieldsFromLayout(page: any): DraftFields {
  const lines = collectLines(page);
  const draft = emptyDraft();
  if (lines.length === 0) return draft;

  const avgH = lines.reduce((s, l) => s + Math.max(1, l.y1 - l.y0), 0) / lines.length;
  const rows = groupRows(lines, avgH);
  const maxGap = avgH * 5;

  // Convert each row into a flat word list for easier label/column work.
  const flatRows = rows.map((row) => rowWords(row));

  for (let ri = 0; ri < flatRows.length; ri++) {
    const fr = flatRows[ri];
    const cols = allColumnsInWords(fr.words);
    const fieldCols = cols.filter((c) => c.field !== null);
    if (fieldCols.length === 0) continue;

    // Compute each column's horizontal span using midpoints between adjacent columns.
    const columns = cols.map((col, idx) => {
      const startX = fr.words[col.start].x0;
      const endXLabel = fr.words[col.end].x1;
      let endX: number;
      if (idx + 1 < cols.length) {
        const nextStart = fr.words[cols[idx + 1].start].x0;
        endX = (endXLabel + nextStart) / 2;
      } else {
        endX = fr.x1;
      }
      let startXCol: number;
      if (idx > 0) {
        startXCol = (fr.words[cols[idx - 1].end].x1 + startX) / 2;
      } else {
        startXCol = fr.x0;
      }
      return { ...col, x0: startXCol, x1: endX };
    });

    // Same-line values: text between a field column and the next column on the row.
    for (const col of columns) {
      if (col.field === null) continue;
      const nextStart = columns.find((c) => c.start > col.end)?.start ?? fr.words.length;
      const tailWords = fr.words.slice(col.end + 1, nextStart);
      if (tailWords.length > 0) {
        const tailText = tailWords.map((w) => w.text).join(' ').replace(/[.,;:\s]+$/, '').trim();
        const tailIsLabel = FIELD_KEYS.some((f) =>
          findLabelRange({ words: tailWords, text: '', x0: 0, y0: 0, x1: 0, y1: 0 }, FIELD_LABEL_REGEX[f]) !== null);
        if (tailText && !tailIsLabel && !draft[col.field]) {
          draft[col.field] = tailText;
        }
      }
    }

    // Values beneath: scan subsequent rows until a header row or a big gap.
    // Each value word is assigned to the column whose horizontal span contains its center.
    for (let vri = ri + 1; vri < flatRows.length; vri++) {
      const vrow = flatRows[vri];
      const gap = vrow.y0 - fr.y1;
      if (gap > maxGap) break;
      if (allColumnsInWords(vrow.words).some((c) => c.field !== null)) break; // next header row

      for (const col of columns) {
        if (col.field === null) continue;
        if (col.field !== 'lossFacts' && draft[col.field]) continue;
        const matched = vrow.words.filter((w) => {
          const cx = (w.x0 + w.x1) / 2;
          return cx >= col.x0 && cx <= col.x1;
        });
        const piece = matched.map((w) => w.text).join(' ').replace(/[.,;:\s]+$/, '').trim();
        if (piece) {
          if (col.field === 'lossFacts') {
            draft[col.field] = draft[col.field] ? `${draft[col.field]} ${piece}` : piece;
          } else if (!draft[col.field]) {
            draft[col.field] = piece;
          }
        }
      }
    }

    // Stacked single-label row: one field label fills the whole row and there are
    // no other columns -> value is the next non-header row's full text.
    if (fieldCols.length === 1 && fieldCols[0].field !== null && fieldCols[0].end === fr.words.length - 1) {
      const field = fieldCols[0].field;
      if (!draft[field]) {
        for (let vri = ri + 1; vri < flatRows.length; vri++) {
          const vrow = flatRows[vri];
          const gap = vrow.y0 - fr.y1;
          if (gap > maxGap) break;
          if (allColumnsInWords(vrow.words).some((c) => c.field !== null)) break;
          const val = vrow.words.map((w) => w.text).join(' ').replace(/[.,;:\s]+$/, '').trim();
          if (val) {
            draft[field] = val;
            break;
          }
        }
      }
    }
  }
  return draft;
}

// ----- Text-based fallback ("Label: value" on one line) -----

/** Extract claim fields from OCR text using flexible label patterns. */
function extractFieldsFromText(text: string): DraftFields {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const draft = emptyDraft();

  const findValue = (patterns: RegExp[]): string => {
    for (const line of lines) {
      for (const re of patterns) {
        const m = line.match(re);
        if (m && m[1] && m[1].trim()) return m[1].trim().replace(/[.,;:\s]+$/, '');
      }
    }
    return '';
  };

  const findMultiLine = (labelPatterns: RegExp[], stopPatterns: RegExp[]): string => {
    let collecting = false;
    let result = '';
    for (const line of lines) {
      if (!collecting) {
        for (const re of labelPatterns) {
          const m = line.match(re);
          if (m) {
            result = (m[1] || '').trim();
            collecting = true;
            break;
          }
        }
      } else {
        if (stopPatterns.some((sp) => sp.test(line))) break;
        result += ' ' + line.trim();
      }
    }
    return result.replace(/[.,;:\s]+$/, '').trim();
  };

  draft.policyNumber = findValue([
    /policy\s*(?:no\.?|number|#|num\.?)\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-\/\s]{2,})/i,
    /policy\s*[:#\-]\s*([A-Z0-9][A-Z0-9\-\/\s]{2,})/i,
    /(?:pol|p\/?no)\.?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-\/\s]{2,})/i,
  ]);

  draft.claimNumber = findValue([
    /claim\s*(?:no\.?|number|#|num\.?)\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-\/\s]{2,})/i,
    /claim\s*[:#\-]\s*([A-Z0-9][A-Z0-9\-\/\s]{2,})/i,
    /(?:clm|c\/?no)\.?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-\/\s]{2,})/i,
    /claim\s*#\s*([A-Z0-9][A-Z0-9\-\/]{2,})/i,
  ]);

  draft.dateOfLoss = findValue([
    /(?:date\s*of\s*loss|dol|loss\s*date)\s*[:#\-]?\s*(.{3,40})/i,
  ]);

  draft.dateReported = findValue([
    /(?:date\s*reported|report\s*date|reported\s*(?:on|date)?)\s*[:#\-]?\s*(.{3,40})/i,
  ]);

  draft.lossFacts = findMultiLine(
    [/(?:loss\s*facts|facts\s*of\s*loss|description\s*of\s*loss|loss\s*description|loss\s*details|loss\s*summary)\s*[:#\-]?\s*(.*)/i],
    [/^\s*(policy|claim|date|vehicle|driver|adjuster|loss\s*location|coverage)/i],
  );

  draft.vehicleInvolved = findValue([
    /(?:vehicle\s*involved|vehicle\s*(?:info|description)?|auto)\s*[:#\-]?\s*(.{2,70})/i,
  ]);

  draft.driverInvolved = findValue([
    /(?:driver\s*involved|driver\s*(?:name|info)?|operator)\s*[:#\-]?\s*(.{2,70})/i,
  ]);

  draft.adjusterName = findValue([
    /(?:adjuster\s*name|adjuster|claims\s*representative|claim\s*rep|rep\s*name)\s*[:#\-]?\s*([A-Za-z][A-Za-z\s.'\-]{2,50})/i,
  ]);

  draft.adjusterEmail = findValue([
    /(?:adjuster\s*email|email)\s*[:#\-]?\s*([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})/i,
    /([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})/i,
  ]);

  draft.adjusterPhone = findValue([
    /(?:adjuster\s*phone|adjuster\s*(?:tel|telephone)|phone|tel)\s*[:#\-]?\s*((?:\+?1\s*[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/i,
    /((?:\+?1\s*[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/,
  ]);

  return draft;
}

/** Merge layout-extracted fields with text-fallback for any blanks. */
function extractFields(text: string, page: any): DraftFields {
  const fromLayout = extractFieldsFromLayout(page);
  const fromText = extractFieldsFromText(text);
  const merged = emptyDraft();
  for (const key of FIELD_KEYS) {
    merged[key] = fromLayout[key] || fromText[key];
  }
  return merged;
}

export function ClaimsView() {
  const [imageData, setImageData] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claims, setClaims] = useState<ExtractedClaim[]>(loadClaims);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftFields | null>(null);
  const [rawText, setRawText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<any>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(claims)); } catch { /* ignore */ }
  }, [claims]);

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate().catch(() => {});
        workerRef.current = null;
      }
    };
  }, []);

  const handleImage = useCallback(async (dataUrl: string) => {
    setImageData(dataUrl);
    setError(null);
    setProcessing(true);
    try {
      const Tesseract = await import('tesseract.js');
      const worker = await Tesseract.createWorker('eng');
      workerRef.current = worker;
      const { data } = await worker.recognize(dataUrl, {}, { blocks: true });
      await worker.terminate();
      workerRef.current = null;

      const text = (data.text || '').trim();
      setRawText(text);
      setDraft(extractFields(text, data));
    } catch {
      setError('Could not read the image. Try a clearer photo or a different format.');
      setImageData(null);
    } finally {
      setProcessing(false);
    }
  }, []);

  const onFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => handleImage(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  }, [handleImage]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      if (!item) return;
      const file = item.getAsFile();
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => handleImage(reader.result as string);
      reader.readAsDataURL(file);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleImage]);

  const formatNote = (c: ExtractedClaim): string =>
    FIELD_KEYS.map((k) => `${FIELD_LABELS[k]}: ${(c as any)[k] || '—'}`).join('\n');

  const copyNote = (c: ExtractedClaim) => {
    navigator.clipboard.writeText(formatNote(c));
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const deleteClaim = (id: string) => setClaims((prev) => prev.filter((c) => c.id !== id));

  const saveDraft = () => {
    if (!draft) return;
    const note: ExtractedClaim = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...draft,
      rawText,
    };
    setClaims((prev) => [note, ...prev]);
    setDraft(null);
    setRawText('');
    setImageData(null);
  };

  const cancelDraft = () => {
    setDraft(null);
    setRawText('');
    setImageData(null);
  };

  const reRunOcr = () => {
    if (imageData) handleImage(imageData);
  };

  const updateField = (key: FieldKey, value: string) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  return (
    <div className="space-y-6">
      {/* Upload / paste zone */}
      <div className="card p-6">
        <div className="mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-olive-500 dark:text-olive-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-olive-50">Claims Photo Reader</h2>
        </div>

        <div
          className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-olive-300/70 bg-olive-50/40 px-6 py-10 text-center transition-colors hover:border-olive-400 hover:bg-olive-50/70 dark:border-olive-400/30 dark:bg-olive-500/5 dark:hover:bg-olive-500/10"
          onDragOver={(e) => { e.preventDefault(); }}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              const reader = new FileReader();
              reader.onload = () => handleImage(reader.result as string);
              reader.readAsDataURL(file);
            }
          }}
        >
          {imageData ? (
            <div className="flex flex-col items-center gap-3">
              <img src={imageData} alt="Preview" className="max-h-48 rounded-lg shadow-md" />
              <p className="text-sm text-slate-500 dark:text-olive-100/60">Reading the photo…</p>
            </div>
          ) : (
            <>
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-olive-100 text-olive-500 dark:bg-olive-500/15 dark:text-olive-300">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-olive-100/80">
                Paste a photo, drag one in, or click to upload
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-olive-200/40">
                We'll read all the key claim details for you
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn-primary mt-4 px-4 py-2 text-sm"
              >
                Choose photo
              </button>
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFile}
          />

          {processing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-white/80 backdrop-blur-sm dark:bg-olive-950/80">
              <Loader2 className="h-8 w-8 animate-spin text-olive-500 dark:text-olive-400" />
              <p className="text-sm font-medium text-slate-700 dark:text-olive-100/80">Reading photo…</p>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 dark:text-olive-200/40">
          <Clipboard className="h-3.5 w-3.5" />
          <span>Tip: take a screenshot of the claims document, then press Ctrl/Cmd+V to paste it here.</span>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </p>
        )}
      </div>

      {/* Editable draft form — review and correct before saving */}
      {draft && (
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-olive-500 dark:text-olive-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-olive-50">Review extracted details</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={reRunOcr}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-500 transition-colors hover:bg-olive-100 hover:text-olive-700 dark:text-olive-100/60 dark:hover:bg-olive-500/15 dark:hover:text-olive-200"
                title="Re-run text recognition"
              >
                <RotateCcw className="h-4 w-4" /> Re-read
              </button>
              <button
                onClick={cancelDraft}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-olive-100/60 dark:hover:bg-red-500/10"
              >
                <X className="h-4 w-4" /> Discard
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FIELD_KEYS.map((key) => (
              <div key={key} className={key === 'lossFacts' ? 'sm:col-span-2' : ''}>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-olive-200/50">
                  {FIELD_LABELS[key]}
                </label>
                {key === 'lossFacts' ? (
                  <textarea
                    value={draft[key]}
                    onChange={(e) => updateField(key, e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-olive-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition-colors focus:border-olive-400 focus:ring-2 focus:ring-olive-200 dark:border-olive-400/20 dark:bg-olive-800 dark:text-olive-100 dark:focus:ring-olive-500/20"
                  />
                ) : (
                  <input
                    type="text"
                    value={draft[key]}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="w-full rounded-lg border border-olive-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition-colors focus:border-olive-400 focus:ring-2 focus:ring-olive-200 dark:border-olive-400/20 dark:bg-olive-800 dark:text-olive-100 dark:focus:ring-olive-500/20"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Collapsible raw OCR text */}
          <details className="mt-4">
            <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-olive-600 dark:text-olive-200/40 dark:hover:text-olive-200">
              Show raw text from photo
            </summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-olive-900 dark:text-olive-100/50">
              {rawText || '(no text detected)'}
            </pre>
          </details>

          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={saveDraft}
              className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              <Save className="h-4 w-4" /> Save claim
            </button>
          </div>
        </div>
      )}

      {/* Results list */}
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-olive-200/50">
          Saved claims ({claims.length})
        </h3>

        {claims.length === 0 ? (
          <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
            <FileText className="mb-2 h-8 w-8 text-slate-300 dark:text-olive-200/30" />
            <p className="text-sm text-slate-400 dark:text-olive-200/40">No claims yet. Paste a photo above to get started.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {claims.map((c) => (
              <li key={c.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="rounded-lg border border-olive-200 bg-olive-50 px-3 py-2.5 dark:border-olive-500/20 dark:bg-olive-500/[0.06]">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-olive-900 dark:text-olive-100/80">
                        {formatNote(c)}
                      </p>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 dark:text-olive-200/40">
                      {new Date(c.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => copyNote(c)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-olive-100 hover:text-olive-700 dark:hover:bg-olive-500/15 dark:hover:text-olive-200"
                      aria-label="Copy note"
                    >
                      {copiedId === c.id ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => deleteClaim(c.id)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                      aria-label="Delete claim"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
