import { describe, expect, it } from "vitest";
import { colorFromModifiers, describeChange, makeAnnotation, tapAnnotation, toggleAnnotation } from "./annotations.ts";

const NO_KEY = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };

describe("colorFromModifiers", () => {
  it("rouge par défaut, Maj vert, Alt bleu, Ctrl ou Cmd jaune", () => {
    expect(colorFromModifiers(NO_KEY)).toBe("red");
    expect(colorFromModifiers({ ...NO_KEY, shiftKey: true })).toBe("green");
    expect(colorFromModifiers({ ...NO_KEY, altKey: true })).toBe("blue");
    expect(colorFromModifiers({ ...NO_KEY, ctrlKey: true })).toBe("yellow");
    expect(colorFromModifiers({ ...NO_KEY, metaKey: true })).toBe("yellow");
  });
});

describe("toggleAnnotation", () => {
  const arrow = makeAnnotation("e2", "e4", "red");

  it("ajoute, puis retire la même annotation refaite", () => {
    const added = toggleAnnotation([], arrow);
    expect(added).toMatchObject({ effect: "added", annotations: [arrow] });
    expect(toggleAnnotation(added.annotations, arrow)).toMatchObject({ effect: "removed", annotations: [] });
  });

  it("change la couleur d'une annotation refaite dans une autre couleur", () => {
    const green = makeAnnotation("e2", "e4", "green");
    expect(toggleAnnotation([arrow], green)).toMatchObject({ effect: "recolored", annotations: [green] });
  });

  it("distingue une case et une flèche qui en part", () => {
    const square = makeAnnotation("e2", "e2", "red");
    expect(square.to).toBeNull();
    expect(toggleAnnotation([arrow], square).annotations).toEqual([arrow, square]);
  });
});

describe("tapAnnotation", () => {
  it("attend la deuxième case, puis dessine une flèche", () => {
    const first = tapAnnotation({ pending: null, annotations: [] }, "g1", "blue");
    expect(first).toEqual({ state: { pending: "g1", annotations: [] }, change: null });
    const second = tapAnnotation(first.state, "f3", "blue");
    expect(second.state).toEqual({ pending: null, annotations: [{ from: "g1", to: "f3", color: "blue" }] });
  });

  it("surligne la case touchée deux fois", () => {
    const first = tapAnnotation({ pending: null, annotations: [] }, "d5", "red");
    expect(tapAnnotation(first.state, "d5", "red").state.annotations).toEqual([{ from: "d5", to: null, color: "red" }]);
  });
});

describe("describeChange", () => {
  it("dit ce qui a changé, en clair", () => {
    expect(describeChange(toggleAnnotation([], makeAnnotation("e2", "e4", "green")))).toBe("Flèche de e2 à e4 en vert.");
    const square = makeAnnotation("d5", null, "red");
    expect(describeChange(toggleAnnotation([square], square))).toBe("Case d5 en rouge retirée.");
    expect(describeChange(toggleAnnotation([square], makeAnnotation("d5", null, "yellow")))).toBe("Case d5 en jaune (couleur changée).");
  });
});
