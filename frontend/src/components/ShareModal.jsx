import { useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";

export function ShareModal({ isOpen, onClose, shareData, loading, error, onGenerateShare }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const shareUrl = shareData?.share_token
    ? `${window.location.origin}/shared/${shareData.share_token}`
    : shareData?.share_url || "";

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions restricted
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="share-modal-title">
      <div className="modal-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Share2 size={18} color="var(--brand-primary)" />
            <h3 id="share-modal-title" className="display-font" style={{ margin: 0, fontSize: "1.28rem" }}>
              Share This Itinerary
            </h3>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: "0 0 1rem", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
          Anyone with this link can view a read-only copy of this trip itinerary without signing in.
        </p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: "1rem" }}>
            <span>{error}</span>
          </div>
        )}

        {shareUrl ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="text"
                className="input"
                readOnly
                value={shareUrl}
                aria-label="Shareable itinerary link"
                onFocus={(e) => e.target.select()}
              />
              <button type="button" className="btn btn-primary" onClick={handleCopy}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            {shareData?.expires_at && (
              <span className="form-hint">
                Link expires on {new Date(shareData.expires_at).toLocaleDateString()}.
              </span>
            )}
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: "100%" }}
            onClick={onGenerateShare}
            disabled={loading}
          >
            {loading ? "Generating secure link..." : "Create Shareable Link"}
          </button>
        )}
      </div>
    </div>
  );
}
