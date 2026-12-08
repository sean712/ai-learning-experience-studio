"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  House,
  Landmark,
  Factory,
  ChartCandlestick,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Eye,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Flow of funds. Students show how money moves from savers to borrowers by the
// indirect route (through a bank) and the direct route (through financial
// markets) by dragging four labels into four slots (A to D) on a diagram.
//
// Interaction:
//   - Drag a chip into a slot or back to the tray (mouse, pen or touch). Dropping
//     onto a filled slot swaps the two chips.
//   - Or tap/click a chip, then tap/click a slot.
//   - Keyboard: Tab to a chip, Enter or Space to pick it up, Tab to a slot,
//     Enter to drop it there. Esc cancels.
// Nothing is saved: each page load starts fresh.
//
// The diagram is drawn in measured pixels (so lines, arrows and slots always
// line up without shrinking any text). Below COMPACT_BELOW pixels wide it
// switches to a stacked layout that suits phones.
// ---------------------------------------------------------------------------

// The four chips. The two security chips are interchangeable between C and D,
// so grading compares each chip's `kind` with the slot's `answer`.
const CHIPS = [
  { id: "deposit", label: "Deposit", kind: "deposit" },
  { id: "loan", label: "Loan", kind: "loan" },
  { id: "security-1", label: "Equity, bond or certificate", kind: "security" },
  { id: "security-2", label: "Equity, bond or certificate", kind: "security" },
];

// The four slots, with the accessible name, the correct kind of chip and the
// explanation shown after checking.
const SLOTS = [
  {
    key: "A",
    route: "from savers to bank",
    answer: "deposit",
    answerLabel: "Deposit",
    why: "Savers place their money with a bank as deposits.",
  },
  {
    key: "B",
    route: "from bank to firms",
    answer: "loan",
    answerLabel: "Loan",
    why: "The bank lends those funds to firms. This is indirect finance: the bank stands between savers and borrowers.",
  },
  {
    key: "C",
    route: "from financial markets to savers",
    answer: "security",
    answerLabel: "Equity, bond or certificate",
    why: "In return for their money, savers receive securities: shares (equity), bonds or certificates.",
  },
  {
    key: "D",
    route: "from firms to financial markets",
    answer: "security",
    answerLabel: "Equity, bond or certificate",
    why: "Firms raise money directly by issuing these securities in financial markets. This is direct finance.",
  },
];

// The arrangement that "Show answer" fills in.
const ANSWER_PLACEMENTS = { A: "deposit", B: "loan", C: "security-1", D: "security-2" };

const CHIP_BY_ID = Object.fromEntries(CHIPS.map((c) => [c.id, c]));
const SLOT_BY_KEY = Object.fromEntries(SLOTS.map((s) => [s.key, s]));
const EMPTY_PLACEMENTS = { A: null, B: null, C: null, D: null };

// Colours for the arrows (both meet the 3:1 contrast needed for graphics).
const GREEN = "#047857"; // money (funds)
const BLUE = "#1d4ed8"; // securities

const COMPACT_BELOW = 640; // px: narrower than this uses the stacked layout
const DRAG_THRESHOLD = 6; // px a pointer must move before a press becomes a drag
const EDGE = 56; // px from the top or bottom edge where a drag scrolls the page

