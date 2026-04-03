import { EXTENSIONS } from "../engine/harmony";
import type { ChordExtension } from "../engine/harmony";

interface ExtensionSelectorProps {
  extension: ChordExtension;
  onChange: (ext: ChordExtension) => void;
}

export function ExtensionSelector({
  extension,
  onChange,
}: ExtensionSelectorProps) {
  return (
    <div className="extension-selector">
      <label className="module-label">EXTENSIONS</label>
      <div className="extension-selector__options">
        {EXTENSIONS.map((ext) => (
          <button
            key={ext}
            className={`ext-btn ${ext === extension ? "ext-btn--active" : ""}`}
            onClick={() => onChange(ext)}
          >
            {ext}
          </button>
        ))}
      </div>
    </div>
  );
}
