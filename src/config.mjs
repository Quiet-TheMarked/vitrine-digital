export const brand = {
  name: 'Vitrine Digital',
  url: 'https://vitrine-digital.viniguicoelho.chatgpt.site',
  email: null,
  phone: null,
  whatsapp: null,
  defaultLocale: 'pt-BR',
};

export const routes = {
  home: ['', ''],
  services: ['servicos', 'services'],
  how: ['como-funciona', 'how-it-works'],
  demos: ['demonstracoes', 'demonstrations'],
  directory: ['empresas', 'businesses'],
  plans: ['planos', 'plans'],
  faq: ['perguntas-frequentes', 'faq'],
  contact: ['contato', 'contact'],
};

export const locales = ['pt-BR', 'en-US'];
export function pathFor(key, locale, slug = '') {
  const en = locale === 'en-US';
  return `${en ? '/en' : ''}/${routes[key][en ? 1 : 0]}${slug ? `/${slug}` : ''}`.replace(/\/$/, '') || '/';
}
