(() => {
  if (window.parent === window || !new URLSearchParams(location.search).has('embed')) return;
  document.body.classList.add('map-embedded');
  const content = document.querySelector('main');
  const reportHeight = () => {
    const height = Math.ceil(content.getBoundingClientRect().height);
    if (height) window.parent.postMessage({type: 'arabic-map-height', height}, '*');
  };
  new ResizeObserver(reportHeight).observe(content);
  reportHeight();
})();
