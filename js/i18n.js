/** Language helpers. The page language comes from <html lang>; /en/ pages are one folder deeper. */
export const getLang = () => (document.documentElement.lang === 'en' ? 'en' : 'id');
export const getRoot = () => (getLang() === 'en' ? '../' : '');

/** Pick the text for the current language: t('Beranda', 'Home'). */
export const t = (id, en) => (getLang() === 'en' ? en : id);
