// DBV Rust desde Cero — Visor de capturas de la web del proyecto (GitHub Pages)
// Copyright (c) 2026 David Bueno Vallejo · MIT License
// Abre en grande cualquier captura de la galería o del hero; se cierra con la ×, un clic fuera o Escape, y devuelve
// el foco a la imagen que lo abrió.
(function () {
  const caja = document.getElementById('lightbox');
  const imagen = document.getElementById('lightbox-img');
  const pie = document.getElementById('lightbox-caption');
  const cerrar = document.getElementById('lightbox-close');
  let origen = null;

  function abrir(img) {
    origen = img;
    imagen.src = img.currentSrc || img.src;
    imagen.alt = img.alt || '';
    pie.textContent = img.alt || '';
    caja.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    cerrar.focus();
  }

  function cerrarVisor() {
    caja.classList.add('hidden');
    imagen.removeAttribute('src');
    document.body.style.overflow = '';
    if (origen) origen.focus();
  }

  document.querySelectorAll('.showcase-card img, .hero-screenshot').forEach(function (img) {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.addEventListener('click', function () { abrir(img); });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(img); }
    });
  });

  cerrar.addEventListener('click', cerrarVisor);
  caja.addEventListener('click', function (e) {
    if (e.target === caja || e.target.classList.contains('lightbox-container')) cerrarVisor();
  });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !caja.classList.contains('hidden')) cerrarVisor();
  });
})();
