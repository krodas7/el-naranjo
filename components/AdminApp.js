"use client";

import { useEffect, useMemo, useState } from "react";
import { asset } from "../lib/asset";

const TABS = [
  ["portada", "Portada"],
  ["finca", "La finca"],
  ["proceso", "Proceso"],
  ["gente", "Gente"],
  ["variedades", "Variedades"],
  ["cifras", "Cifras"],
  ["lotes", "Lotes"],
  ["galeria", "Galería"],
  ["contacto", "Contacto"],
  ["mensajes", "Mensajes"],
];

const NAV_IDS = [
  ["finca", "La finca"],
  ["proceso", "Proceso"],
  ["variedades", "Variedades"],
  ["lotes", "Lotes"],
  ["galeria", "Galería"],
  ["contacto", "Contacto"],
];

const KNOWN = {
  "Lavado tradicional": "Traditional washed",
  "Cosecha en finca": "Current harvest",
};

function fingerprint(site) {
  if (!site) return "";
  const { inquiries, ...rest } = site;
  return JSON.stringify(rest);
}

function moveList(list, index, direction) {
  const target = index + direction;
  if (!Array.isArray(list) || target < 0 || target >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

function asBi(value) {
  if (value && typeof value === "object") return { es: value.es || "", en: value.en || "" };
  const text = typeof value === "string" ? value : "";
  return { es: text, en: KNOWN[text] || text };
}

function Bilingual({ label, value, onChange, rows }) {
  const current = asBi(value);
  const Field = rows ? "textarea" : "input";
  return (
    <div className="cms-field">
      <span>{label}</span>
      <div className="bi">
        <label>
          ES
          <Field rows={rows} value={current.es} onChange={(event) => onChange({ ...current, es: event.target.value })} />
        </label>
        <label>
          EN
          <Field rows={rows} value={current.en} onChange={(event) => onChange({ ...current, en: event.target.value })} />
        </label>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }) {
  return (
    <label className="cms-field">
      {label}
      <input value={value || ""} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function ImagePick({ label, value, gallery, onChange }) {
  return (
    <div className="cms-field">
      <span>{label}</span>
      <div className="pick">
        {value ? <img src={asset(value)} alt="" /> : <span className="pick-empty">Sin foto</span>}
        <select value={value || ""} onChange={(event) => onChange(event.target.value)}>
          <option value="">Sin foto</option>
          {(gallery || []).map((item) => (
            <option key={item.id || item.src} value={item.src}>
              {item.caption?.es || item.src}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function ItemCard({ title, children, onUp, onDown, onRemove, removeLabel = "Quitar" }) {
  return (
    <article className="editor-card">
      <header>
        <strong>{title}</strong>
        <div className="row-actions">
          {onUp ? (
            <button type="button" onClick={onUp}>
              Subir
            </button>
          ) : null}
          {onDown ? (
            <button type="button" onClick={onDown}>
              Bajar
            </button>
          ) : null}
          {onRemove ? (
            <button type="button" onClick={onRemove}>
              {removeLabel}
            </button>
          ) : null}
        </div>
      </header>
      {children}
    </article>
  );
}

export default function AdminApp() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [data, setData] = useState(null);
  const [baseline, setBaseline] = useState("");
  const [tab, setTab] = useState("portada");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const dirty = useMemo(() => fingerprint(data) !== baseline, [data, baseline]);

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store", credentials: "include" })
      .then((response) => response.json())
      .then(async (json) => {
        if (json.ok) {
          await load();
          setAuthed(true);
        }
        setReady(true);
      })
      .catch(() => setReady(true));
  }, []);

  useEffect(() => {
    const onLeave = (event) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  async function load() {
    const response = await fetch("/api/admin/content", { cache: "no-store", credentials: "include" });
    if (response.status === 401) {
      setAuthed(false);
      return;
    }
    const json = await response.json();
    setData(json);
    setBaseline(fingerprint(json));
  }

  async function login(event) {
    event.preventDefault();
    setLoginError("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        setLoginError("Clave incorrecta.");
        return;
      }
      await load();
      setAuthed(true);
      setPassword("");
    } catch {
      setLoginError("No se pudo entrar. Revisa la conexión.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    setAuthed(false);
    setData(null);
  }

  async function save(next) {
    const payload = next || data;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const saved = await response.json();
      if (!response.ok) {
        setError("No se pudo guardar.");
        return;
      }
      setData(saved);
      setBaseline(fingerprint(saved));
      setNotice("Cambios guardados. Ya se ven en el sitio.");
    } catch {
      setError("No se pudo guardar. La conexión se cortó.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(fileList) {
    const files = [...fileList];
    if (!files.length) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      const response = await fetch("/api/admin/upload", { method: "POST", body, credentials: "include" });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error === "size" ? "Cada foto debe pesar menos de 8 MB." : "Usa fotos JPG, PNG o WebP.");
        setBusy(false);
        return;
      }
      const next = { ...data, gallery: [...(data.gallery || []), ...json.items] };
      await save(next);
    } catch {
      setBusy(false);
      setError("No se pudieron subir las fotos.");
    }
  }

  async function markInquiry(id, read) {
    const response = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read }),
    });
    if (!response.ok) {
      setError("No se pudo actualizar el mensaje.");
      return;
    }
    const json = await response.json();
    setData((current) => ({ ...current, inquiries: json.inquiries || [] }));
  }

  async function deleteInquiry(id) {
    if (!window.confirm("¿Eliminar este mensaje?")) return;
    const response = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, delete: true }),
    });
    if (!response.ok) {
      setError("No se pudo eliminar el mensaje.");
      return;
    }
    const json = await response.json();
    setData((current) => ({ ...current, inquiries: json.inquiries || [] }));
  }

  if (!ready) return <div className="cms-root cms-loading">Abriendo el escritorio…</div>;

  if (!authed) {
    return (
      <div className="login" style={{ backgroundImage: `url(${asset("/media/path.jpg")})` }}>
        <form className="login-card" onSubmit={login}>
          <img src={asset("/media/logo.png")} alt="" />
          <p className="login-kicker">Finca El Naranjo</p>
          <h1>Escritorio</h1>
          <p>Desde aquí se edita todo el sitio: textos, fotos, cifras, lotes y mensajes.</p>
          <label className="cms-field">
            Clave
            <input type="password" value={password} autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} />
          </label>
          {loginError ? <p className="form-error">{loginError}</p> : null}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </div>
    );
  }

  if (!data) return <div className="cms-root cms-loading">Cargando el contenido…</div>;

  const unread = (data.inquiries || []).filter((item) => !item.read).length;

  return (
    <div className="cms-root">
      <div className="cms-shell">
        <aside className="cms-side">
          <a className="cms-brand" href={asset("/")} target="_blank" rel="noreferrer">
            <img src={asset("/media/logo.png")} alt="" />
            <span>
              <strong>El Naranjo</strong>
              <small>Escritorio</small>
            </span>
          </a>
          <nav>
            {TABS.map(([id, label]) => (
              <button key={id} className={tab === id ? "on" : ""} type="button" onClick={() => setTab(id)}>
                {label}
                {id === "mensajes" && unread ? <em>{unread}</em> : null}
              </button>
            ))}
          </nav>
          <div className="grow">
            <a href={asset("/")} target="_blank" rel="noreferrer">
              Ver el sitio
            </a>
            <button type="button" onClick={logout}>
              Salir
            </button>
          </div>
        </aside>
        <main className="cms-main">
          <div className="cms-top">
            <div>
              <p className="cms-kicker">Contenido del sitio</p>
              <h1>{TABS.find(([id]) => id === tab)?.[1]}</h1>
              {notice ? <div className="notice">{notice}</div> : null}
              {error ? <div className="form-error">{error}</div> : null}
            </div>
            <div className="cms-actions">
              <span className={dirty ? "dirty" : "clean"}>{dirty ? "Hay cambios sin guardar" : "Al día"}</span>
              <button className="btn dark" type="button" disabled={!dirty || busy} onClick={() => save()}>
                {busy ? "Guardando…" : "Guardar cambios"}
              </button>
            </div>
          </div>

          {tab === "portada" ? <Portada data={data} setData={setData} /> : null}
          {tab === "finca" ? <Finca data={data} setData={setData} /> : null}
          {tab === "proceso" ? <Proceso data={data} setData={setData} /> : null}
          {tab === "gente" ? <Gente data={data} setData={setData} /> : null}
          {tab === "variedades" ? <Variedades data={data} setData={setData} /> : null}
          {tab === "cifras" ? <Cifras data={data} setData={setData} /> : null}
          {tab === "lotes" ? <Lotes data={data} setData={setData} /> : null}
          {tab === "galeria" ? <Galeria data={data} setData={setData} upload={upload} busy={busy} /> : null}
          {tab === "contacto" ? <Contacto data={data} setData={setData} /> : null}
          {tab === "mensajes" ? <Mensajes data={data} markInquiry={markInquiry} deleteInquiry={deleteInquiry} /> : null}
        </main>
      </div>
    </div>
  );
}

