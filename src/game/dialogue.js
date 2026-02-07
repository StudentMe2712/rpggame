export class DialogueSystem {
  constructor(dialogues) {
    this.dialogues = dialogues;
    this.active = null;
    this.index = 0;
    this.choice = 0;
  }
  start(id) {
    this.active = this.dialogues[id];
    this.index = 0;
    this.choice = 0;
  }
  currentNode() {
    if (!this.active) return null;
    return this.active.nodes[this.index];
  }
  choose(delta) {
    const node = this.currentNode();
    if (!node || !node.choices) return;
    this.choice = (this.choice + delta + node.choices.length) % node.choices.length;
  }
  advance() {
    const node = this.currentNode();
    if (!node) return { done: true };
    if (node.choices) {
      const c = node.choices[this.choice];
      if (c.next !== undefined) this.index = c.next; else return { done: true, action: c.action };
      return { done: false, action: c.action };
    }
    if (node.next !== undefined) {
      this.index = node.next;
      return { done: false, action: node.action };
    }
    return { done: true, action: node.action };
  }
  stop() { this.active = null; }
}
