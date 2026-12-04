"use client";

import { useEffect, useMemo, useState } from "react";
import { asset } from "../lib/asset";

const TABS = [
  ["portada", "Portada"],
  ["textos", "Textos"],
  ["galeria", "Galería"],
  ["lotes", "Lotes"],
  ["mensajes", "Mensajes"],
];

function fingerprint(site) {
  if (!site) return "";
  const { inquiries, ...rest } = site;
  return JSON.stringify(rest);
}

function Bilingual({ label, value, onChange, rows }) {
  const current = value || { es: "", en: "" };
  const Field = rows ? "textarea" : "input";
  return (
    <div className="cms-field">
      <span>{label}</span>
      <div className="bi">
        <label>
          ES
          <Field rows={rows} value={current.es || ""} onChange={(event) => onChange({ ...current, es: event.target.value })} />
        </label>
        <label>
          EN
          <Field rows={rows} value={current.en || ""} onChange={(event) => onChange({ ...current, en: event.target.value })} />
        </label>
      </div>
    </div>
  );
}

function ImagePick({ label, value, gallery, onChange }) {
  return (
    <label className="cms-field">
      <span>{label}</span>
      <select value={value || ""} onChange={(event) => onChange(event.target.value)}>
        <option value="">Sin foto</option>
        {(gallery || []).map((item) => (
          <option key={item.id} value={item.src}>
            {item.caption?.es || item.src}
          </option>
        ))}
      </select>
    </label>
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
    const response = await fetch("/api/admin/content", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const saved = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError("No se pudo guardar.");
      return;
    }
    setData(saved);
    setBaseline(fingerprint(saved));
    setNotice("Cambios guardados.");
  }

  async function upload(fileList) {
    const files = [...fileList];
    if (!files.length) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    files.forEach((file) => body.append("files", file));
    const response = await fetch("/api/admin/upload", { method: "POST", body, credentials: "include" });
    const json = await response.json();
    if (!response.ok) {
      setBusy(false);
      setError(json.error === "size" ? "Cada foto debe pesar menos de 8 MB." : "Usa fotos JPG, PNG o WebP.");
      return;
    }
    const next = { ...data, gallery: [...(data.gallery || []), ...json.items] };
    await save(next);
  }

  async function markInquiry(id, read) {
    const response = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read }),
    });
    const json = await response.json();
    setData((current) => ({ ...current, inquiries: json.inquiries }));
  }

  async function deleteInquiry(id) {
    const response = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, delete: true }),
    });
    const json = await response.json();
    setData((current) => ({ ...current, inquiries: json.inquiries }));
  }

  if (!ready) {
    return <div className="cms-root" />;
  }

  if (!authed) {
    return (
      <div className="login" style={{ backgroundImage: `url(${asset("/media/path.jpg")})` }}>
        <form className="login-card" onSubmit={login}>
          <img src={asset("/media/logo.png")} alt="" />
          <h1>Escritorio de la finca</h1>
          <p>Aquí se publican fotos, lotes y los mensajes que llegan del sitio.</p>
          <label className="cms-field">
            Clave
            <input type="password" value={password} autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} />
          </label>
          {loginError ? <p className="form-error">{loginError}</p> : null}
          <button className="btn" type="submit">
            Entrar
          </button>
        </form>
      </div>
    );
  }

  if (!data) return <div className="cms-root" />;

  const unread = (data.inquiries || []).filter((item) => !item.read).length;

  return (
    <div className="cms-root">
      <div className="cms-shell">
        <aside className="cms-side">
          <img src={asset("/media/logo.png")} alt="" />
          <strong>El Naranjo</strong>
          <nav>
            {TABS.map(([id, label]) => (
              <button key={id} className={tab === id ? "on" : ""} type="button" onClick={() => setTab(id)}>
                {label}
                {id === "mensajes" && unread ? ` (${unread})` : ""}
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
              <h1>{TABS.find(([id]) => id === tab)?.[1]}</h1>
              {notice ? <div className="notice">{notice}</div> : null}
              {error ? <div className="form-error">{error}</div> : null}
            </div>
            <div className="cms-actions">
              {dirty ? <span>Hay cambios sin guardar</span> : <span>Al día</span>}
              <button className="btn dark" type="button" disabled={!dirty || busy} onClick={() => save()}>
                {busy ? "Guardando…" : "Guardar cambios"}
              </button>
            </div>
          </div>

          {tab === "portada" ? <Portada data={data} setData={setData} /> : null}
          {tab === "textos" ? <Textos data={data} setData={setData} /> : null}
          {tab === "galeria" ? <Galeria data={data} setData={setData} upload={upload} busy={busy} /> : null}
          {tab === "lotes" ? <Lotes data={data} setData={setData} /> : null}
          {tab === "mensajes" ? <Mensajes data={data} markInquiry={markInquiry} deleteInquiry={deleteInquiry} /> : null}
        </main>
      </div>
    </div>
  );
}

function Portada({ data, setData }) {
  const contact = data.contact || {};
  const hero = data.hero || {};
  return (
    <div className="cms-grid">
      <section className="panel">
        <h2>Contacto</h2>
        <label className="cms-field">
          Teléfono
          <input value={contact.phone || ""} onChange={(event) => setData({ ...data, contact: { ...contact, phone: event.target.value } })} />
        </label>
        <label className="cms-field">
          WhatsApp (solo números, con código de país)
          <input value={contact.whatsapp || ""} onChange={(event) => setData({ ...data, contact: { ...contact, whatsapp: event.target.value } })} />
        </label>
        <label className="cms-field">
          Correo
          <input value={contact.email || ""} onChange={(event) => setData({ ...data, contact: { ...contact, email: event.target.value } })} />
        </label>
        <label className="cms-field">
          Enlace del mapa
          <input value={contact.maps || ""} onChange={(event) => setData({ ...data, contact: { ...contact, maps: event.target.value } })} />
        </label>
        <Bilingual label="Lugar" value={contact.location} onChange={(location) => setData({ ...data, contact: { ...contact, location } })} />
      </section>
      <section className="panel">
        <h2>Portada</h2>
        <Bilingual label="Línea pequeña" value={hero.kicker} onChange={(kicker) => setData({ ...data, hero: { ...hero, kicker } })} />
        <Bilingual label="Título (segunda línea después de un salto)" rows={3} value={hero.title} onChange={(title) => setData({ ...data, hero: { ...hero, title } })} />
        <Bilingual label="Texto" rows={4} value={hero.subtitle} onChange={(subtitle) => setData({ ...data, hero: { ...hero, subtitle } })} />
        <p>Las fotos de la portada se eligen en Galería, con la casilla “Portada”.</p>
      </section>
    </div>
  );
}

function Textos({ data, setData }) {
  const about = data.about || {};
  const climate = data.climate || {};
  const process = data.process || {};
  const people = data.people || {};
  return (
    <>
      <section className="panel">
        <h2>La finca</h2>
        <Bilingual label="Encabezado" value={about.eyebrow} onChange={(eyebrow) => setData({ ...data, about: { ...about, eyebrow } })} />
        <Bilingual label="Título" value={about.title} onChange={(title) => setData({ ...data, about: { ...about, title } })} />
        <Bilingual label="Texto" rows={8} value={about.body} onChange={(body) => setData({ ...data, about: { ...about, body } })} />
        <ImagePick label="Foto" gallery={data.gallery} value={about.image} onChange={(image) => setData({ ...data, about: { ...about, image } })} />
      </section>
      <section className="panel">
        <h2>Microclima</h2>
        <Bilingual label="Encabezado" value={climate.eyebrow} onChange={(eyebrow) => setData({ ...data, climate: { ...climate, eyebrow } })} />
        <Bilingual label="Frase" value={climate.quote} onChange={(quote) => setData({ ...data, climate: { ...climate, quote } })} />
        <Bilingual label="Texto" rows={4} value={climate.text} onChange={(text) => setData({ ...data, climate: { ...climate, text } })} />
        <ImagePick label="Foto" gallery={data.gallery} value={climate.image} onChange={(image) => setData({ ...data, climate: { ...climate, image } })} />
      </section>
      <section className="panel">
        <h2>Proceso</h2>
        <Bilingual label="Encabezado" value={process.eyebrow} onChange={(eyebrow) => setData({ ...data, process: { ...process, eyebrow } })} />
        <Bilingual label="Título" value={process.title} onChange={(title) => setData({ ...data, process: { ...process, title } })} />
        <Bilingual label="Introducción" rows={3} value={process.intro} onChange={(intro) => setData({ ...data, process: { ...process, intro } })} />
        {(process.steps || []).map((step, index) => (
          <div key={index} className="lot-edit">
            <Bilingual
              label={`Paso ${index + 1}`}
              value={step.title}
              onChange={(title) => {
                const steps = process.steps.map((item, itemIndex) => (itemIndex === index ? { ...item, title } : item));
                setData({ ...data, process: { ...process, steps } });
              }}
            />
            <Bilingual
              label="Detalle"
              rows={3}
              value={step.text}
              onChange={(text) => {
                const steps = process.steps.map((item, itemIndex) => (itemIndex === index ? { ...item, text } : item));
                setData({ ...data, process: { ...process, steps } });
              }}
            />
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>Gente</h2>
        <Bilingual label="Encabezado" value={people.eyebrow} onChange={(eyebrow) => setData({ ...data, people: { ...people, eyebrow } })} />
        <Bilingual label="Título" value={people.title} onChange={(title) => setData({ ...data, people: { ...people, title } })} />
        <Bilingual label="Introducción" rows={3} value={people.intro} onChange={(intro) => setData({ ...data, people: { ...people, intro } })} />
        {(people.cards || []).map((card, index) => (
          <div key={index} className="lot-edit">
            <ImagePick
              label={`Foto ${index + 1}`}
              gallery={data.gallery}
              value={card.image}
              onChange={(image) => {
                const cards = people.cards.map((item, itemIndex) => (itemIndex === index ? { ...item, image } : item));
                setData({ ...data, people: { ...people, cards } });
              }}
            />
            <Bilingual
              label="Título"
              value={card.title}
              onChange={(title) => {
                const cards = people.cards.map((item, itemIndex) => (itemIndex === index ? { ...item, title } : item));
                setData({ ...data, people: { ...people, cards } });
              }}
            />
            <Bilingual
              label="Texto"
              rows={3}
              value={card.text}
              onChange={(text) => {
                const cards = people.cards.map((item, itemIndex) => (itemIndex === index ? { ...item, text } : item));
                setData({ ...data, people: { ...people, cards } });
              }}
            />
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>Variedades</h2>
        {(data.varieties || []).map((variety, index) => (
          <div key={index} className="lot-edit">
            <label className="cms-field">
              Nombre
              <input
                value={variety.name}
                onChange={(event) => {
                  const varieties = data.varieties.map((item, itemIndex) => (itemIndex === index ? { ...item, name: event.target.value } : item));
                  setData({ ...data, varieties });
                }}
              />
            </label>
            <Bilingual
              label="Texto"
              rows={3}
              value={variety.text}
              onChange={(text) => {
                const varieties = data.varieties.map((item, itemIndex) => (itemIndex === index ? { ...item, text } : item));
                setData({ ...data, varieties });
              }}
            />
            <button
              className="text-btn"
              type="button"
              onClick={() => setData({ ...data, varieties: data.varieties.filter((_, itemIndex) => itemIndex !== index) })}
            >
              Quitar
            </button>
          </div>
        ))}
        <button
          className="btn dark"
          type="button"
          onClick={() => setData({ ...data, varieties: [...(data.varieties || []), { name: "Nueva variedad", text: { es: "", en: "" } }] })}
        >
          Agregar variedad
        </button>
      </section>
      <section className="panel">
        <h2>Cifras</h2>
        {(data.stats || []).map((stat, index) => (
          <div key={index} className="cms-grid">
            <label className="cms-field">
              Número
              <input
                value={stat.value}
                onChange={(event) => {
                  const stats = data.stats.map((item, itemIndex) => (itemIndex === index ? { ...item, value: event.target.value } : item));
                  setData({ ...data, stats });
                }}
              />
            </label>
            <label className="cms-field">
              Sufijo
              <input
                value={stat.suffix || ""}
                onChange={(event) => {
                  const stats = data.stats.map((item, itemIndex) => (itemIndex === index ? { ...item, suffix: event.target.value } : item));
                  setData({ ...data, stats });
                }}
              />
            </label>
            <Bilingual
              label="Etiqueta"
              value={stat.label}
              onChange={(label) => {
                const stats = data.stats.map((item, itemIndex) => (itemIndex === index ? { ...item, label } : item));
                setData({ ...data, stats });
              }}
            />
          </div>
        ))}
      </section>
    </>
  );
}

function Galeria({ data, setData, upload, busy }) {
  function update(index, patch) {
    const gallery = data.gallery.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item));
    setData({ ...data, gallery });
  }
  function move(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= data.gallery.length) return;
    const gallery = [...data.gallery];
    const [item] = gallery.splice(index, 1);
    gallery.splice(target, 0, item);
    setData({ ...data, gallery });
  }
  return (
    <>
      <label className="drop">
        <strong>Subir fotos</strong>
        <p>JPG, PNG o WebP. Se guardan al subirlas.</p>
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
        {(data.gallery || []).map((item, index) => (
          <article className="g-row" key={item.id}>
            <img src={item.src} alt="" />
            <div>
              <Bilingual label="Pie de foto" value={item.caption} onChange={(caption) => update(index, { caption })} />
              <div className="checks">
                <label className="cms-field">
                  Sección
                  <select value={item.category} onChange={(event) => update(index, { category: event.target.value })}>
                    <option value="finca">Finca</option>
                    <option value="cosecha">Cosecha</option>
                    <option value="proceso">Proceso</option>
                    <option value="gente">Gente</option>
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
                  <button type="button" onClick={() => move(index, -1)}>
                    Subir
                  </button>
                  <button type="button" onClick={() => move(index, 1)}>
                    Bajar
                  </button>
                  <button type="button" onClick={() => setData({ ...data, gallery: data.gallery.filter((_, itemIndex) => itemIndex !== index) })}>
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

function Lotes({ data, setData }) {
  function update(index, patch) {
    const lots = data.lots.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item));
    setData({ ...data, lots });
  }
  return (
    <>
      <div className="hint">
        El reporte de bodega no traía partidas cargadas. Cuando tengas número de partida, quintales, precio y estado, publícalos aquí. Lo que dejes oculto no sale en el sitio.
      </div>
      {(data.lots || []).map((lot, index) => (
        <article className="lot-edit" key={lot.id}>
          <div className="cms-grid">
            <label className="cms-field">
              No. de partida
              <input value={lot.code || ""} onChange={(event) => update(index, { code: event.target.value })} />
            </label>
            <label className="cms-field">
              Variedad / producto
              <input value={lot.variety || ""} onChange={(event) => update(index, { variety: event.target.value })} />
            </label>
            <label className="cms-field">
              Proceso
              <input value={lot.process || ""} onChange={(event) => update(index, { process: event.target.value })} />
            </label>
            <label className="cms-field">
              Cosecha o fecha
              <input value={lot.harvest || ""} onChange={(event) => update(index, { harvest: event.target.value })} />
            </label>
            <label className="cms-field">
              Quintales
              <input value={lot.qq || ""} onChange={(event) => update(index, { qq: event.target.value })} />
            </label>
            <label className="cms-field">
              Precio
              <input value={lot.price || ""} onChange={(event) => update(index, { price: event.target.value })} />
            </label>
            <label className="cms-field">
              Estado
              <select value={lot.status || "consulta"} onChange={(event) => update(index, { status: event.target.value })}>
                <option value="consulta">Bajo consulta</option>
                <option value="disponible">Disponible</option>
                <option value="reservado">Reservado</option>
                <option value="agotado">Agotado</option>
              </select>
            </label>
            <label className="checks">
              <input type="checkbox" checked={lot.visible !== false} onChange={(event) => update(index, { visible: event.target.checked })} />
              Visible en el sitio
            </label>
          </div>
          <Bilingual label="Nota" rows={3} value={lot.notes} onChange={(notes) => update(index, { notes })} />
          <button className="text-btn" type="button" onClick={() => setData({ ...data, lots: data.lots.filter((_, itemIndex) => itemIndex !== index) })}>
            Eliminar lote
          </button>
        </article>
      ))}
      <button
        className="btn dark"
        type="button"
        onClick={() =>
          setData({
            ...data,
            lots: [
              ...(data.lots || []),
              {
                id: crypto.randomUUID(),
                code: "",
                variety: "",
                process: "Lavado tradicional",
                harvest: "",
                qq: "",
                price: "",
                status: "disponible",
                visible: true,
                notes: { es: "", en: "" },
              },
            ],
          })
        }
      >
        Agregar lote
      </button>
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
        <span>{new Date(item.createdAt).toLocaleString("es-GT", { dateStyle: "medium", timeStyle: "short" })}</span>
      </header>
      <p>
        {[item.company, item.country, item.email, item.phone, item.lot].filter(Boolean).join(" · ")}
      </p>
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