function setGroup(data, setData, group, key, value) {
  setData({
    ...data,
    headings: { ...data.headings, [group]: { ...(data.headings?.[group] || {}), [key]: value } },
  });
}

function Portada({ data, setData }) {
  const hero = data.hero || {};
  const headings = data.headings || {};
  return (
    <>
      <section className="panel">
        <h2>Título de entrada</h2>
        <Bilingual label="Línea pequeña" value={hero.kicker} onChange={(kicker) => setData({ ...data, hero: { ...hero, kicker } })} />
        <Bilingual label="Título. La segunda línea va después de un salto." rows={3} value={hero.title} onChange={(title) => setData({ ...data, hero: { ...hero, title } })} />
        <Bilingual label="Texto" rows={4} value={hero.subtitle} onChange={(subtitle) => setData({ ...data, hero: { ...hero, subtitle } })} />
        <Bilingual label="Botón de lotes" value={headings.heroLots} onChange={(heroLots) => setData({ ...data, headings: { ...headings, heroLots } })} />
        <Bilingual label="Botón de escribir" value={headings.heroWrite} onChange={(heroWrite) => setData({ ...data, headings: { ...headings, heroWrite } })} />
        <p className="hint">Las fotos grandes de la portada se marcan en Galería, con la casilla Portada. Entran hasta cuatro.</p>
      </section>
      <section className="panel">
        <h2>Menú</h2>
        {(data.nav || []).map((item, index) => (
          <ItemCard
            key={`${item.id}-${index}`}
            title={item.es || "Enlace"}
            onUp={() => setData({ ...data, nav: moveList(data.nav, index, -1) })}
            onDown={() => setData({ ...data, nav: moveList(data.nav, index, 1) })}
            onRemove={() => setData({ ...data, nav: data.nav.filter((_, itemIndex) => itemIndex !== index) })}
          >
            <label className="cms-field">
              Sección
              <select
                value={item.id}
                onChange={(event) => {
                  const nav = data.nav.map((link, linkIndex) => (linkIndex === index ? { ...link, id: event.target.value } : link));
                  setData({ ...data, nav });
                }}
              >
                {NAV_IDS.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <Bilingual
              label="Nombre en el menú"
              value={item}
              onChange={(next) => {
                const nav = data.nav.map((link, linkIndex) => (linkIndex === index ? { ...link, es: next.es, en: next.en } : link));
                setData({ ...data, nav });
              }}
            />
          </ItemCard>
        ))}
        <button className="btn dark" type="button" onClick={() => setData({ ...data, nav: [...(data.nav || []), { id: "finca", es: "Nueva sección", en: "New section" }] })}>
          Agregar enlace
        </button>
      </section>
      <section className="panel">
        <h2>Cinta</h2>
        <p className="hint">Las palabras que se mueven debajo de la portada.</p>
        {(data.ticker || []).map((word, index) => (
          <ItemCard
            key={`${word}-${index}`}
            title={word || "Palabra"}
            onUp={() => setData({ ...data, ticker: moveList(data.ticker, index, -1) })}
            onDown={() => setData({ ...data, ticker: moveList(data.ticker, index, 1) })}
            onRemove={() => setData({ ...data, ticker: data.ticker.filter((_, itemIndex) => itemIndex !== index) })}
          >
            <Field
              label="Texto"
              value={word}
              onChange={(value) => {
                const ticker = data.ticker.map((item, itemIndex) => (itemIndex === index ? value : item));
                setData({ ...data, ticker });
              }}
            />
          </ItemCard>
        ))}
        <button className="btn dark" type="button" onClick={() => setData({ ...data, ticker: [...(data.ticker || []), "Nuevo"] })}>
          Agregar palabra
        </button>
      </section>
    </>
  );
}

function Finca({ data, setData }) {
  const about = data.about || {};
  const climate = data.climate || {};
  return (
    <>
      <section className="panel">
        <h2>Historia</h2>
        <Bilingual label="Encabezado" value={about.eyebrow} onChange={(eyebrow) => setData({ ...data, about: { ...about, eyebrow } })} />
        <Bilingual label="Título" value={about.title} onChange={(title) => setData({ ...data, about: { ...about, title } })} />
        <Bilingual label="Texto. Un salto de línea abre un párrafo nuevo." rows={8} value={about.body} onChange={(body) => setData({ ...data, about: { ...about, body } })} />
        <ImagePick label="Foto" gallery={data.gallery} value={about.image} onChange={(image) => setData({ ...data, about: { ...about, image } })} />
      </section>
      <section className="panel">
        <h2>El lugar</h2>
        <Bilingual label="Encabezado" value={climate.eyebrow} onChange={(eyebrow) => setData({ ...data, climate: { ...climate, eyebrow } })} />
        <Bilingual label="Frase grande" value={climate.quote} onChange={(quote) => setData({ ...data, climate: { ...climate, quote } })} />
        <Bilingual label="Texto" rows={4} value={climate.text} onChange={(text) => setData({ ...data, climate: { ...climate, text } })} />
        <ImagePick label="Foto de fondo" gallery={data.gallery} value={climate.image} onChange={(image) => setData({ ...data, climate: { ...climate, image } })} />
      </section>
    </>
  );
}

function Proceso({ data, setData }) {
  const process = data.process || {};
  const steps = process.steps || [];
  function setSteps(next) {
    setData({ ...data, process: { ...process, steps: next } });
  }
  return (
    <section className="panel">
      <h2>Del corte al secado</h2>
      <Bilingual label="Encabezado" value={process.eyebrow} onChange={(eyebrow) => setData({ ...data, process: { ...process, eyebrow } })} />
      <Bilingual label="Título" value={process.title} onChange={(title) => setData({ ...data, process: { ...process, title } })} />
      <Bilingual label="Introducción" rows={3} value={process.intro} onChange={(intro) => setData({ ...data, process: { ...process, intro } })} />
      <ImagePick label="Foto" gallery={data.gallery} value={process.image} onChange={(image) => setData({ ...data, process: { ...process, image } })} />
      {steps.map((step, index) => (
        <ItemCard key={index} title={`Paso ${index + 1}`} onUp={() => setSteps(moveList(steps, index, -1))} onDown={() => setSteps(moveList(steps, index, 1))} onRemove={() => setSteps(steps.filter((_, itemIndex) => itemIndex !== index))}>
          <Bilingual label="Título" value={step.title} onChange={(title) => setSteps(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, title } : item)))} />
          <Bilingual label="Detalle" rows={3} value={step.text} onChange={(text) => setSteps(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, text } : item)))} />
        </ItemCard>
      ))}
      <button className="btn dark" type="button" onClick={() => setSteps([...steps, { title: { es: "Nuevo paso", en: "New step" }, text: { es: "", en: "" } }])}>
        Agregar paso
      </button>
    </section>
  );
}

