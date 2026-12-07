import {
  CURATED_CITIES,
  DEFAULT_COMMENT_PREVIEW_LIMIT,
  HISTORICAL_MODE_THRESHOLD_MONTHS,
  MAX_FAMILY_BABIES,
} from './constants.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function nl2brSafe(str) {
  return escapeHtml(str).replace(/\n/g, '<br>');
}

export function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return parts.map((p) => p[0].toUpperCase()).join('') || 'W';
}

export function normalizeText(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const ALL_CITIES = (() => {
  const tzCities = [];
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      for (const tz of Intl.supportedValuesOf('timeZone')) {
        if (tz.includes('/') && !tz.startsWith('Etc/') && !tz.startsWith('SystemV/')) {
          const parts = tz.split('/');
          const region = parts[0].replace(/_/g, ' ');
          const city = parts[parts.length - 1].replace(/_/g, ' ');
          if (city.length > 2 && !/^[A-Z0-9]+$/.test(city)) {
            tzCities.push(`${city}, ${region}`);
          }
        }
      }
    }
  } catch {
    // fallback silently
  }
  return Array.from(new Set([...CURATED_CITIES, ...tzCities]));
})();

const NORMALIZED_CITY_SET = new Set(ALL_CITIES.map((c) => c.trim().toLowerCase()));

const REGION_COUNTRY_BY_CITY_KEY = (() => {
  const map = new Map();
  for (const city of CURATED_CITIES) {
    const parts = city.split(',').map((s) => normalizeText(s));
    if (parts.length >= 2) {
      if (!map.has(parts[0])) map.set(parts[0], parts[parts.length - 1]);
    }
  }
  return map;
})();

export function searchCities(query, limit = 15) {
  const clean = normalizeText(query);
  if (!clean) return CURATED_CITIES.slice(0, limit);
  const starts = [];
  const contains = [];
  for (const city of ALL_CITIES) {
    const n = normalizeText(city);
    if (n.startsWith(clean)) starts.push(city);
    else if (n.includes(clean)) contains.push(city);
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit);
}

export function isValidCity(city) {
  const trimmed = String(city || '').trim().toLowerCase();
  return Boolean(trimmed) && NORMALIZED_CITY_SET.has(trimmed);
}

function parseLocationParts(raw) {
  const clean = normalizeText(raw);
  if (!clean) return null;
  const segments = clean.split(',').map((s) => s.trim()).filter(Boolean);
  if (!segments.length) return null;
  if (segments.length === 1) {
    const key = segments[0];
    return {
      full: clean,
      regionKey: key,
      countryKey: REGION_COUNTRY_BY_CITY_KEY.get(key) || key,
    };
  }
  const locality = segments[0];
  const parent = segments[segments.length - 1];
  const parentCountry = REGION_COUNTRY_BY_CITY_KEY.get(parent);
  if (parentCountry && parentCountry !== parent) {
    return { full: clean, regionKey: parent, countryKey: parentCountry };
  }
  return { full: clean, regionKey: locality, countryKey: parent };
}

export function locationProximityTier(userLoc, otherLoc) {
  const u = parseLocationParts(userLoc);
  const o = parseLocationParts(otherLoc);
  if (!u || !o) return 3;
  if (u.full === o.full || (u.countryKey === o.countryKey && u.regionKey === o.regionKey)) return 1;
  if (u.countryKey && u.countryKey === o.countryKey) return 2;
  return 3;
}

export function isSameResidenceArea(userLoc, otherLoc) {
  return locationProximityTier(userLoc, otherLoc) === 1;
}

export function isValidEmail(email) {
  return /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(String(email || '').trim());
}

