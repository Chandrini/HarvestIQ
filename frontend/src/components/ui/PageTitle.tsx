type Props = { en: string; ta: string; note?: string };

export default function PageTitle({ en, ta, note }: Props) {
  return (
    <header className="field-cover">
      <p lang="ta" className="font-tamil text-sm">{ta}</p>
      <h1 className="font-display text-4xl font-medium tracking-tight md:text-5xl">{en}</h1>
      {note && <p className="mt-2 max-w-prose text-[15px] leading-relaxed">{note}</p>}
    </header>
  );
}
