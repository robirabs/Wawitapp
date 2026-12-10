import {
  completeUserProfile,
  resendSignupOtp,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
  verifyRecoveryOtpAndSetPassword,
  verifySignupOtp,
} from '../api.js';
import { APK_LATEST_URL, CONTACT_EMAIL, GITHUB_REPO_URL } from '../config.js';
import { COMMUNITY_RULES, FORUM_CATEGORIES, MAX_FAMILY_BABIES } from '../constants.js';
import { getLanguage, localizeCommunityRule, localizeForumCategory, tr } from '../i18n.js';
import { patchState, setAppLanguage, showToast, state } from '../state.js';
import { bindCityAutocomplete } from '../ui.js';
import { escapeHtml, isValidEmail } from '../utils.js';

let draftForm = {
  fullName: '',
  email: '',
  password: '',
  manualLocation: '',
  joinMode: 'create', // 'create' | 'join'
  inviteCode: '',
  termsAccepted: false,
  showTermsModal: false,
  babies: [{ id: 'baby-1', name: '', birth_date: '' }],
  recoveryEmail: '',
  recoveryOtpSent: false,
  recoveryOtp: '',
  recoveryNewPass: '',
  otpCode: '',
  authError: null,
  authInfo: null,
  busy: false,
};

function googleLogoSvg() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.39 0 3.44 2.66 1.49 6.53l3.66 2.84C6.02 6.72 8.76 5 12 5z"/>
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.72 2.89c2.17-2 3.7-4.96 3.7-8.71z"/>
    <path fill="#FBBC05" d="M5.15 14.63c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.61H1.49C.54 9.5 0 11.69 0 14s.54 4.5 1.49 6.39l3.66-2.76z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.72-2.89c-1.08.72-2.45 1.16-4.21 1.16-3.24 0-5.98-1.72-6.85-4.37L1.49 17.83C3.44 21.34 7.39 24 12 24z"/>
  </svg>`;
}

function renderBabyBuilder() {
  const babies = draftForm.babies;
  const maxDate = new Date().toISOString().slice(0, 10);
  const canAdd = babies.length < MAX_FAMILY_BABIES;

  return `
    <div class="stack-sm">
      <div class="row-between">
        <span class="field-label">${tr('¿Cuántos bebés deseas registrar?', 'How many babies would you like to register?')}</span>
        <div class="row" style="gap:8px;">
          <span class="pill pill-lavender">${babies.length} ${babies.length === 1 ? tr('bebé', 'baby') : tr('bebés', 'babies')}</span>
          ${
            canAdd
              ? `<button type="button" class="btn btn-soft btn-sm" id="add-baby-draft" title="${tr('Agregar otro bebé', 'Add another baby')}" style="min-width:36px;padding:6px 12px;font-size:1rem;font-weight:800;line-height:1;">+</button>`
              : ''
          }
        </div>
      </div>

      ${babies
        .map(
          (b, idx) => `
        <div class="card" style="background:var(--soft-lavender-elevated);padding:12px;">
          <div class="row-between" style="margin-bottom:8px;">
            <strong style="font-size:0.84rem;color:var(--lavender-dark);">${tr('Bebé', 'Baby')} ${idx + 1}</strong>
            ${
              babies.length > 1
                ? `<button type="button" class="text-link" style="color:var(--coral-alert);font-size:0.78rem;" data-remove-baby="${idx}">${tr('Quitar', 'Remove')}</button>`
                : ''
            }
          </div>
          <div class="grid-2">
            <div class="field-group">
              <label class="tiny" style="font-weight:700;">${tr('Nombre / apodo', 'Name / nickname')} ${babies.length === 1 ? tr('(opcional)', '(optional)') : '*'}</label>
              <input class="input" type="text" data-baby-name="${idx}" value="${escapeHtml(b.name)}" placeholder="${tr('Ej. Mateo', 'e.g. Noah')}" style="background:var(--white);" />
            </div>
            <div class="field-group">
              <label class="tiny" style="font-weight:700;">${tr('Fecha de nacimiento *', 'Birth date *')}</label>
              <input class="input" type="date" max="${maxDate}" data-baby-date="${idx}" value="${escapeHtml(b.birth_date)}" style="background:var(--white);" required />
            </div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

function renderPartnerJoinSection(inviteInputId) {
  const isJoin = draftForm.joinMode === 'join';
  return `
    <div class="stack-sm">
      <div class="row" style="gap:8px;flex-wrap:wrap;">
        <button type="button" class="chip ${!isJoin ? 'active' : ''}" data-join-mode="create">${tr('Crear hogar nuevo', 'Create new household')}</button>
        <button type="button" class="chip ${isJoin ? 'active' : ''}" data-join-mode="join">${tr('Unirme con código', 'Join with partner code')}</button>
      </div>
      <label class="row" style="align-items:flex-start;cursor:pointer;background:var(--soft-lavender-elevated);padding:10px 12px;border-radius:14px;border:1px solid var(--border-lavender);gap:9px;">
        <input type="checkbox" id="partner-registered-check" ${isJoin ? 'checked' : ''} style="margin-top:3px;accent-color:var(--lavender-dark);" />
        <span style="font-size:0.83rem;line-height:1.4;">
          <strong>${tr('¿Tu pareja ya registró a vuestro bebé?', 'Has your partner already registered your baby?')}</strong>
          <span class="tiny" style="display:block;margin-top:2px;">${tr('Marca esta casilla si ya tienes un código compartido familiar para evitar volver a registrar tus bebés.', 'Check this box if you already have a shared family code to skip re-registering your babies.')}</span>
        </span>
      </label>
      ${
        isJoin
          ? `<div class="field-group">
               <label class="field-label">${tr('Código de invitación de tu pareja *', "Partner's invite code *")}</label>
               <input class="input" type="text" id="${inviteInputId}" value="${escapeHtml(draftForm.inviteCode)}" placeholder="${tr('Ej. WAWI-7K3P', 'e.g. WAWI-7K3P')}" required />
             </div>`
          : ''
      }
    </div>
  `;
}

function renderTermsModal() {
  if (!draftForm.showTermsModal) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row" style="margin-bottom:12px;">
          <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:20px;">gavel</span></span>
          <h3 style="margin:0;font-size:1.1rem;">${tr('Normativas de la Comunidad y Uso Correcto', 'Community Guidelines & Terms of Use')}</h3>
        </div>
        <p class="muted" style="margin-top:0;">${tr('Antes de continuar en Wawitapp, revisa y confirma estas normas esenciales:', 'Before continuing in Wawitapp, please review and confirm these essential rules:')}</p>
        <div class="stack-sm">
          ${COMMUNITY_RULES.map(
            (rawRule, idx) => {
              const r = localizeCommunityRule(rawRule, idx);
              return `
                <div class="card" style="background:var(--bg);padding:12px;box-shadow:none;">
                  <div class="row" style="align-items:flex-start;">
                    <span class="material-symbols-rounded" style="color:var(--lavender-dark);font-size:19px;margin-top:2px;">${r.icon}</span>
                    <div>
                      <div style="font-weight:700;font-size:0.86rem;">${escapeHtml(r.title)}</div>
                      <div class="tiny" style="margin-top:3px;line-height:1.45;">${escapeHtml(r.description)}</div>
                    </div>
                  </div>
                </div>
              `;
            }
          ).join('')}
        </div>
        <div class="card-lavender" style="padding:12px;border-radius:14px;margin-top:12px;font-size:0.85rem;font-weight:600;">
          ${tr('¿Estás de acuerdo en aceptar y cumplir las normativas de la comunidad y uso correcto de Wawitapp?', 'Do you agree to follow Wawitapp community guidelines and acceptable use rules?')}
        </div>
        <p class="tiny" style="margin:10px 0 0;text-align:center;">
          ${tr('Consulta también nuestra', 'See also our')} <a href="./privacidad.html" target="_blank" rel="noopener" class="text-link">${tr('Política de Privacidad', 'Privacy Policy')}</a> ${tr('y las', 'and')} <a href="./condiciones.html" target="_blank" rel="noopener" class="text-link">${tr('Condiciones del Servicio', 'Terms of Service')}</a>.
        </p>
        <div class="row-between" style="margin-top:16px;justify-content:flex-end;">
          <button type="button" class="btn btn-text-danger" id="decline-terms-btn">${tr('No acepto', 'Decline')}</button>
          <button type="button" class="btn btn-deep" id="accept-terms-btn">${tr('Sí, acepto', 'Yes, I agree')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderAuthErrorBanner() {
  const message = draftForm.authError || state.errorBanner;
  return message
    ? `<div class="error-banner"><span class="material-symbols-rounded">error</span><span>${escapeHtml(message)}</span></div>`
    : '';
}

function resolveAuthPanelMode() {
  if (state.authStatus === 'pending_otp') {
    return 'pending_otp';
  }
  if (state.authStatus === 'needs_profile') {
    return 'needs_profile';
  }
  return state.authMode;
}

function renderAuthModalCloseBar() {
  const canDismiss = state.authStatus !== 'pending_otp' && state.authStatus !== 'needs_profile';
  if (!canDismiss) {
    return '';
  }
  return `
    <div class="row-between" style="margin-bottom:4px;">
      <span class="pill pill-lavender">${tr('Acceso a Wawitapp', 'Wawitapp Access')}</span>
      <button type="button" class="icon-btn" id="close-auth-modal-btn" aria-label="${tr('Volver a la portada', 'Back to landing page')}">
        <span class="material-symbols-rounded">close</span>
      </button>
    </div>
  `;
}

function renderAuthCard(mode) {
  if (mode === 'pending_otp') {
    return `
      <div class="stack-md">
        <div>
          <h2 style="margin:0 0 4px;">${tr('Confirma tu correo', 'Confirm your email')}</h2>
          <p class="muted" style="margin:0;">${tr('Enviamos un código de 6 dígitos a', 'We sent a 6-digit code to')} <strong>${escapeHtml(state.pendingOtpEmail)}</strong>.</p>
        </div>
        ${renderAuthErrorBanner()}
        ${draftForm.authInfo ? `<div class="info-banner"><span class="material-symbols-rounded">info</span><span>${escapeHtml(draftForm.authInfo)}</span></div>` : ''}
        <form id="otp-verify-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">${tr('Código de verificación', 'Verification code')}</label>
            <input class="input" type="text" id="otp-code-input" maxlength="8" placeholder="${tr('Ej. 123456', 'e.g. 123456')}" value="${escapeHtml(draftForm.otpCode)}" required />
          </div>
          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.busy ? tr('Verificando...', 'Verifying...') : tr('Confirmar y entrar', 'Confirm and enter')}
          </button>
        </form>
        <div class="row-between">
          <button type="button" class="text-link" id="resend-otp-btn">${tr('Reenviar código', 'Resend code')}</button>
          <button type="button" class="text-link" style="color:var(--gray);" id="back-to-login-btn">${tr('Volver a iniciar sesión', 'Back to sign in')}</button>
        </div>
      </div>
    `;
  }

  if (mode === 'needs_profile') {
    const hint = state.needsProfileHint || {};
    if (!draftForm.fullName && hint.suggestedName) draftForm.fullName = hint.suggestedName;
    const isJoin = draftForm.joinMode === 'join';
    return `
      <div class="stack-md">
        <div>
          <span class="pill pill-lavender" style="margin-bottom:8px;">${tr('Último paso para entrar', 'Last step to continue')}</span>
          <h2 style="margin:0 0 4px;">${tr('Completa tu hogar y bebés', 'Complete your household & babies')}</h2>
          <p class="muted" style="margin:0;">${tr(`Registra entre 1 y ${MAX_FAMILY_BABIES} bebés o únete a un hogar existente.`, `Register 1 to ${MAX_FAMILY_BABIES} babies or join an existing household.`)}</p>
        </div>
        ${renderAuthErrorBanner()}
        <form id="complete-profile-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">${tr('Tu nombre completo', 'Your full name')}</label>
            <input class="input" type="text" id="cp-name" value="${escapeHtml(draftForm.fullName)}" placeholder="${tr('Ej. Sofía Morales', 'e.g. Sofia Morales')}" required />
          </div>

          ${renderPartnerJoinSection('cp-invite')}

          ${
            !isJoin
              ? `<div class="field-group">
                   <label class="field-label">${tr('Ciudad o distrito de residencia', 'City or district of residence')}</label>
                   <div class="city-autocomplete-wrap">
                     <input class="input" type="text" id="cp-city" value="${escapeHtml(draftForm.manualLocation)}" placeholder="${tr('Escribe y selecciona tu ciudad (ej. Miraflores, Lima)', 'Type and select your city (e.g. Centro, Madrid)')}" autocomplete="off" required />
                     <div class="city-suggestions" id="cp-city-list" hidden></div>
                   </div>
                 </div>
                 ${renderBabyBuilder()}`
              : ''
          }

          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.busy ? tr('Guardando...', 'Saving...') : tr('Guardar y entrar a Wawitapp', 'Save and enter Wawitapp')}
          </button>
        </form>
        <div style="text-align:center;">
          <button type="button" class="btn btn-text-danger" id="cp-logout-btn">${tr('No registrar bebé ahora (cerrar sesión)', 'Skip for now (sign out)')}</button>
        </div>
      </div>
    `;
  }

  if (mode === 'forgot') {
    return `
      <div class="stack-md">
        ${renderAuthModalCloseBar()}
        <div class="row-between">
          <h2 style="margin:0;">${tr('Recuperar contraseña', 'Reset password')}</h2>
          <button type="button" class="text-link" id="go-login-btn">${tr('Volver', 'Back')}</button>
        </div>
        ${renderAuthErrorBanner()}
        ${draftForm.authInfo ? `<div class="info-banner"><span class="material-symbols-rounded">info</span><span>${escapeHtml(draftForm.authInfo)}</span></div>` : ''}
        <form id="forgot-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">${tr('Correo registrado', 'Registered email')}</label>
            <input class="input" type="email" id="fg-email" value="${escapeHtml(draftForm.recoveryEmail)}" placeholder="name@email.com" required />
          </div>
          ${
            draftForm.recoveryOtpSent
              ? `<div class="field-group">
                   <label class="field-label">${tr('Código OTP de 6 dígitos', '6-digit OTP code')}</label>
                   <input class="input" type="text" id="fg-otp" value="${escapeHtml(draftForm.recoveryOtp)}" placeholder="123456" required />
                 </div>
                 <div class="field-group">
                   <label class="field-label">${tr('Nueva contraseña', 'New password')}</label>
                   <input class="input" type="password" id="fg-pass" value="${escapeHtml(draftForm.recoveryNewPass)}" placeholder="${tr('Mínimo 6 caracteres', 'At least 6 characters')}" required />
                 </div>`
              : ''
          }
          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.recoveryOtpSent ? tr('Actualizar contraseña', 'Update password') : tr('Enviar código de recuperación', 'Send recovery code')}
          </button>
        </form>
      </div>
    `;
  }

  if (mode === 'register') {
    const isJoin = draftForm.joinMode === 'join';
    const emailInvalid = draftForm.email && !isValidEmail(draftForm.email);
    return `
      <div class="stack-md">
        ${renderAuthModalCloseBar()}
        <div class="row-between">
          <div>
            <h2 style="margin:0;">${tr('Crear cuenta en Wawitapp', 'Create Wawitapp account')}</h2>
            <p class="muted" style="margin:2px 0 0;">${tr('Tu misma cuenta sirve tanto en Android como en Web.', 'Your single account works on both Android and Web.')}</p>
          </div>
          <button type="button" class="text-link" id="go-login-btn">${tr('Ya tengo cuenta', 'I have an account')}</button>
        </div>

        ${renderAuthErrorBanner()}

        <button type="button" class="btn-google" id="google-auth-btn">
          ${googleLogoSvg()}
          <span>${tr('Continuar con Google', 'Continue with Google')}</span>
        </button>

        <div class="divider-row">
          <div class="line"></div><span>${tr('o con tu correo', 'or with your email')}</span><div class="line"></div>
        </div>

        <form id="register-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">${tr('Nombre y apellido', 'Full name')}</label>
            <input class="input" type="text" id="reg-name" value="${escapeHtml(draftForm.fullName)}" placeholder="${tr('Ej. Laura Gómez', 'e.g. Laura Gomez')}" required />
          </div>
          <div class="field-group">
            <label class="field-label">${tr('Correo electrónico', 'Email address')}</label>
            <input class="input" type="email" id="reg-email" value="${escapeHtml(draftForm.email)}" placeholder="name@email.com" required />
            ${emailInvalid ? `<span class="tiny" style="color:var(--coral-alert);font-weight:600;">${tr('Formato de correo inválido (ej. nombre@gmail.com).', 'Invalid email format (e.g. name@gmail.com).')}</span>` : ''}
          </div>
          <div class="field-group">
            <label class="field-label">${tr('Contraseña (mínimo 6 caracteres)', 'Password (min. 6 characters)')}</label>
            <input class="input" type="password" id="reg-pass" value="${escapeHtml(draftForm.password)}" placeholder="••••••••" required />
          </div>

          ${renderPartnerJoinSection('reg-invite')}

          ${
            !isJoin
              ? `<div class="field-group">
                   <label class="field-label">${tr('Ciudad o distrito de residencia', 'City or district of residence')}</label>
                   <div class="city-autocomplete-wrap">
                     <input class="input" type="text" id="reg-city" value="${escapeHtml(draftForm.manualLocation)}" placeholder="${tr('Escribe y elige tu ciudad (ej. Centro, Madrid)', 'Type and select your city (e.g. Centro, Madrid)')}" autocomplete="off" required />
                     <div class="city-suggestions" id="reg-city-list" hidden></div>
                   </div>
                 </div>
                 ${renderBabyBuilder()}`
              : ''
          }

          <label class="row" style="align-items:flex-start;cursor:pointer;background:var(--soft-lavender-elevated);padding:11px;border-radius:14px;border:1px solid var(--border-lavender);">
            <input type="checkbox" id="reg-terms-check" ${draftForm.termsAccepted ? 'checked' : ''} style="margin-top:3px;accent-color:var(--lavender-dark);" />
            <span style="font-size:0.82rem;line-height:1.4;">
              ${tr('Confirmo que soy', 'I confirm I am a')} <strong>${tr('padre/madre/apoderado', 'parent/legal guardian')}</strong> ${tr('y acepto las', 'and accept the')}
              <span style="color:var(--lavender-dark);font-weight:700;text-decoration:underline;">${tr('normativas de la comunidad', 'community guidelines')}</span>
            </span>
          </label>

          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.busy ? tr('Creando cuenta...', 'Creating account...') : tr('Crear cuenta y entrar', 'Create account and sign in')}
          </button>
          <p class="tiny" style="margin:0;text-align:center;line-height:1.5;">
            ${tr('Al registrarte aceptas nuestra', 'By signing up you accept our')} <a href="./privacidad.html" class="text-link">${tr('Política de Privacidad', 'Privacy Policy')}</a> ${tr('y las', 'and')} <a href="./condiciones.html" class="text-link">${tr('Condiciones del Servicio', 'Terms of Service')}</a>.
          </p>
        </form>
      </div>
    `;
  }

  return `
    <div class="stack-md">
      ${renderAuthModalCloseBar()}
      <div>
        <h2 style="margin:0 0 4px;">${tr('Iniciar sesión en Wawitapp', 'Sign in to Wawitapp')}</h2>
        <p class="muted" style="margin:0;">${tr('Accede a tu comunidad, donaciones, foros y mensajes en línea.', 'Access your community, donations, forums, and messages online.')}</p>
      </div>

      ${renderAuthErrorBanner()}

      <button type="button" class="btn-google" id="google-auth-btn">
        ${googleLogoSvg()}
        <span>${tr('Continuar con Google', 'Continue with Google')}</span>
      </button>

      <div class="divider-row">
        <div class="line"></div><span>${tr('o con correo y contraseña', 'or with email and password')}</span><div class="line"></div>
      </div>

      <form id="login-form" class="stack-md">
        <div class="field-group">
          <label class="field-label">${tr('Correo electrónico', 'Email address')}</label>
          <input class="input" type="email" id="login-email" value="${escapeHtml(draftForm.email)}" placeholder="name@email.com" required />
        </div>
        <div class="field-group">
          <label class="field-label">${tr('Contraseña', 'Password')}</label>
          <input class="input" type="password" id="login-pass" value="${escapeHtml(draftForm.password)}" placeholder="••••••••" required />
        </div>
        <div class="row-between">
          <button type="button" class="text-link" id="go-forgot-btn">${tr('¿Olvidaste tu contraseña?', 'Forgot your password?')}</button>
          <button type="button" class="text-link" id="go-register-btn">${tr('Crear cuenta', 'Create account')}</button>
        </div>
        <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
          ${draftForm.busy ? tr('Ingresando...', 'Signing in...') : tr('Entrar a Wawitapp', 'Sign in to Wawitapp')}
        </button>
      </form>
      <p class="tiny" style="margin:0;text-align:center;line-height:1.5;">
        ${tr('Al continuar aceptas nuestra', 'By continuing you accept our')} <a href="./privacidad.html" class="text-link">${tr('Política de Privacidad', 'Privacy Policy')}</a> ${tr('y las', 'and')} <a href="./condiciones.html" class="text-link">${tr('Condiciones del Servicio', 'Terms of Service')}</a>.
      </p>
    </div>
  `;
}

function renderAuthModalOverlay(mode) {
  if (mode === 'landing') {
    return '';
  }

  let maxWidth = '460px';
  if (mode === 'register' || mode === 'needs_profile') {
    maxWidth = '560px';
  }

  return `
    <div class="modal-backdrop" id="auth-modal-backdrop">
      <div class="modal-card" style="max-width:${maxWidth};">
        ${renderAuthCard(mode)}
      </div>
    </div>
  `;
}

export function renderUnauthenticatedExperience() {
  const mode = resolveAuthPanelMode();
  let modalHtml = '';
  if (mode !== 'landing') {
    modalHtml = renderAuthModalOverlay(mode);
  }
  const termsModalHtml = renderTermsModal();
  const landingBannerHtml = mode === 'landing' ? renderAuthErrorBanner() : '';

  const currentLang = getLanguage();
  return `
    <div class="landing-page" id="top">
      <header class="landing-nav">
        <div class="landing-nav-inner">
          <a href="#top" class="row" style="text-decoration:none;color:inherit;">
            <img src="./assets/wawitapp_isotype.png" alt="${tr('Logotipo de Wawitapp', 'Wawitapp logo')}" style="width:40px;height:40px;border-radius:12px;" />
            <div>
              <div class="brand-title">Wawitapp</div>
              <div class="brand-sub">${tr('Comunidad 0 a 3 años', '0 to 3 Years Community')}</div>
            </div>
          </a>
          <nav class="row-wrap" aria-label="${tr('Navegación pública', 'Public navigation')}" style="gap:10px;">
            <a href="#como-funciona" class="text-link landing-nav-anchor" style="color:var(--charcoal);">${tr('Funciones', 'Features')}</a>
            <a href="#foros-salud" class="text-link landing-nav-anchor" style="color:var(--charcoal);">${tr('Foros y Salud', 'Forums & Health')}</a>
            <a href="#uso-google" class="text-link landing-nav-anchor" style="color:var(--charcoal);">Google OAuth</a>
            <a href="./privacidad.html" class="text-link">${tr('Política de Privacidad', 'Privacy Policy')}</a>
            <a href="./condiciones.html" class="text-link">${tr('Condiciones del Servicio', 'Terms of Service')}</a>
            <div class="row" style="gap:4px;" role="group" aria-label="${tr('Idioma', 'Language')}">
              <button type="button" class="chip ${currentLang === 'es' ? 'active' : ''}" style="padding:4px 9px;font-size:0.75rem;" data-landing-lang="es">ES</button>
              <button type="button" class="chip ${currentLang === 'en' ? 'active' : ''}" style="padding:4px 9px;font-size:0.75rem;" data-landing-lang="en">EN</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="landing-login-btn">${tr('Continuar con Google / Iniciar sesión', 'Continue with Google / Sign in')}</button>
            <button type="button" class="btn btn-deep btn-sm" id="landing-register-btn">${tr('Crear cuenta', 'Create account')}</button>
          </nav>
        </div>
      </header>

      <main>
        <section class="landing-section">
          ${landingBannerHtml ? `<div style="margin-bottom:18px;">${landingBannerHtml}</div>` : ''}
          <div class="hero-grid">
            <div>
              <span class="pill pill-lavender">${tr('Red solidaria 100 % gratuita · App Android y Web', '100% Free Solidarity Network · Android & Web')}</span>
              <h1 class="hero-headline">${tr('Wawitapp: crianza acompañada para bebés de 0 a 3 años.', 'Wawitapp: supportive parenting for babies aged 0 to 3.')}</h1>
              <p style="font-size:1.03rem;color:var(--gray);line-height:1.65;margin:0 0 22px;">
                ${tr(
                  'Red social solidaria y gratuita para madres, padres y apoderados de bebés de 0 a 36 meses. Regala y recibe artículos de bebé sin compraventa ni fines de lucro, comparte experiencias en tu ciudad sin exponer domicilios exactos, consulta foros prácticos y coordina entregas por chat privado.',
                  'Free solidarity social network for parents and guardians of babies aged 0 to 36 months. Give away and receive baby essentials with zero buying or selling, share local experiences by city without exposing exact addresses, explore practical forums, and coordinate handoffs via private chat.'
                )}
              </p>
              <div class="row-wrap" style="gap:12px;">
                <button type="button" class="btn btn-deep" style="padding:13px 22px;" id="hero-start-btn">
                  <span class="material-symbols-rounded" style="font-size:19px;">login</span>
                  ${tr('Continuar con Google / Iniciar sesión', 'Continue with Google / Sign in')}
                </button>
                <button type="button" class="btn btn-soft" style="padding:13px 22px;" id="hero-register-btn">${tr('Crear cuenta familiar', 'Create family account')}</button>
                <a href="${APK_LATEST_URL}" target="_blank" rel="noopener" class="btn btn-outline" style="padding:12px 20px;">
                  <span class="material-symbols-rounded" style="font-size:18px;">android</span>
                  ${tr('Descargar APK Android', 'Download Android APK')}
                </a>
              </div>
              <div class="row-wrap" style="margin-top:20px;gap:10px;">
                <span class="pill pill-green">${tr('Sin rastreo GPS', 'No GPS tracking')}</span>
                <span class="pill pill-lavender">${tr('1 a 5 bebés y hogar compartido', '1 to 5 babies & shared household')}</span>
                <span class="pill pill-amber">${tr('Regla solidaria 0–36 meses', '0–36 month solidarity rule')}</span>
              </div>
            </div>

            <div class="hero-photo-frame">
              <img src="./assets/about_hero_parents_baby.jpg" alt="${tr('Madres, padres y bebés en Wawitapp', 'Parents and babies on Wawitapp')}" />
            </div>
          </div>
        </section>

        <section class="landing-section" id="como-funciona">
          <div style="text-align:center;max-width:720px;margin:0 auto 26px;">
            <h2 style="margin:0 0 8px;font-size:1.75rem;">${tr('Mismas funciones que la aplicación móvil de Wawitapp', 'All features from the Wawitapp mobile app')}</h2>
            <p class="muted" style="margin:0;">${tr('Sincronizado en tiempo real con la app Android mediante tu misma cuenta.', 'Real-time sync with Android using your same account.')}</p>
          </div>

          <div class="grid-3">
            <article class="card stack-sm">
              <img src="./assets/about_sharing_donations.jpg" alt="${tr('Donaciones solidarias de artículos para bebé', 'Solidarity baby item donations')}" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
              <span class="pill pill-lavender" style="align-self:flex-start;">${tr('Donaciones 100 % gratuitas', '100% Free Donations')}</span>
              <h3 style="margin:2px 0;">${tr('Artículos de bebé sin fines de lucro', 'Baby gear with zero commercial use')}</h3>
              <p class="muted" style="margin:0;line-height:1.55;">
                ${tr(
                  'Publica y solicita donaciones en categorías de <strong>Pañales</strong>, <strong>Ropa</strong>, <strong>Juguetes</strong>, <strong>Cuna/Carritos</strong> y <strong>Otros</strong>, con aceptación directa y republicación. Prohibida toda venta o cobro.',
                  'Publish and request free baby items across <strong>Diapers</strong>, <strong>Clothes</strong>, <strong>Toys</strong>, <strong>Cribs / Strollers</strong>, and <strong>Other</strong>, with direct approval and relisting. Selling or fees are strictly prohibited.'
                )}
              </p>
            </article>

            <article class="card stack-sm">
              <img src="./assets/about_community_growth.jpg" alt="${tr('Comunidad local y amistades en Wawitapp', 'Local community and friends on Wawitapp')}" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
              <span class="pill pill-lavender" style="align-self:flex-start;">${tr('Comunidad local sin GPS', 'Local community without GPS')}</span>
              <h3 style="margin:2px 0;">${tr('Muro, amistades y hogar compartido', 'Wall, friends & shared household')}</h3>
              <p class="muted" style="margin:0;line-height:1.55;">
                ${tr(
                  'Elige ciudad desde catálogo sin exponer domicilios exactos. Filtra por <strong>Tu región</strong> o <strong>Solo amistades</strong>, ordena comentarios y vincula a tu pareja mediante código de hogar con hasta 5 bebés.',
                  'Pick your city from the catalog without revealing exact addresses. Filter posts by <strong>Your region</strong> or <strong>Friends only</strong>, sort comments, and link your partner with up to 5 babies.'
                )}
              </p>
            </article>

            <article class="card stack-sm">
              <img src="./assets/baby_stage_infant.jpg" alt="${tr('Etapas de crecimiento de 0 a 36 meses y chat privado', '0–36 month stages and private chat')}" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
              <span class="pill pill-green" style="align-self:flex-start;">${tr('0 a 36 meses y Chat privado', '0–36 months & private chat')}</span>
              <h3 style="margin:2px 0;">${tr('Modo Activo, Histórico y entregas', 'Active Mode, Historical & handoffs')}</h3>
              <p class="muted" style="margin:0;line-height:1.55;">
                ${tr(
                  'Familias con bebés menores de 36 meses acceden en <strong>Modo Activo</strong> para solicitar donaciones; desde los 36 meses pasan a <strong>Modo Histórico</strong> para seguir donando y aconsejando. Coordina entregas en mano por chat privado con filtros de <em>Todos</em>, <em>Amistades</em> y <em>Entregas</em>.',
                  'Families with babies under 36 months access <strong>Active Mode</strong> to request donations; at 36+ months they transition to <strong>Historical Mode</strong> to keep donating and mentoring. Arrange safe handoffs via private chat.'
                )}
              </p>
            </article>
          </div>
        </section>

        <section class="landing-section" id="foros-salud">
          <div class="row-between" style="margin-bottom:18px;flex-wrap:wrap;gap:12px;">
            <div>
              <h2 style="margin:0 0 4px;">${tr('Foros temáticos y recursos en tu perfil', 'Topic forums & profile bookmarks')}</h2>
              <p class="muted" style="margin:0;">${tr('Cuatro categorías prácticas de la app móvil con temas curados, respuestas ordenables y guardado en perfil.', 'Four practical categories from the mobile app with curated guides, sortable replies, and profile bookmarks.')}</p>
            </div>
            <button type="button" class="btn btn-deep btn-sm" id="explore-forums-auth-btn">${tr('Entrar a leer los foros', 'Sign in to read forums')}</button>
          </div>

          <div class="grid-2">
            ${FORUM_CATEGORIES.map(
              (rawCat) => {
                const cat = localizeForumCategory(rawCat);
                return `
                  <div class="forum-category-card" data-landing-auth="true">
                    <div class="row-between">
                      <span style="font-size:28px;">${cat.emoji}</span>
                      <span class="pill pill-lavender" style="background:var(--lavender);color:var(--white);">${tr('5+ temas', '5+ topics')}</span>
                    </div>
                    <div>
                      <div style="font-weight:800;font-size:1rem;">${escapeHtml(cat.title)}</div>
                      <div class="muted" style="margin-top:4px;">${escapeHtml(cat.description)}</div>
                    </div>
                  </div>
                `;
              }
            ).join('')}
          </div>

          <div class="card-lavender" style="padding:16px;border-radius:16px;margin-top:16px;">
            <div style="font-weight:700;font-size:0.95rem;margin-bottom:4px;">${tr('Perfil familiar sincronizado', 'Synced family profile')}</div>
            <p class="muted" style="margin:0;color:var(--charcoal);line-height:1.55;">
              ${tr(
                'Desde <strong>Mi Perfil</strong> gestionas tus <strong>Recetas fijadas</strong>, <strong>Hilos favoritos</strong>, <strong>Mis amistades</strong>, <strong>Mis donaciones</strong>, tu <strong>Hogar y Pareja</strong>, idioma e interacciones seguras.',
                'From <strong>My Profile</strong> you manage <strong>Pinned recipes</strong>, <strong>Favorite threads</strong>, <strong>My friends</strong>, <strong>My donations</strong>, <strong>Household & Partner</strong>, language, and safety settings.'
              )}
            </p>
          </div>
        </section>

        <section class="landing-section" id="uso-google">
          <div class="card stack-md" style="padding:26px;">
            <div>
              <span class="pill pill-lavender" style="margin-bottom:8px;">${tr('Transparencia y seguridad OAuth', 'OAuth Transparency & Security')}</span>
              <h2 style="margin:0 0 6px;font-size:1.55rem;">${tr('Uso del inicio de sesión con Google', 'How Google Sign-In Is Used')}</h2>
              <p class="muted" style="margin:0;line-height:1.65;">
                ${tr(
                  'Al pulsar <strong>Continuar con Google</strong>, Wawitapp solicita únicamente los permisos básicos <code>openid</code>, <code>email</code> y <code>profile</code> (nombre completo, dirección de correo electrónico y foto de perfil) mediante <strong>Supabase Auth</strong>, con el único fin de crear tu cuenta, autenticar tu identidad y sincronizar tu perfil familiar entre la versión web y la aplicación Android.',
                  'When you press <strong>Continue with Google</strong>, Wawitapp requests only basic scopes <code>openid</code>, <code>email</code>, and <code>profile</code> (full name, email address, and profile photo) through <strong>Supabase Auth</strong> solely to create your account, authenticate your identity, and sync your family profile between Web and Android.'
                )}
              </p>
            </div>
            <div class="card-lavender" style="padding:14px;border-radius:14px;font-size:0.9rem;line-height:1.6;">
              ${tr(
                'Wawitapp <strong>no accede</strong> a tus correos de Gmail, contactos ni archivos personales, y nunca vende ni comparte los datos de tu cuenta Google con terceros. Puedes consultar los detalles completos en nuestra <a href="./privacidad.html" class="text-link">Política de Privacidad</a> y <a href="./condiciones.html" class="text-link">Condiciones del Servicio</a>.',
                'Wawitapp <strong>does not access</strong> your Gmail emails, contacts, or personal files, and never sells or shares your Google account information with third parties. See full details in our <a href="./privacidad.html" class="text-link">Privacy Policy</a> and <a href="./condiciones.html" class="text-link">Terms of Service</a>.'
              )}
            </div>
            <div class="row-wrap" style="gap:10px;">
              <button type="button" class="btn btn-deep btn-sm" id="google-section-login-btn">${tr('Continuar con Google / Iniciar sesión', 'Continue with Google / Sign in')}</button>
              <a href="./privacidad.html" class="btn btn-outline btn-sm">${tr('Política de Privacidad', 'Privacy Policy')}</a>
              <a href="./condiciones.html" class="btn btn-outline btn-sm">${tr('Condiciones del Servicio', 'Terms of Service')}</a>
            </div>
          </div>
        </section>
      </main>

      ${renderLegalFooter()}
      ${modalHtml}
      ${termsModalHtml}
    </div>
  `;
}

function renderLegalFooter() {
  return `
    <footer class="landing-section" style="border-top:1px solid var(--border-subtle);text-align:center;">
      <p class="muted" style="margin:0 0 8px;"><strong>Wawitapp</strong> · ${tr('Desarrollado por Robirabs · Comunidad solidaria sin fines de lucro', 'Built by Robirabs · Non-profit solidarity parenting network')}</p>
      <div class="row" style="justify-content:center;gap:16px;flex-wrap:wrap;">
        <a href="./privacidad.html" class="text-link">${tr('Política de Privacidad', 'Privacy Policy')}</a>
        <a href="./condiciones.html" class="text-link">${tr('Condiciones del Servicio', 'Terms of Service')}</a>
        <a href="mailto:${CONTACT_EMAIL}" class="text-link">${CONTACT_EMAIL}</a>
        <a href="${GITHUB_REPO_URL}" target="_blank" rel="noopener" class="text-link">${tr('Código en GitHub', 'GitHub Repository')}</a>
        <a href="${APK_LATEST_URL}" target="_blank" rel="noopener" class="text-link">${tr('Último APK Android', 'Latest Android APK')}</a>
      </div>
    </footer>
  `;
}

export function bindUnauthenticatedEvents(container) {
  const goMode = (mode) => {
    draftForm.authError = null;
    draftForm.authInfo = null;
    patchState({ authMode: mode, errorBanner: null });
  };

  container.querySelector('#landing-login-btn')?.addEventListener('click', () => goMode('login'));
  container.querySelector('#hero-start-btn')?.addEventListener('click', () => goMode('login'));
  container.querySelector('#google-section-login-btn')?.addEventListener('click', () => goMode('login'));
  container.querySelector('#landing-register-btn')?.addEventListener('click', () => goMode('register'));
  container.querySelector('#hero-register-btn')?.addEventListener('click', () => goMode('register'));
  container.querySelector('#explore-forums-auth-btn')?.addEventListener('click', () => goMode('login'));
  container.querySelector('#close-auth-modal-btn')?.addEventListener('click', () => goMode('landing'));
  container.querySelector('#auth-modal-backdrop')?.addEventListener('click', (e) => {
    const canDismiss = state.authStatus !== 'pending_otp' && state.authStatus !== 'needs_profile';
    if (canDismiss && e.target.id === 'auth-modal-backdrop') {
      goMode('landing');
    }
  });
  container.querySelector('#go-register-btn')?.addEventListener('click', () => goMode('register'));
  container.querySelector('#go-login-btn')?.addEventListener('click', () => goMode('login'));
  container.querySelector('#go-forgot-btn')?.addEventListener('click', () => goMode('forgot'));

  container.querySelectorAll('[data-landing-auth]').forEach((el) => {
    el.addEventListener('click', () => goMode('login'));
  });

  // Google Auth
  container.querySelector('#google-auth-btn')?.addEventListener('click', async () => {
    draftForm.authError = null;
    patchState({ errorBanner: null });
    try {
      await signInWithGoogle();
    } catch (err) {
      draftForm.authError = err.message;
      patchState({});
    }
  });

  // Login form
  container.querySelector('#login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    draftForm.email = container.querySelector('#login-email').value;
    draftForm.password = container.querySelector('#login-pass').value;
    draftForm.busy = true;
    draftForm.authError = null;
    patchState({ errorBanner: null });
    try {
      await signInWithEmail(draftForm.email, draftForm.password);
    } catch (err) {
      draftForm.authError = err.message;
    } finally {
      draftForm.busy = false;
      patchState({});
    }
  });

  container.querySelectorAll('[data-landing-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setAppLanguage(btn.getAttribute('data-landing-lang'));
    });
  });

  // Shared join mode chips + partner checkbox
  container.querySelectorAll('[data-join-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draftForm.joinMode = btn.getAttribute('data-join-mode');
      draftForm.authError = null;
      patchState({});
    });
  });
  container.querySelector('#partner-registered-check')?.addEventListener('change', (e) => {
    draftForm.joinMode = e.target.checked ? 'join' : 'create';
    draftForm.authError = null;
    patchState({});
  });

  // Multi-baby draft sync
  container.querySelectorAll('[data-baby-name]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.getAttribute('data-baby-name'));
      draftForm.babies[idx].name = inp.value;
    });
  });
  container.querySelectorAll('[data-baby-date]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const idx = Number(inp.getAttribute('data-baby-date'));
      draftForm.babies[idx].birth_date = inp.value;
    });
  });
  container.querySelector('#add-baby-draft')?.addEventListener('click', () => {
    if (draftForm.babies.length < MAX_FAMILY_BABIES) {
      draftForm.babies.push({ id: `baby-${Date.now()}`, name: '', birth_date: '' });
      patchState({});
    }
  });
  container.querySelectorAll('[data-remove-baby]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-remove-baby'));
      if (draftForm.babies.length > 1) {
        draftForm.babies.splice(idx, 1);
        patchState({});
      }
    });
  });

  // City autocomplete
  bindCityAutocomplete(
    container.querySelector('#reg-city'),
    container.querySelector('#reg-city-list'),
    (val) => {
      draftForm.manualLocation = val;
    }
  );
  bindCityAutocomplete(
    container.querySelector('#cp-city'),
    container.querySelector('#cp-city-list'),
    (val) => {
      draftForm.manualLocation = val;
    }
  );

  // Register live email sync & terms popup
  container.querySelector('#reg-name')?.addEventListener('input', (e) => { draftForm.fullName = e.target.value; });
  container.querySelector('#reg-email')?.addEventListener('input', (e) => { draftForm.email = e.target.value; });
  container.querySelector('#reg-pass')?.addEventListener('input', (e) => { draftForm.password = e.target.value; });
  container.querySelector('#reg-invite')?.addEventListener('input', (e) => { draftForm.inviteCode = e.target.value; });
  container.querySelector('#cp-name')?.addEventListener('input', (e) => { draftForm.fullName = e.target.value; });
  container.querySelector('#cp-invite')?.addEventListener('input', (e) => { draftForm.inviteCode = e.target.value; });

  container.querySelector('#reg-terms-check')?.addEventListener('click', (e) => {
    e.preventDefault();
    draftForm.showTermsModal = true;
    patchState({});
  });
  container.querySelector('#accept-terms-btn')?.addEventListener('click', () => {
    draftForm.termsAccepted = true;
    draftForm.showTermsModal = false;
    patchState({});
  });
  container.querySelector('#decline-terms-btn')?.addEventListener('click', () => {
    draftForm.termsAccepted = false;
    draftForm.showTermsModal = false;
    patchState({});
  });

  // Register submit
  container.querySelector('#register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!draftForm.termsAccepted) {
      draftForm.authError = tr(
        'Debes aceptar las normativas de la comunidad y uso correcto para continuar.',
        'You must accept the community guidelines and terms of use to continue.'
      );
      draftForm.showTermsModal = true;
      patchState({});
      return;
    }
    draftForm.busy = true;
    draftForm.authError = null;
    patchState({});
    try {
      const isJoin = draftForm.joinMode === 'join';
      await signUpWithEmail({
        fullName: draftForm.fullName,
        email: draftForm.email,
        password: draftForm.password,
        manualLocation: draftForm.manualLocation,
        babies: isJoin ? [] : draftForm.babies,
        inviteCode: isJoin ? draftForm.inviteCode : '',
        usePartnerInvite: isJoin,
      });
    } catch (err) {
      draftForm.authError = err.message;
    } finally {
      draftForm.busy = false;
      patchState({});
    }
  });

  // Complete profile submit
  container.querySelector('#complete-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    draftForm.busy = true;
    draftForm.authError = null;
    patchState({});
    try {
      const isJoin = draftForm.joinMode === 'join';
      await completeUserProfile({
        fullName: draftForm.fullName,
        manualLocation: draftForm.manualLocation,
        babies: isJoin ? [] : draftForm.babies,
        inviteCode: isJoin ? draftForm.inviteCode : '',
        usePartnerInvite: isJoin,
      });
    } catch (err) {
      draftForm.authError = err.message;
    } finally {
      draftForm.busy = false;
      patchState({});
    }
  });

  container.querySelector('#cp-logout-btn')?.addEventListener('click', async () => {
    await signOut();
  });

  // OTP Verification
  container.querySelector('#otp-verify-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    draftForm.otpCode = container.querySelector('#otp-code-input').value;
    draftForm.busy = true;
    draftForm.authError = null;
    patchState({});
    try {
      await verifySignupOtp(state.pendingOtpEmail, draftForm.otpCode);
    } catch (err) {
      draftForm.authError = err.message;
    } finally {
      draftForm.busy = false;
      patchState({});
    }
  });

  container.querySelector('#resend-otp-btn')?.addEventListener('click', async () => {
    try {
      await resendSignupOtp(state.pendingOtpEmail);
      draftForm.authInfo = tr('Te enviamos un nuevo código de confirmación.', 'We sent you a new confirmation code.');
      patchState({});
    } catch (err) {
      draftForm.authError = err.message;
      patchState({});
    }
  });

  container.querySelector('#back-to-login-btn')?.addEventListener('click', () => {
    patchState({ authStatus: 'unauthenticated', authMode: 'login' });
  });

  // Forgot password
  container.querySelector('#forgot-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    draftForm.recoveryEmail = container.querySelector('#fg-email').value;
    draftForm.busy = true;
    draftForm.authError = null;
    patchState({});
    try {
      if (!draftForm.recoveryOtpSent) {
        await sendPasswordReset(draftForm.recoveryEmail);
        draftForm.recoveryOtpSent = true;
        draftForm.authInfo = tr('Código enviado a tu correo.', 'Recovery code sent to your email.');
      } else {
        draftForm.recoveryOtp = container.querySelector('#fg-otp').value;
        draftForm.recoveryNewPass = container.querySelector('#fg-pass').value;
        await verifyRecoveryOtpAndSetPassword(
          draftForm.recoveryEmail,
          draftForm.recoveryOtp,
          draftForm.recoveryNewPass
        );
        showToast(tr('Contraseña actualizada con éxito.', 'Password updated successfully.'));
      }
    } catch (err) {
      draftForm.authError = err.message;
    } finally {
      draftForm.busy = false;
      patchState({});
    }
  });
}
