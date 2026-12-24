/* =====================================================================
   PROJECT LINKS: the one place to edit them.

   Each project link on the page has a data-link="<key>" attribute.
   When a value below is a URL, the page uses it. When it is null, the
   page keeps its fallback: a "More on GitHub" link to the profile.

   To add a repository or demo later, paste the URL here. Nothing else
   needs to change. (The same fallbacks are also written in index.html,
   so the links still work without JavaScript.)
   ===================================================================== */

export const PROFILE = 'https://github.com/hariomkumar4572';

export const PROJECT_LINKS = {
  // Checked on 24 Dec 2026: the repository is public.
  resumeAgent: { url: 'https://github.com/hariomkumar4572/AI-Resume-Interview-Agent', label: 'Code on GitHub' },

  // No confirmed repository yet. Paste the URL in `url` when there is one.
  breastCancer: { url: null, label: 'Code on GitHub' },

  // No confirmed repository or live demo yet.
  mushibat: { url: 'https://github.com/hariomkumar4572/Mushibat-healthcare', label: 'Code on GitHub' },

  // Not public yet (checked 24 Dec 2026). Links marked data-optional stay hidden until a URL is set here.
  echoAI: { url: null, label: 'Code on GitHub' },
  apnaGo: { url: null, label: 'Code on GitHub' },
};

export const EMAIL = 'hariom995522@gmail.com';

/** Point every [data-link] at its URL from PROJECT_LINKS, if one is set. */
export function applyProjectLinks(root = document) {
  for (const a of root.querySelectorAll('a[data-link]')) {
    const entry = PROJECT_LINKS[a.dataset.link];
    if (!entry || !entry.url) continue;
    a.href = entry.url;
    a.hidden = false;
    const hidden = a.querySelector('.sr-only');
    a.textContent = entry.label;
    if (hidden) a.append(hidden);
  }
}