function Gente({ data, setData }) {
  const people = data.people || {};
  const cards = people.cards || [];
  function setCards(next) {
    setData({ ...data, people: { ...people, cards: next } });
  }
  return (
    <section className="panel">
      <h2>Quiénes lo hacen</h2>
      <Bilingual label="Encabezado" value={people.eyebrow} onChange={(eyebrow) => setData({ ...data, people: { ...people, eyebrow } })} />
      <Bilingual label="Título" value={people.title} onChange={(title) => setData({ ...data, people: { ...people, title } })} />
      <Bilingual label="Introducción" rows={3} value={people.intro} onChange={(intro) => setData({ ...data, people: { ...people, intro } })} />
      {cards.map((card, index) => (
        <ItemCard key={index} title={card.title?.es || `Ficha ${index + 1}`} onUp={() => setCards(moveList(cards, index, -1))} onDown={() => setCards(moveList(cards, index, 1))} onRemove={() => setCards(cards.filter((_, itemIndex) => itemIndex !== index))}>
          <ImagePick label="Foto" gallery={data.gallery} value={card.image} onChange={(image) => setCards(cards.map((item, itemIndex) => (itemIndex === index ? { ...item, image } : item)))} />
          <Bilingual label="Título" value={card.title} onChange={(title) => setCards(cards.map((item, itemIndex) => (itemIndex === index ? { ...item, title } : item)))} />
          <Bilingual label="Texto" rows={3} value={card.text} onChange={(text) => setCards(cards.map((item, itemIndex) => (itemIndex === index ? { ...item, text } : item)))} />
        </ItemCard>
      ))}
      <button className="btn dark" type="button" onClick={() => setCards([...cards, { image: "", title: { es: "Nueva ficha", en: "New card" }, text: { es: "", en: "" } }])}>
        Agregar ficha
      </button>
    </section>
  );
}

