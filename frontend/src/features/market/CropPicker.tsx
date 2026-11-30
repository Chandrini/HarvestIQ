const featuredCrops = [
  { name: "Coconut", matches: /^coconut$/i },
  { name: "Gooseberry", matches: /gooseberry|\bamla\b|nelli/i },
  { name: "Cucumber", matches: /cucumber|cucumbar|kheera/i },
];

type Props = {
  crops: string[];
  selected: string;
  onSelect: (crop: string) => void;
};

export default function CropPicker({ crops, selected, onSelect }: Props) {
  const featured = featuredCrops.flatMap(({ name, matches }) => {
    const value = crops.find((crop) => matches.test(crop));
    return value ? [{ name, value }] : [];
  });
  const others = crops.filter((crop) => !featured.some(({ value }) => value === crop));

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Choose crop">
      {featured.map(({ name, value }) => (
        <button
          key={value}
          type="button"
          aria-pressed={selected === value}
          onClick={() => onSelect(value)}
          className={`min-h-11 rounded-md border px-3 text-sm font-semibold sm:px-4 ${selected === value ? "border-forest bg-forest text-white" : "border-rule bg-white text-forest hover:bg-paper-2"}`}
        >
          {name}
        </button>
      ))}
      {others.length > 0 && (
        <select
          aria-label={featured.length ? "More crops" : "Choose crop"}
          value={others.includes(selected) ? selected : ""}
          onChange={(event) => { if (event.target.value) onSelect(event.target.value); }}
          className="min-h-11 max-w-full rounded-md border border-rule bg-white px-2 text-sm text-forest"
        >
          <option value="" disabled>{featured.length ? "More crops" : "Choose crop"}</option>
          {others.map((crop) => <option key={crop} value={crop}>{crop}</option>)}
        </select>
      )}
    </div>
  );
}