export function normalizeInviteCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function parseLocalDate(isoStr) {
  if (!isoStr) return null;
  const m = String(isoStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function monthsBetween(startDate, endDate = new Date()) {
  if (!startDate) return 0;
  let months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
  if (endDate.getDate() < startDate.getDate()) months -= 1;
  return Math.max(0, months);
}

export function daysBetween(startDate, endDate = new Date()) {
  if (!startDate) return 0;
  const startUtc = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const endUtc = Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  return Math.floor((endUtc - startUtc) / 86400000);
}

export function isHistoricalMode(birthIso) {
  const birth = parseLocalDate(birthIso);
  if (!birth) return false;
  return monthsBetween(birth, new Date()) >= HISTORICAL_MODE_THRESHOLD_MONTHS;
}

export function canRequestDonations(birthIso) {
  return !isHistoricalMode(birthIso);
}

export function formatBirthDateDisplay(isoStr) {
  const d = parseLocalDate(isoStr);
  if (!d) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd} / ${mm} / ${d.getFullYear()}`;
}

function pluralize(v, singular, plural) {
  return v === 1 ? `1 ${singular}` : `${v} ${plural}`;
}

export function formatBabyAgeDuration(birthIso) {
  const birth = parseLocalDate(birthIso);
  if (!birth) return '';
  const now = new Date();
  const totalDays = daysBetween(birth, now);
  if (totalDays < 0) return 'Bebé en camino';
  if (totalDays === 0) return 'Recién nacido (hoy)';
  if (totalDays < 7) return pluralize(totalDays, 'día', 'días');

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();
  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years === 0 && months === 0) {
    const weeks = Math.floor(totalDays / 7);
    const rem = totalDays % 7;
    return rem === 0
      ? pluralize(weeks, 'semana', 'semanas')
      : `${pluralize(weeks, 'semana', 'semanas')} y ${pluralize(rem, 'día', 'días')}`;
  }
  if (years === 0) {
    const mt = pluralize(months, 'mes', 'meses');
    return days > 0 ? `${mt} y ${pluralize(days, 'día', 'días')}` : mt;
  }
  const yt = pluralize(years, 'año', 'años');
  if (months > 0) return `${yt} y ${pluralize(months, 'mes', 'meses')}`;
  if (days > 0) return `${yt} y ${pluralize(days, 'día', 'días')}`;
  return yt;
}

export function formatBabyElapsedMessage(birthIso, babyName = '') {
  const birth = parseLocalDate(birthIso);
  const clean = String(babyName || '').trim();
  const useName = clean && clean.toLowerCase() !== 'mi bebé' ? clean : '';
  if (!birth) return useName || 'Bebé Wawitapp';
  const totalDays = daysBetween(birth, new Date());
  if (totalDays < 0) return useName ? `${useName} · Bebé en camino` : 'Bebé en camino';
  if (totalDays === 0) return useName ? `${useName} nació hoy` : 'Tu bebé nació hoy';
  const duration = formatBabyAgeDuration(birthIso);
  return useName ? `${useName} lleva ${duration} contigo` : `Tu bebé lleva ${duration} contigo`;
}

export function resolveMilestoneStage(birthIso) {
  if (isHistoricalMode(birthIso)) {
    return {
      key: 'HISTORICAL',
      badge: 'Modo Histórico 💛',
      subtitle: 'Mayor de 36 meses · Listo para apoyar',
      image: './assets/baby_stage_historical.jpg',
      isHistorical: true,
      progress: 100,
    };
  }
  const birth = parseLocalDate(birthIso);
  const totalDays = Math.max(0, daysBetween(birth, new Date()));
  const months = monthsBetween(birth, new Date());
  const progress = Math.min(100, Math.max(4, Math.round((totalDays / 1095) * 100)));
  if (totalDays < 30) {
    return {
      key: 'NEWBORN',
      badge: 'Primeros días ✨',
      subtitle: 'Recién nacido · Etapa de bienvenida',
      image: './assets/baby_stage_newborn.jpg',
      isHistorical: false,
      progress,
    };
  }
  if (months < 12) {
    return {
      key: 'INFANT',
      badge: 'Primer año 💜',
      subtitle: 'Etapa lactante · Creciendo cada día',
      image: './assets/baby_stage_infant.jpg',
      isHistorical: false,
      progress,
    };
  }
  return {
    key: 'TODDLER',
    badge: 'Peque explorador 🌱',
    subtitle: 'De 1 a 3 años · Modo Activo',
    image: './assets/baby_stage_toddler.jpg',
    isHistorical: false,
    progress,
  };
}

export function normalizeFamilyBabies(babies, fallbackBirthIso = null) {
  const limited = (babies || []).slice(0, MAX_FAMILY_BABIES).filter((b) => b && b.birth_date);
  if (!limited.length) {
    return fallbackBirthIso ? [{ id: 'baby-1', name: 'Mi bebé', birth_date: fallbackBirthIso }] : [];
  }
  return limited.map((b, idx) => ({
    id: (b.id || '').trim() || `baby-${idx + 1}`,
    name: (b.name || '').trim() || (limited.length === 1 ? 'Mi bebé' : `Bebé ${idx + 1}`),
    birth_date: b.birth_date,
  }));
}

export function resolveEffectiveBabyBirthDate(babies, fallbackBirthIso = null) {
  const valid = (babies || []).slice(0, MAX_FAMILY_BABIES).map((b) => b.birth_date).filter(Boolean);
  if (!valid.length) return fallbackBirthIso;
  return valid.reduce((latest, cur) => (cur > latest ? cur : latest), valid[0]);
}

export function formatRelativeTime(iso) {
  if (!iso) return 'Hace un momento';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);
  if (mins < 1) return 'Ahora mismo';
  if (mins < 60) return `Hace ${mins} min`;
  if (hours < 24) return hours === 1 ? 'Hace 1 hora' : `Hace ${hours} horas`;
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  return date.toLocaleDateString('es-ES');
}

export function formatChatTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  }
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  if (
    date.getFullYear() === yest.getFullYear() &&
    date.getMonth() === yest.getMonth() &&
    date.getDate() === yest.getDate()
  ) {
    return 'Ayer';
  }
  return date.toLocaleDateString('es-ES');
}

export function extractDisplayAuthorName(raw) {
  const before = String(raw || '').split(' · ')[0].trim();
  return before || String(raw || '').trim() || 'Familia Wawitapp';
}

export function extractLocationFromAuthorName(raw) {
  const parts = String(raw || '').split(' · ');
  return parts.length > 1 ? parts.slice(1).join(' · ').trim() : '';
}

export function formatFriendshipDisplayName(memberNames, familyName) {
  const cleanMembers = String(memberNames || '').trim();
  if (cleanMembers && !/^Familia\s+de\b/i.test(cleanMembers)) return cleanMembers;
  const cleanFamily = String(familyName || '')
    .trim()
    .replace(/^Familia\s+de(?:\s+|$)/i, '')
    .trim();
  return cleanFamily || 'Amistad Wawitapp';
}

export function prioritizeUserForumThreads(threads) {
  const byEngagement = (a, b) => {
    const scoreA = (a.upvotes_count || 0) + (a.replies_count || 0);
    const scoreB = (b.upvotes_count || 0) + (b.replies_count || 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    if ((b.upvotes_count || 0) !== (a.upvotes_count || 0)) return (b.upvotes_count || 0) - (a.upvotes_count || 0);
    return (b.replies_count || 0) - (a.replies_count || 0);
  };
  const userThreads = threads.filter((t) => Boolean(t.author_id)).sort(byEngagement);
  const teamThreads = threads.filter((t) => !t.author_id).sort(byEngagement);
  return { userThreads, teamThreads, combined: [...userThreads, ...teamThreads] };
}

export function resolveOrderedComments(
  items,
  sortMode,
  showAll,
  relevanceFn,
  previewLimit = DEFAULT_COMMENT_PREVIEW_LIMIT
) {
  if (!items || !items.length) return { visible: [], hiddenCount: 0 };
  const indexed = items.map((item, index) => ({ item, index, ts: new Date(item.created_at || 0).getTime() || 0 }));
  let sorted;
  if (sortMode === 'MOST_RECENT') {
    sorted = indexed.sort((a, b) => b.ts - a.ts || b.index - a.index);
  } else if (sortMode === 'ALL_COMMENTS') {
    sorted = indexed.sort((a, b) => a.ts - b.ts || a.index - b.index);
  } else {
    sorted = indexed.sort((a, b) => relevanceFn(b.item) - relevanceFn(a.item) || b.ts - a.ts || b.index - a.index);
  }
  const ordered = sorted.map((x) => x.item);
  if (sortMode === 'ALL_COMMENTS' || showAll || ordered.length <= previewLimit) {
    return { visible: ordered, hiddenCount: 0 };
  }
  const visible = ordered.slice(0, Math.max(1, previewLimit));
  return { visible, hiddenCount: Math.max(0, ordered.length - visible.length) };
}

export function compressImageFile(file, maxDimension = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Elige una foto válida (JPEG, PNG o WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo procesar esta imagen.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('No se pudo comprimir la foto.'));
              return;
            }
            resolve({ blob, extension: 'jpg', contentType: 'image/jpeg' });
          },
          'image/jpeg',
          quality
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function toFriendlySpanishError(error, fallback = 'Ocurrió un error inesperado.') {
  const msg = String(error?.message || error || '').trim();
  const lower = msg.toLowerCase();
  if (!msg) return fallback;
  if (lower.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (lower.includes('email not confirmed')) return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja.';
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'Ya existe una cuenta registrada con este correo.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'No pudimos conectar con el servidor. Verifica tu conexión a internet.';
  }
  if (lower.includes('jwt expired')) return 'Tu sesión expiró. Vuelve a iniciar sesión.';
  if (lower.includes('oauth state not found') || lower.includes('bad_oauth_state')) {
    return 'La sesión de autorización con Google expiró o ya fue utilizada. Vuelve a pulsar «Continuar con Google».';
  }
  if (lower.includes('access_denied') || lower.includes('user cancelled') || lower.includes('user denied')) {
    return 'Cancelaste el inicio de sesión con Google.';
  }
  if (lower.includes('invalid token') || lower.includes('otp')) {
    return 'El código de verificación es inválido o ha expirado.';
  }
  return msg;
}
