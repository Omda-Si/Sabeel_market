export function PageHeader({ kicker, title, lede, action }) {
  return (
    <header className="page-header">
      <div>
        {kicker ? <div className="kicker">{kicker}</div> : null}
        <h1 className="page-title">{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      {action || null}
    </header>
  );
}
