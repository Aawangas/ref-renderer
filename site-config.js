window.REF_RENDERER_MEDIA_BASE = "";
window.refMediaUrl = function(relPath) {
  var clean = String(relPath || '').replace(/^\.\//, '');
  var base = window.REF_RENDERER_MEDIA_BASE || '';
  return base ? base.replace(/\/+$/, '') + '/' + clean : clean;
};
window.refIsLocalDev = function() {
  return ['127.0.0.1', 'localhost', '[::1]'].indexOf(location.hostname) !== -1;
};
document.addEventListener('DOMContentLoaded', function() {
  var btn = document.getElementById('copy-bibtex');
  var pre = document.getElementById('bibtex-code');
  if (!btn || !pre) return;
  btn.addEventListener('click', function() {
    var text = pre.textContent || '';
    var done = function() {
      btn.textContent = 'Copied';
      btn.classList.add('copied');
      clearTimeout(btn._t);
      btn._t = setTimeout(function() {
        btn.textContent = 'Copy BibTeX';
        btn.classList.remove('copied');
      }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function() {});
    }
  });
});
