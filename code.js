var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
(function() {
  "use strict";
  const STORAGE_KEY = "inkling-figma-plugin-state";
  figma.showUI(__html__, {
    width: 460,
    height: 760,
    themeColors: true,
    title: "Inkling"
  });
  function parseHex(hex) {
    const cleaned = hex.trim().replace(/^#/, "");
    if (!/^[0-9a-f]{6}$/i.test(cleaned)) {
      return null;
    }
    const numeric = Number.parseInt(cleaned, 16);
    return {
      r: numeric >> 16 & 255,
      g: numeric >> 8 & 255,
      b: numeric & 255
    };
  }
  function toPaintColor(hex) {
    const rgb = parseHex(hex);
    if (!rgb) {
      return null;
    }
    return {
      r: rgb.r / 255,
      g: rgb.g / 255,
      b: rgb.b / 255
    };
  }
  function rgbToHex(color) {
    const channel = (value) => Math.round(Math.max(0, Math.min(1, value)) * 255).toString(16).padStart(2, "0");
    return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`.toUpperCase();
  }
  function getNodeName(selection) {
    if (selection.length === 0) {
      return null;
    }
    if (selection.length === 1) {
      return selection[0].name;
    }
    return `${selection.length} layers`;
  }
  function getFirstSolidFill(node) {
    var _a;
    if (!("fills" in node) || node.fills === figma.mixed || !Array.isArray(node.fills)) {
      return null;
    }
    return (_a = node.fills.find((fill) => fill.type === "SOLID" && fill.visible !== false)) != null ? _a : null;
  }
  function nodeCanApplyFill(node) {
    return "fills" in node && node.fills !== figma.mixed;
  }
  function getSelectionPayload() {
    const selection = figma.currentPage.selection;
    const firstPaintNode = selection.find((node) => Boolean(getFirstSolidFill(node)));
    const solidFill = firstPaintNode ? getFirstSolidFill(firstPaintNode) : null;
    return {
      hex: solidFill ? rgbToHex(solidFill.color) : null,
      label: getNodeName(selection),
      selectionCount: selection.length,
      canApply: selection.some((node) => nodeCanApplyFill(node))
    };
  }
  async function postMessage(message) {
    figma.ui.postMessage(message);
  }
  async function sendInit() {
    let state = null;
    try {
      const stored = await Promise.race([
        figma.clientStorage.getAsync(STORAGE_KEY),
        new Promise((resolve) => {
          setTimeout(() => resolve(null), 4e3);
        })
      ]);
      if (stored && typeof stored === "object") {
        const s = stored;
        state = __spreadProps(__spreadValues({}, s), {
          importedLibrary: s.importedLibrary ? { bookNames: s.importedLibrary.bookNames } : null
        });
      }
    } catch (e) {
    }
    await postMessage({
      type: "init",
      state,
      selection: getSelectionPayload()
    });
  }
  async function applyFillToSelection(hex) {
    const selection = figma.currentPage.selection;
    const color = toPaintColor(hex);
    if (!color) {
      throw new Error("Invalid HEX value.");
    }
    const applicableNodes = selection.filter((node) => nodeCanApplyFill(node));
    if (applicableNodes.length === 0) {
      throw new Error("Select at least one layer that supports fills.");
    }
    for (const node of applicableNodes) {
      const existingFills = "fills" in node && node.fills !== figma.mixed && Array.isArray(node.fills) ? [...node.fills] : [];
      const nextPaint = {
        type: "SOLID",
        color,
        opacity: 1
      };
      const firstSolidIndex = existingFills.findIndex((fill) => fill.type === "SOLID");
      if (firstSolidIndex >= 0) {
        existingFills[firstSolidIndex] = __spreadValues(__spreadValues({}, existingFills[firstSolidIndex]), nextPaint);
      } else {
        existingFills.unshift(nextPaint);
      }
      node.fills = existingFills;
    }
    await postMessage({
      type: "apply-success",
      selectionCount: applicableNodes.length,
      hex: hex.toUpperCase()
    });
  }
  async function createPaintStyle(name, hex) {
    const color = toPaintColor(hex);
    if (!color) {
      throw new Error("Invalid HEX value.");
    }
    const style = figma.createPaintStyle();
    style.name = name.trim() || "Inkling / Pantone";
    style.paints = [{ type: "SOLID", color, opacity: 1 }];
    await postMessage({
      type: "style-success",
      name: style.name
    });
  }
  figma.on("selectionchange", () => {
    void postMessage({
      type: "selection-change",
      selection: getSelectionPayload()
    });
  });
  figma.ui.onmessage = async (message) => {
    try {
      switch (message.type) {
        case "ui-ready":
          await sendInit();
          break;
        case "persist-state":
          try {
            await figma.clientStorage.setAsync(STORAGE_KEY, message.state);
          } catch (e) {
          }
          break;
        case "request-selection":
          await postMessage({
            type: "selection-change",
            selection: getSelectionPayload()
          });
          break;
        case "apply-fill":
          await applyFillToSelection(message.hex);
          break;
        case "create-paint-style":
          await createPaintStyle(message.name, message.hex);
          break;
        default:
          break;
      }
    } catch (error) {
      await postMessage({
        type: "error",
        message: error instanceof Error ? error.message : "Unknown plugin error."
      });
    }
  };
})();
