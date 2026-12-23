export function Legal({ title, sections }: { title: string; sections: [string, React.ReactNode][] }) {
  return (
    <article className="wrap pb-24 pt-12 lg:pt-20">
      <h1 className="t1 !text-[clamp(2.2rem,8vw,3.75rem)]">{title}</h1>
      <div className="prose mt-10">{sections.map(([h, c]) => <section key={h}><h2>{h}</h2>{typeof c === "string" ? <p>{c}</p> : c}</section>)}<p className="small mt-12">Version du 24 décembre 2026</p></div>
    </article>
  );
}
