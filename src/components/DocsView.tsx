import React, { useEffect, useState } from 'react';
import { BookOpen, Download } from 'lucide-react';

const DOCS = [
  { id: 'SKILL.md', label: 'Skill Guide (SKILL.md)' },
  { id: 'INSTALL.md', label: 'Install & CLI (INSTALL.md)' },
  { id: 'sound.md', label: 'Sound Guide' },
  { id: 'library.md', label: 'Cast & Sets Library' },
  { id: 'animation-camera.md', label: 'Animation & Camera' },
  { id: 'style-analysis.md', label: 'Style Analysis' },
];

export const DocsView: React.FC = () => {
  const [selected, setSelected] = useState('SKILL.md');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/toi/docs/${selected}`)
      .then((r) => (r.ok ? r.text() : 'Document unavailable.'))
      .then((text) => setContent(text))
      .catch(() => setContent('Could not load document.'))
      .finally(() => setLoading(false));
  }, [selected]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-5">
      <aside className="rounded-2xl border border-white/10 bg-[#150f26] p-2.5 h-fit space-y-1">
        <div className="px-2.5 py-2 text-xs uppercase tracking-wider text-[#9a8ebc] font-semibold flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#49cbe8]" /> References
        </div>
        {DOCS.map((doc) => (
          <button
            key={doc.id}
            onClick={() => setSelected(doc.id)}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition ${
              selected === doc.id
                ? 'bg-[#0049cf]/30 text-white border border-[#49cbe8]/40'
                : 'text-[#c9bee4] hover:bg-white/5 border border-transparent'
            }`}
          >
            {doc.label}
          </button>
        ))}
        <div className="pt-2.5 mt-2.5 border-t border-white/10 space-y-1.5 px-1">
          <div className="px-1.5 text-[10px] uppercase tracking-wider text-[#9a8ebc] font-semibold">
            Download Updated Skill
          </div>
          <a
            href="/toi-style.skill"
            download="toi-style.skill"
            className="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg bg-[#0049cf] hover:bg-[#1a5ee0] text-white text-xs font-semibold transition"
          >
            <Download className="w-3.5 h-3.5" /> toi-style.skill
          </a>
          <a
            href="/toi/docs/SKILL.md"
            download="SKILL.md"
            className="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#e6e0f5] text-xs font-medium transition"
          >
            <Download className="w-3.5 h-3.5" /> SKILL.md only
          </a>
        </div>
      </aside>
      <article className="rounded-2xl border border-white/10 bg-[#150f26] p-6 overflow-x-auto">
        {loading ? (
          <p className="text-sm text-[#9a8ebc]">Loading {selected}…</p>
        ) : (
          <pre className="whitespace-pre-wrap break-words font-mono-code text-[12.5px] leading-relaxed text-[#e6e0f5]">
            {content}
          </pre>
        )}
      </article>
    </div>
  );
};
