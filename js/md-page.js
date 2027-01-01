// Shared renderer for Markdown project pages (see PROJECT-PAGES.md).
// The article body lives in a Markdown file in the project repo, so
// editing that file updates the page. Fetched and rendered here with
// a small Markdown parser covering: headings, paragraphs, bold,
// italic, strikethrough, inline code, links, images, lists, tables,
// fenced code, blockquotes, and horizontal rules.
//
// Per-page config lives on the #content element:
//   data-md-source        raw Markdown URL to fetch
//   data-md-fallback      human-readable URL for error/noscript
//   data-md-title         title used in the error state heading
//   data-md-known-ids     optional JSON map of slug -> anchor id,
//                         to preserve anchors from an earlier page
//   data-md-featured-link optional regex; a paragraph that is only a
//                         link matching it becomes the featured box
(function () {
  var content = document.getElementById("content");
  var toc = document.getElementById("toc");
  if (!content || !content.dataset.mdSource) return;
  var SOURCE = content.dataset.mdSource;
  var FALLBACK = content.dataset.mdFallback || SOURCE;
  var TITLE = content.dataset.mdTitle || document.title;
  var FEATURED_RE = content.dataset.mdFeaturedLink
    ? new RegExp(content.dataset.mdFeaturedLink) : null;

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function escAttr(s) {
    return esc(s).replace(/"/g, "&quot;");
  }
  function safeUrl(url) {
    return /^(https?:\/\/|mailto:|#|\/|\.)/.test(url) ? url : "#";
  }

  function inline(text) {
    var codes = [];
    text = text.replace(/`([^`]+)`/g, function (m, code) {
      codes.push("<code>" + esc(code) + "</code>");
      return "\u0000" + (codes.length - 1) + "\u0000";
    });
    text = esc(text);
    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, url) {
      return '<img src="' + escAttr(safeUrl(url)) + '" alt="' + escAttr(alt) + '">';
    });
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
      return '<a href="' + escAttr(safeUrl(url)) + '">' + label + "</a>";
    });
    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    text = text.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    text = text.replace(/(^|[^A-Za-z0-9])_([^_\n]+)_/g, "$1<em>$2</em>");
    text = text.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    text = text.replace(/\u0000(\d+)\u0000/g, function (m, i) { return codes[+i]; });
    return text;
  }

  function slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  // Optional slug -> id map, to preserve anchors from an earlier
  // version of a page. Supplied per page via data-md-known-ids.
  var KNOWN_IDS = {};
  try { KNOWN_IDS = JSON.parse(content.dataset.mdKnownIds || "{}"); } catch (e) {}

  function splitRow(line) {
    return line.trim().replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); });
  }
  function isTableSep(line) {
    return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.indexOf("-") !== -1;
  }

  function render(md) {
    var lines = md.replace(/\r\n?/g, "\n").split("\n");
    var html = [];
    var headings = [];
    var usedIds = {};
    var i = 0;

    function headingId(text) {
      var slug = slugify(text);
      var id = KNOWN_IDS[slug] || slug;
      if (usedIds[id]) { var n = 2; while (usedIds[id + "-" + n]) n++; id = id + "-" + n; }
      usedIds[id] = true;
      return id;
    }

    while (i < lines.length) {
      var line = lines[i];

      if (/^\s*$/.test(line)) { i++; continue; }

      var fence = line.match(/^\s*```/);
      if (fence) {
        var buf = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++; // closing fence
        html.push("<pre>" + esc(buf.join("\n")) + "</pre>");
        continue;
      }

      var h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (h) {
        var level = h[1].length;
        var text = h[2];
        var id = headingId(text);
        if (level === 2 || level === 3) headings.push({ level: level, text: text, id: id });
        html.push("<h" + level + ' id="' + id + '">' + inline(text) + "</h" + level + ">");
        i++;
        continue;
      }

      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { html.push("<hr>"); i++; continue; }

      if (/^\s*>/.test(line)) {
        var quote = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          quote.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        html.push("<blockquote>" + render(quote.join("\n")).html + "</blockquote>");
        continue;
      }

      if (line.indexOf("|") !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        var headCells = splitRow(line);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].indexOf("|") !== -1 && !/^\s*$/.test(lines[i])) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        var t = "<table><thead><tr>" +
          headCells.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") +
          "</tr></thead><tbody>";
        rows.forEach(function (row) {
          t += "<tr>" + row.map(function (c, idx) {
            return idx === 0 ? "<th>" + inline(c) + "</th>" : "<td>" + inline(c) + "</td>";
          }).join("") + "</tr>";
        });
        html.push(t + "</tbody></table>");
        continue;
      }

      var item = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
      if (item) {
        var ordered = /\d/.test(item[2]);
        var items = [];
        while (i < lines.length) {
          var m = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
          if (!m) break;
          var entry = { indent: m[1].length, text: m[3] };
          i++;
          // Continuation lines indented under the item.
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) &&
                 !/^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i])) {
            entry.text += " " + lines[i].trim();
            i++;
          }
          items.push(entry);
        }
        html.push(renderList(items, ordered));
        continue;
      }

      var para = [line.trim()];
      i++;
      while (i < lines.length && !/^\s*$/.test(lines[i]) &&
             !/^(#{1,6})\s+/.test(lines[i]) && !/^\s*```/.test(lines[i]) &&
             !/^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i]) && !/^\s*>/.test(lines[i]) &&
             !(lines[i].indexOf("|") !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1]))) {
        para.push(lines[i].trim());
        i++;
      }
      html.push("<p>" + inline(para.join(" ")) + "</p>");
    }
    return { html: html.join("\n"), headings: headings };
  }

  function renderList(items, ordered) {
    var tag = ordered ? "ol" : "ul";
    var out = "<" + tag + ">";
    var depth = 0;
    items.forEach(function (entry, idx) {
      var level = entry.indent >= 2 ? 1 : 0;
      if (idx === 0) {
        out += "<li>" + inline(entry.text);
      } else if (level > depth) {
        out += "<" + tag + "><li>" + inline(entry.text);
      } else if (level < depth) {
        out += "</li></" + tag + "></li><li>" + inline(entry.text);
      } else {
        out += "</li><li>" + inline(entry.text);
      }
      depth = level;
    });
    out += "</li>";
    if (depth > 0) out += "</" + tag + "></li>";
    return out + "</" + tag + ">";
  }

  function decorate() {
    // Match the static page's treatment: the italic mirror note is
    // muted, the first plain paragraph is the tagline, and a
    // paragraph that is only the repo link becomes the featured box.
    var paras = content.querySelectorAll(":scope > p");
    var sawTagline = false;
    paras.forEach(function (p) {
      var onlyLink = p.children.length === 1 && p.firstElementChild.tagName === "A" &&
        p.textContent.trim() === p.firstElementChild.textContent.trim();
      var onlyEm = p.children.length === 1 && p.firstElementChild.tagName === "EM";
      if (onlyEm && !sawTagline) {
        p.className = "note";
      } else if (onlyLink && FEATURED_RE && FEATURED_RE.test(p.firstElementChild.href)) {
        var div = document.createElement("div");
        div.className = "featured";
        var a = p.firstElementChild;
        a.className = "featured-link";
        div.appendChild(a);
        p.replaceWith(div);
      } else if (!sawTagline) {
        p.className = "tagline";
        sawTagline = true;
      }
    });
  }

  function buildToc(headings) {
    toc.innerHTML = headings.map(function (h) {
      var cls = h.level === 2 ? "toc-top" : "toc-sub";
      return '<li class="' + cls + '"><a href="#' + h.id + '">' + esc(h.text) + "</a></li>";
    }).join("");
  }

  fetch(SOURCE, { cache: "no-cache" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    })
    .then(function (md) {
      var result = render(md);
      content.innerHTML = result.html;
      decorate();
      buildToc(result.headings);
      if (location.hash) {
        var target = document.getElementById(location.hash.slice(1));
        if (target) target.scrollIntoView();
      }
    })
    .catch(function () {
      content.innerHTML = "<h1>" + esc(TITLE) + "</h1>" +
            '<p class="load-state">This page could not load its content. ' +
            'You can read it directly at <a href="' + escAttr(FALLBACK) + '">' +
            esc(FALLBACK.replace(/^https?:\/\//, "")) + "</a>.</p>";
    });
})();

// Theme switcher wiring, shared by Markdown project pages. The
// no-flash theme script stays inline in each page's <head>.
(function () {
  var colors = { light: "#fafafa", dark: "#111417", retro: "#5c94fc", crystal: "#000088" };
  var buttons = document.querySelectorAll("[data-theme-choice]");
  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelector('meta[name="theme-color"]').setAttribute("content", colors[theme]);
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-choice") === theme));
    });
  }
  apply(document.documentElement.getAttribute("data-theme") || "light");
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var theme = b.getAttribute("data-theme-choice");
      apply(theme);
      try { localStorage.setItem("theme", theme); } catch (e) {}
    });
  });
})();
