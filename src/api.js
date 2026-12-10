import { supabase } from './config.js';
import { getLanguage, tr } from './i18n.js';
import {
  canRequestDonations,
  compressImageFile,
  extractDisplayAuthorName,
  extractLocationFromAuthorName,
  formatChatTime,
  formatFriendshipDisplayName,
  formatRelativeTime,
  isValidCity,
  isValidEmail,
  normalizeFamilyBabies,
  normalizeInviteCode,
  resolveEffectiveBabyBirthDate,
  toFriendlySpanishError,
} from './utils.js';
import { emit, patchState, showToast, state } from './state.js';

let realtimeChannels = [];
let pendingOAuthLoginNotification = false;

function markSessionEmailNotified(userId, clear = false) {
  try {
    const key = `wawitapp_welcome_sent_${userId}`;
    if (clear) {
      window.sessionStorage.removeItem(key);
      return false;
    }
    if (window.sessionStorage.getItem(key) === '1') return true;
    window.sessionStorage.setItem(key, '1');
    return false;
  } catch {
    return false;
  }
}

export async function notifyLoginEmail(providerHint = 'email') {
  const userId = state.currentUser?.id;
  if (userId && markSessionEmailNotified(userId, false)) {
    return;
  }
  try {
    await supabase.functions.invoke('notify-login-email', {
      body: { provider: providerHint, language: getLanguage() },
    });
  } catch {
    // non-blocking welcome / security email
  }
}

function unwrapSingle(data) {
  return Array.isArray(data) ? data[0] || null : data || null;
}

function stopRealtime() {
  for (const ch of realtimeChannels) {
    try {
      supabase.removeChannel(ch);
    } catch {
      // ignore
    }
  }
  realtimeChannels = [];
}

