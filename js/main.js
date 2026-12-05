(function () {
  const USERNAME = "kevinnguy";
  const LIST = document.getElementById("repo-list");
  const API_URL = `https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=100`;

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
      });
    } catch (e) {
      return iso;
    }
  }

  function render(repos) {
    LIST.innerHTML = "";

    const visible = repos.filter((repo) => !repo.fork && !repo.archived);

    if (visible.length === 0) {
      LIST.innerHTML = '<p class="error">No public repositories found.</p>';
      return;
    }

    visible.forEach((repo) => {
      const el = document.createElement("article");
      el.className = "repo";

      const description = escapeHtml(repo.description || "No description.");
      const language = repo.language ? `<span>${escapeHtml(repo.language)}</span>` : "";
      const stars = repo.stargazers_count ? `<span>★ ${repo.stargazers_count}</span>` : "";
      const updated = repo.pushed_at ? formatDate(repo.pushed_at) : "";

      const meta = [language, stars, updated].filter(Boolean).join("  ·  ");

      el.innerHTML = `
        <h3><a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener">${escapeHtml(repo.name)}</a></h3>
        <p>${description}</p>
        <div class="meta">${meta}</div>
      `;
      LIST.appendChild(el);
    });
  }

  function showError(message) {
    LIST.innerHTML = `<p class="error">Unable to load projects: ${escapeHtml(message)}</p>`;
  }

  async function load() {
    try {
      const res = await fetch(API_URL, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) {
        throw new Error(`GitHub API responded ${res.status}`);
      }
      const repos = await res.json();
      render(repos);
    } catch (err) {
      showError(err.message || String(err));
    }
  }

  load();
})();
