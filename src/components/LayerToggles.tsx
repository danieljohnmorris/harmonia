import type { SynthLayer } from "../engine/audio";

interface LayerToggleProps {
  layers: Record<SynthLayer, boolean>;
  onToggle: (layer: SynthLayer) => void;
}

const LAYER_LABELS: Record<SynthLayer, string> = {
  chord: "KEYS",
  bass: "BASS",
  arp: "ARP",
  synth: "SYNTH",
};

export function LayerToggles({ layers, onToggle }: LayerToggleProps) {
  return (
    <div className="layer-toggles">
      <label className="module-label">LAYERS</label>
      <div className="layer-toggles__grid">
        {(Object.entries(LAYER_LABELS) as [SynthLayer, string][]).map(
          ([layer, label]) => (
            <button
              key={layer}
              className={`layer-btn ${
                layers[layer] ? "layer-btn--active" : ""
              }`}
              onClick={() => onToggle(layer)}
            >
              <span
                className={`layer-btn__led ${
                  layers[layer] ? "layer-btn__led--on" : ""
                }`}
              />
              {label}
            </button>
          )
        )}
      </div>
    </div>
  );
}