function Variedades({ data, setData }) {
  const varieties = data.varieties || [];
  return (
    <section className="panel">
      <h2>En el cafetal</h2>
      <Bilingual label="Encabezado de la sección" value={data.headings?.varieties?.eyebrow} onChange={(eyebrow) => setGroup(data, setData, "varieties", "eyebrow", eyebrow)} />
      <Bilingual label="Título de la sección" value={data.headings?.varieties?.title} onChange={(title) => setGroup(data, setData, "varieties", "title", title)} />
      {varieties.map((variety, index) => (
        <ItemCard
          key={`${variety.name}-${index}`}
          title={variety.name || `Variedad ${index + 1}`}
          onUp={() => setData({ ...data, varieties: moveList(varieties, index, -1) })}
          onDown={() => setData({ ...data, varieties: moveList(varieties, index, 1) })}
          onRemove={() => setData({ ...data, varieties: varieties.filter((_, itemIndex) => itemIndex !== index) })}
        >
          <Field label="Nombre" value={variety.name} onChange={(name) => setData({ ...data, varieties: varieties.map((item, itemIndex) => (itemIndex === index ? { ...item, name } : item)) })} />
          <Bilingual label="Texto" rows={3} value={variety.text} onChange={(text) => setData({ ...data, varieties: varieties.map((item, itemIndex) => (itemIndex === index ? { ...item, text } : item)) })} />
        </ItemCard>
      ))}
      <button className="btn dark" type="button" onClick={() => setData({ ...data, varieties: [...varieties, { name: "Nueva variedad", text: { es: "", en: "" } }] })}>
        Agregar variedad
      </button>
    </section>
  );
}

