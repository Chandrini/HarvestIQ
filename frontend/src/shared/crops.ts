import groups from "../../../backend/app/services/crop_aliases.json" with { type: "json" };

const aliases = new Map<string, string>();
for (const [crop, names] of Object.entries(groups)) {
  for (const name of [crop, ...names]) aliases.set(name, crop);
}

export function cropKey(value: string) {
  const name = value.split(/ [–—-] /).at(-1)!.trim().toLowerCase().replace(/\s+/g, " ").replaceAll(" (", "(");
  return aliases.get(name) ?? name;
}
