type Props = { en: string; ta: string; note?: string };

export default function PageTitle({ en, ta, note }: Props) {
  return (
    <header className="border-b border-rule pt-8 pb-5">
      <p className="font-tamil text-sm text-muted">{ta}</p>
      <h1 className="font-display text-4xl font-medium tracking-tight md:text-5xl">{en}</h1>
      {note && <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-muted">{note}</p>}
    </header>
  );
}