export function startRealtime() {
  stopRealtime();
  const user = state.currentUser;
  if (!user) return;

  const mainChannel = supabase
    .channel(`wawitapp-web-sync-${user.id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'community_posts' }, () => refreshPosts())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'community_comments' }, () => refreshPosts())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'donations' }, () => refreshDonations())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'donation_requests' }, () => refreshDonations())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_rooms' }, () => refreshConversations())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, (payload) => {
      const roomId = payload.new?.room_id || payload.old?.room_id;
      if (roomId && roomId === state.activeRoomId) {
        loadRoomMessages(roomId);
      }
      refreshConversations();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'forum_threads' }, () => refreshForums())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'forum_replies' }, () => refreshForums())
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'user_blocks', filter: `blocker_user_id=eq.${user.id}` },
      () => refreshBlocks()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'user_notifications', filter: `recipient_user_id=eq.${user.id}` },
      () => refreshNotifications()
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'family_friendships' }, () => {
      refreshFamilySocial();
      refreshPosts();
    })
    .subscribe();

  realtimeChannels.push(mainChannel);
}

// ==================== AUTH & PROFILE ====================
let sessionSyncChain = Promise.resolve();

function cleanOAuthParamsFromUrl() {
  try {
    const url = new URL(window.location.href);
    let changed = false;
    if (
      url.hash &&
      (url.hash.includes('access_token=') ||
        url.hash.includes('refresh_token=') ||
        url.hash.includes('error='))
    ) {
      url.hash = '';
      changed = true;
    }
    if (
      url.searchParams.has('code') ||
      url.searchParams.has('state') ||
      url.searchParams.has('error') ||
      url.searchParams.has('error_description') ||
      url.searchParams.has('error_code')
    ) {
      url.searchParams.delete('code');
      url.searchParams.delete('state');
      url.searchParams.delete('error');
      url.searchParams.delete('error_description');
      url.searchParams.delete('error_code');
      changed = true;
    }
    if (changed) {
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  } catch {
    // ignore URL cleanup issues
  }
}

function extractOAuthErrorFromUrl() {
  try {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    return (
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error_code') ||
      searchParams.get('error_code') ||
      hashParams.get('error') ||
      searchParams.get('error')
    );
  } catch {
    return null;
  }
}

function enqueueSessionChange(session, metaInfo = {}) {
  sessionSyncChain = sessionSyncChain
    .catch(() => {})
    .then(() => handleSessionChange(session, metaInfo));
  return sessionSyncChain;
}

function hasOAuthSuccessInUrl() {
  try {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    return (
      hash.includes('access_token=') ||
      hash.includes('refresh_token=') ||
      search.includes('code=')
    );
  } catch {
    return false;
  }
}

export async function initAuth() {
  const oauthUrlError = extractOAuthErrorFromUrl();
  if (oauthUrlError) {
    cleanOAuthParamsFromUrl();
    patchState({
      authMode: 'login',
      errorBanner: toFriendlySpanishError(
        oauthUrlError,
        tr('No se pudo completar el acceso con Google.', 'Could not complete Google sign-in.')
      ),
    });
  } else if (hasOAuthSuccessInUrl()) {
    pendingOAuthLoginNotification = true;
  }

  const { data } = await supabase.auth.getSession();
  if (data.session) cleanOAuthParamsFromUrl();
  await enqueueSessionChange(data.session, { isInitialLoad: true });

  supabase.auth.onAuthStateChange(async (event, session) => {
    if (session) cleanOAuthParamsFromUrl();
    await enqueueSessionChange(session, { authEvent: event });
  });
}

async function handleSessionChange(session, metaInfo = {}) {
  if (!session?.user) {
    stopRealtime();
    clearCachedState();
    patchState({
      authStatus: 'unauthenticated',
      currentUser: null,
      needsProfileHint: null,
    });
    return;
  }

  const user = session.user;
  const provider = user.app_metadata?.provider || 'email';
  const shouldNotifyLogin =
    pendingOAuthLoginNotification ||
    metaInfo.authEvent === 'SIGNED_IN';

  if (state.authStatus === 'authenticated' && state.currentUser?.id === user.id) {
    if (shouldNotifyLogin) {
      pendingOAuthLoginNotification = false;
      notifyLoginEmail(provider);
    }
    return;
  }

  const { data: profileDto } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profileDto && profileDto.family_id) {
    applyAuthenticatedProfile(profileDto);
    await refreshAllAuthenticatedData();
    startRealtime();
    if (shouldNotifyLogin || !profileDto.welcome_email_sent_at) {
      pendingOAuthLoginNotification = false;
      notifyLoginEmail(provider);
    }
    return;
  }

  // Try automatic bootstrap from signup metadata if present
  const meta = user.user_metadata || {};
  const metaName = meta.full_name || meta.name || '';
  const metaLocation = meta.manual_location || '';
  const metaBirthDate = meta.baby_birth_date || '';
  const metaInvite = meta.pending_invite_code || '';
  const metaAvatar = meta.avatar_url || meta.picture || null;

  let parsedBabies = [];
  if (meta.babies_json) {
    try {
      parsedBabies = JSON.parse(meta.babies_json);
    } catch {
      parsedBabies = [];
    }
  }

  if (!profileDto && metaName && (metaInvite || (metaLocation && metaBirthDate))) {
    const normalizedBabies = normalizeFamilyBabies(parsedBabies, metaBirthDate || null);
    const effectiveBirth = resolveEffectiveBabyBirthDate(normalizedBabies, metaBirthDate);
    const { data: bootstrapped, error } = await supabase.rpc('bootstrap_user_profile_and_family_v2', {
      p_full_name: metaName,
      p_email: user.email || '',
      p_manual_location: metaLocation || 'Hogar compartido',
      p_baby_birth_date: effectiveBirth,
      p_avatar_url: metaAvatar,
      p_invite_code: metaInvite || null,
      p_babies: normalizedBabies.length ? normalizedBabies : null,
    });
    const row = unwrapSingle(bootstrapped);
    if (!error && row?.family_id) {
      applyAuthenticatedProfile(row);
      await refreshAllAuthenticatedData();
      startRealtime();
      pendingOAuthLoginNotification = false;
      notifyLoginEmail(provider);
      return;
    }
  }

  patchState({
    authStatus: 'needs_profile',
    currentUser: null,
    needsProfileHint: {
      userId: user.id,
      email: profileDto?.email || user.email || '',
      suggestedName: profileDto?.full_name || metaName || '',
      avatarUrl: profileDto?.avatar_url || metaAvatar,
    },
  });
}

function applyAuthenticatedProfile(dto) {
  patchState({
    authStatus: 'authenticated',
    needsProfileHint: null,
    errorBanner: null,
    currentUser: {
      ...dto,
    },
  });
}

function clearCachedState() {
  patchState({
    posts: [],
    donations: [],
    donationRequests: [],
    threads: [],
    conversations: [],
    messagesByRoom: {},
    activeRoomId: null,
    myFamily: null,
    householdMembers: [],
    sentInvitations: [],
    pendingInvitesForMe: [],
    friendFamilies: [],
    familySearchResults: [],
    selectedFamilyProfile: null,
    blockedEntries: [],
    blockedUserIds: [],
    blockedFamilyIds: [],
    focusedCommunityPostId: null,
    notifications: [],
    profileActivityTab: null,
    modal: null,
  });
}

export async function refreshAllAuthenticatedData() {
  await Promise.allSettled([
    refreshBlocks(),
    refreshFamilySocial(),
    refreshPosts(),
    refreshDonations(),
    refreshForums(),
    refreshConversations(),
    refreshNotifications(),
  ]);
}

export async function signInWithEmail(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    throw new Error(tr('El correo electrónico no tiene un formato válido.', 'The email address format is invalid.'));
  }
  if (!password) throw new Error(tr('Por favor ingresa tu contraseña.', 'Please enter your password.'));

  const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
  if (error) {
    if (String(error.message).toLowerCase().includes('email not confirmed')) {
      patchState({
        authStatus: 'pending_otp',
        pendingOtpEmail: cleanEmail,
        pendingOtpPassword: password,
      });
      throw new Error(
        tr(
          'Tu correo aún no ha sido confirmado. Ingresa el código enviado a tu correo.',
          'Your email is not confirmed yet. Enter the verification code sent to your inbox.'
        )
      );
    }
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo iniciar sesión.', 'Could not sign in.'))
    );
  }
  await enqueueSessionChange(data.session, { authEvent: 'SIGNED_IN' });
}

export async function signUpWithEmail({
  fullName,
  email,
  password,
  manualLocation,
  babies,
  inviteCode,
  usePartnerInvite = false,
}) {
  const cleanName = String(fullName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanLocation = String(manualLocation || '').trim();
  const cleanInvite = normalizeInviteCode(inviteCode || '');

  if (cleanName.length < 2) {
    throw new Error(tr('Ingresa tu nombre completo válido.', 'Please enter your valid full name.'));
  }
  if (!isValidEmail(cleanEmail)) {
    throw new Error(tr('El correo electrónico no tiene un formato válido.', 'The email address format is invalid.'));
  }
  if (String(password || '').length < 6) {
    throw new Error(tr('La contraseña debe tener al menos 6 caracteres.', 'Password must be at least 6 characters.'));
  }
  if (usePartnerInvite && !cleanInvite) {
    throw new Error(tr('Ingresa el código de invitación de tu pareja.', "Enter your partner's invite code."));
  }

  const normalizedBabies = usePartnerInvite || cleanInvite ? [] : normalizeFamilyBabies(babies);
  if (!usePartnerInvite && !cleanInvite) {
    if (!isValidCity(cleanLocation)) {
      throw new Error(tr('Selecciona una ciudad real de la lista desplegable.', 'Select a real city from the dropdown list.'));
    }
    if (!normalizedBabies.length) {
      throw new Error(tr('Selecciona la fecha de nacimiento de tu bebé.', "Select your baby's birth date."));
    }
  }

  const fallbackDate = new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10);
  const effectiveBirthDate = resolveEffectiveBabyBirthDate(normalizedBabies, fallbackDate);
  const finalBabies = normalizedBabies.length
    ? normalizedBabies
    : [{ id: 'baby-1', name: tr('Mi bebé', 'My baby'), birth_date: effectiveBirthDate }];

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        full_name: cleanName,
        manual_location: cleanLocation || 'Hogar compartido',
        baby_birth_date: effectiveBirthDate,
        babies_json: JSON.stringify(finalBabies),
        ...(cleanInvite ? { pending_invite_code: cleanInvite } : {}),
      },
    },
  });

  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo crear la cuenta.', 'Could not create account.'))
    );
  }

  if (data?.user && (!data.user.identities || data.user.identities.length === 0)) {
    throw new Error(
      tr(
        'Ya existe una cuenta registrada con este correo electrónico. Inicia sesión.',
        'An account is already registered with this email address. Please sign in.'
      )
    );
  }

  if (data.session) {
    await enqueueSessionChange(data.session, { authEvent: 'SIGNED_IN' });
  } else {
    patchState({
      authStatus: 'pending_otp',
      pendingOtpEmail: cleanEmail,
      pendingOtpPassword: password,
    });
  }
}

export async function verifySignupOtp(email, token) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(token || '').trim();
  if (cleanCode.length < 6) {
    throw new Error(
      tr('Ingresa el código de 6 dígitos enviado a tu correo.', 'Enter the 6-digit code sent to your email.')
    );
  }
  const { data, error } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: cleanCode,
    type: 'signup',
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('Código de verificación inválido.', 'Invalid verification code.'))
    );
  }
  await enqueueSessionChange(data.session, { authEvent: 'SIGNED_IN' });
}

export async function resendSignupOtp(email) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: String(email || '').trim().toLowerCase(),
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo reenviar el correo.', 'Could not resend the verification email.'))
    );
  }
}

export async function signInWithGoogle() {
  if (window.location.protocol === 'file:') {
    throw new Error(
      tr(
        'Google no permite redirecciones desde archivos locales (file://). Abre Wawitapp Web con "Abrir Wawitapp Web local.bat" (http://localhost:3000/) o desde GitHub Pages.',
        'Google does not allow OAuth redirects from local files (file://). Open Wawitapp Web via http://localhost:3000/ or GitHub Pages.'
      )
    );
  }
  const redirectTo = new URL('./', window.location.href).href;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo iniciar sesión con Google.', 'Could not sign in with Google.'))
    );
  }
}

export async function sendPasswordReset(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    throw new Error(tr('Ingresa un correo electrónico con formato válido.', 'Enter a valid email address.'));
  }
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo enviar el correo de recuperación.', 'Could not send recovery email.'))
    );
  }
}

export async function verifyRecoveryOtpAndSetPassword(email, code, newPassword) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (String(code || '').trim().length < 6) {
    throw new Error(tr('Ingresa el código de 6 dígitos recibido en tu correo.', 'Enter the 6-digit code sent to your email.'));
  }
  if (String(newPassword || '').length < 6) {
    throw new Error(tr('La nueva contraseña debe tener al menos 6 caracteres.', 'New password must be at least 6 characters.'));
  }

  const { error: otpError } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: String(code).trim(),
    type: 'recovery',
  });
  if (otpError) {
    throw new Error(
      toFriendlySpanishError(otpError, tr('Código de recuperación inválido.', 'Invalid recovery code.'))
    );
  }

  const { error: updError } = await supabase.auth.updateUser({ password: newPassword });
  if (updError) {
    throw new Error(
      toFriendlySpanishError(updError, tr('No se pudo actualizar la contraseña.', 'Could not update password.'))
    );
  }

  const { data } = await supabase.auth.getSession();
  await enqueueSessionChange(data.session, { authEvent: 'SIGNED_IN' });
}

export async function completeUserProfile({
  fullName,
  manualLocation,
  babies,
  inviteCode,
  usePartnerInvite = false,
}) {
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;
  if (!user) throw new Error(tr('Sesión expirada. Vuelve a iniciar sesión.', 'Session expired. Please sign in again.'));

  const cleanName = String(fullName || '').trim();
  const cleanLocation = String(manualLocation || '').trim();
  const cleanInvite = normalizeInviteCode(inviteCode || '');
  if (cleanName.length < 2) {
    throw new Error(tr('Ingresa tu nombre completo.', 'Enter your full name.'));
  }
  if (usePartnerInvite && !cleanInvite) {
    throw new Error(tr('Ingresa el código de invitación de tu pareja.', "Enter your partner's invite code."));
  }

  const normalizedBabies = usePartnerInvite || cleanInvite ? [] : normalizeFamilyBabies(babies);
  if (!usePartnerInvite && !cleanInvite) {
    if (!isValidCity(cleanLocation)) {
      throw new Error(tr('Selecciona una ciudad real de la lista desplegable.', 'Select a real city from the dropdown list.'));
    }
    if (!normalizedBabies.length) {
      throw new Error(tr('Registra al menos un bebé con su fecha de nacimiento.', 'Register at least one baby with their birth date.'));
    }
  }

  const hint = state.needsProfileHint;
  if (cleanInvite) {
    const { data: validation, error: valErr } = await supabase.rpc('validate_family_invite_code', {
      p_invite_code: cleanInvite,
      p_email: hint?.email || user.email || '',
    });
    if (valErr) {
      throw new Error(
        toFriendlySpanishError(valErr, tr('No se pudo validar el código de invitación.', 'Could not validate the invite code.'))
      );
    }
    if (validation && validation.valid === false) {
      throw new Error(
        validation.message ||
          tr('El código de invitación no es válido o ya expiró.', 'The invite code is invalid or expired.')
      );
    }
  }

  const fallbackDate = new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10);
  const effectiveBirthDate = resolveEffectiveBabyBirthDate(normalizedBabies, fallbackDate);
  const finalBabies = normalizedBabies.length
    ? normalizedBabies
    : [{ id: 'baby-1', name: tr('Mi bebé', 'My baby'), birth_date: effectiveBirthDate }];

  const { data, error } = await supabase.rpc('bootstrap_user_profile_and_family_v2', {
    p_full_name: cleanName,
    p_email: hint?.email || user.email || '',
    p_manual_location: cleanLocation || 'Hogar compartido',
    p_baby_birth_date: effectiveBirthDate,
    p_avatar_url: hint?.avatarUrl || null,
    p_invite_code: cleanInvite || null,
    p_babies: finalBabies,
  });

  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo guardar tu perfil.', 'Could not save your profile.')));
  }
  const profile = unwrapSingle(data);
  if (!profile) {
    throw new Error(tr('No se recibió el perfil desde el servidor.', 'No profile was returned from the server.'));
  }
  applyAuthenticatedProfile(profile);
  await refreshAllAuthenticatedData();
  startRealtime();
  notifyLoginEmail(user.app_metadata?.provider || 'email');
}

export async function updateFamilyAndProfile({ fullName, familyName, manualLocation, babies }) {
  const cleanName = String(fullName || '').trim();
  const cleanLocation = String(manualLocation || '').trim();
  if (!cleanName) throw new Error(tr('El nombre no puede estar vacío.', 'Name cannot be empty.'));
  if (!isValidCity(cleanLocation)) {
    throw new Error(tr('Selecciona una ciudad válida de la lista desplegable.', 'Select a valid city from the dropdown list.'));
  }

  const normalizedBabies = normalizeFamilyBabies(babies);
  if (!normalizedBabies.length) {
    throw new Error(tr('Debes mantener al menos un bebé registrado.', 'You must keep at least one registered baby.'));
  }
  const effectiveBirthDate = resolveEffectiveBabyBirthDate(normalizedBabies);

  const { data, error } = await supabase.rpc('update_family_and_profile_v2', {
    p_full_name: cleanName,
    p_family_name: String(familyName || '').trim(),
    p_manual_location: cleanLocation,
    p_baby_birth_date: effectiveBirthDate,
    p_babies: normalizedBabies,
  });
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo actualizar el perfil.', 'Could not update profile.')));
  }
  const updated = unwrapSingle(data);
  if (updated) {
    applyAuthenticatedProfile(updated);
    await refreshFamilySocial();
  }
}

export async function leaveCurrentFamily() {
  const { data, error } = await supabase.rpc('leave_current_family');
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo salir de la familia.', 'Could not leave household.')));
  }
  const dto = unwrapSingle(data);
  const { data: userData } = await supabase.auth.getUser();
  stopRealtime();
  clearCachedState();
  patchState({
    authStatus: 'needs_profile',
    currentUser: null,
    needsProfileHint: {
      userId: userData?.user?.id || dto?.id || '',
      email: dto?.email || userData?.user?.email || '',
      suggestedName: dto?.full_name || '',
      avatarUrl: dto?.avatar_url || null,
    },
  });
}

export async function signOut() {
  const uid = state.currentUser?.id;
  if (uid) markSessionEmailNotified(uid, true);
  pendingOAuthLoginNotification = false;
  stopRealtime();
  await supabase.auth.signOut();
  clearCachedState();
  patchState({
    authStatus: 'unauthenticated',
    authMode: 'landing',
    currentUser: null,
    needsProfileHint: null,
  });
}

// ==================== COMMUNITY ====================
export async function refreshPosts() {
  const userId = state.currentUser?.id;
  if (!userId) return;

  const [postsRes, commentsRes, postLikesRes, commentLikesRes] = await Promise.all([
    supabase.from('community_posts').select('*').order('created_at', { ascending: false }),
    supabase.from('community_comments').select('*').order('created_at', { ascending: true }),
    supabase.from('community_post_likes').select('*').eq('user_id', userId),
    supabase.from('community_comment_likes').select('*').eq('user_id', userId),
  ]);

  if (postsRes.error) {
    throw new Error(toFriendlySpanishError(postsRes.error, tr('No se pudo cargar el muro.', 'Could not load community wall.')));
  }

  const likedPosts = new Set((postLikesRes.data || []).map((l) => l.post_id));
  const likedComments = new Set((commentLikesRes.data || []).map((l) => l.comment_id));
  const commentsByPost = new Map();

  for (const c of commentsRes.data || []) {
    const arr = commentsByPost.get(c.post_id) || [];
    arr.push({
      ...c,
      displayAuthorName: extractDisplayAuthorName(c.author_name),
      relativeTime: formatRelativeTime(c.created_at),
      isLikedByMe: likedComments.has(c.id),
    });
    commentsByPost.set(c.post_id, arr);
  }

  const posts = (postsRes.data || []).map((p) => {
    const comments = commentsByPost.get(p.id) || [];
    return {
      ...p,
      displayAuthorName: extractDisplayAuthorName(p.author_name),
      resolvedLocation: p.manual_location || extractLocationFromAuthorName(p.author_name),
      relativeTime: formatRelativeTime(p.created_at),
      isLikedByMe: likedPosts.has(p.id),
      comments,
      comments_count: Math.max(p.comments_count || 0, comments.length),
    };
  });

  patchState({ posts });
}

export async function publishPost(content, audience = 'PUBLIC') {
  const user = state.currentUser;
  const trimmed = String(content || '').trim();
  if (!user || !trimmed) {
    throw new Error(tr('Escribe un mensaje antes de publicar.', 'Write a message before posting.'));
  }

  const { error } = await supabase.from('community_posts').insert({
    author_id: user.id,
    author_name: user.full_name,
    author_avatar_url: user.avatar_url || null,
    family_id: user.family_id || null,
    audience,
    manual_location: user.manual_location || '',
    content: trimmed,
  });
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo publicar tu mensaje.', 'Could not publish your post.')));
  }
  await refreshPosts();
}

export async function updatePost(postId, newContent, newAudience) {
  const trimmed = String(newContent || '').trim();
  if (!trimmed) {
    throw new Error(tr('Escribe un mensaje válido antes de guardar.', 'Write a valid message before saving.'));
  }

  const { error } = await supabase
    .from('community_posts')
    .update({
      content: trimmed,
      audience: newAudience,
      edited_at: new Date().toISOString(),
    })
    .eq('id', postId);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo actualizar la publicación.', 'Could not update the post.')));
  }
  await refreshPosts();
}

export async function deletePost(postId) {
  const { error } = await supabase.from('community_posts').delete().eq('id', postId);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo eliminar la publicación.', 'Could not delete the post.')));
  }
  patchState({ posts: state.posts.filter((p) => p.id !== postId) });
}

export async function togglePostLike(postId) {
  const user = state.currentUser;
  if (!user) return;
  const target = state.posts.find((p) => p.id === postId);
  if (!target) return;
  const willLike = !target.isLikedByMe;

  patchState({
    posts: state.posts.map((p) =>
      p.id === postId
        ? { ...p, isLikedByMe: willLike, likes_count: Math.max(0, (p.likes_count || 0) + (willLike ? 1 : -1)) }
        : p
    ),
  });

  if (willLike) {
    const { error } = await supabase.from('community_post_likes').insert({ post_id: postId, user_id: user.id });
    if (error) await refreshPosts();
  } else {
    const { error } = await supabase
      .from('community_post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', user.id);
    if (error) await refreshPosts();
  }
}

export async function addComment(postId, content) {
  const user = state.currentUser;
  const trimmed = String(content || '').trim();
  if (!user || !trimmed) return;
  const { error } = await supabase.from('community_comments').insert({
    post_id: postId,
    author_id: user.id,
    author_name: user.full_name,
    content: trimmed,
  });
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo enviar el comentario.', 'Could not post comment.')));
  }
  await refreshPosts();
}

export async function toggleCommentLike(postId, commentId) {
  const user = state.currentUser;
  if (!user) return;
  const post = state.posts.find((p) => p.id === postId);
  const comment = post?.comments?.find((c) => c.id === commentId);
  if (!comment) return;
  const willLike = !comment.isLikedByMe;

  patchState({
    posts: state.posts.map((p) =>
      p.id === postId
        ? {
            ...p,
            comments: p.comments.map((c) =>
              c.id === commentId
                ? { ...c, isLikedByMe: willLike, likes_count: Math.max(0, (c.likes_count || 0) + (willLike ? 1 : -1)) }
                : c
            ),
          }
        : p
    ),
  });

  if (willLike) {
    const { error } = await supabase
      .from('community_comment_likes')
      .insert({ comment_id: commentId, user_id: user.id });
    if (error) await refreshPosts();
  } else {
    const { error } = await supabase
      .from('community_comment_likes')
      .delete()
      .eq('comment_id', commentId)
      .eq('user_id', user.id);
    if (error) await refreshPosts();
  }
}

export async function deleteComment(postId, commentId) {
  const user = state.currentUser;
  if (!user) return;
  const { error } = await supabase
    .from('community_comments')
    .delete()
    .eq('id', commentId)
    .eq('author_id', user.id);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo eliminar el comentario.', 'Could not delete comment.')));
  }
  await refreshPosts();
}

// ==================== DONATIONS ====================
async function uploadImageToDonationsBucket(userId, file, prefix = '') {
  if (!file) return null;
  const { blob, extension, contentType } = await compressImageFile(file);
  const filename = `${prefix}${crypto.randomUUID()}.${extension}`;
  const path = `${userId}/${filename}`;
  const { error } = await supabase.storage.from('donations-images').upload(path, blob, {
    contentType,
    cacheControl: '31536000',
    upsert: true,
  });
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo subir la fotografía.', 'Could not upload photo.')));
  }
  const { data } = supabase.storage.from('donations-images').getPublicUrl(path);
  return data.publicUrl;
}

export async function refreshDonations() {
  const [donRes, reqRes] = await Promise.all([
    supabase.from('donations').select('*').order('created_at', { ascending: false }),
    supabase.from('donation_requests').select('*').order('created_at', { ascending: false }),
  ]);
  if (donRes.error) {
    throw new Error(
      toFriendlySpanishError(donRes.error, tr('No se pudieron cargar las donaciones.', 'Could not load donations.'))
    );
  }

  patchState({
    donations: (donRes.data || []).map((d) => ({ ...d, relativeTime: formatRelativeTime(d.created_at) })),
    donationRequests: (reqRes.data || []).map((r) => ({ ...r, relativeTime: formatRelativeTime(r.created_at) })),
  });
}

export async function publishDonation({ title, description, category, quantity, imageFile }) {
  const user = state.currentUser;
  if (!user) throw new Error(tr('Debes iniciar sesión.', 'Please sign in first.'));
  if (!String(title || '').trim()) {
    throw new Error(tr('Escribe un título para la donación.', 'Enter a title for the donation.'));
  }
  if (!String(description || '').trim()) {
    throw new Error(
      tr('Describe brevemente el estado del artículo.', 'Briefly describe the item condition.')
    );
  }

  const imageUrl = await uploadImageToDonationsBucket(user.id, imageFile, 'donation_');
  const safeQty = Math.min(99, Math.max(1, Number(quantity) || 1));

  const { error } = await supabase.from('donations').insert({
    donor_id: user.id,
    donor_name: user.full_name,
    family_id: user.family_id || null,
    title: title.trim(),
    description: description.trim(),
    category,
    image_url: imageUrl,
    manual_location: user.manual_location || '',
    status: 'AVAILABLE',
    quantity: safeQty,
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo publicar la donación.', 'Could not publish donation.'))
    );
  }
  await refreshDonations();
}

export async function requestDonation(donation) {
  const user = state.currentUser;
  if (!user) throw new Error(tr('Inicia sesión primero.', 'Sign in first.'));
  if (!canRequestDonations(user.baby_birth_date)) {
    throw new Error(
      tr(
        'Modo Histórico activo (bebé ≥ 36 meses): Ya no puedes solicitar donaciones, pero puedes seguir donando artículos.',
        'Historical Mode active (baby ≥ 36 months): You can no longer request items, but you can keep donating.'
      )
    );
  }
  const belongsToHouse = donation.donor_id === user.id || (user.family_id && donation.family_id === user.family_id);
  if (belongsToHouse) {
    throw new Error(
      tr(
        'No puedes solicitar una donación publicada por tu propio hogar.',
        'You cannot request a donation published by your own household.'
      )
    );
  }

  const payload = {
    donation_id: donation.id,
    requester_id: user.id,
    requester_name: user.full_name,
    requester_family_id: user.family_id || null,
    status: 'PENDING',
    message: 'Solicitud enviada desde Wawitapp Web',
  };

  const { error } = await supabase.from('donation_requests').insert(payload);
  if (error) {
    if (String(error.message).includes('23505') || String(error.message).toLowerCase().includes('duplicate')) {
      await supabase.from('donation_requests').delete().eq('donation_id', donation.id).eq('requester_id', user.id);
      const { error: retryErr } = await supabase.from('donation_requests').insert(payload);
      if (retryErr) throw new Error(toFriendlySpanishError(retryErr, 'No se pudo registrar tu solicitud.'));
    } else {
      throw new Error(toFriendlySpanishError(error, 'No se pudo registrar tu solicitud.'));
    }
  }
  await refreshDonations();
}

export async function acceptDonationRequest(donationId, requesterId = null, requestId = null) {
  const params = { p_donation_id: donationId };
  if (requesterId) params.p_requester_id = requesterId;
  if (requestId) params.p_request_id = requestId;
  const { error } = await supabase.rpc('accept_donation_request', params);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo aceptar la solicitud.', 'Could not accept request.')));
  }
  await Promise.all([refreshDonations(), refreshConversations()]);
}

export async function republishDonation(donationId, quantity = 1) {
  const { error } = await supabase.rpc('republish_donation', {
    p_donation_id: donationId,
    p_quantity: Math.min(99, Math.max(1, Number(quantity) || 1)),
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo volver a publicar el artículo.', 'Could not republish item.'))
    );
  }
  await refreshDonations();
}

export async function deleteDonation(donation) {
  const { error } = await supabase.from('donations').delete().eq('id', donation.id);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo eliminar la donación.', 'Could not delete donation.')));
  }
  patchState({ donations: state.donations.filter((d) => d.id !== donation.id) });
}

// ==================== FORUMS ====================
export async function refreshForums() {
  const userId = state.currentUser?.id;
  const [threadsRes, repliesRes, threadUpvotesRes, replyUpvotesRes, pinnedRes] = await Promise.all([
    supabase.from('forum_threads').select('*').order('created_at', { ascending: false }),
    supabase.from('forum_replies').select('*').order('created_at', { ascending: true }),
    userId ? supabase.from('forum_thread_upvotes').select('*').eq('user_id', userId) : { data: [] },
    userId ? supabase.from('forum_reply_upvotes').select('*').eq('user_id', userId) : { data: [] },
    userId ? supabase.from('pinned_recipes').select('*') : { data: [] },
  ]);

  if (threadsRes.error) throw new Error(toFriendlySpanishError(threadsRes.error, 'No se pudieron cargar los foros.'));

  const upvotedThreads = new Set((threadUpvotesRes.data || []).map((u) => u.thread_id));
  const upvotedReplies = new Set((replyUpvotesRes.data || []).map((u) => u.reply_id));
  const pinnedIds = new Set((pinnedRes.data || []).map((p) => p.thread_id));
  const repliesByThread = new Map();

  for (const r of repliesRes.data || []) {
    const arr = repliesByThread.get(r.thread_id) || [];
    arr.push({
      ...r,
      relativeTime: formatRelativeTime(r.created_at),
      isUpvotedByMe: upvotedReplies.has(r.id),
    });
    repliesByThread.set(r.thread_id, arr);
  }

  const threads = (threadsRes.data || []).map((t) => {
    const replies = repliesByThread.get(t.id) || [];
    return {
      ...t,
      relativeTime: formatRelativeTime(t.created_at),
      isPinnedToProfile: pinnedIds.has(t.id),
      isUpvotedByMe: upvotedThreads.has(t.id),
      isRecipeThread: Boolean(t.is_recipe) || t.category_id === 'RECETAS',
      replies,
      replies_count: Math.max(t.replies_count || 0, replies.length),
    };
  });

  patchState({ threads });
}

export async function createForumThread({ categoryId, title, body, imageFile }) {
  const user = state.currentUser;
  if (!user) return;
  if (!String(title || '').trim()) {
    throw new Error(tr('Escribe un título para publicar el hilo.', 'Enter a title to post the thread.'));
  }
  if (!String(body || '').trim()) {
    throw new Error(tr('Escribe el contenido del tema.', 'Enter the thread content.'));
  }

  const imageUrl = await uploadImageToDonationsBucket(user.id, imageFile, 'forum_');
  const { error } = await supabase.from('forum_threads').insert({
    category_id: categoryId,
    author_id: user.id,
    author_name: user.full_name,
    title: title.trim(),
    body: body.trim(),
    is_recipe: categoryId === 'RECETAS',
    image_url: imageUrl,
  });
  if (error) throw new Error(toFriendlySpanishError(error, tr('No se pudo crear el hilo.', 'Could not create thread.')));
  await refreshForums();
}

export async function toggleThreadUpvote(threadId) {
  const user = state.currentUser;
  if (!user) return;
  const target = state.threads.find((t) => t.id === threadId);
  if (!target) return;
  const willUpvote = !target.isUpvotedByMe;

  patchState({
    threads: state.threads.map((t) =>
      t.id === threadId
        ? { ...t, isUpvotedByMe: willUpvote, upvotes_count: Math.max(0, (t.upvotes_count || 0) + (willUpvote ? 1 : -1)) }
        : t
    ),
  });

  if (willUpvote) {
    const { error } = await supabase.from('forum_thread_upvotes').insert({ thread_id: threadId, user_id: user.id });
    if (error) await refreshForums();
  } else {
    const { error } = await supabase
      .from('forum_thread_upvotes')
      .delete()
      .eq('thread_id', threadId)
      .eq('user_id', user.id);
    if (error) await refreshForums();
  }
}

export async function togglePinThread(threadId) {
  const user = state.currentUser;
  if (!user) return;
  const target = state.threads.find((t) => t.id === threadId);
  if (!target) return;
  const willPin = !target.isPinnedToProfile;

  patchState({
    threads: state.threads.map((t) => (t.id === threadId ? { ...t, isPinnedToProfile: willPin } : t)),
  });

  if (willPin) {
    const { error } = await supabase.from('pinned_recipes').insert({
      user_id: user.id,
      thread_id: threadId,
      family_id: user.family_id || null,
    });
    if (error) await refreshForums();
  } else {
    let q = supabase.from('pinned_recipes').delete().eq('thread_id', threadId);
    q = user.family_id ? q.eq('family_id', user.family_id) : q.eq('user_id', user.id);
    const { error } = await q;
    if (error) await refreshForums();
  }
}

export async function addForumReply(threadId, content) {
  const user = state.currentUser;
  const trimmed = String(content || '').trim();
  if (!user || !trimmed) return;
  const { error } = await supabase.from('forum_replies').insert({
    thread_id: threadId,
    author_id: user.id,
    author_name: user.full_name,
    content: trimmed,
  });
  if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo enviar tu respuesta.'));
  await refreshForums();
}

export async function toggleForumReplyUpvote(threadId, replyId) {
  const user = state.currentUser;
  if (!user) return;
  const thread = state.threads.find((t) => t.id === threadId);
  const reply = thread?.replies?.find((r) => r.id === replyId);
  if (!reply) return;
  const willUpvote = !reply.isUpvotedByMe;

  patchState({
    threads: state.threads.map((t) =>
      t.id === threadId
        ? {
            ...t,
            replies: t.replies.map((r) =>
              r.id === replyId
                ? { ...r, isUpvotedByMe: willUpvote, upvotes_count: Math.max(0, (r.upvotes_count || 0) + (willUpvote ? 1 : -1)) }
                : r
            ),
          }
        : t
    ),
  });

  if (willUpvote) {
    const { error } = await supabase.from('forum_reply_upvotes').insert({ reply_id: replyId, user_id: user.id });
    if (error) await refreshForums();
  } else {
    const { error } = await supabase
      .from('forum_reply_upvotes')
      .delete()
      .eq('reply_id', replyId)
      .eq('user_id', user.id);
    if (error) await refreshForums();
  }
}

export async function deleteForumThread(threadId) {
  const user = state.currentUser;
  if (!user) return;
  const { error } = await supabase.from('forum_threads').delete().eq('id', threadId).eq('author_id', user.id);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo eliminar el tema.', 'Could not delete thread.')));
  }
  patchState({ threads: state.threads.filter((t) => t.id !== threadId) });
}

export async function updateForumThread(threadId, newTitle, newBody) {
  const user = state.currentUser;
  if (!user) return;
  const cleanTitle = String(newTitle || '').trim();
  const cleanBody = String(newBody || '').trim();
  if (cleanTitle.length < 3 || cleanBody.length < 3) {
    throw new Error(
      tr(
        'El título y contenido deben tener al menos 3 caracteres.',
        'Title and content must be at least 3 characters.'
      )
    );
  }
  const { error } = await supabase
    .from('forum_threads')
    .update({
      title: cleanTitle,
      body: cleanBody,
      edited_at: new Date().toISOString(),
    })
    .eq('id', threadId)
    .eq('author_id', user.id);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo editar el tema.', 'Could not edit thread.')));
  }
  await refreshForums();
}

export async function updateForumReply(replyId, newContent) {
  const user = state.currentUser;
  if (!user) return;
  const cleanContent = String(newContent || '').trim();
  if (!cleanContent) {
    throw new Error(tr('Escribe un comentario antes de guardar.', 'Write a comment before saving.'));
  }
  const { error } = await supabase
    .from('forum_replies')
    .update({
      content: cleanContent,
      edited_at: new Date().toISOString(),
    })
    .eq('id', replyId)
    .eq('author_id', user.id);
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo editar la respuesta.', 'Could not edit reply.'))
    );
  }
  await refreshForums();
}

export async function deleteForumReply(replyId) {
  const user = state.currentUser;
  if (!user) return;
  const { error } = await supabase.from('forum_replies').delete().eq('id', replyId).eq('author_id', user.id);
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo eliminar la respuesta.', 'Could not delete reply.')));
  }
  await refreshForums();
}

// ==================== CHAT ====================
function mapConversation(dto, user) {
  const isMySideDonor = (user.family_id && dto.donor_family_id === user.family_id) || dto.donor_id === user.id;
  return {
    ...dto,
    contactName: isMySideDonor ? dto.requester_name : dto.donor_name,
    otherFamilyId: isMySideDonor ? dto.requester_family_id : dto.donor_family_id,
    otherUserId: isMySideDonor ? dto.requester_id : dto.donor_id,
    isFriendFamilyChat: dto.room_type === 'FAMILY_CHAT',
    formattedTime: formatChatTime(dto.updated_at),
  };
}

export async function refreshConversations() {
  const user = state.currentUser;
  if (!user) return;
  const { data, error } = await supabase.from('chat_rooms').select('*').order('updated_at', { ascending: false });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudieron cargar tus mensajes.', 'Could not load your messages.'))
    );
  }
  patchState({ conversations: (data || []).map((dto) => mapConversation(dto, user)) });
}

export async function loadRoomMessages(roomId) {
  const user = state.currentUser;
  if (!user || !roomId) return;
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudieron cargar los mensajes.', 'Could not load messages.'))
    );
  }

  const mapped = (data || []).map((m) => ({
    ...m,
    isSentByMe: m.sender_id === user.id,
    formattedTime: formatChatTime(m.created_at),
  }));
  patchState({
    messagesByRoom: {
      ...state.messagesByRoom,
      [roomId]: mapped,
    },
  });
}

export async function sendChatMessage(roomId, content) {
  const user = state.currentUser;
  const trimmed = String(content || '').trim();
  if (!user || !roomId || !trimmed) return;

  const { error } = await supabase.from('chat_messages').insert({
    room_id: roomId,
    sender_id: user.id,
    sender_name: user.full_name,
    content: trimmed,
  });
  if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo enviar el mensaje.'));

  await supabase
    .from('chat_rooms')
    .update({ last_message: trimmed, updated_at: new Date().toISOString() })
    .eq('id', roomId);

  await Promise.all([loadRoomMessages(roomId), refreshConversations()]);
}

export async function deleteChatMessage(message) {
  const user = state.currentUser;
  if (!user) return;
  if (message.sender_id === user.id) {
    const { error } = await supabase.from('chat_messages').delete().eq('id', message.id).eq('sender_id', user.id);
    if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo eliminar el mensaje.'));
  } else {
    const { error } = await supabase.from('chat_message_deletions').insert({
      message_id: message.id,
      user_id: user.id,
    });
    if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo ocultar el mensaje.'));
  }
  await Promise.all([loadRoomMessages(message.room_id), refreshConversations()]);
}

export async function hideChatRoom(roomId) {
  const { error } = await supabase.rpc('hide_chat_room_for_me', { p_room_id: roomId });
  if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo eliminar el chat.'));
  patchState({
    conversations: state.conversations.filter((c) => c.id !== roomId),
    activeRoomId: state.activeRoomId === roomId ? null : state.activeRoomId,
    lastHiddenRoom: roomId,
  });
}

export async function restoreChatRoom(roomId) {
  const { error } = await supabase.rpc('restore_chat_room_for_me', { p_room_id: roomId });
  if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo restaurar el chat.'));
  patchState({ lastHiddenRoom: null });
  await refreshConversations();
}

export async function openOrCreateDonationChat(donation) {
  const user = state.currentUser;
  if (!user) throw new Error(tr('Debes iniciar sesión.', 'Please sign in first.'));
  if (!canRequestDonations(user.baby_birth_date)) {
    throw new Error(
      tr(
        'Modo Histórico activo (≥ 36 meses): No puedes solicitar donaciones.',
        'Historical Mode active (≥ 36 months): You cannot request donations.'
      )
    );
  }
  const { data, error } = await supabase.rpc('get_or_create_donation_chat_room', {
    p_donation_id: donation.id,
  });
  if (error) throw new Error(toFriendlySpanishError(error, tr('No se pudo iniciar el chat.', 'Could not start chat.')));
  const room = unwrapSingle(data);
  if (!room) throw new Error(tr('No se pudo abrir la sala de chat.', 'Could not open chat room.'));
  await refreshConversations();
  patchState({ activeTab: 'chat', activeRoomId: room.id, modal: null });
  await loadRoomMessages(room.id);
}

export async function openOrCreateFriendChat(friendFamilyId) {
  const { data, error } = await supabase.rpc('get_or_create_friend_chat_room', {
    p_friend_family_id: friendFamilyId,
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo abrir el chat de amistad.', 'Could not open friend chat.'))
    );
  }
  const room = unwrapSingle(data);
  if (!room) throw new Error(tr('No se pudo abrir la sala de chat.', 'Could not open chat room.'));
  await refreshConversations();
  patchState({ activeTab: 'chat', activeRoomId: room.id, modal: null });
  await loadRoomMessages(room.id);
}

// ==================== FAMILY & FRIENDS ====================
export async function refreshFamilySocial() {
  const user = state.currentUser;
  if (!user) return;
  const familyId = user.family_id;

  const calls = [supabase.rpc('get_pending_invitations_for_me')];
  if (familyId) {
    calls.push(
      supabase.from('families').select('*').eq('id', familyId).maybeSingle(),
      supabase.from('profiles').select('id,full_name,email,avatar_url').eq('family_id', familyId).order('created_at', { ascending: true }),
      supabase
        .from('family_invitations')
        .select('*')
        .eq('family_id', familyId)
        .eq('status', 'PENDING')
        .order('created_at', { ascending: false }),
      supabase.rpc('get_my_friend_families')
    );
  }

  const results = await Promise.all(calls);
  const pendingInvitesForMe = results[0].data || [];
  if (familyId) {
    const familyDto = results[1]?.data || null;
    const myFamily = familyDto
      ? {
          ...familyDto,
          babies: normalizeFamilyBabies(familyDto.babies, familyDto.baby_birth_date),
        }
      : null;
    const friendFamilies = (results[4]?.data || []).map((f) => ({
      ...f,
      displayName: formatFriendshipDisplayName(f.member_names, f.family_name),
    }));
    patchState({
      pendingInvitesForMe,
      myFamily,
      householdMembers: results[2]?.data || [],
      sentInvitations: results[3]?.data || [],
      friendFamilies,
    });
  } else {
    patchState({ pendingInvitesForMe });
  }
}

export async function createFamilyInvitation(invitedEmail) {
  const cleanEmail = String(invitedEmail || '').trim().toLowerCase() || null;
  if (cleanEmail && !isValidEmail(cleanEmail)) throw new Error('El correo de tu pareja no tiene un formato válido.');
  const { error } = await supabase.rpc('create_family_invitation', { p_invited_email: cleanEmail });
  if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo crear la invitación.'));
  await refreshFamilySocial();
}

export async function revokeFamilyInvitation(invitationId) {
  const { error } = await supabase.from('family_invitations').update({ status: 'REVOKED' }).eq('id', invitationId);
  if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo revocar la invitación.'));
  await refreshFamilySocial();
}

export async function acceptFamilyInvitation(inviteCode) {
  const normalized = normalizeInviteCode(inviteCode);
  if (!normalized) throw new Error('Ingresa un código de invitación válido.');
  const { data, error } = await supabase.rpc('accept_family_invitation', { p_invite_code: normalized });
  if (error) throw new Error(toFriendlySpanishError(error, 'No se pudo aceptar la invitación.'));
  const updated = unwrapSingle(data);
  if (updated) {
    applyAuthenticatedProfile(updated);
    await refreshAllAuthenticatedData();
    startRealtime();
  }
}

export async function searchFamiliesDirectory(query = '') {
  const { data, error } = await supabase.rpc('search_families', { p_query: String(query || '').trim() });
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo buscar familias.', 'Could not search families.')));
  }
  const mapped = (data || []).map((item) => ({
    ...item,
    displayName: formatFriendshipDisplayName(item.member_names, item.family_name),
  }));
  patchState({ familySearchResults: mapped });
  return mapped;
}

export async function sendFriendRequest(targetFamilyId) {
  const { error } = await supabase.rpc('send_family_friend_request', { p_target_family_id: targetFamilyId });
  if (error) {
    throw new Error(toFriendlySpanishError(error, tr('No se pudo enviar la solicitud.', 'Could not send request.')));
  }
  await refreshFamilySocial();
  if (state.familySearchQuery !== null) await searchFamiliesDirectory(state.familySearchQuery);
  if (state.selectedFamilyProfile?.family_id === targetFamilyId) {
    await loadFamilyPublicProfile(targetFamilyId);
  }
}

export async function respondFriendRequest(friendshipId, accept) {
  const { error } = await supabase.rpc('respond_family_friend_request', {
    p_friendship_id: friendshipId,
    p_accept: Boolean(accept),
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo procesar la respuesta.', 'Could not process response.'))
    );
  }
  await refreshFamilySocial();
  await searchFamiliesDirectory(state.familySearchQuery || '');
  if (state.selectedFamilyProfile?.family_id) {
    await loadFamilyPublicProfile(state.selectedFamilyProfile.family_id);
  }
}

export async function loadFamilyPublicProfile(targetFamilyId) {
  const userId = state.currentUser?.id;
  const { data: sumRows, error: sumErr } = await supabase.rpc('get_family_public_summary', {
    p_target_family_id: targetFamilyId,
  });
  if (sumErr) {
    throw new Error(
      toFriendlySpanishError(sumErr, tr('No se pudo cargar el perfil familiar.', 'Could not load family profile.'))
    );
  }
  const summary = unwrapSingle(sumRows);
  if (!summary) {
    throw new Error(tr('No se encontró el perfil de esta familia.', 'Family profile not found.'));
  }

  const [donRes, postRes] = await Promise.all([
    supabase.from('donations').select('*').eq('family_id', targetFamilyId).order('created_at', { ascending: false }),
    supabase.from('community_posts').select('*').eq('family_id', targetFamilyId).order('created_at', { ascending: false }),
  ]);

  const posts = postRes.data || [];
  const postIds = posts.map((p) => p.id);
  let comments = [];
  let likedPosts = new Set();
  let likedComments = new Set();

  if (postIds.length) {
    const [cRes, plRes] = await Promise.all([
      supabase.from('community_comments').select('*').in('post_id', postIds).order('created_at', { ascending: true }),
      userId ? supabase.from('community_post_likes').select('*').eq('user_id', userId).in('post_id', postIds) : { data: [] },
    ]);
    comments = cRes.data || [];
    likedPosts = new Set((plRes.data || []).map((l) => l.post_id));
    const cIds = comments.map((c) => c.id);
    if (userId && cIds.length) {
      const clRes = await supabase
        .from('community_comment_likes')
        .select('*')
        .eq('user_id', userId)
        .in('comment_id', cIds);
      likedComments = new Set((clRes.data || []).map((l) => l.comment_id));
    }
  }

  let pinnedRecipes = [];
  if (summary.friendship_status === 'ACCEPTED' || state.currentUser?.family_id === targetFamilyId) {
    const pr = await supabase.rpc('get_friend_family_pinned_recipes', { p_target_family_id: targetFamilyId });
    pinnedRecipes = pr.data || [];
  }

  const commentsByPost = new Map();
  for (const c of comments) {
    const list = commentsByPost.get(c.post_id) || [];
    list.push({
      ...c,
      displayAuthorName: extractDisplayAuthorName(c.author_name),
      relativeTime: formatRelativeTime(c.created_at),
      isLikedByMe: likedComments.has(c.id),
    });
    commentsByPost.set(c.post_id, list);
  }

  const profileDetail = {
    ...summary,
    displayName: formatFriendshipDisplayName(summary.member_names, summary.family_name),
    donations: (donRes.data || [])
      .filter((d) => d.status === 'AVAILABLE' && (d.quantity || 1) > 0)
      .map((d) => ({ ...d, relativeTime: formatRelativeTime(d.created_at) })),
    communityPosts: posts.map((p) => ({
      ...p,
      displayAuthorName: extractDisplayAuthorName(p.author_name),
      resolvedLocation: p.manual_location || extractLocationFromAuthorName(p.author_name),
      relativeTime: formatRelativeTime(p.created_at),
      isLikedByMe: likedPosts.has(p.id),
      comments: commentsByPost.get(p.id) || [],
    })),
    pinnedRecipes,
  };

  patchState({ selectedFamilyProfile: profileDetail });
  return profileDetail;
}

// ==================== NOTIFICATIONS ====================
export async function refreshNotifications() {
  const userId = state.currentUser?.id;
  if (!userId) return;
  const { data } = await supabase
    .from('user_notifications')
    .select('*')
    .eq('recipient_user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  patchState({
    notifications: (data || []).map((n) => ({ ...n, relativeTime: formatRelativeTime(n.created_at) })),
  });
}

export async function markNotificationRead(id) {
  patchState({
    notifications: state.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
  });
  await supabase.from('user_notifications').update({ is_read: true }).eq('id', id);
}

export async function markAllNotificationsRead() {
  const userId = state.currentUser?.id;
  if (!userId) return;
  patchState({ notifications: state.notifications.map((n) => ({ ...n, is_read: true })) });
  await supabase.from('user_notifications').update({ is_read: true }).eq('recipient_user_id', userId).eq('is_read', false);
}

export async function clearAllNotifications() {
  const userId = state.currentUser?.id;
  if (!userId) return;
  patchState({ notifications: [] });
  await supabase.from('user_notifications').delete().eq('recipient_user_id', userId);
}

// ==================== MODERATION & SAFETY ====================
export async function refreshBlocks() {
  const userId = state.currentUser?.id;
  if (!userId) {
    patchState({ blockedEntries: [], blockedUserIds: [], blockedFamilyIds: [] });
    return;
  }
  const { data, error } = await supabase
    .from('user_blocks')
    .select('*')
    .eq('blocker_user_id', userId)
    .order('created_at', { ascending: false });
  if (error) {
    throw new Error(
      toFriendlySpanishError(
        error,
        tr('No se pudo cargar tu lista de bloqueos.', 'Could not load your blocked list.')
      )
    );
  }
  const entries = (data || []).map((row) => ({
    ...row,
    displayName: (row.blocked_display_name || '').trim() || tr('Usuario', 'User'),
  }));
  const blockedUserIds = Array.from(new Set(entries.map((e) => e.blocked_user_id).filter(Boolean)));
  const blockedFamilyIds = Array.from(new Set(entries.map((e) => e.blocked_family_id).filter(Boolean)));
  patchState({ blockedEntries: entries, blockedUserIds, blockedFamilyIds });
}

export async function blockUserOrFamily({ targetUserId = null, targetFamilyId = null, displayName = '' }) {
  const me = state.currentUser;
  if (!me) throw new Error(tr('Sesión expirada.', 'Session expired.'));
  if (
    (targetUserId && targetUserId === me.id) ||
    (targetFamilyId && me.family_id && targetFamilyId === me.family_id)
  ) {
    throw new Error(
      tr(
        'No puedes bloquear tu propia cuenta ni a tu hogar.',
        'You cannot block your own account or household.'
      )
    );
  }

  const { error } = await supabase.rpc('block_user_or_family', {
    p_target_user_id: targetUserId || null,
    p_target_family_id: targetFamilyId || null,
    p_display_name: String(displayName || '').trim(),
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo bloquear a este usuario.', 'Could not block this user.'))
    );
  }

  await refreshBlocks();

  // Close active room / profile modal if it belongs to the newly blocked target
  const activeRoom = state.conversations.find((c) => c.id === state.activeRoomId);
  if (
    activeRoom &&
    ((targetFamilyId && activeRoom.otherFamilyId === targetFamilyId) ||
      (targetUserId && (activeRoom.donor_id === targetUserId || activeRoom.requester_id === targetUserId)))
  ) {
    patchState({ activeRoomId: null });
  }
  if (
    state.selectedFamilyProfile &&
    targetFamilyId &&
    state.selectedFamilyProfile.family_id === targetFamilyId
  ) {
    patchState({ selectedFamilyProfile: null, modal: null });
  }
}

export async function unblockTarget({ blockedUserId = null, blockedFamilyId = null }) {
  const { error } = await supabase.rpc('unblock_target', {
    p_blocked_user_id: blockedUserId || null,
    p_blocked_family_id: blockedFamilyId || null,
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo desbloquear.', 'Could not unblock user.'))
    );
  }
  await Promise.allSettled([
    refreshBlocks(),
    refreshFamilySocial(),
    refreshPosts(),
    refreshDonations(),
    refreshForums(),
    refreshConversations(),
  ]);
}

export async function submitContentReport({
  targetType,
  targetId,
  reportedUserId = null,
  reportedFamilyId = null,
  targetPreview = '',
  reason,
  details = '',
}) {
  const me = state.currentUser;
  if (!me) throw new Error(tr('Sesión expirada.', 'Session expired.'));
  const cleanReason = String(reason || '').trim();
  if (!cleanReason) {
    throw new Error(tr('Selecciona un motivo para la denuncia.', 'Select a report reason.'));
  }

  const { error } = await supabase.from('content_reports').insert({
    reporter_user_id: me.id,
    target_type: targetType,
    target_id: targetId,
    reported_user_id: reportedUserId && reportedUserId !== me.id ? reportedUserId : null,
    reported_family_id: reportedFamilyId || null,
    target_preview: String(targetPreview || '').trim().slice(0, 240),
    reason: cleanReason,
    details: String(details || '').trim().slice(0, 600) || null,
  });
  if (error) {
    throw new Error(
      toFriendlySpanishError(error, tr('No se pudo enviar tu denuncia.', 'Could not submit your report.'))
    );
  }
}
