"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Active,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS, getEventCoordinates, type Coordinates } from "@dnd-kit/utilities";
import { PENDING_CODE, getPair, type ThreadPair } from "@/data/threads";
import { flyItems } from "@/lib/flight";
import { threadActions, useThreadStore, type Palette } from "@/lib/store";
import { ArrowLeftIcon, CloseIcon, GripIcon, HeartIcon, PlusIcon, TrashIcon } from "./Icons";
import { swatchProps } from "./swatch";

// ---- drag ids --------------------------------------------------------------
// saved::<pairId>               a row in the saved tray
// saved::<pairId>::drawer       the same shade in the floating drawer
// chip::<paletteId>::<pairId>   a color inside a palette
// palette::<paletteId>          a palette card (drop target)
type DragRef =
  | { kind: "saved"; pairId: string; inDrawer: boolean }
  | { kind: "chip"; paletteId: string; pairId: string }
  | { kind: "palette"; paletteId: string };

const savedId = (pairId: string, inDrawer = false) => `saved::${pairId}${inDrawer ? "::drawer" : ""}`;
const chipId = (paletteId: string, pairId: string) => `chip::${paletteId}::${pairId}`;
const paletteDropId = (paletteId: string) => `palette::${paletteId}`;

function parseId(id: string | number): DragRef | null {
  const [kind, a, b] = String(id).split("::");
  if (kind === "saved" && a) return { kind, pairId: a, inDrawer: b === "drawer" };
  if (kind === "chip" && a && b) return { kind, paletteId: a, pairId: b };
  if (kind === "palette" && a) return { kind, paletteId: a };
  return null;
}

/**
 * Pick the palette under the pointer, then the nearest chip inside it. Gaps between chips
 * no longer fall through to the palette itself (which used to send the color to the end).
 * Keyboard drags have no pointer, so they use the nearest target.
 */
const paletteCollision: CollisionDetection = (args) => {
  if (!args.pointerCoordinates) return closestCenter(args);
  const paletteHits = pointerWithin({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) => String(c.id).startsWith("palette::")),
  });
  const palette = paletteHits[0];
  if (!palette) return [];
  const paletteId = String(palette.id).slice("palette::".length);
  const chips = args.droppableContainers.filter((c) => String(c.id).startsWith(`chip::${paletteId}::`));
  if (!chips.length) return [palette];
  // Measure from the pointer, not the dragged item's center: a saved row is much wider than a
  // chip, so its center can sit far from where the user is pointing.
  const { x, y } = args.pointerCoordinates;
  const pointerRect = { left: x, right: x, top: y, bottom: y, width: 0, height: 0 };
  return closestCenter({ ...args, collisionRect: pointerRect, droppableContainers: chips });
};

/** How far (px) the saved list must scroll above the top of the screen before it docks. */
const DOCK_OFFSET = 96;

function isOverElement(el: HTMLElement | null, point: Coordinates | null) {
  if (!el || !point || !el.classList.contains("is-open")) return false;
  const r = el.getBoundingClientRect();
  return point.x >= r.left && point.x <= r.right && point.y >= r.top && point.y <= r.bottom;
}

/** Where a drop would land. Shared by the live preview and the drop itself so they always agree. */
interface DropTarget {
  paletteId: string;
  index: number;
  /** Reordering inside the same palette: the sortable animation shows the preview. */
  sameList: boolean;
  /** The color is already in this palette, so the drop does nothing. */
  duplicate: boolean;
}

/** Current pointer position during a drag (null for keyboard drags). */
function pointerOf({ activatorEvent, delta }: { activatorEvent: Event; delta: Coordinates }): Coordinates | null {
  const start = getEventCoordinates(activatorEvent);
  return start ? { x: start.x + delta.x, y: start.y + delta.y } : null;
}

