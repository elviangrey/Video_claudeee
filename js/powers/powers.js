// Tool registry: maps tool definitions to their handlers.
import { terrainHandler } from './terrainTools.js';

const cache = new Map();

export function getHandler(tool) {
  if (cache.has(tool.id)) return cache.get(tool.id);
  const h = terrainHandler(tool); // later phases add civ/animal/disaster/power handlers here
  cache.set(tool.id, h);
  return h;
}

/** A tool is usable if it toggles a view, opens a panel, or has a handler. */
export function isReady(tool) {
  return tool.kind === 'toggle' || tool.kind === 'panel' || !!getHandler(tool);
}
