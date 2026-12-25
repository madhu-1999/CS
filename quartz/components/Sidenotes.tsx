import { QuartzComponent, QuartzComponentConstructor } from "./types"

const sidenoteScript = `
function initSidenotes() {
  const article = document.querySelector("article")
  if (!article) return

  // Clean up any existing sidenotes and heading from prior SPA renders
  article.querySelectorAll("aside.sidenote").forEach((el) => el.remove())
  document.querySelectorAll(".sidenotes-heading").forEach((el) => el.remove())

  const footnoteSection = article.querySelector("section[data-footnotes]")
  if (!footnoteSection) return

  const refs = article.querySelectorAll('sup > a[href^="#user-content-fn-"]')
  if (refs.length === 0) return

  // Inject the Footnotes heading into the right sidebar
  const rightSidebar = document.querySelector(".sidebar.right")
  if (rightSidebar) {
    const heading = document.createElement("h3")
    heading.className = "sidenotes-heading"
    heading.textContent = "Footnotes"
    rightSidebar.prepend(heading)
  }

  refs.forEach((link, idx) => {
    const targetId = link.getAttribute("href")?.slice(1)
    if (!targetId) return

    const footnoteLi = document.getElementById(targetId)
    const sup = link.parentElement
    if (!footnoteLi || !sup) return

    const aside = document.createElement("aside")
    aside.className = "sidenote"
    aside.setAttribute("aria-label", "Sidenote " + (idx + 1))

    // Clone content and strip the trailing back-reference arrow
    const clone = footnoteLi.cloneNode(true)
    clone.querySelectorAll("a[data-footnote-backref]").forEach((backref) => backref.remove())

    const num = document.createElement("span")
    num.className = "sidenote-number"
    num.textContent = (idx + 1) + ". "

    aside.innerHTML = clone.innerHTML
    const firstP = aside.querySelector("p")
    if (firstP) {
      firstP.prepend(num)
    } else {
      aside.prepend(num)
    }

    sup.insertAdjacentElement("afterend", aside)
  })
}

document.addEventListener("nav", initSidenotes)
document.addEventListener("render", initSidenotes)
`

export default (() => {
  const Sidenotes: QuartzComponent = () => null
  Sidenotes.afterDOMLoaded = sidenoteScript
  return Sidenotes
}) satisfies QuartzComponentConstructor
