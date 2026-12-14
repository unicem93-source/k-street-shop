import { SIZES, type Size } from '../data/products';

interface Props {
  value: Size | null;
  onChange: (size: Size) => void;
  error?: string;
}

/** Radio buttons styled as chips. Arrow keys move between sizes for free. */
export function SizePicker({ value, onChange, error }: Props) {
  return (
    <fieldset className="option-group" aria-describedby={error ? 'size-error' : undefined}>
      <legend>Size</legend>
      <div className="chip-row">
        {SIZES.map((size) => (
          <label key={size} className="chip">
            <input
              type="radio"
              name="size"
              value={size}
              checked={value === size}
              onChange={() => onChange(size)}
            />
            <span>{size}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id="size-error" className="field-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
