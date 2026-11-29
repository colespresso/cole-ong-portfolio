const caseLinks = [...document.querySelectorAll('.internship-nav a')];
const cases = caseLinks.map(link => document.getElementById(link.hash.slice(1)));

function updateCurrentCase() {
  const navBottom = document.querySelector('.internship-nav').getBoundingClientRect().bottom;
  const active = cases.findLastIndex(study => study.getBoundingClientRect().top <= navBottom + 60);

  caseLinks.forEach((link, index) => {
    if (active === index) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

let framePending = false;
function scheduleUpdate() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(() => {
    framePending = false;
    updateCurrentCase();
  });
}

window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('hashchange', scheduleUpdate);
document.addEventListener('toggle', scheduleUpdate, true);
updateCurrentCase();
