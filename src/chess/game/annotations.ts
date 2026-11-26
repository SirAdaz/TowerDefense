/** Couleurs des annotations du joueur, comme sur les sites d'échecs : rouge par défaut. */
export type AnnotationColor = "red" | "green" | "blue" | "yellow";

export const ANNOTATION_COLORS: readonly AnnotationColor[] = ["red", "green", "blue", "yellow"];

export const ANNOTATION_COLOR_NAMES: Readonly<Record<AnnotationColor, string>> = {
  red: "rouge",
  green: "vert",
  blue: "bleu",
  yellow: "jaune",
};

/** Case surlignée (`to` vide) ou flèche d'une case à une autre. Jamais gardée : elle sert à réfléchir. */
export interface Annotation {
  readonly from: string;
  readonly to: string | null;
  readonly color: AnnotationColor;
}

/** Touches tenues pendant le geste : Maj = vert, Alt = bleu, Ctrl (ou Cmd) = jaune, sinon rouge. */
export interface AnnotationModifiers {
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
}

export function colorFromModifiers(modifiers: AnnotationModifiers): AnnotationColor {
  if (modifiers.shiftKey) {
    return "green";
  }
  if (modifiers.altKey) {
    return "blue";
  }
  return modifiers.ctrlKey || modifiers.metaKey ? "yellow" : "red";
}

/** Une flèche d'une case vers elle-même est une case surlignée. */
export function makeAnnotation(from: string, to: string | null, color: AnnotationColor): Annotation {
  return { from, to: to === from ? null : to, color };
}

function isSamePlace(left: Annotation, right: Annotation): boolean {
  return left.from === right.from && left.to === right.to;
}

/** Ce que fait un geste : l'annotation ajoutée, recolorée ou retirée. */
export interface AnnotationChange {
  readonly annotations: readonly Annotation[];
  readonly effect: "added" | "recolored" | "removed";
  readonly annotation: Annotation;
}

/**
 * Refaire la même annotation (même place, même couleur) l'efface ; à la même place dans une autre
 * couleur, elle change de couleur ; sinon elle s'ajoute.
 */
export function toggleAnnotation(annotations: readonly Annotation[], annotation: Annotation): AnnotationChange {
  const existing = annotations.find((candidate) => isSamePlace(candidate, annotation));
  const others = annotations.filter((candidate) => candidate !== existing);
  if (existing === undefined) {
    return { annotations: [...annotations, annotation], effect: "added", annotation };
  }
  if (existing.color === annotation.color) {
    return { annotations: others, effect: "removed", annotation };
  }
  return { annotations: [...others, annotation], effect: "recolored", annotation };
}

/** Mode « Annoter » (doigt, clavier) : un premier appui choisit la case, le second dit case ou flèche. */
export interface TapState {
  readonly pending: string | null;
  readonly annotations: readonly Annotation[];
}

/** Appui en mode « Annoter » : `change` est `null` tant que le geste attend sa deuxième case. */
export function tapAnnotation(state: TapState, square: string, color: AnnotationColor): { readonly state: TapState; readonly change: AnnotationChange | null } {
  if (state.pending === null) {
    return { state: { ...state, pending: square }, change: null };
  }
  const change = toggleAnnotation(state.annotations, makeAnnotation(state.pending, square, color));
  return { state: { pending: null, annotations: change.annotations }, change };
}

const EFFECT_NAMES: Readonly<Record<AnnotationChange["effect"], string>> = { added: "", recolored: " (couleur changée)", removed: " retirée" };

/** Annonce discrète pour les lecteurs d'écran : « Flèche de e2 à e4 en vert. », « Case d5 en rouge retirée. » */
export function describeChange(change: AnnotationChange): string {
  const { from, to, color } = change.annotation;
  const subject = to === null ? `Case ${from}` : `Flèche de ${from} à ${to}`;
  return `${subject} en ${ANNOTATION_COLOR_NAMES[color]}${EFFECT_NAMES[change.effect]}.`;
}