function Cifras({ data, setData }) {
  const stats = data.stats || [];
  return (
    <section className="panel">
      <h2>Números</h2>
      <p className="hint">La cifra de árboles del texto original cuenta cafetos del cafetal, no árboles de sombra. Puedes cambiar el número y la etiqueta.</p>
      {stats.map((stat, index) => (
        <ItemCard
          key={index}
          title={stat.label?.es || `Cifra ${index + 1}`}
          onUp={() => setData({ ...data, stats: moveList(stats, index, -1) })}
          onDown={() => setData({ ...data, stats: moveList(stats, index, 1) })}
          onRemove={() => setData({ ...data, stats: stats.filter((_, itemIndex) => itemIndex !== index) })}
        >
          <div className="cms-grid">
            <Field label="Número" value={stat.value} onChange={(value) => setData({ ...data, stats: stats.map((item, itemIndex) => (itemIndex === index ? { ...item, value } : item)) })} />
            <Field label="Sufijo" value={stat.suffix} onChange={(suffix) => setData({ ...data, stats: stats.map((item, itemIndex) => (itemIndex === index ? { ...item, suffix } : item)) })} />
          </div>
          <Bilingual label="Etiqueta" value={stat.label} onChange={(label) => setData({ ...data, stats: stats.map((item, itemIndex) => (itemIndex === index ? { ...item, label } : item)) })} />
        </ItemCard>
      ))}
      <button className="btn dark" type="button" onClick={() => setData({ ...data, stats: [...stats, { value: "0", suffix: "", label: { es: "Nueva cifra", en: "New figure" } }] })}>
        Agregar cifra
      </button>
    </section>
  );
}

