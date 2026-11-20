// Blog post list. Fills any element with a data-posts attribute from the JSON at its
// data-src URL (assets/data/posts.json, written by scripts/fetch-substack.mjs).
// If there are no posts yet, the element's original contents (the
// "under construction" banner) stay put.
(function () {
  document.querySelectorAll('[data-posts]').forEach(function (root) {
    fetch(root.getAttribute('data-src'))
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var posts = (data && data.posts) || [];
        if (posts.length) render(root, posts);
        setStatus(posts.length, data && data.updated);
      })
      .catch(function (err) {
        console.error('Could not load the blog posts:', err);
      });
  });

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function safeUrl(url) {
    return /^https:\/\//.test(url || '') ? url : '';
  }

  function formatDate(iso) {
    var date = new Date(iso);
    if (isNaN(date)) return '';
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function render(root, posts) {
    var list = el('ol', 'post-list');

    posts.forEach(function (post) {
      var link = safeUrl(post.link);
      var item = el('li', 'post');

      var cover = safeUrl(post.cover);
      if (cover) {
        var img = el('img', 'post-cover');
        img.src = cover;
        img.alt = '';
        img.loading = 'lazy';
        item.appendChild(img);
      }

      var text = el('div', 'post-text');
      var date = formatDate(post.date);
      if (date) {
        var time = el('time', 'post-date', date);
        time.dateTime = post.date;
        text.appendChild(time);
      }

      var heading = el('h2', 'post-title');
      if (link) {
        var a = el('a', null, post.title);
        a.href = link;
        heading.appendChild(a);
      } else {
        heading.textContent = post.title;
      }
      text.appendChild(heading);

      if (post.excerpt) text.appendChild(el('p', null, post.excerpt));
      item.appendChild(text);
      list.appendChild(item);
    });

    root.replaceChildren(list);
  }

  function setStatus(count, updated) {
    var countBox = document.querySelector('[data-post-count]');
    var updatedBox = document.querySelector('[data-post-updated]');
    if (countBox) countBox.textContent = count + ' object(s)';
    if (updatedBox && updated) updatedBox.textContent = 'Synced ' + formatDate(updated);
  }
})();
