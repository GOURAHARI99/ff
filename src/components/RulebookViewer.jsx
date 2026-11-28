import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Maximize2, X } from "lucide-react";
import { formatFileSize, loadLocalRulebookPdf } from "../lib/pdfStorage";

export default function RulebookViewer({ settings }) {
  const [localBlobUrl, setLocalBlobUrl] = useState("");
  const [localMeta, setLocalMeta] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl = "";

    async function resolveLocal() {
      if (settings.rulebookPdfUrl) {
        setLocalBlobUrl("");
        setLocalMeta(null);
        return;
      }
      if (!settings.rulebookLocalIdb) {
        setLocalBlobUrl("");
        setLocalMeta(null);
        return;
      }
      try {
        const stored = await loadLocalRulebookPdf();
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
  }, [settings.rulebookPdfUrl, settings.rulebookLocalIdb, settings.rulebookUpdatedAt]);

  const pdfSrc = settings.rulebookPdfUrl || localBlobUrl;
  const pdfName = settings.rulebookPdfName || localMeta?.name || "WIPEOUT_Season_2_Rulebook.pdf";
  const pdfSize = settings.rulebookPdfSize || localMeta?.size || 0;
  const updatedAt = settings.rulebookUpdatedAt || localMeta?.updatedAt || "";

  return (
    <>
      <div className="pdf-console">
        <div className="pdf-toolbar">
          <div className="pdf-meta">
            <span className="pdf-badge">
              <FileText size={18} />
            </span>
            <div>
              <strong>{pdfSrc ? pdfName : "OFFICIAL RULE BOOK (PDF)"}</strong>
              <small>
                {pdfSrc
                  ? [
                      pdfSize ? formatFileSize(pdfSize) : null,
                      updatedAt ? `Updated ${new Date(updatedAt).toLocaleDateString()}` : "PDF Document Ready",
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "Waiting for organizer PDF upload"}
              </small>
            </div>
          </div>

          {pdfSrc && (
            <div className="pdf-actions">
              <button type="button" className="pdf-btn" onClick={() => setFullscreen(true)}>
                <Maximize2 size={14} /> Fullscreen
              </button>
              <a className="pdf-btn" href={pdfSrc} target="_blank" rel="noreferrer">
                <ExternalLink size={14} /> Open
              </a>
              <a className="pdf-btn primary" href={pdfSrc} download={pdfName}>
                <Download size={14} /> Download PDF
              </a>
            </div>
          )}
        </div>

        <div className="pdf-frame-wrap">
          {pdfSrc ? (
            <iframe
              className="pdf-frame"
              title="WIPEOUT Official Tournament Rule Book PDF"
              src={`${pdfSrc}#toolbar=1&navpanes=0&view=FitH`}
            />
          ) : (
            <div className="pdf-empty">
              <div className="pdf-empty-icon">
                <FileText size={28} />
              </div>
              <strong>NO PDF RULE BOOK UPLOADED YET</strong>
              <p>
                The tournament organizer can upload the official <code>.pdf</code> rule book from the Admin Console
                under <strong>Rule Book &amp; PDF</strong>. Once uploaded, it renders live right here for every squad.
              </p>
            </div>
          )}
        </div>

        {pdfSrc && (
          <div className="pdf-mobile-note">
            On mobile browsers where inline PDFs don&apos;t scroll, tap <strong>Open</strong> or{" "}
            <strong>Download PDF</strong> above.
          </div>
        )}
      </div>

      {fullscreen && pdfSrc && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Official Rule Book PDF Reader">
          <div className="modal-box">
            <div className="modal-head">
              <strong>{pdfName}</strong>
              <div className="pdf-actions">
                <a className="pdf-btn primary" href={pdfSrc} download={pdfName}>
                  <Download size={14} /> Download
                </a>
                <button type="button" className="pdf-btn" onClick={() => setFullscreen(false)}>
                  <X size={15} /> Close
                </button>
              </div>
            </div>
            <div className="modal-body-pdf">
              <iframe
                className="pdf-frame"
                title="WIPEOUT Official Rule Book PDF Fullscreen"
                src={`${pdfSrc}#toolbar=1&view=FitH`}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
