import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, Clipboard, Loader2, Copy, Check, Trash2, ScanLine, RotateCcw, X, ImageIcon } from 'lucide-react';

const STORAGE_KEY = 'taskflow-reader-snaps';

interface Snapshot {
  id: string;
  createdAt: string;
  text: string;
  thumbnail: string;
}

function loadSnapshots(): Snapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Snapshot[]) : [];
  } catch {
    return [];
  }
}

export function ReaderView() {
  const [imageData, setImageData] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [hasResult, setHasResult] = useState(false);
  const [history, setHistory] = useState<Snapshot[]>(loadSnapshots);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<any>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); } catch { /* ignore */ }
  }, [history]);

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate().catch(() => {});
        workerRef.current = null;
      }
    };
  }, []);

  const runOcr = useCallback(async (dataUrl: string) => {
    setImageData(dataUrl);
    setError(null);
    setProcessing(true);
    setHasResult(false);
    try {
      const Tesseract = await import('tesseract.js');
      const worker = await Tesseract.createWorker('eng');
      workerRef.current = worker;
      const { data } = await worker.recognize(dataUrl);
      await worker.terminate();
      workerRef.current = null;
      const result = (data.text || '').trim();
      setText(result);
      setHasResult(true);
    } catch {
      setError('Could not read the image. Try a clearer photo or a different format.');
      setImageData(null);
    } finally {
      setProcessing(false);
    }
  }, []);

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => runOcr(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  }, [runOcr]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      if (!item) return;
      const file = item.getAsFile();
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => runOcr(reader.result as string);
      reader.readAsDataURL(file);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [runOcr]);

  const copyText = () => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const saveSnapshot = () => {
    if (!text || !imageData) return;
    const snap: Snapshot = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      text,
      thumbnail: imageData,
    };
    setHistory((prev) => [snap, ...prev]);
    reset();
  };

  const reset = () => {
    setImageData(null);
    setText('');
    setHasResult(false);
    setError(null);
  };

  const deleteSnapshot = (id: string) => setHistory((prev) => prev.filter((s) => s.id !== id));

  const copySnapshot = (s: Snapshot) => {
    navigator.clipboard.writeText(s.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Upload / paste zone */}
      <div className="card p-6">
        <div className="mb-4 flex items-center gap-2">
          <ScanLine className="h-5 w-5 text-olive-500 dark:text-olive-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-olive-50">Document Text Reader</h2>
        </div>

        <div
          className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-olive-300/70 bg-olive-50/40 px-6 py-10 text-center transition-colors hover:border-olive-400 hover:bg-olive-50/70 dark:border-olive-400/30 dark:bg-olive-500/5 dark:hover:bg-olive-500/10"
          onDragOver={(e) => { e.preventDefault(); }}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              const reader = new FileReader();
              reader.onload = () => runOcr(reader.result as string);
              reader.readAsDataURL(file);
            }
          }}
        >
          {imageData ? (
            <div className="flex flex-col items-center gap-3">
              <img src={imageData} alt="Preview" className="max-h-48 rounded-lg shadow-md" />
              <p className="text-sm text-slate-500 dark:text-olive-100/60">
                {processing ? 'Reading the document…' : 'Document loaded'}
              </p>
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
                We'll read the text from your document so you can copy it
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
            onChange={handleFile}
          />

          {processing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-white/80 backdrop-blur-sm dark:bg-olive-950/80">
              <Loader2 className="h-8 w-8 animate-spin text-olive-500 dark:text-olive-400" />
              <p className="text-sm font-medium text-slate-700 dark:text-olive-100/80">Reading text…</p>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 dark:text-olive-200/40">
          <Clipboard className="h-3.5 w-3.5" />
          <span>Tip: take a screenshot of any document, then press Ctrl/Cmd+V to paste it here.</span>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </p>
        )}
      </div>

      {/* Extracted text result */}
      {hasResult && (
        <div className="card p-6 animate-in">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-olive-500 dark:text-olive-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-olive-50">Extracted text</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => imageData && runOcr(imageData)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-500 transition-colors hover:bg-olive-100 hover:text-olive-700 dark:text-olive-100/60 dark:hover:bg-olive-500/15 dark:hover:text-olive-200"
                title="Re-run text recognition"
              >
                <RotateCcw className="h-4 w-4" /> Re-read
              </button>
              <button
                onClick={reset}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-olive-100/60 dark:hover:bg-red-500/10"
              >
                <X className="h-4 w-4" /> Discard
              </button>
            </div>
          </div>

          <div className="relative">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={12}
              className="w-full rounded-lg border border-olive-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-800 outline-none transition-colors focus:border-olive-400 focus:ring-2 focus:ring-olive-200 dark:border-olive-400/20 dark:bg-olive-800 dark:text-olive-100 dark:focus:ring-olive-500/20"
              placeholder="(no text detected)"
            />
          </div>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              onClick={copyText}
              className="btn-ghost flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy text'}
            </button>
            <button
              onClick={saveSnapshot}
              className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              <Clipboard className="h-4 w-4" /> Save to history
            </button>
          </div>
        </div>
      )}

      {/* History list */}
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-olive-200/50">
          Saved documents ({history.length})
        </h3>

        {history.length === 0 ? (
          <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
            <ImageIcon className="mb-2 h-8 w-8 text-slate-300 dark:text-olive-200/30" />
            <p className="text-sm text-slate-400 dark:text-olive-200/40">No saved documents yet. Paste a photo above to get started.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {history.map((s) => (
              <li key={s.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 gap-3">
                    <img src={s.thumbnail} alt="Document thumbnail" className="h-16 w-16 shrink-0 rounded-lg object-cover shadow-sm" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-olive-900 dark:text-olive-100/80">
                        {s.text || '(no text detected)'}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-400 dark:text-olive-200/40">
                        {new Date(s.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => copySnapshot(s)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-olive-100 hover:text-olive-700 dark:hover:bg-olive-500/15 dark:hover:text-olive-200"
                      aria-label="Copy text"
                    >
                      {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => deleteSnapshot(s.id)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                      aria-label="Delete document"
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
