// El lector no toma valores de formularios ni texto oculto, tampoco al seleccionar.
const excluded =
  'input,textarea,select,button,nav,[role="navigation"],script,style,[hidden],[aria-hidden="true"],[data-no-read],[data-reading-controls]';
export function readableContent(root, selectedRange) {
  if (!root) return "";
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const parts = [];
  while (walker.nextNode()) {
    const node = walker.currentNode,
      parent = node.parentElement;
    if (
      !parent ||
      parent.closest(excluded) ||
      getComputedStyle(parent).visibility !== "visible"
    )
      continue;
    const bounds = document.createRange();
    bounds.selectNodeContents(node);
    if (![...bounds.getClientRects()].some((r) => r.width > 0 && r.height > 0))
      continue;
    if (selectedRange && !selectedRange.intersectsNode(node)) continue;
    const start =
      selectedRange?.startContainer === node ? selectedRange.startOffset : 0;
    const end =
      selectedRange?.endContainer === node
        ? selectedRange.endOffset
        : node.textContent.length;
    parts.push(node.textContent.slice(start, end));
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
export function currentSelection(root) {
  const selection = window.getSelection();
  if (!root || !selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0).cloneRange();
  if (!range.intersectsNode(root)) return null;
  const content = document.createRange();
  content.selectNodeContents(root);
  if (range.compareBoundaryPoints(Range.START_TO_START, content) < 0)
    range.setStart(root, 0);
  if (range.compareBoundaryPoints(Range.END_TO_END, content) > 0)
    range.setEnd(root, root.childNodes.length);
  const text = readableContent(root, range);
  if (!text) return null;
  const rect = range.getBoundingClientRect();
  return { text, left: rect.left, top: rect.top, bottom: rect.bottom };
}
export function speechChunks(text, limit = 220) {
  const chunks = [];
  let part = "";
  for (const word of text.split(/\s+/)) {
    if (part && part.length + word.length + 1 > limit) {
      chunks.push(part);
      part = "";
    }
    part += (part ? " " : "") + word;
  }
  if (part) chunks.push(part);
  return chunks;
}