function resolveDrop(
  active: Active,
  over: Over | null,
  palettes: Palette[],
  pointer: Coordinates | null,
): DropTarget | null {
  const from = parseId(active.id);
  const to = over ? parseId(over.id) : null;
  if (!over || !from || !to || from.kind === "palette" || to.kind === "saved") return null;
  const target = palettes.find((p) => p.id === to.paletteId);
  if (!target) return null;

  const sameList = from.kind === "chip" && from.paletteId === target.id;
  let index = target.colors.length;
  if (to.kind === "chip") {
    index = target.colors.indexOf(to.pairId);
    // Coming from elsewhere: drop after the chip when the pointer is past its middle.
    // Keyboard drags have no pointer, so fall back to the dragged item's center.
    const dragged = active.rect.current.translated;
    const x = pointer ? pointer.x : dragged ? dragged.left + dragged.width / 2 : null;
    if (!sameList && x !== null && x > over.rect.left + over.rect.width / 2) {
      index += 1;
    }
  } else if (sameList) {
    index = target.colors.length - 1;
  }
  const duplicate = !sameList && target.colors.includes(from.pairId);
  return { paletteId: target.id, index, sameList, duplicate };
}

const sameTarget = (a: DropTarget | null, b: DropTarget | null) =>
  a === b ||
  (!!a && !!b && a.paletteId === b.paletteId && a.index === b.index && a.duplicate === b.duplicate);

