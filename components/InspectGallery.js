"use client";

import { useEffect, useRef, useState } from "react";

const SLIT = 168;

function safeSrc(src) {
  return typeof src === "string" && (src.startsWith("/media/") || src.startsWith("/uploads/")) ? src : "";
}

function tx(value, lang) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[lang] || value.es || "";
}

export default function InspectGallery({ items, lang, en, onOpen }) {
  const [index, setIndex] = useState(0);
  const frameRef = useRef(null);
  const slitRef = useRef(null);
  const slitImgRef = useRef(null);
  const slitNameRef = useRef(null);
  const wipeRef = useRef(null);
  const edgeRef = useRef(null);
  const indexRef = useRef(0);
  const itemsRef = useRef(items);
  const previewRef = useRef(1);
  const pointerRef = useRef(null);
  const busy = useRef(false);
  const drag = useRef({ x: 0, moved: false });
  const over = useRef(false);
  const wipeAnim = useRef(null);
  const listRef = useRef(null);
  const reel = items.map((item) => item.id).join("|");
  itemsRef.current = items;

  function paintSlit(itemIndex) {
    const list = itemsRef.current;
    const item = list[itemIndex];
    const img = slitImgRef.current;
    const name = slitNameRef.current;
    if (!item || !img) return;
    previewRef.current = itemIndex;
    const src = safeSrc(item.src);
    if (img.getAttribute("src") !== src) img.src = src;
    if (name) name.textContent = tx(item.caption, lang) || (en ? "El Naranjo Farm" : "Finca El Naranjo");
    const buttons = listRef.current ? listRef.current.querySelectorAll("button") : [];
    buttons.forEach((button, buttonIndex) => {
      button.classList.toggle("peek", buttonIndex === itemIndex && buttonIndex !== indexRef.current);
    });
  }

  function placeSlit(x) {
    const frame = frameRef.current;
    const slit = slitRef.current;
    const img = slitImgRef.current;
    if (!frame || !slit || !img || itemsRef.current.length < 2) return;
    const width = frame.clientWidth;
    const left = Math.max(0, Math.min(width - SLIT, x - SLIT / 2));
    slit.style.opacity = "1";
    slit.style.transform = `translate3d(${left}px, 0, 0)`;
    img.style.width = `${width}px`;
    img.style.height = `${frame.clientHeight}px`;
    img.style.transform = `translate3d(${-left}px, 0, 0)`;
  }

  useEffect(() => {
    wipeAnim.current?.cancel();
    indexRef.current = 0;
    setIndex(0);
    busy.current = false;
    if (wipeRef.current) wipeRef.current.style.visibility = "hidden";
    if (edgeRef.current) edgeRef.current.style.opacity = "0";
  }, [reel]);

  useEffect(() => {
    const list = itemsRef.current;
    if (!list.length) return;
    paintSlit((indexRef.current + 1) % list.length);
    const active = listRef.current?.querySelector("button.on");
    const scroller = listRef.current;
    if (!active || !scroller) return;
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight;
    if (wipeRef.current) wipeRef.current.style.visibility = "hidden";
    if (edgeRef.current) edgeRef.current.style.opacity = "0";
  }, [index, reel, lang, en]);

  function go(next, direction) {
    const list = itemsRef.current;
    if (!list.length || busy.current) return;
    const normalized = (next + list.length) % list.length;
    if (normalized === indexRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let forward = direction ? direction > 0 : normalized > indexRef.current;
    if (indexRef.current === list.length - 1 && normalized === 0) forward = true;
    if (indexRef.current === 0 && normalized === list.length - 1 && direction !== 1) forward = false;
    if (reduce) {
      indexRef.current = normalized;
      setIndex(normalized);
      return;
    }
    const wipe = wipeRef.current;
    const frame = frameRef.current;
    const item = list[normalized];
    if (!wipe || !frame || !item) {
      indexRef.current = normalized;
      setIndex(normalized);
      return;
    }
    busy.current = true;
    if (slitRef.current) slitRef.current.style.opacity = "0";
    wipe.src = safeSrc(item.src);
    wipe.style.visibility = "visible";
    const from = forward ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)";
    wipeAnim.current?.cancel();
    const anim = wipe.animate(
      [{ clipPath: from }, { clipPath: "inset(0 0 0 0)" }],
      { duration: 680, easing: "cubic-bezier(0.76, 0, 0.24, 1)", fill: "forwards" }
    );
    wipeAnim.current = anim;
    const edge = edgeRef.current;
    if (edge) {
      edge.style.opacity = "1";
      const travel = frame.clientWidth;
      edge.animate(
        forward
          ? [{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(${travel}px, 0, 0)` }]
          : [{ transform: `translate3d(${travel}px, 0, 0)` }, { transform: "translate3d(0, 0, 0)" }],
        { duration: 680, easing: "cubic-bezier(0.76, 0, 0.24, 1)", fill: "forwards" }
      );
    }
    anim.onfinish = () => {
      indexRef.current = normalized;
      busy.current = false;
      setIndex(normalized);
    };
  }

  useEffect(() => {
    const onKey = (event) => {
      if (!over.current) return;
      if (event.key === "ArrowRight") go(indexRef.current + 1, 1);
      if (event.key === "ArrowLeft") go(indexRef.current - 1, -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reel]);

  function move(event) {
    if (busy.current) return;
    const frame = frameRef.current;
    if (!frame) return;
    const box = frame.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const inside = x >= 0 && y >= 0 && x <= box.width && y <= box.height;
    if (!inside) {
      pointerRef.current = null;
      if (slitRef.current) slitRef.current.style.opacity = "0";
      return;
    }
    pointerRef.current = x;
    placeSlit(x);
  }

  function leave() {
    over.current = false;
    pointerRef.current = null;
    if (slitRef.current) slitRef.current.style.opacity = "0";
    paintSlit((indexRef.current + 1) % Math.max(itemsRef.current.length, 1));
  }

  const safeIndex = Math.min(index, Math.max(items.length - 1, 0));
  const current = items[safeIndex] || null;
  if (!current) return null;

  return (
    <div className="inspect">
      <div className="inspect-meta">
        <span>{tx(current.caption, lang) || (en ? "El Naranjo Farm" : "Finca El Naranjo")}</span>
        <span>
          {String(safeIndex + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
        </span>
      </div>
      <div className="inspect-stage">
        <div
          className="inspect-frame"
          ref={frameRef}
          onMouseEnter={() => {
            over.current = true;
          }}
          onMouseMove={move}
          onMouseLeave={leave}
          onPointerDown={(event) => {
            drag.current = { x: event.clientX, moved: false };
          }}
          onPointerUp={(event) => {
            const dx = event.clientX - drag.current.x;
            if (Math.abs(dx) > 48) {
              drag.current.moved = true;
              go(dx < 0 ? indexRef.current + 1 : indexRef.current - 1, dx < 0 ? 1 : -1);
            }
          }}
          onClick={() => {
            if (drag.current.moved || busy.current) return;
            onOpen(indexRef.current);
          }}
        >
          <img className="base" src={safeSrc(current.src)} alt={tx(current.caption, lang)} draggable="false" />
          <div className="slit" ref={slitRef}>
            <img ref={slitImgRef} alt="" draggable="false" />
            <span className="slit-name" ref={slitNameRef} />
          </div>
          <img className="wipe" ref={wipeRef} alt="" draggable="false" />
          <span className="wipe-edge" ref={edgeRef} />
          <span className="bracket tl" />
          <span className="bracket tr" />
          <span className="bracket bl" />
          <span className="bracket br" />
          <button className="inspect-arrow prev" type="button" aria-label={en ? "Previous" : "Anterior"} onClick={(event) => { event.stopPropagation(); go(indexRef.current - 1, -1); }}>
            ‹
          </button>
          <button className="inspect-arrow next" type="button" aria-label={en ? "Next" : "Siguiente"} onClick={(event) => { event.stopPropagation(); go(indexRef.current + 1, 1); }}>
            ›
          </button>
        </div>
        <ol className="inspect-index" ref={listRef}>
          {items.map((item, itemIndex) => (
            <li key={item.id || item.src}>
              <button
                type="button"
                className={itemIndex === safeIndex ? "on" : ""}
                onMouseEnter={() => {
                  paintSlit(itemIndex === indexRef.current ? (indexRef.current + 1) % items.length : itemIndex);
                  if (pointerRef.current != null) placeSlit(pointerRef.current);
                }}
                onMouseLeave={() => {
                  paintSlit((indexRef.current + 1) % items.length);
                  if (pointerRef.current != null) placeSlit(pointerRef.current);
                }}
                onClick={() => go(itemIndex, itemIndex > indexRef.current ? 1 : -1)}
              >
                <span>{String(itemIndex + 1).padStart(2, "0")}</span>
                <span>{tx(item.caption, lang) || (en ? "El Naranjo Farm" : "Finca El Naranjo")}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
