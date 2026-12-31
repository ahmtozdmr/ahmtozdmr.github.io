const GITHUB_USER = 'ahmtozdmr';

const LANG_COLORS = {
  Rust: '#dea584',
  Python: '#3572a5',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Go: '#00add8',
  C: '#555555',
  'C++': '#f34b7d',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
};

const CUSTOM_DESCRIPTIONS = {
  rustremote:
    "Windows için sekmeli uzak bağlantı yöneticisi: SSH, SFTP, RDP, VNC, seri port ve web. Şifreli parola kasası ile mRemoteNG'ye açık kaynak alternatif (Rust & Tauri).",
  PasPing:
    "Excel'den yapıştırılan hostname/IP listesine sürekli ping atan, kurulumsuz ve yönetici yetkisi istemeyen tek dosyalık Windows aracı.",
  iyiPing:
    "PasPing'in iyi diliyle yazılmış sürümü: tek exe ile ping, port kontrolü ve Excel aktarımı.",
  'iyi-icmp':
    'iyi programlama diline yazdığım ping (ICMP) modülü. Depo, dilin bu modülü taşıyan kopyası.',
  'openvpn-noc':
    'OpenVPN sunucuları için gerçek zamanlı izleme paneli: istemciler, sertifikalar, IP havuzu ve trafik. Demo verisiyle hemen denenebilir.',
  'nagios-xi-ops':
    'Nagios XI 5.x için agent skill ve ek paket gerektirmeyen Python araçları.',
  'infra-agent-skills':
    "Sunucu yönetimi için agent skill'leri: Dell OME ve iDRAC, OpenVPN, Zabbix, Nagios XI, Linux diskleri ve Rust denetimi.",
  'capraz-sec':
    "Agent skill: Gemini'ın kodunuzu güvenlik açıklarına karşı denetlemesini ve her bulguyu doğrulamasını sağlar (Beta).",
};

const FEATURED_REPOS = new Set(['rustremote']);
const EXCLUDED_REPOS = new Set(['iyi', 'rustyard', 'ahmtozdmr.github.io']);

// Year
const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

// Theme toggle
const themeBtn = document.getElementById('themeToggle');
if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const current = root.dataset.theme || (prefersDark ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch (_) {}
  });
}

function escapeHtml(text) {
  const el = document.createElement('span');
  el.textContent = text;
  return el.innerHTML;
}

function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '#';
  } catch (_) {
    return '#';
  }
}

function hostnameLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch (_) {
    return url;
  }
}

function renderRepoCard(repo) {
  const isFeatured = FEATURED_REPOS.has(repo.name);
  const desc = CUSTOM_DESCRIPTIONS[repo.name] || repo.description || 'Açıklama eklenmemiş.';
  const lang = repo.language;
  const dot = LANG_COLORS[lang] || '#71717a';
  const homepage = repo.homepage ? safeUrl(repo.homepage) : null;

  const badgeHtml = isFeatured
    ? '<span class="badge">Öne Çıkan</span>'
    : repo.fork
      ? '<span class="badge badge-muted">Fork</span>'
      : '';

  const extHtml =
    homepage && homepage !== '#'
      ? `<a class="card-ext" href="${escapeHtml(homepage)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(hostnameLabel(homepage))} sitesine git">${escapeHtml(hostnameLabel(homepage))} ↗</a>`
      : '';

  const metaParts = [];
  if (lang) {
    metaParts.push(`<span class="lang"><span class="lang-dot" style="--dot:${dot}"></span>${escapeHtml(lang)}</span>`);
  }
  if (repo.stargazers_count > 0) {
    metaParts.push(`<span>★ ${repo.stargazers_count}</span>`);
  }
  if (repo.forks_count > 0) {
    metaParts.push(`<span>⑂ ${repo.forks_count}</span>`);
  }

  return `
    <article class="card${isFeatured ? ' card-featured' : ''}">
      <div class="card-top">
        <div class="card-title-row">
          <h3><a href="${escapeHtml(safeUrl(repo.html_url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(repo.name)}</a></h3>
          ${badgeHtml}
        </div>
        ${extHtml}
      </div>
      <p class="card-desc">${escapeHtml(desc)}</p>
      ${metaParts.length ? `<div class="card-footer mono">${metaParts.join('')}</div>` : ''}
    </article>
  `;
}

async function syncGitHubRepos() {
  const grid = document.getElementById('projectGrid');
  const status = document.getElementById('syncStatus');
  if (!grid) return;

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(GITHUB_USER)}/repos?sort=updated&per_page=12`,
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!res.ok) return;

    const repos = await res.json();
    if (!Array.isArray(repos) || repos.length === 0) return;

    const sorted = repos
      .filter((r) => !r.archived && !EXCLUDED_REPOS.has(r.name))
      .sort((a, b) => {
        const aFeat = FEATURED_REPOS.has(a.name) ? 1 : 0;
        const bFeat = FEATURED_REPOS.has(b.name) ? 1 : 0;
        if (aFeat !== bFeat) return bFeat - aFeat;
        if (a.fork !== b.fork) return a.fork ? 1 : -1;
        return b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at);
      });

    grid.innerHTML = sorted.map(renderRepoCard).join('');
    if (status) {
      status.textContent = `${sorted.length} repo`;
    }
  } catch (_) {
    // Keep baked-in static markup if offline or rate-limited
  }
}

syncGitHubRepos();
