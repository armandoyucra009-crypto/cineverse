// ═══════════════════════════════════════════
//  CineVerse — D-Pad Navigation Module
// ═══════════════════════════════════════════

const Navigation = (() => {

  // Navegar entre secciones desde el sidebar
  function initSidebar() {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => switchSection(item.dataset.section));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          switchSection(item.dataset.section);
        }
      });
    });
  }

  function switchSection(id) {
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));

    const navItem = document.querySelector(`.nav-item[data-section="${id}"]`);
    const section = document.getElementById(`section-${id}`);

    if (navItem) navItem.classList.add('active');
    if (section) section.classList.add('active');

    // Scroll al top cuando se cambia de sección
    document.getElementById('main-content').scrollTop = 0;
  }

  // D-Pad horizontal en filas de tarjetas
  function initDPad() {
    document.addEventListener('keydown', (e) => {
      const focused = document.activeElement;
      if (!focused) return;

      switch (e.key) {
        case 'ArrowRight':
          focusNext(focused, 'right');
          e.preventDefault();
          break;
        case 'ArrowLeft':
          focusNext(focused, 'left');
          e.preventDefault();
          break;
        case 'ArrowDown':
          focusNext(focused, 'down');
          e.preventDefault();
          break;
        case 'ArrowUp':
          focusNext(focused, 'up');
          e.preventDefault();
          break;
        case 'Enter':
          if (focused.tagName !== 'INPUT' && focused.tagName !== 'BUTTON') {
            focused.click();
          }
          break;
        case 'Backspace':
        case 'GoBack':
          // Cerrar modal si está abierto
          const modal = document.getElementById('detailModal');
          if (!modal.classList.contains('hidden')) {
            modal.classList.add('hidden');
            e.preventDefault();
          }
          break;
      }
    });
  }

  function focusNext(current, dir) {
    const allFocusable = Array.from(
      document.querySelectorAll('[tabindex="0"]:not([disabled]), button:not([disabled]), input:not([disabled]), a')
    ).filter(el => el.offsetParent !== null); // solo visibles

    const idx = allFocusable.indexOf(current);
    if (idx === -1) return;

    // Para filas horizontales, left/right navega en la misma fila
    if (dir === 'right' && idx < allFocusable.length - 1) {
      allFocusable[idx + 1].focus();
    } else if (dir === 'left' && idx > 0) {
      allFocusable[idx - 1].focus();
    } else if (dir === 'down' && idx < allFocusable.length - 1) {
      allFocusable[idx + 1].focus();
    } else if (dir === 'up' && idx > 0) {
      allFocusable[idx - 1].focus();
    }
  }

  function init() {
    initSidebar();
    initDPad();
  }

  return { init, switchSection };
})();