function Lotes({ data, setData }) {
  const lots = data.lots || [];
  const statuses = data.statuses || {};
  function setLots(next) {
    setData({ ...data, lots: next });
  }
  return (
    <>
      <section className="panel">
        <h2>Introducción</h2>
        <Bilingual label="Encabezado" value={data.headings?.lots?.eyebrow} onChange={(eyebrow) => setGroup(data, setData, "lots", "eyebrow", eyebrow)} />
        <Bilingual label="Título" value={data.headings?.lots?.title} onChange={(title) => setGroup(data, setData, "lots", "title", title)} />
        <Bilingual label="Texto" rows={3} value={data.headings?.lots?.intro} onChange={(intro) => setGroup(data, setData, "lots", "intro", intro)} />
        <Bilingual label="Si no hay lotes visibles" rows={3} value={data.headings?.lots?.empty} onChange={(empty) => setGroup(data, setData, "lots", "empty", empty)} />
        <Bilingual label="Botón de cada lote" value={data.headings?.lots?.ask} onChange={(ask) => setGroup(data, setData, "lots", "ask", ask)} />
      </section>
      <section className="panel">
        <h2>Nombres de estado</h2>
        {Object.entries(statuses).map(([key, value]) => (
          <Bilingual key={key} label={key} value={value} onChange={(next) => setData({ ...data, statuses: { ...statuses, [key]: next } })} />
        ))}
      </section>
      {lots.map((lot, index) => (
        <article className="panel lot-edit" key={lot.id || index}>
          <header className="editor-head">
            <h2>{lot.variety || "Lote nuevo"}</h2>
            <div className="row-actions">
              <button type="button" onClick={() => setLots(moveList(lots, index, -1))}>
                Subir
              </button>
              <button type="button" onClick={() => setLots(moveList(lots, index, 1))}>
                Bajar
              </button>
              <button type="button" onClick={() => setLots(lots.filter((_, itemIndex) => itemIndex !== index))}>
                Eliminar
              </button>
            </div>
          </header>
          <div className="cms-grid">
            <Field label="No. de partida" value={lot.code} onChange={(code) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, code } : item)))} />
            <Field label="Variedad" value={lot.variety} onChange={(variety) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, variety } : item)))} />
            <Field label="Quintales" value={lot.qq} onChange={(qq) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, qq } : item)))} />
            <Field label="Precio" value={lot.price} onChange={(price) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, price } : item)))} />
            <label className="cms-field">
              Estado
              <select value={lot.status || "consulta"} onChange={(event) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, status: event.target.value } : item)))}>
                {Object.keys(statuses).map((key) => (
                  <option key={key} value={key}>
                    {statuses[key]?.es || key}
                  </option>
                ))}
              </select>
            </label>
            <label className="checks">
              <input type="checkbox" checked={lot.visible !== false} onChange={(event) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, visible: event.target.checked } : item)))} />
              Visible en el sitio
            </label>
          </div>
          <Bilingual label="Proceso" value={lot.process} onChange={(process) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, process } : item)))} />
          <Bilingual label="Cosecha" value={lot.harvest} onChange={(harvest) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, harvest } : item)))} />
          <Bilingual label="Nota" rows={4} value={lot.notes} onChange={(notes) => setLots(lots.map((item, itemIndex) => (itemIndex === index ? { ...item, notes } : item)))} />
        </article>
      ))}
      <button
        className="btn dark"
        type="button"
        onClick={() =>
          setLots([
            ...lots,
            {
              id: crypto.randomUUID(),
              code: "",
              variety: "Nuevo lote",
              process: { es: "Lavado tradicional", en: "Traditional washed" },
              harvest: { es: "", en: "" },
              qq: "",
              price: "",
              status: "consulta",
              visible: true,
              notes: { es: "", en: "" },
            },
          ])
        }
      >
        Agregar lote
      </button>
    </>
  );
}

