const projects = [
  {
    key: "tally",
    number: "01 / 03",
    type: "Mobile app",
    floor: "Top floor / Tally",
    image: "./images/tally-site.jpg",
    imageAlt: "Tally website preview showing its expense tracking app",
    title: "Tally",
    description: "An expense tracker that turns supported bank and UPI alerts into categorized spending insights, budgets, and a clearer picture of where money goes.",
    live: "https://adityasingh38.github.io/tally/index.html",
    liveLabel: "Visit Tally",
    source: "https://github.com/adityasingh38/tally"
  },
  {
    key: "surge",
    number: "02 / 03",
    type: "Live events",
    floor: "Middle floor / Surge",
    image: "./images/surge-site.jpg",
    imageAlt: "Surge website preview showing offline event payments",
    title: "Surge",
    description: "Offline-first QR payments for crowded events. A transaction can be captured without signal and settled when connectivity returns.",
    live: "https://trysurge.in/",
    liveLabel: "Visit Surge",
    source: null
  },
  {
    key: "klik",
    number: "03 / 03",
    type: "Desktop tool",
    floor: "Ground floor / Klik",
    image: "./images/klik-app.png",
    imageAlt: "Klik desktop app preview showing its server browser",
    title: "Klik",
    description: "A desktop app for discovering and installing MCP servers, skills, and plugins in a simpler, more approachable workflow.",
    live: "https://github.com/adityasingh38/klik",
    liveLabel: "View Klik",
    source: null
  }
];

const experience = document.querySelector(".experience");
const shell = document.querySelector(".experience-shell");
const scene = document.querySelector(".scene");
const projectPanel = document.querySelector(".project-panel");
const floorNumber = document.querySelector("#floor-tag-number");
const floorLabel = document.querySelector("#floor-tag-label");
const projectButtons = [...document.querySelectorAll("[data-project]")];
const panel = {
  index: document.querySelector("#panel-index"),
  type: document.querySelector("#panel-type"),
  title: document.querySelector("#panel-title"),
  description: document.querySelector("#panel-description"),
  image: document.querySelector("#panel-image"),
  live: document.querySelector("#panel-live"),
  source: document.querySelector("#panel-source")
};
let activeIndex = -2;
let scrollTicking = false;

function showProject(index) {
  const nextIndex = ((index + 1 + projects.length + 1) % (projects.length + 1)) - 1;
  if (nextIndex === activeIndex) return;
  activeIndex = nextIndex;
  const isOverview = activeIndex === -1;
  shell.classList.toggle("is-focused", !isOverview);
  projectPanel.hidden = isOverview;
  scene.dataset.active = isOverview ? "overview" : projects[activeIndex].key;
  if (isOverview) {
    projectButtons.forEach(button => {
      button.classList.remove("is-active");
      button.setAttribute("aria-pressed", "false");
    });
    return;
  }
  const project = projects[activeIndex];
  projectPanel.dataset.project = project.key;
  floorNumber.textContent = String(activeIndex + 1).padStart(2, "0");
  floorLabel.textContent = project.floor;
  panel.index.textContent = project.number;
  panel.type.textContent = project.type;
  panel.title.textContent = project.title;
  panel.description.textContent = project.description;
  panel.image.src = project.image;
  panel.image.alt = project.imageAlt;
  panel.live.href = project.live;
  panel.live.textContent = project.liveLabel;
  panel.source.hidden = !project.source;
  if (project.source) panel.source.href = project.source;
  projectButtons.forEach(button => {
    const selected = button.dataset.project === project.key;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function goToProject(index) {
  showProject(index);
  if (window.matchMedia("(min-width: 1001px)").matches) {
    const distance = experience.offsetHeight - window.innerHeight;
    const target = experience.offsetTop + distance * ((activeIndex + 1.15) / (projects.length + 1));
    window.scrollTo({ top: target, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  } else {
    window.scrollTo({ top: experience.offsetTop, behavior: "auto" });
  }
}

projectButtons.forEach(button => button.addEventListener("click", () => {
  goToProject(projects.findIndex(project => project.key === button.dataset.project));
}));
document.querySelector("#previous-project").addEventListener("click", () => goToProject(activeIndex - 1));
document.querySelector("#next-project").addEventListener("click", () => goToProject(activeIndex + 1));

function updateFromScroll() {
  scrollTicking = false;
  if (!window.matchMedia("(min-width: 1001px)").matches) return;
  const distance = experience.offsetHeight - window.innerHeight;
  if (distance <= 0) return;
  const progress = Math.max(0, Math.min(1, (window.scrollY - experience.offsetTop) / distance));
  showProject(Math.min(2, Math.floor(progress * 4) - 1));
}

window.addEventListener("scroll", () => {
  if (!scrollTicking) {
    scrollTicking = true;
    window.requestAnimationFrame(updateFromScroll);
  }
}, { passive: true });
window.addEventListener("resize", updateFromScroll);
window.addEventListener("load", updateFromScroll);
showProject(-1);

window.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "")) return;
  const bounds = experience.getBoundingClientRect();
  if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
  if (event.key === "ArrowRight") { event.preventDefault(); goToProject(activeIndex + 1); }
  if (event.key === "ArrowLeft") { event.preventDefault(); goToProject(activeIndex - 1); }
});