export function PaletteBoard() {
  const { saved, palettes } = useThreadStore();
  const [active, setActive] = useState<DragRef | null>(null);
  const [drop, setDrop] = useState<DropTarget | null>(null);
  const [pointerInDrawer, setPointerInDrawer] = useState(false);

  // ---- floating drawer: the saved list docks to the bottom once it scrolls out of view.
  const trayListRef = useRef<HTMLUListElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerListRef = useRef<HTMLUListElement>(null);
  const hasSaved = saved.length > 0;
  const [trayOutOfView, setTrayOutOfView] = useState(false);
  const [docked, setDocked] = useState(false);
  // Never dock or undock mid-drag: the shade being dragged would vanish from under the pointer.
  const wantDocked = trayOutOfView && hasSaved;
  if (!active && docked !== wantDocked) setDocked(wantDocked);

  useEffect(() => {
    const list = trayListRef.current;
    if (!list) return;
    const observer = new IntersectionObserver(
      ([entry]) => setTrayOutOfView(!entry.isIntersecting && entry.boundingClientRect.bottom <= DOCK_OFFSET),
      { rootMargin: `-${DOCK_OFFSET}px 0px 0px 0px` },
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, [hasSaved]);

  // Fly each shade between the tray and the drawer whenever the dock state changes.
  const prevDocked = useRef(docked);
  useLayoutEffect(() => {
    if (prevDocked.current === docked) return;
    prevDocked.current = docked;
    const tray = trayListRef.current;
    const drawer = drawerListRef.current;
    return docked ? flyItems(tray, drawer) : flyItems(drawer, tray);
  }, [docked]);

  // The drawer covers the palettes behind it, so dropping on it does nothing.
  const collisionDetection = useCallback<CollisionDetection>(
    (args) => (isOverElement(drawerRef.current, args.pointerCoordinates) ? [] : paletteCollision(args)),
    [],
  );
  const trackDrawerPointer = (pointer: Coordinates | null) => {
    const inside = isOverElement(drawerRef.current, pointer);
    setPointerInDrawer((prev) => (prev === inside ? prev : inside));
  };
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragStart = (event: DragStartEvent) => {
    setActive(parseId(event.active.id));
    trackDrawerPointer(getEventCoordinates(event.activatorEvent));
  };

  const onDragMove = (event: DragMoveEvent) => {
    trackDrawerPointer(pointerOf(event));
    const next = resolveDrop(event.active, event.over, palettes, pointerOf(event));
    setDrop((prev) => (sameTarget(prev, next) ? prev : next));
  };

  const clearDrag = () => {
    setActive(null);
    setDrop(null);
    setPointerInDrawer(false);
  };

  const onDragEnd = (event: DragEndEvent) => {
    clearDrag();
    const from = parseId(event.active.id);
    const target = resolveDrop(event.active, event.over, palettes, pointerOf(event));
    if (!from || from.kind === "palette" || !target || target.duplicate) return;

    if (from.kind === "saved") {
      threadActions.addToPalette(target.paletteId, from.pairId, target.index);
      return;
    }
    if (target.sameList) {
      const palette = palettes.find((p) => p.id === target.paletteId)!;
      if (palette.colors.indexOf(from.pairId) !== target.index) {
        threadActions.moveColor(target.paletteId, from.pairId, target.paletteId, target.index);
      }
      return;
    }
    threadActions.moveColor(from.paletteId, from.pairId, target.paletteId, target.index);
  };

  const activePair = active && active.kind !== "palette" ? getPair(active.pairId) : undefined;

  return (
    <>
      <div className="palettes-header">
        <div>
          <Link href="/" className="back-link">
            <ArrowLeftIcon /> Back to converter
          </Link>
          <p className="mono-label kicker">03 / MY PALETTES</p>
          <h1 className="page-title">Your thread palettes</h1>
          <p className="page-intro">
            Save shades from the library, group them into palettes and drag them into any order. Every color shows
            its DMC shade and the Anchor match together.
          </p>
        </div>
        <button type="button" className="primary-button" onClick={() => threadActions.createPalette()}>
          <PlusIcon /> New palette
        </button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        // The drawer sits in the auto-scroll zone at the bottom of the screen: don't scroll the
        // page just because a drag started (or rests) inside it.
        autoScroll={!pointerInDrawer}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragOver={onDragMove}
        onDragEnd={onDragEnd}
        onDragCancel={clearDrag}
      >
        <div className="palettes-workspace">
          <SavedTray saved={saved} listRef={trayListRef} docked={docked} />
          <div className="palette-list">
            {palettes.map((palette) => (
              <PaletteCard
                key={palette.id}
                palette={palette}
                saved={saved}
                drop={drop?.paletteId === palette.id ? drop : null}
              />
            ))}
            {palettes.length === 0 && (
              <div className="card empty-state">
                <p>No palettes yet.</p>
                <button type="button" className="primary-button" onClick={() => threadActions.createPalette()}>
                  <PlusIcon /> Create your first palette
                </button>
              </div>
            )}
          </div>
        </div>

        {hasSaved && <SavedDrawer saved={saved} open={docked} drawerRef={drawerRef} listRef={drawerListRef} />}
        {docked && <div className="drawer-spacer" aria-hidden="true" />}

        <DragOverlay dropAnimation={{ duration: 180, easing: "ease-out" }}>
          {activePair && active?.kind === "chip" && <ChipBody pair={activePair} lifted />}
          {activePair && active?.kind === "saved" &&
            (active.inDrawer ? <DrawerItemBody pair={activePair} lifted /> : <SavedRowBody pair={activePair} lifted />)}
        </DragOverlay>
      </DndContext>
    </>
  );
}

// ---- saved tray -------------------------------------------------------------

function SavedTray({
  saved,
  listRef,
  docked,
}: {
  saved: string[];
  listRef: Ref<HTMLUListElement>;
  docked: boolean;
}) {
  return (
    <section className={`card saved-tray ${docked ? "is-docked" : ""}`} aria-labelledby="saved-title">
      <div className="tray-heading">
        <div className="tray-kicker-row">
          <span className="mono-label kicker">SAVED SHADES</span>
          <span className="mono-label">{String(saved.length).padStart(2, "0")} SAVED</span>
        </div>
        <h2 id="saved-title" className="tray-title">
          Your saved colors
        </h2>
        <p className="muted-text">
          Tap the heart on any library card to save it here, then drag a shade into a palette.
        </p>
      </div>
      {saved.length ? (
        <ul ref={listRef} className="saved-list">
          {saved.map((id) => {
            const pair = getPair(id);
            return pair ? <SavedRow key={id} pair={pair} /> : null;
          })}
        </ul>
      ) : (
        <p className="empty-note">
          No saved colors yet. <Link href="/">Browse the library</Link> and tap the heart on a shade.
        </p>
      )}
    </section>
  );
}

function SavedRow({ pair }: { pair: ThreadPair }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: savedId(pair.id) });
  return (
    <li ref={setNodeRef} data-pair={pair.id} className={isDragging ? "is-placeholder" : ""}>
      <SavedRowBody pair={pair} handleProps={{ ...attributes, ...listeners }} />
    </li>
  );
}

