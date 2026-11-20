// Project cards. Fills any element with a data-projects attribute from the JSON list
// at its data-src URL (assets/data/projects.json). Each project looks like:
//   { "name": "...", "description": "...", "status": "live" | "soon", "ai": true,
//     "link": "https://...", "linkLabel": "Play" }
// "ai": true adds an orange "AI-Assisted" badge. "link" and "linkLabel" are optional. The window's status bar counts are updated too.
(function () {
  document.querySelectorAll('[data-projects]').forEach(function (root) {
    fetch(root.getAttribute('data-src'))
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (projects) {
        render(root, projects);
      })
      .catch(function (err) {
        console.error('Could not load the project list:', err);
      });
  });

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function render(root, projects) {
    var grid = el('div', 'project-grid');
    var live = 0;

    projects.forEach(function (project) {
      var isLive = project.status === 'live';
      if (isLive) live++;

      var card = el('article', 'project');
      card.appendChild(el('h3', null, project.name));
      var badges = el('div', 'badges');
      badges.appendChild(el('span', isLive ? 'badge badge-live' : 'badge', isLive ? 'Live' : 'Coming soon'));
      if (project.ai) badges.appendChild(el('span', 'badge badge-ai', 'AI-Assisted'));
      card.appendChild(badges);
      card.appendChild(el('p', null, project.description));

      if (/^https?:\/\//.test(project.link || '')) {
        var link = el('a', 'btn', (project.linkLabel || 'Open') + ' →');
        link.href = project.link;
        card.appendChild(link);
      }
      grid.appendChild(card);
    });

    root.replaceChildren(grid);

    var countBox = document.querySelector('[data-project-count]');
    var liveBox = document.querySelector('[data-project-live]');
    if (countBox) countBox.textContent = projects.length + ' object(s)';
    if (liveBox) liveBox.textContent = live + ' live';
  }
})();
