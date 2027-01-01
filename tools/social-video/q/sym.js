// Subject-appropriate symbols. Faint, inside the card, bleeding off the edge.
const SYM={
 bio:['<path d="M32 8c14 10 14 38 0 48C18 46 18 18 32 8z"/><path d="M32 8v48"/>',
      '<circle cx="32" cy="32" r="20"/><circle cx="26" cy="27" r="5"/>',
      '<path d="M18 12c18 8 10 32 28 40M46 12c-18 8-10 32-28 40"/><path d="M22 20h20M20 32h24M22 44h20"/>'],
 chem:['<path d="M26 10h12v16l14 26H12l14-26z"/><path d="M20 40h24"/>',
       '<path d="M32 12l14 8v16l-14 8-14-8V20z"/><circle cx="32" cy="32" r="7"/>'],
 phys:['<circle cx="32" cy="32" r="6"/><ellipse cx="32" cy="32" rx="24" ry="10"/><ellipse cx="32" cy="32" rx="24" ry="10" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="24" ry="10" transform="rotate(-60 32 32)"/>',
       '<path d="M6 36c8-18 16 18 24 0s16 18 24 0"/>',
       '<path d="M18 46V28a14 14 0 0 1 28 0v18"/><path d="M18 46h10V28M46 46H36V28"/>'],
 math:['<path d="M14 20h36M26 20v28M40 20v28"/>',
       '<path d="M48 16H18l14 16-14 16h30"/>',
       '<path d="M40 14c-10 0-10 8-12 18s-2 18-12 18"/>'],
 pharm:['<rect x="10" y="26" width="44" height="14" rx="7"/><path d="M32 26v14"/>',
        '<path d="M16 26h32v6a16 16 0 0 1-32 0z"/><path d="M32 44v10M22 54h20"/>',
        '<path d="M32 50C18 40 10 32 10 24a10 10 0 0 1 22-5 10 10 0 0 1 22 5c0 8-8 16-22 26z"/>'],
 micro:['<ellipse cx="32" cy="32" rx="20" ry="11" transform="rotate(-20 32 32)"/><path d="M14 22l-6-5M50 42l6 5M20 44l-6 6M46 18l6-6"/>',
        '<circle cx="32" cy="32" r="16"/><path d="M32 16v32M16 32h32"/>'],
 lib:['<path d="M10 14h18a6 6 0 0 1 6 6v30a6 6 0 0 0-6-6H10z"/><path d="M54 14H36a6 6 0 0 0-6 6v30a6 6 0 0 1 6-6h18z"/>',
      '<circle cx="32" cy="32" r="22"/><ellipse cx="32" cy="32" rx="10" ry="22"/><path d="M10 32h44"/>'],
 comp:['<path d="M22 20L10 32l12 12M42 20l12 12-12 12M36 16l-8 32"/>',
       '<rect x="18" y="18" width="28" height="28" rx="4"/><path d="M26 10v8M38 10v8M26 46v8M38 46v8M10 26h8M10 38h8M46 26h8M46 38h8"/>']
};
function symbolsFor(code){
 const c=(code||'').toUpperCase();
 if(/^(BIO|BOT|ZOO)/.test(c))return SYM.bio;
 if(/^(CHM|PCH|CHEM)/.test(c))return SYM.chem;
 if(/^PHY/.test(c))return SYM.phys;
 if(/^(MTH|STA|MAT)/.test(c))return SYM.math;
 if(/^(PHA|PIO|ANA|BCH|MAN|PCO)/.test(c))return SYM.pharm;
 if(/^(PMB|MCB|MLS)/.test(c))return SYM.micro;
 if(/^(GST|ENT)/.test(c))return SYM.lib;
 if(/^(COS|CSC|CYB)/.test(c))return SYM.comp;
 return SYM.lib;
}