function Galeria({ data, setData, upload, busy }) {
  const gallery = data.gallery || [];
  const categories = data.categories || [];
  function update(index, patch) {
    setData({ ...data, gallery: gallery.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)) });
  }
  return (
    <>
      <section className="panel">
        <h2>Título</h2>
        <Bilingual label="Encabezado" value={data.headings?.gallery?.eyebrow} onChange={(eyebrow) => setGroup(data, setData, "gallery", "eyebrow", eyebrow)} />
        <Bilingual label="Título" value={data.headings?.gallery?.title} onChange={(title) => setGroup(data, setData, "gallery", "title", title)} />
      </section>
      <section className="panel">
        <h2>Filtros</h2>
        {categories.map((category, index) => (
          <ItemCard
            key={category.id || index}
            title={category.es || "Filtro"}
            onUp={() => setData({ ...data, categories: moveList(categories, index, -1) })}
            onDown={() => setData({ ...data, categories: moveList(categories, index, 1) })}
            onRemove={() => setData({ ...data, categories: categories.filter((_, itemIndex) => itemIndex !== index) })}
          >
            <Bilingual
              label="Nombre"
              value={category}
              onChange={(next) => setData({ ...data, categories: categories.map((item, itemIndex) => (itemIndex === index ? { ...item, es: next.es, en: next.en } : item)) })}
            />
          </ItemCard>
        ))}
        <button
          className="btn dark"
          type="button"
          onClick={() => setData({ ...data, categories: [...categories, { id: `seccion-${categories.length + 1}`, es: "Nueva", en: "New" }] })}
        >
          Agregar filtro
        </button>
      </section>
      <label className="drop">
        <strong>Subir fotos</strong>
        <p>JPG, PNG o WebP, hasta 8 MB cada una. Se publican al subirlas.</p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={busy}
          onChange={(event) => {
            upload(event.target.files);
            event.target.value = "";
          }}
        />
      </label>
      <div className="gallery-admin">
        {gallery.map((item, index) => (
          <article className="g-row" key={item.id || index}>
            <img src={asset(item.src)} alt="" />
            <div>
              <Bilingual label="Pie de foto" value={item.caption} onChange={(caption) => update(index, { caption })} />
              <div className="checks">
                <label className="cms-field">
                  Sección
                  <select value={item.category || ""} onChange={(event) => update(index, { category: event.target.value })}>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.es}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <input type="checkbox" checked={item.visible !== false} onChange={(event) => update(index, { visible: event.target.checked })} />
                  Visible
                </label>
                <label>
                  <input type="checkbox" checked={Boolean(item.featured)} onChange={(event) => update(index, { featured: event.target.checked })} />
                  Portada
                </label>
                <div className="row-actions">
                  <button type="button" onClick={() => setData({ ...data, gallery: moveList(gallery, index, -1) })}>
                    Subir
                  </button>
                  <button type="button" onClick={() => setData({ ...data, gallery: moveList(gallery, index, 1) })}>
                    Bajar
                  </button>
                  <button type="button" onClick={() => setData({ ...data, gallery: gallery.filter((_, itemIndex) => itemIndex !== index) })}>
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Contacto({ data, setData }) {
  const contact = data.contact || {};
  const footer = data.footer || {};
  return (
    <>
      <section className="panel">
        <h2>Cómo escribir</h2>
        <Bilingual label="Encabezado" value={data.headings?.contact?.eyebrow} onChange={(eyebrow) => setGroup(data, setData, "contact", "eyebrow", eyebrow)} />
        <Bilingual label="Título" value={data.headings?.contact?.title} onChange={(title) => setGroup(data, setData, "contact", "title", title)} />
        <Bilingual label="Texto" rows={4} value={data.headings?.contact?.intro} onChange={(intro) => setGroup(data, setData, "contact", "intro", intro)} />
        <Bilingual label="Botón del mapa" value={data.headings?.contact?.map} onChange={(map) => setGroup(data, setData, "contact", "map", map)} />
        <Field label="Teléfono" value={contact.phone} onChange={(phone) => setData({ ...data, contact: { ...contact, phone } })} />
        <Field label="WhatsApp, solo números con código de país" value={contact.whatsapp} onChange={(whatsapp) => setData({ ...data, contact: { ...contact, whatsapp } })} />
        <Field label="Correo" value={contact.email} onChange={(email) => setData({ ...data, contact: { ...contact, email } })} />
        <Field label="Enlace del mapa" value={contact.maps} onChange={(maps) => setData({ ...data, contact: { ...contact, maps } })} />
        <Bilingual label="Lugar" value={contact.location} onChange={(location) => setData({ ...data, contact: { ...contact, location } })} />
      </section>
      <section className="panel">
        <h2>Pie de página</h2>
        <Field label="Nombre" value={footer.name} onChange={(name) => setData({ ...data, footer: { ...footer, name } })} />
        <Bilingual label="Línea" value={footer.line} onChange={(line) => setData({ ...data, footer: { ...footer, line } })} />
      </section>
    </>
  );
}

function Mensajes({ data, markInquiry, deleteInquiry }) {
  const list = data.inquiries || [];
  if (!list.length) return <div className="panel">Todavía no llegan mensajes del formulario.</div>;
  return list.map((item) => (
    <article className={`msg ${item.read ? "" : "unread"}`} key={item.id}>
      <header>
        <strong>
          {item.name}
          {item.read ? "" : " · nuevo"}
        </strong>
        <span>{item.createdAt ? new Date(item.createdAt).toLocaleString("es-GT", { dateStyle: "medium", timeStyle: "short" }) : ""}</span>
      </header>
      <p>{[item.company, item.country, item.email, item.phone, item.lot].filter(Boolean).join(" · ")}</p>
      <p>{item.message}</p>
      <div className="row-actions">
        <button type="button" onClick={() => markInquiry(item.id, !item.read)}>
          {item.read ? "Marcar como nuevo" : "Marcar leído"}
        </button>
        <button type="button" onClick={() => deleteInquiry(item.id)}>
          Eliminar
        </button>
      </div>
    </article>
  ));
}
