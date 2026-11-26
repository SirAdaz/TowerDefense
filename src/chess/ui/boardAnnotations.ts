import { setText } from "../../shared/dom.ts";
import {
  ANNOTATION_COLORS,
  ANNOTATION_COLOR_NAMES,
  colorFromModifiers,
  describeChange,
  makeAnnotation,
  tapAnnotation,
  toggleAnnotation,
} from "../game/annotations.ts";
import type { Annotation, AnnotationChange, AnnotationColor } from "../game/annotations.ts";
import { SQUARE_UNITS, arrowPoints, squareCenter } from "../game/arrow.ts";
import type { PlayerColor } from "../game/types.ts";

/** Ce que le plateau demande au calque d'annotations. */
export interface AnnotationLayer {
  /** Appui sur une case : vrai si le mode « Annoter » l'a pris (le plateau ne joue alors rien). */
  handlePress(square: string): boolean;
  /** Nouvelle position affichée : si les pièces ont bougé (coup joué), les annotations s'effacent. */
  setPosition(fen: string, orientation: PlayerColor): void;
}

interface Controls {
  readonly toggle: HTMLButtonElement;
  readonly color: HTMLSelectElement;
  readonly colorField: HTMLElement;
  readonly clear: HTMLButtonElement;
  readonly live: HTMLElement;
}

interface Layer {
  readonly svg: SVGSVGElement;
  readonly controls: Controls;
  annotations: readonly Annotation[];
  pending: string | null;
  isAnnotating: boolean;
  placement: string;
  orientation: PlayerColor;
  rightStart: { readonly square: string; readonly color: AnnotationColor } | null;
}

const SVG_NS = "http://www.w3.org/2000/svg";
/** Anneau d'une case surlignée : la pièce reste visible au milieu. */
const RING_RADIUS = SQUARE_UNITS * 0.43;

export const ANNOTATE_HELP =
  "Clic droit : surligner une case ; clic droit glissé : flèche (Maj vert, Alt bleu, Ctrl jaune). Clavier : touche A. Vos annotations sont translucides ; celles du moteur ont un contour sombre.";

function squareOf(target: EventTarget | null): string | null {
  return target instanceof Element ? (target.closest<HTMLElement>("[data-square]")?.dataset["square"] ?? null) : null;
}

function svgShape(tagName: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const shape = document.createElementNS(SVG_NS, tagName);
  Object.entries(attributes).forEach(([name, value]) => {
    shape.setAttribute(name, value);
  });
  return shape;
}

function ring(square: string, orientation: PlayerColor, className: string): SVGElement[] {
  const center = squareCenter(square, orientation);
  return center === null ? [] : [svgShape("circle", { cx: String(center.x), cy: String(center.y), r: String(RING_RADIUS), class: className })];
}

function shapeOf(annotation: Annotation, orientation: PlayerColor): SVGElement[] {
  if (annotation.to === null) {
    return ring(annotation.from, orientation, `annot annot-${annotation.color}`);
  }
  const points = arrowPoints(`${annotation.from}${annotation.to}`, orientation);
  return points === null ? [] : [svgShape("polygon", { points: points.map((point) => `${point.x},${point.y}`).join(" "), class: `annot-arrow annot-${annotation.color}` })];
}

function draw(layer: Layer): void {
  const pending = layer.pending === null ? [] : ring(layer.pending, layer.orientation, "annot annot-pending");
  layer.svg.replaceChildren(...layer.annotations.flatMap((annotation) => shapeOf(annotation, layer.orientation)), ...pending);
  layer.controls.clear.disabled = layer.annotations.length === 0 && layer.pending === null;
}

function apply(layer: Layer, change: AnnotationChange): void {
  layer.annotations = change.annotations;
  draw(layer);
  setText(layer.controls.live, describeChange(change));
}

function clearAll(layer: Layer, isAnnounced: boolean): void {
  const hasAny = layer.annotations.length > 0 || layer.pending !== null;
  layer.annotations = [];
  layer.pending = null;
  draw(layer);
  if (hasAny && isAnnounced) {
    setText(layer.controls.live, "Annotations effacées.");
  }
}

function button(text: string): HTMLButtonElement {
  const created = document.createElement("button");
  created.type = "button";
  created.className = "btn";
  created.textContent = text;
  return created;
}