// ---------------------------------------------------------------------------
// Geometry for the wide diagram, worked out from the measured width so nothing
// overlaps between 640px and the 920px maximum.
// ---------------------------------------------------------------------------
function wideGeometry(width) {
  const W = Math.max(width, COMPACT_BELOW);
  const NW = Math.min(160, Math.max(120, W * 0.18)); // top node width
  const NH = 104; // node height
  const TY = 80; // centre line of the top row
  const x1 = NW / 2 + 4; // savers
  const x2 = W / 2; // bank and financial markets
  const x3 = W - NW / 2 - 4; // firms
  const MW = Math.min(220, Math.max(170, W * 0.26)); // markets width
  const MY = 362; // centre of the markets node
  const BY = MY - 36; // blue (securities) lines enter the upper part of markets
  const GY = MY + 36; // green (funds) lines enter the lower part of markets
  const nodeBottom = TY + NH / 2;
  const gapTop = x2 - x1 - NW; // space between top-row nodes
  const gapBottom = x2 - MW / 2 - (x1 + 22); // space along the lower lines
  const SW = Math.min(160, gapTop - 20); // slot width on the top arrows
  const SWb = Math.min(160, gapBottom - 24); // slot width on the lower arrows
  const SH = 68; // slot height
  return {
    W,
    H: 452,
    NW,
    NH,
    TY,
    x1,
    x2,
    x3,
    MW,
    MY,
    BY,
    GY,
    nodeBottom,
    SW,
    SWb,
    SH,
    slots: {
      A: { x: (x1 + NW / 2 + x2 - NW / 2) / 2, y: TY, w: SW },
      B: { x: (x2 + NW / 2 + x3 - NW / 2) / 2, y: TY, w: SW },
      C: { x: (x1 + 22 + x2 - MW / 2) / 2, y: BY, w: SWb },
      D: { x: (x3 - 22 + x2 + MW / 2) / 2, y: BY, w: SWb },
    },
  };
}

// Absolute-position style for a box centred on a point (pixel coordinates).
function centredBox(x, y, w, h) {
  return { left: x - w / 2, top: y - h / 2, width: w, height: h };
}

// One node on the diagram: an icon in a tinted circle plus a title. The inline
// variant is a short horizontal card used in the stacked phone layout.
function NodeCard({ icon: Icon, title, subtitle, tint, inline = false }) {
  if (inline) {
    return (
      <div className="flex w-full items-center gap-3 rounded-xl border-2 border-slate-300 bg-white px-3 py-2 shadow-sm">
        <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${tint}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-sm font-bold uppercase tracking-wide text-slate-900">{title}</span>
        {subtitle && <span className="text-xs text-slate-600">{subtitle}</span>}
      </div>
    );
  }
  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border-2 border-slate-300 bg-white p-2 text-center shadow-sm">
      <span className={`flex h-10 w-10 items-center justify-center rounded-full ${tint}`}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="mt-1 text-sm font-bold uppercase tracking-wide text-slate-900">
        {title}
      </span>
      {subtitle && <span className="text-xs text-slate-600">{subtitle}</span>}
    </div>
  );
}

const NODES = {
  savers: { icon: House, title: "Savers", subtitle: "households", tint: "bg-emerald-100 text-emerald-800" },
  bank: { icon: Landmark, title: "Bank", subtitle: "intermediary", tint: "bg-violet-100 text-violet-800" },
  firms: { icon: Factory, title: "Firms", subtitle: "borrowers", tint: "bg-amber-100 text-amber-800" },
  markets: { icon: ChartCandlestick, title: "Financial markets", subtitle: "", tint: "bg-blue-100 text-blue-800" },
};

