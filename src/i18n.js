const STORAGE_KEY = 'wawitapp_language';

export function getStoredLanguage() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

let activeLanguage = getStoredLanguage();

export function syncLanguageCache(lang) {
  activeLanguage = lang === 'en' ? 'en' : 'es';
  try {
    window.localStorage.setItem(STORAGE_KEY, activeLanguage);
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = activeLanguage;
  }
  return activeLanguage;
}

export function getLanguage() {
  return activeLanguage;
}

export function tr(es, en, lang = activeLanguage) {
  return lang === 'en' ? en : es;
}

export const REPORT_REASONS = [
  {
    id: 'SPAM',
    es: 'Spam o contenido repetitivo',
    en: 'Spam or repetitive content',
  },
  {
    id: 'OFFENSIVE_OR_HARASSMENT',
    es: 'Acoso o lenguaje ofensivo',
    en: 'Harassment or offensive language',
  },
  {
    id: 'INAPPROPRIATE_CONTENT',
    es: 'Contenido inapropiado o falso',
    en: 'Inappropriate or misleading content',
  },
  {
    id: 'COMMERCIAL_OR_SCAM',
    es: 'Venta con fines de lucro o estafa',
    en: 'Commercial sale or scam',
  },
  {
    id: 'SAFETY_CONCERN',
    es: 'Riesgo para la seguridad de familias',
    en: 'Family or child safety concern',
  },
  {
    id: 'OTHER',
    es: 'Otro motivo',
    en: 'Other reason',
  },
];

export function reportReasonLabel(reasonId, lang = activeLanguage) {
  const found = REPORT_REASONS.find((r) => r.id === reasonId);
  if (!found) return reasonId || '';
  return lang === 'en' ? found.en : found.es;
}

export function localizeDonationCategory(cat, lang = activeLanguage) {
  if (lang !== 'en') return cat;
  switch (cat) {
    case 'Todo':
      return 'All';
    case 'Pañales':
      return 'Diapers';
    case 'Ropa':
      return 'Clothes';
    case 'Juguetes':
      return 'Toys';
    case 'Cuna/Carritos':
      return 'Cribs / Strollers';
    case 'Otros':
      return 'Other';
    default:
      return cat;
  }
}

export function localizeForumCategory(cat, lang = activeLanguage) {
  if (!cat) return cat;
  if (lang !== 'en') return cat;
  switch (cat.id) {
    case 'RECETAS':
      return {
        ...cat,
        title: 'Recipes & Feeding',
        description: 'Purees, BLW, and nutrition for babies aged 0 to 3.',
      };
    case 'SUENO':
      return {
        ...cat,
        title: 'Sleep Routines',
        description: 'Tips to improve rest and navigate sleep regressions.',
      };
    case 'ESTIMULACION':
      return {
        ...cat,
        title: 'Early Stimulation',
        description: 'Play ideas for motor and cognitive development.',
      };
    case 'SALUD':
      return {
        ...cat,
        title: 'Health & First Aid',
        description: 'Fever, choking, bumps, and key warning signs.',
      };
    default:
      return cat;
  }
}

export function localizeSortMode(modeObj, lang = activeLanguage) {
  if (!modeObj || lang !== 'en') return modeObj;
  switch (modeObj.id) {
    case 'MOST_RELEVANT':
      return {
        ...modeObj,
        label: 'Most relevant',
        description: 'Comments with the most reactions appear first.',
      };
    case 'MOST_RECENT':
      return {
        ...modeObj,
        label: 'Most recent',
        description: 'The newest comments appear first.',
      };
    case 'ALL_COMMENTS':
      return {
        ...modeObj,
        label: 'All comments',
        description: 'All comments in the conversation are displayed.',
      };
    default:
      return modeObj;
  }
}

export function localizeCommunityRule(rule, index, lang = activeLanguage) {
  if (lang !== 'en') return rule;
  switch (index) {
    case 0:
      return {
        ...rule,
        title: '1. Responsible parent or guardian',
        description:
          'You confirm you are a parent or legal guardian and register accurate information about your city and baby ages.',
      };
    case 1:
      return {
        ...rule,
        title: '2. 100% free & solidarity donations',
        description:
          'Selling, commercial swaps, or charging fees for items, shipping, or reservations is strictly prohibited.',
      };
    case 2:
      return {
        ...rule,
        title: '3. Respect, safety, and privacy',
        description:
          'Be respectful in Community, Forums, and Chats. Never share exact home addresses or photos of children without consent.',
      };
    case 3:
      return {
        ...rule,
        title: '4. 0–36 month solidarity rule & safe handoffs',
        description:
          'Families with babies aged 0–36 months can request donations; from 36 months they move to Historical Mode to donate and advise. Arrange handoffs in safe public places.',
      };
    default:
      return rule;
  }
}

export function localizeNotificationTitle(notification, lang = activeLanguage) {
  if (!notification) return '';
  const title = String(notification.title || '');
  if (lang !== 'en') return title;

  if (notification.type === 'COMMUNITY_COMMENT') {
    const match = title.match(/^Nuevo comentario de (.+)$/i);
    if (match) return `New comment from ${match[1]}`;
    return 'New comment on your post';
  }
  if (notification.type === 'FRIEND_REQUEST') {
    return 'New friend request';
  }
  if (notification.type === 'FRIEND_ACCEPTED') {
    return 'Friend request accepted';
  }
  if (notification.type === 'DONATION_REQUEST') {
    return 'New donation request';
  }
  if (notification.type === 'DONATION_ACCEPTED') {
    return 'Your donation request was accepted!';
  }
  if (notification.type === 'CHAT_MESSAGE') {
    return title.replace(/^Nuevo mensaje de /i, 'New message from ');
  }
  return title;
}

export function localizeNotificationBody(notification, lang = activeLanguage) {
  if (!notification) return '';
  const body = String(notification.body || '');
  if (lang !== 'en') return body;

  if (notification.type === 'COMMUNITY_COMMENT') {
    const match = body.match(/^(.+?) comentó tu publicación:\s*"(.+)"$/i);
    if (match) return `${match[1]} commented on your post: "${match[2]}"`;
    return body.replace(/comentó tu publicación:/i, 'commented on your post:');
  }
  if (notification.type === 'FRIEND_REQUEST') {
    return body.replace(/quiere conectar contigo en Wawitapp\.?$/i, 'wants to connect with you on Wawitapp.');
  }
  if (notification.type === 'FRIEND_ACCEPTED') {
    return body.replace(/aceptó tu solicitud de amistad\.?$/i, 'accepted your friend request.');
  }
  if (notification.type === 'DONATION_REQUEST') {
    return body
      .replace(/solicitó tu donación\s*/i, 'requested your donation ')
      .replace(/solicitó "/i, 'requested "');
  }
  if (notification.type === 'DONATION_ACCEPTED') {
    return body
      .replace(/aceptó entregarte\s*/i, 'accepted to hand off ')
      .replace(/\. ¡Ya puedes coordinar por chat!$/i, '. You can coordinate in chat now!');
  }
  return body;
}
