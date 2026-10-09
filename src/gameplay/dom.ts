export function createElement(
  tagName: keyof HTMLElementTagNameMap,
  className: string,
  parent?: HTMLElement,
  text?: string,
) {
  const element = document.createElement(tagName)
  element.className = className
  if (text !== undefined) element.textContent = text
  if (parent) parent.appendChild(element)
  return element
}