const FlowOfFunds = () => {
  // Which chip sits in each slot (null when empty). Chips not placed are in the tray.
  const [placements, setPlacements] = useState(EMPTY_PLACEMENTS);
  // A chip picked up by tap, click or keyboard, waiting to be placed.
  const [selected, setSelected] = useState(null);
  // Whether the current arrangement has been checked (shows marks and feedback).
  const [checked, setChecked] = useState(false);
  // Whether the student has checked at least once (unlocks "Show answer").
  const [hasChecked, setHasChecked] = useState(false);
  // The chip being dragged and where the pointer is, for the floating ghost.
  const [drag, setDrag] = useState(null);
  // The slot or tray under the pointer while dragging.
  const [hoverTarget, setHoverTarget] = useState(null);
  // Polite announcements for screen reader users.
  const [announcement, setAnnouncement] = useState("");
  // Measured width of the diagram area (starts at a typical desktop width).
  const [width, setWidth] = useState(880);

  const diagramRef = useRef(null);
  const chipRefs = useRef({});
  const dragRef = useRef(null); // live pointer-drag bookkeeping
  const suppressClickRef = useRef(false); // swallow the click that ends a drag
  const placementsRef = useRef(placements); // latest placements, for pointer handlers
  placementsRef.current = placements;

  // Measure the diagram area so the layout can respond to its real width.
  useEffect(() => {
    const element = diagramRef.current;
    if (!element) return undefined;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const compact = width < COMPACT_BELOW;
  const geometry = wideGeometry(width);

  // --- Helpers ---------------------------------------------------------------

  const slotOf = (chipId, from = placements) =>
    Object.keys(from).find((key) => from[key] === chipId) || null;
  const trayChips = CHIPS.filter((chip) => !slotOf(chip.id));
  const filledCount = SLOTS.filter((s) => placements[s.key]).length;
  const allFilled = filledCount === SLOTS.length;
  const isSlotCorrect = (key) => {
    const chipId = placements[key];
    return Boolean(chipId) && CHIP_BY_ID[chipId].kind === SLOT_BY_KEY[key].answer;
  };
  const correctCount = SLOTS.filter((s) => isSlotCorrect(s.key)).length;

  const announce = (message) => setAnnouncement(message);

  // Put a chip into a slot ("A" to "D") or back into the tray ("tray").
  // Dropping onto a filled slot swaps: the occupant goes to wherever the moving
  // chip came from (back to the tray if it came from the tray). Any change clears
  // the marks, so students can move labels and check again.
  const moveChip = (chipId, target) => {
    const prev = placementsRef.current;
    const from = Object.keys(prev).find((key) => prev[key] === chipId) || null;
    const label = CHIP_BY_ID[chipId].label;
    let next = prev;
    let message;
    if (target === "tray") {
      if (!from) return;
      next = { ...prev, [from]: null };
      message = `Returned ${label} to the labels.`;
    } else if (from === target) {
      message = `${label} stays in slot ${target}.`;
    } else {
      const occupant = prev[target];
      next = { ...prev, [target]: chipId };
      if (from) next[from] = occupant;
      if (occupant && from) {
        message = `Placed ${label} in slot ${target}, swapping with ${CHIP_BY_ID[occupant].label}, which moves to slot ${from}.`;
      } else if (occupant) {
        message = `Placed ${label} in slot ${target}. ${CHIP_BY_ID[occupant].label} goes back to the labels.`;
      } else {
        message = `Placed ${label} in slot ${target}, ${SLOT_BY_KEY[target].route}.`;
      }
    }
    if (next !== prev) {
      placementsRef.current = next;
      setPlacements(next);
      setChecked(false);
    }
    announce(message);
  };

  // --- Tap, click and keyboard --------------------------------------------------

  const handleChipClick = (chipId) => {
    if (suppressClickRef.current) return;
    const label = CHIP_BY_ID[chipId].label;
    if (selected === chipId) {
      setSelected(null);
      announce(`Put down ${label}.`);
    } else {
      setSelected(chipId);
      announce(`Picked up ${label}. Move to a slot and press Enter to drop it, or press Escape to cancel.`);
    }
  };

  const handleSlotClick = (key) => {
    if (suppressClickRef.current) return;
    const occupant = placements[key];
    if (selected) {
      moveChip(selected, key);
      setSelected(null);
      return;
    }
    if (occupant) {
      setSelected(occupant);
      announce(
        `Picked up ${CHIP_BY_ID[occupant].label} from slot ${key}. Move to another slot and press Enter, or press Escape to cancel.`
      );
    } else {
      announce(`Slot ${key}, ${SLOT_BY_KEY[key].route}, is empty. Pick up a label first.`);
    }
  };

  const returnSelectedToTray = () => {
    if (!selected) return;
    const chipId = selected;
    moveChip(chipId, "tray");
    setSelected(null);
    // Focus the chip once it is back in the tray.
    setTimeout(() => chipRefs.current[chipId]?.focus(), 0);
  };

  // Escape cancels a pick-up or a drag in progress.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (dragRef.current) {
        dragRef.current.cancel();
        announce("Drag cancelled.");
      } else if (selected) {
        setSelected(null);
        announce("Cancelled. Nothing is picked up.");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  // --- Pointer dragging (mouse, pen and touch) -----------------------------------

  // Which slot or tray is under a screen point (the ghost ignores the pointer).
  const targetAt = (x, y) => {
    const element = document.elementFromPoint(x, y);
    return element?.closest("[data-drop-target]")?.getAttribute("data-drop-target") || null;
  };

  const startPointerDrag = (event, chipId) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const state = {
      chipId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      active: false,
      // An edge only scrolls once the pointer has been away from it, so a drag
      // that starts in the sticky tray at the bottom does not scroll at once.
      armedTop: event.clientY > EDGE,
      armedBottom: event.clientY < window.innerHeight - EDGE,
      frame: null,
    };

    // While dragging, keep scrolling if the pointer rests near an edge, so a
    // slot that is off screen can still be reached.
    const autoScroll = () => {
      let dy = 0;
      if (state.armedTop && state.lastY < EDGE) dy = -Math.ceil((EDGE - state.lastY) / 3);
      else if (state.armedBottom && state.lastY > window.innerHeight - EDGE) {
        dy = Math.ceil((state.lastY - (window.innerHeight - EDGE)) / 3);
      }
      if (dy) {
        window.scrollBy(0, dy);
        setHoverTarget(targetAt(state.lastX, state.lastY));
      }
      state.frame = requestAnimationFrame(autoScroll);
    };

    // During a touch drag, stop the browser treating the gesture as a page
    // scroll. Without this, a scrolled page can start a fling that swallows the
    // student's next tap (so "Check answers" would need tapping twice).
    const blockTouchScroll = (ev) => {
      if (ev.cancelable) ev.preventDefault();
    };

    const cleanup = () => {
      window.removeEventListener("touchmove", blockTouchScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      if (state.frame) cancelAnimationFrame(state.frame);
      dragRef.current = null;
      setDrag(null);
      setHoverTarget(null);
    };

    const onMove = (ev) => {
      if (ev.pointerId !== state.pointerId) return;
      state.lastX = ev.clientX;
      state.lastY = ev.clientY;
      if (ev.clientY > EDGE) state.armedTop = true;
      if (ev.clientY < window.innerHeight - EDGE) state.armedBottom = true;
      if (!state.active) {
        const distance = Math.hypot(ev.clientX - state.startX, ev.clientY - state.startY);
        if (distance < DRAG_THRESHOLD) return;
        state.active = true;
        setSelected(null);
        state.frame = requestAnimationFrame(autoScroll);
      }
      ev.preventDefault();
      setDrag({ chipId, x: ev.clientX, y: ev.clientY });
      setHoverTarget(targetAt(ev.clientX, ev.clientY));
    };

    const onUp = (ev) => {
      if (ev.pointerId !== state.pointerId) return;
      const wasActive = state.active;
      cleanup();
      if (!wasActive) return; // a plain tap: the click handler deals with it
      // Swallow the click that some browsers fire after the drag ends.
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const target = targetAt(ev.clientX, ev.clientY);
      if (target) moveChip(chipId, target);
    };

    const onCancel = (ev) => {
      if (ev.pointerId !== state.pointerId) return;
      cleanup();
    };

    state.cancel = cleanup;
    dragRef.current = state;
    if (event.pointerType === "touch") {
      window.addEventListener("touchmove", blockTouchScroll, { passive: false });
    }
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  // --- Check, show answer and reset ------------------------------------------------

  const handleCheck = () => {
    setChecked(true);
    setHasChecked(true);
    setSelected(null);
    announce(
      correctCount === SLOTS.length
        ? "4 of 4 correct. Well done. The explanations are shown below the diagram."
        : `${correctCount} of 4 correct. Slots marked with a cross need a different label. The explanations are shown below the diagram.`
    );
  };

  const handleShowAnswer = () => {
    setPlacements(ANSWER_PLACEMENTS);
    setChecked(true);
    setSelected(null);
    announce("Answer shown. Every slot now holds the correct label, and all four explanations are shown.");
  };

  const handleReset = () => {
    setPlacements(EMPTY_PLACEMENTS);
    setSelected(null);
    setChecked(false);
    setHasChecked(false);
    announce("Reset. All four labels are back in the tray.");
  };

  // --- Rendering pieces -------------------------------------------------------------

  // A slot: a dashed rounded box that becomes a chip when filled, and green with
  // a tick or red with a cross after checking.
  const renderSlot = (key, extraClass = "", style = undefined) => {
    const chipId = placements[key];
    const chip = chipId ? CHIP_BY_ID[chipId] : null;
    const correct = checked && chip && isSlotCorrect(key);
    const wrong = checked && chip && !isSlotCorrect(key);
    const isHover = hoverTarget === key;
    const isSelectedHere = chip && selected === chip.id;
    const isBeingDragged = chip && drag?.chipId === chip.id;

    let stateClasses;
    if (correct) stateClasses = "border-solid border-emerald-700 bg-emerald-50 text-emerald-900";
    else if (wrong) stateClasses = "border-solid border-rose-700 bg-rose-50 text-rose-900";
    else if (chip)
      stateClasses = `border-solid bg-violet-100 text-violet-900 ${
        isSelectedHere ? "border-violet-700 ring-2 ring-violet-700" : "border-violet-400"
      }`;
    else
      stateClasses = `border-dashed ${
        selected || drag ? "border-violet-600 bg-violet-50 text-violet-800" : "border-slate-500 bg-white text-slate-600"
      }`;
    if (isHover) stateClasses += " ring-4 ring-violet-400";

    // Accessible name: which slot, what it holds, and what Enter will do.
    let label = `Slot ${key}: ${SLOT_BY_KEY[key].route}.`;
    label += chip ? ` Contains ${chip.label}.` : " Empty.";
    if (correct) label += " Correct.";
    if (wrong) label += " Incorrect.";
    if (selected && selected !== chipId) label += ` Press Enter to drop ${CHIP_BY_ID[selected].label} here.`;
    else if (!selected && chip) label += " Press Enter to pick it up.";

    return (
      <button
        key={key}
        type="button"
        data-drop-target={key}
        onPointerDown={chip ? (event) => startPointerDrag(event, chip.id) : undefined}
        onClick={() => handleSlotClick(key)}
        aria-label={label}
        style={style}
        className={`relative flex select-none items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-1 text-center text-sm font-semibold leading-tight transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-700 focus-visible:ring-offset-2 ${
          chip ? "cursor-grab touch-none" : "cursor-pointer"
        } ${isBeingDragged ? "opacity-40" : ""} ${stateClasses} ${extraClass}`}
      >
        {/* Slot letter, always visible. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white"
        >
          {key}
        </span>
        {correct && <CheckCircle2 className="h-5 w-5 flex-none text-emerald-700" aria-hidden="true" />}
        {wrong && <XCircle className="h-5 w-5 flex-none text-rose-700" aria-hidden="true" />}
        <span className="pointer-events-none">{chip ? chip.label : "Drop here"}</span>
      </button>
    );
  };

  // A chip in the tray.
  const renderTrayChip = (chip) => {
    const isSelected = selected === chip.id;
    const isBeingDragged = drag?.chipId === chip.id;
    return (
      <button
        key={chip.id}
        type="button"
        ref={(element) => {
          chipRefs.current[chip.id] = element;
        }}
        onPointerDown={(event) => startPointerDrag(event, chip.id)}
        onClick={() => handleChipClick(chip.id)}
        aria-pressed={isSelected}
        aria-label={`${chip.label}. ${isSelected ? "Picked up. Press Enter to put it down." : "Press Enter to pick up."}`}
        className={`cursor-grab touch-none select-none rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-700 focus-visible:ring-offset-2 ${
          isSelected
            ? "border-violet-700 bg-violet-200 text-violet-900 ring-2 ring-violet-700"
            : "border-violet-400 bg-violet-100 text-violet-900 hover:bg-violet-200"
        } ${isBeingDragged ? "opacity-40" : ""}`}
      >
        {chip.label}
      </button>
    );
  };

  // The wide diagram: SVG lines and arrows behind absolutely positioned nodes and slots.
  const renderWideDiagram = () => {
    const g = geometry;
    const { x1, x2, x3, TY, NW, NH, MW, MY, BY, GY, nodeBottom } = g;
    const nodeStyle = (x, y, w, h) => ({ position: "absolute", ...centredBox(x, y, w, h) });
    return (
      <div className="relative" style={{ width: g.W, height: g.H }}>
        <svg
          width={g.W}
          height={g.H}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <marker id="fof-green" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={GREEN} />
            </marker>
            <marker id="fof-blue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={BLUE} />
            </marker>
          </defs>

          {/* Indirect route: savers -> bank -> firms (money, green). */}
          <line x1={x1 + NW / 2} y1={TY} x2={x2 - NW / 2 - 2} y2={TY} stroke={GREEN} strokeWidth="3" markerEnd="url(#fof-green)" />
          <line x1={x2 + NW / 2} y1={TY} x2={x3 - NW / 2 - 2} y2={TY} stroke={GREEN} strokeWidth="3" markerEnd="url(#fof-green)" />

          {/* Direct route, money (green, outer): savers -> markets -> firms. */}
          <polyline
            points={`${x1 - 22},${nodeBottom} ${x1 - 22},${GY} ${x2 - MW / 2 - 2},${GY}`}
            fill="none"
            stroke={GREEN}
            strokeWidth="3"
            markerEnd="url(#fof-green)"
          />
          <polyline
            points={`${x2 + MW / 2},${GY} ${x3 + 22},${GY} ${x3 + 22},${nodeBottom + 2}`}
            fill="none"
            stroke={GREEN}
            strokeWidth="3"
            markerEnd="url(#fof-green)"
          />

          {/* Direct route, securities (blue dashed, inner): firms -> markets -> savers. */}
          <polyline
            points={`${x2 - MW / 2},${BY} ${x1 + 22},${BY} ${x1 + 22},${nodeBottom + 2}`}
            fill="none"
            stroke={BLUE}
            strokeWidth="3"
            strokeDasharray="8 6"
            markerEnd="url(#fof-blue)"
          />
          <polyline
            points={`${x3 - 22},${nodeBottom} ${x3 - 22},${BY} ${x2 + MW / 2 + 2},${BY}`}
            fill="none"
            stroke={BLUE}
            strokeWidth="3"
            strokeDasharray="8 6"
            markerEnd="url(#fof-blue)"
          />

          {/* Small line labels. */}
          <text x={(x1 - 22 + x2 - MW / 2) / 2} y={GY + 20} textAnchor="middle" fontSize="13" fontWeight="600" fill={GREEN}>
            funds
          </text>
          <text x={(x2 + MW / 2 + x3 + 22) / 2} y={GY + 20} textAnchor="middle" fontSize="13" fontWeight="600" fill={GREEN}>
            funds
          </text>
        </svg>

        {/* Nodes (decorative boxes; the visible text is read in order). */}
        <div className="pointer-events-none" style={nodeStyle(x1, TY, NW, NH)}>
          <NodeCard {...NODES.savers} />
        </div>
        <div className="pointer-events-none" style={nodeStyle(x2, TY, NW, NH)}>
          <NodeCard {...NODES.bank} />
        </div>
        <div className="pointer-events-none" style={nodeStyle(x3, TY, NW, NH)}>
          <NodeCard {...NODES.firms} />
        </div>
        <div className="pointer-events-none" style={nodeStyle(x2, MY, MW, NH)}>
          <NodeCard {...NODES.markets} />
        </div>

        {/* Slots A to D, in tab order. */}
        {SLOTS.map((slot) => {
          const s = g.slots[slot.key];
          return renderSlot(slot.key, "", { position: "absolute", ...centredBox(s.x, s.y, s.w, g.SH) });
        })}
      </div>
    );
  };

  // A connector row for the stacked layout: an arrow, a caption and a slot.
  // (A plain render function, not a component, so slots keep keyboard focus.)
  const renderConnector = (direction, caption, slotKey, colourClass) => {
    const Arrow = direction === "down" ? ArrowDown : ArrowUp;
    return (
      <div className="flex items-center gap-3 py-2 pl-1">
        <span className={`flex w-20 flex-none flex-col items-center text-xs font-semibold ${colourClass}`}>
          <Arrow className="h-6 w-6" aria-hidden="true" />
          {caption}
        </span>
        {renderSlot(slotKey, "min-h-[56px] flex-1")}
      </div>
    );
  };

  // The stacked layout for narrow screens: one column per route.
  const renderCompactDiagram = () => (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-900">Indirect route: through a bank</h3>
        <NodeCard {...NODES.savers} inline />
        {renderConnector("down", "money", "A", "text-emerald-700")}
        <NodeCard {...NODES.bank} inline />
        {renderConnector("down", "money", "B", "text-emerald-700")}
        <NodeCard {...NODES.firms} inline />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-900">Direct route: through financial markets</h3>
        <p className="mb-2 text-xs text-slate-600">
          Money flows down from savers to firms; securities flow back up.
        </p>
        <NodeCard {...NODES.savers} inline />
        {renderConnector("up", "securities", "C", "text-blue-700")}
        <NodeCard {...NODES.markets} inline />
        {renderConnector("up", "securities", "D", "text-blue-700")}
        <NodeCard {...NODES.firms} inline />
      </div>
    </div>
  );

  const ghostChip = drag ? CHIP_BY_ID[drag.chipId] : null;

  return (
    // min-h-full (never min-h-screen) so the exercise fills a Canvas iframe.
    <div className="min-h-full bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6">
        {/* Introduction */}
        <header>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Flow of funds</h1>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700 sm:text-base">
            <p>
              Money moves from savers to borrowers by two routes: the indirect route,
              through a bank, and the direct route, through financial markets.
            </p>
            <p className="font-semibold text-slate-900">
              Drag each label into the right slot (A to D) on the diagram, then check
              your answers.
            </p>
          </div>
        </header>

        {/* How to interact */}
        <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
          Drag a label into a slot, or tap a label and then tap a slot. With a
          keyboard, Tab to a label and press Enter or Space to pick it up, Tab to a
          slot and press Enter to drop it there. Press Escape to cancel. Dropping a
          label onto a filled slot swaps the two.
        </p>

        {/* Text description of the diagram for screen reader users. */}
        <p className="sr-only">
          Diagram: Savers, a bank and firms sit along the top, with financial markets
          below in the middle. Indirect route: money goes from savers to the bank
          (slot A) and from the bank to firms (slot B). Direct route: savers&apos; money
          goes through financial markets to firms, while securities go back from firms
          to financial markets (slot D) and from financial markets to savers (slot C).
        </p>

        {/* The diagram. */}
        <section aria-label="Flow of funds diagram" className="mt-6">
          <div ref={diagramRef} className="w-full rounded-xl border border-slate-200 bg-white p-0">
            <div className={compact ? "p-4" : "overflow-hidden py-6"}>
              {compact ? renderCompactDiagram() : renderWideDiagram()}
            </div>
          </div>

          {/* Key to the arrows. */}
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
            <span className="flex items-center gap-2">
              <svg width="36" height="10" aria-hidden="true" focusable="false">
                <line x1="0" y1="5" x2="36" y2="5" stroke={GREEN} strokeWidth="3" />
              </svg>
              Money (funds) moving towards firms
            </span>
            <span className="flex items-center gap-2">
              <svg width="36" height="10" aria-hidden="true" focusable="false">
                <line x1="0" y1="5" x2="36" y2="5" stroke={BLUE} strokeWidth="3" strokeDasharray="8 6" />
              </svg>
              Securities going back to savers
            </span>
          </div>
        </section>

        {/* Label tray (also a drop target, for taking labels out of slots). */}
        <section
          aria-label="Labels"
          className={compact ? "sticky bottom-0 z-20 -mx-4 mt-6 border-t border-slate-200 bg-slate-50/95 px-4 pb-3 pt-2 shadow-[0_-4px_12px_rgba(15,23,42,0.08)]" : "mt-6"}
        >
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Labels</h2>
          <div
            data-drop-target="tray"
            className={`mt-2 flex min-h-[64px] flex-wrap items-center gap-3 rounded-xl border-2 bg-white p-3 ${
              hoverTarget === "tray" ? "border-violet-500 ring-4 ring-violet-300" : "border-slate-200"
            }`}
          >
            {trayChips.length === 0 ? (
              <p className="text-sm text-slate-600">All labels are on the diagram.</p>
            ) : (
              trayChips.map(renderTrayChip)
            )}
            {selected && slotOf(selected) && (
              <button
                type="button"
                onClick={returnSelectedToTray}
                className="rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-700 focus-visible:ring-offset-2"
              >
                Return the picked-up label to the tray
              </button>
            )}
          </div>
        </section>

        {/* Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCheck}
            disabled={!allFilled}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-violet-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          >
            Check answers
          </button>
          {hasChecked && (
            <button
              type="button"
              onClick={handleShowAnswer}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-violet-700 bg-white px-5 py-3 font-semibold text-violet-800 transition-colors hover:bg-violet-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-700 focus-visible:ring-offset-2"
            >
              <Eye className="h-5 w-5" aria-hidden="true" />
              Show answer
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-slate-300 bg-white px-5 py-3 font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-700 focus-visible:ring-offset-2"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            Reset
          </button>
          <p className="text-sm text-slate-600">{filledCount} of 4 slots filled</p>
        </div>

        {/* Feedback: score plus each slot's explanation, shown after checking. */}
        {checked && (
          <div
            role="region"
            aria-label="Feedback"
            className={`mt-6 rounded-xl border-2 p-5 ${
              correctCount === SLOTS.length ? "border-emerald-700 bg-emerald-50" : "border-slate-300 bg-slate-100"
            }`}
          >
            <h2 className="text-lg font-bold text-slate-900">Feedback</h2>
            <p className="mt-2 font-semibold text-slate-900">
              {correctCount === SLOTS.length
                ? "4 of 4 correct. Well done."
                : `${correctCount} of 4 correct. Move the labels marked with a cross and check again, or use Show answer.`}
            </p>
            <ul className="mt-3 space-y-3">
              {SLOTS.map((slot) => {
                const ok = isSlotCorrect(slot.key);
                return (
                  <li key={slot.key} className="flex gap-3">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">
                      {slot.key}
                    </span>
                    <div className="text-sm leading-relaxed text-slate-800 sm:text-base">
                      <p className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-900">
                        {ok ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-5 w-5 text-rose-700" aria-hidden="true" />
                        )}
                        <span className="sr-only">{ok ? "Correct." : "Incorrect."}</span>
                        <span>
                          {slot.route.charAt(0).toUpperCase() + slot.route.slice(1)}: {slot.answerLabel}
                        </span>
                      </p>
                      <p>{slot.why}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Floating copy of the chip that follows the pointer while dragging. */}
        {ghostChip && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-violet-700 bg-violet-200 px-4 py-2 text-sm font-semibold text-violet-900 shadow-lg"
            style={{ left: drag.x, top: drag.y }}
          >
            {ghostChip.label}
          </div>
        )}

        {/* Visually hidden live region announcing each action and the results. */}
        <div className="sr-only" role="status" aria-live="polite">
          {announcement}
        </div>
      </div>
    </div>
  );
};

export default FlowOfFunds;