function SavedRowBody({
  pair,
  handleProps,
  lifted = false,
}: {
  pair: ThreadPair;
  handleProps?: HTMLAttributes<HTMLButtonElement>;
  lifted?: boolean;
}) {
  return (
    <div className={`saved-row ${lifted ? "is-lifted" : ""}`}>
      <button
        type="button"
        className="drag-handle"
        aria-label={`Drag DMC ${pair.dmc.code} into a palette`}
        {...handleProps}
      >
        <GripIcon />
      </button>
      <span className="mini-swatches" aria-hidden="true">
        <span style={{ backgroundColor: pair.dmc.hex }} />
        <span {...swatchProps(pair.anchor)} />
      </span>
      <span className="saved-row-text">
        <span className="saved-row-codes">
          DMC {pair.dmc.code} · ANC {pair.anchor?.code ?? PENDING_CODE}
        </span>
        <span className="muted-text">
          {pair.dmc.name} · {pair.anchor?.name ?? "Anchor match pending"}
        </span>
      </span>
      {!lifted && (
        <button
          type="button"
          className="icon-button unsave"
          aria-label={`Remove DMC ${pair.dmc.code} from saved colors`}
          onClick={() => threadActions.toggleSaved(pair.id)}
        >
          <HeartIcon filled size={15} />
        </button>
      )}
    </div>
  );
}

// ---- floating drawer --------------------------------------------------------

function SavedDrawer({
  saved,
  open,
  drawerRef,
  listRef,
}: {
  saved: string[];
  open: boolean;
  drawerRef: Ref<HTMLElement>;
  listRef: Ref<HTMLUListElement>;
}) {
  return (
    <aside ref={drawerRef} className={`saved-drawer ${open ? "is-open" : ""}`} aria-label="Saved shades" inert={!open}>
      <div className="drawer-bg" aria-hidden="true" />
      <div className="drawer-content">
        <div className="drawer-heading">
          <span className="mono-label kicker">SAVED · </span>
          <span className="muted-text drawer-hint">Drag a shade onto a palette</span>
        </div>
        <ul ref={listRef} className="drawer-list">
          {saved.map((id) => {
            const pair = getPair(id);
            return pair ? <DrawerItem key={id} pair={pair} /> : null;
          })}
        </ul>
      </div>
    </aside>
  );
}

function DrawerItem({ pair }: { pair: ThreadPair }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: savedId(pair.id, true) });
  return (
    <li ref={setNodeRef} data-pair={pair.id} className={isDragging ? "is-placeholder" : ""}>
      <DrawerItemBody pair={pair} handleProps={{ ...attributes, ...listeners }} />
    </li>
  );
}

function DrawerItemBody({
  pair,
  handleProps,
  lifted = false,
}: {
  pair: ThreadPair;
  handleProps?: HTMLAttributes<HTMLButtonElement>;
  lifted?: boolean;
}) {
  return (
    <div className={`drawer-item ${lifted ? "is-lifted" : ""}`}>
      <button
        type="button"
        className="drag-handle"
        aria-label={`Drag DMC ${pair.dmc.code} into a palette`}
        {...handleProps}
      >
        <GripIcon />
      </button>
      <span className="mini-swatches" aria-hidden="true">
        <span style={{ backgroundColor: pair.dmc.hex }} />
        <span {...swatchProps(pair.anchor)} />
      </span>
      <span className="drawer-item-codes">
        <span>DMC {pair.dmc.code}</span>
        <span>ANC {pair.anchor?.code ?? PENDING_CODE}</span>
      </span>
    </div>
  );
}

// ---- palettes ---------------------------------------------------------------

