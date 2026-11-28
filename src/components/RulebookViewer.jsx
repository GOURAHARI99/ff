import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Maximize2, X } from "lucide-react";
import { formatFileSize, loadLocalPdf } from "../lib/pdfStorage";

export default function RulebookViewer({
  title = "OFFICIAL PDF",
  pdfUrl = "",
  pdfName = "",
  pdfSize = 0,
  updatedAt = "",
  useLocalIdb = false,
  idbKey = "official-rulebook-pdf",
  emptyLabel = "NO PDF UPLOADED YET",
}) {
  const [localBlobUrl, setLocalBlobUrl] = useState("");
  const [localMeta, setLocalMeta] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl = "";

    async function resolveLocal() {
      if (pdfUrl || !useLocalIdb) {
        setLocalBlobUrl("");
        setLocalMeta(null);
        return;
      }
      try {
        const stored = await loadLocalPdf(idbKey);
        if (!active) return;
        if (stored?.blob) {
          createdUrl = URL.createObjectURL(stored.blob);
          setLocalBlobUrl(createdUrl);
          setLocalMeta({
            name: stored.name,
            size: stored.size,
            updatedAt: stored.updatedAt,
          });
        } else {
          setLocalBlobUrl("");
        }
      } catch {
        if (active) setLocalBlobUrl("");
      }
    }

    resolveLocal();

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [pdfUrl, useLocalIdb, updatedAt, idbKey]);

  const pdfSrc = pdfUrl || localBlobUrl;
  const resolvedName = pdfName || localMeta?.name || `${title}.pdf`;
  const resolvedSize = pdfSize || localMeta?.size || 0;
  const resolvedUpdated = updatedAt || localMeta?.updatedAt || "";

  return (
    <>
      <div className="pdf-console compact">
        <div className="pdf-toolbar">
          <div className="pdf-meta">
            <span className="pdf-badge">
              <FileText size={15} />
            </span>
            <div style={{ minWidth: 0 }}>
              <strong>{title}</strong>
              <small>
                {pdfSrc
                  ? [
                      resolvedName,
                      resolvedSize ? formatFileSize(resolvedSize) : null,
                      resolvedUpdated ? new Date(resolvedUpdated).toLocaleDateString() : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : emptyLabel}
              </small>
            </div>
          </div>

          {pdfSrc && (
            <div className="pdf-actions">
              <button type="button" className="pdf-btn" onClick={() => setFullscreen(true)} title="Read Fullscreen">
                <Maximize2 size={12} /> Full
              </button>
              <a className="pdf-btn" href={pdfSrc} target="_blank" rel="noreferrer" title="Open in new tab">
                <ExternalLink size={12} /> Open
              </a>
              <a className="pdf-btn primary" href={pdfSrc} download={resolvedName}>
                <Download size={12} /> PDF
              </a>
            </div>
          )}
        </div>

        <div className="pdf-frame-wrap compact">
          {pdfSrc ? (
            <iframe
              className="pdf-frame"
              title={`${title} PDF`}
              src={`${pdfSrc}#toolbar=0&navpanes=0&view=FitH`}
            />
          ) : (
            <div className="pdf-empty compact">
              <div className="pdf-empty-icon">
                <FileText size={20} />
              </div>
              <strong>{emptyLabel}</strong>
              <p>Upload this PDF from Admin Panel → Rule Book PDFs.</p>
            </div>
          )}
        </div>

        {pdfSrc && (
          <div className="pdf-mobile-footer">
            <button type="button" className="pdf-btn" onClick={() => setFullscreen(true)}>
              <Maximize2 size={12} /> Fullscreen Reader
            </button>
            <a className="pdf-btn primary" href={pdfSrc} download={resolvedName}>
              <Download size={12} /> Download PDF
            </a>
          </div>
        )}
      </div>

      {fullscreen && pdfSrc && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`${title} PDF Reader`}>
          <div className="modal-box">
            <div className="modal-head">
              <strong>
                {title} — {resolvedName}
              </strong>
              <div className="pdf-actions">
                <a className="pdf-btn primary" href={pdfSrc} download={resolvedName}>
                  <Download size={13} /> Download
                </a>
                <button type="button" className="pdf-btn" onClick={() => setFullscreen(false)}>
                  <X size={14} /> Close
                </button>
              </div>
            </div>
            <div className="modal-body-pdf">
              <iframe className="pdf-frame" title={`${title} Fullscreen`} src={`${pdfSrc}#toolbar=1&view=FitH`} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
