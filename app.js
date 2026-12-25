"use strict";

// Every link, including the resume download, also works without this script.
const root = document.documentElement;
const header = document.querySelector("header");
const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector("#nav");
const themeButton = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

function setIcon(button, name) {
  button.querySelector("use").setAttribute("href", "#" + name);
}

function syncTheme() {
  const dark = root.dataset.theme === "dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeColor.content = dark ? "#0c1424" : "#ffffff";
  setIcon(themeButton, dark ? "sun" : "moon");
}
syncTheme();
themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  syncTheme();
  try { localStorage.setItem("at-theme", root.dataset.theme); } catch {}
});

// A disclosure, not a modal. Tab moves from the menu toggle into the links.
function setMenu(open) {
  nav.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  setIcon(menuButton, open ? "close" : "menu");
}
menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener("click", event => {
  if (!menuButton.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (!nav.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
});
window.matchMedia("(max-width: 61.99rem)").addEventListener("change", () => setMenu(false));

// Mark the section at the reading position, including when a short last
// section cannot reach the top of the viewport.
const sectionLinks = [...nav.querySelectorAll("a"), document.querySelector(".contact-link")];
const sections = sectionLinks.map(link => document.querySelector(link.hash));
let currentIndex = -1;
let pending = false;
function updateNavigation() {
  pending = false;
  const line = header.offsetHeight + Math.min(150, window.innerHeight * 0.21);
  let next = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= line) next = index;
  });
  if (window.scrollY + window.innerHeight >= root.scrollHeight - 2) {
    const target = sections.findIndex(section => "#" + section.id === location.hash);
    const targetVisible = target >= 0 && sections[target].getBoundingClientRect().top >= header.offsetHeight - 1;
    next = targetVisible ? target : sections.length - 1;
  }
  if (next === currentIndex) return;
  sectionLinks.forEach((link, index) => {
    if (index === next) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  currentIndex = next;
}
function scheduleUpdate() {
  if (!pending) window.requestAnimationFrame(updateNavigation);
  pending = true;
}
window.addEventListener("scroll", scheduleUpdate, { passive: true });
window.addEventListener("resize", scheduleUpdate);
window.addEventListener("pageshow", scheduleUpdate);
window.addEventListener("hashchange", scheduleUpdate);
updateNavigation();

// Local files and some embedded browsers restrict access to the clipboard.
const copyButton = document.querySelector(".copy");
const copyStatus = document.querySelector(".copy-status");
const email = document.querySelector("#email");
let statusTimeout;
copyButton.addEventListener("click", async () => {
  clearTimeout(statusTimeout);
  try {
    await navigator.clipboard.writeText(email.textContent.trim());
    copyStatus.textContent = "Email address copied.";
    setIcon(copyButton, "check");
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    copyStatus.textContent = "Email selected. Use your device’s Copy command.";
  }
  statusTimeout = setTimeout(() => {
    setIcon(copyButton, "copy");
    copyStatus.textContent = "";
  }, 3600);
});

// The pause setting also applies to scroll entrances. OS motion settings take priority.
const motionToggle = document.querySelector(".motion-toggle");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function syncMotion() {
  const paused = root.dataset.motion === "off";
  const label = paused ? "Play animations" : "Pause animations";
  motionToggle.title = label;
  motionToggle.setAttribute("aria-label", label);
  setIcon(motionToggle, paused ? "play" : "pause");
}
syncMotion();
motionToggle.addEventListener("click", () => {
  document.querySelector(".intro").classList.add("entered");
  if (root.dataset.motion === "off") delete root.dataset.motion;
  else root.dataset.motion = "off";
  syncMotion();
  try { localStorage.setItem("at-motion", root.dataset.motion || "on"); } catch {}
});

if ("IntersectionObserver" in window) {
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entrance.unobserve(entry.target);
      if (root.dataset.motion !== "off" && !reducedMotion.matches) {
        entry.target.classList.add("in-view");
        entry.target.addEventListener("animationend", () => entry.target.classList.remove("in-view"), {once: true});
      }
    }
  }, {rootMargin: "0px 0px -5% 0px"});
  document.querySelectorAll(".project, .skills-grid, .job, .credentials, .education-grid, .contact-inner")
    .forEach(section => entrance.observe(section));
}