function PaletteCard({ palette, saved, drop }: { palette: Palette; saved: string[]; drop: DropTarget | null }) {
  const { setNodeRef } = useDroppable({ id: paletteDropId(palette.id) });
  const addable = saved.filter((id) => !palette.colors.includes(id));
  const count = palette.colors.length;
  // Insertion marker for colors coming from the saved tray or another palette.
  const markerAt = drop && !drop.sameList && !drop.duplicate ? drop.index : -1;
  const state = drop ? (drop.duplicate ? "is-duplicate" : "is-over") : "";

  return (
    <section ref={setNodeRef} className={`card palette-card ${state}`} aria-label={palette.name}>
      <div className="palette-header">
        <div>
          <input
            className="palette-name"
            value={palette.name}
            aria-label="Palette name"
            onChange={(e) => threadActions.renamePalette(palette.id, e.target.value)}
          />
          <p className="mono-label">
            {String(count).padStart(2, "0")} {count === 1 ? "COLOR" : "COLORS"} · DMC + ANCHOR
          </p>
        </div>
        <div className="palette-actions">
          {drop?.duplicate ? (
            <span className="drag-hint duplicate-hint mono-label">ALREADY IN THIS PALETTE</span>
          ) : (
            <span className="drag-hint mono-label">
              <GripIcon /> {drop ? "RELEASE TO PLACE" : "DRAG TO REORDER"}
            </span>
          )}
          <button
            type="button"
            className="icon-button"
            aria-label={`Delete ${palette.name}`}
            onClick={() => {
              if (window.confirm(`Delete “${palette.name}”? This can't be undone.`)) {
                threadActions.deletePalette(palette.id);
              }
            }}
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      <SortableContext items={palette.colors.map((id) => chipId(palette.id, id))} strategy={rectSortingStrategy}>
        <ul className="palette-strip">
          {palette.colors.map((id, i) => {
            const pair = getPair(id);
            return pair ? (
              <SortableChip key={id} paletteId={palette.id} pair={pair} dropBefore={markerAt === i} />
            ) : null;
          })}
          <li className={`drop-slot ${markerAt === count ? "drop-before is-target" : ""}`}>
            <PlusIcon size={18} />
            <span>Drop a saved shade here</span>
            {addable.length > 0 && (
              <select
                aria-label={`Add a saved shade to ${palette.name}`}
                value=""
                onChange={(e) => e.target.value && threadActions.addToPalette(palette.id, e.target.value)}
              >
                <option value="">or pick one…</option>
                {addable.map((id) => {
                  const p = getPair(id)!;
                  return (
                    <option key={id} value={id}>
                      DMC {p.dmc.code} · {p.dmc.name}
                    </option>
                  );
                })}
              </select>
            )}
          </li>
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableChip({ paletteId, pair, dropBefore }: { paletteId: string; pair: ThreadPair; dropBefore: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: chipId(paletteId, pair.id),
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${isDragging ? "is-placeholder" : ""} ${dropBefore ? "drop-before" : ""}`}
    >
      <ChipBody
        pair={pair}
        handleProps={{ ...attributes, ...listeners }}
        onRemove={() => threadActions.removeFromPalette(paletteId, pair.id)}
      />
    </li>
  );
}

function ChipBody({
  pair,
  handleProps,
  onRemove,
  lifted = false,
}: {
  pair: ThreadPair;
  handleProps?: HTMLAttributes<HTMLButtonElement>;
  onRemove?: () => void;
  lifted?: boolean;
}) {
  return (
    <div className={`palette-chip ${lifted ? "is-lifted" : ""}`}>
      <div className="chip-top">
        <button type="button" className="drag-handle" aria-label={`Reorder DMC ${pair.dmc.code}`} {...handleProps}>
          <GripIcon style={{ transform: "rotate(90deg)" }} />
        </button>
        {onRemove && (
          <button type="button" className="chip-remove" aria-label={`Remove DMC ${pair.dmc.code}`} onClick={onRemove}>
            <CloseIcon size={14} />
          </button>
        )}
      </div>
      <div className="chip-colors" aria-hidden="true">
        <span className="swatch-grain" style={{ backgroundColor: pair.dmc.hex }} />
        <span {...swatchProps(pair.anchor, "swatch-grain")} />
      </div>
      <dl className="chip-codes">
        <div>
          <dt>
            <i style={{ backgroundColor: pair.dmc.hex }} />
            DMC
          </dt>
          <dd>{pair.dmc.code}</dd>
        </div>
        <div>
          <dt>
            <i {...swatchProps(pair.anchor)} />
            ANCHOR
          </dt>
          <dd>{pair.anchor?.code ?? PENDING_CODE}</dd>
        </div>
      </dl>
      <p className="chip-name">{pair.dmc.name}</p>
    </div>
  );
}
