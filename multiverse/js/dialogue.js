// Scripted branching dialogue from worlds.json. A live AI provider could replace ScriptedProvider later
// (same interface: start(character) and choose(character, choice) returning a node) without touching the UI.
export class ScriptedProvider {
  start(character) { return character.dialogue ? { id: 'start', ...character.dialogue.start } : null; }
  choose(character, choice) { if (!choice.next) return null; const n = character.dialogue[choice.next]; return n ? { id: choice.next, ...n } : null; }
}
export let provider = new ScriptedProvider();
export function setProvider(p) { provider = p; } // e.g. a future fetch('/api/character') backed provider