/** Barre sous le plateau : « Annoter » (doigt, clavier), couleur, « Effacer », aide et annonce. */
function createControls(anchor: HTMLElement): Controls {
  const toolbar = document.createElement("div");
  toolbar.className = "annotate-bar";
  const toggle = button("Annoter");
  toggle.setAttribute("aria-pressed", "false");
  const colorField = document.createElement("label");
  colorField.className = "level-field annotate-color";
  colorField.hidden = true;
  const color = document.createElement("select");
  color.append(...ANNOTATION_COLORS.map((name) => new Option(ANNOTATION_COLOR_NAMES[name], name)));
  colorField.append("Couleur ", color);
  const clear = button("Effacer les annotations");
  clear.disabled = true;
  const help = document.createElement("p");
  help.className = "hint annotate-help";
  help.textContent = ANNOTATE_HELP;
  const live = document.createElement("p");
  live.className = "sr-only";
  live.setAttribute("aria-live", "polite");
  toolbar.append(toggle, colorField, clear, help, live);
  anchor.after(toolbar);
  return { toggle, color, colorField, clear, live };
}

function selectedColor(layer: Layer): AnnotationColor {
  return ANNOTATION_COLORS.find((name) => name === layer.controls.color.value) ?? "red";
}

function setAnnotating(layer: Layer, isAnnotating: boolean): void {
  layer.isAnnotating = isAnnotating;
  layer.pending = null;
  layer.controls.toggle.setAttribute("aria-pressed", String(isAnnotating));
  layer.controls.colorField.hidden = !isAnnotating;
  draw(layer);
  setText(layer.controls.live, isAnnotating ? "Mode annoter : touchez une case, puis la même pour la surligner ou une autre pour une flèche." : "Mode annoter arrêté.");
}

/** Souris : clic droit (glissé ou non) pour annoter, clic gauche pour tout effacer ; jamais de menu du navigateur. */
function attachMouse(root: HTMLElement, layer: Layer): void {
  root.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });
  root.addEventListener("pointerdown", (event) => {
    const square = squareOf(event.target);
    if (event.button === 2 && square !== null) {
      layer.rightStart = { square, color: colorFromModifiers(event) };
    } else if (event.button === 0 && !layer.isAnnotating) {
      clearAll(layer, true);
    }
  });
  document.addEventListener("pointerup", (event) => {
    const start = layer.rightStart;
    if (event.button !== 2 || start === null) {
      return;
    }
    layer.rightStart = null;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const end = target !== null && root.contains(target) ? squareOf(target) : null;
    apply(layer, toggleAnnotation(layer.annotations, makeAnnotation(start.square, end ?? start.square, start.color)));
  });
}

/** Clavier : touche A sur la case qui a le focus (avec Maj, Alt ou Ctrl pour la couleur). */
function attachKeyboard(root: HTMLElement, layer: Layer): void {
  root.addEventListener("keydown", (event) => {
    const square = squareOf(event.target);
    if (event.code !== "KeyA" || square === null) {
      return;
    }
    event.preventDefault();
    apply(layer, toggleAnnotation(layer.annotations, makeAnnotation(square, null, colorFromModifiers(event))));
  });
}

/**
 * Annotations du joueur sur un plateau (cases surlignées, flèches), pour réfléchir comme sur les
 * sites d'échecs. Calque à part, sous les flèches du moteur ; rien n'est gardé.
 */
export function attachAnnotations(root: HTMLElement, controlsAnchor: HTMLElement): AnnotationLayer {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${SQUARE_UNITS * 8} ${SQUARE_UNITS * 8}`);
  svg.setAttribute("class", "board-annotations");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  root.append(svg);
  const controls = createControls(controlsAnchor);
  const layer: Layer = { svg, controls, annotations: [], pending: null, isAnnotating: false, placement: "", orientation: "white", rightStart: null };
  controls.toggle.addEventListener("click", () => {
    setAnnotating(layer, !layer.isAnnotating);
  });
  controls.clear.addEventListener("click", () => {
    clearAll(layer, true);
  });
  attachMouse(root, layer);
  attachKeyboard(root, layer);
  return {
    handlePress: (square) => {
      if (!layer.isAnnotating) {
        return false;
      }
      const tapped = tapAnnotation({ pending: layer.pending, annotations: layer.annotations }, square, selectedColor(layer));
      layer.pending = tapped.state.pending;
      if (tapped.change === null) {
        draw(layer);
        setText(layer.controls.live, `Case ${square} choisie : touchez-la encore pour la surligner, ou une autre case pour une flèche.`);
      } else {
        apply(layer, tapped.change);
      }
      return true;
    },
    setPosition: (fen, orientation) => {
      const placement = fen.split(" ")[0] ?? "";
      const hasMoved = placement !== layer.placement || orientation !== layer.orientation;
      layer.placement = placement;
      layer.orientation = orientation;
      if (hasMoved) {
        clearAll(layer, false);
      }
    },
  };
}
